import { estDateIso } from "@/lib/calendrier/dates";
import { estUuid } from "@/lib/organisation/validation";
import type { Vue } from "./grille";

export interface ParametresPlanning {
  vue: Vue;
  dateReference: string;
  equipeId: string | null;
  departementId: string | null;
}

type ParametresBruts = Record<string, string | string[] | undefined>;

function premier(valeur: string | string[] | undefined): string {
  const brut = Array.isArray(valeur) ? valeur[0] : valeur;
  return brut?.trim() ?? "";
}

// Lit et valide les paramètres de l'URL ; toute valeur invalide est ignorée.
export function lireParametresPlanning(
  brut: ParametresBruts,
  aujourdhui: string,
): ParametresPlanning {
  const date = premier(brut.date);
  const equipe = premier(brut.equipe);
  const departement = premier(brut.departement);
  return {
    vue: premier(brut.vue) === "semaine" ? "semaine" : "mois",
    dateReference: estDateIso(date) ? date : aujourdhui,
    equipeId: estUuid(equipe) ? equipe : null,
    departementId: estUuid(departement) ? departement : null,
  };
}

export function construireLien(
  parametres: ParametresPlanning,
  surcharge: Partial<ParametresPlanning> = {},
): string {
  const valeurs = { ...parametres, ...surcharge };
  const requete = new URLSearchParams();
  requete.set("vue", valeurs.vue);
  requete.set("date", valeurs.dateReference);
  if (valeurs.equipeId) {
    requete.set("equipe", valeurs.equipeId);
  }
  if (valeurs.departementId) {
    requete.set("departement", valeurs.departementId);
  }
  return `/planning?${requete.toString()}`;
}
