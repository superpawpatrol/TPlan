import { describe, expect, it } from "vitest";
import type { ConfigurationSources } from "@/lib/config";
import {
  controlerJoursFeries,
  dedupliquerVacances,
  ErreurSource,
  parserJoursFeries,
  parserVacances,
  recupererJoursFeries,
  recupererVacances,
  urlJoursFeries,
  urlVacances,
} from "@/lib/calendrier/sources";
import { lireFixture } from "./utilitaires/fixtures";

const config: ConfigurationSources = {
  urlJoursFeries: "https://calendrier.api.gouv.fr/jours-feries",
  urlCalendrierScolaire: "https://exemple.test/records",
};

function reponseJson(corps: unknown, statut = 200): Response {
  return new Response(JSON.stringify(corps), { status: statut });
}

describe("jours fériés", () => {
  it("lit le jeu 2028 (année bissextile)", () => {
    const jours = parserJoursFeries(lireFixture("jours-feries-metropole-2028.json"));
    expect(jours).toHaveLength(11);
    expect(jours[0]).toEqual({ date: "2028-01-01", libelle: "1er janvier" });
    expect(jours.map((jour) => jour.date)).toContain("2028-07-14");
  });

  it("accepte onze jours fériés de l'année attendue", () => {
    const jours = parserJoursFeries(lireFixture("jours-feries-metropole-2028.json"));
    expect(() => controlerJoursFeries(2028, jours)).not.toThrow();
  });

  it("refuse un nombre de jours fériés différent de onze", () => {
    const jours = parserJoursFeries(lireFixture("jours-feries-metropole-2028.json"));
    expect(() => controlerJoursFeries(2028, jours.slice(1))).toThrow(
      /11 jours fériés attendus pour 2028, 10 reçus/,
    );
  });

  it("refuse des dates d'une autre année", () => {
    const jours = parserJoursFeries(lireFixture("jours-feries-metropole-2027.json"));
    expect(() => controlerJoursFeries(2028, jours)).toThrow(ErreurSource);
  });

  it("refuse une réponse invalide", () => {
    expect(() => parserJoursFeries([])).toThrow(ErreurSource);
    expect(() => parserJoursFeries({ "2028-13-01": "x" })).toThrow(ErreurSource);
    expect(() => parserJoursFeries({ "2028-01-01": 5 })).toThrow(ErreurSource);
  });

  it("construit l'URL de l'API par année", () => {
    expect(urlJoursFeries(config, 2027)).toBe(
      "https://calendrier.api.gouv.fr/jours-feries/metropole/2027.json",
    );
    expect(
      urlJoursFeries({ ...config, urlJoursFeries: "http://h:1/base/" }, 2027),
    ).toBe("http://h:1/base/metropole/2027.json");
  });

  it("récupère les jours fériés via la source", async () => {
    const appels: string[] = [];
    const faux = (async (entree: RequestInfo | URL) => {
      appels.push(String(entree));
      return reponseJson(lireFixture("jours-feries-metropole-2027.json"));
    }) as typeof fetch;
    const jours = await recupererJoursFeries(config, 2027, faux);
    expect(jours).toHaveLength(11);
    expect(appels).toEqual([
      "https://calendrier.api.gouv.fr/jours-feries/metropole/2027.json",
    ]);
  });

  it("signale une source injoignable ou en erreur", async () => {
    const injoignable = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    await expect(recupererJoursFeries(config, 2027, injoignable)).rejects.toThrow(
      /injoignable/,
    );
    const enErreur = (async () => reponseJson({}, 503)) as typeof fetch;
    await expect(recupererJoursFeries(config, 2027, enErreur)).rejects.toThrow(
      /indisponible/,
    );
  });
});

describe("vacances scolaires", () => {
  const vacances = parserVacances(lireFixture("vacances-2026-2027.json"));

  it("ne retient que les zones A, B, C et les populations retenues", () => {
    expect(vacances).toHaveLength(10);
    expect(vacances.every((v) => ["A", "B", "C"].includes(v.zone))).toBe(true);
  });

  it("convertit les instants en dates locales de fin des cours et de reprise", () => {
    const toussaintA = vacances.find(
      (v) => v.zone === "A" && v.description.includes("Toussaint"),
    );
    expect(toussaintA).toMatchObject({
      dateDebut: "2026-10-17",
      dateReprise: "2026-11-02",
    });
    const hiverC = vacances.find(
      (v) => v.zone === "C" && v.description.includes("Hiver"),
    );
    expect(hiverC).toMatchObject({
      dateDebut: "2027-02-06",
      dateReprise: "2027-02-22",
    });
    const printempsA = vacances.find((v) => v.description.includes("Printemps"));
    expect(printempsA).toMatchObject({
      dateDebut: "2027-04-10",
      dateReprise: "2027-04-26",
    });
  });

  it("fusionne les doublons par académie", () => {
    const noelA = vacances.filter(
      (v) => v.zone === "A" && v.description.includes("Noël"),
    );
    expect(noelA).toHaveLength(1);
    const hiverC = vacances.filter(
      (v) => v.zone === "C" && v.description.includes("Hiver"),
    );
    expect(hiverC).toHaveLength(1);
    expect(dedupliquerVacances([...vacances, ...vacances])).toHaveLength(10);
  });

  it("ignore les vacances d'été des enseignants et les dates uniques", () => {
    expect(vacances.some((v) => v.description.includes("Grandes Vacances"))).toBe(
      false,
    );
    expect(vacances.some((v) => v.description.includes("Été"))).toBe(false);
  });

  it("refuse une réponse sans résultats", () => {
    expect(() => parserVacances({})).toThrow(ErreurSource);
  });

  it("construit l'URL paginée avec le filtre par année scolaire", () => {
    const url = urlVacances(config, "2026-2027", 200);
    expect(url).toContain("limit=100");
    expect(url).toContain("offset=200");
    expect(decodeURIComponent(url)).toContain('annee_scolaire="2026-2027"');
  });

  it("parcourt les pages jusqu'à une page incomplète", async () => {
    const modele = (lireFixture("vacances-2026-2027.json") as { results: unknown[] })
      .results[0] as Record<string, unknown>;
    const pleine = Array.from({ length: 100 }, (_, index) => ({
      ...modele,
      location: `Académie ${index}`,
    }));
    const appels: string[] = [];
    const faux = (async (entree: RequestInfo | URL) => {
      appels.push(String(entree));
      return appels.length === 1
        ? reponseJson({ results: pleine })
        : reponseJson(lireFixture("vacances-2026-2027.json"));
    }) as typeof fetch;
    const resultat = await recupererVacances(config, "2026-2027", faux);
    expect(appels).toHaveLength(2);
    expect(appels[0]).toContain("offset=0");
    expect(appels[1]).toContain("offset=100");
    expect(resultat).toHaveLength(10);
  });
});
