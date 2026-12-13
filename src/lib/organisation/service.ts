import { asc, eq } from "drizzle-orm";
import {
  collaborateur,
  departement,
  equipe,
  parametresEntreprise,
} from "@/db/schema";
import { estZoneScolaire, type ZoneScolaire } from "@/lib/calendrier/types";
import type { obtenirDb } from "@/lib/db";
import type {
  DonneesCollaborateur,
  DonneesDepartement,
  DonneesEquipe,
} from "./validation";

type Db = ReturnType<typeof obtenirDb>;

export type ResultatService<T> =
  | { ok: true; valeur: T }
  | { ok: false; statut: 400 | 404 | 409; erreurs: string[] };

function codePg(erreur: unknown): string | undefined {
  const brut = erreur as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = brut?.code ?? brut?.cause?.code;
  return typeof code === "string" ? code : undefined;
}

function echec(
  erreur: unknown,
  referenceInvalide: string,
  unicite = "Un élément identique existe déjà.",
): ResultatService<never> {
  switch (codePg(erreur)) {
    case "23503":
      return { ok: false, statut: 409, erreurs: [referenceInvalide] };
    case "23505":
      return { ok: false, statut: 409, erreurs: [unicite] };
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

const INTROUVABLE: ResultatService<never> = {
  ok: false,
  statut: 404,
  erreurs: ["Élément introuvable."],
};

// Départements

export async function listerDepartements(db: Db) {
  return db.select().from(departement).orderBy(asc(departement.nom));
}

export async function creerDepartement(
  db: Db,
  donnees: DonneesDepartement,
): Promise<ResultatService<typeof departement.$inferSelect>> {
  try {
    const [ligne] = await db.insert(departement).values(donnees).returning();
    return { ok: true, valeur: ligne };
  } catch (erreur) {
    return echec(erreur, "Référence inexistante.");
  }
}

export async function modifierDepartement(
  db: Db,
  id: string,
  donnees: DonneesDepartement,
): Promise<ResultatService<typeof departement.$inferSelect>> {
  try {
    const [ligne] = await db
      .update(departement)
      .set(donnees)
      .where(eq(departement.id, id))
      .returning();
    return ligne ? { ok: true, valeur: ligne } : INTROUVABLE;
  } catch (erreur) {
    return echec(erreur, "Référence inexistante.");
  }
}

export async function supprimerDepartement(
  db: Db,
  id: string,
): Promise<ResultatService<{ id: string }>> {
  try {
    const [ligne] = await db
      .delete(departement)
      .where(eq(departement.id, id))
      .returning({ id: departement.id });
    return ligne ? { ok: true, valeur: ligne } : INTROUVABLE;
  } catch (erreur) {
    return echec(
      erreur,
      "Suppression impossible : des équipes sont rattachées à ce département.",
    );
  }
}

// Équipes

export async function listerEquipes(db: Db) {
  return db
    .select({
      id: equipe.id,
      nom: equipe.nom,
      couleur: equipe.couleur,
      departementId: equipe.departementId,
      departementNom: departement.nom,
      departementCouleur: departement.couleur,
    })
    .from(equipe)
    .innerJoin(departement, eq(equipe.departementId, departement.id))
    .orderBy(asc(departement.nom), asc(equipe.nom));
}

export async function creerEquipe(
  db: Db,
  donnees: DonneesEquipe,
): Promise<ResultatService<typeof equipe.$inferSelect>> {
  try {
    const [ligne] = await db.insert(equipe).values(donnees).returning();
    return { ok: true, valeur: ligne };
  } catch (erreur) {
    return echec(erreur, "Le département indiqué n'existe pas.");
  }
}

export async function modifierEquipe(
  db: Db,
  id: string,
  donnees: DonneesEquipe,
): Promise<ResultatService<typeof equipe.$inferSelect>> {
  try {
    const [ligne] = await db
      .update(equipe)
      .set(donnees)
      .where(eq(equipe.id, id))
      .returning();
    return ligne ? { ok: true, valeur: ligne } : INTROUVABLE;
  } catch (erreur) {
    return echec(erreur, "Le département indiqué n'existe pas.");
  }
}

export async function supprimerEquipe(
  db: Db,
  id: string,
): Promise<ResultatService<{ id: string }>> {
  try {
    const [ligne] = await db
      .delete(equipe)
      .where(eq(equipe.id, id))
      .returning({ id: equipe.id });
    return ligne ? { ok: true, valeur: ligne } : INTROUVABLE;
  } catch (erreur) {
    return echec(
      erreur,
      "Suppression impossible : des collaborateurs sont rattachés à cette équipe.",
    );
  }
}

// Collaborateurs (le hachage du mot de passe n'est jamais retourné).

const colonnesCollaborateur = {
  id: collaborateur.id,
  nom: collaborateur.nom,
  email: collaborateur.email,
  role: collaborateur.role,
  equipeId: collaborateur.equipeId,
  managerId: collaborateur.managerId,
  zoneScolaireCode: collaborateur.zoneScolaireCode,
  dateEntree: collaborateur.dateEntree,
  dateSortie: collaborateur.dateSortie,
};

export type LigneCollaborateur = Pick<
  typeof collaborateur.$inferSelect,
  | "id"
  | "nom"
  | "email"
  | "role"
  | "equipeId"
  | "managerId"
  | "zoneScolaireCode"
  | "dateEntree"
  | "dateSortie"
>;

const MESSAGE_REFERENCE_COLLABORATEUR =
  "L'équipe ou le manager indiqué n'existe pas, ou la zone scolaire est inconnue.";
const MESSAGE_EMAIL = "Cette adresse e-mail est déjà utilisée.";

export async function listerCollaborateurs(db: Db) {
  return db
    .select({ ...colonnesCollaborateur, equipeNom: equipe.nom })
    .from(collaborateur)
    .innerJoin(equipe, eq(collaborateur.equipeId, equipe.id))
    .orderBy(asc(collaborateur.nom));
}

// Collaborateur créé sans mot de passe : compte non activable avant
// l'authentification (QO-026).
export async function creerCollaborateur(
  db: Db,
  donnees: DonneesCollaborateur,
): Promise<ResultatService<LigneCollaborateur>> {
  try {
    const [ligne] = await db
      .insert(collaborateur)
      .values({ ...donnees, motDePasseHache: "" })
      .returning(colonnesCollaborateur);
    return { ok: true, valeur: ligne };
  } catch (erreur) {
    return echec(erreur, MESSAGE_REFERENCE_COLLABORATEUR, MESSAGE_EMAIL);
  }
}

export async function modifierCollaborateur(
  db: Db,
  id: string,
  donnees: DonneesCollaborateur,
): Promise<ResultatService<LigneCollaborateur>> {
  if (donnees.managerId === id) {
    return {
      ok: false,
      statut: 400,
      erreurs: ["Un collaborateur ne peut pas être son propre manager."],
    };
  }
  try {
    const [ligne] = await db
      .update(collaborateur)
      .set(donnees)
      .where(eq(collaborateur.id, id))
      .returning(colonnesCollaborateur);
    return ligne ? { ok: true, valeur: ligne } : INTROUVABLE;
  } catch (erreur) {
    return echec(erreur, MESSAGE_REFERENCE_COLLABORATEUR, MESSAGE_EMAIL);
  }
}

export async function supprimerCollaborateur(
  db: Db,
  id: string,
): Promise<ResultatService<{ id: string }>> {
  try {
    const [ligne] = await db
      .delete(collaborateur)
      .where(eq(collaborateur.id, id))
      .returning({ id: collaborateur.id });
    return ligne ? { ok: true, valeur: ligne } : INTROUVABLE;
  } catch (erreur) {
    return echec(
      erreur,
      "Suppression impossible : des données ou des collaborateurs sont rattachés à ce collaborateur.",
    );
  }
}

// Configuration : zone scolaire par défaut de l'entreprise (QO-012).

export async function lireZoneParDefaut(db: Db): Promise<ZoneScolaire | null> {
  const [ligne] = await db
    .select({ zone: parametresEntreprise.zoneScolaireCode })
    .from(parametresEntreprise)
    .limit(1);
  const zone = ligne?.zone;
  return estZoneScolaire(zone) ? zone : null;
}

export async function definirZoneParDefaut(
  db: Db,
  zone: ZoneScolaire | null,
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(parametresEntreprise);
    if (zone) {
      await tx.insert(parametresEntreprise).values({ zoneScolaireCode: zone });
    }
  });
}
