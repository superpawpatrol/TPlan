import { describe, expect, it, vi } from "vitest";
import {
  traiterApiAbsences,
  type DependancesAbsences,
} from "@/lib/absences/api";
import { JoursFeriesIndisponibles } from "@/lib/absences/erreurs";

const UUID = "11111111-1111-4111-8111-111111111111";
const TYPE = "22222222-2222-4222-8222-222222222222";

// Les contrôles vérifiés ici précèdent tout accès à la base : elle n'est jamais
// appelée (EXG-011 à EXG-014).
function deps(
  ecritureActivee = true,
  joursFeries: DependancesAbsences["joursFeries"] = async () => new Map(),
): DependancesAbsences {
  return { db: {} as DependancesAbsences["db"], ecritureActivee, joursFeries };
}

const ABSENCE = {
  collaborateurId: UUID,
  typeAbsenceId: TYPE,
  dateDebut: "2026-06-08",
  dateFin: "2026-06-10",
};

describe("API des types d'absence et des absences", () => {
  it("répond 404 à une ressource inconnue", async () => {
    const reponse = await traiterApiAbsences(
      { ressource: "inconnue", methode: "GET" },
      deps(),
    );
    expect(reponse.statut).toBe(404);
  });

  it("refuse l'écriture quand elle est désactivée (QO-028)", async () => {
    for (const [ressource, methode] of [
      ["types", "POST"],
      ["types", "PUT"],
      ["absences", "POST"],
    ] as const) {
      const reponse = await traiterApiAbsences(
        { ressource, methode, corps: {} },
        deps(false),
      );
      expect(reponse.statut).toBe(403);
    }
  });

  it("refuse un identifiant invalide", async () => {
    const reponse = await traiterApiAbsences(
      { ressource: "types", id: "abc", methode: "PUT", corps: {} },
      deps(),
    );
    expect(reponse.statut).toBe(400);
  });

  it("exige un identifiant pour modifier un type", async () => {
    const reponse = await traiterApiAbsences(
      { ressource: "types", methode: "PUT", corps: {} },
      deps(),
    );
    expect(reponse.statut).toBe(400);
  });

  it("refuse un type invalide en création et en modification", async () => {
    const creation = await traiterApiAbsences(
      { ressource: "types", methode: "POST", corps: { nom: "" } },
      deps(),
    );
    expect(creation.statut).toBe(400);
    const modification = await traiterApiAbsences(
      { ressource: "types", id: UUID, methode: "PUT", corps: { nom: "X" } },
      deps(),
    );
    expect(modification.statut).toBe(400);
  });

  it("refuse une absence invalide sans consulter les jours fériés", async () => {
    const joursFeries = vi.fn(async () => new Map<string, string>());
    const reponse = await traiterApiAbsences(
      { ressource: "absences", methode: "POST", corps: { dateDebut: "x" } },
      deps(true, joursFeries),
    );
    expect(reponse.statut).toBe(400);
    expect(joursFeries).not.toHaveBeenCalled();
  });

  it("refuse une liste d'absences avec des filtres invalides", async () => {
    for (const filtres of [
      { collaborateurId: "x" },
      { debut: "01/06/2026" },
      { fin: "2026-13-40" },
    ]) {
      const reponse = await traiterApiAbsences(
        { ressource: "absences", methode: "GET", filtres },
        deps(),
      );
      expect(reponse.statut).toBe(400);
    }
  });

  it("répond 503 quand les jours fériés de la période sont indisponibles", async () => {
    const joursFeries = vi.fn(async () => {
      throw new JoursFeriesIndisponibles([2026]);
    });
    const reponse = await traiterApiAbsences(
      { ressource: "absences", methode: "POST", corps: ABSENCE },
      deps(true, joursFeries),
    );
    expect(reponse.statut).toBe(503);
    expect(JSON.stringify(reponse.corps)).toContain("2026");
    expect(joursFeries).toHaveBeenCalledWith({
      debut: "2026-06-08",
      fin: "2026-06-10",
    });
  });

  it("répond 405 aux méthodes non prévues : aucune modification ni suppression d'absence", async () => {
    for (const [ressource, methode] of [
      ["absences", "PUT"],
      ["absences", "DELETE"],
      ["types", "DELETE"],
    ] as const) {
      const reponse = await traiterApiAbsences(
        { ressource, id: UUID, methode },
        deps(),
      );
      expect(reponse.statut).toBe(405);
    }
  });
});
