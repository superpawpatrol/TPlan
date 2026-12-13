import { readFile } from "node:fs/promises";

// Charge le jeu de données de démonstration fictif (scripts/demo-donnees.json)
// par l'API de l'application (QO-031). Aucune donnée réelle : les noms se
// terminent par « Démo » et les adresses sont en `.invalid` (domaine réservé).
//
// Prérequis : application démarrée avec ORGANISATION_ECRITURE_ACTIVEE=true et
// sources calendaires joignables (jours fériés 2026 et 2027 pour les absences).
// Usage : BASE_URL=http://localhost:3000 npm run demo
// À ne jamais lancer sur la base de production : le script refuse une base qui
// contient déjà des collaborateurs, sauf avec l'option --forcer.

const urlApplication = process.env.BASE_URL ?? "http://localhost:3000";
const forcer = process.argv.includes("--forcer");

function arreter(message) {
  console.error(`Échec : ${message}`);
  process.exit(1);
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

async function envoyer(chemin, corps, libelle, methode = "POST") {
  const reponse = await appeler(chemin, methode, corps);
  if (reponse.statut !== 200 && reponse.statut !== 201) {
    const detail = reponse.corps?.erreurs?.join(" ") ?? "réponse inattendue";
    arreter(`${libelle} (code ${reponse.statut}) : ${detail}`);
  }
  return reponse.corps;
}

const donnees = JSON.parse(
  await readFile(new URL("./demo-donnees.json", import.meta.url), "utf8"),
);

let sante = null;
try {
  sante = await fetch(`${urlApplication}/api/sante?base=1`);
} catch {
  sante = null;
}
if (!sante || !sante.ok) {
  arreter(`l'application ou la base est injoignable (${urlApplication}).`);
}

const existants = await appeler("organisation/collaborateurs", "GET");
if (existants.statut !== 200 || !Array.isArray(existants.corps)) {
  arreter("la liste des collaborateurs n'a pas pu être lue.");
}
if (existants.corps.length > 0 && !forcer) {
  arreter(
    "la base contient déjà des collaborateurs : le jeu de démonstration ne se charge que dans une base vide (option --forcer à éviter, jamais en production).",
  );
}

await envoyer(
  "organisation/configuration",
  { zoneScolaireCode: donnees.zoneParDefaut },
  "zone scolaire par défaut",
  "PUT",
);

const departements = new Map();
for (const departement of donnees.departements) {
  const cree = await envoyer(
    "organisation/departements",
    { nom: departement.nom, couleur: departement.couleur },
    `département ${departement.nom}`,
  );
  departements.set(departement.cle, cree.id);
}

const equipes = new Map();
for (const equipe of donnees.equipes) {
  const cree = await envoyer(
    "organisation/equipes",
    {
      departementId: departements.get(equipe.departement),
      nom: equipe.nom,
      couleur: equipe.couleur,
    },
    `équipe ${equipe.nom}`,
  );
  equipes.set(equipe.cle, cree.id);
}

const collaborateurs = new Map();
for (const personne of donnees.collaborateurs) {
  const cree = await envoyer(
    "organisation/collaborateurs",
    {
      nom: personne.nom,
      email: personne.email,
      equipeId: equipes.get(personne.equipe),
      managerId: personne.manager ? collaborateurs.get(personne.manager) : undefined,
      role: personne.role,
      dateEntree: personne.dateEntree,
      dateSortie: personne.dateSortie ?? undefined,
      zoneScolaireCode: personne.zone,
    },
    `collaborateur ${personne.nom}`,
  );
  collaborateurs.set(personne.cle, cree.id);
}

const categories = await appeler("planning/categories", "GET");
const types = await appeler("absences/types", "GET");
if (categories.statut !== 200 || types.statut !== 200) {
  arreter("les catégories ou les types d'absence n'ont pas pu être lus.");
}
const idCategorie = new Map(categories.corps.map((c) => [c.nom, c.id]));
const idType = new Map(types.corps.map((t) => [t.nom, t.id]));

function trouver(table, nom, libelle) {
  const identifiant = table.get(nom);
  if (!identifiant) {
    arreter(`${libelle} « ${nom} » introuvable.`);
  }
  return identifiant;
}

for (const assignation of donnees.assignations) {
  let cibleId;
  if (assignation.cible === "COLLABORATEUR") {
    cibleId = collaborateurs.get(assignation.ref);
  } else if (assignation.cible === "DEPARTEMENT") {
    cibleId = departements.get(assignation.ref);
  }
  await envoyer(
    "planning/assignations",
    {
      categorieId: trouver(idCategorie, assignation.categorie, "catégorie"),
      cibleType: assignation.cible,
      cibleId,
      dateDebut: assignation.dateDebut,
      dateFin: assignation.dateFin,
    },
    `assignation ${assignation.categorie} du ${assignation.dateDebut}`,
  );
}

for (const absence of donnees.absences) {
  await envoyer(
    "absences/absences",
    {
      collaborateurId: collaborateurs.get(absence.collaborateur),
      typeAbsenceId: trouver(idType, absence.type, "type d'absence"),
      dateDebut: absence.dateDebut,
      dateFin: absence.dateFin,
      portionDebut: absence.portionDebut,
      portionFin: absence.portionFin,
    },
    `absence de ${absence.collaborateur} du ${absence.dateDebut} (jours fériés disponibles ?)`,
  );
}

for (const droit of donnees.droits) {
  await envoyer(
    "soldes/droits",
    {
      collaborateurId: collaborateurs.get(droit.collaborateur),
      typeAbsenceId: trouver(idType, droit.type, "type d'absence"),
      annee: droit.annee,
      acquis: droit.acquis,
      report: droit.report,
    },
    `droits de ${droit.collaborateur} pour ${droit.annee}`,
  );
}

console.log(
  `Jeu de démonstration chargé : ${departements.size} départements, ${equipes.size} équipes, ${collaborateurs.size} collaborateurs, ${donnees.assignations.length} assignations, ${donnees.absences.length} absences, ${donnees.droits.length} droits de solde.`,
);
