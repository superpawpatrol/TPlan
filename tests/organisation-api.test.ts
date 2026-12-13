import { describe, expect, it } from "vitest";
import type { obtenirDb } from "@/lib/db";
import {
  MESSAGE_ECRITURE_DESACTIVEE,
  traiterApi,
  type DependancesApi,
} from "@/lib/organisation/api";
import { ecritureOrganisationActivee } from "@/lib/config";

const ID = "11111111-1111-4111-8111-111111111111";

// Base de données interdite : tout accès lève une erreur. Les contrôles
// (écriture, identifiant, validation) doivent donc précéder la base.
const dbInterdite = new Proxy(
  {},
  {
    get() {
      throw new Error("La base de données ne doit pas être utilisée.");
    },
  },
) as ReturnType<typeof obtenirDb>;

function dependances(ecritureActivee: boolean): DependancesApi {
  return { db: dbInterdite, ecritureActivee };
}

describe("accès en écriture avant l'authentification (QO-026)", () => {
  it("est désactivé par défaut", () => {
    expect(ecritureOrganisationActivee({})).toBe(false);
    expect(ecritureOrganisationActivee({ ORGANISATION_ECRITURE_ACTIVEE: "false" })).toBe(
      false,
    );
    expect(ecritureOrganisationActivee({ ORGANISATION_ECRITURE_ACTIVEE: "1" })).toBe(
      false,
    );
    expect(ecritureOrganisationActivee({ ORGANISATION_ECRITURE_ACTIVEE: " TRUE " })).toBe(
      true,
    );
  });

  it("refuse POST, PUT et DELETE sans toucher à la base", async () => {
    const corps = { nom: "Opérations", couleur: "#1E88E5" };
    for (const requete of [
      { ressource: "departements", methode: "POST", corps },
      { ressource: "departements", methode: "PUT", id: ID, corps },
      { ressource: "departements", methode: "DELETE", id: ID },
      { ressource: "configuration", methode: "PUT", corps: {} },
    ] as const) {
      const reponse = await traiterApi(requete, dependances(false));
      expect(reponse.statut).toBe(403);
      expect(reponse.corps).toEqual({ erreurs: [MESSAGE_ECRITURE_DESACTIVEE] });
    }
  });
});

describe("contrôles préalables à l'accès à la base", () => {
  it("refuse une ressource inconnue", async () => {
    const reponse = await traiterApi(
      { ressource: "plannings", methode: "GET" },
      dependances(true),
    );
    expect(reponse.statut).toBe(404);
  });

  it("refuse un identifiant invalide", async () => {
    const reponse = await traiterApi(
      { ressource: "equipes", methode: "DELETE", id: "abc" },
      dependances(true),
    );
    expect(reponse.statut).toBe(400);
  });

  it("refuse une couleur et un nom invalides (EXG-002)", async () => {
    const reponse = await traiterApi(
      {
        ressource: "departements",
        methode: "POST",
        corps: { nom: "", couleur: "rouge" },
      },
      dependances(true),
    );
    expect(reponse.statut).toBe(400);
    expect(reponse.corps).toEqual({
      erreurs: [
        "Le nom est obligatoire.",
        "La couleur doit être au format #RRGGBB.",
      ],
    });
  });

  it("refuse un corps absent", async () => {
    const reponse = await traiterApi(
      { ressource: "equipes", methode: "POST" },
      dependances(true),
    );
    expect(reponse.statut).toBe(400);
  });

  it("refuse une modification sans identifiant", async () => {
    const reponse = await traiterApi(
      {
        ressource: "equipes",
        methode: "PUT",
        corps: { departementId: ID, nom: "Support", couleur: "#1E88E5" },
      },
      dependances(true),
    );
    expect(reponse.statut).toBe(400);
  });

  it("refuse qu'un collaborateur soit son propre manager", async () => {
    const reponse = await traiterApi(
      {
        ressource: "collaborateurs",
        methode: "PUT",
        id: ID,
        corps: {
          equipeId: "22222222-2222-4222-8222-222222222222",
          managerId: ID,
          nom: "Alice Martin",
          email: "alice@exemple.fr",
          role: "MANAGER",
          dateEntree: "2026-01-05",
        },
      },
      dependances(true),
    );
    expect(reponse.statut).toBe(400);
    expect(reponse.corps).toEqual({
      erreurs: ["Un collaborateur ne peut pas être son propre manager."],
    });
  });

  it("refuse une méthode non autorisée sur la configuration", async () => {
    const reponse = await traiterApi(
      { ressource: "configuration", methode: "DELETE" },
      dependances(true),
    );
    expect(reponse.statut).toBe(405);
  });
});
