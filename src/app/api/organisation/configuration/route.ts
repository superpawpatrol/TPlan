import type { NextRequest } from "next/server";
import { traiterApi } from "@/lib/organisation/api";
import { dependances, lireCorps, repondre } from "@/lib/organisation/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return repondre(
    await traiterApi(
      { ressource: "configuration", methode: "GET" },
      dependances(),
    ),
  );
}

export async function PUT(requete: NextRequest) {
  const corps = await lireCorps(requete);
  return repondre(
    await traiterApi(
      { ressource: "configuration", methode: "PUT", corps },
      dependances(),
    ),
  );
}
