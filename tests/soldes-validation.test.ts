import { describe, expect, it } from "vitest";
import {
  lireAnnee,
  lireMontant,
  validerDroits,
  validerFiltresJournal,
  validerFiltresSoldes,
} from "@/lib/soldes/validation";

const UUID = "11111111-1111-4111-8111-111111111111";
const TYPE = "22222222-2222-4222-8222-222222222222";

const DROITS = {
  collaborateurId: UUID,
  typeAbsenceId: TYPE,
  annee: 2026,
  acquis: 25,
  report: 2,
};

describe("montants", () => {
  it("accepte les nombres positifs ou nuls avec au plus deux décimales", () => {
    expect(lireMontant(0)).toBe(0);
    expect(lireMontant(25)).toBe(25);
    expect(lireMontant(2.08)).toBe(2.08);
    expect(lireMontant(9999.99)).toBe(9999.99);
  });

  it("accepte une saisie de formulaire avec virgule ou point", () => {
    expect(lireMontant("2,08")).toBe(2.08);
    expect(lireMontant(" 12.5 ")).toBe(12.5);
    expect(lireMontant("0")).toBe(0);
  });

  it("refuse les valeurs négatives, trop grandes ou trop précises", () => {
    expect(lireMontant(-1)).toBeNull();
    expect(lireMontant("-1")).toBeNull();
    expect(lireMontant(10000)).toBeNull();
    expect(lireMontant("10000")).toBeNull();
    expect(lireMontant(2.081)).toBeNull();
    expect(lireMontant("2,081")).toBeNull();
  });

  it("refuse les valeurs qui ne sont pas des nombres", () => {
    expect(lireMontant("")).toBeNull();
    expect(lireMontant("abc")).toBeNull();
    expect(lireMontant(Number.NaN)).toBeNull();
    expect(lireMontant(Number.POSITIVE_INFINITY)).toBeNull();
    expect(lireMontant(null)).toBeNull();
    expect(lireMontant(undefined)).toBeNull();
    expect(lireMontant(true)).toBeNull();
  });
});

describe("année civile", () => {
  it("accepte une année entre 2000 et 2100", () => {
    expect(lireAnnee(2026)).toBe(2026);
    expect(lireAnnee("2026")).toBe(2026);
    expect(lireAnnee(2000)).toBe(2000);
    expect(lireAnnee(2100)).toBe(2100);
  });

  it("refuse une année hors limites ou mal formée", () => {
    expect(lireAnnee(1999)).toBeNull();
    expect(lireAnnee(2101)).toBeNull();
    expect(lireAnnee(2026.5)).toBeNull();
    expect(lireAnnee("26")).toBeNull();
    expect(lireAnnee("abcd")).toBeNull();
    expect(lireAnnee(null)).toBeNull();
  });
});

describe("saisie des droits", () => {
  it("accepte des droits valides", () => {
    expect(validerDroits(DROITS)).toEqual({ ok: true, valeur: DROITS });
  });

  it("accepte une saisie de formulaire (chaînes, virgule)", () => {
    const resultat = validerDroits({
      collaborateurId: ` ${UUID} `,
      typeAbsenceId: TYPE,
      annee: "2026",
      acquis: "25",
      report: "2,5",
    });
    expect(resultat).toEqual({
      ok: true,
      valeur: { ...DROITS, report: 2.5 },
    });
  });

  it("accepte un acquis et un report à zéro", () => {
    const resultat = validerDroits({ ...DROITS, acquis: 0, report: 0 });
    expect(resultat.ok).toBe(true);
  });

  it("ignore tout champ supplémentaire, notamment un taux d'acquisition ou un plafond", () => {
    const resultat = validerDroits({
      ...DROITS,
      tauxAcquisition: 2.08,
      plafondReport: 5,
    });
    expect(resultat).toEqual({ ok: true, valeur: DROITS });
  });

  it("refuse un corps qui n'est pas un objet", () => {
    for (const corps of [undefined, null, "x", 3, []]) {
      expect(validerDroits(corps).ok).toBe(false);
    }
  });

  it("signale chaque champ invalide", () => {
    const resultat = validerDroits({
      collaborateurId: "x",
      typeAbsenceId: "y",
      annee: 1900,
      acquis: -2,
      report: "beaucoup",
    });
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.erreurs).toHaveLength(5);
    }
  });

  it("exige l'acquis et le report", () => {
    const { acquis: _acquis, ...sansAcquis } = DROITS;
    const { report: _report, ...sansReport } = DROITS;
    expect(validerDroits(sansAcquis).ok).toBe(false);
    expect(validerDroits(sansReport).ok).toBe(false);
  });
});

describe("filtres des soldes", () => {
  it("accepte l'absence de filtre", () => {
    expect(validerFiltresSoldes({})).toEqual({
      ok: true,
      valeur: { annee: null, equipeId: null },
    });
  });

  it("accepte une année et une équipe", () => {
    expect(validerFiltresSoldes({ annee: "2027", equipeId: UUID })).toEqual({
      ok: true,
      valeur: { annee: 2027, equipeId: UUID },
    });
  });

  it("refuse une année ou une équipe invalide", () => {
    expect(validerFiltresSoldes({ annee: "abc" }).ok).toBe(false);
    expect(validerFiltresSoldes({ annee: "1900" }).ok).toBe(false);
    expect(validerFiltresSoldes({ equipeId: "x" }).ok).toBe(false);
  });
});

describe("filtres du journal", () => {
  it("accepte l'absence de filtre, un collaborateur et une année", () => {
    expect(validerFiltresJournal({})).toEqual({
      ok: true,
      valeur: { collaborateurId: null, annee: null },
    });
    expect(
      validerFiltresJournal({ collaborateurId: UUID, annee: "2026" }),
    ).toEqual({ ok: true, valeur: { collaborateurId: UUID, annee: 2026 } });
  });

  it("refuse un collaborateur ou une année invalide", () => {
    expect(validerFiltresJournal({ collaborateurId: "x" }).ok).toBe(false);
    expect(validerFiltresJournal({ annee: "20" }).ok).toBe(false);
  });
});
