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

function apiAbsences(methode, chemin, corps) {
  return appeler(`absences/${chemin}`, methode, corps);
}

function apiSoldes(methode, chemin, corps) {
  return appeler(`soldes/${chemin}`, methode, corps);
}

function apiTableauDeBord(methode, requete) {
  return appeler(`tableau-de-bord?${requete}`, methode);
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
  verifier(attendues.length === 15, "Le modèle de données compte 15 entités");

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

  // Congés et absences (Lot 4)
  const types = await apiAbsences("GET", "types");
  verifier(
    types.statut === 200 &&
      types.corps
        .map((type) => type.nom)
        .sort()
        .join("|") === "Arrêt maladie|Congé|Congé parental|Congé spécial",
    "EXG-011 : les quatre types d'absence initiaux existent",
  );
  const idType = new Map(types.corps.map((type) => [type.nom, type.id]));
  const saisirAbsence = (personne, type, dateDebut, dateFin, extra = {}) =>
    apiAbsences("POST", "absences", {
      collaborateurId: personne.corps.id,
      typeAbsenceId: idType.get(type),
      dateDebut,
      dateFin,
      ...extra,
    });

  const conge = await saisirAbsence(nina, "Congé", "2026-04-30", "2026-05-04");
  verifier(
    conge.statut === 201 &&
      conge.corps.dureeCalculee === 2 &&
      conge.corps.unite === "JOURS_OUVRES",
    "EXG-013 : du 30 avril au 4 mai 2026, 2 jours ouvrés (le 1er mai est férié)",
  );

  const typeOuvrables = await apiAbsences("POST", "types", {
    nom: "Congé payé ouvrables",
    famille: "CONGE",
    unite: "JOURS_OUVRABLES",
    debiteSolde: true,
  });
  const typeHeures = await apiAbsences("POST", "types", {
    nom: "Formation",
    famille: "SPECIAL",
    unite: "HEURES",
    debiteSolde: false,
  });
  verifier(
    typeOuvrables.statut === 201 && typeHeures.statut === 201,
    "La liste des types d'absence est extensible",
  );
  idType.set("Congé payé ouvrables", typeOuvrables.corps.id);
  idType.set("Formation", typeHeures.corps.id);
  verifier(
    (
      await apiAbsences("POST", "types", {
        nom: "FORMATION",
        famille: "SPECIAL",
        unite: "HEURES",
      })
    ).statut === 409,
    "Un nom de type d'absence en doublon est refusé",
  );
  verifier(
    (
      await apiAbsences("POST", "types", {
        nom: "Autre",
        famille: "CONGE",
        unite: "SEMAINES",
      })
    ).statut === 400,
    "Une unité de décompte inconnue est refusée",
  );

  const ouvrables = await saisirAbsence(
    marc,
    "Congé payé ouvrables",
    "2026-04-30",
    "2026-05-04",
  );
  verifier(
    ouvrables.statut === 201 && ouvrables.corps.dureeCalculee === 3,
    "EXG-013 : du 30 avril au 4 mai 2026, 3 jours ouvrables (30 avril, 2 mai, 4 mai)",
  );
  const heures = await saisirAbsence(lea, "Formation", "2026-05-04", "2026-05-05");
  verifier(
    heures.statut === 201 &&
      heures.corps.dureeCalculee === 14 &&
      heures.corps.unite === "HEURES",
    "EXG-012 : en heures, 2 jours ouvrés × 7 heures = 14 heures",
  );
  const aCheval = await saisirAbsence(marc, "Congé", "2026-12-31", "2027-01-04");
  verifier(
    aCheval.statut === 201 && aCheval.corps.dureeCalculee === 2,
    "Une absence à cheval sur deux années exclut le 1er janvier et le week-end",
  );
  const apresMidi = await saisirAbsence(marc, "Congé", "2026-06-22", "2026-06-23", {
    portionDebut: "APRES_MIDI",
  });
  verifier(
    apresMidi.statut === 201 && apresMidi.corps.dureeCalculee === 1.5,
    "QO-007 : commencer l'après-midi du premier jour retire une demi-journée",
  );
  const matin = await saisirAbsence(marc, "Congé", "2026-06-22", "2026-06-22", {
    portionFin: "MATIN",
  });
  verifier(
    matin.statut === 201 && matin.corps.dureeCalculee === 0.5,
    "Un matin et un après-midi du même jour peuvent se suivre sans chevauchement",
  );

  const maladie = await saisirAbsence(
    nina,
    "Arrêt maladie",
    "2026-06-08",
    "2026-06-10",
    { motif: "grippe" },
  );
  verifier(
    maladie.statut === 201 &&
      !JSON.stringify(maladie.corps).includes("motif") &&
      !JSON.stringify(maladie.corps).includes("grippe"),
    "EXG-011 : une absence de type maladie est enregistrée sans motif",
  );
  const chevauchement = await saisirAbsence(
    nina,
    "Congé",
    "2026-06-10",
    "2026-06-12",
  );
  verifier(
    chevauchement.statut === 409 &&
      JSON.stringify(chevauchement.corps).includes("08/06/2026"),
    "EXG-014 : une absence du 10 au 12 juin chevauchant celle du 8 au 10 juin est refusée avec un message explicite",
  );
  const suite = await saisirAbsence(nina, "Congé", "2026-06-11", "2026-06-12");
  verifier(
    suite.statut === 201 && suite.corps.dureeCalculee === 2,
    "Une absence qui suit la précédente sans la chevaucher est acceptée",
  );
  verifier(
    (
      await apiAbsences("POST", "absences", {
        collaborateurId: nina.corps.id,
        typeAbsenceId: idType.get("Congé"),
        dateDebut: "2026-07-02",
        dateFin: "2026-07-01",
      })
    ).statut === 400,
    "Une date de fin avant la date de début est refusée",
  );

  const changementUnite = await apiAbsences(
    "PUT",
    `types/${typeHeures.corps.id}`,
    { nom: "Formation", famille: "SPECIAL", unite: "JOURS_OUVRES" },
  );
  verifier(
    changementUnite.statut === 409,
    "L'unité d'un type utilisé par des absences ne peut plus changer",
  );
  const memeUnite = await apiAbsences("PUT", `types/${typeHeures.corps.id}`, {
    nom: "Formation continue",
    famille: "SPECIAL",
    unite: "HEURES",
  });
  verifier(
    memeUnite.statut === 200 && memeUnite.corps.nom === "Formation continue",
    "Un type utilisé reste modifiable sans changer d'unité",
  );

  const toutesNina = await apiAbsences(
    "GET",
    `absences?collaborateurId=${nina.corps.id}`,
  );
  const juinNina = await apiAbsences(
    "GET",
    `absences?collaborateurId=${nina.corps.id}&debut=2026-06-01&fin=2026-06-30`,
  );
  verifier(
    toutesNina.statut === 200 &&
      toutesNina.corps.length === 3 &&
      juinNina.corps.length === 2,
    "La liste des absences se filtre par collaborateur et par période",
  );

  const mai = await page("/planning?vue=mois&date=2026-05-15");
  verifier(
    compter(mai.html, 'data-absence="Congé"') === 4 &&
      compter(mai.html, 'data-absence="Congé payé ouvrables"') === 4 &&
      compter(mai.html, 'data-absence="Formation continue"') === 2,
    "Les absences sont affichées dans le planning de mai 2026 (week-end et jour férié compris)",
  );
  const juinAbsences = await page("/planning?vue=mois&date=2026-06-15");
  verifier(
    compter(juinAbsences.html, 'data-absence="Absent"') === 3 &&
      compter(juinAbsences.html, 'data-absence="Congé"') === 3,
    "Le planning de juin 2026 affiche 3 jours « Absent » et 3 jours de congé",
  );
  verifier(
    !juinAbsences.html.toLowerCase().includes("maladie"),
    "QO-013 : le planning n'affiche jamais le type maladie",
  );
  verifier(
    juinAbsences.html.includes('data-absence-portion="MATIN"') &&
      juinAbsences.html.includes('data-absence-portion="APRES_MIDI"') &&
      juinAbsences.html.includes('data-absence-legende="Absent"'),
    "Les demi-journées et la légende des absences sont affichées",
  );
  verifier(
    juinAbsences.html.includes('data-categories="Télétravail"') &&
      compter(juinAbsences.html, 'data-conflit="oui"') === 1,
    "EXG-010 : le télétravail et les absences restent distincts, sans conflit supplémentaire",
  );

  const pageAbsences = await page("/absences?annee=2026");
  verifier(
    pageAbsences.statut === 200 &&
      pageAbsences.html.includes('data-testid="liste-absences"') &&
      pageAbsences.html.includes(">Absent<") &&
      pageAbsences.html.includes("Congé spécial") &&
      !pageAbsences.html.includes("grippe"),
    "La page des absences liste les absences (type maladie affiché « Absent ») et les types",
  );

  // Soldes (Lot 5). Les absences prises ou planifiées dépendent de la date du
  // jour : les valeurs attendues sont calculées avec la même règle (QO-029).
  const aujourdhui = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Paris",
  }).format(new Date());
  const arrondir = (valeur) => Math.round(valeur * 100) / 100;
  const attendu = (droits, absences, annee) => {
    let pris = 0;
    let planifie = 0;
    for (const absence of absences) {
      if (!absence.dateDebut.startsWith(`${annee}-`)) {
        continue;
      }
      if (absence.dateDebut <= aujourdhui) {
        pris += absence.duree;
      } else {
        planifie += absence.duree;
      }
    }
    return {
      pris: arrondir(pris),
      planifie: arrondir(planifie),
      restant: arrondir(droits.acquis + droits.report - pris - planifie),
    };
  };
  const absencesMarcConge = [
    { dateDebut: "2026-06-22", duree: 1.5 },
    { dateDebut: "2026-06-22", duree: 0.5 },
    { dateDebut: "2026-12-31", duree: 2 },
  ];
  const soldes = (annee, equipeId) =>
    apiSoldes(
      "GET",
      `soldes?annee=${annee}${equipeId ? `&equipeId=${equipeId}` : ""}`,
    );
  const ligneDe = (reponse, nom, type) =>
    reponse.corps.lignes.find(
      (ligne) => ligne.collaborateurNom === nom && ligne.typeNom === type,
    );
  const droitsDe = (personne, type, annee, acquis, report) =>
    apiSoldes("POST", "droits", {
      collaborateurId: personne.corps.id,
      typeAbsenceId: idType.get(type),
      annee,
      acquis,
      report,
    });

  const avantDroits = await soldes(2026);
  const marcAvant = ligneDe(avantDroits, "Marc Roux", "Congé");
  const attenduAvant = attendu({ acquis: 0, report: 0 }, absencesMarcConge, 2026);
  verifier(
    avantDroits.statut === 200 &&
      avantDroits.corps.lignes.length === 6 &&
      marcAvant?.solde.pris === attenduAvant.pris &&
      marcAvant?.solde.planifie === attenduAvant.planifie &&
      marcAvant?.solde.restant === -4 &&
      marcAvant?.solde.negatif === true,
    "EXG-016 : sans droits saisis, le solde de Marc est négatif de la durée de ses absences (3 collaborateurs × 2 types qui débitent le solde)",
  );

  const creationDroits = await droitsDe(marc, "Congé", 2026, 25, 2);
  verifier(
    creationDroits.statut === 201 &&
      creationDroits.corps.cree === true &&
      creationDroits.corps.modifications === 2,
    "QO-029 : la première saisie des droits crée la ligne de solde et deux lignes de journal",
  );
  const apresDroits = await soldes(2026);
  const marcApres = ligneDe(apresDroits, "Marc Roux", "Congé");
  const attenduApres = attendu({ acquis: 25, report: 2 }, absencesMarcConge, 2026);
  verifier(
    marcApres?.solde.acquis === 25 &&
      marcApres?.solde.report === 2 &&
      marcApres?.solde.pris === attenduApres.pris &&
      marcApres?.solde.planifie === attenduApres.planifie &&
      arrondir(marcApres.solde.pris + marcApres.solde.planifie) === 4 &&
      marcApres?.solde.restant === 23 &&
      marcApres?.solde.negatif === false,
    "EXG-017 : 25 acquis + 2 de report − 4 jours d'absence (pris et planifiés) = 23",
  );
  const autreType = ligneDe(apresDroits, "Marc Roux", "Congé payé ouvrables");
  verifier(
    autreType?.solde.restant === -3 && autreType?.unite === "JOURS_OUVRABLES",
    "Un second type qui débite le solde est calculé séparément, dans son unité",
  );

  const modification = await droitsDe(marc, "Congé", 2026, 25, 5);
  const sansChangement = await droitsDe(marc, "Congé", 2026, 25, 5);
  verifier(
    modification.statut === 200 &&
      modification.corps.cree === false &&
      modification.corps.modifications === 1 &&
      sansChangement.statut === 200 &&
      sansChangement.corps.modifications === 0,
    "Une modification du report écrit une ligne de journal ; une saisie identique n'écrit rien",
  );
  const journalMarc = await apiSoldes(
    "GET",
    `journal?collaborateurId=${marc.corps.id}&annee=2026`,
  );
  verifier(
    journalMarc.statut === 200 &&
      journalMarc.corps.length === 3 &&
      journalMarc.corps.filter((ligne) => ligne.ancienneValeur === null)
        .length === 2 &&
      journalMarc.corps.some(
        (ligne) =>
          ligne.champ === "REPORT" &&
          ligne.ancienneValeur === 2 &&
          ligne.nouvelleValeur === 5,
      ) &&
      journalMarc.corps.every((ligne) => ligne.auteurId === null),
    "Le journal d'audit conserve la création (ancienne valeur vide) et le changement du report de 2 à 5, sans auteur avant l'authentification",
  );
  const apresModification = await soldes(2026);
  verifier(
    ligneDe(apresModification, "Marc Roux", "Congé")?.solde.restant === 26,
    "Le solde suit la modification du report : 25 + 5 − 4 = 26",
  );

  verifier(
    (await droitsDe(marc, "Formation", 2026, 10, 0)).statut === 400,
    "Les droits d'un type qui ne débite pas le solde sont refusés",
  );
  verifier(
    (await droitsDe(marc, "Congé", 2026, -1, 0)).statut === 400 &&
      (await droitsDe(marc, "Congé", 2026, 1.234, 0)).statut === 400,
    "Un droit négatif ou avec plus de deux décimales est refusé",
  );
  verifier(
    (
      await apiSoldes("POST", "droits", {
        collaborateurId: "99999999-9999-4999-8999-999999999999",
        typeAbsenceId: idType.get("Congé"),
        annee: 2026,
        acquis: 1,
        report: 0,
      })
    ).statut === 404,
    "Les droits d'un collaborateur inconnu sont refusés",
  );

  const droitsNina = await droitsDe(nina, "Congé", 2026, 3, 0);
  const apresNina = await soldes(2026);
  const ninaConge = ligneDe(apresNina, "Nina Blanc", "Congé");
  verifier(
    droitsNina.statut === 201 &&
      ninaConge?.solde.restant === -1 &&
      ninaConge?.solde.negatif === true,
    "Solde négatif : 3 acquis − 4 jours d'absence = −1, affiché sans blocage",
  );

  const absenceLea = await saisirAbsence(lea, "Congé", "2026-10-05", "2026-10-06");
  const apresLea = await soldes(2026);
  const leaConge = ligneDe(apresLea, "Léa Petit", "Congé");
  const attenduLea = attendu(
    { acquis: 0, report: 0 },
    [{ dateDebut: "2026-10-05", duree: 2 }],
    2026,
  );
  verifier(
    absenceLea.statut === 201 &&
      leaConge?.solde.pris === attenduLea.pris &&
      leaConge?.solde.planifie === attenduLea.planifie &&
      leaConge?.solde.restant === -2,
    "EXG-015 : une absence saisie est immédiatement prise en compte dans le solde",
  );

  const soldes2027 = await soldes(2027);
  const marc2027 = ligneDe(soldes2027, "Marc Roux", "Congé");
  verifier(
    marc2027?.solde.acquis === 0 &&
      marc2027?.solde.pris === 0 &&
      marc2027?.solde.planifie === 0 &&
      marc2027?.solde.restant === 0,
    "Changement d'année : l'absence du 31 décembre 2026 au 4 janvier 2027 est imputée à 2026, rien en 2027",
  );
  const droits2027 = await droitsDe(marc, "Congé", 2027, 25, 3);
  const apres2027 = await soldes(2027);
  verifier(
    droits2027.statut === 201 &&
      ligneDe(apres2027, "Marc Roux", "Congé")?.solde.restant === 28 &&
      ligneDe(await soldes(2026), "Marc Roux", "Congé")?.solde.restant === 26,
    "Les droits de 2027 (report saisi à la main) sont indépendants de ceux de 2026",
  );
  const journal2027 = await apiSoldes(
    "GET",
    `journal?collaborateurId=${marc.corps.id}&annee=2027`,
  );
  verifier(
    journal2027.statut === 200 && journal2027.corps.length === 2,
    "Le journal se filtre par année",
  );

  const soldesCompta = await soldes(2026, compta.corps.id);
  const totalConge = soldesCompta.corps.totaux.find(
    (total) => total.typeNom === "Congé",
  );
  verifier(
    soldesCompta.statut === 200 &&
      soldesCompta.corps.lignes.length === 2 &&
      soldesCompta.corps.lignes.every(
        (ligne) => ligne.collaborateurNom === "Nina Blanc",
      ) &&
      totalConge?.solde.acquis === 3 &&
      totalConge?.solde.restant === -1,
    "Le filtre par équipe n'affiche que ses membres, avec le total par type",
  );
  const totalTous = apresLea.corps.totaux.find(
    (total) => total.typeNom === "Congé",
  );
  verifier(
    totalTous?.solde.acquis === 28 &&
      totalTous?.solde.report === 5 &&
      totalTous?.solde.restant === 26 - 1 - 2,
    "Le total d'un type additionne les collaborateurs : (25 + 5 − 4) + (3 − 4) + (0 − 2) = 23",
  );

  verifier(
    (await apiSoldes("PUT", "journal", {})).statut === 405 &&
      (await apiSoldes("DELETE", "journal")).statut === 405 &&
      (await apiSoldes("GET", "droits")).statut === 405,
    "Le journal d'audit est en lecture seule : ni modification ni suppression",
  );
  verifier(
    (await apiSoldes("GET", "soldes?annee=abc")).statut === 400 &&
      (await apiSoldes("GET", "soldes?equipeId=x")).statut === 400,
    "Les filtres invalides des soldes sont refusés",
  );

  const pageSoldes = await page("/soldes?annee=2026");
  verifier(
    pageSoldes.statut === 200 &&
      pageSoldes.html.includes('data-testid="soldes"') &&
      pageSoldes.html.includes('data-testid="journal-soldes"') &&
      pageSoldes.html.includes(
        'data-collaborateur="Marc Roux" data-type="Congé" data-acquis="25" data-report="5"',
      ) &&
      pageSoldes.html.includes('data-negatif="oui"') &&
      pageSoldes.html.includes("Non renseigné"),
    "EXG-016 : la page des soldes affiche acquis, report et restant, le solde négatif et le journal",
  );
  const pageSoldesCompta = await page(
    `/soldes?annee=2026&equipe=${compta.corps.id}`,
  );
  verifier(
    pageSoldesCompta.statut === 200 &&
      pageSoldesCompta.html.includes("Nina Blanc") &&
      !pageSoldesCompta.html.includes("Marc Roux"),
    "La page des soldes se filtre par équipe",
  );
  const pageSoldesInvalide = await page("/soldes?annee=abc");
  verifier(
    pageSoldesInvalide.statut === 200 &&
      pageSoldesInvalide.html.includes("Les valeurs par défaut sont utilisées"),
    "Un filtre invalide de la page des soldes revient aux valeurs par défaut",
  );

  // Tableau de bord (Lot 6). Les indicateurs de 2026 dépendent de la date du
  // jour : les valeurs attendues sont recalculées ici, indépendamment du code
  // de l'application, avec le jeu figé des jours fériés 2026 (QO-030).
  const feries2026 = new Set(
    Object.keys(
      JSON.parse(
        await readFile(
          `${DOSSIER_FIXTURES}/jours-feries-metropole-2026.json`,
          "utf8",
        ),
      ),
    ),
  );
  const finAnnee2026 = aujourdhui < "2026-12-31" ? aujourdhui : "2026-12-31";
  const dateIso = (instant) => new Date(instant).toISOString().slice(0, 10);
  const joursOuvres2026 = [];
  for (
    let instant = Date.parse("2026-01-01T00:00:00Z");
    dateIso(instant) <= finAnnee2026;
    instant += 86_400_000
  ) {
    const jourSemaine = new Date(instant).getUTCDay();
    if (jourSemaine >= 1 && jourSemaine <= 5 && !feries2026.has(dateIso(instant))) {
      joursOuvres2026.push(dateIso(instant));
    }
  }

  // Jours d'absence ouvrés saisis plus haut : [date, poids, libellé]. Le type
  // maladie est présenté « Absent » (QO-013).
  const absencesJours = {
    lea: [
      ["2026-05-04", 1, "Formation continue"],
      ["2026-05-05", 1, "Formation continue"],
      ["2026-10-05", 1, "Congé"],
      ["2026-10-06", 1, "Congé"],
    ],
    marc: [
      ["2026-04-30", 1, "Congé payé ouvrables"],
      ["2026-05-04", 1, "Congé payé ouvrables"],
      ["2026-06-22", 1, "Congé"],
      ["2026-06-23", 1, "Congé"],
      ["2026-12-31", 1, "Congé"],
    ],
    nina: [
      ["2026-04-30", 1, "Congé"],
      ["2026-05-04", 1, "Congé"],
      ["2026-06-08", 1, "Absent"],
      ["2026-06-09", 1, "Absent"],
      ["2026-06-10", 1, "Absent"],
      ["2026-06-11", 1, "Congé"],
      ["2026-06-12", 1, "Congé"],
    ],
  };
  const debutsAbsences = {
    lea: ["2026-05-04", "2026-10-05"],
    marc: ["2026-04-30", "2026-06-22", "2026-06-22", "2026-12-31"],
    nina: ["2026-04-30", "2026-06-08", "2026-06-11"],
  };
  // Entrées retenues par jour : l'entrée « Jour d'école » de Léa du 16 juin a
  // été écartée par l'arbitrage ; celle de Marc, en conflit non arbitré, compte.
  const evenements = [
    { date: "2026-06-09", categorie: "Télétravail", membres: ["marc"] },
    { date: "2026-06-15", categorie: "Jour d'école", membres: ["lea"] },
    { date: "2026-06-16", categorie: "Déplacement", membres: ["lea", "marc"] },
    { date: "2026-06-16", categorie: "Jour d'école", membres: ["marc", "nina"] },
    { date: "2026-06-17", categorie: "Intervention", membres: ["lea", "marc", "nina"] },
  ];
  const CATEGORIES = ["Déplacement", "Intervention", "Jour d'école", "Télétravail"];

  const attenduAbsences = (membres) => {
    let jours = 0;
    let nombre = 0;
    const parLibelle = new Map();
    for (const membre of membres) {
      for (const [date, poids, libelle] of absencesJours[membre]) {
        if (date <= finAnnee2026) {
          jours += poids;
          parLibelle.set(libelle, (parLibelle.get(libelle) ?? 0) + poids);
        }
      }
      nombre += debutsAbsences[membre].filter((date) => date <= finAnnee2026).length;
    }
    return { jours, nombre, parLibelle };
  };
  const attenduCategorie = (categorie, membres) =>
    evenements
      .filter(
        (evenement) =>
          evenement.categorie === categorie && evenement.date <= finAnnee2026,
      )
      .reduce(
        (total, evenement) =>
          total +
          evenement.membres.filter((membre) => membres.includes(membre)).length,
        0,
      );
  const rapport = (numerateur, denominateur) =>
    denominateur === 0 ? null : numerateur / denominateur;
  const presque = (a, b) =>
    a === b ||
    (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-9);
  const lignesDe = (reponse) => reponse.corps.comparaison.lignes;
  const premiereValeur = (reponse, cle) =>
    lignesDe(reponse).find((ligne) => ligne.cle === cle)?.valeurs[0]?.valeur;
  const conforme = (reponse, membres) => {
    if (reponse.statut !== 200) {
      return false;
    }
    const absences = attenduAbsences(membres);
    const ouvres = membres.length * joursOuvres2026.length;
    const sansAbsence = ouvres - absences.jours;
    const joursTeletravail = attenduCategorie("Télétravail", membres);
    return (
      presque(premiereValeur(reponse, "jours-ouvres"), ouvres) &&
      presque(premiereValeur(reponse, "jours-absence"), absences.jours) &&
      presque(premiereValeur(reponse, "nombre-absences"), absences.nombre) &&
      presque(premiereValeur(reponse, "taux-presence"), rapport(sansAbsence, ouvres)) &&
      presque(
        premiereValeur(reponse, "taux-teletravail"),
        rapport(joursTeletravail, sansAbsence),
      ) &&
      CATEGORIES.every((nom) =>
        presque(
          lignesDe(reponse).find(
            (ligne) => ligne.groupe === "categorie" && ligne.libelle === nom,
          )?.valeurs[0]?.valeur ?? 0,
          attenduCategorie(nom, membres),
        ),
      ) &&
      [...absences.parLibelle].every(([libelle, jours]) =>
        presque(premiereValeur(reponse, `absence-${libelle}`), jours),
      )
    );
  };

  const tdbLivraison = await apiTableauDeBord(
    "GET",
    `vue=equipe&id=${livraison.corps.id}&annees=2026,2027`,
  );
  const tdbCompta = await apiTableauDeBord(
    "GET",
    `vue=equipe&id=${compta.corps.id}&annees=2026`,
  );
  const tdbNina = await apiTableauDeBord(
    "GET",
    `vue=collaborateur&id=${nina.corps.id}&annees=2026`,
  );
  const tdbMarc = await apiTableauDeBord(
    "GET",
    `vue=collaborateur&id=${marc.corps.id}&annees=2026`,
  );

  verifier(
    conforme(tdbLivraison, ["lea", "marc"]) &&
      tdbLivraison.corps.cible.nombreCollaborateurs === 2 &&
      tdbLivraison.corps.comparaison.reference === 2026 &&
      JSON.stringify(tdbLivraison.corps.comparaison.annees) === "[2026,2027]",
    "EXG-027 : le tableau de bord de l'équipe Livraison agrège ses deux membres (jours ouvrés, absences, taux, jours par catégorie) pour 2026",
  );
  verifier(
    conforme(tdbMarc, ["marc"]) &&
      conforme(tdbNina, ["nina"]) &&
      conforme(tdbCompta, ["nina"]) &&
      tdbNina.corps.cible.nombreCollaborateurs === 1 &&
      tdbCompta.corps.cible.nombreCollaborateurs === 1,
    "EXG-026 : le tableau de bord d'un collaborateur donne ses quatre métriques ; une équipe d'un seul membre donne les mêmes valeurs",
  );
  verifier(
    !lignesDe(tdbNina).some((ligne) => ligne.libelle === "Arrêt maladie") &&
      !JSON.stringify(tdbNina.corps).toLowerCase().includes("maladie"),
    "QO-013 : le tableau de bord présente le type maladie comme « Absent »",
  );

  const ligneOuvres = lignesDe(tdbLivraison).find(
    (ligne) => ligne.cle === "jours-ouvres",
  );
  const [valeur2026, valeur2027] = ligneOuvres.valeurs.map(
    (valeur) => valeur.valeur,
  );
  const ecartOuvres = ligneOuvres.ecarts[0];
  verifier(
    ligneOuvres.ecarts.length === 1 &&
      ecartOuvres.annee === 2027 &&
      ecartOuvres.ecart === (Math.round((valeur2027 - valeur2026) * 100) / 100 || 0) &&
      (valeur2026 === 0
        ? ecartOuvres.ecartPourcentage === null
        : ecartOuvres.ecartPourcentage ===
          (Math.round(((valeur2027 - valeur2026) / valeur2026) * 100 * 100) / 100 || 0)),
    "EXG-028 : l'écart de 2027 par rapport à 2026 est donné en valeur et en pourcentage",
  );
  const incompletes = tdbLivraison.corps.comparaison.incompletes;
  verifier(
    incompletes.includes(2026) === aujourdhui < "2026-12-31" &&
      incompletes.includes(2027) === aujourdhui < "2027-12-31",
    "QO-030 : une année en cours ou future est signalée incomplète",
  );
  if (aujourdhui < "2027-01-01") {
    const presence = lignesDe(tdbLivraison).find(
      (ligne) => ligne.cle === "taux-presence",
    );
    verifier(
      valeur2027 === 0 &&
        presence.valeurs[1].valeur === null &&
        presence.ecarts[0].ecart === null,
      "QO-030 : une année future n'a aucun jour ouvré, ses taux ne sont pas calculables",
    );
  }

  const inconnu = "99999999-9999-4999-8999-999999999999";
  verifier(
    (await apiTableauDeBord("GET", `vue=equipe&id=${inconnu}&annees=2026`)).statut === 404 &&
      (await apiTableauDeBord("GET", `vue=collaborateur&id=${inconnu}&annees=2026`))
        .statut === 404,
    "Un collaborateur ou une équipe inconnu est refusé (404)",
  );
  const base = `vue=equipe&id=${livraison.corps.id}`;
  verifier(
    (await apiTableauDeBord("GET", "")).statut === 400 &&
      (await apiTableauDeBord("GET", `vue=x&id=${livraison.corps.id}&annees=2026`))
        .statut === 400 &&
      (await apiTableauDeBord("GET", `${base}&annees=abc`)).statut === 400 &&
      (await apiTableauDeBord("GET", `${base}&annees=2026,2026`)).statut === 400 &&
      (await apiTableauDeBord("GET", `${base}&annees=2021,2022,2023,2024,2025,2026`))
        .statut === 400,
    "Des filtres invalides (vue, année, doublon, plus de cinq années) sont refusés (400)",
  );
  verifier(
    (await apiTableauDeBord("POST", `${base}&annees=2026`)).statut === 405,
    "Le tableau de bord est en lecture seule : toute écriture est refusée (405)",
  );

  const pageTableau = await page(
    `/tableau-de-bord?vue=equipe&id=${livraison.corps.id}&annees=2026,2027`,
  );
  verifier(
    pageTableau.statut === 200 &&
      pageTableau.html.includes('data-testid="tableau-de-bord"') &&
      pageTableau.html.includes('data-testid="comparaison"') &&
      pageTableau.html.includes('data-testid="effectif"') &&
      pageTableau.html.includes('data-metrique="taux-presence"') &&
      pageTableau.html.includes('data-metrique="taux-teletravail"') &&
      pageTableau.html.includes('data-ecart="2027"') &&
      pageTableau.html.includes('data-graphique="taux"') &&
      pageTableau.html.includes('data-graphique="jours"') &&
      pageTableau.html.includes('data-testid="annees-incompletes"') ===
        aujourdhui < "2027-12-31",
    "EXG-028 : la page affiche le tableau des indicateurs, les écarts, les deux graphiques et l'avertissement d'année incomplète",
  );
  const pageTableauNina = await page(
    `/tableau-de-bord?vue=collaborateur&id=${nina.corps.id}&annees=2026`,
  );
  verifier(
    pageTableauNina.statut === 200 &&
      pageTableauNina.html.includes('data-testid="tableau-de-bord"') &&
      !pageTableauNina.html.includes('data-testid="effectif"') &&
      !pageTableauNina.html.toLowerCase().includes("maladie") &&
      pageTableauNina.html.includes('data-metrique="absence-Absent"') ===
        attenduAbsences(["nina"]).parLibelle.has("Absent"),
    "EXG-026 : la page d'un collaborateur n'affiche jamais le type maladie",
  );
  const pageTableauVide = await page("/tableau-de-bord");
  const pageTableauInvalide = await page(
    "/tableau-de-bord?vue=equipe&id=x&annees=2026",
  );
  verifier(
    pageTableauVide.statut === 200 &&
      pageTableauVide.html.includes("Une équipe") &&
      !pageTableauVide.html.includes('data-testid="tableau-de-bord"') &&
      pageTableauInvalide.statut === 200 &&
      pageTableauInvalide.html.includes('role="alert"') &&
      !pageTableauInvalide.html.includes('data-testid="tableau-de-bord"'),
    "La page propose les formulaires sans filtre et signale un filtre invalide sans planter",
  );

  // Mode dégradé : sources injoignables pour une année jamais chargée (EXG-008)
  await arreter(sources);
  const degrade = await page("/planning?vue=mois&date=2030-03-15");
  verifier(
    degrade.statut === 200 &&
      degrade.html.includes('data-testid="avertissement-calendrier"'),
    "EXG-008 : source injoignable, la page reste disponible avec un avertissement",
  );
  const sansFeries = await saisirAbsence(marc, "Congé", "2030-03-15", "2030-03-16");
  const enregistrees2030 = await apiAbsences(
    "GET",
    "absences?debut=2030-01-01&fin=2030-12-31",
  );
  verifier(
    sansFeries.statut === 503 && enregistrees2030.corps.length === 0,
    "Sans jours fériés disponibles, la saisie d'une absence est refusée (503) et rien n'est enregistré",
  );
  const tableauSansFeries = await apiTableauDeBord(
    "GET",
    `vue=collaborateur&id=${marc.corps.id}&annees=2024`,
  );
  const pageSansFeries = await page(
    `/tableau-de-bord?vue=collaborateur&id=${marc.corps.id}&annees=2024`,
  );
  verifier(
    tableauSansFeries.statut === 503 &&
      pageSansFeries.statut === 200 &&
      pageSansFeries.html.includes('role="alert"') &&
      pageSansFeries.html.includes("indisponibles") &&
      !pageSansFeries.html.includes('data-testid="tableau-de-bord"'),
    "Sans jours fériés disponibles pour une année passée, le tableau de bord répond 503 et la page affiche un message au lieu de chiffres faux",
  );
} finally {
  await arreter(sources);
}

if (echecs.length > 0) {
  console.error(`${echecs.length} vérification(s) en échec.`);
  process.exit(1);
}
console.log("Toutes les vérifications de bout en bout sont passées.");
