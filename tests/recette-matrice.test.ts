import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const STATUTS = ["Couvert", "Partiel", "Non couvert", "Hors périmètre"];

function lire(chemin: string): string {
  return readFileSync(join(process.cwd(), chemin), "utf8");
}

function cellules(ligne: string): string[] {
  return ligne.split("|").map((cellule) => cellule.trim());
}

function lignesExigences(texte: string): string[][] {
  return texte
    .split("\n")
    .filter((ligne) => /^\| EXG-\d{3} \|/.test(ligne))
    .map(cellules);
}

const matrice = lignesExigences(lire("docs/recette/matrice.md"));
const exigences = lignesExigences(lire("docs/specs/02-exigences.md"));
const e2e = lire("scripts/e2e.mjs");

// Colonnes de la matrice : 1 exigence, 2 priorité, 3 lot, 4 tests unitaires,
// 5 scénarios de bout en bout, 6 statut, 7 remarque.
describe("matrice de traçabilité de la recette", () => {
  it("couvre les 32 exigences des spécifications, dans le même ordre", () => {
    expect(exigences).toHaveLength(32);
    expect(matrice.map((ligne) => ligne[1])).toEqual(
      exigences.map((ligne) => ligne[1]),
    );
  });

  it("reprend la priorité de chaque exigence", () => {
    for (const ligne of matrice) {
      const attendue = exigences.find((element) => element[1] === ligne[1]);
      expect(ligne[2], ligne[1]).toBe(attendue?.[2]);
    }
  });

  it("n'utilise que des statuts connus", () => {
    for (const ligne of matrice) {
      expect(STATUTS, ligne[1]).toContain(ligne[6]);
    }
  });

  it("a une synthèse qui correspond aux lignes de la matrice", () => {
    const synthese = lire("docs/recette/matrice.md")
      .split("\n")
      .filter((ligne) =>
        /^\| (Couvert|Partiel|Non couvert|Hors périmètre) \| \d+ \|/.test(ligne),
      )
      .map(cellules);
    expect(synthese).toHaveLength(4);
    for (const [, statut, nombre] of synthese) {
      const compte = matrice.filter((ligne) => ligne[6] === statut).length;
      expect(Number(nombre), statut).toBe(compte);
    }
  });

  it("ne déclare couverte qu'une exigence avec au moins un test écrit", () => {
    for (const ligne of matrice) {
      const aUnTest = ligne[4] !== "—" || ligne[5] !== "—";
      if (ligne[6] === "Couvert" || ligne[6] === "Partiel") {
        expect(aUnTest, ligne[1]).toBe(true);
      }
      if (ligne[6] === "Non couvert") {
        expect(aUnTest, ligne[1]).toBe(false);
      }
    }
  });

  it("ne cite que des fichiers de tests existants", () => {
    for (const ligne of matrice) {
      for (const correspondance of ligne[4].matchAll(/`([a-z-]+)`/g)) {
        const fichier = `tests/${correspondance[1]}.test.ts`;
        expect(existsSync(join(process.cwd(), fichier)), fichier).toBe(true);
      }
    }
  });

  it("ne cite que des scénarios de bout en bout présents dans scripts/e2e.mjs", () => {
    for (const ligne of matrice) {
      const identifiant = /^EXG-\d{3}/.exec(ligne[5])?.[0];
      if (identifiant) {
        expect(e2e.includes(identifiant), `${ligne[1]} cite ${identifiant}`).toBe(
          true,
        );
      }
    }
  });
});
