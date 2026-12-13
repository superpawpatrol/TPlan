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

// Serveur factice des sources du calendrier : sert les jeux de données figés.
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

async function appeler(chemin, methode, corps) {
  const reponse = await fetch(`${urlApplication}/api/${chemin}`, {
    method: methode,
    headers: { "content-type": "application/json" },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  });
  const texte = await reponse.text();
  return { statut: reponse.status, corps: texte ? JSON.parse(texte) : null };
}

function api(methode, chemin, corps) {
  return appeler(`organisation/${chemin}`, methode, corps);
}

function apiPlanning(methode, chemin, corps) {
  return appeler(`planning/${chemin}`, methode, corps);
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

  // Catégories et assignation (Lot 3)
  const initiales = await apiPlanning("GET", "categories");
  const nomsInitiaux = initiales.corps.map((categorie) => categorie.nom).sort();
  verifier(
    initiales.statut === 200 &&
      nomsInitiaux.join("|") ===
        "Déplacement|Intervention|Jour d'école|Télétravail",
    "EXG-021 : les quatre catégories initiales existent, sans autre catégorie",
  );
  const idCategorie = new Map(
    initiales.corps.map((categorie) => [categorie.nom, categorie.id]),
  );

  const astreinte = await apiPlanning("POST", "categories", {
    nom: "Astreinte",
    couleur: "#6d4c41",
  });
  verifier(
    astreinte.statut === 201 &&
      astreinte.corps.couleur === "#6D4C41" &&
      astreinte.corps.archivee === false,
    "EXG-020 : une catégorie est créée avec sa couleur normalisée",
  );
  verifier(
    (await apiPlanning("POST", "categories", { nom: "ASTREINTE", couleur: "#000000" }))
      .statut === 409,
    "EXG-020 : un nom de catégorie en doublon est refusé",
  );
  verifier(
    (await apiPlanning("POST", "categories", { nom: "X", couleur: "rouge" }))
      .statut === 400,
    "EXG-020 : une couleur de catégorie invalide est refusée",
  );
  const archivage = await apiPlanning("PUT", `categories/${astreinte.corps.id}`, {
    nom: "Astreinte",
    couleur: "#6D4C41",
    archivee: true,
  });
  verifier(
    archivage.statut === 200 && archivage.corps.archivee === true,
    "EXG-020 : une catégorie est archivée",
  );
  const actives = await apiPlanning("GET", "categories");
  const avecArchivees = await apiPlanning("GET", "categories?archivees=1");
  verifier(
    !actives.corps.some((categorie) => categorie.id === astreinte.corps.id) &&
      avecArchivees.corps.some((categorie) => categorie.id === astreinte.corps.id),
    "EXG-020 : la catégorie archivée n'est plus proposée mais reste dans l'historique",
  );

  const logistique = await api("POST", "departements", {
    nom: "Logistique",
    couleur: "#00ACC1",
  });
  const finance = await api("POST", "departements", {
    nom: "Finance",
    couleur: "#5E35B1",
  });
  const livraison = await api("POST", "equipes", {
    departementId: logistique.corps.id,
    nom: "Livraison",
    couleur: "#00ACC1",
  });
  const compta = await api("POST", "equipes", {
    departementId: finance.corps.id,
    nom: "Compta",
    couleur: "#5E35B1",
  });
  const creerPersonne = (nom, email, equipe) =>
    api("POST", "collaborateurs", {
      nom,
      email,
      equipeId: equipe.corps.id,
      role: "COLLABORATEUR",
      dateEntree: "2020-01-01",
    });
  const lea = await creerPersonne("Léa Petit", "lea.petit@exemple.fr", livraison);
  const marc = await creerPersonne("Marc Roux", "marc.roux@exemple.fr", livraison);
  const nina = await creerPersonne("Nina Blanc", "nina.blanc@exemple.fr", compta);
  verifier(
    [logistique, finance, livraison, compta, lea, marc, nina].every(
      (creation) => creation.statut === 201,
    ),
    "L'organisation du scénario d'assignation est créée",
  );

  const assigner = (cibleType, categorie, date, cibleId, dateFin = date) =>
    apiPlanning("POST", "assignations", {
      categorieId: idCategorie.get(categorie),
      cibleType,
      cibleId,
      dateDebut: date,
      dateFin,
    });

  const aLea = await assigner("COLLABORATEUR", "Jour d'école", "2026-06-15", lea.corps.id);
  verifier(
    aLea.statut === 201 && aLea.corps.nombreEntrees === 1,
    "EXG-022 : une assignation à un collaborateur crée une seule entrée",
  );
  const aService = await assigner("DEPARTEMENT", "Déplacement", "2026-06-16", logistique.corps.id);
  verifier(
    aService.statut === 201 && aService.corps.nombreEntrees === 2,
    "EXG-023 : une assignation à un service crée une entrée par membre",
  );
  const aEntreprise = await assigner("ENTREPRISE", "Intervention", "2026-06-17");
  verifier(
    aEntreprise.statut === 201 && aEntreprise.corps.nombreEntrees === 3,
    "EXG-024 : une assignation à l'entreprise crée une entrée par collaborateur actif",
  );
  const teletravail = await assigner("COLLABORATEUR", "Télétravail", "2026-06-09", marc.corps.id);
  verifier(
    teletravail.statut === 201,
    "Le télétravail est assigné via sa catégorie dédiée",
  );
  verifier(
    (await assigner("ENTREPRISE", "Intervention", "2010-01-01")).statut === 400,
    "Une assignation sans collaborateur actif sur la période est refusée",
  );
  const aArchivee = await apiPlanning("POST", "assignations", {
    categorieId: astreinte.corps.id,
    cibleType: "ENTREPRISE",
    dateDebut: "2026-06-18",
    dateFin: "2026-06-18",
  });
  verifier(
    aArchivee.statut === 409,
    "Une catégorie archivée n'est plus proposée à l'assignation",
  );

  const juin = await page("/planning?vue=mois&date=2026-06-15");
  verifier(juin.statut === 200, "Le planning de juin 2026 répond avec le code 200");
  verifier(
    compter(juin.html, 'data-categories="Déplacement"') === 2 &&
      compter(juin.html, 'data-categories="Intervention"') === 3 &&
      compter(juin.html, 'data-categories="Télétravail"') === 1,
    "Les entrées de catégories sont affichées dans le planning (2 déplacements, 3 interventions, 1 télétravail)",
  );
  verifier(
    juin.html.includes('data-testid="legende"') &&
      juin.html.includes('data-categorie="Télétravail"') &&
      !juin.html.includes('data-categorie="Astreinte"'),
    "La légende affiche les catégories actives",
  );
  verifier(
    !juin.html.includes('data-conflit="oui"'),
    "Aucun conflit tant que les assignations ne se chevauchent pas",
  );

  await assigner("ENTREPRISE", "Jour d'école", "2026-06-16");
  const conflit = await page("/planning?vue=mois&date=2026-06-15");
  verifier(
    compter(conflit.html, 'data-conflit="oui"') === 2 &&
      conflit.html.includes('data-testid="conflits"'),
    "EXG-025 : l'assignation entreprise et l'assignation service du même jour sont signalées en conflit",
  );

  const clientLot3 = new pg.Client({ connectionString: urlBase });
  await clientLot3.connect();
  try {
    const entreeLea = await clientLot3.query(
      "SELECT e.id FROM entree_planning e JOIN collaborateur c ON c.id = e.collaborateur_id JOIN categorie k ON k.id = e.categorie_id WHERE c.email = 'lea.petit@exemple.fr' AND k.nom = 'Déplacement'",
    );
    const arbitrage = await apiPlanning("POST", "arbitrage", {
      entreeId: entreeLea.rows[0].id,
    });
    verifier(arbitrage.statut === 200, "Le manager retient une assignation");
    const apres = await page("/planning?vue=mois&date=2026-06-15");
    verifier(
      compter(apres.html, 'data-conflit="oui"') === 1 &&
        compter(apres.html, 'data-categories="Déplacement"') === 1,
      "EXG-025 : seule l'assignation retenue est affichée, l'autre conflit reste à arbitrer",
    );
    const ecartee = await clientLot3.query(
      "SELECT e.retenue FROM entree_planning e JOIN collaborateur c ON c.id = e.collaborateur_id JOIN categorie k ON k.id = e.categorie_id WHERE c.email = 'lea.petit@exemple.fr' AND k.nom = 'Jour d''école' AND e.date_debut = '2026-06-16'",
    );
    verifier(
      ecartee.rows.length === 1 && ecartee.rows[0].retenue === false,
      "L'entrée non retenue est conservée mais écartée",
    );
  } finally {
    await clientLot3.end();
  }
  verifier(
    (
      await apiPlanning("POST", "arbitrage", {
        entreeId: "99999999-9999-4999-8999-999999999999",
      })
    ).statut === 404,
    "L'arbitrage d'une entrée inconnue est refusé",
  );

  const pageCategories = await page("/categories");
  verifier(
    pageCategories.statut === 200 &&
      pageCategories.html.includes("Télétravail") &&
      pageCategories.html.includes("(archivée)"),
    "La page des catégories liste les catégories, archivées comprises",
  );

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
