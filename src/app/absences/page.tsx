import Link from "next/link";
import { LIBELLES_UNITE, presenterAbsence } from "@/lib/absences/affichage";
import { listerAbsences, listerTypesAbsence } from "@/lib/absences/service";
import { aujourdhuiParis } from "@/lib/calendrier/dates";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import { chargerCollaborateursPlanning } from "@/lib/planning/depot";
import {
  creerAbsenceAction,
  creerTypeAbsenceAction,
  modifierTypeAbsenceAction,
} from "./actions";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function premier(valeur: string | string[] | undefined): string | undefined {
  return Array.isArray(valeur) ? valeur[0] : valeur;
}

function formaterDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

const FAMILLES = [
  { code: "CONGE", libelle: "Congé" },
  { code: "MALADIE", libelle: "Maladie (sans motif)" },
  { code: "SPECIAL", libelle: "Congé spécial" },
  { code: "PARENTAL", libelle: "Congé parental" },
];

const UNITES = [
  { code: "JOURS_OUVRES", libelle: "Jours ouvrés" },
  { code: "JOURS_OUVRABLES", libelle: "Jours ouvrables" },
  { code: "HEURES", libelle: "Heures" },
];

function ChampsType(props: {
  nom?: string;
  famille?: string;
  unite?: string;
  debiteSolde?: boolean;
}) {
  return (
    <>
      <label>
        Nom <input name="nom" required defaultValue={props.nom} />
      </label>{" "}
      <label>
        Famille{" "}
        <select name="famille" defaultValue={props.famille ?? "CONGE"}>
          {FAMILLES.map((famille) => (
            <option key={famille.code} value={famille.code}>
              {famille.libelle}
            </option>
          ))}
        </select>
      </label>{" "}
      <label>
        Unité de décompte{" "}
        <select name="unite" defaultValue={props.unite ?? "JOURS_OUVRES"}>
          {UNITES.map((unite) => (
            <option key={unite.code} value={unite.code}>
              {unite.libelle}
            </option>
          ))}
        </select>
      </label>{" "}
      <label>
        <input
          name="debiteSolde"
          type="checkbox"
          defaultChecked={props.debiteSolde ?? false}
        />{" "}
        Débite le solde
      </label>{" "}
    </>
  );
}

export default async function PageAbsences({ searchParams }: Props) {
  const brut = await searchParams;
  const message = premier(brut.message);
  const erreur = premier(brut.erreur);
  const anneeBrute = premier(brut.annee);
  const annee =
    anneeBrute && /^\d{4}$/.test(anneeBrute)
      ? anneeBrute
      : aujourdhuiParis().slice(0, 4);
  const retour = `/absences?annee=${annee}`;
  const db = obtenirDb();
  const [types, collaborateurs, absences] = await Promise.all([
    listerTypesAbsence(db),
    chargerCollaborateursPlanning(
      db,
      { equipeId: null, departementId: null },
      null,
    ),
    listerAbsences(db, {
      collaborateurId: null,
      debut: `${annee}-01-01`,
      fin: `${annee}-12-31`,
    }),
  ]);
  const personnes = [...collaborateurs].sort((a, b) =>
    a.nom.localeCompare(b.nom, "fr"),
  );
  const noms = new Map(personnes.map((personne) => [personne.id, personne.nom]));
  const ecriture = ecritureOrganisationActivee();

  return (
    <main
      style={{
        fontFamily: "sans-serif",
        margin: "2rem auto",
        maxWidth: "70rem",
        padding: "0 1rem",
      }}
    >
      <h1>Congés et absences</h1>
      <p>
        <Link href="/">Accueil</Link> · <Link href="/planning">Planning</Link>{" "}
        · <Link href="/soldes">Soldes</Link> ·{" "}
        <Link href="/tableau-de-bord">Tableau de bord</Link>
      </p>
      {message ? <p role="status">{message}</p> : null}
      {erreur ? (
        <p role="alert" style={{ color: "#B71C1C" }}>
          {erreur}
        </p>
      ) : null}
      {ecriture ? null : (
        <p role="note">
          L’écriture est désactivée : l’authentification n’est pas encore
          disponible (variable ORGANISATION_ECRITURE_ACTIVEE).
        </p>
      )}

      <section>
        <h2>Saisir une absence</h2>
        <p>
          Aucune validation n’est nécessaire : l’absence est enregistrée
          directement. Aucun motif n’est demandé.
        </p>
        <form action={creerAbsenceAction}>
          <input type="hidden" name="retour" value={retour} />
          <label>
            Collaborateur{" "}
            <select name="collaborateurId" required defaultValue="">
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
            Type{" "}
            <select name="typeAbsenceId" required defaultValue="">
              <option value="" disabled>
                Choisir
              </option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.nom} ({LIBELLES_UNITE[type.unite]})
                </option>
              ))}
            </select>
          </label>{" "}
          <label>
            Du <input type="date" name="dateDebut" required />
          </label>{" "}
          <label>
            Début{" "}
            <select name="portionDebut" defaultValue="JOURNEE">
              <option value="JOURNEE">Dès le matin</option>
              <option value="APRES_MIDI">À partir de l’après-midi</option>
            </select>
          </label>{" "}
          <label>
            Au <input type="date" name="dateFin" required />
          </label>{" "}
          <label>
            Fin{" "}
            <select name="portionFin" defaultValue="JOURNEE">
              <option value="JOURNEE">Fin de journée</option>
              <option value="MATIN">Jusqu’à midi</option>
            </select>
          </label>{" "}
          <button type="submit" disabled={!ecriture}>
            Enregistrer
          </button>
        </form>
      </section>

      <section>
        <h2>Absences de l’année {annee}</h2>
        <form method="get" action="/absences">
          <label>
            Année{" "}
            <input name="annee" type="number" min="2000" max="2100" defaultValue={annee} />
          </label>{" "}
          <button type="submit">Afficher</button>
        </form>
        {absences.length > 0 ? (
          <table data-testid="liste-absences" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th scope="col">Collaborateur</th>
                <th scope="col">Type</th>
                <th scope="col">Du</th>
                <th scope="col">Au</th>
                <th scope="col">Durée</th>
              </tr>
            </thead>
            <tbody>
              {absences.map((absence) => (
                <tr key={absence.id}>
                  <td>{noms.get(absence.collaborateurId) ?? "Collaborateur inconnu"}</td>
                  <td>
                    {presenterAbsence(absence.typeNom, absence.famille).libelle}
                  </td>
                  <td>
                    {formaterDate(absence.dateDebut)}
                    {absence.portionDebut === "APRES_MIDI" ? " (après-midi)" : ""}
                  </td>
                  <td>
                    {formaterDate(absence.dateFin)}
                    {absence.portionFin === "MATIN" ? " (matin)" : ""}
                  </td>
                  <td>
                    {String(absence.dureeCalculee).replace(".", ",")}{" "}
                    {LIBELLES_UNITE[absence.unite]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Aucune absence pour cette année.</p>
        )}
      </section>

      <section>
        <h2>Types d’absence</h2>
        <p>
          L’unité de décompte d’un type ne peut plus changer dès qu’une
          absence de ce type existe. Les jours fériés de France métropolitaine
          sont exclus du décompte.
        </p>
        <ul data-testid="liste-types">
          {types.map((type) => (
            <li key={type.id}>
              {type.nom} – {LIBELLES_UNITE[type.unite]}
              {type.debiteSolde ? ", débite le solde" : ""}
              <details>
                <summary>Modifier</summary>
                <form action={modifierTypeAbsenceAction}>
                  <input type="hidden" name="id" value={type.id} />
                  <input type="hidden" name="retour" value={retour} />
                  <ChampsType
                    nom={type.nom}
                    famille={type.famille}
                    unite={type.unite}
                    debiteSolde={type.debiteSolde}
                  />
                  <button type="submit" disabled={!ecriture}>
                    Enregistrer
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
        <h3>Nouveau type</h3>
        <form action={creerTypeAbsenceAction}>
          <input type="hidden" name="retour" value={retour} />
          <ChampsType />
          <button type="submit" disabled={!ecriture}>
            Créer
          </button>
        </form>
      </section>
    </main>
  );
}
