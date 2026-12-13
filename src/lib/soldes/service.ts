import { and, asc, desc, eq, gte, inArray, lte, type SQL } from "drizzle-orm";
import {
  absence,
  collaborateur,
  equipe,
  journalSolde,
  solde,
  typeAbsence,
} from "@/db/schema";
import type { UniteDecompte } from "@/lib/absences/duree";
import type { obtenirDb } from "@/lib/db";
import type { ResultatService } from "@/lib/organisation/service";
import {
  calculerSolde,
  totaliser,
  type AbsenceDecomptee,
  type SoldeCalcule,
} from "./calcul";
import type {
  DonneesDroits,
  FiltresJournal,
  FiltresSoldes,
} from "./validation";

type Db = ReturnType<typeof obtenirDb>;
type LigneJournal = typeof journalSolde.$inferInsert;

const LIMITE_JOURNAL = 500;

function codePg(erreur: unknown): string | undefined {
  const brut = erreur as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = brut?.code ?? brut?.cause?.code;
  return typeof code === "string" ? code : undefined;
}

// Saisie manuelle des droits (acquis et report) d'un collaborateur pour un
// type qui débite le solde et une année civile (QO-029). La ligne
// du collaborateur est verrouillée pour sérialiser les saisies. Chaque champ
// modifié est journalisé dans la même transaction ; une saisie qui ne change
// rien n'écrit rien. L'auteur reste vide avant l'authentification (EXG-029).

export interface DroitsEnregistres {
  id: string;
  collaborateurId: string;
  typeAbsenceId: string;
  annee: number;
  acquis: number;
  report: number;
  cree: boolean;
  modifications: number;
}

export async function enregistrerDroits(
  db: Db,
  donnees: DonneesDroits,
  auteurId: string | null = null,
): Promise<ResultatService<DroitsEnregistres>> {
  try {
    return await db.transaction(
      async (tx): Promise<ResultatService<DroitsEnregistres>> => {
        const [personne] = await tx
          .select({ id: collaborateur.id })
          .from(collaborateur)
          .where(eq(collaborateur.id, donnees.collaborateurId))
          .for("update");
        if (!personne) {
          return {
            ok: false,
            statut: 404,
            erreurs: ["Collaborateur introuvable."],
          };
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
        if (!leType.debiteSolde) {
          return {
            ok: false,
            statut: 400,
            erreurs: [
              "Ce type d'absence ne débite pas le solde : aucun droit à saisir.",
            ],
          };
        }

        const [existant] = await tx
          .select()
          .from(solde)
          .where(
            and(
              eq(solde.collaborateurId, donnees.collaborateurId),
              eq(solde.typeAbsenceId, donnees.typeAbsenceId),
              eq(solde.annee, donnees.annee),
            ),
          );
        const acquisTexte = donnees.acquis.toFixed(2);
        const reportTexte = donnees.report.toFixed(2);
        const base = {
          collaborateurId: donnees.collaborateurId,
          typeAbsenceId: donnees.typeAbsenceId,
          annee: donnees.annee,
          auteurId,
        };

        if (!existant) {
          const [creee] = await tx
            .insert(solde)
            .values({
              collaborateurId: donnees.collaborateurId,
              typeAbsenceId: donnees.typeAbsenceId,
              annee: donnees.annee,
              acquis: acquisTexte,
              report: reportTexte,
            })
            .returning();
          await tx.insert(journalSolde).values([
            {
              ...base,
              champ: "ACQUIS",
              ancienneValeur: null,
              nouvelleValeur: acquisTexte,
            },
            {
              ...base,
              champ: "REPORT",
              ancienneValeur: null,
              nouvelleValeur: reportTexte,
            },
          ]);
          return {
            ok: true,
            valeur: {
              id: creee.id,
              collaborateurId: donnees.collaborateurId,
              typeAbsenceId: donnees.typeAbsenceId,
              annee: donnees.annee,
              acquis: donnees.acquis,
              report: donnees.report,
              cree: true,
              modifications: 2,
            },
          };
        }

        const lignes: LigneJournal[] = [];
        if (Number(existant.acquis) !== donnees.acquis) {
          lignes.push({
            ...base,
            champ: "ACQUIS",
            ancienneValeur: existant.acquis,
            nouvelleValeur: acquisTexte,
          });
        }
        if (Number(existant.report) !== donnees.report) {
          lignes.push({
            ...base,
            champ: "REPORT",
            ancienneValeur: existant.report,
            nouvelleValeur: reportTexte,
          });
        }
        if (lignes.length > 0) {
          await tx
            .update(solde)
            .set({ acquis: acquisTexte, report: reportTexte })
            .where(eq(solde.id, existant.id));
          await tx.insert(journalSolde).values(lignes);
        }
        return {
          ok: true,
          valeur: {
            id: existant.id,
            collaborateurId: donnees.collaborateurId,
            typeAbsenceId: donnees.typeAbsenceId,
            annee: donnees.annee,
            acquis: donnees.acquis,
            report: donnees.report,
            cree: false,
            modifications: lignes.length,
          },
        };
      },
    );
  } catch (erreur) {
    if (codePg(erreur) === "23514") {
      return {
        ok: false,
        statut: 400,
        erreurs: ["Les données saisies sont incohérentes."],
      };
    }
    throw erreur;
  }
}

// Soldes par collaborateur et par type qui débite le solde, pour une année
// civile et, facultativement, une équipe (EXG-016). Les absences sont
// imputées à l'année de leur date de début ; pris et planifié dépendent de la
// date du jour (QO-029).

export interface LigneSolde {
  collaborateurId: string;
  collaborateurNom: string;
  equipeId: string;
  equipeNom: string;
  typeAbsenceId: string;
  typeNom: string;
  unite: UniteDecompte;
  solde: SoldeCalcule;
}

export interface TotalType {
  typeAbsenceId: string;
  typeNom: string;
  unite: UniteDecompte;
  solde: SoldeCalcule;
}

export interface ResultatSoldes {
  annee: number;
  lignes: LigneSolde[];
  totaux: TotalType[];
}

export async function listerSoldes(
  db: Db,
  filtres: { annee: number; equipeId: string | null },
  aujourdhui: string,
): Promise<ResultatSoldes> {
  const conditions: SQL[] = [];
  if (filtres.equipeId) {
    conditions.push(eq(equipe.id, filtres.equipeId));
  }
  const [personnes, types] = await Promise.all([
    db
      .select({
        id: collaborateur.id,
        nom: collaborateur.nom,
        equipeId: equipe.id,
        equipeNom: equipe.nom,
      })
      .from(collaborateur)
      .innerJoin(equipe, eq(collaborateur.equipeId, equipe.id))
      .where(and(...conditions)),
    db.select().from(typeAbsence).where(eq(typeAbsence.debiteSolde, true)),
  ]);
  if (personnes.length === 0 || types.length === 0) {
    return { annee: filtres.annee, lignes: [], totaux: [] };
  }
  const collaborateurIds = personnes.map((personne) => personne.id);
  const typeIds = types.map((leType) => leType.id);
  const [droits, absences] = await Promise.all([
    db
      .select()
      .from(solde)
      .where(
        and(
          inArray(solde.collaborateurId, collaborateurIds),
          inArray(solde.typeAbsenceId, typeIds),
          eq(solde.annee, filtres.annee),
        ),
      ),
    db
      .select({
        collaborateurId: absence.collaborateurId,
        typeAbsenceId: absence.typeAbsenceId,
        dateDebut: absence.dateDebut,
        dureeCalculee: absence.dureeCalculee,
      })
      .from(absence)
      .where(
        and(
          inArray(absence.collaborateurId, collaborateurIds),
          inArray(absence.typeAbsenceId, typeIds),
          gte(absence.dateDebut, `${filtres.annee}-01-01`),
          lte(absence.dateDebut, `${filtres.annee}-12-31`),
        ),
      ),
  ]);

  const cle = (collaborateurId: string, typeAbsenceId: string): string =>
    `${collaborateurId}|${typeAbsenceId}`;
  const droitsParCle = new Map(
    droits.map((ligne) => [
      cle(ligne.collaborateurId, ligne.typeAbsenceId),
      { acquis: Number(ligne.acquis), report: Number(ligne.report) },
    ]),
  );
  const absencesParCle = new Map<string, AbsenceDecomptee[]>();
  for (const ligne of absences) {
    const clef = cle(ligne.collaborateurId, ligne.typeAbsenceId);
    const liste = absencesParCle.get(clef) ?? [];
    liste.push({
      dateDebut: ligne.dateDebut,
      dureeCalculee: Number(ligne.dureeCalculee),
    });
    absencesParCle.set(clef, liste);
  }

  const lignes: LigneSolde[] = [];
  for (const personne of personnes) {
    for (const leType of types) {
      const clef = cle(personne.id, leType.id);
      lignes.push({
        collaborateurId: personne.id,
        collaborateurNom: personne.nom,
        equipeId: personne.equipeId,
        equipeNom: personne.equipeNom,
        typeAbsenceId: leType.id,
        typeNom: leType.nom,
        unite: leType.unite,
        solde: calculerSolde(
          droitsParCle.get(clef) ?? { acquis: 0, report: 0 },
          absencesParCle.get(clef) ?? [],
          filtres.annee,
          aujourdhui,
        ),
      });
    }
  }
  lignes.sort(
    (a, b) =>
      a.equipeNom.localeCompare(b.equipeNom, "fr") ||
      a.collaborateurNom.localeCompare(b.collaborateurNom, "fr") ||
      a.typeNom.localeCompare(b.typeNom, "fr"),
  );
  const totaux: TotalType[] = [...types]
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"))
    .map((leType) => ({
      typeAbsenceId: leType.id,
      typeNom: leType.nom,
      unite: leType.unite,
      solde: totaliser(
        lignes
          .filter((ligne) => ligne.typeAbsenceId === leType.id)
          .map((ligne) => ligne.solde),
        filtres.annee,
      ),
    }));
  return { annee: filtres.annee, lignes, totaux };
}

// Journal d'audit des modifications de droits, du plus récent au plus ancien
// (500 lignes au plus).

export interface EntreeJournal {
  id: string;
  collaborateurId: string;
  collaborateurNom: string;
  typeAbsenceId: string;
  typeNom: string;
  annee: number;
  champ: "ACQUIS" | "REPORT";
  ancienneValeur: number | null;
  nouvelleValeur: number;
  modifieLe: Date;
  auteurId: string | null;
}

export async function listerJournal(
  db: Db,
  filtres: FiltresJournal,
): Promise<EntreeJournal[]> {
  const conditions: SQL[] = [];
  if (filtres.collaborateurId) {
    conditions.push(eq(journalSolde.collaborateurId, filtres.collaborateurId));
  }
  if (filtres.annee !== null) {
    conditions.push(eq(journalSolde.annee, filtres.annee));
  }
  const lignes = await db
    .select({
      id: journalSolde.id,
      collaborateurId: journalSolde.collaborateurId,
      collaborateurNom: collaborateur.nom,
      typeAbsenceId: journalSolde.typeAbsenceId,
      typeNom: typeAbsence.nom,
      annee: journalSolde.annee,
      champ: journalSolde.champ,
      ancienneValeur: journalSolde.ancienneValeur,
      nouvelleValeur: journalSolde.nouvelleValeur,
      modifieLe: journalSolde.modifieLe,
      auteurId: journalSolde.auteurId,
    })
    .from(journalSolde)
    .innerJoin(collaborateur, eq(journalSolde.collaborateurId, collaborateur.id))
    .innerJoin(typeAbsence, eq(journalSolde.typeAbsenceId, typeAbsence.id))
    .where(and(...conditions))
    .orderBy(desc(journalSolde.modifieLe), asc(journalSolde.champ))
    .limit(LIMITE_JOURNAL);
  return lignes.map((ligne) => ({
    ...ligne,
    ancienneValeur:
      ligne.ancienneValeur === null ? null : Number(ligne.ancienneValeur),
    nouvelleValeur: Number(ligne.nouvelleValeur),
  }));
}
