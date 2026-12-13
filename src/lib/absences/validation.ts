import { estDateIso } from "@/lib/calendrier/dates";
import { estUuid, type Resultat } from "@/lib/organisation/validation";
import { FAMILLES_ABSENCE, type FamilleAbsence } from "./affichage";
import {
  DUREE_MAX_JOURS,
  nombreJoursPeriode,
  PORTIONS_DEBUT,
  PORTIONS_FIN,
  UNITES_DECOMPTE,
  type PortionDebut,
  type PortionFin,
  type UniteDecompte,
} from "./duree";

const LONGUEUR_MAX_NOM = 100;

function enObjet(entree: unknown): Record<string, unknown> | null {
  return typeof entree === "object" && entree !== null && !Array.isArray(entree)
    ? (entree as Record<string, unknown>)
    : null;
}

function texte(valeur: unknown): string {
  return typeof valeur === "string" ? valeur.trim() : "";
}

function lireBooleen(valeur: unknown): boolean {
  return valeur === true || valeur === "true" || valeur === "on";
}

function conclure<T>(erreurs: string[], valeur: T): Resultat<T> {
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur };
}

const ENTREE_INVALIDE: Resultat<never> = {
  ok: false,
  erreurs: ["Corps de requête invalide."],
};

export interface DonneesTypeAbsence {
  nom: string;
  famille: FamilleAbsence;
  unite: UniteDecompte;
  debiteSolde: boolean;
}

// Type d'absence : nom, famille, unité de décompte, débit du solde (EXG-011,
// EXG-012, liste extensible).
export function validerTypeAbsence(
  entree: unknown,
): Resultat<DonneesTypeAbsence> {
  const objet = enObjet(entree);
  if (!objet) {
    return ENTREE_INVALIDE;
  }
  const erreurs: string[] = [];
  const nom = texte(objet.nom);
  if (!nom) {
    erreurs.push("Le nom est obligatoire.");
  } else if (nom.length > LONGUEUR_MAX_NOM) {
    erreurs.push(`Le nom ne doit pas dépasser ${LONGUEUR_MAX_NOM} caractères.`);
  }
  const famille = texte(objet.famille);
  if (!(FAMILLES_ABSENCE as readonly string[]).includes(famille)) {
    erreurs.push(
      "La famille doit être CONGE, MALADIE, SPECIAL ou PARENTAL.",
    );
  }
  const unite = texte(objet.unite);
  if (!(UNITES_DECOMPTE as readonly string[]).includes(unite)) {
    erreurs.push(
      "L'unité doit être JOURS_OUVRES, JOURS_OUVRABLES ou HEURES.",
    );
  }
  return conclure(erreurs, {
    nom,
    famille: famille as FamilleAbsence,
    unite: unite as UniteDecompte,
    debiteSolde: lireBooleen(objet.debiteSolde),
  });
}

export interface DonneesAbsence {
  collaborateurId: string;
  typeAbsenceId: string;
  dateDebut: string;
  dateFin: string;
  portionDebut: PortionDebut;
  portionFin: PortionFin;
}

// Absence typée, saisie directement (QO-002). Aucun motif ni justificatif :
// tout champ supplémentaire est ignoré (EXG-011, QO-013).
export function validerAbsence(entree: unknown): Resultat<DonneesAbsence> {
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
  const dateDebut = texte(objet.dateDebut);
  if (!estDateIso(dateDebut)) {
    erreurs.push("La date de début est obligatoire (AAAA-MM-JJ).");
  }
  const dateFin = texte(objet.dateFin);
  if (!estDateIso(dateFin)) {
    erreurs.push("La date de fin est obligatoire (AAAA-MM-JJ).");
  }
  const portionDebut = texte(objet.portionDebut) || "JOURNEE";
  if (!(PORTIONS_DEBUT as readonly string[]).includes(portionDebut)) {
    erreurs.push("La portion de début doit être JOURNEE ou APRES_MIDI.");
  }
  const portionFin = texte(objet.portionFin) || "JOURNEE";
  if (!(PORTIONS_FIN as readonly string[]).includes(portionFin)) {
    erreurs.push("La portion de fin doit être JOURNEE ou MATIN.");
  }
  if (estDateIso(dateDebut) && estDateIso(dateFin)) {
    if (dateFin < dateDebut) {
      erreurs.push("La date de fin doit suivre la date de début.");
    } else {
      if (nombreJoursPeriode(dateDebut, dateFin) > DUREE_MAX_JOURS) {
        erreurs.push(
          `L'absence ne peut pas dépasser ${DUREE_MAX_JOURS} jours.`,
        );
      }
      if (
        dateDebut === dateFin &&
        portionDebut === "APRES_MIDI" &&
        portionFin === "MATIN"
      ) {
        erreurs.push(
          "Une absence d'un seul jour ne peut pas commencer l'après-midi et finir le matin.",
        );
      }
    }
  }
  return conclure(erreurs, {
    collaborateurId,
    typeAbsenceId,
    dateDebut,
    dateFin,
    portionDebut: portionDebut as PortionDebut,
    portionFin: portionFin as PortionFin,
  });
}

export interface FiltresAbsences {
  collaborateurId: string | null;
  debut: string | null;
  fin: string | null;
}

// Filtres de la liste des absences : collaborateur et période (facultatifs).
export function validerFiltresAbsences(brut: {
  collaborateurId?: string | null;
  debut?: string | null;
  fin?: string | null;
}): Resultat<FiltresAbsences> {
  const erreurs: string[] = [];
  const collaborateurId = texte(brut.collaborateurId) || null;
  if (collaborateurId !== null && !estUuid(collaborateurId)) {
    erreurs.push("Le collaborateur est invalide.");
  }
  const debut = texte(brut.debut) || null;
  if (debut !== null && !estDateIso(debut)) {
    erreurs.push("La date de début du filtre est invalide (AAAA-MM-JJ).");
  }
  const fin = texte(brut.fin) || null;
  if (fin !== null && !estDateIso(fin)) {
    erreurs.push("La date de fin du filtre est invalide (AAAA-MM-JJ).");
  }
  return conclure(erreurs, { collaborateurId, debut, fin });
}
