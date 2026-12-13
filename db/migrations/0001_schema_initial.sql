-- Migration 0001 : schéma initial, conforme à docs/specs/03-modele-donnees.md.
-- Aucune donnée métier : seuls les référentiels fixes des zones sont insérés.
-- Contraintes déduites du modèle (nullité, unicité, valeurs par défaut) :
-- voir la section « Persistance » de la PR du Lot 1 et QO-024.
-- PostgreSQL 13 ou plus est requis (gen_random_uuid).

CREATE TABLE zone_scolaire (
  code text PRIMARY KEY CHECK (code IN ('A', 'B', 'C'))
);

CREATE TABLE zone_ferie (
  code text PRIMARY KEY
);

CREATE TABLE departement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  couleur text NOT NULL
);

CREATE TABLE equipe (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  departement_id uuid NOT NULL REFERENCES departement (id),
  nom text NOT NULL,
  couleur text NOT NULL
);

CREATE TABLE collaborateur (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  equipe_id uuid NOT NULL REFERENCES equipe (id),
  manager_id uuid REFERENCES collaborateur (id),
  zone_scolaire_code text REFERENCES zone_scolaire (code),
  nom text NOT NULL,
  email text NOT NULL UNIQUE,
  mot_de_passe_hache text NOT NULL,
  echecs_connexion integer NOT NULL DEFAULT 0 CHECK (echecs_connexion >= 0),
  verrouille boolean NOT NULL DEFAULT false,
  role text NOT NULL CHECK (role IN ('COLLABORATEUR', 'MANAGER', 'ADMINISTRATEUR')),
  date_entree date NOT NULL,
  date_sortie date,
  heures_par_jour numeric(5, 2) NOT NULL DEFAULT 7 CHECK (heures_par_jour > 0),
  quota_teletravail numeric(5, 2) CHECK (quota_teletravail >= 0),
  CHECK (date_sortie IS NULL OR date_sortie >= date_entree)
);

CREATE TABLE parametres_entreprise (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_scolaire_code text NOT NULL REFERENCES zone_scolaire (code)
);

CREATE TABLE categorie (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  couleur text NOT NULL,
  archivee boolean NOT NULL DEFAULT false
);

CREATE TABLE assignation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  categorie_id uuid NOT NULL REFERENCES categorie (id),
  cible_type text NOT NULL CHECK (cible_type IN ('COLLABORATEUR', 'DEPARTEMENT', 'ENTREPRISE')),
  cible_id uuid,
  date_debut date NOT NULL,
  date_fin date NOT NULL,
  CHECK (date_fin >= date_debut)
);

CREATE TABLE type_absence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  famille text NOT NULL CHECK (famille IN ('CONGE', 'MALADIE', 'SPECIAL', 'PARENTAL')),
  unite text NOT NULL CHECK (unite IN ('JOURS_OUVRES', 'JOURS_OUVRABLES', 'HEURES')),
  debite_solde boolean NOT NULL
);

CREATE TABLE absence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collaborateur_id uuid NOT NULL REFERENCES collaborateur (id),
  type_absence_id uuid NOT NULL REFERENCES type_absence (id),
  date_debut date NOT NULL,
  date_fin date NOT NULL,
  portion_debut text,
  portion_fin text,
  duree_calculee numeric(6, 2) NOT NULL,
  CHECK (date_fin >= date_debut)
);

CREATE TABLE entree_planning (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collaborateur_id uuid NOT NULL REFERENCES collaborateur (id),
  categorie_id uuid NOT NULL REFERENCES categorie (id),
  assignation_id uuid REFERENCES assignation (id),
  date_debut date NOT NULL,
  date_fin date NOT NULL,
  portion text NOT NULL DEFAULT 'JOURNEE' CHECK (portion IN ('JOURNEE', 'MATIN', 'APRES_MIDI')),
  retenue boolean NOT NULL DEFAULT true,
  CHECK (date_fin >= date_debut)
);

CREATE TABLE solde (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collaborateur_id uuid NOT NULL REFERENCES collaborateur (id),
  type_absence_id uuid NOT NULL REFERENCES type_absence (id),
  annee integer NOT NULL,
  acquis numeric(6, 2) NOT NULL DEFAULT 0,
  report numeric(6, 2) NOT NULL DEFAULT 0,
  UNIQUE (collaborateur_id, type_absence_id, annee)
);

CREATE TABLE jour_ferie (
  date date PRIMARY KEY,
  zone_code text NOT NULL REFERENCES zone_ferie (code),
  libelle text NOT NULL
);

CREATE TABLE vacances_scolaires (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_code text NOT NULL REFERENCES zone_scolaire (code),
  description text NOT NULL,
  date_debut date NOT NULL,
  date_fin_reprise date NOT NULL,
  annee_scolaire text NOT NULL,
  CHECK (date_fin_reprise >= date_debut)
);

INSERT INTO zone_scolaire (code) VALUES ('A'), ('B'), ('C');
INSERT INTO zone_ferie (code) VALUES ('metropole');
