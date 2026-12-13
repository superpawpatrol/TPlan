import { chargerJoursFeries } from "@/lib/absences/calendrier";
import { aujourdhuiParis } from "@/lib/calendrier/dates";
import { obtenirDb } from "@/lib/db";
import type { DependancesTableauDeBord } from "./service";

export function dependancesTableauDeBord(): DependancesTableauDeBord {
  const db = obtenirDb();
  return {
    db,
    aujourdhui: aujourdhuiParis,
    joursFeries: (periode) => chargerJoursFeries(db, periode),
  };
}
