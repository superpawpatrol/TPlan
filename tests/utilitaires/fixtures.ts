import { readFileSync } from "node:fs";
import path from "node:path";

export function lireFixture(nom: string): unknown {
  const contenu = readFileSync(
    path.join("tests", "fixtures", "calendrier", nom),
    "utf8",
  );
  return JSON.parse(contenu) as unknown;
}
