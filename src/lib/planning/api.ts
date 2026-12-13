import type {
  DependancesApi,
  MethodeApi,
  ReponseApi,
} from "@/lib/organisation/api";
import { MESSAGE_ECRITURE_DESACTIVEE } from "@/lib/organisation/api";
import type { ResultatService } from "@/lib/organisation/service";
import { estUuid } from "@/lib/organisation/validation";
import {
  arbitrerEntree,
  creerAssignation,
  creerCategorie,
  listerCategories,
  modifierCategorie,
} from "./service";
import { validerAssignation, validerCategorie } from "./validation";

export interface RequetePlanning {
  ressource: string;
  id?: string;
  methode: MethodeApi;
  corps?: unknown;
  archivees?: boolean;
}

function erreur(statut: number, erreurs: string[]): ReponseApi {
  return { statut, corps: { erreurs } };
}

function depuisService<T>(
  resultat: ResultatService<T>,
  statutSucces: number,
): ReponseApi {
  return resultat.ok
    ? { statut: statutSucces, corps: resultat.valeur }
    : erreur(resultat.statut, resultat.erreurs);
}

const METHODE_NON_AUTORISEE = erreur(405, ["Méthode non autorisée."]);

// Point d'entrée de l'API des catégories, assignations et arbitrages. Les
// contrôles (ressource, écriture activée, identifiant, validation) précèdent
// tout accès à la base. L'écriture est protégée comme l'organisation (QO-027).
export async function traiterApiPlanning(
  requete: RequetePlanning,
  deps: DependancesApi,
): Promise<ReponseApi> {
  const connues = ["categories", "assignations", "arbitrage"];
  if (!connues.includes(requete.ressource)) {
    return erreur(404, ["Ressource inconnue."]);
  }
  if (requete.methode !== "GET" && !deps.ecritureActivee) {
    return erreur(403, [MESSAGE_ECRITURE_DESACTIVEE]);
  }
  if (requete.id !== undefined && !estUuid(requete.id)) {
    return erreur(400, ["Identifiant invalide."]);
  }

  if (requete.ressource === "categories") {
    if (requete.methode === "GET") {
      return {
        statut: 200,
        corps: await listerCategories(deps.db, requete.archivees === true),
      };
    }
    if (requete.methode === "POST") {
      const validation = validerCategorie(requete.corps);
      if (!validation.ok) {
        return erreur(400, validation.erreurs);
      }
      return depuisService(await creerCategorie(deps.db, validation.valeur), 201);
    }
    if (requete.methode === "PUT") {
      if (!requete.id) {
        return erreur(400, ["Identifiant obligatoire."]);
      }
      const validation = validerCategorie(requete.corps);
      if (!validation.ok) {
        return erreur(400, validation.erreurs);
      }
      return depuisService(
        await modifierCategorie(deps.db, requete.id, validation.valeur),
        200,
      );
    }
    return METHODE_NON_AUTORISEE;
  }

  if (requete.ressource === "assignations") {
    if (requete.methode !== "POST") {
      return METHODE_NON_AUTORISEE;
    }
    const validation = validerAssignation(requete.corps);
    if (!validation.ok) {
      return erreur(400, validation.erreurs);
    }
    return depuisService(await creerAssignation(deps.db, validation.valeur), 201);
  }

  if (requete.methode !== "POST") {
    return METHODE_NON_AUTORISEE;
  }
  const corps = requete.corps as { entreeId?: unknown } | null | undefined;
  const entreeId =
    typeof corps?.entreeId === "string" ? corps.entreeId.trim() : "";
  if (!estUuid(entreeId)) {
    return erreur(400, ["L'entrée à retenir est obligatoire."]);
  }
  return depuisService(await arbitrerEntree(deps.db, entreeId), 200);
}
