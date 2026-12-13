import { estDateIso } from "@/lib/calendrier/dates";
import { estZoneScolaire, type ZoneScolaire } from "@/lib/calendrier/types";

export const ROLES = ["COLLABORATEUR", "MANAGER", "ADMINISTRATEUR"] as const;
export type Role = (typeof ROLES)[number];

export type Resultat<T> =
  | { ok: true; valeur: T }
  | { ok: false; erreurs: string[] };

const MOTIF_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOTIF_COULEUR = /^#[0-9a-f]{6}$/i;
const MOTIF_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LONGUEUR_MAX_NOM = 100;
const LONGUEUR_MAX_EMAIL = 254;

export function estUuid(valeur: string): boolean {
  return MOTIF_UUID.test(valeur);
}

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

function lireNom(valeur: unknown, erreurs: string[]): string {
  const nom = texte(valeur);
  if (!nom) {
    erreurs.push("Le nom est obligatoire.");
  } else if (nom.length > LONGUEUR_MAX_NOM) {
    erreurs.push(`Le nom ne doit pas dépasser ${LONGUEUR_MAX_NOM} caractères.`);
  }
  return nom;
}

function lireCouleur(valeur: unknown, erreurs: string[]): string {
  const couleur = texte(valeur);
  if (!MOTIF_COULEUR.test(couleur)) {
    erreurs.push("La couleur doit être au format #RRGGBB.");
    return "";
  }
  return couleur.toUpperCase();
}

function lireIdentifiant(
  valeur: unknown,
  erreurs: string[],
  message: string,
): string {
  const identifiant = texte(valeur);
  if (!estUuid(identifiant)) {
    erreurs.push(message);
    return "";
  }
  return identifiant;
}

function lireIdentifiantOptionnel(
  valeur: unknown,
  erreurs: string[],
  message: string,
): string | null {
  const identifiant = texte(valeur);
  if (!identifiant) {
    return null;
  }
  if (!estUuid(identifiant)) {
    erreurs.push(message);
    return null;
  }
  return identifiant;
}

function lireDate(valeur: unknown, erreurs: string[], message: string): string {
  const date = texte(valeur);
  if (!estDateIso(date)) {
    erreurs.push(message);
    return "";
  }
  return date;
}

function lireDateOptionnelle(
  valeur: unknown,
  erreurs: string[],
  message: string,
): string | null {
  const date = texte(valeur);
  if (!date) {
    return null;
  }
  if (!estDateIso(date)) {
    erreurs.push(message);
    return null;
  }
  return date;
}

function lireZone(valeur: unknown, erreurs: string[]): ZoneScolaire | null {
  const zone = texte(valeur);
  if (!zone) {
    return null;
  }
  if (!estZoneScolaire(zone)) {
    erreurs.push("La zone scolaire doit être A, B ou C.");
    return null;
  }
  return zone;
}

export interface DonneesDepartement {
  nom: string;
  couleur: string;
}

export function validerDepartement(
  entree: unknown,
): Resultat<DonneesDepartement> {
  const objet = enObjet(entree);
  if (!objet) {
    return ENTREE_INVALIDE;
  }
  const erreurs: string[] = [];
  const nom = lireNom(objet.nom, erreurs);
  const couleur = lireCouleur(objet.couleur, erreurs);
  return conclure(erreurs, { nom, couleur });
}

export interface DonneesEquipe {
  departementId: string;
  nom: string;
  couleur: string;
}

export function validerEquipe(entree: unknown): Resultat<DonneesEquipe> {
  const objet = enObjet(entree);
  if (!objet) {
    return ENTREE_INVALIDE;
  }
  const erreurs: string[] = [];
  const departementId = lireIdentifiant(
    objet.departementId,
    erreurs,
    "Le département est obligatoire.",
  );
  const nom = lireNom(objet.nom, erreurs);
  const couleur = lireCouleur(objet.couleur, erreurs);
  return conclure(erreurs, { departementId, nom, couleur });
}

export interface DonneesCollaborateur {
  equipeId: string;
  managerId: string | null;
  zoneScolaireCode: ZoneScolaire | null;
  nom: string;
  email: string;
  role: Role;
  dateEntree: string;
  dateSortie: string | null;
}

export function validerCollaborateur(
  entree: unknown,
): Resultat<DonneesCollaborateur> {
  const objet = enObjet(entree);
  if (!objet) {
    return ENTREE_INVALIDE;
  }
  const erreurs: string[] = [];
  const equipeId = lireIdentifiant(
    objet.equipeId,
    erreurs,
    "L'équipe est obligatoire.",
  );
  const managerId = lireIdentifiantOptionnel(
    objet.managerId,
    erreurs,
    "Le manager est invalide.",
  );
  const zoneScolaireCode = lireZone(objet.zoneScolaireCode, erreurs);
  const nom = lireNom(objet.nom, erreurs);
  const email = texte(objet.email).toLowerCase();
  if (!MOTIF_EMAIL.test(email) || email.length > LONGUEUR_MAX_EMAIL) {
    erreurs.push("L'adresse e-mail est invalide.");
  }
  const roleBrut = texte(objet.role);
  if (!(ROLES as readonly string[]).includes(roleBrut)) {
    erreurs.push("Le rôle doit être COLLABORATEUR, MANAGER ou ADMINISTRATEUR.");
  }
  const dateEntree = lireDate(
    objet.dateEntree,
    erreurs,
    "La date d'entrée est obligatoire (AAAA-MM-JJ).",
  );
  const dateSortie = lireDateOptionnelle(
    objet.dateSortie,
    erreurs,
    "La date de sortie est invalide (AAAA-MM-JJ).",
  );
  if (dateEntree && dateSortie && dateSortie < dateEntree) {
    erreurs.push("La date de sortie doit suivre la date d'entrée.");
  }
  return conclure(erreurs, {
    equipeId,
    managerId,
    zoneScolaireCode,
    nom,
    email,
    role: roleBrut as Role,
    dateEntree,
    dateSortie,
  });
}

export interface DonneesConfiguration {
  zoneScolaireCode: ZoneScolaire | null;
}

export function validerConfiguration(
  entree: unknown,
): Resultat<DonneesConfiguration> {
  const objet = enObjet(entree);
  if (!objet) {
    return ENTREE_INVALIDE;
  }
  const erreurs: string[] = [];
  const zoneScolaireCode = lireZone(objet.zoneScolaireCode, erreurs);
  return conclure(erreurs, { zoneScolaireCode });
}
