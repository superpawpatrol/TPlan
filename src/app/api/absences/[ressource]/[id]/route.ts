import type { NextRequest } from "next/server";
import { traiterApiAbsences } from "@/lib/absences/api";
import { dependancesAbsences } from "@/lib/absences/http";
import { lireCorps, repondre } from "@/lib/organisation/http";

export const dynamic = "force-dynamic";

interface Contexte {
  params: Promise<{ ressource: string; id: string }>;
}

export async function PUT(requete: NextRequest, { params }: Contexte) {
  const { ressource, id } = await params;
  const corps = await lireCorps(requete);
  return repondre(
    await traiterApiAbsences(
      { ressource, id, methode: "PUT", corps },
      dependancesAbsences(),
    ),
  );
}
