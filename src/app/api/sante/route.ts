import { type NextRequest, NextResponse } from "next/server";
import { verifierBase } from "@/lib/db";
import {
  codeHttpSante,
  construireReponseSante,
  type EtatBase,
} from "@/lib/sante";

export const dynamic = "force-dynamic";

// GET /api/sante : vivacité de l'application.
// GET /api/sante?base=1 : vérifie en plus la connexion à PostgreSQL.
export async function GET(requete: NextRequest) {
  let etat: EtatBase = "non_verifiee";
  if (requete.nextUrl.searchParams.get("base") === "1") {
    etat = (await verifierBase()) ? "ok" : "indisponible";
  }
  const reponse = construireReponseSante(etat);
  return NextResponse.json(reponse, { status: codeHttpSante(reponse) });
}
