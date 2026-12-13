import {
  ajouterJours,
  debutDeMois,
  debutDeSemaine,
  estWeekEnd,
  finDeMois,
  finDeSemaine,
  genererJours,
  jourDeSemaine,
} from "@/lib/calendrier/dates";
import type {
  DonneesCalendrier,
  PeriodeIso,
  ZoneScolaire,
} from "@/lib/calendrier/types";
import { trouverVacances } from "@/lib/calendrier/vacances";

export type Vue = "semaine" | "mois";
export const VUES: readonly Vue[] = ["semaine", "mois"];

export function calculerPeriode(vue: Vue, dateReference: string): PeriodeIso {
  return vue === "semaine"
    ? { debut: debutDeSemaine(dateReference), fin: finDeSemaine(dateReference) }
    : { debut: debutDeMois(dateReference), fin: finDeMois(dateReference) };
}

// Date de référence de la période précédente (-1) ou suivante (1).
export function decalerReference(
  vue: Vue,
  dateReference: string,
  sens: 1 | -1,
): string {
  if (vue === "semaine") {
    return ajouterJours(dateReference, 7 * sens);
  }
  return sens === 1
    ? ajouterJours(finDeMois(dateReference), 1)
    : ajouterJours(debutDeMois(dateReference), -1);
}

// Zone du collaborateur, ou à défaut zone de l'entreprise (QO-012).
export function zoneEffective(
  zoneCollaborateur: ZoneScolaire | null,
  zoneParDefaut: ZoneScolaire | null,
): ZoneScolaire | null {
  return zoneCollaborateur ?? zoneParDefaut;
}

export interface CollaborateurGrille {
  id: string;
  nom: string;
  equipeId: string;
  equipeNom: string;
  equipeCouleur: string;
  departementNom: string;
  departementCouleur: string;
  zone: ZoneScolaire | null;
}

export interface JourGrille {
  date: string;
  jourSemaine: number;
  weekEnd: boolean;
  ferie: string | null;
}

export interface CelluleGrille {
  date: string;
  weekEnd: boolean;
  ferie: string | null;
  vacances: string | null;
}

export interface LigneGrille {
  collaborateur: CollaborateurGrille;
  cellules: CelluleGrille[];
}

export interface Grille {
  periode: PeriodeIso;
  jours: JourGrille[];
  lignes: LigneGrille[];
}

function comparer(a: CollaborateurGrille, b: CollaborateurGrille): number {
  return (
    a.departementNom.localeCompare(b.departementNom, "fr") ||
    a.equipeNom.localeCompare(b.equipeNom, "fr") ||
    a.nom.localeCompare(b.nom, "fr")
  );
}

// Une ligne par collaborateur, une colonne par jour de la période (EXG-003).
export function construireGrille(
  periode: PeriodeIso,
  collaborateurs: readonly CollaborateurGrille[],
  donnees: DonneesCalendrier,
): Grille {
  const jours: JourGrille[] = genererJours(periode.debut, periode.fin).map(
    (date) => ({
      date,
      jourSemaine: jourDeSemaine(date),
      weekEnd: estWeekEnd(date),
      ferie: donnees.joursFeries.get(date) ?? null,
    }),
  );
  const lignes = [...collaborateurs].sort(comparer).map((collaborateur) => ({
    collaborateur,
    cellules: jours.map((jour) => ({
      date: jour.date,
      weekEnd: jour.weekEnd,
      ferie: jour.ferie,
      vacances: collaborateur.zone
        ? (trouverVacances(jour.date, collaborateur.zone, donnees.vacances)
            ?.description ?? null)
        : null,
    })),
  }));
  return { periode, jours, lignes };
}
