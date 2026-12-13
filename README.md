# TPlan

TPlan est une application web de planning d'équipe : planning personnalisable, calendrier France (jours fériés et zones de vacances scolaires A, B, C), télétravail, congés et absences, soldes, catégories sur mesure, assignation et tableau de bord.

## État du projet

Le Lot 1 (socle technique) met en place la structure, l'outillage, la CI, le schéma de données initial, une page d'accueil et un endpoint de santé. Aucune fonctionnalité métier n'est encore développée. Les spécifications font foi : voir [`docs/specs/`](docs/specs/).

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
├── src/db/schema.ts           Schéma ORM
├── src/lib/                   Configuration, base de données, santé
└── tests/                     Tests unitaires
```

## Configuration

La configuration passe par des variables d'environnement, documentées dans `.env.example` : `DATABASE_URL` (obligatoire) et `PORT` (défaut 3000). Aucun secret ne figure dans le dépôt.

## Intégration continue

Chaque Pull Request vers `main` exécute : formatage (non bloquant au Lot 1), lint, vérification des types, tests unitaires, analyse de secrets, build, migrations sur PostgreSQL, test de bout en bout et production de l'archive de déploiement.

## Déploiement

Le déploiement est manuel, sur un serveur Debian local non exposé à Internet : voir [`docs/exploitation/deploiement-manuel.md`](docs/exploitation/deploiement-manuel.md).

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Voir le fichier [LICENSE](LICENSE).
