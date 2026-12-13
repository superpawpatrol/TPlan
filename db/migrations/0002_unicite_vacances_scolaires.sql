-- Migration 0002 : unicité des périodes de vacances scolaires (QO-025).
-- Permet l'actualisation idempotente du cache depuis la source officielle.

CREATE UNIQUE INDEX vacances_scolaires_zone_description_debut_idx
  ON vacances_scolaires (zone_code, description, date_debut);
