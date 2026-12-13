"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import { MESSAGE_ECRITURE_DESACTIVEE } from "@/lib/organisation/api";
import { estUuid } from "@/lib/organisation/validation";
import {
  arbitrerEntree,
  creerAssignation,
  creerCategorie,
  modifierCategorie,
} from "@/lib/planning/service";
import {
  validerAssignation,
  validerCategorie,
} from "@/lib/planning/validation";

const PAGE_CATEGORIES = "/categories";
const PAGE_PLANNING = "/planning";
const MOTIF_RETOUR = /^\/(planning|categories)(\?[^#\s]*)?$/;

function formulaire(formData: FormData): Record<string, string> {
  const valeurs: Record<string, string> = {};
  for (const [nom, valeur] of formData.entries()) {
    if (typeof valeur === "string") {
      valeurs[nom] = valeur;
    }
  }
  return valeurs;
}

// Retour vers une page de l'application uniquement (pas de redirection ouverte).
function lireRetour(valeurs: Record<string, string>, defaut: string): string {
  const retour = valeurs.retour ?? "";
  return MOTIF_RETOUR.test(retour) ? retour : defaut;
}

function retourner(cible: string, message?: string, erreurs?: string[]): never {
  revalidatePath(PAGE_PLANNING);
  revalidatePath(PAGE_CATEGORIES);
  const url = new URL(cible, "http://localhost");
  url.searchParams.delete("message");
  url.searchParams.delete("erreur");
  if (erreurs && erreurs.length > 0) {
    url.searchParams.set("erreur", erreurs.join(" "));
  } else if (message) {
    url.searchParams.set("message", message);
  }
  redirect(`${url.pathname}${url.search}`);
}

function verifierEcriture(cible: string): void {
  if (!ecritureOrganisationActivee()) {
    retourner(cible, undefined, [MESSAGE_ECRITURE_DESACTIVEE]);
  }
}

export async function creerCategorieAction(formData: FormData): Promise<void> {
  verifierEcriture(PAGE_CATEGORIES);
  const validation = validerCategorie(formulaire(formData));
  if (!validation.ok) {
    return retourner(PAGE_CATEGORIES, undefined, validation.erreurs);
  }
  const resultat = await creerCategorie(obtenirDb(), validation.valeur);
  return resultat.ok
    ? retourner(PAGE_CATEGORIES, "Catégorie créée.")
    : retourner(PAGE_CATEGORIES, undefined, resultat.erreurs);
}

export async function modifierCategorieAction(
  formData: FormData,
): Promise<void> {
  verifierEcriture(PAGE_CATEGORIES);
  const valeurs = formulaire(formData);
  const id = valeurs.id?.trim() ?? "";
  if (!estUuid(id)) {
    return retourner(PAGE_CATEGORIES, undefined, ["Identifiant invalide."]);
  }
  const validation = validerCategorie(valeurs);
  if (!validation.ok) {
    return retourner(PAGE_CATEGORIES, undefined, validation.erreurs);
  }
  const resultat = await modifierCategorie(obtenirDb(), id, validation.valeur);
  return resultat.ok
    ? retourner(PAGE_CATEGORIES, "Catégorie modifiée.")
    : retourner(PAGE_CATEGORIES, undefined, resultat.erreurs);
}

export async function creerAssignationAction(
  formData: FormData,
): Promise<void> {
  const valeurs = formulaire(formData);
  const retour = lireRetour(valeurs, PAGE_PLANNING);
  verifierEcriture(retour);
  const validation = validerAssignation(valeurs);
  if (!validation.ok) {
    return retourner(retour, undefined, validation.erreurs);
  }
  const resultat = await creerAssignation(obtenirDb(), validation.valeur);
  return resultat.ok
    ? retourner(
        retour,
        `Assignation créée : ${resultat.valeur.nombreEntrees} entrée(s) de planning.`,
      )
    : retourner(retour, undefined, resultat.erreurs);
}

export async function arbitrerAction(formData: FormData): Promise<void> {
  const valeurs = formulaire(formData);
  const retour = lireRetour(valeurs, PAGE_PLANNING);
  verifierEcriture(retour);
  const entreeId = valeurs.entreeId?.trim() ?? "";
  if (!estUuid(entreeId)) {
    return retourner(retour, undefined, ["Entrée invalide."]);
  }
  const resultat = await arbitrerEntree(obtenirDb(), entreeId);
  return resultat.ok
    ? retourner(retour, "Assignation retenue.")
    : retourner(retour, undefined, resultat.erreurs);
}
