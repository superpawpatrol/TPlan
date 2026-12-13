import Link from "next/link";
import { ZONES_SCOLAIRES } from "@/lib/calendrier/types";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import {
  listerCollaborateurs,
  listerDepartements,
  listerEquipes,
  lireZoneParDefaut,
} from "@/lib/organisation/service";
import { ROLES } from "@/lib/organisation/validation";
import {
  creerCollaborateurAction,
  creerDepartementAction,
  creerEquipeAction,
  definirZoneAction,
  modifierCollaborateurAction,
  modifierDepartementAction,
  modifierEquipeAction,
  supprimerCollaborateurAction,
  supprimerDepartementAction,
  supprimerEquipeAction,
} from "./actions";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function premier(valeur: string | string[] | undefined): string | undefined {
  return Array.isArray(valeur) ? valeur[0] : valeur;
}

function Pastille({ couleur }: { couleur: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: "0.9em",
        height: "0.9em",
        borderRadius: "50%",
        background: couleur,
        marginRight: "0.4em",
      }}
    />
  );
}

interface ValeurCollaborateur {
  nom: string;
  email: string;
  equipeId: string;
  managerId: string | null;
  zoneScolaireCode: string | null;
  role: string;
  dateEntree: string;
  dateSortie: string | null;
}

function ChampsCollaborateur(props: {
  equipes: { id: string; nom: string }[];
  collaborateurs: { id: string; nom: string }[];
  valeur?: ValeurCollaborateur;
}) {
  const { equipes, collaborateurs, valeur } = props;
  return (
    <>
      <label>
        Nom <input name="nom" required defaultValue={valeur?.nom} />
      </label>{" "}
      <label>
        E-mail{" "}
        <input name="email" type="email" required defaultValue={valeur?.email} />
      </label>{" "}
      <label>
        Équipe{" "}
        <select name="equipeId" required defaultValue={valeur?.equipeId ?? ""}>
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
        Rôle{" "}
        <select name="role" defaultValue={valeur?.role ?? "COLLABORATEUR"}>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </label>{" "}
      <label>
        Manager{" "}
        <select name="managerId" defaultValue={valeur?.managerId ?? ""}>
          <option value="">Aucun</option>
          {collaborateurs.map((collaborateur) => (
            <option key={collaborateur.id} value={collaborateur.id}>
              {collaborateur.nom}
            </option>
          ))}
        </select>
      </label>{" "}
      <label>
        Zone scolaire{" "}
        <select
          name="zoneScolaireCode"
          defaultValue={valeur?.zoneScolaireCode ?? ""}
        >
          <option value="">Zone par défaut</option>
          {ZONES_SCOLAIRES.map((zone) => (
            <option key={zone} value={zone}>
              Zone {zone}
            </option>
          ))}
        </select>
      </label>{" "}
      <label>
        Date d’entrée{" "}
        <input
          name="dateEntree"
          type="date"
          required
          defaultValue={valeur?.dateEntree}
        />
      </label>{" "}
      <label>
        Date de sortie{" "}
        <input
          name="dateSortie"
          type="date"
          defaultValue={valeur?.dateSortie ?? ""}
        />
      </label>{" "}
    </>
  );
}

export default async function PageOrganisation({ searchParams }: Props) {
  const parametres = await searchParams;
  const message = premier(parametres.message);
  const erreur = premier(parametres.erreur);
  const db = obtenirDb();
  const [departements, equipes, collaborateurs, zoneParDefaut] =
    await Promise.all([
      listerDepartements(db),
      listerEquipes(db),
      listerCollaborateurs(db),
      lireZoneParDefaut(db),
    ]);
  const ecriture = ecritureOrganisationActivee();

  return (
    <main
      style={{
        fontFamily: "sans-serif",
        margin: "2rem auto",
        maxWidth: "60rem",
        padding: "0 1rem",
      }}
    >
      <h1>Organisation</h1>
      <p>
        <Link href="/">Accueil</Link> · <Link href="/planning">Planning</Link>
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
        <h2>Zone scolaire par défaut</h2>
        <form action={definirZoneAction}>
          <select name="zoneScolaireCode" defaultValue={zoneParDefaut ?? ""}>
            <option value="">Aucune</option>
            {ZONES_SCOLAIRES.map((zone) => (
              <option key={zone} value={zone}>
                Zone {zone}
              </option>
            ))}
          </select>{" "}
          <button type="submit" disabled={!ecriture}>
            Enregistrer
          </button>
        </form>
      </section>

      <section>
        <h2>Départements</h2>
        <form action={creerDepartementAction}>
          <label>
            Nom <input name="nom" required />
          </label>{" "}
          <label>
            Couleur{" "}
            <input name="couleur" type="color" defaultValue="#1E88E5" />
          </label>{" "}
          <button type="submit" disabled={!ecriture}>
            Créer
          </button>
        </form>
        <ul>
          {departements.map((departement) => (
            <li key={departement.id}>
              <Pastille couleur={departement.couleur} />
              {departement.nom}
              <details>
                <summary>Modifier</summary>
                <form action={modifierDepartementAction}>
                  <input type="hidden" name="id" value={departement.id} />
                  <input name="nom" required defaultValue={departement.nom} />{" "}
                  <input
                    name="couleur"
                    type="color"
                    defaultValue={departement.couleur}
                  />{" "}
                  <button type="submit" disabled={!ecriture}>
                    Enregistrer
                  </button>
                </form>
                <form action={supprimerDepartementAction}>
                  <input type="hidden" name="id" value={departement.id} />
                  <button type="submit" disabled={!ecriture}>
                    Supprimer
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Équipes</h2>
        <form action={creerEquipeAction}>
          <label>
            Département{" "}
            <select name="departementId" required defaultValue="">
              <option value="" disabled>
                Choisir
              </option>
              {departements.map((departement) => (
                <option key={departement.id} value={departement.id}>
                  {departement.nom}
                </option>
              ))}
            </select>
          </label>{" "}
          <label>
            Nom <input name="nom" required />
          </label>{" "}
          <label>
            Couleur{" "}
            <input name="couleur" type="color" defaultValue="#43A047" />
          </label>{" "}
          <button type="submit" disabled={!ecriture}>
            Créer
          </button>
        </form>
        <ul>
          {equipes.map((equipe) => (
            <li key={equipe.id}>
              <Pastille couleur={equipe.couleur} />
              {equipe.nom} ({equipe.departementNom})
              <details>
                <summary>Modifier</summary>
                <form action={modifierEquipeAction}>
                  <input type="hidden" name="id" value={equipe.id} />
                  <select
                    name="departementId"
                    required
                    defaultValue={equipe.departementId}
                  >
                    {departements.map((departement) => (
                      <option key={departement.id} value={departement.id}>
                        {departement.nom}
                      </option>
                    ))}
                  </select>{" "}
                  <input name="nom" required defaultValue={equipe.nom} />{" "}
                  <input
                    name="couleur"
                    type="color"
                    defaultValue={equipe.couleur}
                  />{" "}
                  <button type="submit" disabled={!ecriture}>
                    Enregistrer
                  </button>
                </form>
                <form action={supprimerEquipeAction}>
                  <input type="hidden" name="id" value={equipe.id} />
                  <button type="submit" disabled={!ecriture}>
                    Supprimer
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Collaborateurs</h2>
        <form action={creerCollaborateurAction}>
          <ChampsCollaborateur equipes={equipes} collaborateurs={collaborateurs} />
          <button type="submit" disabled={!ecriture}>
            Créer
          </button>
        </form>
        <ul>
          {collaborateurs.map((collaborateur) => (
            <li key={collaborateur.id}>
              {collaborateur.nom} – {collaborateur.equipeNom} –{" "}
              {collaborateur.role}
              <details>
                <summary>Modifier</summary>
                <form action={modifierCollaborateurAction}>
                  <input type="hidden" name="id" value={collaborateur.id} />
                  <ChampsCollaborateur
                    equipes={equipes}
                    collaborateurs={collaborateurs.filter(
                      (autre) => autre.id !== collaborateur.id,
                    )}
                    valeur={collaborateur}
                  />
                  <button type="submit" disabled={!ecriture}>
                    Enregistrer
                  </button>
                </form>
                <form action={supprimerCollaborateurAction}>
                  <input type="hidden" name="id" value={collaborateur.id} />
                  <button type="submit" disabled={!ecriture}>
                    Supprimer
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
