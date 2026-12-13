import {
  tauxPresence,
  tauxTeletravail,
  type Indicateurs,
} from "./agregation";

// Comparaison des indicateurs entre plusieurs années (EXG-028, QO-030,
// point 9). Fonctions pures. L'année de référence est la plus ancienne : pour
// chaque autre année, l'écart est exprimé en valeur (jours, nombre, ou points
// de pourcentage pour les taux) et en pourcentage de la valeur de référence.

export const NOMBRE_ANNEES_MAX = 5;

export type UniteMetrique = "jours" | "nombre" | "taux";
export type GroupeMetrique =
  | "contexte"
  | "taux"
  | "absence"
  | "absence-type"
  | "categorie";

export interface AnneeIndicateurs {
  annee: number;
  incomplete: boolean;
  indicateurs: Indicateurs;
}

export interface ValeurAnnee {
  annee: number;
  // Un taux est un rapport entre 0 et 1 ; null s'il n'est pas calculable.
  valeur: number | null;
}

export interface EcartAnnee {
  annee: number;
  // Points de pourcentage pour un taux, sinon dans l'unité de la métrique.
  ecart: number | null;
  // Variation relative par rapport à la référence, en pourcentage ; null si
  // la référence est nulle ou non calculable.
  ecartPourcentage: number | null;
}

export interface LigneComparaison {
  cle: string;
  libelle: string;
  groupe: GroupeMetrique;
  unite: UniteMetrique;
  valeurs: ValeurAnnee[];
  ecarts: EcartAnnee[];
}

export interface Comparaison {
  annees: number[];
  reference: number;
  incompletes: number[];
  lignes: LigneComparaison[];
}

function arrondir(valeur: number): number {
  return Math.round(valeur * 100) / 100 || 0;
}

function calculerEcart(
  annee: number,
  valeur: number | null,
  reference: number | null,
  unite: UniteMetrique,
): EcartAnnee {
  if (valeur === null || reference === null) {
    return { annee, ecart: null, ecartPourcentage: null };
  }
  const difference = valeur - reference;
  return {
    annee,
    ecart: arrondir(unite === "taux" ? difference * 100 : difference),
    ecartPourcentage:
      reference === 0 ? null : arrondir((difference / reference) * 100),
  };
}

function ligne(
  cle: string,
  libelle: string,
  groupe: GroupeMetrique,
  unite: UniteMetrique,
  valeurs: ValeurAnnee[],
): LigneComparaison {
  const reference = valeurs[0]?.valeur ?? null;
  return {
    cle,
    libelle,
    groupe,
    unite,
    valeurs,
    ecarts: valeurs
      .slice(1)
      .map((courante) =>
        calculerEcart(courante.annee, courante.valeur, reference, unite),
      ),
  };
}

function comparerNoms(a: string, b: string): number {
  return a.localeCompare(b, "fr");
}

// De une à cinq années distinctes (une seule année : tableau de bord simple,
// sans écart). Les valeurs et les écarts suivent l'ordre chronologique.
export function comparer(donnees: readonly AnneeIndicateurs[]): Comparaison {
  if (donnees.length < 1 || donnees.length > NOMBRE_ANNEES_MAX) {
    throw new RangeError(
      `Le nombre d'années doit être compris entre 1 et ${NOMBRE_ANNEES_MAX}.`,
    );
  }
  const triees = [...donnees].sort((a, b) => a.annee - b.annee);
  if (new Set(triees.map((element) => element.annee)).size !== triees.length) {
    throw new RangeError("Les années comparées doivent être distinctes.");
  }
  const premiere = triees[0];
  if (!premiere) {
    throw new RangeError("Aucune année à comparer.");
  }

  const valeurs = (
    lire: (indicateurs: Indicateurs) => number | null,
  ): ValeurAnnee[] =>
    triees.map((element) => ({
      annee: element.annee,
      valeur: lire(element.indicateurs),
    }));

  const lignes: LigneComparaison[] = [
    ligne(
      "jours-ouvres",
      "Jours ouvrés de la période",
      "contexte",
      "jours",
      valeurs((i) => i.joursOuvres),
    ),
    ligne(
      "taux-presence",
      "Taux de présence",
      "taux",
      "taux",
      valeurs(tauxPresence),
    ),
    ligne(
      "taux-teletravail",
      "Taux de télétravail",
      "taux",
      "taux",
      valeurs(tauxTeletravail),
    ),
    ligne(
      "jours-absence",
      "Jours d'absence",
      "absence",
      "jours",
      valeurs((i) => i.joursAbsence),
    ),
    ligne(
      "nombre-absences",
      "Nombre d'absences",
      "absence",
      "nombre",
      valeurs((i) => i.nombreAbsences),
    ),
  ];

  const libellesAbsence = new Set<string>();
  for (const element of triees) {
    for (const absence of element.indicateurs.absences) {
      libellesAbsence.add(absence.libelle);
    }
  }
  for (const libelle of [...libellesAbsence].sort(comparerNoms)) {
    lignes.push(
      ligne(
        `absence-${libelle}`,
        libelle,
        "absence-type",
        "jours",
        valeurs(
          (i) => i.absences.find((a) => a.libelle === libelle)?.jours ?? 0,
        ),
      ),
    );
  }

  // Une catégorie est identifiée par son identifiant ; son libellé est le plus
  // récent des années comparées. Une catégorie absente d'une année y vaut 0.
  const categories = new Map<string, string>();
  for (const element of triees) {
    for (const categorie of element.indicateurs.categories) {
      categories.set(categorie.categorieId, categorie.nom);
    }
  }
  const ordonnees = [...categories.entries()].sort((a, b) =>
    comparerNoms(a[1], b[1]),
  );
  for (const [categorieId, nom] of ordonnees) {
    lignes.push(
      ligne(
        `categorie-${categorieId}`,
        nom,
        "categorie",
        "jours",
        valeurs(
          (i) =>
            i.categories.find((c) => c.categorieId === categorieId)?.jours ?? 0,
        ),
      ),
    );
  }

  return {
    annees: triees.map((element) => element.annee),
    reference: premiere.annee,
    incompletes: triees
      .filter((element) => element.incomplete)
      .map((element) => element.annee),
    lignes,
  };
}

export interface BarreGraphique {
  annee: number;
  // En jours, ou en pourcentage (0 à 100) pour les taux ; null si non
  // calculable.
  valeur: number | null;
  // Hauteur relative entre 0 et 1.
  hauteur: number;
}

export interface GroupeGraphique {
  cle: string;
  libelle: string;
  barres: BarreGraphique[];
}

export interface Graphique {
  unite: "jours" | "taux";
  titre: string;
  maximum: number;
  groupes: GroupeGraphique[];
}

function construireGraphique(
  unite: "jours" | "taux",
  titre: string,
  lignes: readonly LigneComparaison[],
  facteur: number,
  maximumFixe: number | null,
): Graphique {
  const groupes = lignes.map((element) => ({
    cle: element.cle,
    libelle: element.libelle,
    barres: element.valeurs.map((courante) => ({
      annee: courante.annee,
      valeur:
        courante.valeur === null ? null : arrondir(courante.valeur * facteur),
      hauteur: 0,
    })),
  }));
  const plusGrand = Math.max(
    0,
    ...groupes.flatMap((groupe) =>
      groupe.barres.map((barre) => barre.valeur ?? 0),
    ),
  );
  const maximum = maximumFixe ?? (plusGrand > 0 ? plusGrand : 1);
  return {
    unite,
    titre,
    maximum,
    groupes: groupes.map((groupe) => ({
      ...groupe,
      barres: groupe.barres.map((barre) => ({
        ...barre,
        hauteur:
          barre.valeur === null ? 0 : Math.min(1, barre.valeur / maximum),
      })),
    })),
  };
}

// Données des graphiques en barres côte à côte : un graphique pour les taux
// (en %) et un pour les jours (absences et catégories). Les jours ouvrés, le
// nombre d'absences et la ventilation par type n'y figurent pas : ils restent
// dans le tableau.
export function donneesGraphiques(comparaison: Comparaison): Graphique[] {
  const taux = comparaison.lignes.filter((element) => element.groupe === "taux");
  const jours = comparaison.lignes.filter(
    (element) =>
      element.unite === "jours" &&
      (element.groupe === "absence" || element.groupe === "categorie"),
  );
  const graphiques: Graphique[] = [];
  if (taux.length > 0) {
    graphiques.push(
      construireGraphique("taux", "Taux (en %)", taux, 100, 100),
    );
  }
  if (jours.length > 0) {
    graphiques.push(
      construireGraphique("jours", "Jours", jours, 1, null),
    );
  }
  return graphiques;
}
