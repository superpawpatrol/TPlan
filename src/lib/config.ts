export class ErreurConfiguration extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErreurConfiguration";
  }
}

export type Environnement = Readonly<Record<string, string | undefined>>;

const PORT_PAR_DEFAUT = 3000;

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
