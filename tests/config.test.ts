import { describe, expect, it } from "vitest";
import { ErreurConfiguration, lirePort, lireUrlBase } from "@/lib/config";

describe("lireUrlBase", () => {
  it("retourne une URL PostgreSQL valide", () => {
    const url = "postgres://u:p@hote:5432/base";
    expect(lireUrlBase({ DATABASE_URL: url })).toBe(url);
  });

  it("accepte le protocole postgresql", () => {
    const url = "postgresql://u:p@hote:5432/base";
    expect(lireUrlBase({ DATABASE_URL: url })).toBe(url);
  });

  it("refuse une variable absente ou vide", () => {
    expect(() => lireUrlBase({})).toThrow(ErreurConfiguration);
    expect(() => lireUrlBase({ DATABASE_URL: "  " })).toThrow(
      ErreurConfiguration,
    );
  });

  it("refuse une valeur qui n'est pas une URL", () => {
    expect(() => lireUrlBase({ DATABASE_URL: "pas une url" })).toThrow(
      ErreurConfiguration,
    );
  });

  it("refuse un protocole autre que PostgreSQL", () => {
    expect(() => lireUrlBase({ DATABASE_URL: "http://exemple.fr" })).toThrow(
      ErreurConfiguration,
    );
  });

  it("n'expose pas la valeur dans le message d'erreur", () => {
    expect(() => lireUrlBase({ DATABASE_URL: "http://u:secret@h" })).toThrow(
      /protocole/,
    );
    try {
      lireUrlBase({ DATABASE_URL: "http://u:secret@h" });
    } catch (erreur) {
      expect(String(erreur)).not.toContain("secret");
    }
  });
});

describe("lirePort", () => {
  it("retourne 3000 par défaut", () => {
    expect(lirePort({})).toBe(3000);
  });

  it("lit un port valide", () => {
    expect(lirePort({ PORT: "8080" })).toBe(8080);
  });

  it("refuse un port invalide", () => {
    for (const valeur of ["abc", "0", "70000", "3000.5"]) {
      expect(() => lirePort({ PORT: valeur })).toThrow(ErreurConfiguration);
    }
  });
});
