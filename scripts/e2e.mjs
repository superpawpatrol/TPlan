import { readFile } from "node:fs/promises";
import http from "node:http";
import pg from "pg";

const urlApplication = process.env.BASE_URL ?? "http://localhost:3000";
const urlBase = process.env.DATABASE_URL;
const PORT_SOURCES = 4010;
const DOSSIER_FIXTURES = "tests/fixtures/calendrier";
const echecs = [];

function verifier(condition, message) {
  if (condition) {
    console.log(`OK    ${message}`);
  } else {
    console.error(`ÉCHEC ${message}`);
    echecs.push(message);
  }
}

function compter(texte, motif) {
  return texte.split(motif).length - 1;
}

// Serveur factice des sources du calendrier : sert les jeux de données figiés.
async function demarrerSources() {
  const serveur = http.createServer(async (requete, reponse) => {
    const url = new URL(requete.url ?? "/", `http://localhost:${PORT_SOURCES}`);
    const repondre = (statut, corps) => {
      reponse.writeHead(statut, { "content-type": "application/json" });
      reponse.end(corps);
    };
    try {
      const joursFeries = /^\/jours-feries\/metropole\/(\d{4})\.json$/.exec(
        url.pathname,
      );
      if (joursFeries) {
        repondre(
          200,
          await readFile(
            `${DOSSIER_FIXTURES}/jours-feries-metropole-${joursFeries[1]}.json`,
            "utf8",
          ),
        );
      } else if (url.pathname === "/records") {
        repondre(
          200,
          url.searchParams.get("offset") === "0"
            ? await readFile(`${DOSSIER_FIXTURES}/vacances-2026-2027.json`, "utf8")
            : JSON.stringify({ results: [] }),
        );
      } else {
        repondre(404, JSON.stringify({ erreur: "introuvable" }));
      }
    } catch {
      repondre(404, JSON.stringify({ erreur: "introuvable" }));
    }
  });
  await new Promise((resolve) => serveur.listen(PORT_SOURCES, resolve));
  return serveur;
}

function arreter(serveur) {
  return new Promise((resolve) => {
    serveur.closeAllConnections();
    serveur.close(() => resolve());
  });
}

async function api(methode, chemin, corps) {
  const reponse = await fetch(`${urlApplication}/api/organisation/${chemin}`, {
    method: methode,
    headers: { "content-type": "application/json" },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  });
  const texte = await reponse.text();
  return { statut: reponse.status, corps: texte ? JSON.parse(texte) : null };
}

async function page(chemin) {
  const reponse = await fetch(`${urlApplication}${chemin}`);
  return { statut: reponse.status, html: await reponse.text() };
}

// Page d'accueil et santé
const accueil = await page("/");
verifier(accueil.statut === 200, "La page d'accueil répond avec le code 200");
verifier(accueil.html.includes('lang="fr"'), "La page d'accueil est en français");
verifier(accueil.html.includes("TPlan"), "La page d'accueil affiche le nom de l'application");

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

// Schéma de données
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

// Organisation et planning (Lot 2)
const sources = await demarrerSources();
try {
  const departement = await api("POST", "departements", {
    nom: "Opérations",
    couleur: "#43a047",
  });
  verifier(
    departement.statut === 201 && departement.corps.couleur === "#43A047",
    "EXG-001 : un département est créé avec sa couleur normalisée",
  );
  const refus = await api("POST", "departements", { nom: "", couleur: "rouge" });
  verifier(refus.statut === 400, "EXG-002 : une couleur invalide est refusée");

  const equipeA = await api("POST", "equipes", {
    departementId: departement.corps.id,
    nom: "Support",
    couleur: "#FB8C00",
  });
  verifier(equipeA.statut === 201, "EXG-001 : l'équipe Support est créée");
  const equipeModifiee = await api("PUT", `equipes/${equipeA.corps.id}`, {
    departementId: departement.corps.id,
    nom: "Support",
    couleur: "#1E88E5",
  });
  verifier(
    equipeModifiee.statut === 200 && equipeModifiee.corps.couleur === "#1E88E5",
    "EXG-002 : la couleur de l'équipe est modifiable",
  );
  const equipeB = await api("POST", "equipes", {
    departementId: departement.corps.id,
    nom: "Comptabilité",
    couleur: "#8E24AA",
  });
  verifier(equipeB.statut === 201, "EXG-001 : l'équipe Comptabilité est créée");

  const alice = await api("POST", "collaborateurs", {
    nom: "Alice Martin",
    email: "alice.martin@exemple.fr",
    equipeId: equipeA.corps.id,
    role: "COLLABORATEUR",
    dateEntree: "2026-01-05",
    zoneScolaireCode: "C",
  });
  verifier(alice.statut === 201, "Un collaborateur est créé");
  verifier(
    !JSON.stringify(alice.corps).includes("motDePasse"),
    "Le hachage du mot de passe n'est jamais retourné",
  );
  const bruno = await api("POST", "collaborateurs", {
    nom: "Bruno Durand",
    email: "bruno.durand@exemple.fr",
    equipeId: equipeB.corps.id,
    role: "MANAGER",
    dateEntree: "2026-02-02",
    zoneScolaireCode: "A",
  });
  verifier(bruno.statut === 201, "Un second collaborateur est créé");
  const doublon = await api("POST", "collaborateurs", {
    nom: "Alice Bis",
    email: "alice.martin@exemple.fr",
    equipeId: equipeA.corps.id,
    role: "COLLABORATEUR",
    dateEntree: "2026-03-02",
  });
  verifier(doublon.statut === 409, "Une adresse e-mail en doublon est refusée");

  const departements = await api("GET", "departements");
  verifier(
    departements.statut === 200 &&
      departements.corps.some((d) => d.id === departement.corps.id),
    "La liste des départements contient le département créé",
  );
  const configuration = await api("PUT", "configuration", {
    zoneScolaireCode: "B",
  });
  verifier(
    configuration.statut === 200,
    "La zone scolaire par défaut est enregistrée",
  );

  // Planning filtré par équipe : janvier 2027, zone C (EXG-003, 004, 005, 006, 007)
  const filtre = await page(
    `/planning?vue=mois&date=2027-01-15&equipe=${equipeA.corps.id}`,
  );
  verifier(filtre.statut === 200, "Le planning répond avec le code 200");
  verifier(
    filtre.html.includes("Alice Martin") && !filtre.html.includes("Bruno Durand"),
    "EXG-004 : le filtre par équipe n'affiche que ses membres",
  );
  verifier(
    compter(filtre.html, 'data-jour="') === 31,
    "EXG-003 : une colonne par jour du mois (31 jours en janvier 2027)",
  );
  verifier(
    filtre.html.includes('data-ferie="1er janvier"'),
    "EXG-005 : le 1er janvier 2027 est marqué jour férié",
  );
  verifier(
    compter(filtre.html, 'data-weekend="oui"') === 10,
    "EXG-006 : les 10 jours de week-end de janvier 2027 sont distingués",
  );
  verifier(
    filtre.html.includes("Zone C") &&
      compter(filtre.html, 'data-vacances="oui"') === 3,
    "EXG-007 : la zone C est indiquée et les 3 derniers jours de Noël (1er au 3 janvier) sont marqués",
  );
  verifier(
    !filtre.html.includes('data-testid="avertissement-calendrier"'),
    "Aucun avertissement quand les sources répondent",
  );

  const toutes = await page("/planning?vue=mois&date=2027-01-15");
  verifier(
    toutes.html.includes("Alice Martin") && toutes.html.includes("Bruno Durand"),
    "Sans filtre, les deux équipes sont affichées",
  );
  const parDepartement = await page(
    `/planning?vue=mois&date=2027-01-15&departement=${departement.corps.id}`,
  );
  verifier(
    parDepartement.html.includes("Alice Martin") &&
      parDepartement.html.includes("Bruno Durand"),
    "EXG-004 : le filtre par département affiche toutes ses équipes",
  );
  const semaine = await page(
    `/planning?vue=semaine&date=2027-01-15&equipe=${equipeA.corps.id}`,
  );
  verifier(
    compter(semaine.html, 'data-jour="') === 7,
    "EXG-003 : la vue hebdomadaire affiche 7 colonnes",
  );

  // Contraintes d'intégrité puis nettoyage
  verifier(
    (await api("DELETE", `departements/${departement.corps.id}`)).statut === 409,
    "Un département qui contient des équipes ne peut pas être supprimé",
  );
  verifier(
    (await api("DELETE", `equipes/${equipeA.corps.id}`)).statut === 409,
    "Une équipe qui contient des collaborateurs ne peut pas être supprimée",
  );
  verifier(
    (await api("DELETE", `collaborateurs/${alice.corps.id}`)).statut === 204 &&
      (await api("DELETE", `collaborateurs/${bruno.corps.id}`)).statut === 204,
    "Les collaborateurs sont supprimés",
  );
  verifier(
    (await api("DELETE", `equipes/${equipeA.corps.id}`)).statut === 204 &&
      (await api("DELETE", `equipes/${equipeB.corps.id}`)).statut === 204,
    "Les équipes sont supprimées",
  );
  verifier(
    (await api("DELETE", `departements/${departement.corps.id}`)).statut === 204,
    "Le département est supprimé",
  );
  await api("PUT", "configuration", { zoneScolaireCode: "" });

  // Mode dégradé : sources injoignables pour une année jamais chargée (EXG-008)
  await arreter(sources);
  const degrade = await page("/planning?vue=mois&date=2030-03-15");
  verifier(
    degrade.statut === 200 &&
      degrade.html.includes('data-testid="avertissement-calendrier"'),
    "EXG-008 : source injoignable, la page reste disponible avec un avertissement",
  );
} finally {
  await arreter(sources);
}

if (echecs.length > 0) {
  console.error(`${echecs.length} vérification(s) en échec.`);
  process.exit(1);
}
console.log("Toutes les vérifications de bout en bout sont passées.");
