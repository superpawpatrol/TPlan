import type { ConfigurationSources } from "@/lib/config";
import { anneeDe } from "./dates";
import {
  dedupliquerVacances,
  messageErreur,
  recupererJoursFeries,
  recupererVacances,
} from "./sources";
import type {
  DonneesCalendrier,
  JourFerieSource,
  PeriodeIso,
  PeriodeVacances,
  VacancesSource,
} from "./types";

export const VALIDITE_MS = 24 * 60 * 60 * 1000;
export const DELAI_NOUVELLE_TENTATIVE_MS = 10 * 60 * 1000;

// État conservé en mémoire par année civile (QO-025).
export interface EtatAnnee {
  dernierSucces?: number;
  derniereTentative?: number;
  erreur?: string;
}

export type EtatsSynchronisation = Map<number, EtatAnnee>;

export const etatsGlobaux: EtatsSynchronisation = new Map();

export interface StockageCalendrier {
  enregistrerJoursFeries(jours: JourFerieSource[]): Promise<void>;
  enregistrerVacances(vacances: VacancesSource[]): Promise<void>;
}

export interface LecteurCalendrier {
  lireJoursFeries(periode: PeriodeIso): Promise<Map<string, string>>;
  lireVacances(periode: PeriodeIso): Promise<PeriodeVacances[]>;
  compterJoursFeries(annee: number): Promise<number>;
}

export interface DependancesCalendrier {
  sources: ConfigurationSources;
  fetchImpl: typeof fetch;
  stockage: StockageCalendrier;
  lecteur: LecteurCalendrier;
  maintenant: () => number;
  etats?: EtatsSynchronisation;
}

export function doitSynchroniser(
  etat: EtatAnnee | undefined,
  maintenant: number,
): boolean {
  if (
    etat?.dernierSucces !== undefined &&
    maintenant - etat.dernierSucces < VALIDITE_MS
  ) {
    return false;
  }
  const derniereTentative = etat?.derniereTentative ?? Number.NEGATIVE_INFINITY;
  return maintenant - derniereTentative >= DELAI_NOUVELLE_TENTATIVE_MS;
}

export function anneesDePeriode(periode: PeriodeIso): number[] {
  const annees: number[] = [];
  for (let annee = anneeDe(periode.debut); annee <= anneeDe(periode.fin); annee++) {
    annees.push(annee);
  }
  return annees;
}

// Actualise une année civile : jours fériés puis vacances des deux années
// scolaires concernées. Retourne les erreurs rencontrées (vide si succès).
export async function synchroniserAnnee(
  annee: number,
  deps: DependancesCalendrier,
): Promise<string[]> {
  const erreurs: string[] = [];
  try {
    const jours = await recupererJoursFeries(deps.sources, annee, deps.fetchImpl);
    await deps.stockage.enregistrerJoursFeries(jours);
  } catch (erreur) {
    erreurs.push(`jours fériés : ${messageErreur(erreur)}`);
  }
  try {
    const vacances: VacancesSource[] = [];
    for (const anneeScolaire of [`${annee - 1}-${annee}`, `${annee}-${annee + 1}`]) {
      vacances.push(
        ...(await recupererVacances(deps.sources, anneeScolaire, deps.fetchImpl)),
      );
    }
    await deps.stockage.enregistrerVacances(dedupliquerVacances(vacances));
  } catch (erreur) {
    erreurs.push(`vacances scolaires : ${messageErreur(erreur)}`);
  }
  return erreurs;
}

// Retourne les données du cache pour la période, après une tentative
// d'actualisation si nécessaire. En cas d'échec, les dernières données en
// cache sont utilisées et un avertissement est retourné (EXG-008).
export async function obtenirCalendrier(
  periode: PeriodeIso,
  deps: DependancesCalendrier,
): Promise<{ donnees: DonneesCalendrier; avertissements: string[] }> {
  const etats = deps.etats ?? etatsGlobaux;
  const annees = anneesDePeriode(periode);
  for (const annee of annees) {
    const etat = etats.get(annee);
    if (!doitSynchroniser(etat, deps.maintenant())) {
      continue;
    }
    const horodatage = deps.maintenant();
    const erreurs = await synchroniserAnnee(annee, deps);
    etats.set(
      annee,
      erreurs.length === 0
        ? { dernierSucces: horodatage, derniereTentative: horodatage }
        : {
            dernierSucces: etat?.dernierSucces,
            derniereTentative: horodatage,
            erreur: erreurs.join(" ; "),
          },
    );
  }
  const joursFeries = await deps.lecteur.lireJoursFeries(periode);
  const vacances = await deps.lecteur.lireVacances(periode);
  const avertissements: string[] = [];
  for (const annee of annees) {
    const erreur = etats.get(annee)?.erreur;
    if (!erreur) {
      continue;
    }
    const enCache = (await deps.lecteur.compterJoursFeries(annee)) > 0;
    avertissements.push(
      `Données calendaires ${annee} non actualisées (${erreur}). ` +
        (enCache
          ? "Les dernières données en cache sont utilisées."
          : "Aucune donnée en cache pour cette année."),
    );
  }
  return { donnees: { joursFeries, vacances }, avertissements };
}
