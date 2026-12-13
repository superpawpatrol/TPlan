// Présentation des absences dans le planning et les listes. Le type
// « maladie » est affiché « Absent » pour tous : sans authentification, les
// lecteurs ne sont pas distinguables (QO-013, QO-028).

export const FAMILLES_ABSENCE = [
  "CONGE",
  "MALADIE",
  "SPECIAL",
  "PARENTAL",
] as const;
export type FamilleAbsence = (typeof FAMILLES_ABSENCE)[number];

export const LIBELLE_ABSENT = "Absent";

// Couleur par famille : le modèle n'a pas de couleur de type (QO-028).
const COULEURS: Record<FamilleAbsence, string> = {
  CONGE: "#3949AB",
  MALADIE: "#757575",
  SPECIAL: "#6D4C41",
  PARENTAL: "#C2185B",
};

const LIBELLES_FAMILLE: Record<FamilleAbsence, string> = {
  CONGE: "Congé",
  MALADIE: LIBELLE_ABSENT,
  SPECIAL: "Congé spécial",
  PARENTAL: "Congé parental",
};

export interface PresentationAbsence {
  libelle: string;
  couleur: string;
}

export function presenterAbsence(
  nomType: string,
  famille: FamilleAbsence,
): PresentationAbsence {
  return {
    libelle: famille === "MALADIE" ? LIBELLE_ABSENT : nomType,
    couleur: COULEURS[famille],
  };
}

export const LEGENDE_ABSENCES: readonly PresentationAbsence[] =
  FAMILLES_ABSENCE.map((famille) => ({
    libelle: LIBELLES_FAMILLE[famille],
    couleur: COULEURS[famille],
  }));

export const LIBELLES_UNITE = {
  JOURS_OUVRES: "jours ouvrés",
  JOURS_OUVRABLES: "jours ouvrables",
  HEURES: "heures",
} as const;
