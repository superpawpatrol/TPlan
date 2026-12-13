import { and, eq, gte, inArray, lte } from "drizzle-orm";
import {
  absence,
  categorie,
  collaborateur,
  entreePlanning,
  equipe,
  typeAbsence,
} from "@/db/schema";
import type { JoursFeries } from "@/lib/absences/duree";
import type { PeriodeIso } from "@/lib/calendrier/types";
import type { obtenirDb } from "@/lib/db";
import type { ResultatService } from "@/lib/organisation/service";
import {
  calculerIndicateurs,
  periodeAnnee,
  periodeEffective,
  sommerIndicateurs,
  type AbsenceDecompte,
  type EntreeCategorie,
} from "./agregation";
import {
  comparer,
  donneesGraphiques,
  type AnneeIndicateurs,
  type Comparaison,
  type Graphique,
} from "./comparaison";
import type { FiltresTableauDeBord, VueTableauDeBord } from "./validation";

type Db = ReturnType<typeof obtenirDb>;

export interface DependancesTableauDeBord {
  db: Db;
  // Date du jour (AAAA-MM-JJ, Europe/Paris).
  aujourdhui: () => string;
  // Jours fériés des années de la période ; lève JoursFeriesIndisponibles si
  // une année n'a aucune donnée (QO-030, point 2).
  joursFeries: (periode: PeriodeIso) => Promise<JoursFeries>;
}

export interface CibleTableauDeBord {
  vue: VueTableauDeBord;
  id: string;
  nom: string;
  nombreCollaborateurs: number;
}

export interface TableauDeBord {
  cible: CibleTableauDeBord;
  comparaison: Comparaison;
  graphiques: Graphique[];
}

interface Membre {
  id: string;
  nom: string;
  dateEntree: string;
  dateSortie: string | null;
}

interface Chargement {
  cible: CibleTableauDeBord;
  membres: Membre[];
}

async function chargerMembres(
  db: Db,
  filtres: FiltresTableauDeBord,
): Promise<ResultatService<Chargement>> {
  const colonnes = {
    id: collaborateur.id,
    nom: collaborateur.nom,
    dateEntree: collaborateur.dateEntree,
    dateSortie: collaborateur.dateSortie,
  };
  if (filtres.vue === "collaborateur") {
    const [personne] = await db
      .select(colonnes)
      .from(collaborateur)
      .where(eq(collaborateur.id, filtres.cibleId));
    if (!personne) {
      return { ok: false, statut: 404, erreurs: ["Collaborateur introuvable."] };
    }
    return {
      ok: true,
      valeur: {
        cible: {
          vue: "collaborateur",
          id: personne.id,
          nom: personne.nom,
          nombreCollaborateurs: 1,
        },
        membres: [personne],
      },
    };
  }
  const [uneEquipe] = await db
    .select({ id: equipe.id, nom: equipe.nom })
    .from(equipe)
    .where(eq(equipe.id, filtres.cibleId));
  if (!uneEquipe) {
    return { ok: false, statut: 404, erreurs: ["Équipe introuvable."] };
  }
  // Le modèle ne conserve pas l'historique des affectations : l'équipe est
  // celle des collaborateurs actuels (QO-030, point 4).
  const membres = await db
    .select(colonnes)
    .from(collaborateur)
    .where(eq(collaborateur.equipeId, uneEquipe.id));
  return {
    ok: true,
    valeur: {
      cible: {
        vue: "equipe",
        id: uneEquipe.id,
        nom: uneEquipe.nom,
        nombreCollaborateurs: membres.length,
      },
      membres,
    },
  };
}

// Tableau de bord d'un collaborateur ou d'une équipe pour une ou plusieurs
// années civiles (EXG-026, EXG-027, EXG-028). Lecture seule.
export async function construireTableauDeBord(
  deps: DependancesTableauDeBord,
  filtres: FiltresTableauDeBord,
): Promise<ResultatService<TableauDeBord>> {
  const chargement = await chargerMembres(deps.db, filtres);
  if (!chargement.ok) {
    return chargement;
  }
  const { cible, membres } = chargement.valeur;
  const aujourdhui = deps.aujourdhui();
  const debut = `${Math.min(...filtres.annees)}-01-01`;
  const fin = `${Math.max(...filtres.annees)}-12-31`;
  const ids = membres.map((membre) => membre.id);

  const lignesEntrees =
    ids.length === 0
      ? []
      : await deps.db
          .select({
            collaborateurId: entreePlanning.collaborateurId,
            categorieId: categorie.id,
            categorieNom: categorie.nom,
            dateDebut: entreePlanning.dateDebut,
            dateFin: entreePlanning.dateFin,
            portion: entreePlanning.portion,
            retenue: entreePlanning.retenue,
          })
          .from(entreePlanning)
          .innerJoin(categorie, eq(entreePlanning.categorieId, categorie.id))
          .where(
            and(
              inArray(entreePlanning.collaborateurId, ids),
              lte(entreePlanning.dateDebut, fin),
              gte(entreePlanning.dateFin, debut),
            ),
          );
  const lignesAbsences =
    ids.length === 0
      ? []
      : await deps.db
          .select({
            collaborateurId: absence.collaborateurId,
            typeNom: typeAbsence.nom,
            famille: typeAbsence.famille,
            dateDebut: absence.dateDebut,
            dateFin: absence.dateFin,
            portionDebut: absence.portionDebut,
            portionFin: absence.portionFin,
          })
          .from(absence)
          .innerJoin(typeAbsence, eq(absence.typeAbsenceId, typeAbsence.id))
          .where(
            and(
              inArray(absence.collaborateurId, ids),
              lte(absence.dateDebut, fin),
              gte(absence.dateFin, debut),
            ),
          );

  // Les jours fériés ne sont chargés que pour les années qui ont des jours
  // à compter : une année future n'en a aucun.
  const joursFeries = new Map<string, string>();
  for (const annee of filtres.annees) {
    if (periodeAnnee(annee, aujourdhui) === null) {
      continue;
    }
    const feries = await deps.joursFeries({
      debut: `${annee}-01-01`,
      fin: `${annee}-12-31`,
    });
    for (const [date, libelle] of feries) {
      joursFeries.set(date, libelle);
    }
  }

  const entreesParMembre = new Map<string, EntreeCategorie[]>();
  for (const ligne of lignesEntrees) {
    const liste = entreesParMembre.get(ligne.collaborateurId) ?? [];
    liste.push({
      categorieId: ligne.categorieId,
      categorieNom: ligne.categorieNom,
      dateDebut: ligne.dateDebut,
      dateFin: ligne.dateFin,
      portion: ligne.portion,
      retenue: ligne.retenue,
    });
    entreesParMembre.set(ligne.collaborateurId, liste);
  }
  const absencesParMembre = new Map<string, AbsenceDecompte[]>();
  for (const ligne of lignesAbsences) {
    const liste = absencesParMembre.get(ligne.collaborateurId) ?? [];
    liste.push({
      typeNom: ligne.typeNom,
      famille: ligne.famille,
      dateDebut: ligne.dateDebut,
      dateFin: ligne.dateFin,
      portionDebut: ligne.portionDebut === "APRES_MIDI" ? "APRES_MIDI" : "JOURNEE",
      portionFin: ligne.portionFin === "MATIN" ? "MATIN" : "JOURNEE",
    });
    absencesParMembre.set(ligne.collaborateurId, liste);
  }

  const annees: AnneeIndicateurs[] = filtres.annees.map((annee) => {
    const periodes = membres.map((membre) =>
      periodeEffective(annee, membre.dateEntree, membre.dateSortie, aujourdhui),
    );
    const indicateurs = membres.map((membre, index) =>
      calculerIndicateurs({
        periode: periodes[index] ?? null,
        joursFeries,
        entrees: entreesParMembre.get(membre.id) ?? [],
        absences: absencesParMembre.get(membre.id) ?? [],
      }),
    );
    const anneeIncomplete = periodeAnnee(annee, aujourdhui)?.incomplete ?? true;
    const periodeReduite = periodes.some(
      (periode) => periode === null || periode.incomplete,
    );
    return {
      annee,
      incomplete: anneeIncomplete || periodeReduite,
      indicateurs: sommerIndicateurs(indicateurs),
    };
  });

  const comparaison = comparer(annees);
  return {
    ok: true,
    valeur: { cible, comparaison, graphiques: donneesGraphiques(comparaison) },
  };
}
