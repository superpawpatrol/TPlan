import { describe, expect, it } from "vitest";
import type { DependancesApi } from "@/lib/organisation/api";
import { traiterApiPlanning } from "@/lib/planning/api";

const UUID = "11111111-1111-4111-8111-111111111111";

// Les contrôles vérifiés ici prècèdent tout accès à la base : elle n'est jamais
// appelée (EXG-020, EXG-022 à EXG-025).
function deps(ecritureActivee = true): DependancesApi {
  return { db: {} as DependancesApi["db"], ecritureActivee };
}

describe("API des catégories et assignations", () => {
  it("répond 404 à une ressource inconnue", async () => {
    const reponse = await traiterApiPlanning(
      { ressource: "inconnue", methode: "GET" },
      deps(),
    );
    expect(reponse.statut).toBe(404);
  });

  it("refuse l'écriture quand elle est désactivée (QO-027)", async () => {
    for (const ressource of ["categories", "assignations", "arbitrage"]) {
      const reponse = await traiterApiPlanning(
        { ressource, methode: "POST", corps: {} },
        deps(false),
      );
      expect(reponse.statut).toBe(403);
    }
  });

  it("refuse un identifiant invalide", async () => {
    const reponse = await traiterApiPlanning(
      { ressource: "categories", id: "abc", methode: "PUT", corps: {} },
      deps(),
    );
    expect(reponse.statut).toBe(400);
  });

  it("exige un identifiant pour modifier une catégorie", async () => {
    const reponse = await traiterApiPlanning(
      { ressource: "categories", methode: "PUT", corps: {} },
      deps(),
    );
    expect(reponse.statut).toBe(400);
  });

  it("refuse une catégorie invalide en création et en modification", async () => {
    const creation = await traiterApiPlanning(
      { ressource: "categories", methode: "POST", corps: { nom: "", couleur: "x" } },
      deps(),
    );
    expect(creation.statut).toBe(400);
    const modification = await traiterApiPlanning(
      { ressource: "categories", id: UUID, methode: "PUT", corps: { nom: "X" } },
      deps(),
    );
    expect(modification.statut).toBe(400);
  });

  it("refuse une assignation invalide", async () => {
    const reponse = await traiterApiPlanning(
      {
        ressource: "assignations",
        methode: "POST",
        corps: { categorieId: UUID, cibleType: "COLLABORATEUR" },
      },
      deps(),
    );
    expect(reponse.statut).toBe(400);
  });

  it("refuse un arbitrage sans entrée valide", async () => {
    for (const corps of [undefined, {}, { entreeId: "x" }]) {
      const reponse = await traiterApiPlanning(
        { ressource: "arbitrage", methode: "POST", corps },
        deps(),
      );
      expect(reponse.statut).toBe(400);
    }
  });

  it("répond 405 aux méthodes non prévues", async () => {
    const assignations = await traiterApiPlanning(
      { ressource: "assignations", methode: "GET" },
      deps(),
    );
    expect(assignations.statut).toBe(405);
    const categories = await traiterApiPlanning(
      { ressource: "categories", id: UUID, methode: "DELETE" },
      deps(),
    );
    expect(categories.statut).toBe(405);
    const arbitrage = await traiterApiPlanning(
      { ressource: "arbitrage", methode: "PUT", id: UUID },
      deps(),
    );
    expect(arbitrage.statut).toBe(405);
  });
});
