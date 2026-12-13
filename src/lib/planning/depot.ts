import { and, eq, type SQL } from "drizzle-orm";
import { collaborateur, departement, equipe } from "@/db/schema";
import { estZoneScolaire } from "@/lib/calendrier/types";
import type { obtenirDb } from "@/lib/db";
import {
  zoneEffective,
  type CollaborateurGrille,
} from "./grille";
import type { ZoneScolaire } from "@/lib/calendrier/types";

type Db = ReturnType<typeof obtenirDb>;

export interface FiltresPlanning {
  equipeId: string | null;
  departementId: string | null;
}

// Collaborateurs affichés : ceux de l'équipe ou du département filtré, sans
// tenir compte des dates d'entrée et de sortie (QO-026).
export async function chargerCollaborateursPlanning(
  db: Db,
  filtres: FiltresPlanning,
  zoneParDefaut: ZoneScolaire | null,
): Promise<CollaborateurGrille[]> {
  const conditions: SQL[] = [];
  if (filtres.equipeId) {
    conditions.push(eq(equipe.id, filtres.equipeId));
  }
  if (filtres.departementId) {
    conditions.push(eq(departement.id, filtres.departementId));
  }
  const lignes = await db
    .select({
      id: collaborateur.id,
      nom: collaborateur.nom,
      zone: collaborateur.zoneScolaireCode,
      equipeId: equipe.id,
      equipeNom: equipe.nom,
      equipeCouleur: equipe.couleur,
      departementNom: departement.nom,
      departementCouleur: departement.couleur,
    })
    .from(collaborateur)
    .innerJoin(equipe, eq(collaborateur.equipeId, equipe.id))
    .innerJoin(departement, eq(equipe.departementId, departement.id))
    .where(and(...conditions));
  return lignes.map((ligne) => ({
    ...ligne,
    zone: zoneEffective(
      estZoneScolaire(ligne.zone) ? ligne.zone : null,
      zoneParDefaut,
    ),
  }));
}
