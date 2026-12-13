// Vérifie les pages et l'API après le chargement du jeu de démonstration
// (scripts/demo.mjs) sur la base éphémère de la CI.

const urlApplication = process.env.BASE_URL ?? "http://localhost:3000";
const echecs = [];

function verifier(condition, message) {
  if (condition) {
    console.log(`OK    ${message}`);
  } else {
    console.error(`ÉCHEC ${message}`);
    echecs.push(message);
  }
}

async function lire(chemin) {
  const reponse = await fetch(`${urlApplication}${chemin}`);
  return { statut: reponse.status, texte: await reponse.text() };
}

async function liste(chemin) {
  const reponse = await lire(`/api/${chemin}`);
  return reponse.statut === 200 ? JSON.parse(reponse.texte) : [];
}

const equipes = await liste("organisation/equipes");
const collaborateurs = await liste("organisation/collaborateurs");
const atelier = equipes.find((equipe) => equipe.nom === "Atelier");
const chloe = collaborateurs.find((personne) => personne.nom === "Chloé Démo");
verifier(
  equipes.length === 3 && collaborateurs.length === 8 && atelier && chloe,
  "Le jeu de démonstration contient 3 équipes et 8 collaborateurs",
);
if (!atelier || !chloe) {
  console.error(`${echecs.length} vérification(s) en échec.`);
  process.exit(1);
}

const planning = await lire("/planning?vue=mois&date=2026-06-15");
verifier(
  planning.statut === 200 &&
    planning.texte.includes("Alice Démo") &&
    planning.texte.includes('data-conflit="oui"') &&
    planning.texte.includes('data-testid="conflits"'),
  "Le planning de juin 2026 affiche les collaborateurs de démonstration et le conflit à arbitrer du 2 juin",
);

const fevrier = await lire("/planning?vue=mois&date=2026-02-15");
verifier(
  fevrier.statut === 200 &&
    fevrier.texte.includes('data-absence="Absent"') &&
    !fevrier.texte.toLowerCase().includes("maladie"),
  "Le planning de février 2026 affiche l'arrêt de travail comme « Absent », sans le mot maladie",
);

const absences = await lire("/absences?annee=2026");
verifier(
  absences.statut === 200 &&
    absences.texte.includes('data-testid="liste-absences"') &&
    absences.texte.includes(">Absent<"),
  "La page des absences liste les absences de 2026",
);

const soldes = await lire("/soldes?annee=2026");
verifier(
  soldes.statut === 200 &&
    soldes.texte.includes(
      'data-collaborateur="Alice Démo" data-type="Congé" data-acquis="25" data-report="3"',
    ),
  "La page des soldes affiche les droits saisis pour Alice (25 acquis, 3 de report)",
);

const tableau = await lire(
  `/tableau-de-bord?vue=equipe&id=${atelier.id}&annees=2026,2027`,
);
verifier(
  tableau.statut === 200 &&
    tableau.texte.includes('data-testid="tableau-de-bord"') &&
    tableau.texte.includes('data-testid="comparaison"') &&
    tableau.texte.includes('data-graphique="taux"'),
  "Le tableau de bord de l'équipe Atelier compare 2026 et 2027",
);

const tableauChloe = await lire(
  `/api/tableau-de-bord?vue=collaborateur&id=${chloe.id}&annees=2026`,
);
let annees = null;
try {
  annees = JSON.parse(tableauChloe.texte).comparaison.annees;
} catch {
  annees = null;
}
verifier(
  tableauChloe.statut === 200 &&
    JSON.stringify(annees) === "[2026]" &&
    !tableauChloe.texte.toLowerCase().includes("maladie"),
  "L'API du tableau de bord d'un collaborateur n'expose pas le mot maladie",
);

if (echecs.length > 0) {
  console.error(`${echecs.length} vérification(s) en échec.`);
  process.exit(1);
}
console.log("Toutes les vérifications de la démonstration sont passées.");
