import { estDateIso } from "@/lib/calendrier/dates";
import { estUuid, type Resultat } from "@/lib/organisation/validation";
import { TYPES_CIBLE, type TypeCible } from "./assignations";

const MOTIF_COULEUR = /^#[0-9a-f]{6}$/i;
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

export interface DonneesCategorie {
  nom: string;
  couleur: string;
  archivee: boolean;
}

// Catégorie : nom, couleur, archivée (EXG-020, QO-027).
export function validerCategorie(entree: unknown): Resultat<DonneesCategorie> {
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
  const couleurBrute = texte(objet.couleur);
  if (!MOTIF_COULEUR.test(couleurBrute)) {
    erreurs.push("La couleur doit être au format #RRGGBB.");
  }
  return conclure(erreurs, {
    nom,
    couleur: couleurBrute.toUpperCase(),
    archivee: lireBooleen(objet.archivee),
  });
}

export interface DonneesAssignation {
  categorieId: string;
  cibleType: TypeCible;
  cibleId: string | null;
  dateDebut: string;
  dateFin: string;
}

// Assignation à un collaborateur, un département (service) ou à toute
// l'entreprise, en jours entiers (EXG-022 à EXG-024, QO-027).
export function validerAssignation(
  entree: unknown,
): Resultat<DonneesAssignation> {
  const objet = enObjet(entree);
  if (!objet) {
    return ENTREE_INVALIDE;
  }
  const erreurs: string[] = [];
  const categorieId = texte(objet.categorieId);
  if (!estUuid(categorieId)) {
    erreurs.push("La catégorie est obligatoire.");
  }
  const typeBrut = texte(objet.cibleType);
  if (!(TYPES_CIBLE as readonly string[]).includes(typeBrut)) {
    erreurs.push(
      "La cible doit être COLLABORATEUR, DEPARTEMENT ou ENTREPRISE.",
    );
  }
  const cibleType = typeBrut as TypeCible;
  let cibleId: string | null = null;
  if (cibleType === "COLLABORATEUR" || cibleType === "DEPARTEMENT") {
    const identifiant = texte(objet.cibleId);
    if (estUuid(identifiant)) {
      cibleId = identifiant;
    } else {
      erreurs.push(
        cibleType === "COLLABORATEUR"
          ? "Le collaborateur ciblé est obligatoire."
          : "Le département ciblé est obligatoire.",
      );
    }
  }
  const dateDebut = texte(objet.dateDebut);
  if (!estDateIso(dateDebut)) {
    erreurs.push("La date de début est obligatoire (AAAA-MM-JJ).");
  }
  const dateFin = texte(objet.dateFin);
  if (!estDateIso(dateFin)) {
    erreurs.push("La date de fin est obligatoire (AAAA-MM-JJ).");
  }
  if (estDateIso(dateDebut) && estDateIso(dateFin) && dateFin < dateDebut) {
    erreurs.push("La date de fin doit suivre la date de début.");
  }
  return conclure(erreurs, {
    categorieId,
    cibleType,
    cibleId,
    dateDebut,
    dateFin,
  });
}
