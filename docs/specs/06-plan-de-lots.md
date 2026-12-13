# 06 – Plan de lots

Chaque lot suit les règles du projet : branche `lot-N-<nom>`, commits atomiques, Pull Request vers `main`, validation par la CI (lint, tests unitaires, build). Les tests sont écrits mais jamais présentés comme réussis : « non exécuté localement, à valider par la CI ».

## Lots

| Lot | Nom | Objectif | Questions à trancher avant démarrage |
|-----|-----|----------|--------------------------------------|
| 0 | specifications | Produire les spécifications (ce lot). | Aucune |
| 1 | socle | Squelette applicatif, CI, déploiement, authentification, rôles, langue française, analyse de secrets. | QO-001, QO-003, QO-005 |
| 2 | referentiels-planning | Départements, équipes, couleurs, vue planning et filtres. | QO-011 |
| 3 | calendrier-france | Jours fériés, week-ends, vacances scolaires par zone, chargement des données calendaires. | QO-010, QO-012 |
| 4 | categories-assignation | Catégories sur mesure et assignation par collaborateur, service ou entreprise. | QO-014 |
| 5 | teletravail-absences | Télétravail, absences typées, unités de décompte, validation. | QO-002, QO-006, QO-007, QO-008, QO-013, QO-015 |
| 6 | soldes | Affichage et calcul des soldes, acquisition, report. | QO-004 |
| 7 | tableau-de-bord | Tableaux de bord par collaborateur et par équipe, comparaison pluriannuelle. | QO-009 |

Ordre justifié par les dépendances : le Lot 3 dépend du Lot 1 ; le Lot 5 dépend des Lots 3 (jours fériés pour le décompte) et 4 (catégorie télétravail, EXG-010) ; le Lot 6 dépend du Lot 5 ; le Lot 7 dépend des Lots 5 et 6.

## Traçabilité exigences → lots

| Exigence | Fonctionnalité | Priorité | Lot |
|----------|----------------|----------|-----|
| EXG-001 | F1 | M | 2 |
| EXG-002 | F1 | M | 2 |
| EXG-003 | F1 | M | 2 |
| EXG-004 | F1 | S | 2 |
| EXG-005 | F2 | M | 3 |
| EXG-006 | F2 | M | 3 |
| EXG-007 | F2 | M | 3 |
| EXG-008 | F2 | S | 3 |
| EXG-009 | F3 | M | 5 |
| EXG-010 | F3 | S | 5 |
| EXG-011 | F4 | M | 5 |
| EXG-012 | F4 | M | 5 |
| EXG-013 | F4 | M | 5 |
| EXG-014 | F4 | M | 5 |
| EXG-015 | F4 | S | 5 |
| EXG-016 | F5 | M | 6 |
| EXG-017 | F5 | M | 6 |
| EXG-018 | F5 | S | 6 |
| EXG-019 | F5 | C | 6 |
| EXG-020 | F6 | M | 4 |
| EXG-021 | F6 | S | 4 |
| EXG-022 | F7 | M | 4 |
| EXG-023 | F7 | M | 4 |
| EXG-024 | F7 | M | 4 |
| EXG-025 | F7 | S | 4 |
| EXG-026 | F8 | M | 7 |
| EXG-027 | F8 | M | 7 |
| EXG-028 | F8 | M | 7 |
| EXG-029 | Transverse | M | 1 |
| EXG-030 | Transverse | S | 1 |
| EXG-031 | Transverse | M | 1 |
| EXG-032 | Transverse | M | 1 |

Contrôle : 32 exigences, 32 affectées à un lot (Lot 1 : 4, Lot 2 : 4, Lot 3 : 4, Lot 4 : 6, Lot 5 : 7, Lot 6 : 4, Lot 7 : 3).
