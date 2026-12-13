import { describe, expect, it } from "vitest";
import { parserVacances } from "@/lib/calendrier/sources";
import type { PeriodeVacances } from "@/lib/calendrier/types";
import {
  convertirVacances,
  estEnVacances,
  trouverVacances,
} from "@/lib/calendrier/vacances";
import { lireFixture } from "./utilitaires/fixtures";

const periodes = parserVacances(lireFixture("vacances-2026-2027.json"))
  .map(convertirVacances)
  .filter((periode): periode is PeriodeVacances => periode !== null);

describe("conversion de la date de reprise", () => {
  it("fait de la veille de la reprise le dernier jour de vacances", () => {
    const toussaintA = convertirVacances({
      zone: "A",
      description: "Vacances de la Toussaint",
      dateDebut: "2026-10-17",
      dateReprise: "2026-11-02",
      anneeScolaire: "2026-2027",
    });
    expect(toussaintA).toEqual({
      zone: "A",
      description: "Vacances de la Toussaint",
      premierJour: "2026-10-18",
      dernierJour: "2026-11-01",
    });
  });

  it("ignore une période sans aucun jour de vacances", () => {
    expect(
      convertirVacances({
        zone: "A",
        description: "Test",
        dateDebut: "2027-01-01",
        dateReprise: "2027-01-02",
        anneeScolaire: "2026-2027",
      }),
    ).toBeNull();
  });
});

describe("vacances de la zone C en hiver (EXG-007)", () => {
  it("marque les dates de la zone C", () => {
    expect(estEnVacances("2027-02-06", "C", periodes)).toBe(false);
    expect(estEnVacances("2027-02-07", "C", periodes)).toBe(true);
    expect(estEnVacances("2027-02-21", "C", periodes)).toBe(true);
    expect(estEnVacances("2027-02-22", "C", periodes)).toBe(false);
  });

  it("ne marque pas les dates des zones A et B pour la zone C", () => {
    expect(estEnVacances("2027-02-24", "A", periodes)).toBe(true);
    expect(estEnVacances("2027-02-24", "C", periodes)).toBe(false);
    expect(estEnVacances("2027-02-22", "B", periodes)).toBe(true);
    expect(estEnVacances("2027-02-22", "C", periodes)).toBe(false);
  });

  it("retrouve le libellé des vacances", () => {
    expect(trouverVacances("2027-02-10", "C", periodes)?.description).toBe(
      "Vacances d'Hiver",
    );
    expect(trouverVacances("2027-03-15", "C", periodes)).toBeUndefined();
  });
});

describe("vacances à cheval sur deux années", () => {
  it("couvre le 31 décembre et le 1er janvier pour Noël", () => {
    expect(estEnVacances("2026-12-19", "A", periodes)).toBe(false);
    expect(estEnVacances("2026-12-20", "A", periodes)).toBe(true);
    expect(estEnVacances("2026-12-31", "A", periodes)).toBe(true);
    expect(estEnVacances("2027-01-01", "A", periodes)).toBe(true);
    expect(estEnVacances("2027-01-03", "A", periodes)).toBe(true);
    expect(estEnVacances("2027-01-04", "A", periodes)).toBe(false);
  });

  it("s'applique aux trois zones", () => {
    for (const zone of ["A", "B", "C"] as const) {
      expect(estEnVacances("2027-01-01", zone, periodes)).toBe(true);
    }
  });
});
