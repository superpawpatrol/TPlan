-- Migration 0005 : journal d'audit des modifications de solde et contraintes
-- du Lot 5 (QO-029). Aucune donnée insérée.

-- Droits saisis manuellement : valeurs positives ou nulles (QO-029).
ALTER TABLE solde
  ADD CONSTRAINT solde_acquis_positif CHECK (acquis >= 0);
ALTER TABLE solde
  ADD CONSTRAINT solde_report_positif CHECK (report >= 0);

-- Une ligne par champ modifié (acquis ou report). L'ancienne valeur est vide
-- à la création de la ligne solde ; l'auteur est vide tant que
-- l'authentification (EXG-029) n'est pas livrée. Le journal est en lecture
-- seule : l'application n'expose ni modification ni suppression.
CREATE TABLE journal_solde (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collaborateur_id uuid NOT NULL REFERENCES collaborateur (id),
  type_absence_id uuid NOT NULL REFERENCES type_absence (id),
  annee integer NOT NULL,
  champ text NOT NULL CHECK (champ IN ('ACQUIS', 'REPORT')),
  ancienne_valeur numeric(6, 2) CHECK (ancienne_valeur >= 0),
  nouvelle_valeur numeric(6, 2) NOT NULL CHECK (nouvelle_valeur >= 0),
  modifie_le timestamptz NOT NULL DEFAULT now(),
  auteur_id uuid REFERENCES collaborateur (id)
);

-- Lecture du journal par collaborateur et par année.
CREATE INDEX journal_solde_collaborateur_annee_idx
  ON journal_solde (collaborateur_id, annee, modifie_le);
