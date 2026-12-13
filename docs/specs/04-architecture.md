# 04 – Architecture

Statut : proposition soumise à validation. Aucun choix n'est figé avant la décision sur QO-003 (authentification) et QO-005 (hébergement).

Contrainte structurante : aucun environnement local. Le build, les tests et le déploiement passent par GitHub Actions et une plateforme d'hébergement alimentée par Git. Les coûts ci-dessous sont des ordres de grandeur qualitatifs : les tarifs actuels des fournisseurs n'ont pas été vérifiés au Lot 0.

## Options comparées

### Option A – Application full-stack TypeScript + PostgreSQL managé

Framework full-stack TypeScript (par exemple Next.js), base PostgreSQL managée, ORM typé, déploiement par plateforme Git avec prévisualisation par Pull Request.

### Option B – Application Python (Django) + PostgreSQL sur PaaS

Application Django rendue côté serveur avec interactions légères, base PostgreSQL, déploiement sur un PaaS avec hébergement en France ou dans l'UE.

### Option C – SPA + Backend-as-a-Service

Interface monopage et services gérés pour la base, l'authentification et les API, avec peu de code serveur.

## Comparaison

| Critère | Option A | Option B | Option C |
|---------|----------|----------|----------|
| Déploiement sans environnement local | Très bon : prévisualisation par PR, déploiement Git | Bon : déploiement Git sur PaaS, prévisualisation selon l'offre | Bon : peu d'infrastructure, mais configuration du service à distance |
| Coût | Faible à moyen ; paliers gratuits possibles au démarrage | Faible à moyen | Faible au départ, risque d'augmentation avec l'usage |
| Maintenabilité | Bonne : un langage, types partagés | Bonne : framework mature, administration intégrée | Moyenne : règles métier réparties entre client et service, dépendance au fournisseur |
| Calculs métier (jours ouvrés, soldes) | Testables en unité dans le même langage | Testables en unité | À placer côté client ou en fonctions distantes, tests plus difficiles |
| Données sensibles (arrêt maladie, QO-013) | Maîtrise totale | Maîtrise totale | Dépend du fournisseur et de la région |
| Interface de planning interactive | Très bon | Moyen à bon | Très bon |

## Recommandation

Option A. Elle combine le meilleur levier pour notre contrainte (prévisualisation de chaque PR sans exécution locale), un langage unique avec typage, et des règles métier testées en CI. Les règles métier (décompte, soldes) sont isolées dans un module pur, sans accès à la base, pour être testées par la CI.

Cette recommandation reste conditionnelle à :

- QO-005 : l'hébergeur doit offrir une région UE (ou France si exigé).
- QO-003 : la solution d'authentification doit s'intégrer au framework choisi.
- QO-011 : la volumétrie ne doit pas excéder ce qu'un PostgreSQL managé standard supporte.

## CI minimale (Lot 1)

- Lint, tests unitaires et build à chaque Pull Request.
- Analyse de secrets (EXG-032).
- Aucune dépendance ajoutée sans justification écrite dans la PR.
