import { aujourdhuiParis } from "@/lib/calendrier/dates";
import { dependances } from "@/lib/organisation/http";
import type { DependancesSoldes } from "./api";

export function dependancesSoldes(): DependancesSoldes {
  return { ...dependances(), aujourdhui: aujourdhuiParis };
}
