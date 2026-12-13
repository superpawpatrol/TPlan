import { beforeEach, describe, expect, it, vi } from "vitest";
import { JoursFeriesIndisponibles } from "@/lib/absences/erreurs";
import {
  traiterApiTableauDeBord,
  type DependancesTableauDeBord,
} from "@/lib/tableau-de-bord/api";
import { indicateursVides } from "@/lib/tableau-de-bord/agregation";
import {
  comparer,
  donneesGraphiques,
} from "@/lib/tableau-de-bord/comparaison";
import { construireTableauDeBord } from "@/lib/tableau-de-bord/service";

vi.mock("@/lib/tableau-de-bord/service", () => ({
  construireTableauDeBord: vi.fn(),
}));

const service = vi.mocked(construireTableauDeBord);
const UUID = "11111111-1111-4111-8111-111111111111";

// La base n'est jamais appelée : le service est simulé, et les contrôles de
// méthode et de filtres précèdent tout accès (EXG-026 à EXG-028, QO-030).
const deps: DependancesTableauDeBord = {
  db: {} as DependancesTableauDeBord["db"],
  aujourdhui: () => "2026-12-13",
  joursFeries: () => Promise.reject(new Error("non utilisé")),
};

const FILTRES = { vue: "equipe", id: UUID, annees: "2026,2025" };

beforeEach(() => {
  service.mockReset();
});

describe("API du tableau de bord", () => {
  it("refuse toute méthode autre que GET : l'API est en lecture seule", async () => {
    for (const methode of ["POST", "PUT", "DELETE"] as const) {
      const reponse = await traiterApiTableauDeBord(
        { methode, filtres: FILTRES },
        deps,
      );
      expect(reponse.statut, methode).toBe(405);
    }
    expect(service).not.toHaveBeenCalled();
  });

  it("refuse des filtres invalides sans appeler le service", async () => {
    for (const filtres of [
      {},
      { ...FILTRES, vue: "x" },
      { ...FILTRES, id: "x" },
      { ...FILTRES, annees: "abc" },
      { ...FILTRES, annees: "2026,2026" },
    ]) {
      const reponse = await traiterApiTableauDeBord(
        { methode: "GET", filtres },
        deps,
      );
      expect(reponse.statut).toBe(400);
    }
    expect(service).not.toHaveBeenCalled();
  });

  it("transmet les filtres validés au service et répond 200", async () => {
    const comparaison = comparer([
      { annee: 2025, incomplete: false, indicateurs: indicateursVides() },
      { annee: 2026, incomplete: true, indicateurs: indicateursVides() },
    ]);
    service.mockResolvedValueOnce({
      ok: true,
      valeur: {
        cible: {
          vue: "equipe",
          id: UUID,
          nom: "Support",
          nombreCollaborateurs: 0,
        },
        comparaison,
        graphiques: donneesGraphiques(comparaison),
      },
    });
    const reponse = await traiterApiTableauDeBord(
      { methode: "GET", filtres: FILTRES },
      deps,
    );
    expect(reponse.statut).toBe(200);
    expect(service).toHaveBeenCalledWith(deps, {
      vue: "equipe",
      cibleId: UUID,
      annees: [2025, 2026],
    });
  });

  it("répond avec le statut du service quand la cible est introuvable", async () => {
    service.mockResolvedValueOnce({
      ok: false,
      statut: 404,
      erreurs: ["Équipe introuvable."],
    });
    const reponse = await traiterApiTableauDeBord(
      { methode: "GET", filtres: FILTRES },
      deps,
    );
    expect(reponse).toEqual({
      statut: 404,
      corps: { erreurs: ["Équipe introuvable."] },
    });
  });

  it("répond 503 quand les jours fériés d'une année sont indisponibles", async () => {
    service.mockRejectedValueOnce(new JoursFeriesIndisponibles([2026]));
    const reponse = await traiterApiTableauDeBord(
      { methode: "GET", filtres: FILTRES },
      deps,
    );
    expect(reponse.statut).toBe(503);
  });

  it("ne masque pas une autre erreur", async () => {
    service.mockRejectedValueOnce(new Error("panne"));
    await expect(
      traiterApiTableauDeBord({ methode: "GET", filtres: FILTRES }, deps),
    ).rejects.toThrow("panne");
  });
});
