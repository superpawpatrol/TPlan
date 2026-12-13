import { NextResponse, type NextRequest } from "next/server";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import type { DependancesApi, ReponseApi } from "./api";

export function dependances(): DependancesApi {
  return {
    db: obtenirDb(),
    ecritureActivee: ecritureOrganisationActivee(),
  };
}

export function repondre(reponse: ReponseApi): NextResponse {
  if (reponse.statut === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(reponse.corps, { status: reponse.statut });
}

export async function lireCorps(requete: NextRequest): Promise<unknown> {
  try {
    return (await requete.json()) as unknown;
  } catch {
    return undefined;
  }
}
