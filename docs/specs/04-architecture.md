# 04 – Architecture

Statut : décision du 13 décembre 2026 – option A retenue, avec une base PostgreSQL hébergée sur un serveur Linux Debian (et non une base managée), situé dans l'Union européenne (QO-005). Les points d'exploitation restent ouverts (voir « Conséquences de la décision »).

Contrainte structurante : aucun environnement local de développement. Le build, les tests et le déploiement passent par GitHub Actions. Les coûts ci-dessous sont des ordres de grandeur qualitatifs : les tarifs actuels des fournisseurs n'ont pas été vérifiés au Lot 0.

Dimensionnement confirmé (QO-011) : jusqu'à 200 collaborateurs et 5 ans d'historique.

## Options comparées

### Option A – Application full-stack TypeScript + PostgreSQL (retenue)

Framework full-stack TypeScript (par exemple Next.js), base PostgreSQL, ORM typé. Dans la version initialement comparée, la base était managée ; la décision la remplace par une instance PostgreSQL sur serveur Debian.

### Option B – Application Python (Django) + PostgreSQL sur PaaS

Application Django rendue côté serveur avec interactions légères, base PostgreSQL, déploiement sur un PaaS avec hébergement en France ou dans l'UE.

### Option C – SPA + Backend-as-a-Service

Interface monopage et services gérés pour la base, l'authentification et les API, avec peu de code serveur.

## Comparaison

| Critère | Option A | Option B | Option C |
|---------|----------|----------|----------|
| Déploiement sans environnement local | Très bon avec une base managée ; bon avec un serveur Debian (déploiement et migrations à automatiser dans la CI) | Bon : déploiement Git sur PaaS, prévisualisation selon l'offre | Bon : peu d'infrastructure, mais configuration du service à distance |
| Coût | Faible à moyen ; un serveur Debian est un coût fixe, plus le temps d'exploitation | Faible à moyen | Faible au départ, risque d'augmentation avec l'usage |
| Maintenabilité | Bonne : un langage, types partagés ; exploitation de la base à la charge de l'équipe | Bonne : framework mature, administration intégrée | Moyenne : règles métier réparties entre client et service, dépendance au fournisseur |
| Calculs métier (jours ouvrés, soldes) | Testables en unité dans le même langage | Testables en unité | À placer côté client ou en fonctions distantes, tests plus difficiles |
| Données personnelles (comptes, absences) | Maîtrise totale, y compris localisation des données dans l'UE | Maîtrise totale | Dépend du fournisseur et de la région |
| Interface de planning interactive | Très bon | Moyen à bon | Très bon |

## Décision

Option A, avec PostgreSQL sur un serveur Linux Debian situé dans l'UE. Les règles métier (décompte, soldes) sont isolées dans un module pur, sans accès à la base, pour être testées par la CI.

Authentification (QO-003) : en v1, comptes propres à l'application (e-mail et mot de passe). Les mots de passe sont stockés sous forme hachée avec un algorithme éprouvé ; le choix de la bibliothèque est justifié par écrit dans la Pull Request du Lot 1. Les règles de sécurité des comptes sont en QO-019.

## Conséquences de la décision

Les éléments suivants ne sont pas encore entièrement spécifiés ; ils sont consignés dans `questions-ouvertes.md` (QO-005, QO-018, QO-019) avec une option par défaut.

- Exploitation de la base : sauvegardes, restauration testée, mises à jour de sécurité Debian et PostgreSQL, supervision. Ces tâches incombent à l'équipe, contrairement à une base managée.
- Accès réseau : la base n'est pas exposée publiquement ; connexions chiffrées (TLS) et accès limité aux hôtes de l'application.
- Migrations de schéma : exécutées par la CI/CD, versionnées dans le dépôt, jamais manuellement.
- Environnements : une base distincte pour la production et pour la prévisualisation ; aucune donnée de production en prévisualisation.
- Secrets : chaîne de connexion fournie par secrets GitHub ou variables d'environnement, jamais dans le code (EXG-032).
- Localisation : serveur situé dans l'UE. Le sens précis de « local » (sur site ou chez un hébergeur) et le choix de l'hébergeur sont ouverts (QO-018).
- Hébergement de l'application web (même serveur Debian ou plateforme) : non défini (QO-005).

Conditions restantes : QO-005 et QO-018 (hébergement), QO-019 (sécurité des comptes). QO-003 et QO-011 sont tranchées.

## CI minimale (Lot 1)

- Lint, tests unitaires et build à chaque Pull Request.
- Analyse de secrets (EXG-032).
- Aucune dépendance ajoutée sans justification écrite dans la PR.
