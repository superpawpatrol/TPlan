import { ajouterJours } from "./dates";
import type { PeriodeVacances, VacancesSource, ZoneScolaire } from "./types";

// Conversion documentée dans 05-donnees-calendaires-france.md : la source
// indique la date de fin des cours (départ après la classe) et la date de
// reprise (le matin). Premier jour de vacances = lendemain de la date de
// début ; dernier jour = veille de la date de reprise.
export function convertirVacances(
  vacances: VacancesSource,
): PeriodeVacances | null {
  const premierJour = ajouterJours(vacances.dateDebut, 1);
  const dernierJour = ajouterJours(vacances.dateReprise, -1);
  if (dernierJour < premierJour) {
    return null;
  }
  return {
    zone: vacances.zone,
    description: vacances.description,
    premierJour,
    dernierJour,
  };
}

export function trouverVacances(
  date: string,
  zone: ZoneScolaire,
  periodes: readonly PeriodeVacances[],
): PeriodeVacances | undefined {
  return periodes.find(
    (periode) =>
      periode.zone === zone &&
      periode.premierJour <= date &&
      date <= periode.dernierJour,
  );
}

export function estEnVacances(
  date: string,
  zone: ZoneScolaire,
  periodes: readonly PeriodeVacances[],
): boolean {
  return trouverVacances(date, zone, periodes) !== undefined;
}
