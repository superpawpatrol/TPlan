import { genererJours } from "@/lib/calendrier/dates";

// Logique pure des assignations (EXG-022 à EXG-025, QO-014, QO-027) : aucune
// priorité automatique entre collaborateur, département et entreprise ; les
// conflits sont signalés et le manager arbitre avec `retenue`.

export const TYPES_CIBLE = ["COLLABORATEUR", "DEPARTEMENT", "ENTREPRISE"] as const;
export type TypeCible = (typeof TYPES_CIBLE)[number];

export interface AssignationSource {
  categorieId: string;
  cibleType: TypeCible;
  cibleId: string | null;
  dateDebut: string;
  dateFin: string;
}

export interface CollaborateurCible {
  id: string;
  departementId: string;
  dateEntree: string;
  dateSortie: string | null;
}

export interface EntreeACreer {
  collaborateurId: string;
  categorieId: string;
  dateDebut: string;
  dateFin: string;
}

export interface EntreePlanning {
  id: string;
  collaborateurId: string;
  categorieId: string;
  dateDebut: string;
  dateFin: string;
  retenue: boolean;
}

export interface ResolutionJour {
  affichees: EntreePlanning[];
  conflit: boolean;
}

export interface MiseAJourRetenue {
  id: string;
  retenue: boolean;
}

export interface Conflit {
  collaborateurId: string;
  entreeIds: string[];
  dateDebut: string;
  dateFin: string;
}

// Collaborateur actif au moins un jour de la période (QO-027).
export function estActifSurPeriode(
  collaborateur: Pick<CollaborateurCible, "dateEntree" | "dateSortie">,
  dateDebut: string,
  dateFin: string,
): boolean {
  return (
    collaborateur.dateEntree <= dateFin &&
    (collaborateur.dateSortie === null || collaborateur.dateSortie >= dateDebut)
  );
}

// Collaborateurs visés : le collaborateur ciblé, les membres du département
// ciblé ou toute l'entreprise, à condition d'être actifs sur la période.
export function selectionnerCollaborateurs(
  assignation: AssignationSource,
  collaborateurs: readonly CollaborateurCible[],
): CollaborateurCible[] {
  return collaborateurs.filter((collaborateur) => {
    const concerne =
      assignation.cibleType === "ENTREPRISE" ||
      (assignation.cibleType === "COLLABORATEUR"
        ? collaborateur.id === assignation.cibleId
        : collaborateur.departementId === assignation.cibleId);
    return (
      concerne &&
      estActifSurPeriode(collaborateur, assignation.dateDebut, assignation.dateFin)
    );
  });
}

// Une entrée par collaborateur visé, sur toute la période de l'assignation.
export function genererEntrees(
  assignation: AssignationSource,
  collaborateurs: readonly CollaborateurCible[],
): EntreeACreer[] {
  return selectionnerCollaborateurs(assignation, collaborateurs).map(
    (collaborateur) => ({
      collaborateurId: collaborateur.id,
      categorieId: assignation.categorieId,
      dateDebut: assignation.dateDebut,
      dateFin: assignation.dateFin,
    }),
  );
}

function couvre(
  entree: Pick<EntreePlanning, "dateDebut" | "dateFin">,
  date: string,
): boolean {
  return entree.dateDebut <= date && date <= entree.dateFin;
}

function seChevauchent(
  a: Pick<EntreePlanning, "dateDebut" | "dateFin">,
  b: Pick<EntreePlanning, "dateDebut" | "dateFin">,
): boolean {
  return a.dateDebut <= b.dateFin && a.dateFin >= b.dateDebut;
}

function ordonner(a: EntreePlanning, b: EntreePlanning): number {
  return a.dateDebut.localeCompare(b.dateDebut) || a.id.localeCompare(b.id);
}

// Entrées affichées un jour donné pour un collaborateur (les entrées passées
// appartiennent à un seul collaborateur). Un jour affiche les entrées retenues
// qui le couvrent ; si aucune ne le couvre, toutes les entrées du jour. Les
// entrées de même catégorie ne sont affichées qu'une fois. Il y a conflit si
// plusieurs catégories restent affichées.
export function resoudreJour(
  entrees: readonly EntreePlanning[],
  date: string,
): ResolutionJour {
  const candidates = entrees.filter((entree) => couvre(entree, date));
  const retenues = candidates.filter((entree) => entree.retenue);
  const base = [...(retenues.length > 0 ? retenues : candidates)].sort(
    ordonner,
  );
  const categoriesVues = new Set<string>();
  const affichees: EntreePlanning[] = [];
  for (const entree of base) {
    if (!categoriesVues.has(entree.categorieId)) {
      categoriesVues.add(entree.categorieId);
      affichees.push(entree);
    }
  }
  return { affichees, conflit: affichees.length > 1 };
}

// Arbitrage du manager : l'entrée choisie est retenue ; les entrées du même
// collaborateur qui la chevauchent ne le sont plus. Retourne null si l'entrée
// choisie est inconnue.
export function arbitrer(
  entrees: readonly EntreePlanning[],
  choisieId: string,
): MiseAJourRetenue[] | null {
  const choisie = entrees.find((entree) => entree.id === choisieId);
  if (!choisie) {
    return null;
  }
  const misesAJour: MiseAJourRetenue[] = [{ id: choisie.id, retenue: true }];
  for (const entree of entrees) {
    if (
      entree.id !== choisie.id &&
      entree.collaborateurId === choisie.collaborateurId &&
      seChevauchent(entree, choisie)
    ) {
      misesAJour.push({ id: entree.id, retenue: false });
    }
  }
  return misesAJour;
}

// Une nouvelle entrée rouvre l'arbitrage : les entrées existantes du même
// collaborateur qu'elle chevauche et qui avaient été écartées redeviennent
// retenues, pour que le nouveau conflit soit signalé.
export function entreesARouvrir(
  existantes: readonly EntreePlanning[],
  nouvelle: Pick<EntreeACreer, "collaborateurId" | "dateDebut" | "dateFin">,
): string[] {
  return existantes
    .filter(
      (entree) =>
        entree.collaborateurId === nouvelle.collaborateurId &&
        !entree.retenue &&
        seChevauchent(entree, nouvelle),
    )
    .map((entree) => entree.id);
}

// Conflits à arbitrer sur une période, regroupés par collaborateur et par
// suite de jours consécutifs opposant les mêmes entrées.
export function detecterConflits(
  entrees: readonly EntreePlanning[],
  dateDebut: string,
  dateFin: string,
): Conflit[] {
  const parCollaborateur = new Map<string, EntreePlanning[]>();
  for (const entree of entrees) {
    const liste = parCollaborateur.get(entree.collaborateurId) ?? [];
    liste.push(entree);
    parCollaborateur.set(entree.collaborateurId, liste);
  }
  const jours = genererJours(dateDebut, dateFin);
  const conflits: Conflit[] = [];
  for (const collaborateurId of [...parCollaborateur.keys()].sort()) {
    const liste = parCollaborateur.get(collaborateurId) ?? [];
    let courant: Conflit | null = null;
    let cleCourante = "";
    for (const jour of jours) {
      const resolution = resoudreJour(liste, jour);
      if (!resolution.conflit) {
        courant = null;
        continue;
      }
      const ids = resolution.affichees.map((entree) => entree.id).sort();
      const cle = ids.join("|");
      if (courant && cle === cleCourante) {
        courant.dateFin = jour;
      } else {
        courant = { collaborateurId, entreeIds: ids, dateDebut: jour, dateFin: jour };
        cleCourante = cle;
        conflits.push(courant);
      }
    }
  }
  return conflits;
}
