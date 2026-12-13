import { NextResponse } from "next/server";
import { codeHttpSante, construireReponseSante } from "@/lib/sante";

export const dynamic = "force-dynamic";

export function GET() {
  const reponse = construireReponseSante("non_verifiee");
  return NextResponse.json(reponse, { status: codeHttpSante(reponse) });
}
