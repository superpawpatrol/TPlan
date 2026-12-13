import type { obtenirDb } from "@/lib/db";
import {
  creerCollaborateur,
  creerDepartement,
  creerEquipe,
  definirZoneParDefaut,
  lireZoneParDefaut,
  listerCollaborateurs,
  listerDepartements,
  listerEquipes,
  modifierCollaborateur,
  modifierDepartement,
  modifierEquipe,
  supprimerCollaborateur,
  supprimerDepartement,
  supprimerEquipe,
  type ResultatService,
} from "./service";
import {
  estUuid,
  validerCollaborateur,
  validerConfiguration,
  validerDepartement,
  validerEquipe,
  type Resultat,
} from "./validation";

type Db = ReturnType<typeof obtenirDb>;

export type MethodeApi = "GET" | "POST" | "PUT" | "DELETE";

export interface RequeteApi {
  ressource: string;
  id?: string;
  methode: MethodeApi;
  corps?: unknown;
}

export interface ReponseApi {
  statut: number;
  corps: unknown;
}

export interface DependancesApi {
  db: Db;
  ecritureActivee: boolean;
}

export const MESSAGE_ECRITURE_DESACTIVEE =
  "Écriture désactivée : définir ORGANISATION_ECRITURE_ACTIVEE=true (QO-026).";

function erreur(statut: number, erreurs: string[]): ReponseApi {
  return { statut, corps: { erreurs } };
}

function depuisService<T>(
  resultat: ResultatService<T>,
  statutSucces: number,
): ReponseApi {
  if (!resultat.ok) {
    return erreur(resultat.statut, resultat.erreurs);
  }
  return statutSucces === 204
    ? { statut: 204, corps: null }
    : { statut: statutSucces, corps: resultat.valeur };
}

interface Ressource<D> {
  lister(db: Db): Promise<unknown>;
  valider(entree: unknown): Resultat<D>;
  creer(db: Db, donnees: D): Promise<ResultatService<unknown>>;
  modifier(db: Db, id: string, donnees: D): Promise<ResultatService<unknown>>;
  supprimer(db: Db, id: string): Promise<ResultatService<unknown>>;
}

async function traiterRessource<D>(
  ressource: Ressource<D>,
  requete: RequeteApi,
  db: Db,
): Promise<ReponseApi> {
  const { id } = requete;
  switch (requete.methode) {
    case "GET":
      return { statut: 200, corps: await ressource.lister(db) };
    case "POST": {
      const validation = ressource.valider(requete.corps);
      if (!validation.ok) {
        return erreur(400, validation.erreurs);
      }
      return depuisService(await ressource.creer(db, validation.valeur), 201);
    }
    case "PUT": {
      if (!id) {
        return erreur(400, ["Identifiant obligatoire."]);
      }
      const validation = ressource.valider(requete.corps);
      if (!validation.ok) {
        return erreur(400, validation.erreurs);
      }
      return depuisService(
        await ressource.modifier(db, id, validation.valeur),
        200,
      );
    }
    case "DELETE": {
      if (!id) {
        return erreur(400, ["Identifiant obligatoire."]);
      }
      return depuisService(await ressource.supprimer(db, id), 204);
    }
  }
}

async function traiterConfiguration(
  requete: RequeteApi,
  db: Db,
): Promise<ReponseApi> {
  if (requete.methode === "GET") {
    return { statut: 200, corps: { zoneScolaireCode: await lireZoneParDefaut(db) } };
  }
  if (requete.methode === "PUT") {
    const validation = validerConfiguration(requete.corps);
    if (!validation.ok) {
      return erreur(400, validation.erreurs);
    }
    await definirZoneParDefaut(db, validation.valeur.zoneScolaireCode);
    return { statut: 200, corps: validation.valeur };
  }
  return erreur(405, ["Méthode non autorisée."]);
}

// Point d'entrée de l'API d'organisation. Les contrôles (ressource, écriture
// activée, identifiant, validation) précèdent tout accès à la base.
export async function traiterApi(
  requete: RequeteApi,
  deps: DependancesApi,
): Promise<ReponseApi> {
  const connues = ["departements", "equipes", "collaborateurs", "configuration"];
  if (!connues.includes(requete.ressource)) {
    return erreur(404, ["Ressource inconnue."]);
  }
  if (requete.methode !== "GET" && !deps.ecritureActivee) {
    return erreur(403, [MESSAGE_ECRITURE_DESACTIVEE]);
  }
  if (requete.id !== undefined && !estUuid(requete.id)) {
    return erreur(400, ["Identifiant invalide."]);
  }
  switch (requete.ressource) {
    case "departements":
      return traiterRessource(
        {
          lister: listerDepartements,
          valider: validerDepartement,
          creer: creerDepartement,
          modifier: modifierDepartement,
          supprimer: supprimerDepartement,
        },
        requete,
        deps.db,
      );
    case "equipes":
      return traiterRessource(
        {
          lister: listerEquipes,
          valider: validerEquipe,
          creer: creerEquipe,
          modifier: modifierEquipe,
          supprimer: supprimerEquipe,
        },
        requete,
        deps.db,
      );
    case "collaborateurs":
      return traiterRessource(
        {
          lister: listerCollaborateurs,
          valider: validerCollaborateur,
          creer: creerCollaborateur,
          modifier: modifierCollaborateur,
          supprimer: supprimerCollaborateur,
        },
        requete,
        deps.db,
      );
    default:
      return traiterConfiguration(requete, deps.db);
  }
}
