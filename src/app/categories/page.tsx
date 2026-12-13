import Link from "next/link";
import { ecritureOrganisationActivee } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import { listerCategories } from "@/lib/planning/service";
import {
  creerCategorieAction,
  modifierCategorieAction,
} from "../planning/actions";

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
        background: couleur,
        marginRight: "0.4em",
      }}
    />
  );
}

export default async function PageCategories({ searchParams }: Props) {
  const parametres = await searchParams;
  const message = premier(parametres.message);
  const erreur = premier(parametres.erreur);
  const categories = await listerCategories(obtenirDb(), true);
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
      <h1>Catégories</h1>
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
        <h2>Nouvelle catégorie</h2>
        <form action={creerCategorieAction}>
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
      </section>

      <section>
        <h2>Catégories existantes</h2>
        <p>
          Une catégorie archivée reste visible dans l’historique du planning
          mais n’est plus proposée à l’assignation.
        </p>
        <ul data-testid="liste-categories">
          {categories.map((categorie) => (
            <li key={categorie.id}>
              <Pastille couleur={categorie.couleur} />
              {categorie.nom}
              {categorie.archivee ? " (archivée)" : ""}
              <details>
                <summary>Modifier</summary>
                <form action={modifierCategorieAction}>
                  <input type="hidden" name="id" value={categorie.id} />
                  <input name="nom" required defaultValue={categorie.nom} />{" "}
                  <input
                    name="couleur"
                    type="color"
                    defaultValue={categorie.couleur}
                  />{" "}
                  <label>
                    <input
                      name="archivee"
                      type="checkbox"
                      defaultChecked={categorie.archivee}
                    />{" "}
                    Archivée
                  </label>{" "}
                  <button type="submit" disabled={!ecriture}>
                    Enregistrer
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
