# 01 – Glossaire

Les définitions ci-dessous sont des conventions de travail du projet. Les règles juridiques précises (acquisition, report) restent des questions ouvertes. Mise à jour du 13 décembre 2026 : alignement sur `questions-ouvertes.md` ; définitions exactes des unités de décompte (QO-028).

| Terme | Définition |
|-------|------------|
| Collaborateur | Personne dont la présence et les absences sont planifiées. |
| Manager | Collaborateur responsable d'une équipe ; il arbitre les conflits d'assignation (QO-014). Rôles détaillés en QO-001. |
| Équipe | Groupe de collaborateurs affiché ensemble dans le planning. |
| Département (service) | Regroupement organisationnel d'équipes ; sert de cible d'assignation. |
| Compte | Identifiant (e-mail) et mot de passe propres à l'application, permettant la connexion en v1 (QO-003, QO-019). |
| Jour ouvré | Du lundi au vendredi, hors jours fériés. Un jour férié n'est jamais compté. Convention du projet, non une règle légale (QO-006, QO-028). |
| Jour ouvrable | Du lundi au samedi, hors jours fériés ; le dimanche n'est jamais compté et un jour férié tombant un samedi n'est pas compté. Tous les jours fériés de la source calendaire sont considérés comme chômés. Convention du projet, non une règle légale (QO-006, QO-028). |
| Heure | Unité de décompte d'une absence : durée = nombre de jours ouvrés × heures par jour du collaborateur (`heures_par_jour`, 7 par défaut, paramétrable par collaborateur, QO-006). Une demi-journée vaut la moitié des heures par jour. Convention du projet (QO-028). |
| Unité de décompte | Mode de comptage d'une absence : jours ouvrés, jours ouvrables ou heures. Elle est fixée par type d'absence et ne peut plus être changée dès qu'une absence de ce type existe. |
| Durée d'une absence | Nombre de jours ou d'heures compté entre la date de début et la date de fin incluses, selon l'unité du type d'absence, en excluant les jours non comptés (week-ends et jours fériés selon l'unité). Calculée et enregistrée à la saisie, arrondie à deux décimales (EXG-013). |
| Demi-journée | Fraction de jour (matin ou après-midi) ; supportée par défaut pour les absences (QO-007) : une absence peut commencer l'après-midi de son premier jour et finir le matin de son dernier jour. Elle vaut 0,5 jour, ou la moitié des heures par jour. |
| Congé | Absence prise sur un droit acquis (par exemple congés payés). |
| Absence de type « maladie » | Absence signalée par son seul type, sans motif ni justificatif ; aucun traitement de donnée de santé (QO-013). Sans débit du solde de congés par défaut. Affichée « Absent » dans le planning et les listes (QO-028). |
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
