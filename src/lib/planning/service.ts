import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import {
  assignation,
  categorie,
  collaborateur,
  departement,
  entreePlanning,
  equipe,
} from "@/db/schema";
import type { obtenirDb } from "@/lib/db";
import type { ResultatService } from "@/lib/organisation/service";
import {
  arbitrer,
  entreesARouvrir,
  genererEntrees,
  type EntreePlanning,
  type MiseAJourRetenue,
} from "./assignations";
import type { DonneesAssignation, DonneesCategorie } from "./validation";

type Db = ReturnType<typeof obtenirDb>;

export type LigneCategorie = typeof categorie.$inferSelect;

function codePg(erreur: unknown): string | undefined {
  const brut = erreur as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = brut?.code ?? brut?.cause?.code;
  return typeof code === "string" ? code : undefined;
}

function echecCategorie(erreur: unknown): ResultatService<never> {
  switch (codePg(erreur)) {
    case "23505":
      return {
        ok: false,
        statut: 409,
        erreurs: ["Une catégorie de ce nom existe déjà."],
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

// Catégories (EXG-020). Une catégorie archivée n'est plus proposée à la saisie
// mais reste visible dans l'historique ; il n'y a pas de suppression (QO-027).

export async function listerCategories(
  db: Db,
  inclureArchivees: boolean,
): Promise<LigneCategorie[]> {
  const requete = db.select().from(categorie);
  return (
    inclureArchivees ? requete : requete.where(eq(categorie.archivee, false))
  ).orderBy(asc(categorie.nom));
}

export async function creerCategorie(
  db: Db,
  donnees: DonneesCategorie,
): Promise<ResultatService<LigneCategorie>> {
  try {
    const [ligne] = await db.insert(categorie).values(donnees).returning();
    return { ok: true, valeur: ligne };
  } catch (erreur) {
    return echecCategorie(erreur);
  }
}

export async function modifierCategorie(
  db: Db,
  id: string,
  donnees: DonneesCategorie,
): Promise<ResultatService<LigneCategorie>> {
  try {
    const [ligne] = await db
      .update(categorie)
      .set(donnees)
      .where(eq(categorie.id, id))
      .returning();
    return ligne
      ? { ok: true, valeur: ligne }
      : { ok: false, statut: 404, erreurs: ["Catégorie introuvable."] };
  } catch (erreur) {
    return echecCategorie(erreur);
  }
}

// Assignation (EXG-022 à EXG-024)

export interface ResultatAssignation {
  assignation: typeof assignation.$inferSelect;
  nombreEntrees: number;
}

// Crée l'assignation et une entrée de planning par collaborateur ciblé, dans
// une seule transaction. Les entrées existantes écartées qui chevauchent une
// nouvelle entrée redeviennent retenues : le conflit est à arbitrer (QO-027).
export async function creerAssignation(
  db: Db,
  donnees: DonneesAssignation,
): Promise<ResultatService<ResultatAssignation>> {
  return db.transaction(
    async (tx): Promise<ResultatService<ResultatAssignation>> => {
      const [laCategorie] = await tx
        .select()
        .from(categorie)
        .where(eq(categorie.id, donnees.categorieId));
      if (!laCategorie) {
        return { ok: false, statut: 404, erreurs: ["Catégorie introuvable."] };
      }
      if (laCategorie.archivee) {
        return {
          ok: false,
          statut: 409,
          erreurs: [
            "Cette catégorie est archivée : elle n'est plus proposée à l'assignation.",
          ],
        };
      }
      if (donnees.cibleType === "COLLABORATEUR" && donnees.cibleId) {
        const [cible] = await tx
          .select({ id: collaborateur.id })
          .from(collaborateur)
          .where(eq(collaborateur.id, donnees.cibleId));
        if (!cible) {
          return {
            ok: false,
            statut: 404,
            erreurs: ["Collaborateur introuvable."],
          };
        }
      }
      if (donnees.cibleType === "DEPARTEMENT" && donnees.cibleId) {
        const [cible] = await tx
          .select({ id: departement.id })
          .from(departement)
          .where(eq(departement.id, donnees.cibleId));
        if (!cible) {
          return {
            ok: false,
            statut: 404,
            erreurs: ["Département introuvable."],
          };
        }
      }

      const collaborateurs = await tx
        .select({
          id: collaborateur.id,
          departementId: equipe.departementId,
          dateEntree: collaborateur.dateEntree,
          dateSortie: collaborateur.dateSortie,
        })
        .from(collaborateur)
        .innerJoin(equipe, eq(collaborateur.equipeId, equipe.id));
      const entrees = genererEntrees(donnees, collaborateurs);
      if (entrees.length === 0) {
        return {
          ok: false,
          statut: 400,
          erreurs: [
            "Aucun collaborateur actif sur la période pour cette cible.",
          ],
        };
      }

      const [creee] = await tx
        .insert(assignation)
        .values({
          categorieId: donnees.categorieId,
          cibleType: donnees.cibleType,
          cibleId: donnees.cibleId,
          dateDebut: donnees.dateDebut,
          dateFin: donnees.dateFin,
        })
        .returning();

      const ecartees: EntreePlanning[] = await tx
        .select({
          id: entreePlanning.id,
          collaborateurId: entreePlanning.collaborateurId,
          categorieId: entreePlanning.categorieId,
          dateDebut: entreePlanning.dateDebut,
          dateFin: entreePlanning.dateFin,
          retenue: entreePlanning.retenue,
        })
        .from(entreePlanning)
        .where(
          and(
            inArray(
              entreePlanning.collaborateurId,
              entrees.map((entree) => entree.collaborateurId),
            ),
            eq(entreePlanning.retenue, false),
            lte(entreePlanning.dateDebut, donnees.dateFin),
            gte(entreePlanning.dateFin, donnees.dateDebut),
          ),
        );
      const aRouvrir = new Set<string>();
      for (const entree of entrees) {
        for (const id of entreesARouvrir(ecartees, entree)) {
          aRouvrir.add(id);
        }
      }
      if (aRouvrir.size > 0) {
        await tx
          .update(entreePlanning)
          .set({ retenue: true })
          .where(inArray(entreePlanning.id, [...aRouvrir]));
      }

      await tx
        .insert(entreePlanning)
        .values(entrees.map((entree) => ({ ...entree, assignationId: creee.id })));
      return {
        ok: true,
        valeur: { assignation: creee, nombreEntrees: entrees.length },
      };
    },
  );
}

// Lecture des entrées qui touchent une période, avec leur catégorie.

export interface EntreeAvecCategorie extends EntreePlanning {
  categorieNom: string;
  categorieCouleur: string;
  categorieArchivee: boolean;
}

export async function chargerEntrees(
  db: Db,
  dateDebut: string,
  dateFin: string,
  collaborateurIds: readonly string[],
): Promise<EntreeAvecCategorie[]> {
  if (collaborateurIds.length === 0) {
    return [];
  }
  return db
    .select({
      id: entreePlanning.id,
      collaborateurId: entreePlanning.collaborateurId,
      categorieId: entreePlanning.categorieId,
      dateDebut: entreePlanning.dateDebut,
      dateFin: entreePlanning.dateFin,
      retenue: entreePlanning.retenue,
      categorieNom: categorie.nom,
      categorieCouleur: categorie.couleur,
      categorieArchivee: categorie.archivee,
    })
    .from(entreePlanning)
    .innerJoin(categorie, eq(entreePlanning.categorieId, categorie.id))
    .where(
      and(
        inArray(entreePlanning.collaborateurId, [...collaborateurIds]),
        lte(entreePlanning.dateDebut, dateFin),
        gte(entreePlanning.dateFin, dateDebut),
      ),
    );
}

// Arbitrage du manager (EXG-025, QO-014) : l'entrée choisie est retenue, les
// entrées du même collaborateur qui la chevauchent ne le sont plus.
export async function arbitrerEntree(
  db: Db,
  entreeId: string,
): Promise<ResultatService<{ misesAJour: MiseAJourRetenue[] }>> {
  return db.transaction(
    async (
      tx,
    ): Promise<ResultatService<{ misesAJour: MiseAJourRetenue[] }>> => {
      const [choisie] = await tx
        .select()
        .from(entreePlanning)
        .where(eq(entreePlanning.id, entreeId));
      if (!choisie) {
        return { ok: false, statut: 404, erreurs: ["Entrée introuvable."] };
      }
      const voisines: EntreePlanning[] = await tx
        .select({
          id: entreePlanning.id,
          collaborateurId: entreePlanning.collaborateurId,
          categorieId: entreePlanning.categorieId,
          dateDebut: entreePlanning.dateDebut,
          dateFin: entreePlanning.dateFin,
          retenue: entreePlanning.retenue,
        })
        .from(entreePlanning)
        .where(
          and(
            eq(entreePlanning.collaborateurId, choisie.collaborateurId),
            lte(entreePlanning.dateDebut, choisie.dateFin),
            gte(entreePlanning.dateFin, choisie.dateDebut),
          ),
        );
      const misesAJour = arbitrer(voisines, entreeId) ?? [];
      const retenues = misesAJour
        .filter((miseAJour) => miseAJour.retenue)
        .map((miseAJour) => miseAJour.id);
      const ecartees = misesAJour
        .filter((miseAJour) => !miseAJour.retenue)
        .map((miseAJour) => miseAJour.id);
      if (retenues.length > 0) {
        await tx
          .update(entreePlanning)
          .set({ retenue: true })
          .where(inArray(entreePlanning.id, retenues));
      }
      if (ecartees.length > 0) {
        await tx
          .update(entreePlanning)
          .set({ retenue: false })
          .where(inArray(entreePlanning.id, ecartees));
      }
      return { ok: true, valeur: { misesAJour } };
    },
  );
}
