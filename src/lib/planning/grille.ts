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
import { resoudreJour, type EntreePlanning } from "./assignations";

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

export interface EntreeGrille extends EntreePlanning {
  categorieNom: string;
  categorieCouleur: string;
}

export interface EntreeAffichee {
  id: string;
  categorieId: string;
  nom: string;
  couleur: string;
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
  entrees: EntreeAffichee[];
  conflit: boolean;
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
// Les entrées de planning (catégories) sont résolues jour par jour : conflit
// signalé, entrée retenue seule affichée après arbitrage (EXG-025, QO-014).
export function construireGrille(
  periode: PeriodeIso,
  collaborateurs: readonly CollaborateurGrille[],
  donnees: DonneesCalendrier,
  entrees: readonly EntreeGrille[] = [],
): Grille {
  const jours: JourGrille[] = genererJours(periode.debut, periode.fin).map(
    (date) => ({
      date,
      jourSemaine: jourDeSemaine(date),
      weekEnd: estWeekEnd(date),
      ferie: donnees.joursFeries.get(date) ?? null,
    }),
  );
  const parId = new Map(entrees.map((entree) => [entree.id, entree]));
  const parCollaborateur = new Map<string, EntreeGrille[]>();
  for (const entree of entrees) {
    const liste = parCollaborateur.get(entree.collaborateurId) ?? [];
    liste.push(entree);
    parCollaborateur.set(entree.collaborateurId, liste);
  }
  const lignes = [...collaborateurs].sort(comparer).map((collaborateur) => {
    const entreesDuCollaborateur = parCollaborateur.get(collaborateur.id) ?? [];
    return {
      collaborateur,
      cellules: jours.map((jour) => {
        const resolution = resoudreJour(entreesDuCollaborateur, jour.date);
        return {
          date: jour.date,
          weekEnd: jour.weekEnd,
          ferie: jour.ferie,
          vacances: collaborateur.zone
            ? (trouverVacances(jour.date, collaborateur.zone, donnees.vacances)
                ?.description ?? null)
            : null,
          entrees: resolution.affichees.flatMap((affichee) => {
            const entree = parId.get(affichee.id);
            return entree
              ? [
                  {
                    id: entree.id,
                    categorieId: entree.categorieId,
                    nom: entree.categorieNom,
                    couleur: entree.categorieCouleur,
                  },
                ]
              : [];
          }),
          conflit: resolution.conflit,
        };
      }),
    };
  });
  return { periode, jours, lignes };
}
