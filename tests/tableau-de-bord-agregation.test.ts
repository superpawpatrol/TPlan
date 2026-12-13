import { describe, expect, it } from "vitest";
import type { FamilleAbsence } from "@/lib/absences/affichage";
import type { PortionDebut, PortionFin } from "@/lib/absences/duree";
import {
  calculerIndicateurs,
  estTeletravail,
  indicateursVides,
  joursOuvres,
  periodeAnnee,
  periodeEffective,
  sommerIndicateurs,
  tauxPresence,
  tauxTeletravail,
  type AbsenceDecompte,
  type EntreeCategorie,
  type Indicateurs,
  type PeriodeEffective,
} from "@/lib/tableau-de-bord/agregation";

// Jeux de données figés. Jours fériés retenus : 1er janvier 2026 (jeudi),
// 1er mai 2026 (vendredi), 25 décembre 2026 (vendredi), 1er janvier 2027
// (vendredi). 2026 compte 261 jours de semaine, donc 258 jours ouvrés.
const FERIES = new Map([
  ["2026-01-01", "Jour de l'an"],
  ["2026-05-01", "1er mai"],
  ["2026-12-25", "Noël"],
  ["2027-01-01", "Jour de l'an"],
]);

// Juin 2026 : du lundi 1er au mardi 30, 22 jours ouvrés.
const JUIN: PeriodeEffective = {
  debut: "2026-06-01",
  fin: "2026-06-30",
  incomplete: false,
};

function entree(
  categorieId: string,
  categorieNom: string,
  dateDebut: string,
  dateFin: string = dateDebut,
  portion: EntreeCategorie["portion"] = "JOURNEE",
  retenue = true,
): EntreeCategorie {
  return { categorieId, categorieNom, dateDebut, dateFin, portion, retenue };
}

function absence(
  typeNom: string,
  famille: FamilleAbsence,
  dateDebut: string,
  dateFin: string = dateDebut,
  portionDebut: PortionDebut = "JOURNEE",
  portionFin: PortionFin = "JOURNEE",
): AbsenceDecompte {
  return { typeNom, famille, dateDebut, dateFin, portionDebut, portionFin };
}

function calculer(
  periode: PeriodeEffective | null,
  entrees: EntreeCategorie[] = [],
  absences: AbsenceDecompte[] = [],
): Indicateurs {
  return calculerIndicateurs({
    periode,
    joursFeries: FERIES,
    entrees,
    absences,
  });
}

function joursDe(indicateurs: Indicateurs, nom: string): number | undefined {
  return indicateurs.categories.find((categorie) => categorie.nom === nom)
    ?.jours;
}

// Collaborateur A de juin 2026 : télétravail les 9 et 10 (le 10 est aussi un
// jour de congé), un déplacement le 16, une intervention non retenue le 17,
// congé du 10 au 12, matin d'arrêt maladie le 22, congé du 29 après-midi au 30.
const ENTREES_A = [
  entree("tt", "Télétravail", "2026-06-09", "2026-06-10"),
  entree("tt", "Télétravail", "2026-06-13", "2026-06-14"),
  entree("dep", "Déplacement", "2026-06-16"),
  entree("int", "Intervention", "2026-06-17", "2026-06-17", "JOURNEE", false),
];
const ABSENCES_A = [
  absence("Congé", "CONGE", "2026-06-10", "2026-06-12"),
  absence(
    "Arrêt maladie",
    "MALADIE",
    "2026-06-22",
    "2026-06-22",
    "JOURNEE",
    "MATIN",
  ),
  absence("Congé", "CONGE", "2026-06-29", "2026-06-30", "APRES_MIDI"),
];

describe("période de l'année", () => {
  it("une année passée est entière", () => {
    expect(periodeAnnee(2025, "2026-06-15")).toEqual({
      debut: "2025-01-01",
      fin: "2025-12-31",
      incomplete: false,
    });
  });

  it("l'année en cours s'arrête à la date du jour et est incomplète", () => {
    expect(periodeAnnee(2026, "2026-06-15")).toEqual({
      debut: "2026-01-01",
      fin: "2026-06-15",
      incomplete: true,
    });
  });

  it("le 31 décembre, l'année en cours est complète", () => {
    expect(periodeAnnee(2026, "2026-12-31")?.incomplete).toBe(false);
  });

  it("une année future n'a aucune période", () => {
    expect(periodeAnnee(2027, "2026-06-15")).toBeNull();
  });
});

describe("période effective d'un collaborateur", () => {
  it("un collaborateur présent toute l'année a l'année entière", () => {
    expect(periodeEffective(2025, "2020-01-01", null, "2026-06-15")).toEqual({
      debut: "2025-01-01",
      fin: "2025-12-31",
      incomplete: false,
    });
  });

  it("un collaborateur arrivé en cours d'année commence à sa date d'entrée", () => {
    expect(periodeEffective(2026, "2026-03-02", null, "2026-12-31")).toEqual({
      debut: "2026-03-02",
      fin: "2026-12-31",
      incomplete: true,
    });
  });

  it("un collaborateur parti en cours d'année finit à sa date de sortie", () => {
    expect(
      periodeEffective(2026, "2020-01-01", "2026-06-30", "2026-12-31"),
    ).toEqual({ debut: "2026-01-01", fin: "2026-06-30", incomplete: true });
  });

  it("l'année en cours est limitée à la date du jour", () => {
    expect(
      periodeEffective(2026, "2020-01-01", null, "2026-06-15")?.fin,
    ).toBe("2026-06-15");
  });

  it("un collaborateur arrivé après l'année ou parti avant n'a aucune période", () => {
    expect(periodeEffective(2026, "2027-02-01", null, "2027-03-01")).toBeNull();
    expect(
      periodeEffective(2026, "2020-01-01", "2025-12-31", "2026-06-15"),
    ).toBeNull();
  });

  it("un collaborateur arrivé le 1er janvier n'est pas incomplet", () => {
    expect(
      periodeEffective(2026, "2026-01-01", null, "2026-12-31")?.incomplete,
    ).toBe(false);
  });
});

describe("jours ouvrés", () => {
  it("exclut les week-ends et les jours fériés", () => {
    expect(
      joursOuvres({ debut: "2026-04-27", fin: "2026-05-03" }, FERIES),
    ).toEqual(["2026-04-27", "2026-04-28", "2026-04-29", "2026-04-30"]);
  });

  it("2026 compte 258 jours ouvrés avec trois jours fériés en semaine", () => {
    expect(
      joursOuvres({ debut: "2026-01-01", fin: "2026-12-31" }, FERIES),
    ).toHaveLength(258);
  });
});

describe("nom de la catégorie de télétravail", () => {
  it("ignore la casse, les accents et les espaces", () => {
    expect(estTeletravail("Télétravail")).toBe(true);
    expect(estTeletravail("TELETRAVAIL")).toBe(true);
    expect(estTeletravail("  télétravail ")).toBe(true);
    expect(estTeletravail("Déplacement")).toBe(false);
  });
});

describe("indicateurs d'un collaborateur", () => {
  const indicateurs = calculer(JUIN, ENTREES_A, ABSENCES_A);

  it("compte 22 jours ouvrés en juin 2026", () => {
    expect(indicateurs.joursOuvres).toBe(22);
  });

  it("compte les jours par catégorie sans les week-ends ni les entrées non retenues", () => {
    expect(indicateurs.categories).toEqual([
      { categorieId: "dep", nom: "Déplacement", jours: 1 },
      { categorieId: "tt", nom: "Télétravail", jours: 2 },
    ]);
    expect(joursDe(indicateurs, "Intervention")).toBeUndefined();
  });

  it("compte les jours d'absence, demi-journées comprises, par libellé", () => {
    expect(indicateurs.joursAbsence).toBe(5);
    expect(indicateurs.nombreAbsences).toBe(3);
    expect(indicateurs.absences).toEqual([
      { libelle: "Absent", jours: 0.5 },
      { libelle: "Congé", jours: 4.5 },
    ]);
  });

  it("présente le type maladie comme « Absent » (QO-013)", () => {
    const libelles = indicateurs.absences.map((ligne) => ligne.libelle);
    expect(libelles).not.toContain("Arrêt maladie");
  });

  it("taux de présence = jours ouvrés sans absence ÷ jours ouvrés", () => {
    expect(indicateurs.joursSansAbsence).toBe(17);
    expect(tauxPresence(indicateurs)).toBeCloseTo(17 / 22, 10);
  });

  it("ne compte pas le télétravail d'un jour d'absence", () => {
    expect(joursDe(indicateurs, "Télétravail")).toBe(2);
    expect(indicateurs.joursTeletravail).toBe(1);
  });

  it("taux de télétravail = jours de télétravail ÷ jours ouvrés sans absence", () => {
    expect(tauxTeletravail(indicateurs)).toBeCloseTo(1 / 17, 10);
  });
});

describe("demi-journées et doublons", () => {
  it("une demi-journée de catégorie vaut 0,5", () => {
    const matin = calculer(JUIN, [
      entree("ec", "Jour d'école", "2026-06-02", "2026-06-02", "MATIN"),
    ]);
    expect(joursDe(matin, "Jour d'école")).toBe(0.5);
  });

  it("un matin et un après-midi de la même catégorie font une journée", () => {
    const jour = calculer(JUIN, [
      entree("ec", "Jour d'école", "2026-06-02", "2026-06-02", "MATIN"),
      entree("ec", "Jour d'école", "2026-06-02", "2026-06-02", "APRES_MIDI"),
    ]);
    expect(joursDe(jour, "Jour d'école")).toBe(1);
  });

  it("deux entrées de même catégorie le même jour comptent une fois", () => {
    const jour = calculer(JUIN, [
      entree("ec", "Jour d'école", "2026-06-02"),
      entree("ec", "Jour d'école", "2026-06-02", "2026-06-03"),
    ]);
    expect(joursDe(jour, "Jour d'école")).toBe(2);
  });

  it("une demi-journée de télétravail avec une demi-journée d'absence l'autre moitié compte 0,5", () => {
    const resultat = calculer(
      JUIN,
      [entree("tt", "Télétravail", "2026-06-02")],
      [absence("Congé", "CONGE", "2026-06-02", "2026-06-02", "JOURNEE", "MATIN")],
    );
    expect(resultat.joursAbsence).toBe(0.5);
    expect(resultat.joursTeletravail).toBe(0.5);
    expect(resultat.joursSansAbsence).toBe(21.5);
  });
});

describe("week-ends, jours fériés et conflits", () => {
  it("exclut les week-ends et les jours fériés des jours par catégorie", () => {
    const avrilMai: PeriodeEffective = {
      debut: "2026-04-01",
      fin: "2026-05-31",
      incomplete: false,
    };
    const resultat = calculer(avrilMai, [
      entree("dep", "Déplacement", "2026-04-30", "2026-05-04"),
    ]);
    expect(joursDe(resultat, "Déplacement")).toBe(2);
  });

  it("un jour en conflit non arbitré compte dans chaque catégorie retenue", () => {
    const resultat = calculer(JUIN, [
      entree("dep", "Déplacement", "2026-06-03"),
      entree("int", "Intervention", "2026-06-03"),
    ]);
    expect(joursDe(resultat, "Déplacement")).toBe(1);
    expect(joursDe(resultat, "Intervention")).toBe(1);
  });

  it("un jour arbitré ne compte que dans la catégorie retenue", () => {
    const resultat = calculer(JUIN, [
      entree("dep", "Déplacement", "2026-06-03"),
      entree("int", "Intervention", "2026-06-03", "2026-06-03", "JOURNEE", false),
    ]);
    expect(joursDe(resultat, "Déplacement")).toBe(1);
    expect(joursDe(resultat, "Intervention")).toBeUndefined();
  });
});

describe("cas limites de période", () => {
  it("une absence à cheval sur deux années est répartie jour par jour", () => {
    const aCheval = absence("Congé", "CONGE", "2026-12-28", "2027-01-05");
    const annee2026 = calculer(
      { debut: "2026-01-01", fin: "2026-12-31", incomplete: false },
      [],
      [aCheval],
    );
    const janvier2027 = calculer(
      { debut: "2027-01-01", fin: "2027-01-31", incomplete: true },
      [],
      [aCheval],
    );
    expect(annee2026.joursOuvres).toBe(258);
    expect(annee2026.joursAbsence).toBe(4);
    expect(annee2026.joursSansAbsence).toBe(254);
    expect(janvier2027.joursOuvres).toBe(20);
    expect(janvier2027.joursAbsence).toBe(2);
    expect(janvier2027.joursSansAbsence).toBe(18);
  });

  it("un collaborateur arrivé le 2 mars 2026 compte 217 jours ouvrés et ignore ce qui précède", () => {
    const periode = periodeEffective(2026, "2026-03-02", null, "2026-12-31");
    const resultat = calculer(periode, [
      entree("tt", "Télétravail", "2026-02-10"),
      entree("dep", "Déplacement", "2026-02-27", "2026-03-03"),
    ]);
    expect(resultat.joursOuvres).toBe(217);
    expect(joursDe(resultat, "Télétravail")).toBeUndefined();
    expect(joursDe(resultat, "Déplacement")).toBe(2);
    expect(tauxPresence(resultat)).toBe(1);
  });

  it("ne compte pas une absence qui ne rencontre pas la période", () => {
    const resultat = calculer(JUIN, [], [
      absence("Congé", "CONGE", "2026-05-28", "2026-06-02"),
      absence("Congé", "CONGE", "2026-05-20", "2026-05-22"),
      absence("Congé", "CONGE", "2026-07-01", "2026-07-03"),
    ]);
    expect(resultat.nombreAbsences).toBe(1);
    expect(resultat.joursAbsence).toBe(2);
  });

  it("une période vide donne des indicateurs vides et des taux non calculables", () => {
    const resultat = calculer(null, ENTREES_A, ABSENCES_A);
    expect(resultat).toEqual(indicateursVides());
    expect(tauxPresence(resultat)).toBeNull();
    expect(tauxTeletravail(resultat)).toBeNull();
  });

  it("sans jour travaillé, la présence est nulle et le télétravail non calculable", () => {
    const resultat = calculer(
      { debut: "2026-06-08", fin: "2026-06-09", incomplete: true },
      [entree("tt", "Télétravail", "2026-06-08", "2026-06-09")],
      [absence("Congé", "CONGE", "2026-06-08", "2026-06-09")],
    );
    expect(resultat.joursOuvres).toBe(2);
    expect(resultat.joursSansAbsence).toBe(0);
    expect(tauxPresence(resultat)).toBe(0);
    expect(tauxTeletravail(resultat)).toBeNull();
  });

  it("sans catégorie de télétravail, le taux de télétravail vaut 0", () => {
    const resultat = calculer(JUIN, [entree("dep", "Déplacement", "2026-06-03")]);
    expect(resultat.joursTeletravail).toBe(0);
    expect(tauxTeletravail(resultat)).toBe(0);
  });
});

describe("indicateurs d'une équipe", () => {
  const a = calculer(JUIN, ENTREES_A, ABSENCES_A);
  const periodeB: PeriodeEffective = {
    debut: "2026-06-15",
    fin: "2026-06-30",
    incomplete: true,
  };
  const b = calculer(periodeB, [
    entree("tt", "Télétravail", "2026-06-16", "2026-06-18"),
  ]);
  const equipe = sommerIndicateurs([a, b]);

  it("additionne les jours ouvrés, absences et télétravail", () => {
    expect(b.joursOuvres).toBe(12);
    expect(equipe.joursOuvres).toBe(34);
    expect(equipe.joursAbsence).toBe(5);
    expect(equipe.joursSansAbsence).toBe(29);
    expect(equipe.nombreAbsences).toBe(3);
    expect(equipe.joursTeletravail).toBe(4);
  });

  it("les taux d'équipe sont calculés sur les sommes, pas par moyenne des taux", () => {
    expect(tauxPresence(equipe)).toBeCloseTo(29 / 34, 10);
    expect(tauxTeletravail(equipe)).toBeCloseTo(4 / 29, 10);
    const moyenne = ((tauxPresence(a) ?? 0) + (tauxPresence(b) ?? 0)) / 2;
    expect(Math.abs((tauxPresence(equipe) ?? 0) - moyenne)).toBeGreaterThan(
      0.01,
    );
  });

  it("fusionne les catégories et les absences des collaborateurs", () => {
    expect(equipe.categories).toEqual([
      { categorieId: "dep", nom: "Déplacement", jours: 1 },
      { categorieId: "tt", nom: "Télétravail", jours: 5 },
    ]);
    expect(equipe.absences).toEqual([
      { libelle: "Absent", jours: 0.5 },
      { libelle: "Congé", jours: 4.5 },
    ]);
  });

  it("une équipe sans membre a des indicateurs vides", () => {
    expect(sommerIndicateurs([])).toEqual(indicateursVides());
  });

  it("un membre sans jour ouvré ne pondère pas l'équipe", () => {
    const sansJour = calculer(null);
    expect(tauxPresence(sommerIndicateurs([a, sansJour]))).toBeCloseTo(
      17 / 22,
      10,
    );
  });
});
