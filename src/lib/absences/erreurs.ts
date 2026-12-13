// Erreur levée quand les jours fériés d'une année de la période ne sont pas
// disponibles (source injoignable et cache vide) : la durée serait fausse,
// la saisie est refusée (QO-028).
export class JoursFeriesIndisponibles extends Error {
  readonly annees: number[];

  constructor(annees: number[]) {
    const cible =
      annees.length > 1
        ? `des années ${annees.join(", ")}`
        : `de l'année ${annees.join(", ")}`;
    super(
      `Les jours fériés ${cible} sont indisponibles : la durée ne peut pas être calculée. Réessayer plus tard.`,
    );
    this.name = "JoursFeriesIndisponibles";
    this.annees = annees;
  }
}
