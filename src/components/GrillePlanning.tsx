import type { Grille } from "@/lib/planning/grille";

const COULEUR_WEEKEND = "#E0E0E0";
const COULEUR_FERIE = "#FFE082";
const COULEUR_VACANCES = "#B3E5FC";
const JOURS_COURTS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

function couleurCellule(
  weekEnd: boolean,
  ferie: string | null,
  vacances: string | null,
): string | undefined {
  if (ferie) {
    return COULEUR_FERIE;
  }
  if (weekEnd) {
    return COULEUR_WEEKEND;
  }
  if (vacances) {
    return COULEUR_VACANCES;
  }
  return undefined;
}

function titreCellule(ferie: string | null, vacances: string | null): string {
  return [ferie, vacances].filter(Boolean).join(" – ");
}

export function GrillePlanning({ grille }: { grille: Grille }) {
  const bordure = "1px solid #BDBDBD";
  return (
    <div style={{ overflowX: "auto" }}>
      <table
        data-testid="grille-planning"
        style={{ borderCollapse: "collapse", fontSize: "0.8rem" }}
      >
        <thead>
          <tr>
            <th scope="col" style={{ textAlign: "left", padding: "0.25rem" }}>
              Collaborateur
            </th>
            {grille.jours.map((jour) => (
              <th
                key={jour.date}
                scope="col"
                title={jour.ferie ?? undefined}
                style={{
                  border: bordure,
                  padding: "0.15rem 0.25rem",
                  background: couleurCellule(jour.weekEnd, jour.ferie, null),
                }}
              >
                {JOURS_COURTS[jour.jourSemaine - 1]}
                <br />
                {Number(jour.date.slice(8))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grille.lignes.map((ligne) => (
            <tr key={ligne.collaborateur.id} data-collaborateur={ligne.collaborateur.nom}>
              <th
                scope="row"
                style={{
                  textAlign: "left",
                  padding: "0.25rem 0.5rem",
                  borderLeft: `6px solid ${ligne.collaborateur.equipeCouleur}`,
                  whiteSpace: "nowrap",
                }}
              >
                {ligne.collaborateur.nom}
                <br />
                <small>
                  {ligne.collaborateur.equipeNom} ·{" "}
                  {ligne.collaborateur.zone
                    ? `Zone ${ligne.collaborateur.zone}`
                    : "Zone non définie"}
                </small>
              </th>
              {ligne.cellules.map((cellule) => (
                <td
                  key={cellule.date}
                  data-jour={cellule.date}
                  data-weekend={cellule.weekEnd ? "oui" : "non"}
                  data-ferie={cellule.ferie ?? undefined}
                  data-vacances={cellule.vacances ? "oui" : "non"}
                  title={titreCellule(cellule.ferie, cellule.vacances)}
                  style={{
                    border: bordure,
                    minWidth: "1.6rem",
                    height: "2rem",
                    background: couleurCellule(
                      cellule.weekEnd,
                      cellule.ferie,
                      cellule.vacances,
                    ),
                  }}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ fontSize: "0.8rem" }}>
        Légende :{" "}
        <span style={{ background: COULEUR_WEEKEND, padding: "0 0.5rem" }}>
          week-end
        </span>{" "}
        <span style={{ background: COULEUR_FERIE, padding: "0 0.5rem" }}>
          jour férié
        </span>{" "}
        <span style={{ background: COULEUR_VACANCES, padding: "0 0.5rem" }}>
          vacances scolaires
        </span>
      </p>
    </div>
  );
}
