import Link from "next/link";
import { GrillePlanning } from "@/components/GrillePlanning";
import { creerLecteur, creerStockage } from "@/lib/calendrier/depot";
import { aujourdhuiParis } from "@/lib/calendrier/dates";
import { obtenirCalendrier } from "@/lib/calendrier/synchronisation";
import { lireSourcesCalendrier } from "@/lib/config";
import { obtenirDb } from "@/lib/db";
import {
  listerDepartements,
  listerEquipes,
  lireZoneParDefaut,
} from "@/lib/organisation/service";
import {
  calculerPeriode,
  construireGrille,
  decalerReference,
} from "@/lib/planning/grille";
import { chargerCollaborateursPlanning } from "@/lib/planning/depot";
import {
  construireLien,
  lireParametresPlanning,
} from "@/lib/planning/parametres";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Horloge définie hors du rendu : le lint interdit les appels impurs dans le
// composant.
function maintenant(): number {
  return Date.now();
}

function formaterDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export default async function PagePlanning({ searchParams }: Props) {
  const parametres = lireParametresPlanning(
    await searchParams,
    aujourdhuiParis(),
  );
  const periode = calculerPeriode(parametres.vue, parametres.dateReference);
  const db = obtenirDb();
  const zoneParDefaut = await lireZoneParDefaut(db);
  const [departements, equipes, collaborateurs, calendrier] = await Promise.all(
    [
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
    ],
  );
  const grille = construireGrille(periode, collaborateurs, calendrier.donnees);
  const zonesAffichees = [
    ...new Set(collaborateurs.map((c) => c.zone).filter((zone) => zone)),
  ].sort();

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
        <Link href="/organisation">Organisation</Link>
      </p>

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
        <GrillePlanning grille={grille} />
      ) : (
        <p>Aucun collaborateur à afficher.</p>
      )}

      <footer style={{ fontSize: "0.75rem", marginTop: "2rem" }}>
        Données calendaires : jours fériés « API Jours fériés »
        (calendrier.api.gouv.fr) et vacances scolaires « Le calendrier
        scolaire » (data.education.gouv.fr), sous Licence Ouverte 2.0 /
        Etalab 2.0.
      </footer>
    </main>
  );
}
