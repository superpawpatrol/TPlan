import { Fragment } from "react";
import Link from "next/link";
import { GraphiqueBarres } from "@/components/tableau-de-bord/graphique-barres";
import { JoursFeriesIndisponibles } from "@/lib/absences/erreurs";
import { aujourdhuiParis } from "@/lib/calendrier/dates";
import { obtenirDb } from "@/lib/db";
import { listerEquipes } from "@/lib/organisation/service";
import { chargerCollaborateursPlanning } from "@/lib/planning/depot";
import {
  LIBELLES_GROUPE,
  formatEcart,
  formatEcartPourcentage,
  formatNombre,
  formatTaux,
} from "@/lib/tableau-de-bord/affichage";
import { dependancesTableauDeBord } from "@/lib/tableau-de-bord/http";
import {
  construireTableauDeBord,
  type TableauDeBord,
} from "@/lib/tableau-de-bord/service";
import { validerFiltresTableauDeBord } from "@/lib/tableau-de-bord/validation";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function premier(valeur: string | string[] | undefined): string | undefined {
  return Array.isArray(valeur) ? valeur[0] : valeur;
}

const COULEUR_ALERTE = "#B71C1C";

export default async function PageTableauDeBord({ searchParams }: Props) {
  const brut = await searchParams;
  const aujourdhui = aujourdhuiParis();
  const anneeCourante = aujourdhui.slice(0, 4);
  const vue = premier(brut.vue);
  const id = premier(brut.id);
  const anneesBrutes = premier(brut.annees);
  const annees =
    anneesBrutes !== undefined && anneesBrutes.trim() !== ""
      ? anneesBrutes
      : anneeCourante;

  const db = obtenirDb();
  const [equipes, collaborateurs] = await Promise.all([
    listerEquipes(db),
    chargerCollaborateursPlanning(
      db,
      { equipeId: null, departementId: null },
      null,
    ),
  ]);
  const personnes = [...collaborateurs].sort((a, b) =>
    a.nom.localeCompare(b.nom, "fr"),
  );

  let tableau: TableauDeBord | null = null;
  let messages: string[] = [];
  if (vue !== undefined || id !== undefined) {
    const filtres = validerFiltresTableauDeBord({ vue, id, annees });
    if (!filtres.ok) {
      messages = filtres.erreurs;
    } else {
      try {
        const resultat = await construireTableauDeBord(
          dependancesTableauDeBord(),
          filtres.valeur,
        );
        if (resultat.ok) {
          tableau = resultat.valeur;
        } else {
          messages = resultat.erreurs;
        }
      } catch (exception) {
        if (exception instanceof JoursFeriesIndisponibles) {
          messages = [exception.message];
        } else {
          throw exception;
        }
      }
    }
  }

  const comparaison = tableau?.comparaison;
  const autresAnnees = comparaison
    ? comparaison.annees.filter((annee) => annee !== comparaison.reference)
    : [];
  const nombreColonnes = comparaison
    ? 1 + comparaison.annees.length + 2 * autresAnnees.length
    : 1;

  return (
    <main
      style={{
        fontFamily: "sans-serif",
        margin: "2rem auto",
        maxWidth: "80rem",
        padding: "0 1rem",
      }}
    >
      <h1>Tableau de bord</h1>
      <p>
        <Link href="/">Accueil</Link> · <Link href="/planning">Planning</Link>{" "}
        · <Link href="/absences">Absences</Link> ·{" "}
        <Link href="/soldes">Soldes</Link>
      </p>
      {messages.length > 0 ? (
        <div role="alert" style={{ color: COULEUR_ALERTE }}>
          {messages.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      ) : null}

      <section style={{ display: "flex", flexWrap: "wrap", gap: "2rem" }}>
        <form method="get" action="/tableau-de-bord">
          <h2>Une équipe</h2>
          <input type="hidden" name="vue" value="equipe" />
          <label>
            Équipe{" "}
            <select
              name="id"
              required
              defaultValue={vue === "equipe" ? (id ?? "") : ""}
            >
              <option value="" disabled>
                Choisir
              </option>
              {equipes.map((equipe) => (
                <option key={equipe.id} value={equipe.id}>
                  {equipe.nom}
                </option>
              ))}
            </select>
          </label>{" "}
          <label>
            Années{" "}
            <input name="annees" required size={22} defaultValue={annees} />
          </label>{" "}
          <button type="submit">Afficher</button>
        </form>
        <form method="get" action="/tableau-de-bord">
          <h2>Un collaborateur</h2>
          <input type="hidden" name="vue" value="collaborateur" />
          <label>
            Collaborateur{" "}
            <select
              name="id"
              required
              defaultValue={vue === "collaborateur" ? (id ?? "") : ""}
            >
              <option value="" disabled>
                Choisir
              </option>
              {personnes.map((personne) => (
                <option key={personne.id} value={personne.id}>
                  {personne.nom}
                </option>
              ))}
            </select>
          </label>{" "}
          <label>
            Années{" "}
            <input name="annees" required size={22} defaultValue={annees} />
          </label>{" "}
          <button type="submit">Afficher</button>
        </form>
      </section>
      <p>
        Saisir de une à cinq années civiles séparées par des virgules, par
        exemple 2025, 2026 : avec deux années ou plus, les écarts sont calculés
        par rapport à la plus ancienne.
      </p>

      {tableau && comparaison ? (
        <section data-testid="tableau-de-bord">
          <h2>
            {tableau.cible.vue === "equipe" ? "Équipe" : "Collaborateur"}{" "}
            {tableau.cible.nom}
          </h2>
          {tableau.cible.vue === "equipe" ? (
            <p data-testid="effectif">
              {tableau.cible.nombreCollaborateurs} collaborateur(s) actuel(s) de
              l’équipe.
            </p>
          ) : null}
          {comparaison.incompletes.length > 0 ? (
            <p role="note" data-testid="annees-incompletes">
              Année(s) incomplète(s) : {comparaison.incompletes.join(", ")}. La
              période s’arrête à la date du jour ou aux dates d’entrée et de
              sortie des collaborateurs ; les jours ouvrés de chaque année sont
              affichés pour relativiser les écarts.
            </p>
          ) : null}

          <table
            data-testid="comparaison"
            style={{ borderCollapse: "collapse", fontSize: "0.9rem" }}
          >
            <thead>
              <tr>
                <th scope="col">Indicateur</th>
                {comparaison.annees.map((annee) => (
                  <th key={annee} scope="col" data-annee={annee}>
                    {annee}
                    {comparaison.incompletes.includes(annee) ? " (incomplète)" : ""}
                  </th>
                ))}
                {autresAnnees.map((annee) => (
                  <Fragment key={annee}>
                    <th scope="col">
                      Écart {annee} / {comparaison.reference}
                    </th>
                    <th scope="col">Écart {annee} en %</th>
                  </Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparaison.lignes.map((ligne, index) => (
                <Fragment key={ligne.cle}>
                  {comparaison.lignes[index - 1]?.groupe !== ligne.groupe ? (
                    <tr>
                      <th
                        scope="colgroup"
                        colSpan={nombreColonnes}
                        style={{ textAlign: "left", paddingTop: "0.8rem" }}
                      >
                        {LIBELLES_GROUPE[ligne.groupe]}
                      </th>
                    </tr>
                  ) : null}
                  <tr data-metrique={ligne.cle} data-groupe={ligne.groupe}>
                    <th scope="row" style={{ textAlign: "left" }}>
                      {ligne.libelle}
                    </th>
                    {ligne.valeurs.map((valeur) => (
                      <td key={valeur.annee} data-annee={valeur.annee}>
                        {ligne.unite === "taux"
                          ? formatTaux(valeur.valeur)
                          : formatNombre(valeur.valeur)}
                      </td>
                    ))}
                    {ligne.ecarts.map((ecart) => (
                      <Fragment key={ecart.annee}>
                        <td data-ecart={ecart.annee}>
                          {formatEcart(ecart.ecart, ligne.unite)}
                        </td>
                        <td data-ecart-pourcentage={ecart.annee}>
                          {formatEcartPourcentage(ecart.ecartPourcentage)}
                        </td>
                      </Fragment>
                    ))}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>

          {tableau.graphiques.map((graphique) => (
            <GraphiqueBarres
              key={graphique.unite}
              graphique={graphique}
              annees={comparaison.annees}
            />
          ))}

          <details>
            <summary>Définitions</summary>
            <ul>
              <li>
                Jours ouvrés : lundi à vendredi hors jours fériés, sur la
                période de l’année civile à laquelle le collaborateur appartient
                (dates d’entrée et de sortie, date du jour pour l’année en
                cours).
              </li>
              <li>
                Taux de présence : jours ouvrés sans absence ÷ jours ouvrés.
              </li>
              <li>
                Taux de télétravail : jours de télétravail ÷ jours ouvrés sans
                absence. Pour une équipe, les taux sont calculés sur la somme
                des jours de ses membres.
              </li>
              <li>
                Jours par catégorie : jours ouvrés couverts par les entrées
                retenues du planning, sans déduire les absences ; un jour en
                conflit non arbitré compte dans chaque catégorie retenue.
              </li>
              <li>
                Écart : valeur de l’année moins valeur de l’année de référence
                (points de pourcentage pour les taux), puis variation relative
                en pourcentage de la référence.
              </li>
              <li>
                L’équipe est celle des collaborateurs actuels : l’historique des
                affectations n’est pas conservé.
              </li>
            </ul>
          </details>
        </section>
      ) : null}
    </main>
  );
}
