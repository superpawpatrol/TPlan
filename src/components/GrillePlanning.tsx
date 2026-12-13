import { LEGENDE_ABSENCES } from "@/lib/absences/affichage";
import type { AbsenceAffichee, Grille } from "@/lib/planning/grille";

const COULEUR_WEEKEND = "#E0E0E0";
const COULEUR_FERIE = "#FFE082";
const COULEUR_VACANCES = "#B3E5FC";
const COULEUR_CONFLIT = "#D32F2F";
const JOURS_COURTS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

export interface ElementLegende {
  id: string;
  nom: string;
  couleur: string;
  archivee: boolean;
}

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

function libelleAbsence(absence: AbsenceAffichee): string {
  if (absence.portion === "MATIN") {
    return `${absence.libelle} (matin)`;
  }
  if (absence.portion === "APRES_MIDI") {
    return `${absence.libelle} (après-midi)`;
  }
  return absence.libelle;
}

function titreCellule(
  ferie: string | null,
  vacances: string | null,
  categories: string[],
  conflit: boolean,
  absences: string[],
): string {
  return [
    ferie,
    vacances,
    ...absences,
    ...categories,
    conflit ? "Conflit à arbitrer" : null,
  ]
    .filter(Boolean)
    .join(" – ");
}

function Pastille({ couleur }: { couleur: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: "0.9em",
        height: "0.9em",
        background: couleur,
        marginRight: "0.3em",
        verticalAlign: "middle",
      }}
    />
  );
}

export function GrillePlanning({
  grille,
  legende = [],
}: {
  grille: Grille;
  legende?: ElementLegende[];
}) {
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
                  data-categories={
                    cellule.entrees.length > 0
                      ? cellule.entrees.map((entree) => entree.nom).join(", ")
                      : undefined
                  }
                  data-absence={
                    cellule.absences
                      ? cellule.absences.map((absence) => absence.libelle).join(", ")
                      : undefined
                  }
                  data-conflit={cellule.conflit ? "oui" : undefined}
                  title={titreCellule(
                    cellule.ferie,
                    cellule.vacances,
                    cellule.entrees.map((entree) => entree.nom),
                    cellule.conflit,
                    (cellule.absences ?? []).map(libelleAbsence),
                  )}
                  style={{
                    border: bordure,
                    minWidth: "1.6rem",
                    height: "2rem",
                    padding: 0,
                    outline: cellule.conflit ? `2px solid ${COULEUR_CONFLIT}` : undefined,
                    outlineOffset: "-2px",
                    background: couleurCellule(
                      cellule.weekEnd,
                      cellule.ferie,
                      cellule.vacances,
                    ),
                  }}
                >
                  {cellule.entrees.length > 0 || cellule.absences ? (
                    <div style={{ display: "flex", height: "1.9rem" }}>
                      {(cellule.absences ?? []).map((absence) => (
                        <span
                          key={absence.id}
                          data-absence-portion={absence.portion}
                          style={{
                            flex: 1,
                            background: absence.couleur,
                            color: "#FFFFFF",
                            fontWeight: "bold",
                            textAlign: "center",
                            lineHeight: "1.9rem",
                          }}
                        >
                          {absence.libelle.charAt(0)}
                          {absence.portion === "JOURNEE" ? "" : "½"}
                        </span>
                      ))}
                      {cellule.entrees.map((entree) => (
                        <span
                          key={entree.id}
                          style={{
                            flex: 1,
                            background: entree.couleur,
                            color: "#FFFFFF",
                            fontWeight: "bold",
                            textAlign: "center",
                            lineHeight: "1.9rem",
                          }}
                        >
                          {entree.nom.charAt(0)}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p data-testid="legende" style={{ fontSize: "0.8rem" }}>
        Légende :{" "}
        <span style={{ background: COULEUR_WEEKEND, padding: "0 0.5rem" }}>
          week-end
        </span>{" "}
        <span style={{ background: COULEUR_FERIE, padding: "0 0.5rem" }}>
          jour férié
        </span>{" "}
        <span style={{ background: COULEUR_VACANCES, padding: "0 0.5rem" }}>
          vacances scolaires
        </span>{" "}
        {legende.map((element) => (
          <span
            key={element.id}
            data-categorie={element.nom}
            style={{ marginRight: "0.75rem", whiteSpace: "nowrap" }}
          >
            <Pastille couleur={element.couleur} />
            {element.nom}
            {element.archivee ? " (archivée)" : ""}
          </span>
        ))}
        {LEGENDE_ABSENCES.map((element) => (
          <span
            key={element.libelle}
            data-absence-legende={element.libelle}
            style={{ marginRight: "0.75rem", whiteSpace: "nowrap" }}
          >
            <Pastille couleur={element.couleur} />
            {element.libelle}
          </span>
        ))}
        <span style={{ outline: `2px solid ${COULEUR_CONFLIT}`, padding: "0 0.5rem" }}>
          conflit à arbitrer
        </span>
      </p>
    </div>
  );
}
