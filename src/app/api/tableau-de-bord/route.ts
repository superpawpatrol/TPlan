import type { NextRequest } from "next/server";
import { repondre } from "@/lib/organisation/http";
import { traiterApiTableauDeBord } from "@/lib/tableau-de-bord/api";
import { dependancesTableauDeBord } from "@/lib/tableau-de-bord/http";

export const dynamic = "force-dynamic";

// Lecture seule : GET /api/tableau-de-bord?vue=collaborateur|equipe&id=...&annees=2025,2026
export async function GET(requete: NextRequest) {
  const recherche = requete.nextUrl.searchParams;
  return repondre(
    await traiterApiTableauDeBord(
      {
        methode: "GET",
        filtres: {
          vue: recherche.get("vue"),
          id: recherche.get("id"),
          annees: recherche.get("annees"),
        },
      },
      dependancesTableauDeBord(),
    ),
  );
}
