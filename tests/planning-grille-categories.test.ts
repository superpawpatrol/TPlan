import { describe, expect, it } from "vitest";
import type { DonneesCalendrier } from "@/lib/calendrier/types";
import {
  calculerPeriode,
  construireGrille,
  type CollaborateurGrille,
  type EntreeGrille,
} from "@/lib/planning/grille";

const donnees: DonneesCalendrier = { joursFeries: new Map(), vacances: [] };
const periode = calculerPeriode("mois", "2026-06-10");

function collaborateur(id: string, nom: string): CollaborateurGrille {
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

function entree(
  id: string,
  collaborateurId: string,
  categorieNom: string,
  categorieCouleur: string,
  dateDebut: string,
  dateFin: string,
  retenue = true,
): EntreeGrille {
  return {
    id,
    collaborateurId,
    categorieId: `cat-${categorieNom}`,
    dateDebut,
    dateFin,
    retenue,
    categorieNom,
    categorieCouleur,
  };
}

const equipe = [collaborateur("a", "Alice"), collaborateur("b", "Bruno")];

function cellule(
  grille: ReturnType<typeof construireGrille>,
  nom: string,
  date: string,
) {
  const ligne = grille.lignes.find((l) => l.collaborateur.nom === nom);
  return ligne?.cellules.find((c) => c.date === date);
}

describe("catégories dans la grille du planning", () => {
  it("affiche le télétravail du mardi 9 juin 2026 dans le planning du collaborateur", () => {
    const grille = construireGrille(periode, equipe, donnees, [
      entree("t1", "a", "Télétravail", "#00897B", "2026-06-09", "2026-06-09"),
    ]);
    expect(cellule(grille, "Alice", "2026-06-09")).toMatchObject({
      conflit: false,
      entrees: [{ id: "t1", nom: "Télétravail", couleur: "#00897B" }],
    });
    expect(cellule(grille, "Alice", "2026-06-10")?.entrees).toEqual([]);
    expect(cellule(grille, "Bruno", "2026-06-09")?.entrees).toEqual([]);
  });

  it("affiche une entrée sur chaque jour de sa période", () => {
    const grille = construireGrille(periode, equipe, donnees, [
      entree("d1", "a", "Déplacement", "#F4511E", "2026-06-15", "2026-06-17"),
    ]);
    const jours = grille.lignes[0].cellules
      .filter((c) => c.entrees.length > 0)
      .map((c) => c.date);
    expect(jours).toEqual(["2026-06-15", "2026-06-16", "2026-06-17"]);
  });

  it("signale un conflit entre deux catégories le même jour", () => {
    const grille = construireGrille(periode, equipe, donnees, [
      entree("e1", "a", "Déplacement", "#F4511E", "2026-06-16", "2026-06-16"),
      entree("e2", "a", "Jour d'école", "#8E24AA", "2026-06-16", "2026-06-16"),
    ]);
    const jour = cellule(grille, "Alice", "2026-06-16");
    expect(jour?.conflit).toBe(true);
    expect(jour?.entrees).toHaveLength(2);
  });

  it("n'affiche que l'entrée retenue après arbitrage", () => {
    const grille = construireGrille(periode, equipe, donnees, [
      entree("e1", "a", "Déplacement", "#F4511E", "2026-06-16", "2026-06-16", false),
      entree("e2", "a", "Jour d'école", "#8E24AA", "2026-06-16", "2026-06-16", true),
    ]);
    const jour = cellule(grille, "Alice", "2026-06-16");
    expect(jour?.conflit).toBe(false);
    expect(jour?.entrees.map((e) => e.id)).toEqual(["e2"]);
  });

  it("ne signale aucun conflit pour les entrées de deux collaborateurs différents", () => {
    const grille = construireGrille(periode, equipe, donnees, [
      entree("e1", "a", "Déplacement", "#F4511E", "2026-06-16", "2026-06-16"),
      entree("e2", "b", "Jour d'école", "#8E24AA", "2026-06-16", "2026-06-16"),
    ]);
    expect(cellule(grille, "Alice", "2026-06-16")?.conflit).toBe(false);
    expect(cellule(grille, "Bruno", "2026-06-16")?.conflit).toBe(false);
  });

  it("construit une grille sans entrée quand aucune n'est fournie", () => {
    const grille = construireGrille(periode, equipe, donnees);
    for (const ligne of grille.lignes) {
      for (const jour of ligne.cellules) {
        expect(jour.entrees).toEqual([]);
        expect(jour.conflit).toBe(false);
      }
    }
  });
});
