import {
  presenterAbsence,
  type FamilleAbsence,
} from "@/lib/absences/affichage";
import type {
  JoursFeries,
  PortionDebut,
  PortionFin,
} from "@/lib/absences/duree";
import { estWeekEnd, genererJours } from "@/lib/calendrier/dates";

// Agrégation des indicateurs du tableau de bord (EXG-026, EXG-027, QO-030).
// Fonctions pures, sans accès à la base : les données et les jours fériés sont
// fournis par l'appelant. Tout est compté en demi-journées (matin = 0,
// après-midi = 1) pour que les demi-journées se cumulent sans erreur.

export type PortionEntree = "JOURNEE" | "MATIN" | "APRES_MIDI";

export interface EntreeCategorie {
  categorieId: string;
  categorieNom: string;
  dateDebut: string;
  dateFin: string;
  portion: PortionEntree;
  retenue: boolean;
}

export interface AbsenceDecompte {
  typeNom: string;
  famille: FamilleAbsence;
  dateDebut: string;
  dateFin: string;
  portionDebut: PortionDebut;
  portionFin: PortionFin;
}

export interface Periode {
  debut: string;
  fin: string;
}

export interface PeriodeEffective extends Periode {
  // Vrai si la période est plus courte que l'année civile entière.
  incomplete: boolean;
}

export interface JoursCategorie {
  categorieId: string;
  nom: string;
  jours: number;
}

export interface JoursAbsence {
  libelle: string;
  jours: number;
}

export interface Indicateurs {
  joursOuvres: number;
  joursAbsence: number;
  joursSansAbsence: number;
  nombreAbsences: number;
  joursTeletravail: number;
  categories: JoursCategorie[];
  absences: JoursAbsence[];
}

export interface EntreeAgregation {
  periode: PeriodeEffective | null;
  joursFeries: JoursFeries;
  entrees: readonly EntreeCategorie[];
  absences: readonly AbsenceDecompte[];
}

// Période de l'année civile jusqu'à la date du jour : null pour une année
// future (QO-030, point 3).
export function periodeAnnee(
  annee: number,
  aujourdhui: string,
): PeriodeEffective | null {
  const debut = `${annee}-01-01`;
  const finAnnee = `${annee}-12-31`;
  if (aujourdhui < debut) {
    return null;
  }
  const fin = aujourdhui < finAnnee ? aujourdhui : finAnnee;
  return { debut, fin, incomplete: fin < finAnnee };
}

// Période effective d'un collaborateur : année civile, bornes d'entrée et de
// sortie incluses, et date du jour pour l'année en cours. Null s'il n'a aucun
// jour dans l'année.
export function periodeEffective(
  annee: number,
  dateEntree: string,
  dateSortie: string | null,
  aujourdhui: string,
): PeriodeEffective | null {
  const debutAnnee = `${annee}-01-01`;
  const finAnnee = `${annee}-12-31`;
  const debut = dateEntree > debutAnnee ? dateEntree : debutAnnee;
  let fin = finAnnee;
  if (dateSortie !== null && dateSortie < fin) {
    fin = dateSortie;
  }
  if (aujourdhui < fin) {
    fin = aujourdhui;
  }
  if (fin < debut) {
    return null;
  }
  return {
    debut,
    fin,
    incomplete: debut !== debutAnnee || fin !== finAnnee,
  };
}

// Jours ouvrés : lundi à vendredi hors jours fériés (glossaire, QO-030).
export function joursOuvres(
  periode: Periode,
  joursFeries: JoursFeries,
): string[] {
  return genererJours(periode.debut, periode.fin).filter(
    (date) => !estWeekEnd(date) && !joursFeries.has(date),
  );
}

// La catégorie de télétravail est identifiée par son nom, sans distinction
// de casse ni d'accent (QO-027, QO-030).
export function estTeletravail(nom: string): boolean {
  return (
    nom
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase() === "teletravail"
  );
}

type DemiJour = 0 | 1;

function cle(date: string, demi: DemiJour): string {
  return `${date}|${demi}`;
}

function demisEntree(portion: PortionEntree): readonly DemiJour[] {
  if (portion === "MATIN") {
    return [0];
  }
  return portion === "APRES_MIDI" ? [1] : [0, 1];
}

function demisAbsence(
  date: string,
  absence: AbsenceDecompte,
): readonly DemiJour[] {
  const debutApresMidi =
    date === absence.dateDebut && absence.portionDebut === "APRES_MIDI";
  const finMatin = date === absence.dateFin && absence.portionFin === "MATIN";
  if (debutApresMidi && finMatin) {
    return [];
  }
  if (debutApresMidi) {
    return [1];
  }
  return finMatin ? [0] : [0, 1];
}

function joursDansPeriode(
  debut: string,
  fin: string,
  periode: Periode,
  ouvres: ReadonlySet<string>,
): string[] {
  const d = debut > periode.debut ? debut : periode.debut;
  const f = fin < periode.fin ? fin : periode.fin;
  if (f < d) {
    return [];
  }
  return genererJours(d, f).filter((jour) => ouvres.has(jour));
}

function comparerNoms(a: string, b: string): number {
  return a.localeCompare(b, "fr");
}

export function indicateursVides(): Indicateurs {
  return {
    joursOuvres: 0,
    joursAbsence: 0,
    joursSansAbsence: 0,
    nombreAbsences: 0,
    joursTeletravail: 0,
    categories: [],
    absences: [],
  };
}

// Indicateurs d'un collaborateur sur sa période effective (QO-030).
export function calculerIndicateurs(entree: EntreeAgregation): Indicateurs {
  const { periode } = entree;
  if (periode === null) {
    return indicateursVides();
  }
  const ouvres = new Set(joursOuvres(periode, entree.joursFeries));

  const absentes = new Set<string>();
  const demisParLibelle = new Map<string, number>();
  let nombreAbsences = 0;
  for (const absence of entree.absences) {
    if (absence.dateFin >= periode.debut && absence.dateDebut <= periode.fin) {
      nombreAbsences += 1;
    }
    const libelle = presenterAbsence(absence.typeNom, absence.famille).libelle;
    for (const jour of joursDansPeriode(
      absence.dateDebut,
      absence.dateFin,
      periode,
      ouvres,
    )) {
      for (const demi of demisAbsence(jour, absence)) {
        const clef = cle(jour, demi);
        if (!absentes.has(clef)) {
          absentes.add(clef);
          demisParLibelle.set(libelle, (demisParLibelle.get(libelle) ?? 0) + 1);
        }
      }
    }
  }

  const parCategorie = new Map<string, { nom: string; demis: Set<string> }>();
  const teletravail = new Set<string>();
  for (const ligne of entree.entrees) {
    if (!ligne.retenue) {
      continue;
    }
    for (const jour of joursDansPeriode(
      ligne.dateDebut,
      ligne.dateFin,
      periode,
      ouvres,
    )) {
      for (const demi of demisEntree(ligne.portion)) {
        const clef = cle(jour, demi);
        const existante = parCategorie.get(ligne.categorieId);
        const courante = existante ?? {
          nom: ligne.categorieNom,
          demis: new Set<string>(),
        };
        courante.demis.add(clef);
        parCategorie.set(ligne.categorieId, courante);
        if (estTeletravail(ligne.categorieNom) && !absentes.has(clef)) {
          teletravail.add(clef);
        }
      }
    }
  }

  const categories: JoursCategorie[] = [...parCategorie.entries()]
    .map(([categorieId, valeur]) => ({
      categorieId,
      nom: valeur.nom,
      jours: valeur.demis.size / 2,
    }))
    .sort((a, b) => comparerNoms(a.nom, b.nom));
  const absences: JoursAbsence[] = [...demisParLibelle.entries()]
    .map(([libelle, demis]) => ({ libelle, jours: demis / 2 }))
    .sort((a, b) => comparerNoms(a.libelle, b.libelle));

  const joursAbsence = absentes.size / 2;
  return {
    joursOuvres: ouvres.size,
    joursAbsence,
    joursSansAbsence: ouvres.size - joursAbsence,
    nombreAbsences,
    joursTeletravail: teletravail.size / 2,
    categories,
    absences,
  };
}

// Indicateurs d'une équipe : somme des indicateurs de ses collaborateurs. Les
// taux se calculent ensuite sur les sommes, pas par moyenne des taux (QO-030).
export function sommerIndicateurs(
  liste: readonly Indicateurs[],
): Indicateurs {
  const total = indicateursVides();
  const categories = new Map<string, JoursCategorie>();
  const absences = new Map<string, number>();
  for (const indicateurs of liste) {
    total.joursOuvres += indicateurs.joursOuvres;
    total.joursAbsence += indicateurs.joursAbsence;
    total.joursSansAbsence += indicateurs.joursSansAbsence;
    total.nombreAbsences += indicateurs.nombreAbsences;
    total.joursTeletravail += indicateurs.joursTeletravail;
    for (const categorie of indicateurs.categories) {
      const existante = categories.get(categorie.categorieId);
      categories.set(categorie.categorieId, {
        ...categorie,
        jours: (existante?.jours ?? 0) + categorie.jours,
      });
    }
    for (const absence of indicateurs.absences) {
      absences.set(
        absence.libelle,
        (absences.get(absence.libelle) ?? 0) + absence.jours,
      );
    }
  }
  total.categories = [...categories.values()].sort((a, b) =>
    comparerNoms(a.nom, b.nom),
  );
  total.absences = [...absences.entries()]
    .map(([libelle, jours]) => ({ libelle, jours }))
    .sort((a, b) => comparerNoms(a.libelle, b.libelle));
  return total;
}

// Taux de présence = jours ouvrés sans absence ÷ jours ouvrés (QO-016). Null
// si la période n'a aucun jour ouvré.
export function tauxPresence(indicateurs: Indicateurs): number | null {
  return indicateurs.joursOuvres === 0
    ? null
    : indicateurs.joursSansAbsence / indicateurs.joursOuvres;
}

// Taux de télétravail = jours de télétravail ÷ jours ouvrés sans absence
// (QO-016). Null si tous les jours ouvrés sont des absences.
export function tauxTeletravail(indicateurs: Indicateurs): number | null {
  return indicateurs.joursSansAbsence === 0
    ? null
    : indicateurs.joursTeletravail / indicateurs.joursSansAbsence;
}
