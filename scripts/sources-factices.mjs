import { readFile } from "node:fs/promises";
import http from "node:http";

// Serveur factice des sources du calendrier pour la base de démonstration
// éphémère de la CI : sert les jeux de données figés de tests/fixtures/calendrier
// (même comportement que le serveur de scripts/e2e.mjs). Reste actif jusqu'à
// son arrêt ; aucun appel aux services officiels.

const PORT_SOURCES = 4010;
const DOSSIER_FIXTURES = "tests/fixtures/calendrier";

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

serveur.listen(PORT_SOURCES, () => {
  console.log(`Sources factices à l'écoute sur le port ${PORT_SOURCES}.`);
});
