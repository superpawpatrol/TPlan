import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

interface Departement {
  cle: string;
  nom: string;
  couleur: string;
}

interface Equipe extends Departement {
  departement: string;
}

interface Personne {
  cle: string;
  nom: string;
  email: string;
  equipe: string;
  role: string;
  dateEntree: string;
  dateSortie: string | null;
  zone: string;
  manager: string | null;
}

interface Assignation {
  categorie: string;
  cible: string;
  ref: string | null;
  dateDebut: string;
  dateFin: string;
}

interface Absence {
  collaborateur: string;
  type: string;
  dateDebut: string;
  dateFin: string;
  portionDebut?: string;
  portionFin?: string;
}

interface Droit {
  collaborateur: string;
  type: string;
  annee: number;
  acquis: number;
  report: number;
}

interface Donnees {
  zoneParDefaut: string;
  departements: Departement[];
  equipes: Equipe[];
  collaborateurs: Personne[];
  assignations: Assignation[];
  absences: Absence[];
  droits: Droit[];
}

const donnees: Donnees = JSON.parse(
  readFileSync(join(process.cwd(), "scripts", "demo-donnees.json"), "utf8"),
);

const CATEGORIES = ["Déplacement", "Intervention", "Jour d'école", "Télétravail"];
const TYPES = ["Arrêt maladie", "Congé", "Congé parental", "Congé spécial"];
const ROLES = ["COLLABORATEUR", "MANAGER", "ADMINISTRATEUR"];
const DEBUT = "2026-01-01";
const FIN = "2027-12-31";

function estDateIso(valeur: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(valeur) &&
    new Date(`${valeur}T00:00:00Z`).toISOString().slice(0, 10) === valeur
  );
}

function nombreJours(debut: string, fin: string): number {
  const ecart =
    Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`);
  return Math.round(ecart / 86_400_000) + 1;
}

const cles = (liste: { cle: string }[]) => liste.map((element) => element.cle);

describe("jeu de données de démonstration : données fictives", () => {
  it("n'utilise que des noms fictifs et des adresses en .invalid", () => {
    for (const personne of donnees.collaborateurs) {
      expect(personne.nom.endsWith(" Démo"), personne.nom).toBe(true);
      expect(personne.email, personne.nom).toMatch(/^[a-z.]+@demo\.invalid$/);
    }
  });

  it("n'a pas d'adresse e-mail ni de clé en double", () => {
    const emails = donnees.collaborateurs.map((p) => p.email.toLowerCase());
    expect(new Set(emails).size).toBe(emails.length);
    for (const liste of [
      donnees.departements,
      donnees.equipes,
      donnees.collaborateurs,
    ]) {
      expect(new Set(cles(liste)).size).toBe(liste.length);
    }
  });
});

describe("jeu de données de démonstration : cohérence", () => {
  it("référence uniquement des départements, équipes et collaborateurs existants", () => {
    const departements = new Set(cles(donnees.departements));
    const equipes = new Set(cles(donnees.equipes));
    const personnes = new Set(cles(donnees.collaborateurs));
    for (const equipe of donnees.equipes) {
      expect(departements.has(equipe.departement)).toBe(true);
    }
    for (const personne of donnees.collaborateurs) {
      expect(equipes.has(personne.equipe)).toBe(true);
      if (personne.manager !== null) {
        expect(personnes.has(personne.manager)).toBe(true);
      }
    }
    for (const assignation of donnees.assignations) {
      if (assignation.cible === "COLLABORATEUR") {
        expect(personnes.has(assignation.ref ?? "")).toBe(true);
      } else if (assignation.cible === "DEPARTEMENT") {
        expect(departements.has(assignation.ref ?? "")).toBe(true);
      } else {
        expect(assignation.cible).toBe("ENTREPRISE");
        expect(assignation.ref).toBeNull();
      }
    }
    for (const element of [...donnees.absences, ...donnees.droits]) {
      expect(personnes.has(element.collaborateur)).toBe(true);
    }
  });

  it("crée un manager avant ses collaborateurs (ordre de chargement)", () => {
    const vus = new Set<string>();
    for (const personne of donnees.collaborateurs) {
      if (personne.manager !== null) {
        expect(vus.has(personne.manager), personne.cle).toBe(true);
      }
      vus.add(personne.cle);
    }
  });

  it("n'utilise que les catégories et types d'absence initiaux", () => {
    for (const assignation of donnees.assignations) {
      expect(CATEGORIES).toContain(assignation.categorie);
    }
    for (const absence of donnees.absences) {
      expect(TYPES).toContain(absence.type);
    }
  });

  it("ne saisit des droits que pour le type qui débite le solde, une fois par année", () => {
    const vus = new Set<string>();
    for (const droit of donnees.droits) {
      expect(droit.type).toBe("Congé");
      const cle = `${droit.collaborateur}|${droit.type}|${droit.annee}`;
      expect(vus.has(cle), cle).toBe(false);
      vus.add(cle);
      expect(droit.acquis).toBeGreaterThanOrEqual(0);
      expect(droit.report).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("jeu de données de démonstration : valeurs valides", () => {
  it("respecte les formats de l'API (rôle, zone, couleur, dates)", () => {
    expect(["A", "B", "C"]).toContain(donnees.zoneParDefaut);
    for (const element of [...donnees.departements, ...donnees.equipes]) {
      expect(element.couleur).toMatch(/^#[0-9A-F]{6}$/);
    }
    for (const personne of donnees.collaborateurs) {
      expect(ROLES).toContain(personne.role);
      expect(["A", "B", "C"]).toContain(personne.zone);
      expect(estDateIso(personne.dateEntree)).toBe(true);
      if (personne.dateSortie !== null) {
        expect(estDateIso(personne.dateSortie)).toBe(true);
        expect(personne.dateSortie >= personne.dateEntree).toBe(true);
      }
    }
  });

  it("reste sur 2026 et 2027, années dont les jours fériés sont chargés", () => {
    for (const element of [...donnees.assignations, ...donnees.absences]) {
      for (const date of [element.dateDebut, element.dateFin]) {
        expect(estDateIso(date)).toBe(true);
        expect(date >= DEBUT && date <= FIN).toBe(true);
      }
      expect(element.dateFin >= element.dateDebut).toBe(true);
    }
    for (const droit of donnees.droits) {
      expect([2026, 2027]).toContain(droit.annee);
    }
  });

  it("ne dépasse pas 366 jours par absence", () => {
    for (const absence of donnees.absences) {
      expect(nombreJours(absence.dateDebut, absence.dateFin)).toBeLessThanOrEqual(
        366,
      );
    }
  });

  it("ne contient aucun chevauchement d'absences pour un même collaborateur", () => {
    for (const cle of cles(donnees.collaborateurs)) {
      const plages = donnees.absences
        .filter((absence) => absence.collaborateur === cle)
        .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
      for (let index = 1; index < plages.length; index += 1) {
        expect(plages[index].dateDebut > plages[index - 1].dateFin, cle).toBe(
          true,
        );
      }
    }
  });
});
