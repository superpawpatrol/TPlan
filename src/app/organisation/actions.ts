"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import { MESSAGE_ECRITURE_DESACTIVEE } from "@/lib/organisation/api";
import {
  creerCollaborateur,
  creerDepartement,
  creerEquipe,
  definirZoneParDefaut,
  modifierCollaborateur,
  modifierDepartement,
  modifierEquipe,
  supprimerCollaborateur,
  supprimerDepartement,
  supprimerEquipe,
} from "@/lib/organisation/service";
import {
  estUuid,
  validerCollaborateur,
  validerConfiguration,
  validerDepartement,
  validerEquipe,
} from "@/lib/organisation/validation";

function formulaire(formData: FormData): Record<string, string> {
  const valeurs: Record<string, string> = {};
  for (const [nom, valeur] of formData.entries()) {
    if (typeof valeur === "string") {
      valeurs[nom] = valeur;
    }
  }
  return valeurs;
}

function retourner(message?: string, erreurs?: string[]): never {
  revalidatePath("/organisation");
  revalidatePath("/planning");
  const parametres = new URLSearchParams();
  if (erreurs && erreurs.length > 0) {
    parametres.set("erreur", erreurs.join(" "));
  } else if (message) {
    parametres.set("message", message);
  }
  redirect(`/organisation?${parametres.toString()}`);
}

function verifierEcriture(): void {
  if (!ecritureOrganisationActivee()) {
    retourner(undefined, [MESSAGE_ECRITURE_DESACTIVEE]);
  }
}

function lireId(valeurs: Record<string, string>): string {
  const id = valeurs.id?.trim() ?? "";
  if (!estUuid(id)) {
    retourner(undefined, ["Identifiant invalide."]);
  }
  return id;
}

export async function definirZoneAction(formData: FormData): Promise<void> {
  verifierEcriture();
  const validation = validerConfiguration(formulaire(formData));
  if (!validation.ok) {
    return retourner(undefined, validation.erreurs);
  }
  await definirZoneParDefaut(obtenirDb(), validation.valeur.zoneScolaireCode);
  return retourner("Zone scolaire par défaut enregistrée.");
}

export async function creerDepartementAction(formData: FormData): Promise<void> {
  verifierEcriture();
  const validation = validerDepartement(formulaire(formData));
  if (!validation.ok) {
    return retourner(undefined, validation.erreurs);
  }
  const resultat = await creerDepartement(obtenirDb(), validation.valeur);
  return resultat.ok
    ? retourner("Département créé.")
    : retourner(undefined, resultat.erreurs);
}

export async function modifierDepartementAction(
  formData: FormData,
): Promise<void> {
  verifierEcriture();
  const valeurs = formulaire(formData);
  const id = lireId(valeurs);
  const validation = validerDepartement(valeurs);
  if (!validation.ok) {
    return retourner(undefined, validation.erreurs);
  }
  const resultat = await modifierDepartement(obtenirDb(), id, validation.valeur);
  return resultat.ok
    ? retourner("Département modifié.")
    : retourner(undefined, resultat.erreurs);
}

export async function supprimerDepartementAction(
  formData: FormData,
): Promise<void> {
  verifierEcriture();
  const id = lireId(formulaire(formData));
  const resultat = await supprimerDepartement(obtenirDb(), id);
  return resultat.ok
    ? retourner("Département supprimé.")
    : retourner(undefined, resultat.erreurs);
}

export async function creerEquipeAction(formData: FormData): Promise<void> {
  verifierEcriture();
  const validation = validerEquipe(formulaire(formData));
  if (!validation.ok) {
    return retourner(undefined, validation.erreurs);
  }
  const resultat = await creerEquipe(obtenirDb(), validation.valeur);
  return resultat.ok
    ? retourner("Équipe créée.")
    : retourner(undefined, resultat.erreurs);
}

export async function modifierEquipeAction(formData: FormData): Promise<void> {
  verifierEcriture();
  const valeurs = formulaire(formData);
  const id = lireId(valeurs);
  const validation = validerEquipe(valeurs);
  if (!validation.ok) {
    return retourner(undefined, validation.erreurs);
  }
  const resultat = await modifierEquipe(obtenirDb(), id, validation.valeur);
  return resultat.ok
    ? retourner("Équipe modifiée.")
    : retourner(undefined, resultat.erreurs);
}

export async function supprimerEquipeAction(formData: FormData): Promise<void> {
  verifierEcriture();
  const id = lireId(formulaire(formData));
  const resultat = await supprimerEquipe(obtenirDb(), id);
  return resultat.ok
    ? retourner("Équipe supprimée.")
    : retourner(undefined, resultat.erreurs);
}

export async function creerCollaborateurAction(
  formData: FormData,
): Promise<void> {
  verifierEcriture();
  const validation = validerCollaborateur(formulaire(formData));
  if (!validation.ok) {
    return retourner(undefined, validation.erreurs);
  }
  const resultat = await creerCollaborateur(obtenirDb(), validation.valeur);
  return resultat.ok
    ? retourner("Collaborateur créé.")
    : retourner(undefined, resultat.erreurs);
}

export async function modifierCollaborateurAction(
  formData: FormData,
): Promise<void> {
  verifierEcriture();
  const valeurs = formulaire(formData);
  const id = lireId(valeurs);
  const validation = validerCollaborateur(valeurs);
  if (!validation.ok) {
    return retourner(undefined, validation.erreurs);
  }
  const resultat = await modifierCollaborateur(
    obtenirDb(),
    id,
    validation.valeur,
  );
  return resultat.ok
    ? retourner("Collaborateur modifié.")
    : retourner(undefined, resultat.erreurs);
}

export async function supprimerCollaborateurAction(
  formData: FormData,
): Promise<void> {
  verifierEcriture();
  const id = lireId(formulaire(formData));
  const resultat = await supprimerCollaborateur(obtenirDb(), id);
  return resultat.ok
    ? retourner("Collaborateur supprimé.")
    : retourner(undefined, resultat.erreurs);
}
