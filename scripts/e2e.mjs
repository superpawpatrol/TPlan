import { readFile } from "node:fs/promises";
import pg from "pg";

const urlApplication = process.env.BASE_URL ?? "http://localhost:3000";
const urlBase = process.env.DATABASE_URL;
const echecs = [];

function verifier(condition, message) {
  if (condition) {
    console.log(`OK    ${message}`);
  } else {
    console.error(`ÉCHEC ${message}`);
    echecs.push(message);
  }
}

const accueil = await fetch(`${urlApplication}/`);
const html = await accueil.text();
verifier(accueil.status === 200, "La page d'accueil répond avec le code 200");
verifier(html.includes('lang="fr"'), "La page d'accueil est en français");
verifier(html.includes("TPlan"), "La page d'accueil affiche le nom de l'application");

const sante = await fetch(`${urlApplication}/api/sante`);
const corpsSante = await sante.json();
verifier(
  sante.status === 200 && corpsSante.statut === "ok",
  "GET /api/sante répond ok",
);

const santeBase = await fetch(`${urlApplication}/api/sante?base=1`);
const corpsSanteBase = await santeBase.json();
verifier(
  santeBase.status === 200 && corpsSanteBase.base === "ok",
  "GET /api/sante?base=1 confirme la connexion à PostgreSQL",
);

if (urlBase) {
  const specification = await readFile(
    "docs/specs/03-modele-donnees.md",
    "utf8",
  );
  const attendues = [...specification.matchAll(/^ {4}([A-Z_]+) \{$/gm)].map(
    (correspondance) => correspondance[1].toLowerCase(),
  );
  verifier(attendues.length === 14, "Le modèle de données compte 14 entités");

  const client = new pg.Client({ connectionString: urlBase });
  await client.connect();
  try {
    const tables = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'",
    );
    const presentes = new Set(tables.rows.map((ligne) => ligne.table_name));
    for (const table of attendues) {
      verifier(presentes.has(table), `La table ${table} existe en base`);
    }
    const zones = await client.query(
      "SELECT code FROM zone_scolaire ORDER BY code",
    );
    verifier(
      zones.rows.map((ligne) => ligne.code).join(",") === "A,B,C",
      "Les zones scolaires A, B et C sont chargées",
    );
  } finally {
    await client.end();
  }
} else {
  verifier(false, "DATABASE_URL est requise pour le test de bout en bout");
}

if (echecs.length > 0) {
  console.error(`${echecs.length} vérification(s) en échec.`);
  process.exit(1);
}
console.log("Toutes les vérifications de bout en bout sont passées.");
