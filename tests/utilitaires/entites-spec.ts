import { readFileSync } from "node:fs";

export interface EntiteSpec {
  table: string;
  colonnes: string[];
}

// Lit les entités et leurs attributs dans le diagramme du modèle de données.
export function lireEntitesSpec(): EntiteSpec[] {
  const contenu = readFileSync("docs/specs/03-modele-donnees.md", "utf8");
  const entites: EntiteSpec[] = [];
  const motif = /^ {4}([A-Z_]+) \{\n([\s\S]*?)\n {4}\}/gm;
  for (const correspondance of contenu.matchAll(motif)) {
    const colonnes = [
      ...correspondance[2].matchAll(/^ {8}\w+ (\w+)/gm),
    ].map((champ) => champ[1]);
    entites.push({ table: correspondance[1].toLowerCase(), colonnes });
  }
  return entites;
}
