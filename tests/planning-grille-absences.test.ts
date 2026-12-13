import { describe, expect, it } from "vitest";
import {
  absencesDuJour,
  construireGrille,
  type AbsenceGrille,
  type CollaborateurGrille,
  type EntreeGrille,
} from "@/lib/planning/grille";

const PERIODE = { debut: "2026-06-08", fin: "2026-06-14" };
const DONNEES = { joursFeries: new Map<string, string>(), vacances: [] };

function personne(id: string, nom: string): CollaborateurGrille {
  return {
    id,
    nom,
    equipeId: "equipe",
    equipeNom: "Support",
    equipeCouleur: "#1E88E5",
    departementNom: "Opérations",
    departementCouleur: "#43A047",
    zone: null,
  };
}

function absence(
  id: string,
  collaborateurId: string,
  dateDebut: string,
  dateFin: string,
  extra: Partial<AbsenceGrille> = {},
): AbsenceGrille {
  return {
    id,
    collaborateurId,
    libelle: "Congé",
    couleur: "#3949AB",
    dateDebut,
    dateFin,
    portionDebut: "JOURNEE",
    portionFin: "JOURNEE",
    ...extra,
  };
}

function cellules(absences: AbsenceGrille[], entrees: EntreeGrille[] = []) {
  const grille = construireGrille(
    PERIODE,
    [personne("alice", "Alice Martin"), personne("bruno", "Bruno Durand")],
    DONNEES,
    entrees,
    absences,
  );
  const parNom = (nom: string) =>
    grille.lignes.find((ligne) => ligne.collaborateur.nom === nom)!.cellules;
  return { alice: parNom("Alice Martin"), bruno: parNom("Bruno Durand") };
}

describe("absences dans la grille du planning", () => {
  it("affiche une absence sur chacun de ses jours, week-end compris", () => {
    const { alice } = cellules([absence("a1", "alice", "2026-06-08", "2026-06-10")]);
    const avecAbsence = alice
      .filter((cellule) => cellule.absences)
      .map((cellule) => cellule.date);
    expect(avecAbsence).toEqual(["2026-06-08", "2026-06-09", "2026-06-10"]);
    expect(alice[0].absences).toEqual([
      { id: "a1", libelle: "Congé", couleur: "#3949AB", portion: "JOURNEE" },
    ]);
  });

  it("n'ajoute aucune propriété aux cellules sans absence", () => {
    const { alice } = cellules([absence("a1", "alice", "2026-06-08", "2026-06-10")]);
    expect("absences" in alice[6]).toBe(false);
  });

  it("n'affiche pas l'absence d'un autre collaborateur", () => {
    const { bruno } = cellules([absence("a1", "alice", "2026-06-08", "2026-06-10")]);
    expect(bruno.some((cellule) => cellule.absences)).toBe(false);
  });

  it("indique la demi-journée du premier et du dernier jour", () => {
    const jours = absencesDuJour(
      [
        absence("a1", "alice", "2026-06-10", "2026-06-12", {
          portionDebut: "APRES_MIDI",
          portionFin: "MATIN",
        }),
      ],
      "2026-06-10",
    );
    expect(jours[0].portion).toBe("APRES_MIDI");
    const { alice } = cellules([
      absence("a1", "alice", "2026-06-10", "2026-06-12", {
        portionDebut: "APRES_MIDI",
        portionFin: "MATIN",
      }),
    ]);
    expect(alice[2].absences?.[0].portion).toBe("APRES_MIDI");
    expect(alice[3].absences?.[0].portion).toBe("JOURNEE");
    expect(alice[4].absences?.[0].portion).toBe("MATIN");
  });

  it("un matin seul est une demi-journée du matin", () => {
    const { alice } = cellules([
      absence("a1", "alice", "2026-06-09", "2026-06-09", { portionFin: "MATIN" }),
    ]);
    expect(alice[1].absences?.[0].portion).toBe("MATIN");
  });

  it("affiche le libellé neutre fourni pour le type maladie", () => {
    const { alice } = cellules([
      absence("a1", "alice", "2026-06-08", "2026-06-08", {
        libelle: "Absent",
        couleur: "#757575",
      }),
    ]);
    expect(alice[0].absences?.[0].libelle).toBe("Absent");
    expect(JSON.stringify(alice)).not.toContain("maladie");
  });

  it("distingue une absence et un télétravail le même jour, sans conflit (EXG-010)", () => {
    const teletravail: EntreeGrille = {
      id: "e1",
      collaborateurId: "alice",
      categorieId: "cat-teletravail",
      dateDebut: "2026-06-09",
      dateFin: "2026-06-09",
      retenue: true,
      categorieNom: "Télétravail",
      categorieCouleur: "#00897B",
    };
    const { alice, bruno } = cellules(
      [absence("a1", "bruno", "2026-06-09", "2026-06-09")],
      [teletravail],
    );
    expect(alice[1].entrees).toHaveLength(1);
    expect(alice[1].absences).toBeUndefined();
    expect(bruno[1].absences).toHaveLength(1);
    expect(bruno[1].entrees).toHaveLength(0);
    const memeJour = cellules(
      [absence("a2", "alice", "2026-06-09", "2026-06-09")],
      [teletravail],
    ).alice[1];
    expect(memeJour.entrees).toHaveLength(1);
    expect(memeJour.absences).toHaveLength(1);
    expect(memeJour.conflit).toBe(false);
  });

  it("couvre toute la période pour une absence plus longue qu'elle", () => {
    const { alice } = cellules([absence("a1", "alice", "2026-05-01", "2026-07-31")]);
    expect(alice.every((cellule) => cellule.absences)).toBe(true);
  });
});
