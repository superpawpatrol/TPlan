import type { NextRequest } from "next/server";
import { traiterApiAbsences } from "@/lib/absences/api";
import { dependancesAbsences } from "@/lib/absences/http";
import { lireCorps, repondre } from "@/lib/organisation/http";

export const dynamic = "force-dynamic";

interface Contexte {
  params: Promise<{ ressource: string }>;
}

export async function GET(requete: NextRequest, { params }: Contexte) {
  const { ressource } = await params;
  const recherche = requete.nextUrl.searchParams;
  return repondre(
    await traiterApiAbsences(
      {
        ressource,
        methode: "GET",
        filtres: {
          collaborateurId: recherche.get("collaborateurId"),
          debut: recherche.get("debut"),
          fin: recherche.get("fin"),
        },
      },
      dependancesAbsences(),
    ),
  );
}

export async function POST(requete: NextRequest, { params }: Contexte) {
  const { ressource } = await params;
  const corps = await lireCorps(requete);
  return repondre(
    await traiterApiAbsences(
      { ressource, methode: "POST", corps },
      dependancesAbsences(),
    ),
  );
}
