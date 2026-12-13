import type { NextRequest } from "next/server";
import { lireCorps, repondre } from "@/lib/organisation/http";
import { traiterApiSoldes } from "@/lib/soldes/api";
import { dependancesSoldes } from "@/lib/soldes/http";

export const dynamic = "force-dynamic";

interface Contexte {
  params: Promise<{ ressource: string }>;
}

export async function GET(requete: NextRequest, { params }: Contexte) {
  const { ressource } = await params;
  const recherche = requete.nextUrl.searchParams;
  return repondre(
    await traiterApiSoldes(
      {
        ressource,
        methode: "GET",
        filtres: {
          annee: recherche.get("annee"),
          equipeId: recherche.get("equipeId"),
          collaborateurId: recherche.get("collaborateurId"),
        },
      },
      dependancesSoldes(),
    ),
  );
}

export async function POST(requete: NextRequest, { params }: Contexte) {
  const { ressource } = await params;
  const corps = await lireCorps(requete);
  return repondre(
    await traiterApiSoldes(
      { ressource, methode: "POST", corps },
      dependancesSoldes(),
    ),
  );
}
