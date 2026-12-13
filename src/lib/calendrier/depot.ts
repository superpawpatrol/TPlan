import { and, count, eq, gte, lte, sql } from "drizzle-orm";
import { jourFerie, vacancesScolaires } from "@/db/schema";
import type { obtenirDb } from "@/lib/db";
import { convertirVacances } from "./vacances";
import type {
  LecteurCalendrier,
  StockageCalendrier,
} from "./synchronisation";
import { estZoneScolaire, type PeriodeVacances } from "./types";

export type Db = ReturnType<typeof obtenirDb>;

const ZONE_FERIEE = "metropole";

export function creerStockage(db: Db): StockageCalendrier {
  return {
    async enregistrerJoursFeries(jours) {
      if (jours.length === 0) {
        return;
      }
      await db
        .insert(jourFerie)
        .values(
          jours.map((jour) => ({
            date: jour.date,
            zoneCode: ZONE_FERIEE,
            libelle: jour.libelle,
          })),
        )
        .onConflictDoUpdate({
          target: jourFerie.date,
          set: {
            zoneCode: sql`excluded.zone_code`,
            libelle: sql`excluded.libelle`,
          },
        });
    },
    async enregistrerVacances(vacances) {
      if (vacances.length === 0) {
        return;
      }
      await db
        .insert(vacancesScolaires)
        .values(
          vacances.map((v) => ({
            zoneCode: v.zone,
            description: v.description,
            dateDebut: v.dateDebut,
            dateFinReprise: v.dateReprise,
            anneeScolaire: v.anneeScolaire,
          })),
        )
        .onConflictDoUpdate({
          target: [
            vacancesScolaires.zoneCode,
            vacancesScolaires.description,
            vacancesScolaires.dateDebut,
          ],
          set: {
            dateFinReprise: sql`excluded.date_fin_reprise`,
            anneeScolaire: sql`excluded.annee_scolaire`,
          },
        });
    },
  };
}

export function creerLecteur(db: Db): LecteurCalendrier {
  return {
    async lireJoursFeries(periode) {
      const lignes = await db
        .select({ date: jourFerie.date, libelle: jourFerie.libelle })
        .from(jourFerie)
        .where(
          and(
            eq(jourFerie.zoneCode, ZONE_FERIEE),
            gte(jourFerie.date, periode.debut),
            lte(jourFerie.date, periode.fin),
          ),
        );
      return new Map(lignes.map((ligne) => [ligne.date, ligne.libelle]));
    },
    async lireVacances(periode) {
      const lignes = await db
        .select({
          zoneCode: vacancesScolaires.zoneCode,
          description: vacancesScolaires.description,
          dateDebut: vacancesScolaires.dateDebut,
          dateFinReprise: vacancesScolaires.dateFinReprise,
          anneeScolaire: vacancesScolaires.anneeScolaire,
        })
        .from(vacancesScolaires)
        .where(
          and(
            lte(vacancesScolaires.dateDebut, periode.fin),
            gte(vacancesScolaires.dateFinReprise, periode.debut),
          ),
        );
      const periodes: PeriodeVacances[] = [];
      for (const ligne of lignes) {
        if (!estZoneScolaire(ligne.zoneCode)) {
          continue;
        }
        const periodeVacances = convertirVacances({
          zone: ligne.zoneCode,
          description: ligne.description,
          dateDebut: ligne.dateDebut,
          dateReprise: ligne.dateFinReprise,
          anneeScolaire: ligne.anneeScolaire,
        });
        if (
          periodeVacances &&
          periodeVacances.premierJour <= periode.fin &&
          periodeVacances.dernierJour >= periode.debut
        ) {
          periodes.push(periodeVacances);
        }
      }
      return periodes;
    },
    async compterJoursFeries(annee) {
      const [resultat] = await db
        .select({ valeur: count() })
        .from(jourFerie)
        .where(
          and(
            gte(jourFerie.date, `${annee}-01-01`),
            lte(jourFerie.date, `${annee}-12-31`),
          ),
        );
      return resultat?.valeur ?? 0;
    },
  };
}
