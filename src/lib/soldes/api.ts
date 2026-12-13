import type {
  DependancesApi,
  MethodeApi,
  ReponseApi,
} from "@/lib/organisation/api";
import { MESSAGE_ECRITURE_DESACTIVEE } from "@/lib/organisation/api";
import { enregistrerDroits, listerJournal, listerSoldes } from "./service";
import {
  validerDroits,
  validerFiltresJournal,
  validerFiltresSoldes,
} from "./validation";

export interface DependancesSoldes extends DependancesApi {
  // Date du jour (AAAA-MM-JJ, Europe/Paris).
  aujourdhui: () => string;
}

export interface RequeteSoldes {
  ressource: string;
  methode: MethodeApi;
  corps?: unknown;
  filtres?: {
    annee?: string | null;
    equipeId?: string | null;
    collaborateurId?: string | null;
  };
}

function erreur(statut: number, erreurs: string[]): ReponseApi {
  return { statut, corps: { erreurs } };
}

const METHODE_NON_AUTORISEE = erreur(405, ["Méthode non autorisée."]);

// Point d'entrée de l'API des soldes : `soldes` (lecture), `droits` (saisie
// manuelle de l'acquis et du report) et `journal` (lecture). Les contrôles
// (ressource, écriture activée, méthode, validation) prècèdent tout accès à
// la base. L'écriture est protégée comme l'organisation (QO-029).
export async function traiterApiSoldes(
  requete: RequeteSoldes,
  deps: DependancesSoldes,
): Promise<ReponseApi> {
  if (!["soldes", "droits", "journal"].includes(requete.ressource)) {
    return erreur(404, ["Ressource inconnue."]);
  }
  if (requete.methode !== "GET" && !deps.ecritureActivee) {
    return erreur(403, [MESSAGE_ECRITURE_DESACTIVEE]);
  }

  if (requete.ressource === "soldes") {
    if (requete.methode !== "GET") {
      return METHODE_NON_AUTORISEE;
    }
    const filtres = validerFiltresSoldes(requete.filtres ?? {});
    if (!filtres.ok) {
      return erreur(400, filtres.erreurs);
    }
    const annee =
      filtres.valeur.annee ?? Number(deps.aujourdhui().slice(0, 4));
    return {
      statut: 200,
      corps: await listerSoldes(
        deps.db,
        { annee, equipeId: filtres.valeur.equipeId },
        deps.aujourdhui(),
      ),
    };
  }

  if (requete.ressource === "journal") {
    if (requete.methode !== "GET") {
      return METHODE_NON_AUTORISEE;
    }
    const filtres = validerFiltresJournal(requete.filtres ?? {});
    if (!filtres.ok) {
      return erreur(400, filtres.erreurs);
    }
    return { statut: 200, corps: await listerJournal(deps.db, filtres.valeur) };
  }

  if (requete.methode !== "POST") {
    return METHODE_NON_AUTORISEE;
  }
  const validation = validerDroits(requete.corps);
  if (!validation.ok) {
    return erreur(400, validation.erreurs);
  }
  const resultat = await enregistrerDroits(deps.db, validation.valeur);
  if (!resultat.ok) {
    return erreur(resultat.statut, resultat.erreurs);
  }
  return { statut: resultat.valeur.cree ? 201 : 200, corps: resultat.valeur };
}
