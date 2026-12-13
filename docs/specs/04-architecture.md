# 04 – Architecture

Statut : décision du 13 décembre 2026 – option A retenue, avec une base PostgreSQL sur un serveur Linux Debian personnel, hébergé en local en France (QO-005, QO-018). Tout est local, sans exposition à Internet (QO-020). Restent ouverts : mode de déploiement (QO-022) et accès hors du réseau local (QO-023).

Contrainte structurante : aucun environnement local de développement. Le build et les tests passent par GitHub Actions. Les coûts ci-dessous sont des ordres de grandeur qualitatifs : les tarifs actuels des fournisseurs n'ont pas été vérifiés au Lot 0.

Dimensionnement confirmé (QO-011) : jusqu'à 200 collaborateurs et 5 ans d'historique.

## Options comparées

### Option A – Application full-stack TypeScript + PostgreSQL (retenue)

Framework full-stack TypeScript (par exemple Next.js), base PostgreSQL, ORM typé. Dans la version initialement comparée, la base était managée ; la décision la remplace par une instance PostgreSQL sur un serveur Debian personnel.

### Option B – Application Python (Django) + PostgreSQL sur PaaS

Application Django rendue côté serveur avec interactions légères, base PostgreSQL, déploiement sur un PaaS avec hébergement en France ou dans l'UE.

### Option C – SPA + Backend-as-a-Service

Interface monopage et services gérés pour la base, l'authentification et les API, avec peu de code serveur.

## Comparaison

| Critère | Option A | Option B | Option C |
|---------|----------|----------|----------|
| Déploiement sans environnement local | Très bon avec une base managée ; avec un serveur local non exposé, le déploiement exige un exécuteur auto-hébergé ou une procédure manuelle (QO-022) | Bon : déploiement Git sur PaaS, prévisualisation selon l'offre | Bon : peu d'infrastructure, mais configuration du service à distance |
| Coût | Faible à moyen ; un serveur Debian est un coût fixe, plus le temps d'exploitation | Faible à moyen | Faible au départ, risque d'augmentation avec l'usage |
| Maintenabilité | Bonne : un langage, types partagés ; exploitation de la base à la charge de l'équipe | Bonne : framework mature, administration intégrée | Moyenne : règles métier réparties entre client et service, dépendance au fournisseur |
| Calculs métier (jours ouvrés, soldes) | Testables en unité dans le même langage | Testables en unité | À placer côté client ou en fonctions distantes, tests plus difficiles |
| Données personnelles (comptes, absences) | Maîtrise totale, données conservées en France sur un serveur personnel non exposé à Internet | Maîtrise totale | Dépend du fournisseur et de la région |
| Interface de planning interactive | Très bon | Moyen à bon | Très bon |

## Décision

Option A, avec PostgreSQL sur un serveur Linux Debian personnel, hébergé en local en France et non exposé à Internet. Les règles métier (décompte, soldes) sont isolées dans un module pur, sans accès à la base, pour être testées par la CI.

Authentification (QO-003, QO-019, QO-021) : en v1, comptes propres à l'application (e-mail et mot de passe). Mot de passe de 20 caractères minimum avec majuscule, minuscule, chiffre et caractère spécial. Hachage Argon2id avec sel unique par mot de passe, paramétré au minimum selon les recommandations de l'OWASP (19 MiB de mémoire, 2 itérations, parallélisme 1) ; la bibliothèque retenue est justifiée par écrit dans la Pull Request du Lot 1. Verrouillage après 5 échecs consécutifs, levé uniquement par un déblocage manuel d'un administrateur.

## Conséquences de la décision

- Exploitation de la base : sauvegardes, restauration testée, mises à jour de sécurité Debian et PostgreSQL, supervision. Ces tâches incombent à l'équipe, contrairement à une base managée.
- Exposition : aucun service n'est exposé à Internet (QO-020). L'application est accessible depuis le réseau local ; la base n'est joignable que depuis l'hôte de l'application, en connexion chiffrée (TLS). Les accès sortants nécessaires (sources calendaires officielles, EXG-008, mises à jour Debian) restent à préciser (QO-022).
- Sauvegardes : sur un support local distinct du serveur, chiffrées, avec restauration testée. Une copie hors site n'est pas retenue, étant donné que tout est local.
- Comptes : le déblocage étant manuel, au moins deux comptes administrateur sont recommandés pour qu'un administrateur verrouillé puisse être débloqué par un autre.
- Déploiement : un serveur non exposé n'est pas joignable par les exécuteurs GitHub Actions hébergés ; le mode de déploiement est à décider (QO-022).
- Accès utilisateurs : l'accès depuis un autre lieu que le réseau local, notamment pour le télétravail, n'est pas défini (QO-023).
- Migrations de schéma : versionnées dans le dépôt, exécutées par la procédure de déploiement, jamais à la main sur la base.
- Environnements : une base distincte pour la production et pour la prévisualisation ; aucune donnée de production en prévisualisation.
- Secrets : chaîne de connexion fournie par secrets GitHub ou variables d'environnement, jamais dans le code (EXG-032).
- Localisation : serveur personnel situé en France. L'application web est hébergée sur ce même serveur (QO-005).

Questions restantes pour le Lot 1 : QO-022 (déploiement) et QO-023 (accès hors réseau local). QO-001, 003, 005, 011, 018, 019, 020 et 021 sont tranchées.

## CI minimale (Lot 1)

- Lint, tests unitaires et build à chaque Pull Request.
- Analyse de secrets (EXG-032).
- Aucune dépendance ajoutée sans justification écrite dans la PR.
