import { describe, expect, it } from "vitest";
import {
  arbitrer,
  detecterConflits,
  entreesARouvrir,
  estActifSurPeriode,
  genererEntrees,
  resoudreJour,
  type AssignationSource,
  type CollaborateurCible,
  type EntreePlanning,
} from "@/lib/planning/assignations";

const ECOLE = "cat-jour-ecole";
const DEPLACEMENT = "cat-deplacement";
const TELETRAVAIL = "cat-teletravail";

function personne(
  id: string,
  departementId = "dep-operations",
  dateEntree = "2020-01-01",
  dateSortie: string | null = null,
): CollaborateurCible {
  return { id, departementId, dateEntree, dateSortie };
}

function assignation(
  partiel: Partial<AssignationSource> & Pick<AssignationSource, "cibleType">,
): AssignationSource {
  return {
    categorieId: ECOLE,
    cibleId: null,
    dateDebut: "2026-06-15",
    dateFin: "2026-06-15",
    ...partiel,
  };
}

function entree(
  id: string,
  collaborateurId: string,
  categorieId: string,
  dateDebut: string,
  dateFin: string,
  retenue = true,
): EntreePlanning {
  return { id, collaborateurId, categorieId, dateDebut, dateFin, retenue };
}

describe("assignation à un collaborateur (EXG-022)", () => {
  it("crée seulement l'entrée du collaborateur ciblé le 15 juin 2026", () => {
    const entrees = genererEntrees(
      assignation({ cibleType: "COLLABORATEUR", cibleId: "alice" }),
      [personne("alice"), personne("bruno"), personne("chloe")],
    );
    expect(entrees).toEqual([
      {
        collaborateurId: "alice",
        categorieId: ECOLE,
        dateDebut: "2026-06-15",
        dateFin: "2026-06-15",
      },
    ]);
  });

  it("ne crée rien si le collaborateur ciblé est inconnu", () => {
    expect(
      genererEntrees(
        assignation({ cibleType: "COLLABORATEUR", cibleId: "inconnu" }),
        [personne("alice")],
      ),
    ).toEqual([]);
  });
});

describe("assignation à un service (EXG-023)", () => {
  const operations = ["a", "b", "c", "d"].map((id) => personne(id, "dep-operations"));
  const finance = ["e", "f"].map((id) => personne(id, "dep-finance"));

  it("propage à 4 collaborateurs un déplacement le 16 juin 2026", () => {
    const entrees = genererEntrees(
      assignation({
        categorieId: DEPLACEMENT,
        cibleType: "DEPARTEMENT",
        cibleId: "dep-operations",
        dateDebut: "2026-06-16",
        dateFin: "2026-06-16",
      }),
      [...operations, ...finance],
    );
    expect(entrees).toHaveLength(4);
    expect(entrees.map((e) => e.collaborateurId).sort()).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
    for (const e of entrees) {
      expect(e).toMatchObject({
        categorieId: DEPLACEMENT,
        dateDebut: "2026-06-16",
        dateFin: "2026-06-16",
      });
    }
  });

  it("ne crée rien pour un service sans collaborateur", () => {
    expect(
      genererEntrees(
        assignation({ cibleType: "DEPARTEMENT", cibleId: "dep-vide" }),
        operations,
      ),
    ).toEqual([]);
  });
});

describe("assignation à toute l'entreprise (EXG-024)", () => {
  const actifs = Array.from({ length: 20 }, (_, i) =>
    personne(`actif-${i}`, i % 2 === 0 ? "dep-operations" : "dep-finance"),
  );

  it("propage à 20 collaborateurs actifs et ignore les autres", () => {
    const sortiAvant = personne("sorti", "dep-operations", "2020-01-01", "2026-06-01");
    const entreApres = personne("futur", "dep-operations", "2026-07-01");
    const entrees = genererEntrees(assignation({ cibleType: "ENTREPRISE" }), [
      ...actifs,
      sortiAvant,
      entreApres,
    ]);
    expect(entrees).toHaveLength(20);
    expect(entrees.some((e) => e.collaborateurId === "sorti")).toBe(false);
    expect(entrees.some((e) => e.collaborateurId === "futur")).toBe(false);
  });

  it("considère actif un collaborateur présent au moins un jour de la période", () => {
    expect(estActifSurPeriode(personne("x", "d", "2026-06-15", null), "2026-06-10", "2026-06-15")).toBe(true);
    expect(estActifSurPeriode(personne("x", "d", "2020-01-01", "2026-06-10"), "2026-06-10", "2026-06-20")).toBe(true);
    expect(estActifSurPeriode(personne("x", "d", "2026-06-16", null), "2026-06-10", "2026-06-15")).toBe(false);
    expect(estActifSurPeriode(personne("x", "d", "2020-01-01", "2026-06-09"), "2026-06-10", "2026-06-20")).toBe(false);
  });

  it("couvre toute la période par une seule entrée par collaborateur", () => {
    const entrees = genererEntrees(
      assignation({
        cibleType: "ENTREPRISE",
        dateDebut: "2026-06-15",
        dateFin: "2026-06-19",
      }),
      [personne("a")],
    );
    expect(entrees).toEqual([
      {
        collaborateurId: "a",
        categorieId: ECOLE,
        dateDebut: "2026-06-15",
        dateFin: "2026-06-19",
      },
    ]);
  });
});

describe("résolution des conflits (EXG-025, QO-014)", () => {
  const entreprise = entree("e1", "alice", DEPLACEMENT, "2026-06-16", "2026-06-16");
  const individuelle = entree("e2", "alice", ECOLE, "2026-06-16", "2026-06-16");

  it("n'affiche rien et ne signale rien un jour sans entrée", () => {
    expect(resoudreJour([entreprise], "2026-06-17")).toEqual({
      affichees: [],
      conflit: false,
    });
  });

  it("affiche une entrée seule sans conflit", () => {
    const resolution = resoudreJour([entreprise], "2026-06-16");
    expect(resolution.conflit).toBe(false);
    expect(resolution.affichees.map((e) => e.id)).toEqual(["e1"]);
  });

  it("signale un conflit entre une assignation entreprise et une assignation collaborateur le même jour", () => {
    const resolution = resoudreJour([entreprise, individuelle], "2026-06-16");
    expect(resolution.conflit).toBe(true);
    expect(resolution.affichees.map((e) => e.id).sort()).toEqual(["e1", "e2"]);
  });

  it("n'applique aucune priorité automatique : l'ordre d'arrivée est sans effet", () => {
    const a = resoudreJour([entreprise, individuelle], "2026-06-16");
    const b = resoudreJour([individuelle, entreprise], "2026-06-16");
    expect(b.affichees.map((e) => e.id)).toEqual(a.affichees.map((e) => e.id));
    expect(b.conflit).toBe(true);
  });

  it("n'affiche que l'assignation retenue par le manager", () => {
    const misesAJour = arbitrer([entreprise, individuelle], "e2");
    expect(misesAJour).toEqual([
      { id: "e2", retenue: true },
      { id: "e1", retenue: false },
    ]);
    const apres = [entreprise, individuelle].map((e) => ({
      ...e,
      retenue: misesAJour?.find((m) => m.id === e.id)?.retenue ?? e.retenue,
    }));
    const resolution = resoudreJour(apres, "2026-06-16");
    expect(resolution.conflit).toBe(false);
    expect(resolution.affichees.map((e) => e.id)).toEqual(["e2"]);
  });

  it("conserve l'entrée écartée sur les jours où aucune entrée retenue ne la recouvre", () => {
    const longue = entree("A", "alice", TELETRAVAIL, "2026-06-01", "2026-06-10");
    const courte = entree("B", "alice", ECOLE, "2026-06-05", "2026-06-06");
    const misesAJour = arbitrer([longue, courte], "B") ?? [];
    const apres = [longue, courte].map((e) => ({
      ...e,
      retenue: misesAJour.find((m) => m.id === e.id)?.retenue ?? e.retenue,
    }));
    expect(resoudreJour(apres, "2026-06-03").affichees.map((e) => e.id)).toEqual(["A"]);
    expect(resoudreJour(apres, "2026-06-05").affichees.map((e) => e.id)).toEqual(["B"]);
    expect(resoudreJour(apres, "2026-06-08").affichees.map((e) => e.id)).toEqual(["A"]);
    expect(detecterConflits(apres, "2026-06-01", "2026-06-10")).toEqual([]);
  });

  it("n'affecte pas les entrées d'un autre collaborateur lors de l'arbitrage", () => {
    const autre = entree("e3", "bruno", ECOLE, "2026-06-16", "2026-06-16");
    const misesAJour = arbitrer([entreprise, individuelle, autre], "e2") ?? [];
    expect(misesAJour.map((m) => m.id).sort()).toEqual(["e1", "e2"]);
  });

  it("refuse d'arbitrer une entrée inconnue", () => {
    expect(arbitrer([entreprise], "inconnue")).toBeNull();
  });

  it("ne considère pas deux entrées de même catégorie comme un conflit", () => {
    const doublon = entree("e4", "alice", DEPLACEMENT, "2026-06-16", "2026-06-18");
    const resolution = resoudreJour([entreprise, doublon], "2026-06-16");
    expect(resolution.conflit).toBe(false);
    expect(resolution.affichees).toHaveLength(1);
  });

  it("rouvre l'arbitrage quand une nouvelle entrée chevauche une entrée écartée", () => {
    const ecartee = entree("A", "alice", TELETRAVAIL, "2026-06-01", "2026-06-10", false);
    const retenue = entree("B", "alice", ECOLE, "2026-06-05", "2026-06-06");
    const nouvelle = { collaborateurId: "alice", dateDebut: "2026-06-08", dateFin: "2026-06-12" };
    expect(entreesARouvrir([ecartee, retenue], nouvelle)).toEqual(["A"]);
    expect(
      entreesARouvrir([ecartee], { ...nouvelle, collaborateurId: "bruno" }),
    ).toEqual([]);
    expect(
      entreesARouvrir([ecartee], { ...nouvelle, dateDebut: "2026-06-11" }),
    ).toEqual(["A"]);
    expect(
      entreesARouvrir([ecartee], { ...nouvelle, dateDebut: "2026-06-11", dateFin: "2026-06-11" }),
    ).toEqual([]);
  });

  it("regroupe les conflits par suite de jours consécutifs", () => {
    const a = entree("A", "alice", TELETRAVAIL, "2026-06-01", "2026-06-10");
    const b = entree("B", "alice", ECOLE, "2026-06-05", "2026-06-07");
    const c = entree("C", "alice", DEPLACEMENT, "2026-06-09", "2026-06-12");
    const conflits = detecterConflits([a, b, c], "2026-06-01", "2026-06-30");
    expect(conflits).toEqual([
      { collaborateurId: "alice", entreeIds: ["A", "B"], dateDebut: "2026-06-05", dateFin: "2026-06-07" },
      { collaborateurId: "alice", entreeIds: ["A", "C"], dateDebut: "2026-06-09", dateFin: "2026-06-10" },
    ]);
  });

  it("ne retient que les jours de la période demandée", () => {
    const a = entree("A", "alice", TELETRAVAIL, "2026-06-01", "2026-06-10");
    const b = entree("B", "alice", ECOLE, "2026-06-05", "2026-06-07");
    expect(detecterConflits([a, b], "2026-06-06", "2026-06-30")).toEqual([
      { collaborateurId: "alice", entreeIds: ["A", "B"], dateDebut: "2026-06-06", dateFin: "2026-06-07" },
    ]);
  });
});
