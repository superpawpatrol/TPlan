import { describe, expect, it } from "vitest";
import {
  validerAbsence,
  validerFiltresAbsences,
  validerTypeAbsence,
} from "@/lib/absences/validation";

const COLLABORATEUR = "11111111-1111-4111-8111-111111111111";
const TYPE = "22222222-2222-4222-8222-222222222222";

function saisie(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    collaborateurId: COLLABORATEUR,
    typeAbsenceId: TYPE,
    dateDebut: "2026-06-08",
    dateFin: "2026-06-10",
    ...extra,
  };
}

describe("validation d'une absence (EXG-011)", () => {
  it("accepte une absence de type maladie du 8 au 10 juin 2026 sans aucun motif", () => {
    const resultat = validerAbsence(saisie());
    expect(resultat.ok).toBe(true);
    if (resultat.ok) {
      expect(Object.keys(resultat.valeur).sort()).toEqual([
        "collaborateurId",
        "dateDebut",
        "dateFin",
        "portionDebut",
        "portionFin",
        "typeAbsenceId",
      ]);
      expect(resultat.valeur.portionDebut).toBe("JOURNEE");
      expect(resultat.valeur.portionFin).toBe("JOURNEE");
    }
  });

  it("ignore tout motif ou justificatif transmis", () => {
    const resultat = validerAbsence(
      saisie({ motif: "grippe", justificatif: "certificat" }),
    );
    expect(resultat.ok).toBe(true);
    expect(JSON.stringify(resultat)).not.toMatch(/grippe|certificat|motif/);
  });

  it("refuse un corps qui n'est pas un objet", () => {
    for (const corps of [null, undefined, "x", 3, []]) {
      expect(validerAbsence(corps).ok).toBe(false);
    }
  });

  it("exige le collaborateur, le type et les dates", () => {
    const resultat = validerAbsence({});
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.erreurs).toHaveLength(4);
    }
  });

  it("refuse une date de fin avant la date de début", () => {
    const resultat = validerAbsence(
      saisie({ dateDebut: "2026-06-10", dateFin: "2026-06-08" }),
    );
    expect(resultat.ok).toBe(false);
  });

  it("refuse une date impossible", () => {
    expect(validerAbsence(saisie({ dateFin: "2026-02-30" })).ok).toBe(false);
  });

  it("limite l'absence à 366 jours", () => {
    expect(
      validerAbsence(saisie({ dateDebut: "2026-01-01", dateFin: "2027-01-01" })).ok,
    ).toBe(true);
    expect(
      validerAbsence(saisie({ dateDebut: "2026-01-01", dateFin: "2027-01-02" })).ok,
    ).toBe(false);
  });
});

describe("validation des demi-journées (QO-007)", () => {
  it("accepte l'après-midi au début et le matin à la fin", () => {
    const resultat = validerAbsence(
      saisie({ portionDebut: "APRES_MIDI", portionFin: "MATIN" }),
    );
    expect(resultat.ok).toBe(true);
  });

  it("refuse une portion de début ou de fin inconnue ou inversée", () => {
    expect(validerAbsence(saisie({ portionDebut: "MATIN" })).ok).toBe(false);
    expect(validerAbsence(saisie({ portionFin: "APRES_MIDI" })).ok).toBe(false);
    expect(validerAbsence(saisie({ portionFin: "SOIR" })).ok).toBe(false);
  });

  it("refuse un seul jour qui commence l'après-midi et finit le matin", () => {
    const resultat = validerAbsence(
      saisie({
        dateDebut: "2026-06-08",
        dateFin: "2026-06-08",
        portionDebut: "APRES_MIDI",
        portionFin: "MATIN",
      }),
    );
    expect(resultat.ok).toBe(false);
  });

  it("accepte un matin seul et un après-midi seul", () => {
    for (const portions of [
      { portionFin: "MATIN" },
      { portionDebut: "APRES_MIDI" },
    ]) {
      const resultat = validerAbsence(
        saisie({ dateDebut: "2026-06-08", dateFin: "2026-06-08", ...portions }),
      );
      expect(resultat.ok).toBe(true);
    }
  });
});

describe("validation d'un type d'absence (liste extensible)", () => {
  it("accepte un type avec famille, unité et débit du solde", () => {
    const resultat = validerTypeAbsence({
      nom: "  Formation  ",
      famille: "SPECIAL",
      unite: "HEURES",
      debiteSolde: "on",
    });
    expect(resultat).toEqual({
      ok: true,
      valeur: {
        nom: "Formation",
        famille: "SPECIAL",
        unite: "HEURES",
        debiteSolde: true,
      },
    });
  });

  it("ne débite pas le solde par défaut", () => {
    const resultat = validerTypeAbsence({
      nom: "Absence",
      famille: "CONGE",
      unite: "JOURS_OUVRABLES",
    });
    expect(resultat.ok && resultat.valeur.debiteSolde).toBe(false);
  });

  it("refuse un nom vide ou trop long, une famille ou une unité inconnue", () => {
    expect(validerTypeAbsence({ nom: "", famille: "CONGE", unite: "HEURES" }).ok).toBe(false);
    expect(
      validerTypeAbsence({ nom: "x".repeat(101), famille: "CONGE", unite: "HEURES" }).ok,
    ).toBe(false);
    expect(validerTypeAbsence({ nom: "A", famille: "AUTRE", unite: "HEURES" }).ok).toBe(false);
    expect(validerTypeAbsence({ nom: "A", famille: "CONGE", unite: "SEMAINES" }).ok).toBe(false);
    expect(validerTypeAbsence(null).ok).toBe(false);
  });
});

describe("filtres de la liste des absences", () => {
  it("accepte l'absence de filtre", () => {
    expect(validerFiltresAbsences({})).toEqual({
      ok: true,
      valeur: { collaborateurId: null, debut: null, fin: null },
    });
  });

  it("accepte un collaborateur et une période valides", () => {
    const resultat = validerFiltresAbsences({
      collaborateurId: COLLABORATEUR,
      debut: "2026-01-01",
      fin: "2026-12-31",
    });
    expect(resultat.ok).toBe(true);
  });

  it("refuse un collaborateur ou une date invalide", () => {
    expect(validerFiltresAbsences({ collaborateurId: "x" }).ok).toBe(false);
    expect(validerFiltresAbsences({ debut: "01/01/2026" }).ok).toBe(false);
    expect(validerFiltresAbsences({ fin: "2026-13-01" }).ok).toBe(false);
  });
});
