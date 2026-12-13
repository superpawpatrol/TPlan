const MOTIF_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const FUSEAU_FRANCE = "Europe/Paris";
const MAX_JOURS = 3660;

function deuxChiffres(valeur: number): string {
  return String(valeur).padStart(2, "0");
}

export function estDateIso(valeur: string): boolean {
  const correspondance = MOTIF_ISO.exec(valeur);
  if (!correspondance) {
    return false;
  }
  const annee = Number(correspondance[1]);
  const mois = Number(correspondance[2]);
  const jour = Number(correspondance[3]);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  return (
    date.getUTCFullYear() === annee &&
    date.getUTCMonth() === mois - 1 &&
    date.getUTCDate() === jour
  );
}

function versDate(iso: string): Date {
  if (!estDateIso(iso)) {
    throw new RangeError(`Date invalide : ${iso}`);
  }
  const [annee, mois, jour] = iso.split("-").map(Number);
  return new Date(Date.UTC(annee, mois - 1, jour));
}

function formaterIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function anneeDe(iso: string): number {
  return Number(iso.slice(0, 4));
}

export function estBissextile(annee: number): boolean {
  return (annee % 4 === 0 && annee % 100 !== 0) || annee % 400 === 0;
}

// mois de 1 à 12.
export function joursDansMois(annee: number, mois: number): number {
  return new Date(Date.UTC(annee, mois, 0)).getUTCDate();
}

export function ajouterJours(iso: string, nombre: number): string {
  const date = versDate(iso);
  date.setUTCDate(date.getUTCDate() + nombre);
  return formaterIso(date);
}

// 1 = lundi … 7 = dimanche.
export function jourDeSemaine(iso: string): number {
  const jour = versDate(iso).getUTCDay();
  return jour === 0 ? 7 : jour;
}

export function estWeekEnd(iso: string): boolean {
  return jourDeSemaine(iso) >= 6;
}

export function genererJours(debut: string, fin: string): string[] {
  if (fin < debut) {
    throw new RangeError(`Période invalide : ${debut} → ${fin}`);
  }
  const jours: string[] = [];
  let courant = debut;
  while (courant <= fin) {
    jours.push(courant);
    if (jours.length > MAX_JOURS) {
      throw new RangeError("Période trop longue.");
    }
    courant = ajouterJours(courant, 1);
  }
  return jours;
}

export function debutDeSemaine(iso: string): string {
  return ajouterJours(iso, 1 - jourDeSemaine(iso));
}

export function finDeSemaine(iso: string): string {
  return ajouterJours(debutDeSemaine(iso), 6);
}

export function debutDeMois(iso: string): string {
  versDate(iso);
  return `${iso.slice(0, 7)}-01`;
}

export function finDeMois(iso: string): string {
  versDate(iso);
  const annee = anneeDe(iso);
  const mois = Number(iso.slice(5, 7));
  return `${iso.slice(0, 7)}-${deuxChiffres(joursDansMois(annee, mois))}`;
}

// Convertit un instant (par exemple "2026-10-16T22:00:00+00:00") en date
// locale France (Europe/Paris), comme dans la source du calendrier scolaire.
export function dateParisDepuisInstant(instant: string): string {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Instant invalide : ${instant}`);
  }
  const parties = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSEAU_FRANCE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const valeur = (type: string) =>
    parties.find((partie) => partie.type === type)?.value ?? "";
  return `${valeur("year")}-${valeur("month")}-${valeur("day")}`;
}

export function aujourdhuiParis(maintenant: Date = new Date()): string {
  return dateParisDepuisInstant(maintenant.toISOString());
}
