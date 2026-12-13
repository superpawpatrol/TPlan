import { describe, expect, it } from "vitest";
import {
  estUuid,
  validerCollaborateur,
  validerConfiguration,
  validerDepartement,
  validerEquipe,
} from "@/lib/organisation/validation";

const ID_A = "11111111-1111-4111-8111-111111111111";
const ID_B = "22222222-2222-4222-8222-222222222222";

describe("validation des départements et des couleurs (EXG-001, EXG-002)", () => {
  it("accepte un département valide et normalise la couleur", () => {
    expect(validerDepartement({ nom: "  Opérations ", couleur: "#1e88e5" })).toEqual({
      ok: true,
      valeur: { nom: "Opérations", couleur: "#1E88E5" },
    });
  });

  it("refuse une couleur hors format #RRGGBB", () => {
    for (const couleur of ["1E88E5", "bleu", "#12345", "#GGGGGG", ""]) {
      const resultat = validerDepartement({ nom: "Test", couleur });
      expect(resultat.ok, couleur).toBe(false);
    }
  });

  it("refuse un nom vide ou trop long", () => {
    expect(validerDepartement({ nom: "  ", couleur: "#1E88E5" }).ok).toBe(false);
    expect(
      validerDepartement({ nom: "x".repeat(101), couleur: "#1E88E5" }).ok,
    ).toBe(false);
  });

  it("refuse un corps absent ou qui n'est pas un objet", () => {
    for (const entree of [undefined, null, [], "texte", 3]) {
      expect(validerDepartement(entree).ok).toBe(false);
    }
  });

  it("cumule les erreurs", () => {
    const resultat = validerDepartement({ nom: "", couleur: "rouge" });
    expect(resultat).toEqual({
      ok: false,
      erreurs: [
        "Le nom est obligatoire.",
        "La couleur doit être au format #RRGGBB.",
      ],
    });
  });
});

describe("validation des équipes", () => {
  it("accepte une équipe rattachée à un département", () => {
    expect(
      validerEquipe({ departementId: ID_A, nom: "Support", couleur: "#1E88E5" }),
    ).toEqual({
      ok: true,
      valeur: { departementId: ID_A, nom: "Support", couleur: "#1E88E5" },
    });
  });

  it("refuse un département absent ou invalide", () => {
    expect(validerEquipe({ nom: "Support", couleur: "#1E88E5" }).ok).toBe(false);
    expect(
      validerEquipe({ departementId: "abc", nom: "Support", couleur: "#1E88E5" }).ok,
    ).toBe(false);
  });
});

describe("validation des collaborateurs", () => {
  const base = {
    equipeId: ID_A,
    nom: "Alice Martin",
    email: "  Alice.Martin@Exemple.FR ",
    role: "COLLABORATEUR",
    dateEntree: "2026-01-05",
  };

  it("accepte un collaborateur et normalise l'e-mail", () => {
    expect(validerCollaborateur(base)).toEqual({
      ok: true,
      valeur: {
        equipeId: ID_A,
        managerId: null,
        zoneScolaireCode: null,
        nom: "Alice Martin",
        email: "alice.martin@exemple.fr",
        role: "COLLABORATEUR",
        dateEntree: "2026-01-05",
        dateSortie: null,
      },
    });
  });

  it("accepte manager, zone et date de sortie", () => {
    const resultat = validerCollaborateur({
      ...base,
      managerId: ID_B,
      zoneScolaireCode: "C",
      dateSortie: "2027-06-30",
    });
    expect(resultat.ok).toBe(true);
    if (resultat.ok) {
      expect(resultat.valeur.managerId).toBe(ID_B);
      expect(resultat.valeur.zoneScolaireCode).toBe("C");
      expect(resultat.valeur.dateSortie).toBe("2027-06-30");
    }
  });

  it("traite les champs facultatifs vides comme absents", () => {
    const resultat = validerCollaborateur({
      ...base,
      managerId: "",
      zoneScolaireCode: "",
      dateSortie: "",
    });
    expect(resultat.ok).toBe(true);
  });

  it("refuse un rôle, une zone, un e-mail ou une date invalide", () => {
    expect(validerCollaborateur({ ...base, role: "ROOT" }).ok).toBe(false);
    expect(validerCollaborateur({ ...base, zoneScolaireCode: "D" }).ok).toBe(false);
    expect(validerCollaborateur({ ...base, email: "alice" }).ok).toBe(false);
    expect(validerCollaborateur({ ...base, dateEntree: "2027-02-29" }).ok).toBe(false);
    expect(validerCollaborateur({ ...base, equipeId: "" }).ok).toBe(false);
  });

  it("refuse une date de sortie antérieure à la date d'entrée", () => {
    const resultat = validerCollaborateur({ ...base, dateSortie: "2025-12-31" });
    expect(resultat.ok).toBe(false);
  });
});

describe("validation de la configuration et des identifiants", () => {
  it("accepte une zone ou aucune zone", () => {
    expect(validerConfiguration({ zoneScolaireCode: "B" })).toEqual({
      ok: true,
      valeur: { zoneScolaireCode: "B" },
    });
    expect(validerConfiguration({ zoneScolaireCode: "" })).toEqual({
      ok: true,
      valeur: { zoneScolaireCode: null },
    });
    expect(validerConfiguration({ zoneScolaireCode: "Z" }).ok).toBe(false);
  });

  it("reconnaît les identifiants UUID", () => {
    expect(estUuid(ID_A)).toBe(true);
    expect(estUuid("pas-un-uuid")).toBe(false);
  });
});
