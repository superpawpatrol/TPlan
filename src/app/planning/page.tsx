import Link from "next/link";
import { GrillePlanning } from "@/components/GrillePlanning";
import { presenterAbsence } from "@/lib/absences/affichage";
import { chargerAbsencesPlanning } from "@/lib/absences/service";
import { creerLecteur, creerStockage } from "@/lib/calendrier/depot";
import { aujourdhuiParis } from "@/lib/calendrier/dates";
import { obtenirCalendrier } from "@/lib/calendrier/synchronisation";
import { ecritureOrganisationActivee, lireSourcesCalendrier } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import {
  listerDepartements,
  listerEquipes,
  lireZoneParDefaut,
} from "@/lib/organisation/service";
import { detecterConflits } from "@/lib/planning/assignations";
import {
  calculerPeriode,
  construireGrille,
  decalerReference,
  type AbsenceGrille,
} from "@/lib/planning/grille";
import { chargerCollaborateursPlanning } from "@/lib/planning/depot";
import {
  construireLien,
  lireParametresPlanning,
} from "@/lib/planning/parametres";
import { chargerEntrees, listerCategories } from "@/lib/planning/service";
import { arbitrerAction, creerAssignationAction } from "./actions";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Horloge définie hors du rendu : le lint interdit les appels impurs dans le
// composant.
function maintenant(): number {
  return Date.now();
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

function ChampsCommuns(props: {
  categories: { id: string; nom: string }[];
  date: string;
  retour: string;
}) {
  const { categories, date, retour } = props;
  return (
    <>
      <input type="hidden" name="retour" value={retour} />
      <label>
        Catégorie{" "}
        <select name="categorieId" required defaultValue="">
          <option value="" disabled>
            Choisir
          </option>
          {categories.map((categorie) => (
            <option key={categorie.id} value={categorie.id}>
              {categorie.nom}
            </option>
          ))}
        </select>
      </label>{" "}
      <label>
        Du <input type="date" name="dateDebut" required defaultValue={date} />
      </label>{" "}
      <label>
        Au <input type="date" name="dateFin" required defaultValue={date} />
      </label>{" "}
    </>
  );
}

export default async function PagePlanning({ searchParams }: Props) {
  const brut = await searchParams;
  const message = premier(brut.message);
  const erreur = premier(brut.erreur);
  const parametres = lireParametresPlanning(brut, aujourdhuiParis());
  const periode = calculerPeriode(parametres.vue, parametres.dateReference);
  const db = obtenirDb();
  const zoneParDefaut = await lireZoneParDefaut(db);
  const [departements, equipes, collaborateurs, calendrier, categories] =
    await Promise.all([
      listerDepartements(db),
      listerEquipes(db),
      chargerCollaborateursPlanning(db, parametres, zoneParDefaut),
      obtenirCalendrier(periode, {
        sources: lireSourcesCalendrier(),
        fetchImpl: fetch,
        stockage: creerStockage(db),
        lecteur: creerLecteur(db),
        maintenant,
      }),
      listerCategories(db, true),
    ]);
  const identifiants = collaborateurs.map((collaborateur) => collaborateur.id);
  const [entrees, absencesChargees] = await Promise.all([
    chargerEntrees(db, periode.debut, periode.fin, identifiants),
    chargerAbsencesPlanning(db, periode.debut, periode.fin, identifiants),
  ]);
  const absences: AbsenceGrille[] = absencesChargees.map((absence) => ({
    id: absence.id,
    collaborateurId: absence.collaborateurId,
    ...presenterAbsence(absence.typeNom, absence.famille),
    dateDebut: absence.dateDebut,
    dateFin: absence.dateFin,
    portionDebut: absence.portionDebut,
    portionFin: absence.portionFin,
  }));
  const grille = construireGrille(
    periode,
    collaborateurs,
    calendrier.donnees,
    entrees,
    absences,
  );
  const conflits = detecterConflits(entrees, periode.debut, periode.fin);
  const categoriesActives = categories.filter((categorie) => !categorie.archivee);
  const legende = categories.filter(
    (categorie) =>
      !categorie.archivee ||
      entrees.some((entree) => entree.categorieId === categorie.id),
  );
  const zonesAffichees = [
    ...new Set(collaborateurs.map((c) => c.zone).filter((zone) => zone)),
  ].sort();
  const ecriture = ecritureOrganisationActivee();
  const retour = construireLien(parametres);

  return (
    <main
      style={{
        fontFamily: "sans-serif",
        margin: "2rem auto",
        maxWidth: "90rem",
        padding: "0 1rem",
      }}
    >
      <h1>Planning d’équipe</h1>
      <p>
        <Link href="/">Accueil</Link> ·{" "}
        <Link href="/organisation">Organisation</Link> ·{" "}
        <Link href="/categories">Catégories</Link> ·{" "}
        <Link href="/absences">Absences</Link>
      </p>
      {message ? <p role="status">{message}</p> : null}
      {erreur ? (
        <p role="alert" style={{ color: "#B71C1C" }}>
          {erreur}
        </p>
      ) : null}

      <form method="get" action="/planning">
        <label>
          Vue{" "}
          <select name="vue" defaultValue={parametres.vue}>
            <option value="mois">Mois</option>
            <option value="semaine">Semaine</option>
          </select>
        </label>{" "}
        <label>
          Date{" "}
          <input
            type="date"
            name="date"
            defaultValue={parametres.dateReference}
          />
        </label>{" "}
        <label>
          Département{" "}
          <select
            name="departement"
            defaultValue={parametres.departementId ?? ""}
          >
            <option value="">Tous</option>
            {departements.map((departement) => (
              <option key={departement.id} value={departement.id}>
                {departement.nom}
              </option>
            ))}
          </select>
        </label>{" "}
        <label>
          Équipe{" "}
          <select name="equipe" defaultValue={parametres.equipeId ?? ""}>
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
        <a
          href={construireLien(parametres, {
            dateReference: decalerReference(
              parametres.vue,
              parametres.dateReference,
              -1,
            ),
          })}
        >
          ← Période précédente
        </a>{" "}
        <strong data-testid="periode">
          du {formaterDate(periode.debut)} au {formaterDate(periode.fin)}
        </strong>{" "}
        <a
          href={construireLien(parametres, {
            dateReference: decalerReference(
              parametres.vue,
              parametres.dateReference,
              1,
            ),
          })}
        >
          Période suivante →
        </a>
      </p>

      {calendrier.avertissements.map((avertissement) => (
        <p
          key={avertissement}
          role="alert"
          data-testid="avertissement-calendrier"
          style={{ color: "#E65100" }}
        >
          {avertissement}
        </p>
      ))}

      <p data-testid="zones-affichees">
        {zonesAffichees.length > 0
          ? `Zone scolaire affichée : ${zonesAffichees.map((zone) => `Zone ${zone}`).join(", ")}.`
          : "Aucune zone scolaire définie : les vacances ne sont pas affichées."}
      </p>

      {grille.lignes.length > 0 ? (
        <GrillePlanning grille={grille} legende={legende} />
      ) : (
        <p>Aucun collaborateur à afficher.</p>
      )}

      {conflits.length > 0 ? (
        <section data-testid="conflits">
          <h2>Conflits à arbitrer</h2>
          <p>
            Plusieurs catégories couvrent le même jour : le manager choisit celle
            à retenir.
          </p>
          <ul>
            {conflits.map((conflit) => (
              <li
                key={`${conflit.collaborateurId}-${conflit.dateDebut}-${conflit.entreeIds.join("-")}`}
              >
                {collaborateurs.find((c) => c.id === conflit.collaborateurId)?.nom}{" "}
                – du {formaterDate(conflit.dateDebut)} au{" "}
                {formaterDate(conflit.dateFin)} :
                {conflit.entreeIds.map((entreeId) => (
                  <form
                    key={entreeId}
                    action={arbitrerAction}
                    style={{ display: "inline", marginLeft: "0.5rem" }}
                  >
                    <input type="hidden" name="entreeId" value={entreeId} />
                    <input type="hidden" name="retour" value={retour} />
                    <button type="submit" disabled={!ecriture}>
                      Retenir{" "}
                      {entrees.find((entree) => entree.id === entreeId)?.categorieNom}
                    </button>
                  </form>
                ))}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <details style={{ marginTop: "1rem" }}>
        <summary>Assigner une catégorie</summary>
        {ecriture ? null : (
          <p role="note">
            L’écriture est désactivée : l’authentification n’est pas encore
            disponible (variable ORGANISATION_ECRITURE_ACTIVEE).
          </p>
        )}
        <form action={creerAssignationAction}>
          <input type="hidden" name="cibleType" value="COLLABORATEUR" />
          <ChampsCommuns
            categories={categoriesActives}
            date={parametres.dateReference}
            retour={retour}
          />
          <label>
            Collaborateur{" "}
            <select name="cibleId" required defaultValue="">
              <option value="" disabled>
                Choisir
              </option>
              {collaborateurs.map((collaborateur) => (
                <option key={collaborateur.id} value={collaborateur.id}>
                  {collaborateur.nom}
                </option>
              ))}
            </select>
          </label>{" "}
          <button type="submit" disabled={!ecriture}>
            Assigner au collaborateur
          </button>
        </form>
        <form action={creerAssignationAction}>
          <input type="hidden" name="cibleType" value="DEPARTEMENT" />
          <ChampsCommuns
            categories={categoriesActives}
            date={parametres.dateReference}
            retour={retour}
          />
          <label>
            Service (département){" "}
            <select name="cibleId" required defaultValue="">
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
          <button type="submit" disabled={!ecriture}>
            Assigner au service
          </button>
        </form>
        <form action={creerAssignationAction}>
          <input type="hidden" name="cibleType" value="ENTREPRISE" />
          <ChampsCommuns
            categories={categoriesActives}
            date={parametres.dateReference}
            retour={retour}
          />
          <button type="submit" disabled={!ecriture}>
            Assigner à toute l’entreprise
          </button>
        </form>
      </details>

      <footer style={{ fontSize: "0.75rem", marginTop: "2rem" }}>
        Données calendaires : jours fériés « API Jours fériés »
        (calendrier.api.gouv.fr) et vacances scolaires « Le calendrier
        scolaire » (data.education.gouv.fr), sous Licence Ouverte 2.0 /
        Etalab 2.0.
      </footer>
    </main>
  );
}
