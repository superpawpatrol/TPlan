import { anneeDe } from "@/lib/calendrier/dates";

// Calcul du solde d'un collaborateur pour un type d'absence et une année
// civile (EXG-016, EXG-017). Fonctions pures, sans accès à la base. Règles :
// QO-029. Aucune règle d'acquisition ni de report automatique (QO-004 non
// tranchée) : l'acquis et le report sont des valeurs saisies.

// Droits saisis manuellement pour l'année (ligne `solde`).
export interface DroitsSolde {
  acquis: number;
  report: number;
}

// Absence d'un type qui débite le solde. `dureeCalculee` est exprimée dans
// l'unité du type, comme les droits.
export interface AbsenceDecomptee {
  dateDebut: string;
  dureeCalculee: number;
}

export interface SoldeCalcule {
  annee: number;
  acquis: number;
  report: number;
  pris: number;
  planifie: number;
  restant: number;
  negatif: boolean;
}

// Arrondi à deux décimales, comme les colonnes numeric(6, 2) : évite les
// écarts de virgule flottante (0,1 + 0,2).
export function arrondir(valeur: number): number {
  return Math.round(valeur * 100) / 100;
}

// Une absence est imputée en entier à l'année civile de sa date de début,
// même si elle se termine l'année suivante (QO-029).
export function anneeImputation(dateDebut: string): number {
  return anneeDe(dateDebut);
}

// « Prise » : commencée au plus tard à la date du jour, y compris si elle est
// en cours ; « planifiée » : commence après la date du jour (QO-029).
export function estPrise(dateDebut: string, aujourdhui: string): boolean {
  return dateDebut <= aujourdhui;
}

// restant = acquis + report − pris − planifié (EXG-017). Un solde négatif est
// calculé et signalé, sans blocage. `aujourdhui` est une date ISO (Europe/Paris).
export function calculerSolde(
  droits: DroitsSolde,
  absences: readonly AbsenceDecomptee[],
  annee: number,
  aujourdhui: string,
): SoldeCalcule {
  let pris = 0;
  let planifie = 0;
  for (const absence of absences) {
    if (anneeImputation(absence.dateDebut) !== annee) {
      continue;
    }
    if (estPrise(absence.dateDebut, aujourdhui)) {
      pris += absence.dureeCalculee;
    } else {
      planifie += absence.dureeCalculee;
    }
  }
  const acquis = arrondir(droits.acquis);
  const report = arrondir(droits.report);
  const prisArrondi = arrondir(pris);
  const planifieArrondi = arrondir(planifie);
  const restant = arrondir(acquis + report - prisArrondi - planifieArrondi);
  return {
    annee,
    acquis,
    report,
    pris: prisArrondi,
    planifie: planifieArrondi,
    restant,
    negatif: restant < 0,
  };
}

// Total de plusieurs soldes d'un même type (même unité), par exemple pour une
// équipe.
export function totaliser(
  soldes: readonly SoldeCalcule[],
  annee: number,
): SoldeCalcule {
  const somme = (champ: "acquis" | "report" | "pris" | "planifie"): number =>
    arrondir(soldes.reduce((total, solde) => total + solde[champ], 0));
  const acquis = somme("acquis");
  const report = somme("report");
  const pris = somme("pris");
  const planifie = somme("planifie");
  const restant = arrondir(acquis + report - pris - planifie);
  return { annee, acquis, report, pris, planifie, restant, negatif: restant < 0 };
}
