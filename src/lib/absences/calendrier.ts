import { creerLecteur, creerStockage } from "@/lib/calendrier/depot";
import { obtenirCalendrier } from "@/lib/calendrier/synchronisation";
import type { PeriodeIso } from "@/lib/calendrier/types";
import { lireSourcesCalendrier } from "@/lib/config";
import type { obtenirDb } from "@/lib/db";
import {
  anneesSansJoursFeries,
  periodeAnneesCompletes,
  type JoursFeries,
} from "./duree";
import { JoursFeriesIndisponibles } from "./erreurs";

type Db = ReturnType<typeof obtenirDb>;

// Jours fériés des années de la période, depuis le cache ou les sources
// officielles (EXG-008). Le calendrier est chargé pour les années entières :
// une période sans jour férié (du 4 au 5 mai) ne doit pas faire croire que
// l'année n'a pas de données. Si une année n'a aucun jour férié connu, le
// décompte serait faux : l'appelant doit refuser la saisie (QO-028).
export async function chargerJoursFeries(
  db: Db,
  periode: PeriodeIso,
): Promise<JoursFeries> {
  const annees = periodeAnneesCompletes(periode);
  const calendrier = await obtenirCalendrier(annees, {
    sources: lireSourcesCalendrier(),
    fetchImpl: fetch,
    stockage: creerStockage(db),
    lecteur: creerLecteur(db),
    maintenant: () => Date.now(),
  });
  const manquantes = anneesSansJoursFeries(
    annees,
    calendrier.donnees.joursFeries,
  );
  if (manquantes.length > 0) {
    throw new JoursFeriesIndisponibles(manquantes);
  }
  return calendrier.donnees.joursFeries;
}
