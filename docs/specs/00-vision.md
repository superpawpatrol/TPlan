# 00 – Vision

## Objectif

TPlan est une application web de planning d'équipe. Elle permet de visualiser la présence et les absences des collaborateurs, de gérer congés, télétravail et catégories d'organisation, de suivre les soldes et de consulter un tableau de bord d'activité.

Le contexte est exclusivement français : jours fériés et zones de vacances scolaires A, B et C de France.

## Périmètre (8 fonctionnalités d'entrée)

| N° | Domaine | Fonctionnalité |
|----|---------|----------------|
| 1 | Visualisation | Planning d'équipe personnalisable (couleurs, équipes, départements paramétrables) |
| 2 | Visualisation | Calendrier contextualisé (vacances scolaires, jours fériés, week-ends en France) |
| 3 | Présence et absences | Télétravail dans le planning |
| 4 | Présence et absences | Congés et absences (congés, arrêt maladie, congé spécial, congé parental ; en jours ouvrés, jours ouvrables ou heures) |
| 5 | Présence et absences | Soldes (visualisation et calcul automatique du solde de congés) |
| 6 | Organisation du travail | Catégories sur mesure (télétravail, déplacement, jours d'école, intervention, etc.) |
| 7 | Organisation du travail | Assignation par service, par collaborateur ou pour toute l'entreprise |
| 8 | Temps et activités | Tableau de bord par collaborateur et par équipe, avec comparaison pluriannuelle |

## Hors-périmètre (Lot 0 et hypothèses signalées)

- Aucun code applicatif n'est produit au Lot 0 : uniquement des spécifications.
- Calendriers hors France : pays étrangers non couverts.
- Alsace-Moselle et outre-mer : traités comme question ouverte (voir `questions-ouvertes.md`, QO-010). Option par défaut : France métropolitaine hors droit local.
- Paie, facturation et déclarations sociales : non spécifiés, donc non développés.
- Fonctionnalités non listées dans les 8 entrées (notifications, intégrations tierces, application mobile native) : non spécifiées.

## Principes

- Source de vérité : `/docs/specs/`. Rien n'est développé sans spécification.
- Toute information manquante est consignée dans `questions-ouvertes.md` avec une option par défaut.
- Aucun secret dans le code ; aucune dépendance non justifiée.
- Validation par la CI GitHub Actions (lint, tests unitaires, build). Aucun test n'est exécuté localement : à valider par la CI.
