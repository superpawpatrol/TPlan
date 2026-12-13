import { describe, expect, it } from "vitest";
import {
  indicateursVides,
  type Indicateurs,
  type JoursAbsence,
  type JoursCategorie,
} from "@/lib/tableau-de-bord/agregation";
import {
  comparer,
  donneesGraphiques,
  type AnneeIndicateurs,
  type Comparaison,
  type LigneComparaison,
} from "@/lib/tableau-de-bord/comparaison";

// Jeux de données figés, trois années.
// 2024 : 200 jours ouvrés, 20 d'absence (présence 0,9), 90 de télétravail
//   (taux 90 ÷ 180 = 0,5), 4 absences.
// 2025 : 250 jours ouvrés, 25 d'absence (présence 0,9), 135 de télétravail
//   (taux 135 ÷ 225 = 0,6), 5 absences.
// 2026 (incomplète) : 100 jours ouvrés, aucune absence, aucun télétravail.
interface Parametres {
  ouvres: number;
  absence: number;
  teletravail: number;
  nombre: number;
  categories?: JoursCategorie[];
  absences?: JoursAbsence[];
}

function indicateurs(p: Parametres): Indicateurs {
  return {
    joursOuvres: p.ouvres,
    joursAbsence: p.absence,
    joursSansAbsence: p.ouvres - p.absence,
    nombreAbsences: p.nombre,
    joursTeletravail: p.teletravail,
    categories: p.categories ?? [],
    absences: p.absences ?? [],
  };
}

const A2024: AnneeIndicateurs = {
  annee: 2024,
  incomplete: false,
  indicateurs: indicateurs({
    ouvres: 200,
    absence: 20,
    teletravail: 90,
    nombre: 4,
    categories: [
      { categorieId: "dep", nom: "Déplacement", jours: 10 },
      { categorieId: "tt", nom: "Télétravail", jours: 100 },
    ],
    absences: [{ libelle: "Congé", jours: 20 }],
  }),
};

const A2025: AnneeIndicateurs = {
  annee: 2025,
  incomplete: false,
  indicateurs: indicateurs({
    ouvres: 250,
    absence: 25,
    teletravail: 135,
    nombre: 5,
    categories: [
      { categorieId: "int", nom: "Intervention", jours: 5 },
      { categorieId: "tt", nom: "Télétravail", jours: 140 },
    ],
    absences: [
      { libelle: "Absent", jours: 5 },
      { libelle: "Congé", jours: 20 },
    ],
  }),
};

const A2026: AnneeIndicateurs = {
  annee: 2026,
  incomplete: true,
  indicateurs: indicateurs({
    ouvres: 100,
    absence: 0,
    teletravail: 0,
    nombre: 0,
  }),
};

function trouver(comparaison: Comparaison, cle: string): LigneComparaison {
  const trouvee = comparaison.lignes.find((element) => element.cle === cle);
  if (!trouvee) {
    throw new Error(`Ligne introuvable : ${cle}`);
  }
  return trouvee;
}

function valeurs(ligne: LigneComparaison): (number | null)[] {
  return ligne.valeurs.map((element) => element.valeur);
}

describe("comparaison de deux années", () => {
  const comparaison = comparer([A2025, A2024]);

  it("ordonne les années et retient la plus ancienne comme référence", () => {
    expect(comparaison.annees).toEqual([2024, 2025]);
    expect(comparaison.reference).toBe(2024);
    expect(comparaison.incompletes).toEqual([]);
  });

  it("donne, pour chaque métrique, les deux valeurs et l'écart", () => {
    const ouvres = trouver(comparaison, "jours-ouvres");
    expect(valeurs(ouvres)).toEqual([200, 250]);
    expect(ouvres.ecarts).toEqual([
      { annee: 2025, ecart: 50, ecartPourcentage: 25 },
    ]);
    const absences = trouver(comparaison, "jours-absence");
    expect(valeurs(absences)).toEqual([20, 25]);
    expect(absences.ecarts).toEqual([
      { annee: 2025, ecart: 5, ecartPourcentage: 25 },
    ]);
    const nombre = trouver(comparaison, "nombre-absences");
    expect(nombre.ecarts).toEqual([
      { annee: 2025, ecart: 1, ecartPourcentage: 25 },
    ]);
  });

  it("exprime l'écart d'un taux en points de pourcentage et en variation relative", () => {
    const presence = trouver(comparaison, "taux-presence");
    expect(valeurs(presence)).toEqual([0.9, 0.9]);
    expect(presence.ecarts).toEqual([
      { annee: 2025, ecart: 0, ecartPourcentage: 0 },
    ]);
    const teletravail = trouver(comparaison, "taux-teletravail");
    expect(valeurs(teletravail)).toEqual([0.5, 0.6]);
    expect(teletravail.ecarts).toEqual([
      { annee: 2025, ecart: 10, ecartPourcentage: 20 },
    ]);
  });

  it("fusionne les catégories des deux années, absente = 0, triées par nom", () => {
    const categories = comparaison.lignes.filter(
      (element) => element.groupe === "categorie",
    );
    expect(categories.map((element) => element.libelle)).toEqual([
      "Déplacement",
      "Intervention",
      "Télétravail",
    ]);
    const deplacement = trouver(comparaison, "categorie-dep");
    expect(valeurs(deplacement)).toEqual([10, 0]);
    expect(deplacement.ecarts).toEqual([
      { annee: 2025, ecart: -10, ecartPourcentage: -100 },
    ]);
    const intervention = trouver(comparaison, "categorie-int");
    expect(valeurs(intervention)).toEqual([0, 5]);
    expect(intervention.ecarts).toEqual([
      { annee: 2025, ecart: 5, ecartPourcentage: null },
    ]);
    const teletravail = trouver(comparaison, "categorie-tt");
    expect(teletravail.ecarts).toEqual([
      { annee: 2025, ecart: 40, ecartPourcentage: 40 },
    ]);
  });

  it("ventile les absences par libellé", () => {
    const absent = trouver(comparaison, "absence-Absent");
    expect(valeurs(absent)).toEqual([0, 5]);
    const conge = trouver(comparaison, "absence-Congé");
    expect(conge.ecarts).toEqual([
      { annee: 2025, ecart: 0, ecartPourcentage: 0 },
    ]);
  });
});

describe("comparaison de trois années avec une année incomplète", () => {
  const comparaison = comparer([A2024, A2025, A2026]);

  it("signale l'année incomplète", () => {
    expect(comparaison.incompletes).toEqual([2026]);
  });

  it("compare chaque année à l'année de référence", () => {
    const presence = trouver(comparaison, "taux-presence");
    expect(presence.ecarts).toEqual([
      { annee: 2025, ecart: 0, ecartPourcentage: 0 },
      { annee: 2026, ecart: 10, ecartPourcentage: 11.11 },
    ]);
    const teletravail = trouver(comparaison, "taux-teletravail");
    expect(teletravail.ecarts[1]).toEqual({
      annee: 2026,
      ecart: -50,
      ecartPourcentage: -100,
    });
  });

  it("affiche les jours ouvrés de chaque année pour relativiser les écarts", () => {
    expect(valeurs(trouver(comparaison, "jours-ouvres"))).toEqual([
      200, 250, 100,
    ]);
  });
});

describe("valeurs non calculables", () => {
  const futur: AnneeIndicateurs = {
    annee: 2027,
    incomplete: true,
    indicateurs: indicateursVides(),
  };
  // La référence est toujours l'année la plus ancienne : pour obtenir une
  // référence sans jour ouvré, l'année vide doit précéder l'autre.
  const videAvant: AnneeIndicateurs = {
    annee: 2024,
    incomplete: false,
    indicateurs: indicateursVides(),
  };

  it("une année sans jour ouvré a des taux nuls et des écarts non calculables", () => {
    const comparaison = comparer([A2025, futur]);
    const presence = trouver(comparaison, "taux-presence");
    expect(valeurs(presence)).toEqual([0.9, null]);
    expect(presence.ecarts).toEqual([
      { annee: 2027, ecart: null, ecartPourcentage: null },
    ]);
  });

  it("une référence non calculable rend tous les écarts du taux non calculables", () => {
    const comparaison = comparer([videAvant, A2025]);
    expect(comparaison.reference).toBe(2024);
    const presence = trouver(comparaison, "taux-presence");
    expect(presence.ecarts).toEqual([
      { annee: 2025, ecart: null, ecartPourcentage: null },
    ]);
  });

  it("un pourcentage d'écart n'est pas calculable quand la référence vaut 0", () => {
    const comparaison = comparer([videAvant, A2025]);
    const ouvres = trouver(comparaison, "jours-ouvres");
    expect(ouvres.ecarts).toEqual([
      { annee: 2025, ecart: 250, ecartPourcentage: null },
    ]);
  });

  it("une année vide après la référence donne un écart négatif de −100 %", () => {
    const comparaison = comparer([A2025, futur]);
    const ouvres = trouver(comparaison, "jours-ouvres");
    expect(ouvres.ecarts).toEqual([
      { annee: 2027, ecart: -250, ecartPourcentage: -100 },
    ]);
  });
});

describe("nombre d'années", () => {
  it("une seule année donne les valeurs sans écart", () => {
    const comparaison = comparer([A2025]);
    expect(comparaison.annees).toEqual([2025]);
    expect(comparaison.lignes.every((element) => element.ecarts.length === 0)).toBe(
      true,
    );
  });

  it("accepte cinq années au plus", () => {
    const annees = [2022, 2023, 2024, 2025, 2026].map((annee) => ({
      annee,
      incomplete: false,
      indicateurs: indicateursVides(),
    }));
    expect(comparer(annees).annees).toHaveLength(5);
    expect(() =>
      comparer([
        ...annees,
        { annee: 2027, incomplete: false, indicateurs: indicateursVides() },
      ]),
    ).toThrow(RangeError);
  });

  it("refuse une liste vide et des années en double", () => {
    expect(() => comparer([])).toThrow(RangeError);
    expect(() => comparer([A2024, A2024])).toThrow(RangeError);
  });
});

describe("données des graphiques", () => {
  const graphiques = donneesGraphiques(comparer([A2024, A2025]));
  const taux = graphiques.find((element) => element.unite === "taux");
  const jours = graphiques.find((element) => element.unite === "jours");

  it("produit un graphique des taux en pourcentage, échelle fixe de 100", () => {
    expect(taux?.maximum).toBe(100);
    expect(taux?.groupes.map((groupe) => groupe.libelle)).toEqual([
      "Taux de présence",
      "Taux de télétravail",
    ]);
    const presence = taux?.groupes[0]?.barres;
    expect(presence?.map((barre) => barre.valeur)).toEqual([90, 90]);
    expect(presence?.[0]?.hauteur).toBeCloseTo(0.9, 10);
  });

  it("produit un graphique des jours d'absence et des catégories, échelle sur la plus grande valeur", () => {
    expect(jours?.maximum).toBe(140);
    expect(jours?.groupes.map((groupe) => groupe.libelle)).toEqual([
      "Jours d'absence",
      "Déplacement",
      "Intervention",
      "Télétravail",
    ]);
    const teletravail = jours?.groupes[3]?.barres;
    expect(teletravail?.map((barre) => barre.valeur)).toEqual([100, 140]);
    expect(teletravail?.[1]?.hauteur).toBe(1);
    expect(teletravail?.[0]?.hauteur).toBeCloseTo(100 / 140, 10);
  });

  it("n'inclut ni les jours ouvrés ni le nombre d'absences", () => {
    const cles = jours?.groupes.map((groupe) => groupe.cle) ?? [];
    expect(cles).not.toContain("jours-ouvres");
    expect(cles).not.toContain("nombre-absences");
  });

  it("une valeur non calculable donne une barre vide", () => {
    const sansJour: AnneeIndicateurs = {
      annee: 2027,
      incomplete: true,
      indicateurs: indicateursVides(),
    };
    const resultat = donneesGraphiques(comparer([A2025, sansJour]));
    const presence = resultat.find((element) => element.unite === "taux")
      ?.groupes[0]?.barres;
    expect(presence?.[1]).toEqual({ annee: 2027, valeur: null, hauteur: 0 });
  });

  it("sans aucune valeur, l'échelle des jours reste positive", () => {
    const vide: AnneeIndicateurs = {
      annee: 2027,
      incomplete: true,
      indicateurs: indicateursVides(),
    };
    const resultat = donneesGraphiques(comparer([vide]));
    expect(
      resultat.find((element) => element.unite === "jours")?.maximum,
    ).toBe(1);
  });
});
