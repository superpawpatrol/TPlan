# 02 – Exigences

Légende : priorité MoSCoW (M = Must, S = Should, C = Could, W = Won't pour l'instant). F = fonctionnalité d'entrée (voir 00-vision.md). Les exigences marquées « QO-xxx » dépendent d'une question ouverte ou partiellement tranchée ; l'option par défaut s'applique en attendant.

Tous les critères sont à valider par la CI (tests écrits, non exécutés localement).

Mise à jour du 13 décembre 2026 : alignement sur les décisions enregistrées dans `questions-ouvertes.md` (QO-001, 002, 003, 004, 009, 012, 013, 014, 015, 019, 021).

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
| EXG-007 | M | Afficher dans la vue planning la zone scolaire (A, B ou C) et les vacances scolaires correspondantes, d'après le calendrier officiel – QO-012. | Given la zone C sélectionnée, When le planning couvre la période des vacances d'hiver, Then la zone C est indiquée dans la vue planning, les dates de la zone C sont marquées et celles des zones A et B ne le sont pas. |
| EXG-008 | S | Alimenter les données calendaires depuis les sources officielles et fonctionner si la source est indisponible. | Given que la source est injoignable, When l'application charge le calendrier, Then les dernières données en cache sont utilisées et un avertissement est affiché. |

## F3 – Télétravail

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-009 | M | Déclarer un jour ou une demi-journée de télétravail, avec un quota adaptable par collaborateur (défaut : hebdomadaire en jours, dépassement signalé sans blocage) – QO-015, QO-017. | Given un collaborateur, When il déclare le télétravail le mardi 9 juin 2026, Then l'entrée apparaît à cette date dans son planning. Given un quota de 2 jours par semaine et 2 jours déjà déclarés, When il en déclare un troisième la même semaine, Then le dépassement est signalé et la déclaration reste enregistrée. |
| EXG-010 | S | Afficher le télétravail via une catégorie dédiée et distincte des absences. | Given une entrée de télétravail et une absence le même jour pour deux collaborateurs, When le planning s'affiche, Then les deux sont visuellement distinguées. |

## F4 – Congés et absences

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-011 | M | Saisir une absence typée : congé, arrêt maladie, congé spécial, congé parental. Aucun motif ni justificatif médical n'est stocké – QO-013. | Given un collaborateur, When il saisit une absence de type « maladie » du 8 au 10 juin 2026, Then l'absence est enregistrée avec ce type et aucun champ de motif n'est proposé. |
| EXG-012 | M | Choisir l'unité de décompte : jours ouvrés, jours ouvrables ou heures. | Given un type de congé en jours ouvrés, When une absence est saisie, Then sa durée est exprimée en jours ouvrés ; idem pour jours ouvrables et heures. |
| EXG-013 | M | Exclure du décompte les jours non comptés selon l'unité. | Given une absence du jeudi 30 avril au lundi 4 mai 2026, When l'unité est « jours ouvrés », Then la durée est de 2 jours (le 1er mai est férié) ; When l'unité est « jours ouvrables », Then la durée est de 3 jours (30 avril, 2 mai, 4 mai). |
| EXG-014 | M | Refuser le chevauchement de deux absences d'un même collaborateur. | Given une absence du 8 au 10 juin, When le collaborateur saisit une absence du 10 au 12 juin, Then la saisie est refusée avec un message explicite. |
| EXG-015 | W | Validation des demandes d'absence : hors périmètre, aucune validation dans l'outil (QO-002). Une absence saisie est enregistrée directement. | Sans objet. Given un collaborateur qui saisit une absence valide, When il l'enregistre, Then elle est prise en compte immédiatement dans le planning et les soldes. |

## F5 – Soldes

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-016 | M | Afficher le solde par collaborateur et par type de congé. | Given un collaborateur avec un type de congé, When il ouvre sa page Soldes, Then acquis, report, pris, planifié et solde restant sont affichés. |
| EXG-017 | M | Calculer automatiquement le solde : acquis + report − pris − planifiés (sans étape de validation, QO-002). | Given 25 acquis, 2 de report, 10 pris et 3 planifiés, When le solde est calculé, Then il vaut 14. |
| EXG-018 | S | Créditer automatiquement les droits selon une règle d'acquisition paramétrable sur l'année civile, du 1er janvier au 31 décembre – QO-004. | Given une règle d'acquisition mensuelle de 2,08, When un nouveau mois de l'année civile commence, Then le solde acquis augmente de 2,08. |
| EXG-019 | C | Reporter les soldes non pris au 31 décembre selon une règle paramétrable – QO-004. | Given un plafond de report de 5, When l'année civile se clôture le 31 décembre avec 8 jours restants, Then 5 sont reportés au 1er janvier. |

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
| EXG-025 | S | En cas de conflit entre assignations, signaler le conflit ; l'arbitrage est laissé à l'appréciation du manager, sans règle automatique – QO-014. | Given une assignation entreprise et une assignation collaborateur le même jour pour un même collaborateur, When le planning s'affiche, Then le conflit est signalé au manager ; When le manager choisit l'assignation retenue, Then seule celle-ci est affichée. |

## F8 – Tableau de bord

Métriques retenues (QO-009) : jours par catégorie, taux de présence, taux de télétravail, absences. Formules par défaut (QO-016) : taux de présence = jours ouvrés sans absence ÷ jours ouvrés de la période ; taux de télétravail = jours de télétravail ÷ jours ouvrés sans absence.

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-026 | M | Afficher un tableau de bord par collaborateur (jours par catégorie, taux de présence, taux de télétravail, absences). | Given un collaborateur et une année, When le tableau de bord s'ouvre, Then les quatre métriques sont affichées. |
| EXG-027 | M | Afficher un tableau de bord par équipe. | Given une équipe, When le tableau de bord s'ouvre, Then les mêmes métriques sont agrégées pour ses membres. |
| EXG-028 | M | Comparer plusieurs années. | Given deux années sélectionnées, When la comparaison s'affiche, Then chaque métrique montre les deux valeurs et l'écart. |

## Transverses

| ID | Priorité | Exigence | Critères d'acceptation (Given/When/Then) |
|----|----------|----------|------------------------------------------|
| EXG-029 | M | Authentifier les utilisateurs par un compte propre à l'application en v1. Mot de passe d'au moins 20 caractères avec majuscule, minuscule, chiffre et caractère spécial ; stockage haché avec Argon2id et un sel unique par mot de passe ; verrouillage du compte après 5 échecs consécutifs, levé uniquement par un déblocage manuel d'un administrateur – QO-003, QO-019, QO-021. | Given un visiteur non authentifié, When il ouvre une page du planning, Then il est redirigé vers l'authentification. Given des identifiants valides, When il se connecte, Then il accède à son planning. Given un mot de passe erroné, When il se connecte, Then l'accès est refusé. Given 5 échecs consécutifs, When un 6e essai est fait avec le bon mot de passe, Then le compte est verrouillé et l'accès refusé. Given un compte verrouillé et un temps écoulé quelconque, When l'utilisateur se connecte avec le bon mot de passe, Then l'accès reste refusé tant qu'un administrateur n'a pas débloqué le compte. Given un compte verrouillé, When un administrateur le débloque, Then l'utilisateur peut se connecter avec ses identifiants et le compteur d'échecs est remis à zéro. Given un mot de passe de 12 caractères, When il est proposé à la création, Then il est refusé avec un message explicite. Given la base de données, When on lit un mot de passe stocké, Then il s'agit d'un hachage Argon2id et jamais du mot de passe en clair. |
| EXG-030 | S | Gérer des rôles et permissions : collaborateur, manager, administrateur – QO-001. | Given un collaborateur sans rôle d'administration, When il tente de créer une équipe, Then l'action est refusée. |
| EXG-031 | M | Interface et messages en français. | Given l'application, When une page s'affiche, Then tous les libellés sont en français. |
| EXG-032 | M | Aucun secret dans le code ; configuration par variables d'environnement ou secrets GitHub. | Given le dépôt, When la CI exécute l'analyse de secrets, Then aucun secret n'est détecté. |
