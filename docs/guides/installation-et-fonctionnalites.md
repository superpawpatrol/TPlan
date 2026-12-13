# TPlan – Installation et description des fonctionnalités

TPlan est une application web de planning d'équipe : organisation, calendrier France, catégories sur mesure, congés et absences, soldes et tableau de bord. Ce document décrit l'installation et chaque fonctionnalité développée. Les spécifications de [`docs/specs/`](../specs/) font foi.

> Les tests et l'application n'ont pas été exécutés localement : ils sont validés par la CI GitHub Actions.

## 1. Installation

### Prérequis

- Node.js 24 (voir `.nvmrc`)
- PostgreSQL 13 ou plus, avec une base et un utilisateur dédiés
- Accès réseau sortant vers les sources officielles du calendrier (jours fériés, vacances scolaires)

### Étapes

Les commandes se lancent à la racine du dépôt.

```
npm install
cp .env.example .env
npm run migrate
npm run dev
```

1. Renseigner `DATABASE_URL` dans `.env` avant `npm run migrate`. Le fichier `.env` n'est jamais versionné.
2. `npm run migrate` applique les migrations SQL de `db/migrations` ; la commande peut être rejouée sans effet sur les migrations déjà appliquées.
3. `npm run dev` démarre l'application, par défaut sur `http://localhost:3000`.
4. Vérifier : `http://localhost:3000/api/sante?base=1` doit confirmer que l'application et la base répondent.

### Configuration

| Variable | Rôle | Défaut |
|----------|------|--------|
| `DATABASE_URL` | Connexion PostgreSQL (application et migrations) | Obligatoire |
| `PORT` | Port d'écoute | 3000 |
| `ORGANISATION_ECRITURE_ACTIVEE` | `true` pour autoriser toutes les écritures | Désactivée |
| `URL_JOURS_FERIES` | Source des jours fériés | API officielle Jours fériés |
| `URL_CALENDRIER_SCOLAIRE` | Source des vacances scolaires | Jeu « Le calendrier scolaire » |

Tant que l'authentification n'est pas développée, l'écriture est désactivée par défaut : sans `ORGANISATION_ECRITURE_ACTIVEE=true`, l'application se consulte mais ne se modifie pas. Une fois activée, toute personne qui atteint le serveur peut écrire, sans identification : à réserver à un réseau de confiance.

### Jeu de démonstration (facultatif)

```
ORGANISATION_ECRITURE_ACTIVEE=true npm run dev
BASE_URL=http://localhost:3000 npm run demo
```

Le script charge, par l'API, une organisation entièrement fictive (noms en « Démo », adresses en `.invalid`) sur 2026 et 2027. Il exige une base vide et des sources calendaires joignables, et s'arrête sinon. Ne jamais le lancer sur la base de production.

### Production

Le déploiement est manuel, sur un serveur Debian local non exposé à Internet : archive de build produite par la CI, migrations, démarrage de `server.js`, retour arrière et sauvegardes sont décrits dans [`docs/exploitation/deploiement-manuel.md`](../exploitation/deploiement-manuel.md).

### Commandes utiles

| Commande | Rôle |
|----------|------|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production (sortie autonome) |
| `npm run lint` | Analyse ESLint |
| `npm run typecheck` | Vérification des types |
| `npm test` | Tests unitaires (Vitest) |
| `npm run format` / `npm run format:check` | Formatage Prettier |
| `npm run migrate` | Applique les migrations |
| `npm run e2e` | Test de bout en bout (application démarrée requise) |
| `npm run demo` | Charge le jeu de démonstration fictif |

## 2. Fonctionnalités

### Organisation (`/organisation`)

- Gestion des départements, des équipes (rattachées à un département) et des collaborateurs : nom, e-mail unique, équipe, rôle, dates d'entrée et de sortie, zone scolaire.
- Couleurs au format `#RRGGBB`, modifiables.
- Zone scolaire par défaut de l'entreprise (A, B ou C), appliquée aux collaborateurs sans zone.
- Un département qui contient des équipes, une équipe qui contient des collaborateurs et un collaborateur qui a des soldes ou un journal ne peuvent pas être supprimés.
- Le rôle est enregistré mais n'a aucun effet : aucune permission n'est encore appliquée.

### Calendrier France

- Jours fériés de France métropolitaine et vacances scolaires des zones A, B et C, chargés depuis les sources officielles et conservés en base.
- Actualisation au plus une fois par 24 heures. Si une source est injoignable, les dernières données sont utilisées et un avertissement s'affiche.
- Les vacances d'été ne sont pas affichées faute de date de reprise ; Alsace-Moselle et outre-mer ne sont pas gérés.
- Données sous Licence Ouverte 2.0 / Etalab 2.0.

### Planning d'équipe (`/planning`)

- Grille d'une ligne par collaborateur et d'une colonne par jour, en vue semaine ou mois.
- Filtres par département et par équipe.
- Week-ends grisés, jours fériés nommés, vacances scolaires de la zone du collaborateur.
- Catégories assignées avec leur couleur, absences, légende.
- Conflits signalés et arbitrés par le manager (voir plus bas).

### Catégories (`/categories`)

- Quatre catégories initiales : télétravail, déplacement, jour d'école, intervention.
- Création, modification du nom et de la couleur, archivage. Il n'y a pas de suppression ; une catégorie archivée reste visible dans l'historique.

### Assignation et conflits

- Une catégorie s'assigne à un collaborateur, à un département ou à toute l'entreprise, sur une période en jours entiers. Une entrée de planning est créée pour chaque collaborateur actif visé.
- Aucune priorité automatique : deux catégories différentes le même jour pour une même personne forment un conflit, signalé dans le planning. Le manager choisit l'assignation à conserver avec « Retenir » ; l'autre est conservée mais n'est plus affichée.
- Le télétravail est une catégorie comme les autres : pas de déclaration par le collaborateur, de quota hebdomadaire ni de signalement de dépassement.

### Congés et absences (`/absences`)

- Quatre types initiaux : congé, arrêt maladie, congé spécial, congé parental. La liste est extensible.
- Chaque type a une unité de décompte : jours ouvrés (lundi à vendredi hors jours fériés), jours ouvrables (lundi à samedi hors jours fériés) ou heures (jours ouvrés × heures par jour du collaborateur, 7 par défaut). L'unité ne peut plus changer dès qu'une absence du type existe.
- La durée est calculée à la saisie ; une demi-journée vaut la moitié. Les demi-journées sont possibles au début et à la fin.
- Deux absences d'une même personne ne peuvent pas se chevaucher.
- Saisie directe, sans validation et sans motif. Un arrêt maladie s'affiche toujours « Absent » dans les pages.
- Si les jours fériés d'une année de la période sont indisponibles, la saisie est refusée.
- Une absence enregistrée ne peut être ni modifiée ni supprimée dans l'outil.

### Soldes (`/soldes`)

- Calcul à l'affichage par collaborateur, type d'absence qui débite le solde et année civile : restant = acquis + report − pris − planifié, dans l'unité du type.
- L'acquis et le report sont saisis à la main : l'acquisition mensuelle et le report automatique ne sont pas développés.
- Une absence compte en entier pour l'année de son premier jour ; elle est « prise » si elle a commencé au plus tard aujourd'hui (Europe/Paris), « planifiée » sinon.
- Un solde négatif est affiché et signalé, sans blocage.
- Filtre par équipe, totaux par type, journal d'audit en lecture seule de chaque modification de l'acquis ou du report.

### Tableau de bord (`/tableau-de-bord`)

- Indicateurs par collaborateur ou par équipe, pour une à cinq années civiles : jours par catégorie, absences par type, taux de présence, taux de télétravail.
- Avec deux années ou plus, chaque indicateur est comparé à l'année la plus ancienne : écart en valeur (points de pourcentage pour les taux) et en pourcentage, avec un graphique en barres.
- L'année en cours s'arrête à la date du jour ; les années incomplètes sont signalées ; une équipe est celle de ses collaborateurs actuels.
- Si les jours fériés d'une année sont indisponibles, l'année n'est pas calculée.

### API et santé

| Adresse | Rôle |
|---------|------|
| `/api/organisation/{departements, equipes, collaborateurs}` | Liste (GET) et création (POST) ; modification (PUT) et suppression (DELETE) sur `/{id}` |
| `/api/organisation/configuration` | Zone scolaire par défaut (GET, PUT) |
| `/api/planning/categories` | Liste, création ; modification et archivage par PUT sur `/{id}` |
| `/api/planning/assignations`, `/api/planning/arbitrage` | Assignation et arbitrage (POST) |
| `/api/absences/types`, `/api/absences/absences` | Types et absences |
| `/api/soldes/soldes`, `/api/soldes/droits`, `/api/soldes/journal` | Soldes, saisie des droits, journal d'audit |
| `/api/tableau-de-bord` | Indicateurs et comparaison (`vue`, `id`, `annees`) |
| `/api/sante` | Santé de l'application (`?base=1` vérifie aussi PostgreSQL) |

## 3. Limites actuelles

- Pas d'authentification, de rôles ni de gestion de comptes.
- Pas de déclaration du télétravail avec quota, ni d'acquisition et de report automatiques des congés.
- Pas de modification ni de suppression d'une absence ou d'une assignation.
- La page d'accueil ne propose que Planning, Catégories et Organisation ; les autres pages s'ouvrent par leur adresse.
- L'API de lecture est ouverte et expose encore le type d'absence, alors que les pages affichent « Absent ».

## 4. Pour aller plus loin

- Spécifications : [`docs/specs/`](../specs/)
- Guide utilisateur : [`guide-utilisateur.md`](guide-utilisateur.md)
- Guide d'administration : [`guide-administration.md`](guide-administration.md)
- Déploiement : [`docs/exploitation/deploiement-manuel.md`](../exploitation/deploiement-manuel.md)
- Recette : [`docs/recette/matrice.md`](../recette/matrice.md) et [`docs/recette/revue-finale.md`](../recette/revue-finale.md)
