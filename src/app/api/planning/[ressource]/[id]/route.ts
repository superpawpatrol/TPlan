import type { NextRequest } from "next/server";
import { dependances, lireCorps, repondre } from "@/lib/organisation/http";
import { traiterApiPlanning } from "@/lib/planning/api";

export const dynamic = "force-dynamic";

interface Contexte {
  params: Promise<{ ressource: string; id: string }>;
}

export async function PUT(requete: NextRequest, { params }: Contexte) {
  const { ressource, id } = await params;
  const corps = await lireCorps(requete);
  return repondre(
    await traiterApiPlanning(
      { ressource, id, methode: "PUT", corps },
      dependances(),
    ),
  );
}
