import type { GroupeMetrique, UniteMetrique } from "./comparaison";

// Mise en forme du tableau de bord (français : virgule décimale, « — » pour
// une valeur non calculable). Fonctions pures.

export const NON_CALCULABLE = "—";

export const LIBELLES_GROUPE: Record<GroupeMetrique, string> = {
  contexte: "Période",
  taux: "Taux",
  absence: "Absences",
  "absence-type": "Absences par type",
  categorie: "Jours par catégorie",
};

// Une couleur par année comparée (cinq années au plus, QO-030).
const COULEURS_ANNEES = ["#1E88E5", "#FB8C00", "#43A047", "#8E24AA", "#6D4C41"];

export function couleurAnnee(index: number): string {
  return COULEURS_ANNEES[index % COULEURS_ANNEES.length] ?? "#1E88E5";
}

function virgule(valeur: number, decimales: number): string {
  return valeur.toFixed(decimales).replace(".", ",");
}

// Nombre de jours ou nombre d'absences : au plus deux décimales.
export function formatNombre(valeur: number | null): string {
  if (valeur === null) {
    return NON_CALCULABLE;
  }
  return String(Number(valeur.toFixed(2))).replace(".", ",");
}

// Un taux est un rapport entre 0 et 1, affiché en pourcentage.
export function formatTaux(ratio: number | null): string {
  return ratio === null ? NON_CALCULABLE : `${virgule(ratio * 100, 1)} %`;
}

function signe(valeur: number): string {
  if (valeur > 0) {
    return "+";
  }
  return valeur < 0 ? "−" : "";
}

// Écart en valeur : points de pourcentage pour un taux.
export function formatEcart(
  ecart: number | null,
  unite: UniteMetrique,
): string {
  if (ecart === null) {
    return NON_CALCULABLE;
  }
  const absolu = Math.abs(ecart);
  const texte = unite === "taux" ? `${virgule(absolu, 1)} pts` : formatNombre(absolu);
  return `${signe(ecart)}${texte}`;
}

export function formatEcartPourcentage(pourcentage: number | null): string {
  if (pourcentage === null) {
    return NON_CALCULABLE;
  }
  return `${signe(pourcentage)}${virgule(Math.abs(pourcentage), 1)} %`;
}

export function tronquer(libelle: string, maximum = 18): string {
  return libelle.length <= maximum
    ? libelle
    : `${libelle.slice(0, maximum - 1)}…`;
}
