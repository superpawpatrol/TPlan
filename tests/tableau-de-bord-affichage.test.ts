import { describe, expect, it } from "vitest";
import {
  LIBELLES_GROUPE,
  couleurAnnee,
  formatEcart,
  formatEcartPourcentage,
  formatNombre,
  formatTaux,
  tronquer,
} from "@/lib/tableau-de-bord/affichage";

describe("mise en forme du tableau de bord", () => {
  it("affiche les nombres avec une virgule et sans zéros inutiles", () => {
    expect(formatNombre(0.5)).toBe("0,5");
    expect(formatNombre(12)).toBe("12");
    expect(formatNombre(2.25)).toBe("2,25");
    expect(formatNombre(140)).toBe("140");
    expect(formatNombre(0)).toBe("0");
  });

  it("affiche « — » pour une valeur non calculable", () => {
    expect(formatNombre(null)).toBe("—");
    expect(formatTaux(null)).toBe("—");
    expect(formatEcart(null, "jours")).toBe("—");
    expect(formatEcartPourcentage(null)).toBe("—");
  });

  it("affiche un taux en pourcentage avec une décimale", () => {
    expect(formatTaux(0.9)).toBe("90,0 %");
    expect(formatTaux(0.8529)).toBe("85,3 %");
    expect(formatTaux(0)).toBe("0,0 %");
    expect(formatTaux(1)).toBe("100,0 %");
  });

  it("affiche l'écart d'un taux en points", () => {
    expect(formatEcart(10, "taux")).toBe("+10,0 pts");
    expect(formatEcart(-50, "taux")).toBe("−50,0 pts");
    expect(formatEcart(0, "taux")).toBe("0,0 pts");
  });

  it("affiche l'écart en jours ou en nombre avec son signe", () => {
    expect(formatEcart(5, "jours")).toBe("+5");
    expect(formatEcart(-10, "jours")).toBe("−10");
    expect(formatEcart(0, "nombre")).toBe("0");
    expect(formatEcart(1.5, "jours")).toBe("+1,5");
  });

  it("affiche l'écart en pourcentage avec son signe", () => {
    expect(formatEcartPourcentage(25)).toBe("+25,0 %");
    expect(formatEcartPourcentage(-100)).toBe("−100,0 %");
    expect(formatEcartPourcentage(0)).toBe("0,0 %");
    expect(formatEcartPourcentage(11.11)).toBe("+11,1 %");
  });

  it("tronque les libellés trop longs en gardant la longueur maximale", () => {
    expect(tronquer("Télétravail")).toBe("Télétravail");
    const tronque = tronquer("Congé spécial pour événement familial", 10);
    expect(tronque).toBe("Congé spé…");
    expect(tronque).toHaveLength(10);
  });

  it("attribue une couleur distincte à cinq années", () => {
    const couleurs = [0, 1, 2, 3, 4].map(couleurAnnee);
    expect(new Set(couleurs).size).toBe(5);
    expect(couleurAnnee(5)).toBe(couleurAnnee(0));
  });

  it("nomme chaque groupe de métriques en français", () => {
    expect(Object.values(LIBELLES_GROUPE).every((libelle) => libelle !== "")).toBe(
      true,
    );
  });
});
