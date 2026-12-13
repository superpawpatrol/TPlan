import { describe, expect, it } from "vitest";
import { codeHttpSante, construireReponseSante } from "@/lib/sante";

describe("construireReponseSante", () => {
  it("signale un état ok quand la base n'est pas vérifiée", () => {
    const reponse = construireReponseSante("non_verifiee");
    expect(reponse).toEqual({ statut: "ok", base: "non_verifiee" });
    expect(codeHttpSante(reponse)).toBe(200);
  });

  it("signale un état ok quand la base répond", () => {
    const reponse = construireReponseSante("ok");
    expect(reponse.statut).toBe("ok");
    expect(codeHttpSante(reponse)).toBe(200);
  });

  it("signale un état dégradé quand la base est indisponible", () => {
    const reponse = construireReponseSante("indisponible");
    expect(reponse.statut).toBe("degrade");
    expect(codeHttpSante(reponse)).toBe(503);
  });
});
