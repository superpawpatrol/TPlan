import Link from "next/link";
import { LIBELLES_UNITE } from "@/lib/absences/affichage";
import { aujourdhuiParis } from "@/lib/calendrier/dates";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import { listerEquipes } from "@/lib/organisation/service";
import { listerJournal, listerSoldes } from "@/lib/soldes/service";
import { validerFiltresSoldes } from "@/lib/soldes/validation";
import { enregistrerDroitsAction } from "./actions";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function premier(valeur: string | string[] | undefined): string | undefined {
  return Array.isArray(valeur) ? valeur[0] : valeur;
}

function formater(valeur: number): string {
  return String(valeur).replace(".", ",");
}

function formaterDateHeure(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  }).format(date);
}

function formaterDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

const LIBELLES_CHAMP = { ACQUIS: "Acquis", REPORT: "Report" } as const;
const COULEUR_NEGATIF = "#B71C1C";

export default async function PageSoldes({ searchParams }: Props) {
  const brut = await searchParams;
  const message = premier(brut.message);
  const erreur = premier(brut.erreur);
  const aujourdhui = aujourdhuiParis();
  const filtres = validerFiltresSoldes({
    annee: premier(brut.annee),
    equipeId: premier(brut.equipe),
  });
  const erreurFiltre = filtres.ok ? undefined : filtres.erreurs.join(" ");
  const annee =
    filtres.ok && filtres.valeur.annee !== null
      ? filtres.valeur.annee
      : Number(aujourdhui.slice(0, 4));
  const equipeId = filtres.ok ? filtres.valeur.equipeId : null;

  const db = obtenirDb();
  const [resultat, equipes, journal] = await Promise.all([
    listerSoldes(db, { annee, equipeId }, aujourdhui),
    listerEquipes(db),
    listerJournal(db, { collaborateurId: null, annee }),
  ]);
  const affiches = new Set(resultat.lignes.map((ligne) => ligne.collaborateurId));
  const entreesJournal = journal
    .filter((entree) => affiches.has(entree.collaborateurId))
    .slice(0, 50);
  const retour = `/soldes?annee=${annee}${equipeId ? `&equipe=${equipeId}` : ""}`;
  const ecriture = ecritureOrganisationActivee();

  return (
    <main
      style={{
        fontFamily: "sans-serif",
        margin: "2rem auto",
        maxWidth: "80rem",
        padding: "0 1rem",
      }}
    >
      <h1>Soldes de congés</h1>
      <p>
        <Link href="/">Accueil</Link> · <Link href="/planning">Planning</Link>{" "}
        · <Link href="/absences">Absences</Link>
      </p>
      {message ? <p role="status">{message}</p> : null}
      {erreur ? (
        <p role="alert" style={{ color: COULEUR_NEGATIF }}>
          {erreur}
        </p>
      ) : null}
      {erreurFiltre ? (
        <p role="alert" style={{ color: COULEUR_NEGATIF }}>
          {erreurFiltre} Les valeurs par défaut sont utilisées.
        </p>
      ) : null}
      {ecriture ? null : (
        <p role="note">
          L’écriture est désactivée : l’authentification n’est pas encore
          disponible (variable ORGANISATION_ECRITURE_ACTIVEE).
        </p>
      )}

      <form method="get" action="/soldes">
        <label>
          Année civile{" "}
          <input
            name="annee"
            type="number"
            min="2000"
            max="2100"
            defaultValue={annee}
          />
        </label>{" "}
        <label>
          Équipe{" "}
          <select name="equipe" defaultValue={equipeId ?? ""}>
            <option value="">Toutes</option>
            {equipes.map((equipe) => (
              <option key={equipe.id} value={equipe.id}>
                {equipe.nom}
              </option>
            ))}
          </select>
        </label>{" "}
        <button type="submit">Afficher</button>
      </form>

      <p>
        Solde restant = acquis + report − pris − planifié, dans l’unité du type.
        Une absence compte en entier pour l’année de sa date de début ; elle est
        « prise » si elle a commencé au plus tard le {formaterDate(aujourdhui)},
        « planifiée » sinon. L’acquis et le report sont saisis à la main : aucune
        règle d’acquisition ni de report automatique n’est définie.
      </p>

      {resultat.lignes.length > 0 ? (
        <table
          data-testid="soldes"
          style={{ borderCollapse: "collapse", fontSize: "0.9rem" }}
        >
          <thead>
            <tr>
              <th scope="col">Équipe</th>
              <th scope="col">Collaborateur</th>
              <th scope="col">Type</th>
              <th scope="col">Unité</th>
              <th scope="col">Acquis</th>
              <th scope="col">Report</th>
              <th scope="col">Pris</th>
              <th scope="col">Planifié</th>
              <th scope="col">Restant</th>
              <th scope="col">Droits</th>
            </tr>
          </thead>
          <tbody>
            {resultat.lignes.map((ligne) => (
              <tr
                key={`${ligne.collaborateurId}-${ligne.typeAbsenceId}`}
                data-collaborateur={ligne.collaborateurNom}
                data-type={ligne.typeNom}
                data-acquis={ligne.solde.acquis}
                data-report={ligne.solde.report}
                data-pris={ligne.solde.pris}
                data-planifie={ligne.solde.planifie}
                data-restant={ligne.solde.restant}
                data-negatif={ligne.solde.negatif ? "oui" : undefined}
              >
                <td>{ligne.equipeNom}</td>
                <th scope="row" style={{ textAlign: "left" }}>
                  {ligne.collaborateurNom}
                </th>
                <td>{ligne.typeNom}</td>
                <td>{LIBELLES_UNITE[ligne.unite]}</td>
                <td>{formater(ligne.solde.acquis)}</td>
                <td>{formater(ligne.solde.report)}</td>
                <td>{formater(ligne.solde.pris)}</td>
                <td>{formater(ligne.solde.planifie)}</td>
                <td
                  style={{
                    fontWeight: "bold",
                    color: ligne.solde.negatif ? COULEUR_NEGATIF : undefined,
                  }}
                >
                  {formater(ligne.solde.restant)}
                  {ligne.solde.negatif ? " (négatif)" : ""}
                </td>
                <td>
                  <details>
                    <summary>Modifier</summary>
                    <form action={enregistrerDroitsAction}>
                      <input
                        type="hidden"
                        name="collaborateurId"
                        value={ligne.collaborateurId}
                      />
                      <input
                        type="hidden"
                        name="typeAbsenceId"
                        value={ligne.typeAbsenceId}
                      />
                      <input type="hidden" name="annee" value={annee} />
                      <input type="hidden" name="retour" value={retour} />
                      <label>
                        Acquis{" "}
                        <input
                          name="acquis"
                          inputMode="decimal"
                          required
                          size={6}
                          defaultValue={formater(ligne.solde.acquis)}
                        />
                      </label>{" "}
                      <label>
                        Report{" "}
                        <input
                          name="report"
                          inputMode="decimal"
                          required
                          size={6}
                          defaultValue={formater(ligne.solde.report)}
                        />
                      </label>{" "}
                      <button type="submit" disabled={!ecriture}>
                        Enregistrer
                      </button>
                    </form>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {resultat.totaux.map((total) => (
              <tr
                key={total.typeAbsenceId}
                data-total={total.typeNom}
                data-acquis={total.solde.acquis}
                data-report={total.solde.report}
                data-pris={total.solde.pris}
                data-planifie={total.solde.planifie}
                data-restant={total.solde.restant}
                data-negatif={total.solde.negatif ? "oui" : undefined}
              >
                <th scope="row" colSpan={3} style={{ textAlign: "left" }}>
                  Total – {total.typeNom}
                </th>
                <td>{LIBELLES_UNITE[total.unite]}</td>
                <td>{formater(total.solde.acquis)}</td>
                <td>{formater(total.solde.report)}</td>
                <td>{formater(total.solde.pris)}</td>
                <td>{formater(total.solde.planifie)}</td>
                <td
                  style={{
                    fontWeight: "bold",
                    color: total.solde.negatif ? COULEUR_NEGATIF : undefined,
                  }}
                >
                  {formater(total.solde.restant)}
                  {total.solde.negatif ? " (négatif)" : ""}
                </td>
                <td />
              </tr>
            ))}
          </tfoot>
        </table>
      ) : (
        <p>
          Aucun solde à afficher : il faut au moins un collaborateur et un type
          d’absence qui débite le solde.
        </p>
      )}

      <section>
        <h2>Journal des modifications de droits {annee}</h2>
        <p>
          Les 50 modifications les plus récentes des collaborateurs affichés. Le
          journal est en lecture seule ; l’auteur n’est pas renseigné tant que
          l’authentification n’est pas disponible.
        </p>
        {entreesJournal.length > 0 ? (
          <table
            data-testid="journal-soldes"
            style={{ borderCollapse: "collapse", fontSize: "0.9rem" }}
          >
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Collaborateur</th>
                <th scope="col">Type</th>
                <th scope="col">Champ</th>
                <th scope="col">Ancienne valeur</th>
                <th scope="col">Nouvelle valeur</th>
                <th scope="col">Auteur</th>
              </tr>
            </thead>
            <tbody>
              {entreesJournal.map((entree) => (
                <tr
                  key={entree.id}
                  data-champ={entree.champ}
                  data-collaborateur={entree.collaborateurNom}
                >
                  <td>{formaterDateHeure(entree.modifieLe)}</td>
                  <td>{entree.collaborateurNom}</td>
                  <td>{entree.typeNom}</td>
                  <td>{LIBELLES_CHAMP[entree.champ]}</td>
                  <td>
                    {entree.ancienneValeur === null
                      ? "—"
                      : formater(entree.ancienneValeur)}
                  </td>
                  <td>{formater(entree.nouvelleValeur)}</td>
                  <td>{entree.auteurId ?? "Non renseigné"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Aucune modification de droits pour cette année.</p>
        )}
      </section>
    </main>
  );
}
