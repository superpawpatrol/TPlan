"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { LIBELLES_UNITE } from "@/lib/absences/affichage";
import { chargerJoursFeries } from "@/lib/absences/calendrier";
import { JoursFeriesIndisponibles } from "@/lib/absences/erreurs";
import {
  creerAbsence,
  creerTypeAbsence,
  modifierTypeAbsence,
} from "@/lib/absences/service";
import {
  validerAbsence,
  validerTypeAbsence,
} from "@/lib/absences/validation";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import { MESSAGE_ECRITURE_DESACTIVEE } from "@/lib/organisation/api";
import { estUuid } from "@/lib/organisation/validation";

const PAGE_ABSENCES = "/absences";
const MOTIF_RETOUR = /^\/absences(\?[^#\s]*)?$/;

function formulaire(formData: FormData): Record<string, string> {
  const valeurs: Record<string, string> = {};
  for (const [nom, valeur] of formData.entries()) {
    if (typeof valeur === "string") {
      valeurs[nom] = valeur;
    }
  }
  return valeurs;
}

// Retour vers la page des absences uniquement (pas de redirection ouverte).
function lireRetour(valeurs: Record<string, string>): string {
  const retour = valeurs.retour ?? "";
  return MOTIF_RETOUR.test(retour) ? retour : PAGE_ABSENCES;
}

function retourner(cible: string, message?: string, erreurs?: string[]): never {
  revalidatePath(PAGE_ABSENCES);
  revalidatePath("/planning");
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

export async function creerAbsenceAction(formData: FormData): Promise<void> {
  const valeurs = formulaire(formData);
  const retour = lireRetour(valeurs);
  verifierEcriture(retour);
  const validation = validerAbsence(valeurs);
  if (!validation.ok) {
    return retourner(retour, undefined, validation.erreurs);
  }
  const db = obtenirDb();
  let joursFeries;
  try {
    joursFeries = await chargerJoursFeries(db, {
      debut: validation.valeur.dateDebut,
      fin: validation.valeur.dateFin,
    });
  } catch (exception) {
    if (exception instanceof JoursFeriesIndisponibles) {
      return retourner(retour, undefined, [exception.message]);
    }
    throw exception;
  }
  const resultat = await creerAbsence(db, validation.valeur, joursFeries);
  if (!resultat.ok) {
    return retourner(retour, undefined, resultat.erreurs);
  }
  const duree = String(resultat.valeur.dureeCalculee).replace(".", ",");
  return retourner(
    retour,
    `Absence enregistrée : ${duree} ${LIBELLES_UNITE[resultat.valeur.unite]}.`,
  );
}

export async function creerTypeAbsenceAction(
  formData: FormData,
): Promise<void> {
  const valeurs = formulaire(formData);
  const retour = lireRetour(valeurs);
  verifierEcriture(retour);
  const validation = validerTypeAbsence(valeurs);
  if (!validation.ok) {
    return retourner(retour, undefined, validation.erreurs);
  }
  const resultat = await creerTypeAbsence(obtenirDb(), validation.valeur);
  return resultat.ok
    ? retourner(retour, "Type d’absence créé.")
    : retourner(retour, undefined, resultat.erreurs);
}

export async function modifierTypeAbsenceAction(
  formData: FormData,
): Promise<void> {
  const valeurs = formulaire(formData);
  const retour = lireRetour(valeurs);
  verifierEcriture(retour);
  const id = valeurs.id?.trim() ?? "";
  if (!estUuid(id)) {
    return retourner(retour, undefined, ["Identifiant invalide."]);
  }
  const validation = validerTypeAbsence(valeurs);
  if (!validation.ok) {
    return retourner(retour, undefined, validation.erreurs);
  }
  const resultat = await modifierTypeAbsence(obtenirDb(), id, validation.valeur);
  return resultat.ok
    ? retourner(retour, "Type d’absence modifié.")
    : retourner(retour, undefined, resultat.erreurs);
}
