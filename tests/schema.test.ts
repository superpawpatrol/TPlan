import { getTableColumns, getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { lireEntitesSpec } from "./utilitaires/entites-spec";

const tablesOrm = Object.values(schema).filter((valeur) =>
  is(valeur, PgTable),
) as PgTable[];

describe("schéma ORM et modèle de données", () => {
  it("lit 15 entités dans le modèle de données", () => {
    expect(lireEntitesSpec()).toHaveLength(15);
  });

  it("déclare une table ORM pour chaque entité", () => {
    const attendues = lireEntitesSpec()
      .map((entite) => entite.table)
      .sort();
    const declarees = tablesOrm.map((table) => getTableName(table)).sort();
    expect(declarees).toEqual(attendues);
  });

  it("déclare les colonnes du modèle pour chaque table", () => {
    for (const entite of lireEntitesSpec()) {
      const table = tablesOrm.find((t) => getTableName(t) === entite.table);
      expect(table, entite.table).toBeDefined();
      if (!table) {
        continue;
      }
      const colonnes = Object.values(getTableColumns(table))
        .map((colonne) => colonne.name)
        .sort();
      expect(colonnes, entite.table).toEqual([...entite.colonnes].sort());
    }
  });
});
