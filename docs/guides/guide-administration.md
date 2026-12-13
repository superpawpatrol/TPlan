# Guide d'administration

Destiné à la personne qui installe et exploite TPlan sur le serveur local. Il ne décrit que ce qui est développé au 13 décembre 2026. La procédure d'installation est dans [`docs/exploitation/deploiement-manuel.md`](../exploitation/deploiement-manuel.md). Rien n'a été exécuté localement : validation par la CI et lors du premier déploiement.

## Configuration

La configuration passe par des variables d'environnement (modèle : `.env.example`). Aucun secret ne doit figurer dans le dépôt.

| Variable | Rôle | Défaut |
|----------|------|--------|
| `DATABASE_URL` | Connexion PostgreSQL de l'application et des migrations | Obligatoire |
| `PORT` | Port d'écoute de l'application | 3000 |
| `ORGANISATION_ECRITURE_ACTIVEE` | `true` pour autoriser toutes les écritures (organisation, catégories, assignations, arbitrage, types d'absence, absences, droits de solde) | Désactivée |
| `URL_JOURS_FERIES` | Source des jours fériés | `https://calendrier.api.gouv.fr/jours-feries` |
| `URL_CALENDRIER_SCOLAIRE` | Source des vacances scolaires | Jeu `fr-en-calendrier-scolaire` de data.education.gouv.fr |

## Activer l'écriture : une décision d'exploitation

Tant que l'authentification n'est pas développée, l'écriture est désactivée par défaut (QO-026). Lorsque `ORGANISATION_ECRITURE_ACTIVEE=true`, toute personne qui atteint le serveur peut créer, modifier ou supprimer des données, sans identification. Il convient donc de n'activer l'écriture que sur un réseau de confiance, de limiter l'accès au serveur par son pare-feu, et de la désactiver en dehors des périodes de saisie.

## Paramétrer l'organisation

- `/organisation` : départements, équipes (rattachées à un département), collaborateurs (nom, e-mail unique, équipe, rôle, dates d'entrée et de sortie, zone scolaire). Les couleurs sont au format `#RRGGBB`. La zone scolaire par défaut de l'entreprise s'applique aux collaborateurs sans zone.
- Un département qui contient des équipes, une équipe qui contient des collaborateurs et un collaborateur qui a des soldes ou un journal ne peuvent pas être supprimés.
- Le rôle d'un collaborateur est enregistré mais n'a aucun effet : aucune permission n'est encore appliquée.
- Aucun mot de passe n'est stocké : les collaborateurs sont créés sans mot de passe.

## Catégories et types d'absence

- `/categories` : quatre catégories initiales (télétravail, déplacement, jour d'école, intervention). On peut en créer, modifier le nom et la couleur, et les archiver ; il n'y a pas de suppression. Une catégorie archivée reste visible dans l'historique mais n'est plus proposée.
- `/absences` : quatre types initiaux, tous en jours ouvrés (congé, arrêt maladie, congé spécial, congé parental). On peut en créer et en modifier : nom unique, famille, unité (jours ouvrés, jours ouvrables, heures), débit du solde. L'unité ne peut plus changer dès qu'une absence de ce type existe. Pour les heures, la durée est de 7 heures par jour par défaut.
- Aucune règle légale n'est appliquée (droits, durée des congés spéciaux, premier jour décompté).

## Soldes

L'acquis et le report se saisissent sur `/soldes`, par collaborateur, type qui débite le solde et année civile. Aucun report ni crédit automatique n'existe. Chaque modification est inscrite au journal d'audit (champ, ancienne et nouvelle valeur, date) ; il est en lecture seule et l'auteur reste vide tant que l'authentification n'est pas développée.

## Calendrier officiel

Les jours fériés (métropole) et les vacances scolaires des zones A, B, C sont chargés depuis les sources officielles et conservés en base. L'actualisation a lieu au chargement du planning si la dernière date de plus de 24 heures, avec une nouvelle tentative après 10 minutes en cas d'échec. Si une source est injoignable, les dernières données sont utilisées et un avertissement s'affiche. Pour une année jamais chargée, la saisie d'absence est refusée (503) et le tableau de bord ne la calcule pas : le serveur doit donc pouvoir joindre les sources au moins une fois par année utilisée.

## Jeu de données de démonstration

`npm run demo` charge, par l'API, une organisation entièrement fictive (noms en « Démo », adresses en `.invalid`) sur 2026 et 2027. Il exige `ORGANISATION_ECRITURE_ACTIVEE=true`, des sources calendaires joignables et une base vide ; il s'arrête sinon. `BASE_URL` indique l'adresse de l'application (`http://localhost:3000` par défaut). Ne jamais le lancer sur la base de production : il n'existe pas de commande de nettoyage, la démonstration se fait sur une base dédiée que l'on peut recréer.

## Surveillance

`/api/sante` répond que l'application fonctionne ; `/api/sante?base=1` vérifie aussi la connexion à PostgreSQL.

## Données personnelles

L'application stocke le nom, l'e-mail, les dates d'entrée et de sortie, la zone scolaire, les absences (type et dates), les catégories assignées et le journal des soldes. Aucun motif ni justificatif médical n'est enregistré (QO-013). Les pages affichent un arrêt de travail sous le seul libellé « Absent », mais l'API de lecture, ouverte sans authentification, expose encore le type d'absence. Voir la revue finale de la recette pour les risques résiduels.

## Limites connues

- Pas d'authentification, de rôles ni de gestion de comptes ; pas de verrouillage de compte.
- Pas de modification ni de suppression d'une absence ou d'une assignation.
- Pas de déclaration de télétravail avec quota ; pas d'acquisition ni de report automatiques.
- Aucune sauvegarde n'est faite par l'application : voir la procédure de déploiement.
