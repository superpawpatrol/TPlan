export class ErreurConfiguration extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErreurConfiguration";
  }
}

export type Environnement = Readonly<Record<string, string | undefined>>;

const PORT_PAR_DEFAUT = 3000;

export const URL_JOURS_FERIES_PAR_DEFAUT =
  "https://calendrier.api.gouv.fr/jours-feries";
export const URL_CALENDRIER_SCOLAIRE_PAR_DEFAUT =
  "https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records";

export interface ConfigurationSources {
  urlJoursFeries: string;
  urlCalendrierScolaire: string;
}

export function lireUrlBase(env: Environnement = process.env): string {
  const valeur = env.DATABASE_URL?.trim();
  if (!valeur) {
    throw new ErreurConfiguration(
      "La variable d'environnement DATABASE_URL est obligatoire.",
    );
  }
  let url: URL;
  try {
    url = new URL(valeur);
  } catch {
    throw new ErreurConfiguration("DATABASE_URL n'est pas une URL valide.");
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new ErreurConfiguration(
      "DATABASE_URL doit utiliser le protocole postgres ou postgresql.",
    );
  }
  return valeur;
}

export function lirePort(env: Environnement = process.env): number {
  const brut = env.PORT?.trim();
  if (!brut) {
    return PORT_PAR_DEFAUT;
  }
  const port = Number(brut);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ErreurConfiguration(
      "PORT doit être un entier compris entre 1 et 65535.",
    );
  }
  return port;
}

function lireUrlHttp(
  nom: string,
  valeur: string | undefined,
  parDefaut: string,
): string {
  const brut = valeur?.trim();
  if (!brut) {
    return parDefaut;
  }
  let url: URL;
  try {
    url = new URL(brut);
  } catch {
    throw new ErreurConfiguration(`${nom} n'est pas une URL valide.`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ErreurConfiguration(`${nom} doit utiliser http ou https.`);
  }
  return brut;
}

// Sources du calendrier (QO-025) : sources officielles par défaut.
export function lireSourcesCalendrier(
  env: Environnement = process.env,
): ConfigurationSources {
  return {
    urlJoursFeries: lireUrlHttp(
      "URL_JOURS_FERIES",
      env.URL_JOURS_FERIES,
      URL_JOURS_FERIES_PAR_DEFAUT,
    ),
    urlCalendrierScolaire: lireUrlHttp(
      "URL_CALENDRIER_SCOLAIRE",
      env.URL_CALENDRIER_SCOLAIRE,
      URL_CALENDRIER_SCOLAIRE_PAR_DEFAUT,
    ),
  };
}

// Écriture de l'organisation désactivée par défaut tant que
// l'authentification n'est pas livrée (QO-026).
export function ecritureOrganisationActivee(
  env: Environnement = process.env,
): boolean {
  return env.ORGANISATION_ECRITURE_ACTIVEE?.trim().toLowerCase() === "true";
}
