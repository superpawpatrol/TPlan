# Guide utilisateur

Guide court de TPlan, qui ne décrit que ce qui est développé au 13 décembre 2026. Les limites actuelles figurent en fin de document. Les tests de l'application sont écrits mais n'ont pas été exécutés localement : validation par la CI.

## Accès

L'application s'ouvre dans un navigateur, depuis le réseau local uniquement (par exemple `http://adresse-du-serveur:3000`). Il n'y a pas encore de compte ni de mot de passe : toute personne qui accède au serveur voit les pages de lecture. Les saisies ne fonctionnent que si l'administrateur les a activées (voir le guide d'administration) ; sinon les boutons d'enregistrement sont inactifs.

## Les pages

| Adresse | Usage |
|---------|-------|
| `/planning` | Planning d'équipe par semaine ou par mois |
| `/categories` | Catégories (télétravail, déplacement, jour d'école, intervention, et les vôtres) |
| `/absences` | Saisie et liste des absences, types d'absence |
| `/soldes` | Soldes de congés par collaborateur et journal des modifications |
| `/tableau-de-bord` | Indicateurs d'une équipe ou d'un collaborateur, comparaison entre années |
| `/organisation` | Départements, équipes, collaborateurs |

La page d'accueil ne propose que le planning, les catégories et l'organisation. Les autres pages s'ouvrent par leur adresse ; la page des absences renvoie vers les soldes et le tableau de bord.

## Lire le planning

- Choisissez la vue (semaine ou mois), la période, et filtrez par département ou par équipe.
- Une ligne par collaborateur, une colonne par jour. Les week-ends sont grisés, les jours fériés de France métropolitaine sont nommés.
- Les vacances scolaires affichées sont celles de la zone (A, B ou C) du collaborateur, ou de la zone par défaut de l'entreprise.
- Les catégories assignées apparaissent avec leur couleur ; la légende les liste.
- Les absences apparaissent aussi. Un arrêt de travail s'affiche toujours « Absent » : le mot maladie n'est jamais montré dans les pages.
- Si deux catégories différentes tombent le même jour pour une même personne, un conflit est signalé. Le manager choisit l'assignation à conserver avec « Retenir » ; l'autre est conservée mais n'est plus affichée.
- Si les sources officielles du calendrier sont injoignables, les dernières données connues sont utilisées et un avertissement s'affiche.

## Assigner une catégorie

Depuis le planning, une catégorie s'assigne à un collaborateur, à un service (département) ou à toute l'entreprise, sur une période en jours entiers. Le télétravail s'assigne comme n'importe quelle catégorie.

## Saisir une absence

Sur `/absences`, choisissez le collaborateur, le type, les dates de début et de fin, et si besoin une demi-journée (début à partir de l'après-midi, fin à midi).

- Aucun motif n'est demandé et aucune validation n'est nécessaire : l'absence est enregistrée directement.
- La durée est calculée dans l'unité du type (jours ouvrés, jours ouvrables ou heures), sans les week-ends ni les jours fériés selon l'unité.
- Deux absences d'une même personne ne peuvent pas se chevaucher ; un message l'explique.
- Une absence enregistrée ne peut pas être modifiée ni supprimée dans l'outil : vérifiez les dates avant d'enregistrer.
- Si les jours fériés de l'année sont indisponibles, la saisie est refusée plutôt que de compter de mauvais jours.

## Lire les soldes

Sur `/soldes`, pour une année civile et éventuellement une équipe : acquis, report, pris, planifié et restant, par collaborateur et par type de congé qui débite le solde.

- Restant = acquis + report − pris − planifié.
- Une absence est « prise » si elle a commencé au plus tard aujourd'hui, « planifiée » sinon. Elle compte en entier pour l'année de son premier jour.
- Un solde négatif est signalé sans blocage.
- L'acquis et le report sont saisis à la main par l'administrateur ; chaque modification est conservée dans le journal en bas de page.

## Lire le tableau de bord

Sur `/tableau-de-bord`, choisissez une équipe ou un collaborateur et de une à cinq années séparées par des virgules (par exemple 2026, 2027).

- Quatre indicateurs : jours par catégorie, absences par type, taux de présence, taux de télétravail.
- Avec plusieurs années, les écarts sont calculés par rapport à la plus ancienne, en valeur et en pourcentage, et un graphique en barres compare les années.
- Une année en cours, future ou réduite par une arrivée ou un départ est signalée « incomplète » ; les jours ouvrés de chaque année aident à relativiser les écarts.
- Un « — » indique une valeur non calculable (aucun jour ouvré sur la période).
- Un tableau d'équipe porte sur les collaborateurs actuels de l'équipe.

## Ce qui n'existe pas encore

- Connexion, comptes, rôles et droits d'accès.
- Déclaration du télétravail par le collaborateur, avec quota hebdomadaire et signalement du dépassement.
- Acquisition et report automatiques des congés.
- Modification et suppression d'une absence ou d'une assignation.
- Jours fériés et vacances d'Alsace-Moselle et d'outre-mer ; vacances d'été dans le planning.
