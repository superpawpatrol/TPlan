# Contribuer à TPlan

Documentation, interface et messages de commit sont rédigés en français, sur un ton professionnel et synthétique.

## Sources de vérité

- Les spécifications de [`docs/specs/`](docs/specs/) font foi. Ne rien développer qui n'y soit spécifié.
- Une information manquante n'est pas inventée : elle est ajoutée à `docs/specs/questions-ouvertes.md`, avec une option par défaut, puis l'option par défaut est appliquée.
- Contexte France uniquement : jours fériés et zones de vacances scolaires A, B, C.

## Branches

- Une branche par lot : `lot-N-<nom>` (par exemple `lot-2-referentiels-planning`).
- Les lots d'alignement des spécifications suivent `lot-0x-<nom>`.
- Aucun commit direct sur `main` : tout passe par une Pull Request.

## Commits

- Commits atomiques : un changement cohérent par commit.
- Message en français, à l'infinitif ou au présent, préfixé par un type : `feat`, `fix`, `docs`, `chore`, `ci`, `test`, `refactor`.
- Exemple : `feat: ajouter l'endpoint de santé`.

## Pull Requests

La description contient :

- l'objectif ;
- les fichiers modifiés ;
- les critères d'acceptation couverts et non couverts ;
- les risques ;
- la mention « non exécuté localement, à valider par la CI » tant que la CI n'a pas validé les tests.

Les tests sont écrits avec le code ; ne jamais présenter un test comme réussi avant le résultat de la CI.

## Règles de code

- Aucun secret dans le code : configuration par variables d'environnement, modèle dans `.env.example`.
- Aucune dépendance ajoutée sans justification écrite dans la description de la PR.
- Migrations SQL numérotées `NNNN_nom.sql` dans `db/migrations`, jamais modifiées après fusion : ajouter une nouvelle migration.
- Le schéma ORM (`src/db/schema.ts`) et les migrations restent alignés sur `docs/specs/03-modele-donnees.md` ; des tests le vérifient.
- Les règles métier (décompte, soldes) vivent dans des modules purs, sans accès à la base.

## Vérifications de la CI

Lint, types, tests unitaires, analyse de secrets, build, migrations et test de bout en bout. Voir `.github/workflows/ci.yml`.
