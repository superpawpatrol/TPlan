import { describe, expect, it } from "vitest";
import {
  anneesSansJoursFeries,
  periodeAnneesCompletes,
  type JoursFeries,
} from "@/lib/absences/duree";

// Données d'une année entière : des jours fériés existent hors de la période
// d'une absence courte (régression : une absence du 4 au 5 mai 2026, sans jour
// férié, était refusée comme si l'année n'avait pas de données).
const FERIES_2026: JoursFeries = new Map([
  ["2026-01-01", "1er janvier"],
  ["2026-05-01", "1er mai"],
  ["2026-12-25", "Noël"],
]);

describe("période étendue aux années entières", () => {
  it("couvre l'année civile d'une absence courte", () => {
    expect(
      periodeAnneesCompletes({ debut: "2026-05-04", fin: "2026-05-05" }),
    ).toEqual({ debut: "2026-01-01", fin: "2026-12-31" });
  });

  it("couvre les deux années d'une absence à cheval", () => {
    expect(
      periodeAnneesCompletes({ debut: "2026-12-31", fin: "2027-01-04" }),
    ).toEqual({ debut: "2026-01-01", fin: "2027-12-31" });
  });

  it("ne signale pas l'année d'une absence sans jour férié quand l'année a des données", () => {
    const periode = periodeAnneesCompletes({
      debut: "2026-06-08",
      fin: "2026-06-10",
    });
    expect(anneesSansJoursFeries(periode, FERIES_2026)).toEqual([]);
  });

  it("signale l'année sans aucune donnée, même pour une absence courte", () => {
    const periode = periodeAnneesCompletes({
      debut: "2030-03-15",
      fin: "2030-03-16",
    });
    expect(anneesSansJoursFeries(periode, FERIES_2026)).toEqual([2030]);
  });

  it("signale la seconde année d'une absence à cheval quand elle n'a pas de données", () => {
    const periode = periodeAnneesCompletes({
      debut: "2026-12-31",
      fin: "2027-01-04",
    });
    expect(anneesSansJoursFeries(periode, FERIES_2026)).toEqual([2027]);
  });
});
