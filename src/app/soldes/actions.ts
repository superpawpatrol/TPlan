"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import { MESSAGE_ECRITURE_DESACTIVEE } from "@/lib/organisation/api";
import { enregistrerDroits } from "@/lib/soldes/service";
import { validerDroits } from "@/lib/soldes/validation";

const PAGE_SOLDES = "/soldes";
const MOTIF_RETOUR = /^\/soldes(\?[^#\s]*)?$/;

function formulaire(formData: FormData): Record<string, string> {
  const valeurs: Record<string, string> = {};
  for (const [nom, valeur] of formData.entries()) {
    if (typeof valeur === "string") {
      valeurs[nom] = valeur;
    }
  }
  return valeurs;
}

// Retour vers la page des soldes uniquement (pas de redirection ouverte).
function lireRetour(valeurs: Record<string, string>): string {
  const retour = valeurs.retour ?? "";
  return MOTIF_RETOUR.test(retour) ? retour : PAGE_SOLDES;
}

function retourner(cible: string, message?: string, erreurs?: string[]): never {
  revalidatePath(PAGE_SOLDES);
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

// Saisie manuelle de l'acquis et du report (QO-029). Aucune règle
// d'acquisition ni de report automatique.
export async function enregistrerDroitsAction(
  formData: FormData,
): Promise<void> {
  const valeurs = formulaire(formData);
  const retour = lireRetour(valeurs);
  if (!ecritureOrganisationActivee()) {
    return retourner(retour, undefined, [MESSAGE_ECRITURE_DESACTIVEE]);
  }
  const validation = validerDroits(valeurs);
  if (!validation.ok) {
    return retourner(retour, undefined, validation.erreurs);
  }
  const resultat = await enregistrerDroits(obtenirDb(), validation.valeur);
  if (!resultat.ok) {
    return retourner(retour, undefined, resultat.erreurs);
  }
  const { cree, modifications } = resultat.valeur;
  if (cree) {
    return retourner(retour, "Droits enregistrés et journalisés.");
  }
  return retourner(
    retour,
    modifications === 0
      ? "Aucune modification : les droits sont inchangés."
      : `${modifications} modification(s) enregistrée(s) et journalisée(s).`,
  );
}
