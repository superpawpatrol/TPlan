import { dependances } from "@/lib/organisation/http";
import type { DependancesAbsences } from "./api";
import { chargerJoursFeries } from "./calendrier";

export function dependancesAbsences(): DependancesAbsences {
  const base = dependances();
  return {
    ...base,
    joursFeries: (periode) => chargerJoursFeries(base.db, periode),
  };
}
