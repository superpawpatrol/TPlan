import { describe, expect, it } from "vitest";
import {
  FAMILLES_ABSENCE,
  LEGENDE_ABSENCES,
  LIBELLE_ABSENT,
  presenterAbsence,
} from "@/lib/absences/affichage";

describe("affichage des absences (QO-013, QO-028)", () => {
  it("affiche « Absent » pour le type maladie, sans en révéler le nom", () => {
    const presentation = presenterAbsence("Arrêt maladie", "MALADIE");
    expect(presentation.libelle).toBe(LIBELLE_ABSENT);
    expect(JSON.stringify(presentation).toLowerCase()).not.toContain("maladie");
  });

  it("conserve le nom du type pour les autres familles", () => {
    expect(presenterAbsence("Congé payé", "CONGE").libelle).toBe("Congé payé");
    expect(presenterAbsence("Mariage", "SPECIAL").libelle).toBe("Mariage");
    expect(presenterAbsence("Congé parental", "PARENTAL").libelle).toBe(
      "Congé parental",
    );
  });

  it("attribue une couleur distincte à chaque famille, au format #RRGGBB", () => {
    const couleurs = FAMILLES_ABSENCE.map(
      (famille) => presenterAbsence("Type", famille).couleur,
    );
    expect(new Set(couleurs).size).toBe(FAMILLES_ABSENCE.length);
    for (const couleur of couleurs) {
      expect(couleur).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it("fournit une légende par famille sans mentionner la maladie", () => {
    expect(LEGENDE_ABSENCES.map((element) => element.libelle)).toEqual([
      "Congé",
      "Absent",
      "Congé spécial",
      "Congé parental",
    ]);
    expect(JSON.stringify(LEGENDE_ABSENCES).toLowerCase()).not.toContain(
      "maladie",
    );
  });
});
