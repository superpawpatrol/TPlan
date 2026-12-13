import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const dossier = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "db",
  "migrations",
);

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("La variable d'environnement DATABASE_URL est obligatoire.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (nom text PRIMARY KEY, applique_le timestamptz NOT NULL DEFAULT now())",
  );
  const fichiers = (await readdir(dossier))
    .filter((nom) => /^\d{4}_.+\.sql$/.test(nom))
    .sort();
  const dejaAppliquees = new Set(
    (await client.query("SELECT nom FROM schema_migrations")).rows.map(
      (ligne) => ligne.nom,
    ),
  );
  for (const fichier of fichiers) {
    if (dejaAppliquees.has(fichier)) {
      console.log(`Migration déjà appliquée : ${fichier}`);
      continue;
    }
    const sql = await readFile(path.join(dossier, fichier), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (nom) VALUES ($1)", [
        fichier,
      ]);
      await client.query("COMMIT");
      console.log(`Migration appliquée : ${fichier}`);
    } catch (erreur) {
      await client.query("ROLLBACK");
      throw erreur;
    }
  }
} finally {
  await client.end();
}
