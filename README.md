# TPlan

TPlan est une application web de planning d'équipe : planning personnalisable, calendrier France (jours fériés et zones de vacances scolaires A, B, C), télétravail, congés et absences, soldes, catégories sur mesure, assignation et tableau de bord.

## État du projet

- Lot 1 : socle technique (structure, outillage, CI, schéma initial, page d'accueil, endpoint de santé).
- Lot 2 : organisation (départements, équipes, collaborateurs, couleurs), module calendrier France (jours fériés, week-ends, vacances scolaires par zone, cache et mode dégradé) et vue planning d'équipe.
- Lot 3 : catégories sur mesure (quatre catégories initiales dont le télétravail), assignation à un collaborateur, un service ou toute l'entreprise, affichage dans le planning avec légende, conflits signalés et arbitrés par le manager.
- Lot 4 : congés et absences (types d'absence extensibles, unités de décompte jours ouvrés, jours ouvrables ou heures, durée calculée hors week-ends et jours fériés, demi-journées, refus du chevauchement, saisie directe sans validation, affichage dans le planning).
- Lot 5 : soldes (saisie manuelle de l'acquis et du report par collaborateur, type et année civile, solde restant = acquis + report − pris − planifié, page par collaborateur et par équipe, journal d'audit des modifications de droits).
- Lot 6 : tableau de bord (jours par catégorie, absences, taux de présence et taux de télétravail, par collaborateur et par équipe, comparaison de deux à cinq années avec écarts en valeur et en pourcentage, tableau et graphique en barres côte à côte).
- Lot 7 : recette et documentation (matrice de traçabilité des 32 exigences, jeu de démonstration fictif, guides utilisateur, d'administration et d'installation, procédure de déploiement, revue finale des écarts et des risques).

L'acquisition et le report automatiques (EXG-018, EXG-019), la déclaration du télétravail avec quota et l'authentification ne sont pas encore développés. Les spécifications font foi : voir [`docs/specs/`](docs/specs/).

Les tests et l'application n'ont pas été exécutés localement : validation par la CI GitHub Actions.

## Pile technique

- Next.js (TypeScript), React
- PostgreSQL 13 ou plus, accès par `pg` et Drizzle ORM
- Node.js 24 (voir `.nvmrc`)
- ESLint, Prettier, Vitest
- GitHub Actions

Choix documentés dans [`docs/specs/04-architecture.md`](docs/specs/04-architecture.md).

## Installation

Prérequis : Node.js 24 et une base PostgreSQL 13 ou plus.

```
npm install
cp .env.example .env
npm run migrate
npm run dev
```

Renseigner `DATABASE_URL` dans `.env` avant `npm run migrate`. Le fichier `.env` n'est jamais versionné. Le guide complet, avec la description de chaque fonctionnalité, est dans [`docs/guides/installation-et-fonctionnalites.md`](docs/guides/installation-et-fonctionnalites.md).

## Documentation

| Document | Contenu |
|----------|---------|
| [`docs/guides/installation-et-fonctionnalites.md`](docs/guides/installation-et-fonctionnalites.md) | Installation et description de chaque fonctionnalité |
| [`docs/guides/guide-utilisateur.md`](docs/guides/guide-utilisateur.md) | Utilisation au quotidien |
| [`docs/guides/guide-administration.md`](docs/guides/guide-administration.md) | Configuration, paramétrage, calendrier, données personnelles |
| [`docs/exploitation/deploiement-manuel.md`](docs/exploitation/deploiement-manuel.md) | Déploiement, retour arrière, sauvegardes |
| [`docs/recette/matrice.md`](docs/recette/matrice.md) | Traçabilité exigences / tests |
| [`docs/recette/revue-finale.md`](docs/recette/revue-finale.md) | Écarts, risques et décisions attendues |

## Pages et API

| Adresse | Rôle |
|---------|------|
| `/planning` | Grille jours × collaborateurs (vue semaine ou mois, filtres par département et équipe, week-ends, jours fériés, vacances de la zone scolaire, catégories, absences, légende, conflits à arbitrer, assignation) |
| `/categories` | Création, modification et archivage des catégories |
| `/absences` | Saisie des absences, liste de l'année avec durée et unité, gestion des types d'absence |
| `/soldes` | Soldes par collaborateur et par type pour une année civile, filtre par équipe, totaux par type, saisie de l'acquis et du report, journal d'audit |
| `/tableau-de-bord` | Indicateurs d'une équipe ou d'un collaborateur pour une à cinq années civiles, écarts entre années, graphiques (lecture seule) |
| `/organisation` | Gestion des départements, équipes, collaborateurs, couleurs et zone scolaire par défaut |
| `/api/organisation/{departements, equipes, collaborateurs}` | Liste (GET) et création (POST) |
| `/api/organisation/{ressource}/{id}` | Modification (PUT) et suppression (DELETE) |
| `/api/organisation/configuration` | Zone scolaire par défaut (GET, PUT) |
| `/api/planning/categories` | Liste (GET, `?archivees=1` pour inclure les archivées) et création (POST) ; modification et archivage par PUT sur `/api/planning/categories/{id}` |
| `/api/planning/assignations` | Assignation à un collaborateur, un département ou l'entreprise (POST) |
| `/api/planning/arbitrage` | Choix de l'assignation retenue en cas de conflit (POST) |
| `/api/absences/types` | Liste (GET) et création (POST) des types d'absence ; modification par PUT sur `/api/absences/types/{id}` |
| `/api/absences/absences` | Liste (GET, filtres `collaborateurId`, `debut`, `fin`) et saisie (POST) des absences |
| `/api/soldes/soldes` | Soldes calculés (GET, filtres `annee` et `equipeId`) |
| `/api/soldes/droits` | Saisie de l'acquis et du report (POST : 201 à la création, 200 à la modification) |
| `/api/soldes/journal` | Journal d'audit en lecture seule (GET, filtres `collaborateurId` et `annee`) |
| `/api/tableau-de-bord` | Indicateurs et comparaison (GET, paramètres `vue` = `collaborateur` ou `equipe`, `id`, `annees` = une à cinq années séparées par des virgules) ; 400 filtres invalides, 404 cible inconnue, 503 jours fériés indisponibles |
| `/api/sante` | Santé de l'application (`?base=1` vérifie aussi PostgreSQL) |

Tant que l'authentification n'est pas livrée, toute écriture (organisation, catégories, assignations, arbitrage, types d'absence, absences, droits de solde) est désactivée par défaut : elle s'active avec `ORGANISATION_ECRITURE_ACTIVEE=true` (QO-026, QO-027, QO-028, QO-029). Le tableau de bord est en lecture seule et ouvert (QO-030). La page d'accueil ne propose que le planning, les catégories et l'organisation : les autres pages s'ouvrent par leur adresse.

## Catégories et assignation

Une catégorie porte un nom, une couleur et un état archivé ; les quatre catégories initiales (télétravail, déplacement, jour d'école, intervention) sont créées par la migration 0003. Une assignation crée une entrée de planning par collaborateur actif visé, sur toute la période, en jours entiers. Il n'y a aucune priorité automatique : deux catégories différentes le même jour pour un collaborateur forment un conflit, signalé dans le planning, que le manager arbitre avec « Retenir » (QO-014). Conventions et choix par défaut : QO-027 dans [`docs/specs/questions-ouvertes.md`](docs/specs/questions-ouvertes.md).

## Congés et absences

Quatre types d'absence sont créés par la migration 0004 (congé, arrêt maladie, congé spécial, congé parental) ; la liste est extensible. Chaque type a une unité de décompte :

- jours ouvrés : lundi à vendredi hors jours fériés ;
- jours ouvrables : lundi à samedi hors jours fériés ;
- heures : jours ouvrés × heures par jour du collaborateur (7 par défaut).

La durée est calculée à la saisie, une demi-journée valant la moitié. Si les jours fériés d'une année de la période sont indisponibles, la saisie est refusée. Aucune validation n'est nécessaire (QO-002), aucun motif n'est stocké et le type « maladie » s'affiche « Absent » (QO-013). Les définitions sont dans [`docs/specs/01-glossaire.md`](docs/specs/01-glossaire.md) ; aucune règle légale n'est appliquée, les conventions et choix par défaut sont dans QO-028 de [`docs/specs/questions-ouvertes.md`](docs/specs/questions-ouvertes.md).

## Soldes

Le solde est calculé à l'affichage, par collaborateur, par type d'absence qui débite le solde et par année civile (1er janvier au 31 décembre) : restant = acquis + report − pris − planifié, dans l'unité du type. L'acquis et le report sont saisis à la main : le taux d'acquisition, le plafond et l'expiration du report ne sont pas décidés (QO-004), donc ni l'acquisition mensuelle ni le report automatique ne sont développés (EXG-018 et EXG-019).

Une absence compte en entier pour l'année de sa date de début ; elle est « prise » si elle a commencé au plus tard à la date du jour (Europe/Paris), « planifiée » sinon. Un solde négatif est affiché et signalé, sans blocage. Chaque modification de l'acquis ou du report est conservée dans un journal d'audit en lecture seule (migration 0005) ; l'auteur reste vide tant que l'authentification n'est pas livrée. Les conventions et choix par défaut sont dans QO-029 de [`docs/specs/questions-ouvertes.md`](docs/specs/questions-ouvertes.md).

## Tableau de bord

Quatre indicateurs (QO-009) sont calculés à l'affichage, par collaborateur ou par équipe, pour une à cinq années civiles :

- jours par catégorie : jours ouvrés couverts par les entrées retenues du planning ;
- absences : jours ouvrés d'absence, ventilés par type (le type « maladie » est présenté « Absent ») ;
- taux de présence = jours ouvrés sans absence ÷ jours ouvrés ;
- taux de télétravail = jours de télétravail ÷ jours ouvrés sans absence (QO-016).

Avec deux années ou plus, chaque indicateur est comparé à l'année la plus ancienne : écart en valeur (points de pourcentage pour les taux) et en pourcentage, avec un graphique en barres côte à côte dessiné en SVG, sans bibliothèque supplémentaire. Cas limites : l'année en cours s'arrête à la date du jour et est signalée incomplète ; un collaborateur arrivé ou parti en cours d'année n'est compté que sur sa période de présence ; une équipe est celle des collaborateurs actuels, faute d'historique des affectations ; les taux d'une équipe sont calculés sur la somme des jours de ses membres. Si les jours fériés d'une année sont indisponibles, l'année n'est pas calculée. Les conventions et choix par défaut sont dans QO-030 de [`docs/specs/questions-ouvertes.md`](docs/specs/questions-ouvertes.md).

## Calendrier France

Les jours fériés (API Jours fériés, zone métropole) et les vacances scolaires des zones A, B, C (jeu « Le calendrier scolaire ») sont chargés dans les tables `jour_ferie` et `vacances_scolaires`, actualisés au plus une fois par 24 h. Si une source est injoignable, les dernières données en cache sont utilisées et un avertissement s'affiche. Conventions et choix par défaut : QO-025 dans [`docs/specs/questions-ouvertes.md`](docs/specs/questions-ouvertes.md).

Données sous Licence Ouverte 2.0 / Etalab 2.0.

## Jeu de démonstration

`npm run demo` charge, par l'API, une organisation entièrement fictive (noms en « Démo », adresses en `.invalid`) sur 2026 et 2027 (QO-031). Il exige `ORGANISATION_ECRITURE_ACTIVEE=true`, des sources calendaires joignables et une base vide ; `BASE_URL` indique l'adresse de l'application (`http://localhost:3000` par défaut). Il ne s'exécute jamais automatiquement et ne doit jamais être lancé sur la base de production.

## Scripts

| Commande | Rôle |
|----------|------|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production (sortie autonome) |
| `npm run lint` | Analyse ESLint |
| `npm run typecheck` | Vérification des types |
| `npm test` | Tests unitaires (Vitest) |
| `npm run format` / `format:check` | Formatage Prettier |
| `npm run migrate` | Applique les migrations SQL de `db/migrations` |
| `npm run e2e` | Test de bout en bout sur une base neuve (application démarrée requise) |
| `npm run demo` | Charge le jeu de démonstration fictif (base vide, écriture activée) |

## Structure

```
.
├── .github/workflows/ci.yml   Workflow GitHub Actions
├── db/migrations/             Migrations SQL numérotées
├── docs/specs/                Spécifications (source de vérité)
├── docs/guides/               Guides d'installation, utilisateur et d'administration
├── docs/exploitation/         Procédures d'exploitation
├── docs/recette/              Matrice de traçabilité et revue finale
├── scripts/                   Migrations, test de bout en bout, jeu de démonstration
├── src/app/                   Pages et routes (Next.js)
├── src/components/            Composants d'interface (graphique en barres du tableau de bord)
├── src/db/schema.ts           Schéma ORM
├── src/lib/absences/          Durée, chevauchement, validation, service, API des absences
├── src/lib/calendrier/        Dates, sources officielles, vacances, synchronisation
├── src/lib/organisation/      Validation, service, API d'organisation
├── src/lib/planning/          Grille, catégories, assignations, conflits, API
├── src/lib/soldes/            Calcul du solde, validation, service, journal, API des soldes
├── src/lib/tableau-de-bord/   Agrégation, comparaison, mise en forme, validation, service, API du tableau de bord
└── tests/                     Tests unitaires et jeux de données figés
```

## Configuration

La configuration passe par des variables d'environnement, documentées dans `.env.example` : `DATABASE_URL` (obligatoire), `PORT` (défaut 3000), `ORGANISATION_ECRITURE_ACTIVEE` (défaut désactivée), `URL_JOURS_FERIES` et `URL_CALENDRIER_SCOLAIRE` (sources officielles par défaut). Aucun secret ne figure dans le dépôt.

## Intégration continue

Chaque Pull Request vers `main` exécute : formatage (non bloquant), lint, vérification des types, tests unitaires (dont la cohérence de la matrice de traçabilité et du jeu de démonstration), analyse de secrets, build, migrations sur PostgreSQL, test de bout en bout (organisation, planning, catégories, assignations, arbitrage, absences, soldes et journal d'audit, tableau de bord, mode dégradé, avec un serveur factice pour les sources du calendrier), chargement et vérification du jeu de démonstration sur une seconde base éphémère, et production de l'archive de déploiement.

## Déploiement

Le déploiement est manuel, sur un serveur Debian local non exposé à Internet : voir [`docs/exploitation/deploiement-manuel.md`](docs/exploitation/deploiement-manuel.md).

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Voir le fichier [LICENSE](LICENSE).
