-- Migration 0003 : catégories initiales et contraintes du Lot 3 (QO-027).
-- Quatre catégories initiales (EXG-021), aucune autre par défaut.

-- Nom de catégorie unique, sans distinction de casse.
CREATE UNIQUE INDEX categorie_nom_unique_idx ON categorie (lower(nom));

-- Couleur au format #RRGGBB en majuscules (normalisée par l'application).
ALTER TABLE categorie
  ADD CONSTRAINT categorie_couleur_format CHECK (couleur ~ '^#[0-9A-F]{6}$');

-- Cohérence de la cible : l'entreprise n'a pas d'identifiant de cible,
-- un collaborateur ou un département en a un.
ALTER TABLE assignation
  ADD CONSTRAINT assignation_cible_coherente CHECK (
    (cible_type = 'ENTREPRISE' AND cible_id IS NULL)
    OR (cible_type <> 'ENTREPRISE' AND cible_id IS NOT NULL)
  );

-- Lecture du planning par collaborateur et par période.
CREATE INDEX entree_planning_collaborateur_periode_idx
  ON entree_planning (collaborateur_id, date_debut, date_fin);

INSERT INTO categorie (nom, couleur) VALUES
  ('Télétravail', '#00897B'),
  ('Déplacement', '#F4511E'),
  ('Jour d''école', '#8E24AA'),
  ('Intervention', '#FB8C00')
ON CONFLICT DO NOTHING;
