import { describe, expect, it } from "vitest";
import {
  aujourdhuiParis,
  ajouterJours,
  dateParisDepuisInstant,
  debutDeMois,
  debutDeSemaine,
  estBissextile,
  estDateIso,
  estWeekEnd,
  finDeMois,
  finDeSemaine,
  genererJours,
  jourDeSemaine,
  joursDansMois,
} from "@/lib/calendrier/dates";

describe("années bissextiles", () => {
  it("applique la règle des siècles", () => {
    expect(estBissextile(2028)).toBe(true);
    expect(estBissextile(2024)).toBe(true);
    expect(estBissextile(2000)).toBe(true);
    expect(estBissextile(2100)).toBe(false);
    expect(estBissextile(2027)).toBe(false);
  });

  it("compte 29 jours en février 2028 et 28 en février 2027", () => {
    expect(joursDansMois(2028, 2)).toBe(29);
    expect(joursDansMois(2027, 2)).toBe(28);
    expect(joursDansMois(2026, 12)).toBe(31);
  });

  it("inclut le 29 février 2028 dans une période", () => {
    expect(genererJours("2028-02-27", "2028-03-01")).toEqual([
      "2028-02-27",
      "2028-02-28",
      "2028-02-29",
      "2028-03-01",
    ]);
    expect(genererJours("2027-02-27", "2027-03-01")).toEqual([
      "2027-02-27",
      "2027-02-28",
      "2027-03-01",
    ]);
  });

  it("génère 366 jours en 2028 et 365 en 2027", () => {
    expect(genererJours("2028-01-01", "2028-12-31")).toHaveLength(366);
    expect(genererJours("2027-01-01", "2027-12-31")).toHaveLength(365);
  });

  it("refuse le 29 février d'une année non bissextile", () => {
    expect(estDateIso("2028-02-29")).toBe(true);
    expect(estDateIso("2027-02-29")).toBe(false);
  });

  it("finit février 2028 le 29", () => {
    expect(finDeMois("2028-02-10")).toBe("2028-02-29");
    expect(finDeMois("2027-02-10")).toBe("2027-02-28");
  });
});

describe("calculs de dates", () => {
  it("change d'année correctement", () => {
    expect(ajouterJours("2026-12-31", 1)).toBe("2027-01-01");
    expect(ajouterJours("2027-01-01", -1)).toBe("2026-12-31");
    expect(ajouterJours("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("identifie les jours de la semaine et les week-ends", () => {
    expect(jourDeSemaine("2026-05-01")).toBe(5);
    expect(jourDeSemaine("2026-05-02")).toBe(6);
    expect(jourDeSemaine("2026-05-03")).toBe(7);
    expect(estWeekEnd("2026-05-01")).toBe(false);
    expect(estWeekEnd("2026-05-02")).toBe(true);
    expect(estWeekEnd("2026-05-03")).toBe(true);
  });

  it("calcule les bornes de semaine et de mois", () => {
    expect(debutDeSemaine("2026-06-10")).toBe("2026-06-08");
    expect(finDeSemaine("2026-06-10")).toBe("2026-06-14");
    expect(debutDeSemaine("2026-06-14")).toBe("2026-06-08");
    expect(debutDeMois("2026-06-17")).toBe("2026-06-01");
  });

  it("refuse une période inverse et une date invalide", () => {
    expect(() => genererJours("2026-06-10", "2026-06-09")).toThrow(RangeError);
    expect(() => ajouterJours("2026-13-01", 1)).toThrow(RangeError);
  });
});

describe("fuseau Europe/Paris", () => {
  it("convertit les instants de la source en dates locales", () => {
    expect(dateParisDepuisInstant("2026-10-16T22:00:00+00:00")).toBe(
      "2026-10-17",
    );
    expect(dateParisDepuisInstant("2026-12-18T23:00:00+00:00")).toBe(
      "2026-12-19",
    );
    expect(dateParisDepuisInstant("2027-02-12T23:00:00+00:00")).toBe(
      "2027-02-13",
    );
  });

  it("refuse un instant invalide", () => {
    expect(() => dateParisDepuisInstant("pas une date")).toThrow(RangeError);
  });

  it("calcule la date du jour en France", () => {
    expect(aujourdhuiParis(new Date("2026-12-13T23:30:00Z"))).toBe(
      "2026-12-14",
    );
  });
});
