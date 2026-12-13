import { describe, expect, it } from "vitest";
import { traiterApiSoldes, type DependancesSoldes } from "@/lib/soldes/api";

const UUID = "11111111-1111-4111-8111-111111111111";
const TYPE = "22222222-2222-4222-8222-222222222222";

// Les contrôles vérifiés ici prècèdent tout accès à la base : elle n'est jamais
// appelée (EXG-016, EXG-017, QO-029).
function deps(ecritureActivee = true): DependancesSoldes {
  return {
    db: {} as DependancesSoldes["db"],
    ecritureActivee,
    aujourdhui: () => "2026-12-13",
  };
}

const DROITS = {
  collaborateurId: UUID,
  typeAbsenceId: TYPE,
  annee: 2026,
  acquis: 25,
  report: 2,
};

describe("API des soldes", () => {
  it("répond 404 à une ressource inconnue", async () => {
    const reponse = await traiterApiSoldes(
      { ressource: "inconnue", methode: "GET" },
      deps(),
    );
    expect(reponse.statut).toBe(404);
  });

  it("refuse l'écriture des droits quand elle est désactivée (QO-029)", async () => {
    const reponse = await traiterApiSoldes(
      { ressource: "droits", methode: "POST", corps: DROITS },
      deps(false),
    );
    expect(reponse.statut).toBe(403);
  });

  it("refuse un corps invalide pour la saisie des droits", async () => {
    for (const corps of [
      undefined,
      {},
      { ...DROITS, acquis: -1 },
      { ...DROITS, report: "x" },
      { ...DROITS, annee: 1900 },
      { ...DROITS, collaborateurId: "x" },
    ]) {
      const reponse = await traiterApiSoldes(
        { ressource: "droits", methode: "POST", corps },
        deps(),
      );
      expect(reponse.statut).toBe(400);
    }
  });

  it("répond 405 aux méthodes non prévues", async () => {
    for (const [ressource, methode] of [
      ["droits", "GET"],
      ["droits", "PUT"],
      ["droits", "DELETE"],
      ["soldes", "POST"],
      ["soldes", "PUT"],
      ["journal", "POST"],
      ["journal", "PUT"],
      ["journal", "DELETE"],
    ] as const) {
      const reponse = await traiterApiSoldes(
        { ressource, methode, corps: DROITS },
        deps(),
      );
      expect(reponse.statut, `${methode} ${ressource}`).toBe(405);
    }
  });

  it("refuse toute écriture quand elle est désactivée, journal compris : il est en lecture seule", async () => {
    for (const [ressource, methode] of [
      ["journal", "PUT"],
      ["journal", "DELETE"],
      ["soldes", "POST"],
    ] as const) {
      const reponse = await traiterApiSoldes(
        { ressource, methode },
        deps(false),
      );
      expect(reponse.statut).toBe(403);
    }
  });

  it("refuse une liste des soldes avec des filtres invalides", async () => {
    for (const filtres of [
      { annee: "abc" },
      { annee: "1900" },
      { equipeId: "x" },
    ]) {
      const reponse = await traiterApiSoldes(
        { ressource: "soldes", methode: "GET", filtres },
        deps(),
      );
      expect(reponse.statut).toBe(400);
    }
  });

  it("refuse un journal avec des filtres invalides", async () => {
    for (const filtres of [{ collaborateurId: "x" }, { annee: "20" }]) {
      const reponse = await traiterApiSoldes(
        { ressource: "journal", methode: "GET", filtres },
        deps(),
      );
      expect(reponse.statut).toBe(400);
    }
  });
});
