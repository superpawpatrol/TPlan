# 02 – Exigences

Légende : priorité MoSCoW (M = Must, S = Should, C = Could, W = Won't pour l'instant). F = fonctionnalité d'entrée (voir 00-vision.md). Les exigences marquées « QO-xxx » dépendent d'une question ouverte ; l'option par défaut s'applique en attendant.

Tous les critères sont à valider par la CI (tests écrits, non exécutés localement).

## F1 – Planning d'équipe personnalisable

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-001 | M | Créer, modifier et supprimer des départements et des équipes. | Given un administrateur connecté, When il crée l'équipe « Support » rattachée au département « Opérations », Then l'équipe apparaît dans la liste et peut recevoir des collaborateurs. |
| EXG-002 | M | Associer une couleur à chaque équipe et à chaque département. | Given l'équipe « Support », When l'administrateur choisit la couleur #1E88E5, Then les entrées de ses membres s'affichent avec cette couleur dans le planning. |
| EXG-003 | M | Afficher un planning par période (semaine, mois) pour une équipe. | Given une équipe de 3 collaborateurs, When l'utilisateur ouvre la vue mensuelle de juin 2026, Then une ligne par collaborateur et une colonne par jour du mois sont affichées. |
| EXG-004 | S | Filtrer le planning par équipe et par département. | Given deux équipes, When l'utilisateur filtre sur l'équipe A, Then seuls les membres de l'équipe A sont visibles. |

## F2 – Calendrier contextualisé France

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-005 | M | Afficher les jours fériés de France métropolitaine. | Given le mois de mai 2026, When le planning s'affiche, Then le vendredi 1er mai 2026 est marqué « 1er mai ». |
| EXG-006 | M | Distinguer visuellement les week-ends. | Given une semaine affichée, When le planning s'affiche, Then le samedi et le dimanche sont grisés. |
| EXG-007 | M | Afficher les vacances scolaires de la zone A, B ou C choisie. | Given la zone C sélectionnée, When le planning couvre la période des vacances d'hiver, Then les dates de la zone C sont marquées et celles des zones A et B ne le sont pas. |
| EXG-008 | S | Alimenter les données calendaires depuis les sources officielles et fonctionner si la source est indisponible. | Given que la source est injoignable, When l'application charge le calendrier, Then les dernières données en cache sont utilisées et un avertissement est affiché. |

## F3 – Télétravail

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-009 | M | Déclarer un jour ou une demi-journée de télétravail. | Given un collaborateur, When il déclare le télétravail le mardi 9 juin 2026, Then l'entrée apparaît à cette date dans son planning. |
| EXG-010 | S | Afficher le télétravail via une catégorie dédiée et distincte des absences. | Given une entrée de télétravail et une absence le même jour pour deux collaborateurs, When le planning s'affiche, Then les deux sont visuellement distinguées. |

## F4 – Congés et absences

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-011 | M | Saisir une absence typée : congé, arrêt maladie, congé spécial, congé parental. | Given un collaborateur, When il saisit un arrêt maladie du 8 au 10 juin 2026, Then l'absence est enregistrée avec le type « arrêt maladie ». |
| EXG-012 | M | Choisir l'unité de décompte : jours ouvrés, jours ouvrables ou heures. | Given un type de congé en jours ouvrés, When une absence est saisie, Then sa durée est exprimée en jours ouvrés ; idem pour jours ouvrables et heures. |
| EXG-013 | M | Exclure du décompte les jours non comptés selon l'unité. | Given une absence du jeudi 30 avril au lundi 4 mai 2026, When l'unité est « jours ouvrés », Then la durée est de 2 jours (le 1er mai est férié) ; When l'unité est « jours ouvrables », Then la durée est de 3 jours (30 avril, 2 mai, 4 mai). |
| EXG-014 | M | Refuser le chevauchement de deux absences d'un même collaborateur. | Given une absence du 8 au 10 juin, When le collaborateur saisit une absence du 10 au 12 juin, Then la saisie est refusée avec un message explicite. |
| EXG-015 | S | Faire valider les demandes (workflow paramétrable) – QO-002. | Given un workflow de validation actif, When un collaborateur soumet une demande, Then elle est « en attente » et ne débite le solde qu'une fois validée. |

## F5 – Soldes

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-016 | M | Afficher le solde par collaborateur et par type de congé. | Given un collaborateur avec un type de congé, When il ouvre sa page Soldes, Then acquis, report, pris, planifié et solde restant sont affichés. |
| EXG-017 | M | Calculer automatiquement le solde : acquis + report − pris − planifiés validés. | Given 25 acquis, 2 de report, 10 pris et 3 planifiés validés, When le solde est calculé, Then il vaut 14. |
| EXG-018 | S | Créditer automatiquement les droits selon une règle d'acquisition paramétrable – QO-004. | Given une règle d'acquisition mensuelle de 2,08, When un nouveau mois de la période commence, Then le solde acquis augmente de 2,08. |
| EXG-019 | C | Reporter les soldes non pris selon une règle paramétrable – QO-004. | Given un plafond de report de 5, When la période se clôture avec 8 jours restants, Then 5 sont reportés. |

## F6 – Catégories sur mesure

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-020 | M | Créer, modifier et archiver des catégories (nom, couleur). | Given un administrateur, When il crée la catégorie « Intervention », Then elle est disponible à la saisie ; When il l'archive, Then elle reste visible dans l'historique mais n'est plus proposée. |
| EXG-021 | S | Fournir des catégories initiales : télétravail, déplacement, jour d'école, intervention. | Given une installation neuve, When l'administrateur ouvre les catégories, Then ces quatre catégories existent. |

## F7 – Assignation

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-022 | M | Assigner une catégorie à un collaborateur sur une période. | Given la catégorie « Jour d'école », When on l'assigne à un collaborateur le 15 juin 2026, Then seule son entrée est créée. |
| EXG-023 | M | Assigner une catégorie à un service. | Given un service de 4 collaborateurs, When on lui assigne « Déplacement » le 16 juin 2026, Then 4 entrées sont visibles. |
| EXG-024 | M | Assigner une catégorie à toute l'entreprise. | Given 20 collaborateurs actifs, When on assigne une catégorie à toute l'entreprise, Then 20 entrées sont visibles. |
| EXG-025 | S | Appliquer une priorité en cas de conflit : collaborateur > service > entreprise (défaut, QO-012). | Given une assignation entreprise et une assignation collaborateur le même jour, When le planning s'affiche, Then l'assignation du collaborateur prévaut. |

## F8 – Tableau de bord

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-026 | M | Afficher un tableau de bord par collaborateur (métriques QO-009). | Given un collaborateur et une année, When le tableau de bord s'ouvre, Then les jours par catégorie et par type d'absence sont affichés. |
| EXG-027 | M | Afficher un tableau de bord par équipe. | Given une équipe, When le tableau de bord s'ouvre, Then les mêmes métriques sont agrégées pour ses membres. |
| EXG-028 | M | Comparer plusieurs années. | Given deux années sélectionnées, When la comparaison s'affiche, Then chaque métrique montre les deux valeurs et l'écart. |

## Transverses

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-029 | M | Authentifier les utilisateurs – QO-003. | Given un visiteur non authentifié, When il ouvre une page du planning, Then il est redirigé vers l'authentification. |
| EXG-030 | S | Gérer des rôles et permissions – QO-001. | Given un collaborateur sans rôle d'administration, When il tente de créer une équipe, Then l'action est refusée. |
| EXG-031 | M | Interface et messages en français. | Given l'application, When une page s'affiche, Then tous les libellés sont en français. |
| EXG-032 | M | Aucun secret dans le code ; configuration par variables d'environnement ou secrets GitHub. | Given le dépôt, When la CI exécute l'analyse de secrets, Then aucun secret n'est détecté. |
