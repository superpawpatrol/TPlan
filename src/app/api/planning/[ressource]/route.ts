import type { NextRequest } from "next/server";
import { dependances, lireCorps, repondre } from "@/lib/organisation/http";
import { traiterApiPlanning } from "@/lib/planning/api";

export const dynamic = "force-dynamic";

interface Contexte {
  params: Promise<{ ressource: string }>;
}

export async function GET(requete: NextRequest, { params }: Contexte) {
  const { ressource } = await params;
  return repondre(
    await traiterApiPlanning(
      {
        ressource,
        methode: "GET",
        archivees: requete.nextUrl.searchParams.get("archivees") === "1",
      },
      dependances(),
    ),
  );
}

export async function POST(requete: NextRequest, { params }: Contexte) {
  const { ressource } = await params;
  const corps = await lireCorps(requete);
  return repondre(
    await traiterApiPlanning(
      { ressource, methode: "POST", corps },
      dependances(),
    ),
  );
}
