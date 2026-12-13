import type { NextRequest } from "next/server";
import { traiterApi } from "@/lib/organisation/api";
import { dependances, lireCorps, repondre } from "@/lib/organisation/http";

export const dynamic = "force-dynamic";

interface Contexte {
  params: Promise<{ ressource: string; id: string }>;
}

export async function PUT(requete: NextRequest, { params }: Contexte) {
  const { ressource, id } = await params;
  const corps = await lireCorps(requete);
  return repondre(
    await traiterApi({ ressource, id, methode: "PUT", corps }, dependances()),
  );
}

export async function DELETE(_requete: NextRequest, { params }: Contexte) {
  const { ressource, id } = await params;
  return repondre(
    await traiterApi({ ressource, id, methode: "DELETE" }, dependances()),
  );
}
