export type ZoneScolaire = "A" | "B" | "C";

export const ZONES_SCOLAIRES: readonly ZoneScolaire[] = ["A", "B", "C"];

export function estZoneScolaire(valeur: unknown): valeur is ZoneScolaire {
  return valeur === "A" || valeur === "B" || valeur === "C";
}

// Dates au format ISO AAAA-MM-JJ, bornes incluses.
export interface PeriodeIso {
  debut: string;
  fin: string;
}

export interface JourFerieSource {
  date: string;
  libelle: string;
}

// Vacances telles que fournies par la source : dateDebut est le jour de la fin
// des cours, dateReprise le jour de la reprise des cours.
export interface VacancesSource {
  zone: ZoneScolaire;
  description: string;
  dateDebut: string;
  dateReprise: string;
  anneeScolaire: string;
}

// Vacances converties en jours de vacances (premier et dernier jours inclus).
export interface PeriodeVacances {
  zone: ZoneScolaire;
  description: string;
  premierJour: string;
  dernierJour: string;
}

export interface DonneesCalendrier {
  joursFeries: ReadonlyMap<string, string>;
  vacances: readonly PeriodeVacances[];
}
