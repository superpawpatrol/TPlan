import { describe, expect, it } from "vitest";
import {
  validerAssignation,
  validerCategorie,
} from "@/lib/planning/validation";

const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";

describe("validation d'une catégorie (EXG-020)", () => {
  it("accepte un nom et une couleur et normalise la couleur", () => {
    expect(
      validerCategorie({ nom: "  Intervention ", couleur: "#fb8c00" }),
    ).toEqual({
      ok: true,
      valeur: { nom: "Intervention", couleur: "#FB8C00", archivee: false },
    });
  });

  it("lit l'archivage depuis un booléen ou une case à cocher", () => {
    const archivee = (valeur: unknown) =>
      validerCategorie({ nom: "X", couleur: "#000000", archivee: valeur });
    expect(archivee(true)).toMatchObject({ ok: true, valeur: { archivee: true } });
    expect(archivee("on")).toMatchObject({ ok: true, valeur: { archivee: true } });
    expect(archivee("false")).toMatchObject({ ok: true, valeur: { archivee: false } });
  });

  it("refuse un nom vide, trop long ou une couleur invalide", () => {
    expect(validerCategorie({ nom: "", couleur: "#000000" })).toMatchObject({ ok: false });
    expect(validerCategorie({ nom: "x".repeat(101), couleur: "#000000" })).toMatchObject({ ok: false });
    expect(validerCategorie({ nom: "X", couleur: "rouge" })).toEqual({
      ok: false,
      erreurs: ["La couleur doit être au format #RRGGBB."],
    });
  });

  it("refuse un corps qui n'est pas un objet", () => {
    expect(validerCategorie(null)).toMatchObject({ ok: false });
    expect(validerCategorie([])).toMatchObject({ ok: false });
  });
});

describe("validation d'une assignation (EXG-022 à EXG-024)", () => {
  const base = { categorieId: UUID_A, dateDebut: "2026-06-15", dateFin: "2026-06-15" };

  it("accepte une assignation à un collaborateur", () => {
    expect(
      validerAssignation({ ...base, cibleType: "COLLABORATEUR", cibleId: UUID_B }),
    ).toEqual({
      ok: true,
      valeur: { ...base, cibleType: "COLLABORATEUR", cibleId: UUID_B },
    });
  });

  it("accepte une assignation à un département", () => {
    expect(
      validerAssignation({ ...base, cibleType: "DEPARTEMENT", cibleId: UUID_B }),
    ).toMatchObject({ ok: true, valeur: { cibleType: "DEPARTEMENT", cibleId: UUID_B } });
  });

  it("ignore l'identifiant de cible pour toute l'entreprise", () => {
    expect(
      validerAssignation({ ...base, cibleType: "ENTREPRISE", cibleId: UUID_B }),
    ).toMatchObject({ ok: true, valeur: { cibleType: "ENTREPRISE", cibleId: null } });
  });

  it("exige une cible pour un collaborateur ou un département", () => {
    expect(validerAssignation({ ...base, cibleType: "COLLABORATEUR" })).toEqual({
      ok: false,
      erreurs: ["Le collaborateur ciblé est obligatoire."],
    });
    expect(validerAssignation({ ...base, cibleType: "DEPARTEMENT", cibleId: "x" })).toEqual({
      ok: false,
      erreurs: ["Le département ciblé est obligatoire."],
    });
  });

  it("refuse un type de cible inconnu", () => {
    expect(validerAssignation({ ...base, cibleType: "EQUIPE" })).toMatchObject({ ok: false });
  });

  it("refuse une catégorie absente et des dates invalides ou inversées", () => {
    expect(
      validerAssignation({ ...base, categorieId: "", cibleType: "ENTREPRISE" }),
    ).toMatchObject({ ok: false });
    expect(
      validerAssignation({ ...base, dateDebut: "15/06/2026", cibleType: "ENTREPRISE" }),
    ).toMatchObject({ ok: false });
    expect(
      validerAssignation({
        ...base,
        dateDebut: "2026-06-16",
        dateFin: "2026-06-15",
        cibleType: "ENTREPRISE",
      }),
    ).toEqual({
      ok: false,
      erreurs: ["La date de fin doit suivre la date de début."],
    });
  });
});
