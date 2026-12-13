import { describe, expect, it } from "vitest";
import {
  construireLien,
  lireParametresPlanning,
} from "@/lib/planning/parametres";

const ID = "11111111-1111-4111-8111-111111111111";

describe("lireParametresPlanning (EXG-004)", () => {
  it("applique les valeurs par défaut", () => {
    expect(lireParametresPlanning({}, "2026-12-13")).toEqual({
      vue: "mois",
      dateReference: "2026-12-13",
      equipeId: null,
      departementId: null,
    });
  });

  it("lit les paramètres valides", () => {
    expect(
      lireParametresPlanning(
        { vue: "semaine", date: "2027-01-15", equipe: ID, departement: ID },
        "2026-12-13",
      ),
    ).toEqual({
      vue: "semaine",
      dateReference: "2027-01-15",
      equipeId: ID,
      departementId: ID,
    });
  });

  it("ignore les valeurs invalides", () => {
    expect(
      lireParametresPlanning(
        { vue: "annee", date: "2027-02-30", equipe: "abc", departement: "" },
        "2026-12-13",
      ),
    ).toEqual({
      vue: "mois",
      dateReference: "2026-12-13",
      equipeId: null,
      departementId: null,
    });
  });

  it("retient la première valeur d'un paramètre répété", () => {
    const resultat = lireParametresPlanning(
      { vue: ["semaine", "mois"] },
      "2026-12-13",
    );
    expect(resultat.vue).toBe("semaine");
  });
});

describe("construireLien", () => {
  it("construit l'adresse de la période demandée", () => {
    const parametres = lireParametresPlanning(
      { vue: "mois", date: "2027-01-15", equipe: ID },
      "2026-12-13",
    );
    expect(construireLien(parametres, { dateReference: "2027-02-01" })).toBe(
      `/planning?vue=mois&date=2027-02-01&equipe=${ID}`,
    );
  });
});
