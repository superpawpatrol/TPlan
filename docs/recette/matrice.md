# Matrice de traçabilité de la recette

Source des exigences : [`docs/specs/02-exigences.md`](../specs/02-exigences.md) (32 exigences). Conventions : QO-031 dans [`docs/specs/questions-ouvertes.md`](../specs/questions-ouvertes.md). Établie le 13 décembre 2026, après la fusion des Lots 0 à 6.

## Lecture de la matrice

- Tests unitaires : fichiers de `tests/` exécutés par `npm test` (Vitest).
- Scénarios de bout en bout : vérifications de `scripts/e2e.mjs`, repérées par l'identifiant d'exigence (par exemple « EXG-013 ») au début de leur message ; exécutées par `npm run e2e` sur la base PostgreSQL éphémère de la CI.
- Statuts : **couvert** (chaque critère d'acceptation de ce qui est développé a au moins un test écrit), **partiel** (une partie seulement), **non couvert** (aucun test écrit, ou fonctionnalité non développée), **hors périmètre** (EXG-015, QO-002).
- Le statut mesure l'existence de tests écrits. Aucun test n'est présenté comme réussi : tous restent « non exécuté localement, à valider par la CI », et le résultat se lit dans l'exécution GitHub Actions concernée.

## Méthode et limites

Les rattachements ont été établis par relecture des fichiers de tests pour le calendrier (`calendrier-synchronisation`), la grille de planning (`planning-grille`), la durée et le chevauchement des absences (`absences-duree`) et la comparaison du tableau de bord ; pour les autres fichiers, d'après leur intitulé et leur objet. Un test cité pour une exigence ne prouve pas que tous ses cas limites sont couverts. La page `/organisation` et les actions de formulaire (création depuis l'interface) ne sont pas testées de bout en bout : seules les API et les pages de lecture le sont.

## Matrice

| Exigence | Prio. | Livrée avec | Tests unitaires | Scénarios de bout en bout | Statut | Remarque |
|----------|-------|------------|-----------------|---------------------------|--------|----------|
| EXG-001 | M | Lot 2 | `organisation-validation`, `organisation-api` | EXG-001 (département, équipe) ; contraintes de suppression ; nettoyage | Couvert | Création, modification et suppression par l'API. |
| EXG-002 | M | Lot 2 | `organisation-validation` | EXG-002 (couleur invalide refusée, couleur d'équipe modifiable) | Partiel | La couleur est stockée et normalisée ; son affichage sur les entrées du planning n'est vérifié par aucun test. |
| EXG-003 | M | Lot 2 | `planning-grille` (une ligne par collaborateur, une colonne par jour) | EXG-003 (31 colonnes en janvier 2027, 7 en vue semaine) | Couvert | |
| EXG-004 | S | Lot 2 | `planning-grille` (tri) | EXG-004 (filtre par équipe et par département) | Couvert | Le filtre est vérifié de bout en bout seulement. |
| EXG-005 | M | Lot 2 | `planning-grille` (1er mai 2026, 1er janvier 2028), `calendrier-sources`, `calendrier-dates` | EXG-005 (1er janvier 2027) | Couvert | France métropolitaine uniquement (QO-010). |
| EXG-006 | M | Lot 2 | `planning-grille` (samedi et dimanche) | EXG-006 (10 week-ends en janvier 2027) | Couvert | |
| EXG-007 | M | Lot 2 | `planning-grille` (zones A, B, C, Noël à cheval sur deux années, zone effective), `calendrier-vacances` | EXG-007 (zone C indiquée, jours de vacances marqués) | Couvert | Vacances d'été non affichées faute de date de reprise (QO-025). |
| EXG-008 | S | Lot 2 | `calendrier-synchronisation` (cache, avertissement, délai de nouvelle tentative, contrôle de cohérence), `calendrier-sources` | EXG-008 (source arrêtée, page disponible avec avertissement) | Couvert | |
| EXG-009 | M | Lot 3 (catégorie) | `planning-assignations`, `planning-grille-categories` | Assignation de la catégorie « Télétravail » à un collaborateur le 9 juin 2026, affichée dans le planning | Partiel | Aucune déclaration par le collaborateur, pas de demi-journée de télétravail, ni quota ni signalement de dépassement (QO-015, QO-017) : le second critère d'acceptation n'est pas couvert. |
| EXG-010 | S | Lot 4 | `planning-grille-absences` | EXG-010 (télétravail et absence distincts) | Couvert | |
| EXG-011 | M | Lot 4 | `absences-validation`, `absences-api`, `absences-affichage` | EXG-011 (absence maladie sans motif), QO-013 (le planning n'affiche jamais le type maladie) | Couvert | L'API expose encore le type d'absence (QO-028, point 7). |
| EXG-012 | M | Lot 4 | `absences-duree` (jours ouvrés, ouvrables, heures) | EXG-012 (14 heures) | Couvert | |
| EXG-013 | M | Lot 4 | `absences-duree` (30 avril au 4 mai 2026 : 2 et 3 jours), `absences-calendrier` | EXG-013 (2 jours ouvrés, 3 jours ouvrables) | Couvert | |
| EXG-014 | M | Lot 4 | `absences-duree` (chevauchement au demi-jour), `absences-api` | EXG-014 (refus 409 avec message explicite) | Couvert | |
| EXG-015 | W | — | — | EXG-015 (une absence saisie est prise en compte immédiatement dans le solde) | Hors périmètre | Aucun workflow de validation (QO-002). |
| EXG-016 | M | Lot 5 | `soldes-calcul`, `soldes-validation`, `soldes-api` | EXG-016 (page des soldes : acquis, report, restant, solde négatif) | Couvert | Pris et planifiés calculés selon la date du jour (QO-029). |
| EXG-017 | M | Lot 5 | `soldes-calcul` | EXG-017 (25 acquis + 2 de report − 4 jours = 23) | Couvert | |
| EXG-018 | S | — | — | — | Non couvert | Non développée à la demande du commanditaire (QO-029, QO-004). |
| EXG-019 | C | — | — | — | Non couvert | Non développée (QO-029, QO-004). |
| EXG-020 | M | Lot 3 | `planning-validation`, `planning-api` | EXG-020 (création, doublon, couleur invalide, archivage) | Couvert | |
| EXG-021 | S | Lot 3 | — | EXG-021 (quatre catégories initiales, sans autre) | Couvert | Créées par la migration 0003. |
| EXG-022 | M | Lot 3 | `planning-assignations` | EXG-022 (une seule entrée) | Couvert | |
| EXG-023 | M | Lot 3 | `planning-assignations` | EXG-023 (une entrée par membre du service) | Couvert | |
| EXG-024 | M | Lot 3 | `planning-assignations` | EXG-024 (une entrée par collaborateur actif) | Couvert | |
| EXG-025 | S | Lot 3 | `planning-assignations`, `planning-grille-categories` | EXG-025 (conflit signalé ; entrée retenue seule affichée ; entrée écartée conservée ; arbitrage inconnu refusé) | Couvert | Aucune règle automatique (QO-014). |
| EXG-026 | M | Lot 6 | `tableau-de-bord-agregation`, `tableau-de-bord-validation`, `tableau-de-bord-api`, `tableau-de-bord-affichage` | EXG-026 (collaborateur : quatre métriques) | Couvert | Valeurs de 2026 recalculées dans le script selon la date d'exécution. |
| EXG-027 | M | Lot 6 | `tableau-de-bord-agregation` (agrégation d'équipe) | EXG-027 (équipe Livraison, équipe d'un seul membre) | Couvert | Équipe = collaborateurs actuels (QO-030). |
| EXG-028 | M | Lot 6 | `tableau-de-bord-comparaison` | EXG-028 (écart en valeur et en pourcentage) | Couvert | Référence = année la plus ancienne (QO-030). |
| EXG-029 | M | — | — | — | Non couvert | Aucune authentification : ni page de connexion, ni hachage Argon2id, ni verrouillage ; collaborateurs créés sans mot de passe (QO-026). |
| EXG-030 | S | — | — | — | Non couvert | Le champ de rôle existe dans le modèle mais aucune permission n'est appliquée ; l'écriture n'est protégée que par `ORGANISATION_ECRITURE_ACTIVEE`. |
| EXG-031 | M | Lot 1 à 6 | — | La page d'accueil est en français ; libellés français vérifiés dans les pages de bout en bout | Partiel | Aucun contrôle automatique de toutes les pages et de tous les messages. |
| EXG-032 | M | Lot 1 | `config`, `config-sources` (configuration par variables d'environnement) | Contrôle de la CI : tâche « Analyse de secrets » (gitleaks) | Couvert | Contrôle de la CI, non un test Vitest : le résultat se lit dans l'exécution GitHub Actions. |

## Synthèse

| Statut | Nombre | Exigences |
|--------|--------|-----------|
| Couvert | 24 | EXG-001, 003 à 008, 010 à 014, 016, 017, 020 à 028, 032 |
| Partiel | 3 | EXG-002, 009, 031 |
| Non couvert | 4 | EXG-018, 019, 029, 030 |
| Hors périmètre | 1 | EXG-015 |
| Total | 32 | |

Par priorité : 19 des 23 exigences Must sont couvertes ; les quatre autres sont EXG-002, EXG-009 et EXG-031 (partielles) et EXG-029 (non couverte). Les exigences Should et Could non couvertes sont EXG-018, EXG-019 et EXG-030. Les écarts sont détaillés dans la revue finale du Lot 7.

## Vérifications hors exigences

- Santé de l'application et de la base : `sante`, scénarios de démarrage de `scripts/e2e.mjs`.
- Schéma de 15 entités et migrations : `schema`, `migrations`, étapes de migration et d'idempotence de la CI, scénario de schéma de `scripts/e2e.mjs`.
- Journal d'audit des soldes (non spécifié, QO-029) : `soldes-api`, `soldes-calcul`, scénarios du journal de `scripts/e2e.mjs`.
- Jours fériés indisponibles : refus de saisie d'une absence (503) et refus du tableau de bord (503), scénarios du mode dégradé de `scripts/e2e.mjs`.
