import { describe, expect, it } from "vitest";
import {
  anneeImputation,
  arrondir,
  calculerSolde,
  estPrise,
  totaliser,
  type AbsenceDecomptee,
} from "@/lib/soldes/calcul";

const AUJOURDHUI = "2026-06-15";

function absence(dateDebut: string, dureeCalculee: number): AbsenceDecomptee {
  return { dateDebut, dureeCalculee };
}

describe("calcul du solde (EXG-017)", () => {
  it("25 acquis, 2 de report, 10 pris et 3 planifiés : le solde vaut 14", () => {
    const solde = calculerSolde(
      { acquis: 25, report: 2 },
      [absence("2026-03-02", 10), absence("2026-09-07", 3)],
      2026,
      AUJOURDHUI,
    );
    expect(solde).toEqual({
      annee: 2026,
      acquis: 25,
      report: 2,
      pris: 10,
      planifie: 3,
      restant: 14,
      negatif: false,
    });
  });

  it("additionne plusieurs absences prises et plusieurs absences planifiées", () => {
    const solde = calculerSolde(
      { acquis: 25, report: 0 },
      [
        absence("2026-01-12", 5),
        absence("2026-04-20", 2.5),
        absence("2026-07-13", 4),
        absence("2026-12-21", 1.5),
      ],
      2026,
      AUJOURDHUI,
    );
    expect(solde.pris).toBe(7.5);
    expect(solde.planifie).toBe(5.5);
    expect(solde.restant).toBe(12);
  });

  it("sans absence, le solde est l'acquis plus le report", () => {
    const solde = calculerSolde({ acquis: 20, report: 3 }, [], 2026, AUJOURDHUI);
    expect(solde.pris).toBe(0);
    expect(solde.planifie).toBe(0);
    expect(solde.restant).toBe(23);
  });

  it("sans droits saisis, tout est à zéro et les absences rendent le solde négatif", () => {
    const solde = calculerSolde(
      { acquis: 0, report: 0 },
      [absence("2026-02-02", 2)],
      2026,
      AUJOURDHUI,
    );
    expect(solde.restant).toBe(-2);
    expect(solde.negatif).toBe(true);
  });

  it("affiche pris et planifié séparément, tous deux déduits du restant", () => {
    const prises = calculerSolde(
      { acquis: 10, report: 0 },
      [absence("2026-05-04", 4)],
      2026,
      AUJOURDHUI,
    );
    expect([prises.pris, prises.planifie, prises.restant]).toEqual([4, 0, 6]);
    const planifiees = calculerSolde(
      { acquis: 10, report: 0 },
      [absence("2026-08-03", 4)],
      2026,
      AUJOURDHUI,
    );
    expect([planifiees.pris, planifiees.planifie, planifiees.restant]).toEqual([
      0, 4, 6,
    ]);
  });
});

describe("solde négatif", () => {
  it("signale un solde négatif sans l'empêcher", () => {
    const solde = calculerSolde(
      { acquis: 5, report: 0 },
      [absence("2026-03-02", 7)],
      2026,
      AUJOURDHUI,
    );
    expect(solde.restant).toBe(-2);
    expect(solde.negatif).toBe(true);
  });

  it("devient négatif avec une absence planifiée qui dépasse les droits", () => {
    const solde = calculerSolde(
      { acquis: 5, report: 1 },
      [absence("2026-03-02", 4), absence("2026-11-02", 3)],
      2026,
      AUJOURDHUI,
    );
    expect(solde.restant).toBe(-1);
    expect(solde.negatif).toBe(true);
  });

  it("un solde à zéro n'est pas négatif", () => {
    const solde = calculerSolde(
      { acquis: 5, report: 0 },
      [absence("2026-03-02", 5)],
      2026,
      AUJOURDHUI,
    );
    expect(solde.restant).toBe(0);
    expect(solde.negatif).toBe(false);
  });

  it("totalise les soldes d'une équipe, un solde négatif compensant un solde positif", () => {
    const positif = calculerSolde(
      { acquis: 25, report: 0 },
      [absence("2026-03-02", 5)],
      2026,
      AUJOURDHUI,
    );
    const negatif = calculerSolde(
      { acquis: 3, report: 0 },
      [absence("2026-03-02", 5)],
      2026,
      AUJOURDHUI,
    );
    const total = totaliser([positif, negatif], 2026);
    expect(total).toEqual({
      annee: 2026,
      acquis: 28,
      report: 0,
      pris: 10,
      planifie: 0,
      restant: 18,
      negatif: false,
    });
  });
});

describe("classement pris ou planifié selon la date du jour", () => {
  it("une absence qui commence aujourd'hui est prise", () => {
    expect(estPrise("2026-06-15", AUJOURDHUI)).toBe(true);
  });

  it("une absence qui commence demain est planifiée", () => {
    expect(estPrise("2026-06-16", AUJOURDHUI)).toBe(false);
  });

  it("une absence en cours, commencée avant aujourd'hui, est prise en entier", () => {
    const solde = calculerSolde(
      { acquis: 25, report: 0 },
      [absence("2026-06-10", 6)],
      2026,
      AUJOURDHUI,
    );
    expect(solde.pris).toBe(6);
    expect(solde.planifie).toBe(0);
  });

  it("une absence planifiée devient prise quand la date du jour la rejoint", () => {
    const droits = { acquis: 25, report: 0 };
    const absences = [absence("2026-07-06", 5)];
    const avant = calculerSolde(droits, absences, 2026, "2026-07-05");
    const apres = calculerSolde(droits, absences, 2026, "2026-07-06");
    expect([avant.pris, avant.planifie]).toEqual([0, 5]);
    expect([apres.pris, apres.planifie]).toEqual([5, 0]);
    expect(avant.restant).toBe(apres.restant);
  });
});

describe("changement d'année", () => {
  const droits2026 = { acquis: 25, report: 0 };
  const droits2027 = { acquis: 25, report: 4 };
  const chevauchante = absence("2026-12-28", 5);

  it("imputait une absence à l'année civile de sa date de début", () => {
    expect(anneeImputation("2026-12-31")).toBe(2026);
    expect(anneeImputation("2027-01-01")).toBe(2027);
  });

  it("impute en entier à 2026 une absence du 28 décembre 2026 au 5 janvier 2027", () => {
    const solde2026 = calculerSolde(droits2026, [chevauchante], 2026, "2027-02-01");
    const solde2027 = calculerSolde(droits2027, [chevauchante], 2027, "2027-02-01");
    expect(solde2026.pris).toBe(5);
    expect(solde2026.restant).toBe(20);
    expect(solde2027.pris).toBe(0);
    expect(solde2027.restant).toBe(29);
  });

  it("sépare les absences du 31 décembre et du 1er janvier", () => {
    const absences = [absence("2026-12-31", 1), absence("2027-01-01", 1)];
    const solde2026 = calculerSolde(droits2026, absences, 2026, "2027-03-01");
    const solde2027 = calculerSolde(droits2027, absences, 2027, "2027-03-01");
    expect(solde2026.pris).toBe(1);
    expect(solde2027.pris).toBe(1);
  });

  it("ne reporte rien automatiquement : le report 2027 est une saisie", () => {
    const sansReport = calculerSolde(
      { acquis: 25, report: 0 },
      [],
      2027,
      "2027-01-10",
    );
    expect(sansReport.report).toBe(0);
    expect(sansReport.restant).toBe(25);
  });

  it("une absence planifiée en 2027 reste en 2027 quand la date du jour passe d'une année à l'autre", () => {
    const absences = [absence("2027-01-04", 3)];
    const finDecembre = calculerSolde(droits2027, absences, 2027, "2026-12-31");
    const janvier = calculerSolde(droits2027, absences, 2027, "2027-01-04");
    expect([finDecembre.pris, finDecembre.planifie]).toEqual([0, 3]);
    expect([janvier.pris, janvier.planifie]).toEqual([3, 0]);
  });

  it("ignore les absences des autres années", () => {
    const solde = calculerSolde(
      droits2026,
      [absence("2025-08-04", 10), absence("2027-08-02", 10)],
      2026,
      AUJOURDHUI,
    );
    expect(solde.pris).toBe(0);
    expect(solde.planifie).toBe(0);
    expect(solde.restant).toBe(25);
  });
});

describe("absence modifiée ou annulée", () => {
  // L'outil ne permet ni de modifier ni de supprimer une absence (QO-028,
  // point 8) : le solde est calculé à chaque affichage, il suit donc toute
  // modification ou suppression des données.
  const droits = { acquis: 25, report: 2 };
  const initiale = [absence("2026-03-02", 10), absence("2026-09-07", 3)];

  it("se recalcule quand la durée d'une absence prise est modifiée", () => {
    const avant = calculerSolde(droits, initiale, 2026, AUJOURDHUI);
    const modifiees = [absence("2026-03-02", 6), initiale[1]];
    const apres = calculerSolde(droits, modifiees, 2026, AUJOURDHUI);
    expect(avant.restant).toBe(14);
    expect(apres.pris).toBe(6);
    expect(apres.restant).toBe(18);
  });

  it("déplace une absence de pris à planifié quand sa date de début est repoussée", () => {
    const repoussees = [absence("2026-10-05", 10), initiale[1]];
    const solde = calculerSolde(droits, repoussees, 2026, AUJOURDHUI);
    expect([solde.pris, solde.planifie]).toEqual([0, 13]);
    expect(solde.restant).toBe(14);
  });

  it("déplace une absence d'une année à l'autre quand sa date de début change d'année", () => {
    const deplacees = [absence("2027-01-11", 10), initiale[1]];
    const solde2026 = calculerSolde(droits, deplacees, 2026, AUJOURDHUI);
    const solde2027 = calculerSolde(droits, deplacees, 2027, AUJOURDHUI);
    expect(solde2026.restant).toBe(24);
    expect(solde2027.planifie).toBe(10);
  });

  it("rend les jours quand une absence prise est annulée", () => {
    const annulee = [initiale[1]];
    const solde = calculerSolde(droits, annulee, 2026, AUJOURDHUI);
    expect(solde.pris).toBe(0);
    expect(solde.restant).toBe(24);
  });

  it("rend les jours quand une absence planifiée est annulée", () => {
    const annulee = [initiale[0]];
    const solde = calculerSolde(droits, annulee, 2026, AUJOURDHUI);
    expect(solde.planifie).toBe(0);
    expect(solde.restant).toBe(17);
  });

  it("retrouve acquis plus report quand toutes les absences sont annulées", () => {
    const solde = calculerSolde(droits, [], 2026, AUJOURDHUI);
    expect(solde.restant).toBe(27);
  });
});

describe("arrondi", () => {
  it("évite les écarts de virgule flottante", () => {
    expect(arrondir(0.1 + 0.2)).toBe(0.3);
    const solde = calculerSolde(
      { acquis: 10, report: 0 },
      [absence("2026-02-02", 0.1), absence("2026-02-09", 0.2)],
      2026,
      AUJOURDHUI,
    );
    expect(solde.pris).toBe(0.3);
    expect(solde.restant).toBe(9.7);
  });

  it("gère les demi-journées et les heures décimales", () => {
    const solde = calculerSolde(
      { acquis: 2.08, report: 0 },
      [absence("2026-02-02", 0.5), absence("2026-02-09", 1.75)],
      2026,
      AUJOURDHUI,
    );
    expect(solde.pris).toBe(2.25);
    expect(solde.restant).toBe(-0.17);
    expect(solde.negatif).toBe(true);
  });
});
