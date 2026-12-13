import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { lireEntitesSpec } from "./utilitaires/entites-spec";

const dossier = "db/migrations";
const fichiers = readdirSync(dossier)
  .filter((nom) => nom.endsWith(".sql"))
  .sort();
const sql = fichiers
  .map((nom) => readFileSync(path.join(dossier, nom), "utf8"))
  .join("\n");

describe("migrations SQL", () => {
  it("nomme les migrations NNNN_nom.sql avec une numérotation continue", () => {
    expect(fichiers.length).toBeGreaterThan(0);
    fichiers.forEach((nom, index) => {
      const prefixe = String(index + 1).padStart(4, "0");
      expect(nom).toMatch(new RegExp(`^${prefixe}_[a-z0-9_]+\\.sql$`));
    });
  });

  it("crée une table pour chaque entité du modèle, avec ses colonnes", () => {
    for (const entite of lireEntitesSpec()) {
      const bloc = new RegExp(
        `CREATE TABLE ${entite.table} \\(([\\s\\S]*?)\\n\\);`,
      ).exec(sql);
      if (!bloc) {
        throw new Error(`Table absente des migrations : ${entite.table}`);
      }
      for (const colonne of entite.colonnes) {
        expect(bloc[1], `${entite.table}.${colonne}`).toMatch(
          new RegExp(`^\\s+${colonne}\\s`, "m"),
        );
      }
    }
  });

  it("n'insère que les référentiels fixes des zones et les catégories initiales (EXG-021)", () => {
    const tables = [...sql.matchAll(/INSERT INTO (\w+)/g)].map(
      (correspondance) => correspondance[1],
    );
    expect(tables.length).toBeGreaterThan(0);
    for (const table of tables) {
      expect(["zone_scolaire", "zone_ferie", "categorie"]).toContain(table);
    }
  });

  it("ne crée que les quatre catégories initiales (EXG-021)", () => {
    const insertion = /INSERT INTO categorie \(nom, couleur\) VALUES([\s\S]*?);/.exec(
      sql,
    );
    if (!insertion) {
      throw new Error("Insertion des catégories initiales absente des migrations");
    }
    const noms = [...insertion[1].matchAll(/\('((?:[^']|'')+)'/g)].map(
      (correspondance) => correspondance[1].replace(/''/g, "'"),
    );
    expect(noms).toEqual([
      "Télétravail",
      "Déplacement",
      "Jour d'école",
      "Intervention",
    ]);
  });
});
