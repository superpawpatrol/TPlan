import { estUuid, type Resultat } from "@/lib/organisation/validation";
import { lireAnnee } from "@/lib/soldes/validation";
import { NOMBRE_ANNEES_MAX } from "./comparaison";

// Validation des filtres du tableau de bord (EXG-026 à EXG-028, QO-030) :
// une vue (collaborateur ou équipe), son identifiant et de une à cinq années
// civiles distinctes, séparées par des virgules.

export const VUES = ["collaborateur", "equipe"] as const;
export type VueTableauDeBord = (typeof VUES)[number];

export interface FiltresTableauDeBord {
  vue: VueTableauDeBord;
  cibleId: string;
  // Années distinctes, en ordre croissant.
  annees: number[];
}

function texte(valeur: string | null | undefined): string {
  return typeof valeur === "string" ? valeur.trim() : "";
}

export function validerFiltresTableauDeBord(brut: {
  vue?: string | null;
  id?: string | null;
  annees?: string | null;
}): Resultat<FiltresTableauDeBord> {
  const erreurs: string[] = [];

  const vueBrute = texte(brut.vue);
  const vue = VUES.find((candidate) => candidate === vueBrute);
  if (vue === undefined) {
    erreurs.push("La vue doit être « collaborateur » ou « equipe ».");
  }

  const cibleId = texte(brut.id);
  if (!estUuid(cibleId)) {
    erreurs.push("L'identifiant du collaborateur ou de l'équipe est obligatoire.");
  }

  const morceaux = texte(brut.annees)
    .split(",")
    .map((morceau) => morceau.trim())
    .filter((morceau) => morceau !== "");
  if (morceaux.length === 0) {
    erreurs.push("Au moins une année est obligatoire.");
  }
  if (morceaux.length > NOMBRE_ANNEES_MAX) {
    erreurs.push(
      `Au plus ${NOMBRE_ANNEES_MAX} années peuvent être comparées.`,
    );
  }
  const annees: number[] = [];
  for (const morceau of morceaux) {
    const annee = lireAnnee(morceau);
    if (annee === null) {
      erreurs.push(`L'année « ${morceau} » est invalide.`);
    } else {
      annees.push(annee);
    }
  }
  if (new Set(annees).size !== annees.length) {
    erreurs.push("Les années doivent être distinctes.");
  }

  if (erreurs.length > 0 || vue === undefined) {
    return { ok: false, erreurs };
  }
  return {
    ok: true,
    valeur: { vue, cibleId, annees: [...annees].sort((a, b) => a - b) },
  };
}
