import { and, asc, eq, gte, inArray, lte, type SQL } from "drizzle-orm";
import { absence, collaborateur, typeAbsence } from "@/db/schema";
import type { obtenirDb } from "@/lib/db";
import type { ResultatService } from "@/lib/organisation/service";
import type { FamilleAbsence } from "./affichage";
import {
  calculerDuree,
  chevauche,
  DUREE_MAX_STOCKEE,
  type JoursFeries,
  type PlageAbsence,
  type PortionDebut,
  type PortionFin,
  type UniteDecompte,
} from "./duree";
import type {
  DonneesAbsence,
  DonneesTypeAbsence,
  FiltresAbsences,
} from "./validation";

type Db = ReturnType<typeof obtenirDb>;

export type LigneTypeAbsence = typeof typeAbsence.$inferSelect;

function codePg(erreur: unknown): string | undefined {
  const brut = erreur as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = brut?.code ?? brut?.cause?.code;
  return typeof code === "string" ? code : undefined;
}

function echecType(erreur: unknown): ResultatService<never> {
  switch (codePg(erreur)) {
    case "23505":
      return {
        ok: false,
        statut: 409,
        erreurs: ["Un type d'absence de ce nom existe déjà."],
      };
    case "23514":
      return {
        ok: false,
        statut: 400,
        erreurs: ["Les données saisies sont incohérentes."],
      };
    default:
      throw erreur;
  }
}

function enFrancais(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

// Types d'absence (EXG-011, EXG-012) : liste extensible, sans suppression ni
// archivage (non spécifiés, QO-028).

export async function listerTypesAbsence(db: Db): Promise<LigneTypeAbsence[]> {
  return db.select().from(typeAbsence).orderBy(asc(typeAbsence.nom));
}

export async function creerTypeAbsence(
  db: Db,
  donnees: DonneesTypeAbsence,
): Promise<ResultatService<LigneTypeAbsence>> {
  try {
    const [ligne] = await db.insert(typeAbsence).values(donnees).returning();
    return { ok: true, valeur: ligne };
  } catch (erreur) {
    return echecType(erreur);
  }
}

// L'unité ne peut plus changer dès qu'une absence de ce type existe : les
// durées déjà enregistrées seraient exprimées dans une autre unité.
export async function modifierTypeAbsence(
  db: Db,
  id: string,
  donnees: DonneesTypeAbsence,
): Promise<ResultatService<LigneTypeAbsence>> {
  try {
    return await db.transaction(
      async (tx): Promise<ResultatService<LigneTypeAbsence>> => {
        const [existant] = await tx
          .select()
          .from(typeAbsence)
          .where(eq(typeAbsence.id, id));
        if (!existant) {
          return {
            ok: false,
            statut: 404,
            erreurs: ["Type d'absence introuvable."],
          };
        }
        if (existant.unite !== donnees.unite) {
          const [utilisee] = await tx
            .select({ id: absence.id })
            .from(absence)
            .where(eq(absence.typeAbsenceId, id))
            .limit(1);
          if (utilisee) {
            return {
              ok: false,
              statut: 409,
              erreurs: [
                "L'unité ne peut plus changer : des absences utilisent déjà ce type.",
              ],
            };
          }
        }
        const [ligne] = await tx
          .update(typeAbsence)
          .set(donnees)
          .where(eq(typeAbsence.id, id))
          .returning();
        return { ok: true, valeur: ligne };
      },
    );
  } catch (erreur) {
    return echecType(erreur);
  }
}

// Absences

export interface AbsenceAvecType {
  id: string;
  collaborateurId: string;
  typeAbsenceId: string;
  dateDebut: string;
  dateFin: string;
  portionDebut: PortionDebut;
  portionFin: PortionFin;
  dureeCalculee: number;
  typeNom: string;
  famille: FamilleAbsence;
  unite: UniteDecompte;
}

interface LigneAbsence {
  id: string;
  collaborateurId: string;
  typeAbsenceId: string;
  dateDebut: string;
  dateFin: string;
  portionDebut: string | null;
  portionFin: string | null;
  dureeCalculee: string;
  typeNom: string;
  famille: FamilleAbsence;
  unite: UniteDecompte;
}

const COLONNES_ABSENCE = {
  id: absence.id,
  collaborateurId: absence.collaborateurId,
  typeAbsenceId: absence.typeAbsenceId,
  dateDebut: absence.dateDebut,
  dateFin: absence.dateFin,
  portionDebut: absence.portionDebut,
  portionFin: absence.portionFin,
  dureeCalculee: absence.dureeCalculee,
  typeNom: typeAbsence.nom,
  famille: typeAbsence.famille,
  unite: typeAbsence.unite,
};

function portionDebutDe(valeur: string | null): PortionDebut {
  return valeur === "APRES_MIDI" ? "APRES_MIDI" : "JOURNEE";
}

function portionFinDe(valeur: string | null): PortionFin {
  return valeur === "MATIN" ? "MATIN" : "JOURNEE";
}

function versAbsence(ligne: LigneAbsence): AbsenceAvecType {
  return {
    ...ligne,
    portionDebut: portionDebutDe(ligne.portionDebut),
    portionFin: portionFinDe(ligne.portionFin),
    dureeCalculee: Number(ligne.dureeCalculee),
  };
}

// Absences qui touchent une période, pour un collaborateur ou pour tous.
export async function listerAbsences(
  db: Db,
  filtres: FiltresAbsences,
): Promise<AbsenceAvecType[]> {
  const conditions: SQL[] = [];
  if (filtres.collaborateurId) {
    conditions.push(eq(absence.collaborateurId, filtres.collaborateurId));
  }
  if (filtres.debut) {
    conditions.push(gte(absence.dateFin, filtres.debut));
  }
  if (filtres.fin) {
    conditions.push(lte(absence.dateDebut, filtres.fin));
  }
  const lignes = await db
    .select(COLONNES_ABSENCE)
    .from(absence)
    .innerJoin(typeAbsence, eq(absence.typeAbsenceId, typeAbsence.id))
    .where(and(...conditions))
    .orderBy(asc(absence.dateDebut), asc(absence.dateFin));
  return lignes.map(versAbsence);
}

// Lecture pour le planning : absences des collaborateurs affichés qui
// touchent la période.
export async function chargerAbsencesPlanning(
  db: Db,
  dateDebut: string,
  dateFin: string,
  collaborateurIds: readonly string[],
): Promise<AbsenceAvecType[]> {
  if (collaborateurIds.length === 0) {
    return [];
  }
  const lignes = await db
    .select(COLONNES_ABSENCE)
    .from(absence)
    .innerJoin(typeAbsence, eq(absence.typeAbsenceId, typeAbsence.id))
    .where(
      and(
        inArray(absence.collaborateurId, [...collaborateurIds]),
        lte(absence.dateDebut, dateFin),
        gte(absence.dateFin, dateDebut),
      ),
    );
  return lignes.map(versAbsence);
}

// Saisie directe, sans validation (QO-002, EXG-015). La ligne du collaborateur
// est verrouillée pour que deux saisies simultanées ne puissent pas se
// chevaucher (EXG-014). La durée est calculée et conservée à la saisie
// (EXG-012, EXG-013).
export async function creerAbsence(
  db: Db,
  donnees: DonneesAbsence,
  joursFeries: JoursFeries,
): Promise<ResultatService<AbsenceAvecType>> {
  return db.transaction(
    async (tx): Promise<ResultatService<AbsenceAvecType>> => {
      const [personne] = await tx
        .select({
          id: collaborateur.id,
          heuresParJour: collaborateur.heuresParJour,
        })
        .from(collaborateur)
        .where(eq(collaborateur.id, donnees.collaborateurId))
        .for("update");
      if (!personne) {
        return { ok: false, statut: 404, erreurs: ["Collaborateur introuvable."] };
      }
      const [leType] = await tx
        .select()
        .from(typeAbsence)
        .where(eq(typeAbsence.id, donnees.typeAbsenceId));
      if (!leType) {
        return {
          ok: false,
          statut: 404,
          erreurs: ["Type d'absence introuvable."],
        };
      }

      const existantes = await tx
        .select({
          dateDebut: absence.dateDebut,
          dateFin: absence.dateFin,
          portionDebut: absence.portionDebut,
          portionFin: absence.portionFin,
        })
        .from(absence)
        .where(
          and(
            eq(absence.collaborateurId, donnees.collaborateurId),
            lte(absence.dateDebut, donnees.dateFin),
            gte(absence.dateFin, donnees.dateDebut),
          ),
        );
      const plage = (ligne: (typeof existantes)[number]): PlageAbsence => ({
        dateDebut: ligne.dateDebut,
        dateFin: ligne.dateFin,
        portionDebut: portionDebutDe(ligne.portionDebut),
        portionFin: portionFinDe(ligne.portionFin),
      });
      const enConflit = existantes.find((ligne) => chevauche(donnees, plage(ligne)));
      if (enConflit) {
        return {
          ok: false,
          statut: 409,
          erreurs: [
            `Cette absence chevauche une absence existante du ${enFrancais(enConflit.dateDebut)} au ${enFrancais(enConflit.dateFin)}.`,
          ],
        };
      }

      const duree = calculerDuree({
        dateDebut: donnees.dateDebut,
        dateFin: donnees.dateFin,
        portionDebut: donnees.portionDebut,
        portionFin: donnees.portionFin,
        unite: leType.unite,
        heuresParJour: Number(personne.heuresParJour),
        joursFeries,
      });
      if (duree > DUREE_MAX_STOCKEE) {
        return {
          ok: false,
          statut: 400,
          erreurs: ["La durée calculée est trop élevée."],
        };
      }

      const [creee] = await tx
        .insert(absence)
        .values({
          collaborateurId: donnees.collaborateurId,
          typeAbsenceId: donnees.typeAbsenceId,
          dateDebut: donnees.dateDebut,
          dateFin: donnees.dateFin,
          portionDebut: donnees.portionDebut,
          portionFin: donnees.portionFin,
          dureeCalculee: duree.toFixed(2),
        })
        .returning();
      return {
        ok: true,
        valeur: {
          id: creee.id,
          collaborateurId: donnees.collaborateurId,
          typeAbsenceId: donnees.typeAbsenceId,
          dateDebut: donnees.dateDebut,
          dateFin: donnees.dateFin,
          portionDebut: donnees.portionDebut,
          portionFin: donnees.portionFin,
          dureeCalculee: duree,
          typeNom: leType.nom,
          famille: leType.famille,
          unite: leType.unite,
        },
      };
    },
  );
}
