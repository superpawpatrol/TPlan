# TPlan

TPlan est une application web de planning d'équipe : planning personnalisable, calendrier France (jours fériés et zones de vacances scolaires A, B, C), télétravail, congés et absences, soldes, catégories sur mesure, assignation et tableau de bord.

## État du projet

- Lot 1 : socle technique (structure, outillage, CI, schéma initial, page d'accueil, endpoint de santé).
- Lot 2 : organisation (départements, équipes, collaborateurs, couleurs), module calendrier France (jours fériés, week-ends, vacances scolaires par zone, cache et mode dégradé) et vue planning d'équipe.

Les télétravail, absences, soldes, catégories, assignations, tableau de bord et l'authentification ne sont pas encore développés. Les spécifications font foi : voir [`docs/specs/`](docs/specs/).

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

Renseigner `DATABASE_URL` dans `.env` avant `npm run migrate`. Le fichier `.env` n'est jamais versionné.

## Pages et API

| Adresse | Rôle |
|---------|------|
| `/planning` | Grille jours × collaborateurs (vue semaine ou mois, filtres par département et équipe, week-ends, jours fériés, vacances de la zone scolaire) |
| `/organisation` | Gestion des départements, équipes, collaborateurs, couleurs et zone scolaire par défaut |
| `/api/organisation/{departements, equipes, collaborateurs}` | Liste (GET) et création (POST) |
| `/api/organisation/{ressource}/{id}` | Modification (PUT) et suppression (DELETE) |
| `/api/organisation/configuration` | Zone scolaire par défaut (GET, PUT) |
| `/api/sante` | Santé de l'application (`?base=1` vérifie aussi PostgreSQL) |

Tant que l'authentification n'est pas livrée, l'écriture de l'organisation est désactivée par défaut : elle s'active avec `ORGANISATION_ECRITURE_ACTIVEE=true` (QO-026).

## Calendrier France

Les jours fériés (API Jours fériés, zone métropole) et les vacances scolaires des zones A, B, C (jeu « Le calendrier scolaire ») sont chargés dans les tables `jour_ferie` et `vacances_scolaires`, actualisés au plus une fois par 24 h. Si une source est injoignable, les dernières données en cache sont utilisées et un avertissement s'affiche. Conventions et choix par défaut : QO-025 dans [`docs/specs/questions-ouvertes.md`](docs/specs/questions-ouvertes.md).

Données sous Licence Ouverte 2.0 / Etalab 2.0.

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
| `npm run e2e` | Test de bout en bout (application démarrée requise) |

## Structure

```
.
├── .github/workflows/ci.yml   Workflow GitHub Actions
├── db/migrations/             Migrations SQL numérotées
├── docs/specs/                Spécifications (source de vérité)
├── docs/exploitation/         Procédures d'exploitation
├── scripts/                   Migrations et test de bout en bout
├── src/app/                   Pages et routes (Next.js)
├── src/components/            Composants d'interface
├── src/db/schema.ts           Schéma ORM
├── src/lib/calendrier/        Dates, sources officielles, vacances, synchronisation
├── src/lib/organisation/      Validation, service, API d'organisation
├── src/lib/planning/          Grille et paramètres du planning
└── tests/                     Tests unitaires et jeux de données figés
```

## Configuration

La configuration passe par des variables d'environnement, documentées dans `.env.example` : `DATABASE_URL` (obligatoire), `PORT` (défaut 3000), `ORGANISATION_ECRITURE_ACTIVEE` (défaut désactivée), `URL_JOURS_FERIES` et `URL_CALENDRIER_SCOLAIRE` (sources officielles par défaut). Aucun secret ne figure dans le dépôt.

## Intégration continue

Chaque Pull Request vers `main` exécute : formatage (non bloquant), lint, vérification des types, tests unitaires, analyse de secrets, build, migrations sur PostgreSQL, test de bout en bout (organisation, planning et mode dégradé, avec un serveur factice pour les sources du calendrier) et production de l'archive de déploiement.

## Déploiement

Le déploiement est manuel, sur un serveur Debian local non exposé à Internet : voir [`docs/exploitation/deploiement-manuel.md`](docs/exploitation/deploiement-manuel.md).

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Voir le fichier [LICENSE](LICENSE).
