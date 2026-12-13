import { JoursFeriesIndisponibles } from "@/lib/absences/erreurs";
import type { MethodeApi, ReponseApi } from "@/lib/organisation/api";
import {
  construireTableauDeBord,
  type DependancesTableauDeBord,
} from "./service";
import { validerFiltresTableauDeBord } from "./validation";

export type { DependancesTableauDeBord } from "./service";

export interface RequeteTableauDeBord {
  methode: MethodeApi;
  filtres?: {
    vue?: string | null;
    id?: string | null;
    annees?: string | null;
  };
}

function erreur(statut: number, erreurs: string[]): ReponseApi {
  return { statut, corps: { erreurs } };
}

// Point d'entrée de l'API du tableau de bord : lecture seule (EXG-026 à
// EXG-028, QO-030). Les contrôles (méthode, filtres) précèdent tout accès à
// la base. Si les jours fériés d'une année sont indisponibles, la réponse est
// 503 : les jours ouvrés seraient faux.
export async function traiterApiTableauDeBord(
  requete: RequeteTableauDeBord,
  deps: DependancesTableauDeBord,
): Promise<ReponseApi> {
  if (requete.methode !== "GET") {
    return erreur(405, ["Méthode non autorisée."]);
  }
  const filtres = validerFiltresTableauDeBord(requete.filtres ?? {});
  if (!filtres.ok) {
    return erreur(400, filtres.erreurs);
  }
  try {
    const resultat = await construireTableauDeBord(deps, filtres.valeur);
    return resultat.ok
      ? { statut: 200, corps: resultat.valeur }
      : erreur(resultat.statut, resultat.erreurs);
  } catch (exception) {
    if (exception instanceof JoursFeriesIndisponibles) {
      return erreur(503, [exception.message]);
    }
    throw exception;
  }
}
