import { estUuid, type Resultat } from "@/lib/organisation/validation";

// Validation de la saisie des droits et des filtres des soldes (QO-029).
// Aucun taux d'acquisition ni plafond de report : l'acquis et le report sont
// saisis (QO-004 non tranchée).

export const ANNEE_MIN = 2000;
export const ANNEE_MAX = 2100;
// Limite de la colonne numeric(6, 2).
export const MONTANT_MAX = 9999.99;

function enObjet(entree: unknown): Record<string, unknown> | null {
  return typeof entree === "object" && entree !== null && !Array.isArray(entree)
    ? (entree as Record<string, unknown>)
    : null;
}

function texte(valeur: unknown): string {
  return typeof valeur === "string" ? valeur.trim() : "";
}

function conclure<T>(erreurs: string[], valeur: T): Resultat<T> {
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur };
}

const ENTREE_INVALIDE: Resultat<never> = {
  ok: false,
  erreurs: ["Corps de requête invalide."],
};

// Montant positif ou nul, au plus deux décimales, virgule ou point acceptés
// pour une saisie en formulaire.
export function lireMontant(valeur: unknown): number | null {
  if (typeof valeur === "number") {
    return Number.isFinite(valeur) &&
      valeur >= 0 &&
      valeur <= MONTANT_MAX &&
      Math.round(valeur * 100) / 100 === valeur
      ? valeur
      : null;
  }
  if (typeof valeur === "string") {
    const net = valeur.trim().replace(",", ".");
    return /^\d{1,4}(\.\d{1,2})?$/.test(net) ? Number(net) : null;
  }
  return null;
}

export function lireAnnee(valeur: unknown): number | null {
  let annee: number | null = null;
  if (typeof valeur === "number" && Number.isInteger(valeur)) {
    annee = valeur;
  } else if (typeof valeur === "string" && /^\d{4}$/.test(valeur.trim())) {
    annee = Number(valeur.trim());
  }
  return annee !== null && annee >= ANNEE_MIN && annee <= ANNEE_MAX
    ? annee
    : null;
}

export interface DonneesDroits {
  collaborateurId: string;
  typeAbsenceId: string;
  annee: number;
  acquis: number;
  report: number;
}

// Droits d'un collaborateur pour un type et une année civile : saisie manuelle
// de l'acquis et du report.
export function validerDroits(entree: unknown): Resultat<DonneesDroits> {
  const objet = enObjet(entree);
  if (!objet) {
    return ENTREE_INVALIDE;
  }
  const erreurs: string[] = [];
  const collaborateurId = texte(objet.collaborateurId);
  if (!estUuid(collaborateurId)) {
    erreurs.push("Le collaborateur est obligatoire.");
  }
  const typeAbsenceId = texte(objet.typeAbsenceId);
  if (!estUuid(typeAbsenceId)) {
    erreurs.push("Le type d'absence est obligatoire.");
  }
  const annee = lireAnnee(objet.annee);
  if (annee === null) {
    erreurs.push(
      `L'année doit être une année civile entre ${ANNEE_MIN} et ${ANNEE_MAX}.`,
    );
  }
  const acquis = lireMontant(objet.acquis);
  if (acquis === null) {
    erreurs.push(
      "L'acquis doit être un nombre positif ou nul, avec au plus deux décimales, jusqu'à 9999,99.",
    );
  }
  const report = lireMontant(objet.report);
  if (report === null) {
    erreurs.push(
      "Le report doit être un nombre positif ou nul, avec au plus deux décimales, jusqu'à 9999,99.",
    );
  }
  return conclure(erreurs, {
    collaborateurId,
    typeAbsenceId,
    annee: annee ?? 0,
    acquis: acquis ?? 0,
    report: report ?? 0,
  });
}

export interface FiltresSoldes {
  annee: number | null;
  equipeId: string | null;
}

// Filtres de la liste des soldes : année civile et équipe (facultatifs).
export function validerFiltresSoldes(brut: {
  annee?: string | null;
  equipeId?: string | null;
}): Resultat<FiltresSoldes> {
  const erreurs: string[] = [];
  const anneeBrute = texte(brut.annee);
  let annee: number | null = null;
  if (anneeBrute) {
    annee = lireAnnee(anneeBrute);
    if (annee === null) {
      erreurs.push("L'année du filtre est invalide.");
    }
  }
  const equipeId = texte(brut.equipeId) || null;
  if (equipeId !== null && !estUuid(equipeId)) {
    erreurs.push("L'équipe du filtre est invalide.");
  }
  return conclure(erreurs, { annee, equipeId });
}

export interface FiltresJournal {
  collaborateurId: string | null;
  annee: number | null;
}

// Filtres du journal d'audit : collaborateur et année (facultatifs).
export function validerFiltresJournal(brut: {
  collaborateurId?: string | null;
  annee?: string | null;
}): Resultat<FiltresJournal> {
  const erreurs: string[] = [];
  const collaborateurId = texte(brut.collaborateurId) || null;
  if (collaborateurId !== null && !estUuid(collaborateurId)) {
    erreurs.push("Le collaborateur du filtre est invalide.");
  }
  const anneeBrute = texte(brut.annee);
  let annee: number | null = null;
  if (anneeBrute) {
    annee = lireAnnee(anneeBrute);
    if (annee === null) {
      erreurs.push("L'année du filtre est invalide.");
    }
  }
  return conclure(erreurs, { collaborateurId, annee });
}
