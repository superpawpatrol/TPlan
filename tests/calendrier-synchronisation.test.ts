import { describe, expect, it } from "vitest";
import { anneeDe } from "@/lib/calendrier/dates";
import {
  anneesDePeriode,
  DELAI_NOUVELLE_TENTATIVE_MS,
  doitSynchroniser,
  obtenirCalendrier,
  VALIDITE_MS,
  type DependancesCalendrier,
  type EtatsSynchronisation,
} from "@/lib/calendrier/synchronisation";
import { cleVacances } from "@/lib/calendrier/sources";
import type { VacancesSource } from "@/lib/calendrier/types";
import { convertirVacances } from "@/lib/calendrier/vacances";
import { lireFixture } from "./utilitaires/fixtures";

const sources = {
  urlJoursFeries: "https://calendrier.exemple.test/jours-feries",
  urlCalendrierScolaire: "https://scolaire.exemple.test/records",
};

function creerMemoire() {
  const feries = new Map<string, string>();
  const vacances = new Map<string, VacancesSource>();
  const stockage = {
    async enregistrerJoursFeries(jours: { date: string; libelle: string }[]) {
      for (const jour of jours) {
        feries.set(jour.date, jour.libelle);
      }
    },
    async enregistrerVacances(liste: VacancesSource[]) {
      for (const v of liste) {
        vacances.set(cleVacances(v), v);
      }
    },
  };
  const lecteur = {
    async lireJoursFeries(periode: { debut: string; fin: string }) {
      return new Map(
        [...feries].filter(([date]) => date >= periode.debut && date <= periode.fin),
      );
    },
    async lireVacances(periode: { debut: string; fin: string }) {
      return [...vacances.values()]
        .map(convertirVacances)
        .filter((p) => p !== null)
        .filter((p) => p.premierJour <= periode.fin && p.dernierJour >= periode.debut);
    },
    async compterJoursFeries(annee: number) {
      return [...feries.keys()].filter((date) => anneeDe(date) === annee).length;
    },
  };
  return { stockage, lecteur, feries, vacances };
}

function creerFetch(options: {
  panne?: () => boolean;
  joursFeries?: Record<number, unknown>;
}) {
  const appels: string[] = [];
  const joursFeries = options.joursFeries ?? {
    2026: lireFixture("jours-feries-metropole-2026.json"),
    2027: lireFixture("jours-feries-metropole-2027.json"),
    2028: lireFixture("jours-feries-metropole-2028.json"),
  };
  const faux = (async (entree: RequestInfo | URL) => {
    const url = String(entree);
    appels.push(url);
    if (options.panne?.()) {
      throw new TypeError("fetch failed");
    }
    const annee = /metropole\/(\d{4})\.json/.exec(url)?.[1];
    if (annee) {
      return new Response(JSON.stringify(joursFeries[Number(annee)] ?? {}));
    }
    if (url.startsWith(sources.urlCalendrierScolaire)) {
      return new Response(JSON.stringify(lireFixture("vacances-2026-2027.json")));
    }
    return new Response("introuvable", { status: 404 });
  }) as typeof fetch;
  return { faux, appels };
}

function creerDependances(
  memoire: ReturnType<typeof creerMemoire>,
  fetchImpl: typeof fetch,
  horloge: { valeur: number },
  etats: EtatsSynchronisation,
): DependancesCalendrier {
  return {
    sources,
    fetchImpl,
    stockage: memoire.stockage,
    lecteur: memoire.lecteur,
    maintenant: () => horloge.valeur,
    etats,
  };
}

const periodeNoel = { debut: "2026-12-01", fin: "2027-01-31" };

describe("périodes et délais", () => {
  it("liste les années civiles d'une période", () => {
    expect(anneesDePeriode(periodeNoel)).toEqual([2026, 2027]);
    expect(anneesDePeriode({ debut: "2028-01-01", fin: "2028-12-31" })).toEqual([2028]);
  });

  it("synchronise au premier chargement", () => {
    expect(doitSynchroniser(undefined, 1_000_000)).toBe(true);
  });

  it("ne resynchronise pas pendant la durée de validité", () => {
    const etat = { dernierSucces: 1_000, derniereTentative: 1_000 };
    expect(doitSynchroniser(etat, 1_000 + VALIDITE_MS - 1)).toBe(false);
    expect(doitSynchroniser(etat, 1_000 + VALIDITE_MS)).toBe(true);
  });

  it("attend avant de réessayer après un échec", () => {
    const etat = { derniereTentative: 5_000, erreur: "x" };
    expect(doitSynchroniser(etat, 5_000 + DELAI_NOUVELLE_TENTATIVE_MS - 1)).toBe(false);
    expect(doitSynchroniser(etat, 5_000 + DELAI_NOUVELLE_TENTATIVE_MS)).toBe(true);
  });
});

describe("synchronisation du calendrier", () => {
  it("charge les données officielles dans le cache sans avertissement", async () => {
    const memoire = creerMemoire();
    const { faux } = creerFetch({});
    const horloge = { valeur: 1_000_000 };
    const resultat = await obtenirCalendrier(
      periodeNoel,
      creerDependances(memoire, faux, horloge, new Map()),
    );
    expect(resultat.avertissements).toEqual([]);
    expect(resultat.donnees.joursFeries.get("2026-12-25")).toBe("Jour de Noël");
    expect(resultat.donnees.joursFeries.get("2027-01-01")).toBe("1er janvier");
    expect(resultat.donnees.vacances.some((p) => p.description.includes("Noël"))).toBe(
      true,
    );
  });

  it("ne rappelle pas la source pendant la durée de validité", async () => {
    const memoire = creerMemoire();
    const { faux, appels } = creerFetch({});
    const horloge = { valeur: 1_000_000 };
    const etats: EtatsSynchronisation = new Map();
    const deps = creerDependances(memoire, faux, horloge, etats);
    await obtenirCalendrier(periodeNoel, deps);
    const avant = appels.length;
    horloge.valeur += 60 * 60 * 1000;
    await obtenirCalendrier(periodeNoel, deps);
    expect(appels).toHaveLength(avant);
  });

  it("utilise le cache et avertit quand la source est injoignable (EXG-008)", async () => {
    const memoire = creerMemoire();
    const horloge = { valeur: 1_000_000 };
    const etats: EtatsSynchronisation = new Map();
    let panne = false;
    const { faux } = creerFetch({ panne: () => panne });
    const deps = creerDependances(memoire, faux, horloge, etats);
    await obtenirCalendrier(periodeNoel, deps);

    panne = true;
    horloge.valeur += VALIDITE_MS + 1;
    const resultat = await obtenirCalendrier(periodeNoel, deps);
    expect(resultat.donnees.joursFeries.get("2027-01-01")).toBe("1er janvier");
    expect(resultat.donnees.vacances.length).toBeGreaterThan(0);
    expect(resultat.avertissements).toHaveLength(2);
    expect(resultat.avertissements[0]).toMatch(/non actualisées/);
    expect(resultat.avertissements[0]).toMatch(/dernières données en cache/);
  });

  it("signale l'absence de cache quand la source est injoignable dès le départ", async () => {
    const memoire = creerMemoire();
    const { faux } = creerFetch({ panne: () => true });
    const resultat = await obtenirCalendrier(
      { debut: "2028-01-01", fin: "2028-01-31" },
      creerDependances(memoire, faux, { valeur: 1_000_000 }, new Map()),
    );
    expect(resultat.donnees.joursFeries.size).toBe(0);
    expect(resultat.avertissements).toHaveLength(1);
    expect(resultat.avertissements[0]).toMatch(/Aucune donnée en cache/);
  });

  it("réessaie seulement après le délai de nouvelle tentative", async () => {
    const memoire = creerMemoire();
    const { faux, appels } = creerFetch({ panne: () => true });
    const horloge = { valeur: 1_000_000 };
    const deps = creerDependances(memoire, faux, horloge, new Map());
    const periode = { debut: "2028-01-01", fin: "2028-01-31" };
    await obtenirCalendrier(periode, deps);
    const apresPremier = appels.length;
    horloge.valeur += 5 * 60 * 1000;
    await obtenirCalendrier(periode, deps);
    expect(appels).toHaveLength(apresPremier);
    horloge.valeur += 6 * 60 * 1000;
    await obtenirCalendrier(periode, deps);
    expect(appels.length).toBeGreaterThan(apresPremier);
  });

  it("refuse des jours fériés qui échouent au contrôle de cohérence", async () => {
    const memoire = creerMemoire();
    const incomplet = { "2028-01-01": "1er janvier" };
    const { faux } = creerFetch({ joursFeries: { 2028: incomplet } });
    const resultat = await obtenirCalendrier(
      { debut: "2028-01-01", fin: "2028-01-31" },
      creerDependances(memoire, faux, { valeur: 1_000_000 }, new Map()),
    );
    expect(memoire.feries.size).toBe(0);
    expect(resultat.avertissements[0]).toMatch(/contrôle de cohérence/);
  });
});
