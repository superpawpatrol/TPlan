# 06 – Plan de lots

Chaque lot suit les règles du projet : branche `lot-N-<nom>`, commits atomiques, Pull Request vers `main`, validation par la CI (lint, tests unitaires, build). Les tests sont écrits mais jamais présentés comme réussis : « non exécuté localement, à valider par la CI ».

Mise à jour du 13 décembre 2026 : alignement sur `questions-ouvertes.md`. Les questions listées ci-dessous sont celles qui restent ouvertes ou partiellement tranchées.

## Lots

| Lot | Nom | Objectif | Questions à trancher avant démarrage |
|-----|-----|----------|--------------------------------------|
| 0 | specifications | Produire les spécifications (PR #1) ; Lots 0b et 0c : alignement sur les décisions. | Aucune |
| 1 | socle | Squelette applicatif, CI avec archive de build, procédure de déploiement manuel documentée sur un serveur Debian personnel en France non exposé à Internet et accessible depuis le réseau local uniquement, comptes propres à l'application (mots de passe Argon2id, verrouillage après 5 échecs, déblocage manuel par un administrateur), trois rôles, langue française, analyse de secrets. | Aucune |
| 2 | referentiels-planning | Départements, équipes, couleurs, vue planning et filtres. | Aucune |
| 3 | calendrier-france | Jours fériés, week-ends, vacances scolaires par zone affichée dans le planning, chargement des données calendaires. | QO-010 |
| 4 | categories-assignation | Catégories sur mesure et assignation par collaborateur, service ou entreprise, avec arbitrage des conflits par le manager. | Aucune |
| 5 | teletravail-absences | Télétravail avec quota par collaborateur, absences typées sans motif, unités de décompte. Pas de validation (QO-002). | QO-006, QO-007, QO-008, QO-017 |
| 6 | soldes | Affichage et calcul des soldes sur l'année civile, acquisition, report. | QO-004 (taux d'acquisition, plafond et expiration du report) |
| 7 | tableau-de-bord | Tableaux de bord par collaborateur et par équipe : jours par catégorie, taux de présence, taux de télétravail, absences ; comparaison pluriannuelle. | QO-016 |

Ordre justifié par les dépendances : le Lot 3 dépend du Lot 1 ; le Lot 5 dépend des Lots 3 (jours fériés pour le décompte) et 4 (catégorie télétravail, EXG-010) ; le Lot 6 dépend du Lot 5 ; le Lot 7 dépend des Lots 5 et 6.

Questions déjà tranchées, donc retirées des prérequis : QO-001, QO-002, QO-003, QO-005, QO-009, QO-011, QO-012, QO-013, QO-014, QO-015, QO-018, QO-019, QO-020, QO-021, QO-022, QO-023.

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
| EXG-015 | F4 | W | Hors périmètre (QO-002) |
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

Contrôle : 32 exigences, dont 31 affectées à un lot et 1 hors périmètre (EXG-015). Répartition : Lot 1 : 4, Lot 2 : 4, Lot 3 : 4, Lot 4 : 6, Lot 5 : 6, Lot 6 : 4, Lot 7 : 3.
