export type EtatBase = "ok" | "indisponible" | "non_verifiee";

export interface ReponseSante {
  statut: "ok" | "degrade";
  base: EtatBase;
}

export function construireReponseSante(base: EtatBase): ReponseSante {
  return { statut: base === "indisponible" ? "degrade" : "ok", base };
}

export function codeHttpSante(reponse: ReponseSante): number {
  return reponse.statut === "ok" ? 200 : 503;
}
