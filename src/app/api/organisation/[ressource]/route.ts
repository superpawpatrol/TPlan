import type { NextRequest } from "next/server";
import { traiterApi } from "@/lib/organisation/api";
import { dependances, lireCorps, repondre } from "@/lib/organisation/http";

export const dynamic = "force-dynamic";

interface Contexte {
  params: Promise<{ ressource: string }>;
}

export async function GET(_requete: NextRequest, { params }: Contexte) {
  const { ressource } = await params;
  return repondre(
    await traiterApi({ ressource, methode: "GET" }, dependances()),
  );
}

export async function POST(requete: NextRequest, { params }: Contexte) {
  const { ressource } = await params;
  const corps = await lireCorps(requete);
  return repondre(
    await traiterApi({ ressource, methode: "POST", corps }, dependances()),
  );
}
