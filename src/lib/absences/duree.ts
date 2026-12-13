import { anneeDe, genererJours, jourDeSemaine } from "@/lib/calendrier/dates";
import type { PeriodeIso } from "@/lib/calendrier/types";

// Calcul de la durée d'une absence (EXG-012, EXG-013) et détection des
// chevauchements (EXG-014). Fonctions pures, sans accès à la base : les jours
// fériés sont fournis par l'appelant. Conventions : glossaire et QO-028.

export const UNITES_DECOMPTE = [
  "JOURS_OUVRES",
  "JOURS_OUVRABLES",
  "HEURES",
] as const;
export type UniteDecompte = (typeof UNITES_DECOMPTE)[number];

// Une absence commence le matin (JOURNEE) ou l'après-midi (APRES_MIDI) de son
// premier jour, et finit en fin de journée (JOURNEE) ou le matin (MATIN) de
// son dernier jour (QO-007, QO-028).
export const PORTIONS_DEBUT = ["JOURNEE", "APRES_MIDI"] as const;
export type PortionDebut = (typeof PORTIONS_DEBUT)[number];
export const PORTIONS_FIN = ["JOURNEE", "MATIN"] as const;
export type PortionFin = (typeof PORTIONS_FIN)[number];

// Limite technique : la durée est stockée dans une colonne numeric(6, 2).
export const DUREE_MAX_JOURS = 366;
export const DUREE_MAX_STOCKEE = 9999.99;

// Date ISO -> libellé du jour férié.
export type JoursFeries = ReadonlyMap<string, string>;

export interface PlageAbsence {
  dateDebut: string;
  dateFin: string;
  portionDebut: PortionDebut;
  portionFin: PortionFin;
}

export interface EntreeDuree extends PlageAbsence {
  unite: UniteDecompte;
  heuresParJour: number;
  joursFeries: JoursFeries;
}

// Jours ouvrés : lundi à vendredi hors fériés ; jours ouvrables : lundi à
// samedi hors fériés ; heures : sur les jours ouvrés (glossaire).
export function estJourCompte(
  date: string,
  unite: UniteDecompte,
  joursFeries: JoursFeries,
): boolean {
  if (joursFeries.has(date)) {
    return false;
  }
  const jour = jourDeSemaine(date);
  return unite === "JOURS_OUVRABLES" ? jour <= 6 : jour <= 5;
}

// Durée dans l'unité du type, arrondie à deux décimales. Une demi-journée
// comptée vaut 0,5 jour, ou la moitié des heures par jour.
export function calculerDuree(entree: EntreeDuree): number {
  let jours = 0;
  for (const date of genererJours(entree.dateDebut, entree.dateFin)) {
    if (!estJourCompte(date, entree.unite, entree.joursFeries)) {
      continue;
    }
    let poids = 1;
    if (date === entree.dateDebut && entree.portionDebut === "APRES_MIDI") {
      poids -= 0.5;
    }
    if (date === entree.dateFin && entree.portionFin === "MATIN") {
      poids -= 0.5;
    }
    jours += poids;
  }
  const total = entree.unite === "HEURES" ? jours * entree.heuresParJour : jours;
  return Math.round(total * 100) / 100;
}

// Nombre de jours depuis le 1er janvier 1970 (UTC) d'une date ISO.
export function indexJour(iso: string): number {
  return Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
}

// Nombre de jours calendaires, bornes incluses.
export function nombreJoursPeriode(debut: string, fin: string): number {
  return indexJour(fin) - indexJour(debut) + 1;
}

// Chaque jour compte deux demi-journées (matin = 2n, après-midi = 2n + 1).
function premierDemiJour(plage: PlageAbsence): number {
  return (
    2 * indexJour(plage.dateDebut) + (plage.portionDebut === "APRES_MIDI" ? 1 : 0)
  );
}

function dernierDemiJour(plage: PlageAbsence): number {
  return 2 * indexJour(plage.dateFin) + (plage.portionFin === "MATIN" ? 0 : 1);
}

// Deux absences se chevauchent si elles partagent au moins une demi-journée
// (EXG-014, QO-028).
export function chevauche(a: PlageAbsence, b: PlageAbsence): boolean {
  return (
    premierDemiJour(a) <= dernierDemiJour(b) &&
    premierDemiJour(b) <= dernierDemiJour(a)
  );
}

// Années de la période pour lesquelles aucun jour férié n'est connu : le
// décompte serait faux (des jours fériés seraient comptés comme travaillés).
// À appeler avec une période d'années entières : une période sans jour férié
// (du 4 au 5 mai) ne signifie pas que l'année n'a pas de données.
export function anneesSansJoursFeries(
  periode: PeriodeIso,
  joursFeries: JoursFeries,
): number[] {
  const manquantes: number[] = [];
  for (let annee = anneeDe(periode.debut); annee <= anneeDe(periode.fin); annee++) {
    const prefixe = `${annee}-`;
    const presente = [...joursFeries.keys()].some((date) =>
      date.startsWith(prefixe),
    );
    if (!presente) {
      manquantes.push(annee);
    }
  }
  return manquantes;
}

// Période étendue du 1er janvier de la première année au 31 décembre de la
// dernière : le calendrier est chargé et vérifié par année entière.
export function periodeAnneesCompletes(periode: PeriodeIso): PeriodeIso {
  return {
    debut: `${anneeDe(periode.debut)}-01-01`,
    fin: `${anneeDe(periode.fin)}-12-31`,
  };
}
