import { describe, expect, it } from "vitest";
import { genererJours } from "@/lib/calendrier/dates";
import { parserJoursFeries, parserVacances } from "@/lib/calendrier/sources";
import type {
  DonneesCalendrier,
  PeriodeVacances,
  ZoneScolaire,
} from "@/lib/calendrier/types";
import { convertirVacances } from "@/lib/calendrier/vacances";
import {
  calculerPeriode,
  construireGrille,
  decalerReference,
  zoneEffective,
  type CollaborateurGrille,
  type LigneGrille,
} from "@/lib/planning/grille";
import { lireFixture } from "./utilitaires/fixtures";

const joursFeries = new Map<string, string>();
for (const annee of [2026, 2027, 2028]) {
  const jours = parserJoursFeries(
    lireFixture(`jours-feries-metropole-${annee}.json`),
  );
  for (const jour of jours) {
    joursFeries.set(jour.date, jour.libelle);
  }
}
const vacances = parserVacances(lireFixture("vacances-2026-2027.json"))
  .map(convertirVacances)
  .filter((periode): periode is PeriodeVacances => periode !== null);
const donnees: DonneesCalendrier = { joursFeries, vacances };

function collaborateur(
  id: string,
  nom: string,
  zone: ZoneScolaire | null,
  equipeNom = "Support",
  departementNom = "Opérations",
): CollaborateurGrille {
  return {
    id,
    nom,
    equipeId: `equipe-${equipeNom}`,
    equipeNom,
    equipeCouleur: "#1E88E5",
    departementNom,
    departementCouleur: "#43A047",
    zone,
  };
}

function joursEnVacances(ligne: LigneGrille): string[] {
  return ligne.cellules
    .filter((cellule) => cellule.vacances !== null)
    .map((cellule) => cellule.date);
}

describe("périodes d'affichage", () => {
  it("calcule le mois de février 2028 sur 29 jours (année bissextile)", () => {
    expect(calculerPeriode("mois", "2028-02-10")).toEqual({
      debut: "2028-02-01",
      fin: "2028-02-29",
    });
  });

  it("calcule la semaine du lundi au dimanche", () => {
    expect(calculerPeriode("semaine", "2026-06-10")).toEqual({
      debut: "2026-06-08",
      fin: "2026-06-14",
    });
  });

  it("se déplace d'une période à l'autre, y compris entre deux années", () => {
    expect(decalerReference("mois", "2026-12-15", 1)).toBe("2027-01-01");
    expect(decalerReference("mois", "2027-01-15", -1)).toBe("2026-12-31");
    expect(decalerReference("semaine", "2026-12-30", 1)).toBe("2027-01-06");
    expect(decalerReference("semaine", "2027-01-03", -1)).toBe("2026-12-27");
  });
});

describe("grille jours × collaborateurs (EXG-003)", () => {
  it("affiche une ligne par collaborateur et une colonne par jour du mois", () => {
    const grille = construireGrille(
      calculerPeriode("mois", "2026-06-17"),
      [
        collaborateur("1", "Alice", "C"),
        collaborateur("2", "Bruno", "C"),
        collaborateur("3", "Chloé", "C"),
      ],
      donnees,
    );
    expect(grille.lignes).toHaveLength(3);
    expect(grille.jours).toHaveLength(30);
    for (const ligne of grille.lignes) {
      expect(ligne.cellules).toHaveLength(30);
    }
  });

  it("trie par département, équipe puis nom", () => {
    const grille = construireGrille(
      calculerPeriode("semaine", "2026-06-10"),
      [
        collaborateur("1", "Zoé", null, "Support", "Opérations"),
        collaborateur("2", "Alice", null, "Support", "Opérations"),
        collaborateur("3", "Marc", null, "Compta", "Finance"),
      ],
      donnees,
    );
    expect(grille.lignes.map((l) => l.collaborateur.nom)).toEqual([
      "Marc",
      "Alice",
      "Zoé",
    ]);
  });
});

describe("jours fériés et week-ends (EXG-005, EXG-006)", () => {
  it("marque le vendredi 1er mai 2026", () => {
    const grille = construireGrille(
      calculerPeriode("mois", "2026-05-10"),
      [collaborateur("1", "Alice", null)],
      donnees,
    );
    const cellule = grille.lignes[0].cellules.find((c) => c.date === "2026-05-01");
    expect(cellule?.ferie).toBe("1er mai");
    expect(cellule?.weekEnd).toBe(false);
  });

  it("grise le samedi et le dimanche", () => {
    const grille = construireGrille(
      calculerPeriode("semaine", "2026-06-10"),
      [collaborateur("1", "Alice", null)],
      donnees,
    );
    const weekEnds = grille.lignes[0].cellules.map((c) => c.weekEnd);
    expect(weekEnds).toEqual([false, false, false, false, false, true, true]);
  });

  it("signale un jour férié tombant un week-end (1er janvier 2028, samedi)", () => {
    const grille = construireGrille(
      calculerPeriode("mois", "2028-01-15"),
      [collaborateur("1", "Alice", null)],
      donnees,
    );
    const cellule = grille.lignes[0].cellules.find((c) => c.date === "2028-01-01");
    expect(cellule).toMatchObject({
      weekEnd: true,
      ferie: "1er janvier",
    });
  });

  it("couvre les 29 jours de février 2028 et le 11 novembre 2028 (samedi)", () => {
    const fevrier = construireGrille(
      calculerPeriode("mois", "2028-02-10"),
      [collaborateur("1", "Alice", null)],
      donnees,
    );
    expect(fevrier.jours).toHaveLength(29);
    expect(fevrier.jours.some((jour) => jour.date === "2028-02-29")).toBe(true);
    const novembre = construireGrille(
      calculerPeriode("mois", "2028-11-10"),
      [collaborateur("1", "Alice", null)],
      donnees,
    );
    const cellule = novembre.lignes[0].cellules.find((c) => c.date === "2028-11-11");
    expect(cellule).toMatchObject({ weekEnd: true, ferie: "11 novembre" });
  });
});

describe("vacances scolaires par zone (EXG-007)", () => {
  const periodeFevrier = calculerPeriode("mois", "2027-02-10");
  const grille = construireGrille(
    periodeFevrier,
    [
      collaborateur("a", "Ana", "A"),
      collaborateur("b", "Bob", "B"),
      collaborateur("c", "Cléa", "C"),
    ],
    donnees,
  );
  const ligne = (nom: string) =>
    grille.lignes.find((l) => l.collaborateur.nom === nom) as LigneGrille;

  it("marque les dates de la zone C et pas celles des zones A et B", () => {
    expect(joursEnVacances(ligne("Cléa"))).toEqual(
      genererJours("2027-02-07", "2027-02-21"),
    );
    expect(joursEnVacances(ligne("Ana"))).toEqual(
      genererJours("2027-02-14", "2027-02-28"),
    );
    expect(joursEnVacances(ligne("Bob"))).toEqual(
      genererJours("2027-02-21", "2027-02-28"),
    );
  });

  it("indique la zone de chaque collaborateur", () => {
    expect(ligne("Cléa").collaborateur.zone).toBe("C");
  });

  it("n'affiche aucune vacance sans zone définie", () => {
    const sansZone = construireGrille(
      periodeFevrier,
      [collaborateur("d", "Dan", null)],
      donnees,
    );
    expect(joursEnVacances(sansZone.lignes[0])).toEqual([]);
  });

  it("marque les vacances de Noël à cheval sur deux années", () => {
    const noel = construireGrille(
      { debut: "2026-12-15", fin: "2027-01-10" },
      [collaborateur("a", "Ana", "A")],
      donnees,
    );
    expect(joursEnVacances(noel.lignes[0])).toEqual(
      genererJours("2026-12-20", "2027-01-03"),
    );
  });

  it("signale le libellé des vacances dans la cellule", () => {
    const cellule = ligne("Cléa").cellules.find((c) => c.date === "2027-02-10");
    expect(cellule?.vacances).toBe("Vacances d'Hiver");
  });
});

describe("zone effective (QO-012)", () => {
  it("privilégie la zone du collaborateur sur la zone de l'entreprise", () => {
    expect(zoneEffective("C", "A")).toBe("C");
    expect(zoneEffective(null, "A")).toBe("A");
    expect(zoneEffective(null, null)).toBeNull();
  });
});
