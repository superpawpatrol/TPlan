import { describe, expect, it } from "vitest";
import {
  anneesSansJoursFeries,
  calculerDuree,
  chevauche,
  estJourCompte,
  nombreJoursPeriode,
  type EntreeDuree,
  type JoursFeries,
  type PlageAbsence,
} from "@/lib/absences/duree";

const FERIES: JoursFeries = new Map([
  ["2026-01-01", "1er janvier"],
  ["2026-04-06", "Lundi de Pâques"],
  ["2026-05-01", "1er mai"],
  ["2026-05-08", "8 mai"],
  ["2026-05-14", "Ascension"],
  ["2026-05-25", "Lundi de Pentecôte"],
  ["2026-07-14", "14 juillet"],
  ["2026-08-15", "Assomption"],
  ["2026-11-01", "Toussaint"],
  ["2026-11-11", "11 novembre"],
  ["2026-12-25", "Noël"],
  ["2027-01-01", "1er janvier"],
]);

function absence(
  dateDebut: string,
  dateFin: string,
  extra: Partial<EntreeDuree> = {},
): EntreeDuree {
  return {
    dateDebut,
    dateFin,
    portionDebut: "JOURNEE",
    portionFin: "JOURNEE",
    unite: "JOURS_OUVRES",
    heuresParJour: 7,
    joursFeries: FERIES,
    ...extra,
  };
}

function ouvres(dateDebut: string, dateFin: string): number {
  return calculerDuree(absence(dateDebut, dateFin, { unite: "JOURS_OUVRES" }));
}

function ouvrables(dateDebut: string, dateFin: string): number {
  return calculerDuree(
    absence(dateDebut, dateFin, { unite: "JOURS_OUVRABLES" }),
  );
}

function heures(
  dateDebut: string,
  dateFin: string,
  extra: Partial<EntreeDuree> = {},
): number {
  return calculerDuree(absence(dateDebut, dateFin, { unite: "HEURES", ...extra }));
}

describe("durée d'une absence : jours ouvrés et ouvrables (EXG-012, EXG-013)", () => {
  it("du jeudi 30 avril au lundi 4 mai 2026 : 2 jours ouvrés (le 1er mai est férié)", () => {
    expect(ouvres("2026-04-30", "2026-05-04")).toBe(2);
  });

  it("du jeudi 30 avril au lundi 4 mai 2026 : 3 jours ouvrables (30 avril, 2 mai, 4 mai)", () => {
    expect(ouvrables("2026-04-30", "2026-05-04")).toBe(3);
  });

  it("une semaine entière du 8 au 14 juin 2026 : 5 jours ouvrés contre 6 ouvrables", () => {
    expect(ouvres("2026-06-08", "2026-06-14")).toBe(5);
    expect(ouvrables("2026-06-08", "2026-06-14")).toBe(6);
  });

  it("un seul jour ouvré dure 1 jour dans les deux unités", () => {
    expect(ouvres("2026-06-10", "2026-06-10")).toBe(1);
    expect(ouvrables("2026-06-10", "2026-06-10")).toBe(1);
  });
});

describe("durée d'une absence : période sur un jour férié", () => {
  it("le 1er mai 2026 seul : 0 dans toutes les unités", () => {
    expect(ouvres("2026-05-01", "2026-05-01")).toBe(0);
    expect(ouvrables("2026-05-01", "2026-05-01")).toBe(0);
    expect(heures("2026-05-01", "2026-05-01")).toBe(0);
  });

  it("le lundi de Pentecôte 25 mai 2026 est exclu comme les autres fériés", () => {
    expect(ouvres("2026-05-25", "2026-05-26")).toBe(1);
    expect(ouvrables("2026-05-23", "2026-05-26")).toBe(2);
  });

  it("un férié tombant un samedi n'est pas compté en jours ouvrables (15 août 2026)", () => {
    expect(ouvres("2026-08-14", "2026-08-16")).toBe(1);
    expect(ouvrables("2026-08-14", "2026-08-16")).toBe(1);
  });

  it("un férié tombant un dimanche ne change rien (1er novembre 2026)", () => {
    expect(ouvres("2026-11-01", "2026-11-01")).toBe(0);
    expect(ouvrables("2026-11-01", "2026-11-01")).toBe(0);
  });
});

describe("durée d'une absence : période sur un week-end", () => {
  it("samedi 2 et dimanche 3 mai 2026 : 0 jour ouvré et 1 jour ouvrable", () => {
    expect(ouvres("2026-05-02", "2026-05-03")).toBe(0);
    expect(ouvrables("2026-05-02", "2026-05-03")).toBe(1);
  });

  it("un dimanche seul n'est jamais compté", () => {
    expect(ouvres("2026-06-14", "2026-06-14")).toBe(0);
    expect(ouvrables("2026-06-14", "2026-06-14")).toBe(0);
  });

  it("un week-end en heures : 0 heure", () => {
    expect(heures("2026-05-02", "2026-05-03")).toBe(0);
  });
});

describe("durée d'une absence : périodes à cheval", () => {
  it("sur deux mois : du vendredi 29 mai au mardi 2 juin 2026", () => {
    expect(ouvres("2026-05-29", "2026-06-02")).toBe(3);
    expect(ouvrables("2026-05-29", "2026-06-02")).toBe(4);
  });

  it("sur deux années : du jeudi 31 décembre 2026 au lundi 4 janvier 2027", () => {
    expect(ouvres("2026-12-31", "2027-01-04")).toBe(2);
    expect(ouvrables("2026-12-31", "2027-01-04")).toBe(3);
  });

  it("sur deux années en heures : 14 heures", () => {
    expect(heures("2026-12-31", "2027-01-04")).toBe(14);
  });
});

describe("durée d'une absence : heures (EXG-012)", () => {
  it("du 30 avril au 4 mai 2026 : 2 jours ouvrés × 7 heures = 14 heures", () => {
    expect(heures("2026-04-30", "2026-05-04")).toBe(14);
  });

  it("utilise les heures par jour du collaborateur", () => {
    expect(heures("2026-04-30", "2026-05-04", { heuresParJour: 7.5 })).toBe(15);
    expect(heures("2026-04-30", "2026-05-04", { heuresParJour: 8 })).toBe(16);
  });

  it("ne compte pas le samedi, même si l'unité est l'heure", () => {
    expect(heures("2026-05-02", "2026-05-02")).toBe(0);
  });

  it("arrondit à deux décimales : 3 jours × 7,33 heures = 21,99", () => {
    expect(heures("2026-05-04", "2026-05-06", { heuresParJour: 7.33 })).toBe(21.99);
  });
});

describe("durée d'une absence : demi-journées (QO-007)", () => {
  it("commencer l'après-midi du premier jour retire une demi-journée", () => {
    expect(
      calculerDuree(
        absence("2026-05-04", "2026-05-05", { portionDebut: "APRES_MIDI" }),
      ),
    ).toBe(1.5);
  });

  it("finir le matin du dernier jour retire une demi-journée", () => {
    expect(
      calculerDuree(
        absence("2026-05-04", "2026-05-05", { portionFin: "MATIN" }),
      ),
    ).toBe(1.5);
  });

  it("les deux demi-journées se cumulent", () => {
    expect(
      calculerDuree(
        absence("2026-05-04", "2026-05-05", {
          portionDebut: "APRES_MIDI",
          portionFin: "MATIN",
        }),
      ),
    ).toBe(1);
  });

  it("un matin seul ou un après-midi seul vaut 0,5 jour", () => {
    expect(
      calculerDuree(absence("2026-05-04", "2026-05-04", { portionFin: "MATIN" })),
    ).toBe(0.5);
    expect(
      calculerDuree(
        absence("2026-05-04", "2026-05-04", { portionDebut: "APRES_MIDI" }),
      ),
    ).toBe(0.5);
  });

  it("une demi-journée vaut la moitié des heures par jour", () => {
    expect(
      heures("2026-05-04", "2026-05-04", { portionFin: "MATIN" }),
    ).toBe(3.5);
  });

  it("une demi-journée sur un jour non compté ne change rien", () => {
    expect(
      calculerDuree(
        absence("2026-05-01", "2026-05-01", { portionDebut: "APRES_MIDI" }),
      ),
    ).toBe(0);
    expect(
      calculerDuree(
        absence("2026-05-02", "2026-05-04", {
          unite: "JOURS_OUVRABLES",
          portionDebut: "APRES_MIDI",
        }),
      ),
    ).toBe(1.5);
  });
});

describe("jour compté", () => {
  it("l'unité heures suit les jours ouvrés", () => {
    expect(estJourCompte("2026-05-02", "HEURES", FERIES)).toBe(false);
    expect(estJourCompte("2026-05-04", "HEURES", FERIES)).toBe(true);
  });

  it("le samedi compte seulement en jours ouvrables", () => {
    expect(estJourCompte("2026-05-02", "JOURS_OUVRES", FERIES)).toBe(false);
    expect(estJourCompte("2026-05-02", "JOURS_OUVRABLES", FERIES)).toBe(true);
  });

  it("refuse une période inversée", () => {
    expect(() => ouvres("2026-05-04", "2026-05-01")).toThrow(RangeError);
  });
});

describe("chevauchement de deux absences (EXG-014)", () => {
  function plage(
    dateDebut: string,
    dateFin: string,
    extra: Partial<PlageAbsence> = {},
  ): PlageAbsence {
    return {
      dateDebut,
      dateFin,
      portionDebut: "JOURNEE",
      portionFin: "JOURNEE",
      ...extra,
    };
  }

  it("du 8 au 10 juin et du 10 au 12 juin 2026 : chevauchement", () => {
    expect(chevauche(plage("2026-06-08", "2026-06-10"), plage("2026-06-10", "2026-06-12"))).toBe(true);
    expect(chevauche(plage("2026-06-10", "2026-06-12"), plage("2026-06-08", "2026-06-10"))).toBe(true);
  });

  it("du 8 au 10 juin et du 11 au 12 juin 2026 : pas de chevauchement", () => {
    expect(chevauche(plage("2026-06-08", "2026-06-10"), plage("2026-06-11", "2026-06-12"))).toBe(false);
  });

  it("une absence contenue dans une autre chevauche", () => {
    expect(chevauche(plage("2026-06-01", "2026-06-30"), plage("2026-06-10", "2026-06-10"))).toBe(true);
  });

  it("matin puis après-midi du même jour : pas de chevauchement", () => {
    const matin = plage("2026-06-10", "2026-06-10", { portionFin: "MATIN" });
    const apresMidi = plage("2026-06-10", "2026-06-10", { portionDebut: "APRES_MIDI" });
    expect(chevauche(matin, apresMidi)).toBe(false);
    expect(chevauche(apresMidi, matin)).toBe(false);
  });

  it("une journée entière chevauche un matin du même jour", () => {
    const journee = plage("2026-06-10", "2026-06-10");
    const matin = plage("2026-06-10", "2026-06-10", { portionFin: "MATIN" });
    expect(chevauche(journee, matin)).toBe(true);
  });

  it("une absence finissant le matin du 10 et une autre commençant l'après-midi du 10 se suivent", () => {
    const premiere = plage("2026-06-08", "2026-06-10", { portionFin: "MATIN" });
    const seconde = plage("2026-06-10", "2026-06-12", { portionDebut: "APRES_MIDI" });
    expect(chevauche(premiere, seconde)).toBe(false);
  });
});

describe("période et jours fériés disponibles", () => {
  it("compte les jours calendaires, bornes incluses, années bissextiles comprises", () => {
    expect(nombreJoursPeriode("2026-01-01", "2026-12-31")).toBe(365);
    expect(nombreJoursPeriode("2028-01-01", "2028-12-31")).toBe(366);
    expect(nombreJoursPeriode("2026-06-10", "2026-06-10")).toBe(1);
  });

  it("signale les années sans aucun jour férié connu", () => {
    const periode = { debut: "2026-12-31", fin: "2027-01-04" };
    expect(anneesSansJoursFeries(periode, FERIES)).toEqual([]);
    expect(
      anneesSansJoursFeries(periode, new Map([["2026-12-25", "Noël"]])),
    ).toEqual([2027]);
    expect(anneesSansJoursFeries(periode, new Map())).toEqual([2026, 2027]);
  });
});
