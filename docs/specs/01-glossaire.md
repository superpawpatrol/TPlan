# 01 – Glossaire

Les définitions ci-dessous sont des conventions de travail du projet. Les règles juridiques précises (acquisition, report) restent des questions ouvertes. Mise à jour du 13 décembre 2026 : alignement sur `questions-ouvertes.md`.

| Terme | Définition |
|-------|------------|
| Collaborateur | Personne dont la présence et les absences sont planifiées. |
| Manager | Collaborateur responsable d'une équipe ; il arbitre les conflits d'assignation (QO-014). Rôles détaillés en QO-001. |
| Équipe | Groupe de collaborateurs affiché ensemble dans le planning. |
| Département (service) | Regroupement organisationnel d'équipes ; sert de cible d'assignation. |
| Compte | Identifiant (e-mail) et mot de passe propres à l'application, permettant la connexion en v1 (QO-003, QO-019). |
| Jour ouvré | Jour habituellement travaillé dans l'entreprise : du lundi au vendredi, hors jours fériés. (Convention par défaut, QO-006.) |
| Jour ouvrable | Tous les jours de la semaine hors dimanche et hors jours fériés chômés, soit du lundi au samedi par défaut. |
| Heure | Unité de décompte d'une absence ou d'une activité ; la durée journalière de référence est paramétrable (QO-006). |
| Unité de décompte | Mode de comptage d'une absence : jours ouvrés, jours ouvrables ou heures. |
| Demi-journée | Fraction de jour (matin ou après-midi) ; supportée par défaut (QO-007). |
| Congé | Absence prise sur un droit acquis (par exemple congés payés). |
| Absence de type « maladie » | Absence signalée par son seul type, sans motif ni justificatif ; aucun traitement de donnée de santé (QO-013). Sans débit du solde de congés par défaut. |
| Congé spécial | Absence pour événement particulier (mariage, naissance, deuil, etc.) ; liste et durées paramétrables (QO-008). |
| Congé parental | Absence liée à la parentalité, sans calcul de droits dans le périmètre par défaut. |
| Solde | Quantité de droits restants pour un type de congé : acquis + report − pris − planifiés, dans l'unité de décompte du type. |
| Acquisition | Crédit de droits sur une période (taux à définir, QO-004). |
| Report | Droits non pris transférés à la période suivante (règle à définir, QO-004). |
| Période de référence | Année civile, du 1er janvier au 31 décembre, sur laquelle les droits sont acquis et les soldes calculés (QO-004). |
| Télétravail | Jour travaillé à distance, affiché dans le planning ; catégorie spécifique. |
| Quota de télétravail | Nombre de jours de télétravail attendu ou autorisé, adaptable par collaborateur ; période et unité par défaut : hebdomadaire en jours (QO-015, QO-017). |
| Catégorie | Type paramétrable d'entrée de planning (télétravail, déplacement, jour d'école, intervention, etc.) avec nom, couleur et règles. |
| Entrée de planning | Occupation d'une plage de temps par un collaborateur, rattachée à une catégorie ou à une absence. |
| Assignation | Affectation d'une catégorie ou d'une entrée à une cible : un collaborateur, un service ou toute l'entreprise. En cas de conflit, le manager arbitre (QO-014). |
| Jour férié | Jour férié légal en France (voir 05-donnees-calendaires-france.md). |
| Zone scolaire | Zone A, B ou C de vacances scolaires en France métropolitaine, déterminée par l'académie ; affichée dans la vue planning (QO-012). |
| Vacances scolaires | Périodes de vacances officielles par zone ; affichage informatif, sans effet sur les soldes. |
| Tableau de bord | Vue agrégée par collaborateur ou par équipe, comparable entre plusieurs années : jours par catégorie, taux de présence, taux de télétravail, absences (QO-009, QO-016). |
| Validation | Approbation d'une demande d'absence : hors périmètre, aucune validation dans l'outil (QO-002). |
| Lot | Incrément de livraison porté par une branche `lot-N-<nom>` et une Pull Request. |
| CI | Intégration continue GitHub Actions (lint, tests unitaires, build). |
