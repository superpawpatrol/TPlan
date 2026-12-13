import {
  couleurAnnee,
  formatNombre,
  tronquer,
} from "@/lib/tableau-de-bord/affichage";
import type { Graphique } from "@/lib/tableau-de-bord/comparaison";

interface Props {
  graphique: Graphique;
  annees: readonly number[];
}

const LARGEUR_BARRE = 22;
const ECART_BARRES = 3;
const ECART_GROUPES = 22;
const HAUTEUR = 200;
const MARGE_HAUT = 22;
const MARGE_BAS = 78;
const MARGE_GAUCHE = 40;
const MARGE_DROITE = 20;

// Graphique en barres côte à côte dessiné en SVG, sans bibliothèque (QO-030,
// point 9) : un groupe par métrique, une barre par année comparée.
export function GraphiqueBarres({ graphique, annees }: Props) {
  const nombreAnnees = Math.max(1, annees.length);
  const largeurGroupe =
    nombreAnnees * LARGEUR_BARRE + (nombreAnnees - 1) * ECART_BARRES;
  const largeur =
    MARGE_GAUCHE +
    graphique.groupes.length * (largeurGroupe + ECART_GROUPES) +
    MARGE_DROITE;
  const hauteur = MARGE_HAUT + HAUTEUR + MARGE_BAS;
  const base = MARGE_HAUT + HAUTEUR;
  const description = `${graphique.titre} : ${graphique.groupes
    .map((groupe) => groupe.libelle)
    .join(", ")}`;

  return (
    <figure data-graphique={graphique.unite} style={{ margin: "1.5rem 0" }}>
      <figcaption style={{ fontWeight: "bold" }}>{graphique.titre}</figcaption>
      <div style={{ overflowX: "auto" }}>
        <svg
          role="img"
          aria-label={description}
          width={largeur}
          height={hauteur}
          viewBox={`0 0 ${largeur} ${hauteur}`}
        >
          <title>{description}</title>
          <line
            x1={MARGE_GAUCHE}
            y1={base}
            x2={largeur - MARGE_DROITE}
            y2={base}
            stroke="#757575"
          />
          <line
            x1={MARGE_GAUCHE}
            y1={MARGE_HAUT}
            x2={MARGE_GAUCHE}
            y2={base}
            stroke="#757575"
          />
          <text x={MARGE_GAUCHE - 4} y={base} fontSize={10} textAnchor="end">
            0
          </text>
          <text
            x={MARGE_GAUCHE - 4}
            y={MARGE_HAUT + 4}
            fontSize={10}
            textAnchor="end"
          >
            {formatNombre(graphique.maximum)}
          </text>
          {graphique.groupes.map((groupe, indexGroupe) => {
            const debutGroupe =
              MARGE_GAUCHE +
              ECART_GROUPES / 2 +
              indexGroupe * (largeurGroupe + ECART_GROUPES);
            const centre = debutGroupe + largeurGroupe / 2;
            return (
              <g key={groupe.cle} data-groupe={groupe.libelle}>
                <title>{groupe.libelle}</title>
                {groupe.barres.map((barre, indexBarre) => {
                  const x = debutGroupe + indexBarre * (LARGEUR_BARRE + ECART_BARRES);
                  const hauteurBarre = barre.hauteur * HAUTEUR;
                  const y = base - hauteurBarre;
                  return (
                    <g key={barre.annee} data-annee={barre.annee}>
                      {barre.valeur === null ? (
                        <text
                          x={x + LARGEUR_BARRE / 2}
                          y={base - 3}
                          fontSize={9}
                          textAnchor="middle"
                        >
                          —
                        </text>
                      ) : (
                        <>
                          <rect
                            x={x}
                            y={y}
                            width={LARGEUR_BARRE}
                            height={hauteurBarre}
                            fill={couleurAnnee(indexBarre)}
                          >
                            <title>{`${groupe.libelle}, ${barre.annee} : ${formatNombre(barre.valeur)}`}</title>
                          </rect>
                          <text
                            x={x + LARGEUR_BARRE / 2}
                            y={y - 3}
                            fontSize={9}
                            textAnchor="middle"
                          >
                            {formatNombre(barre.valeur)}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}
                <text
                  x={centre}
                  y={base + 14}
                  fontSize={10}
                  textAnchor="start"
                  transform={`rotate(35 ${centre} ${base + 14})`}
                >
                  {tronquer(groupe.libelle)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <ul
        data-testid="legende-annees"
        style={{ display: "flex", gap: "1rem", listStyle: "none", padding: 0 }}
      >
        {annees.map((annee, index) => (
          <li key={annee}>
            <span
              aria-hidden="true"
              style={{
                background: couleurAnnee(index),
                display: "inline-block",
                height: "0.8rem",
                marginRight: "0.3rem",
                width: "0.8rem",
              }}
            />
            {annee}
          </li>
        ))}
      </ul>
    </figure>
  );
}
