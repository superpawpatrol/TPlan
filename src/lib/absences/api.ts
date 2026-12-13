import type {
  DependancesApi,
  MethodeApi,
  ReponseApi,
} from "@/lib/organisation/api";
import { MESSAGE_ECRITURE_DESACTIVEE } from "@/lib/organisation/api";
import type { ResultatService } from "@/lib/organisation/service";
import { estUuid } from "@/lib/organisation/validation";
import type { PeriodeIso } from "@/lib/calendrier/types";
import type { JoursFeries } from "./duree";
import { JoursFeriesIndisponibles } from "./erreurs";
import {
  creerAbsence,
  creerTypeAbsence,
  listerAbsences,
  listerTypesAbsence,
  modifierTypeAbsence,
} from "./service";
import {
  validerAbsence,
  validerFiltresAbsences,
  validerTypeAbsence,
} from "./validation";

export interface DependancesAbsences extends DependancesApi {
  joursFeries: (periode: PeriodeIso) => Promise<JoursFeries>;
}

export interface RequeteAbsences {
  ressource: string;
  id?: string;
  methode: MethodeApi;
  corps?: unknown;
  filtres?: {
    collaborateurId?: string | null;
    debut?: string | null;
    fin?: string | null;
  };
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

// Point d'entrée de l'API des types d'absence et des absences. Les contrôles
// (ressource, écriture activée, identifiant, validation) précèdent tout accès
// à la base. Pas de validation des demandes (QO-002) : une absence valide est
// enregistrée directement. L'écriture est protégée comme l'organisation
// (QO-028).
export async function traiterApiAbsences(
  requete: RequeteAbsences,
  deps: DependancesAbsences,
): Promise<ReponseApi> {
  if (!["types", "absences"].includes(requete.ressource)) {
    return erreur(404, ["Ressource inconnue."]);
  }
  if (requete.methode !== "GET" && !deps.ecritureActivee) {
    return erreur(403, [MESSAGE_ECRITURE_DESACTIVEE]);
  }
  if (requete.id !== undefined && !estUuid(requete.id)) {
    return erreur(400, ["Identifiant invalide."]);
  }

  if (requete.ressource === "types") {
    if (requete.methode === "GET") {
      return { statut: 200, corps: await listerTypesAbsence(deps.db) };
    }
    if (requete.methode === "POST") {
      const validation = validerTypeAbsence(requete.corps);
      if (!validation.ok) {
        return erreur(400, validation.erreurs);
      }
      return depuisService(
        await creerTypeAbsence(deps.db, validation.valeur),
        201,
      );
    }
    if (requete.methode === "PUT") {
      if (!requete.id) {
        return erreur(400, ["Identifiant obligatoire."]);
      }
      const validation = validerTypeAbsence(requete.corps);
      if (!validation.ok) {
        return erreur(400, validation.erreurs);
      }
      return depuisService(
        await modifierTypeAbsence(deps.db, requete.id, validation.valeur),
        200,
      );
    }
    return METHODE_NON_AUTORISEE;
  }

  if (requete.methode === "GET") {
    const filtres = validerFiltresAbsences(requete.filtres ?? {});
    if (!filtres.ok) {
      return erreur(400, filtres.erreurs);
    }
    return { statut: 200, corps: await listerAbsences(deps.db, filtres.valeur) };
  }
  if (requete.methode !== "POST") {
    return METHODE_NON_AUTORISEE;
  }
  const validation = validerAbsence(requete.corps);
  if (!validation.ok) {
    return erreur(400, validation.erreurs);
  }
  let joursFeries: JoursFeries;
  try {
    joursFeries = await deps.joursFeries({
      debut: validation.valeur.dateDebut,
      fin: validation.valeur.dateFin,
    });
  } catch (exception) {
    if (exception instanceof JoursFeriesIndisponibles) {
      return erreur(503, [exception.message]);
    }
    throw exception;
  }
  return depuisService(
    await creerAbsence(deps.db, validation.valeur, joursFeries),
    201,
  );
}
