import { describe, expect, it } from "vitest";
import { validerFiltresTableauDeBord } from "@/lib/tableau-de-bord/validation";

const UUID = "11111111-1111-4111-8111-111111111111";

describe("filtres du tableau de bord", () => {
  it("accepte un collaborateur et une année", () => {
    expect(
      validerFiltresTableauDeBord({
        vue: "collaborateur",
        id: UUID,
        annees: "2026",
      }),
    ).toEqual({
      ok: true,
      valeur: { vue: "collaborateur", cibleId: UUID, annees: [2026] },
    });
  });

  it("accepte une équipe et plusieurs années, triées par ordre croissant", () => {
    expect(
      validerFiltresTableauDeBord({
        vue: "equipe",
        id: UUID,
        annees: " 2026, 2024 ,2025",
      }),
    ).toEqual({
      ok: true,
      valeur: { vue: "equipe", cibleId: UUID, annees: [2024, 2025, 2026] },
    });
  });

  it("accepte cinq années au plus", () => {
    const cinq = validerFiltresTableauDeBord({
      vue: "equipe",
      id: UUID,
      annees: "2022,2023,2024,2025,2026",
    });
    expect(cinq.ok).toBe(true);
    const six = validerFiltresTableauDeBord({
      vue: "equipe",
      id: UUID,
      annees: "2021,2022,2023,2024,2025,2026",
    });
    expect(six.ok).toBe(false);
  });

  it("refuse une vue inconnue ou absente", () => {
    for (const vue of [undefined, null, "", "departement", "Equipe"]) {
      expect(
        validerFiltresTableauDeBord({ vue, id: UUID, annees: "2026" }).ok,
      ).toBe(false);
    }
  });

  it("refuse un identifiant invalide ou absent", () => {
    for (const id of [undefined, null, "", "x", "1234"]) {
      expect(
        validerFiltresTableauDeBord({ vue: "equipe", id, annees: "2026" }).ok,
      ).toBe(false);
    }
  });

  it("refuse l'absence d'année", () => {
    for (const annees of [undefined, null, "", " , "]) {
      expect(
        validerFiltresTableauDeBord({ vue: "equipe", id: UUID, annees }).ok,
      ).toBe(false);
    }
  });

  it("refuse une année invalide", () => {
    for (const annees of ["abc", "1999", "2101", "26", "2026,abc", "2026.5"]) {
      expect(
        validerFiltresTableauDeBord({ vue: "equipe", id: UUID, annees }).ok,
      ).toBe(false);
    }
  });

  it("refuse des années en double", () => {
    const resultat = validerFiltresTableauDeBord({
      vue: "equipe",
      id: UUID,
      annees: "2025,2026,2025",
    });
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.erreurs).toContain("Les années doivent être distinctes.");
    }
  });

  it("signale chaque filtre invalide", () => {
    const resultat = validerFiltresTableauDeBord({
      vue: "x",
      id: "y",
      annees: "z",
    });
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.erreurs).toHaveLength(3);
    }
  });
});
