-- Migration 0004 : types d'absence initiaux et contraintes du Lot 4 (QO-028).
-- Quatre types initiaux (EXG-011), tous en jours ouvrés par défaut (QO-006).

-- Nom de type unique, sans distinction de casse.
CREATE UNIQUE INDEX type_absence_nom_unique_idx ON type_absence (lower(nom));

-- Demi-journées (QO-007) : une absence commence le matin (JOURNEE) ou
-- l'après-midi (APRES_MIDI) de son premier jour, et finit en fin de journée
-- (JOURNEE) ou le matin (MATIN) de son dernier jour.
ALTER TABLE absence
  ADD CONSTRAINT absence_portion_debut_valide
    CHECK (portion_debut IS NULL OR portion_debut IN ('JOURNEE', 'APRES_MIDI'));
ALTER TABLE absence
  ADD CONSTRAINT absence_portion_fin_valide
    CHECK (portion_fin IS NULL OR portion_fin IN ('JOURNEE', 'MATIN'));
ALTER TABLE absence
  ADD CONSTRAINT absence_duree_positive CHECK (duree_calculee >= 0);

-- Lecture des absences par collaborateur et par période (planning, chevauchement).
CREATE INDEX absence_collaborateur_periode_idx
  ON absence (collaborateur_id, date_debut, date_fin);

INSERT INTO type_absence (nom, famille, unite, debite_solde) VALUES
  ('Congé', 'CONGE', 'JOURS_OUVRES', true),
  ('Arrêt maladie', 'MALADIE', 'JOURS_OUVRES', false),
  ('Congé spécial', 'SPECIAL', 'JOURS_OUVRES', false),
  ('Congé parental', 'PARENTAL', 'JOURS_OUVRES', false)
ON CONFLICT DO NOTHING;
