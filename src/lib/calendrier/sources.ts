import type { ConfigurationSources } from "@/lib/config";
import { anneeDe, dateParisDepuisInstant, estDateIso } from "./dates";
import type { JourFerieSource, VacancesSource, ZoneScolaire } from "./types";

export class ErreurSource extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErreurSource";
  }
}

export const NOMBRE_JOURS_FERIES_METROPOLE = 11;
export const DELAI_SOURCE_MS = 8000;

const TAILLE_PAGE = 100;
const LIMITE_DECALAGE = 10000;
const POPULATIONS_RETENUES = new Set(["-", "Élèves"]);
const ZONES: Readonly<Record<string, ZoneScolaire>> = {
  "Zone A": "A",
  "Zone B": "B",
  "Zone C": "C",
};

export function messageErreur(erreur: unknown): string {
  return erreur instanceof ErreurSource
    ? erreur.message
    : "erreur interne lors de l'enregistrement";
}

export function urlJoursFeries(
  config: ConfigurationSources,
  annee: number,
): string {
  const base = config.urlJoursFeries.replace(/\/+$/, "");
  return `${base}/metropole/${annee}.json`;
}

export function urlVacances(
  config: ConfigurationSources,
  anneeScolaire: string,
  decalage: number,
): string {
  const filtre = `zones in ("Zone A","Zone B","Zone C") and annee_scolaire="${anneeScolaire}"`;
  return (
    `${config.urlCalendrierScolaire}?limit=${TAILLE_PAGE}&offset=${decalage}` +
    `&where=${encodeURIComponent(filtre)}&order_by=start_date`
  );
}

async function lireJson(
  url: string,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  const hote = new URL(url).host;
  let reponse: Response;
  try {
    reponse = await fetchImpl(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(DELAI_SOURCE_MS),
    });
  } catch {
    throw new ErreurSource(`source injoignable (${hote})`);
  }
  if (!reponse.ok) {
    throw new ErreurSource(
      `source indisponible (${hote}, code ${reponse.status})`,
    );
  }
  try {
    return (await reponse.json()) as unknown;
  } catch {
    throw new ErreurSource(`réponse illisible (${hote})`);
  }
}

export function parserJoursFeries(donnees: unknown): JourFerieSource[] {
  if (typeof donnees !== "object" || donnees === null || Array.isArray(donnees)) {
    throw new ErreurSource("réponse des jours fériés invalide");
  }
  const jours: JourFerieSource[] = [];
  for (const [date, libelle] of Object.entries(donnees)) {
    if (!estDateIso(date) || typeof libelle !== "string" || !libelle.trim()) {
      throw new ErreurSource("réponse des jours fériés invalide");
    }
    jours.push({ date, libelle: libelle.trim() });
  }
  return jours.sort((a, b) => a.date.localeCompare(b.date));
}

// Contrôle de cohérence (05-donnees-calendaires-france.md, section 5).
export function controlerJoursFeries(
  annee: number,
  jours: readonly JourFerieSource[],
): void {
  const horsAnnee = jours.some((jour) => anneeDe(jour.date) !== annee);
  if (horsAnnee || jours.length !== NOMBRE_JOURS_FERIES_METROPOLE) {
    throw new ErreurSource(
      `contrôle de cohérence : ${NOMBRE_JOURS_FERIES_METROPOLE} jours fériés attendus pour ${annee}, ${jours.length} reçus`,
    );
  }
}

export async function recupererJoursFeries(
  config: ConfigurationSources,
  annee: number,
  fetchImpl: typeof fetch,
): Promise<JourFerieSource[]> {
  const donnees = await lireJson(urlJoursFeries(config, annee), fetchImpl);
  const jours = parserJoursFeries(donnees);
  controlerJoursFeries(annee, jours);
  return jours;
}

function extraireResultats(donnees: unknown): unknown[] {
  if (
    typeof donnees === "object" &&
    donnees !== null &&
    "results" in donnees &&
    Array.isArray((donnees as { results: unknown }).results)
  ) {
    return (donnees as { results: unknown[] }).results;
  }
  throw new ErreurSource("réponse du calendrier scolaire invalide");
}

export function cleVacances(vacances: VacancesSource): string {
  return `${vacances.zone}|${vacances.description}|${vacances.dateDebut}`;
}

export function dedupliquerVacances(
  liste: readonly VacancesSource[],
): VacancesSource[] {
  const parCle = new Map<string, VacancesSource>();
  for (const vacances of liste) {
    const cle = cleVacances(vacances);
    if (!parCle.has(cle)) {
      parCle.set(cle, vacances);
    }
  }
  return [...parCle.values()];
}

// Conserve les zones A, B, C et les populations retenues (QO-025), convertit
// les instants en dates locales et fusionne les doublons par académie.
export function parserVacances(donnees: unknown): VacancesSource[] {
  const retenues: VacancesSource[] = [];
  for (const ligne of extraireResultats(donnees)) {
    if (typeof ligne !== "object" || ligne === null) {
      continue;
    }
    const enregistrement = ligne as Record<string, unknown>;
    const zone = ZONES[String(enregistrement.zones)];
    const description = String(enregistrement.description ?? "").trim();
    if (
      !zone ||
      !description ||
      !POPULATIONS_RETENUES.has(String(enregistrement.population))
    ) {
      continue;
    }
    if (
      typeof enregistrement.start_date !== "string" ||
      typeof enregistrement.end_date !== "string"
    ) {
      continue;
    }
    try {
      const dateDebut = dateParisDepuisInstant(enregistrement.start_date);
      const dateReprise = dateParisDepuisInstant(enregistrement.end_date);
      if (dateReprise <= dateDebut) {
        continue;
      }
      retenues.push({
        zone,
        description,
        dateDebut,
        dateReprise,
        anneeScolaire: String(enregistrement.annee_scolaire ?? ""),
      });
    } catch {
      continue;
    }
  }
  return dedupliquerVacances(retenues).sort((a, b) =>
    `${a.dateDebut}${a.zone}`.localeCompare(`${b.dateDebut}${b.zone}`),
  );
}

export async function recupererVacances(
  config: ConfigurationSources,
  anneeScolaire: string,
  fetchImpl: typeof fetch,
): Promise<VacancesSource[]> {
  const lignes: unknown[] = [];
  for (let decalage = 0; decalage < LIMITE_DECALAGE; decalage += TAILLE_PAGE) {
    const page = await lireJson(
      urlVacances(config, anneeScolaire, decalage),
      fetchImpl,
    );
    const resultats = extraireResultats(page);
    lignes.push(...resultats);
    if (resultats.length < TAILLE_PAGE) {
      break;
    }
  }
  return parserVacances({ results: lignes });
}
