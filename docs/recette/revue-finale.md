# Revue finale de la recette — Lot 7

Revue établie le 13 décembre 2026 sur la branche `lot-7-recette-documentation`, créée depuis `main` au commit `65172c9`. Elle s'appuie sur la [matrice de traçabilité](matrice.md) et sur `docs/specs/`, source de vérité.

## État des vérifications

Aucun test n'a été exécuté localement : **non exécuté localement, à valider par la CI**. La CI se déclenche à l'ouverture de la demande de fusion vers `main` ; aucun résultat n'existe à la date de cette revue. Cette revue ne déclare donc aucun test réussi. Les trois contrôles à lire dans l'exécution GitHub Actions sont :

- « Qualité » : formatage (non bloquant), lint, types et tests unitaires, dont le test de cohérence de la matrice ;
- « Analyse de secrets » ;
- « Build et test de bout en bout » : migrations, test de bout en bout, puis chargement et vérification du jeu de démonstration sur une base éphémère.

## Contenu du Lot 7

| Commit | Contenu |
|--------|---------|
| `c11771e` | QO-031 : conventions de recette et de démonstration |
| `50c7a26` | Matrice de traçabilité des 32 exigences |
| `7f2e78c` | Jeu de démonstration fictif (`scripts/demo.mjs`, données, test des données) |
| `e874970` | CI : base de démonstration éphémère, vérification des pages, test de cohérence de la matrice |
| `99b4535` | Guides utilisateur et d'administration, procédure de déploiement |
| Ce commit | Revue finale, correction d'une coquille de la matrice |

## Couverture

| Statut | Nombre | Exigences |
|--------|--------|-----------|
| Couvert | 24 | EXG-001, 003 à 008, 010 à 014, 016, 017, 020 à 028, 032 |
| Partiel | 3 | EXG-002, 009, 031 |
| Non couvert | 4 | EXG-018, 019, 029, 030 |
| Hors périmètre | 1 | EXG-015 |

« Couvert » signifie que des tests sont écrits, pas qu'ils réussissent. La matrice reste valable tant que les fichiers de tests et les scénarios cités existent : le test `tests/recette-matrice.test.ts` le contrôle.

## Écarts

1. EXG-029 (authentification) : non développée ; ni connexion, ni hachage Argon2id, ni verrouillage de compte (QO-026).
2. EXG-030 (rôles et permissions) : le rôle est enregistré mais aucune permission n'est appliquée.
3. EXG-018 et EXG-019 : non développées à la demande du commanditaire (QO-029, QO-004).
4. EXG-009 (télétravail) : une assignation de catégorie existe, mais ni déclaration par le collaborateur, ni demi-journée, ni quota hebdomadaire, ni signalement de dépassement (QO-015, QO-017).
5. EXG-002 : l'affichage de la couleur d'équipe sur les entrées du planning n'est vérifié par aucun test.
6. EXG-031 : aucun contrôle automatique de la langue de toutes les pages et de tous les messages.
7. EXG-015 : hors périmètre, aucun workflow de validation (QO-002).
8. Navigation : la page d'accueil ne propose que Planning, Catégories et Organisation ; Absences, Soldes et Tableau de bord ne s'ouvrent que par leur adresse ou depuis la page des absences.
9. Une absence ou une assignation enregistrée ne peut être ni modifiée ni supprimée dans l'outil.
10. La page `/organisation` et les actions de formulaire ne sont pas testées de bout en bout, seulement les API et les pages de lecture.
11. Vacances d'été non affichées faute de date de reprise (QO-025) ; France métropolitaine uniquement (QO-010).

## Risques

- Écriture sans authentification : avec `ORGANISATION_ECRITURE_ACTIVEE=true`, toute personne qui atteint le serveur peut créer, modifier ou supprimer des données. C'est le principal risque avant une mise en production.
- Données de santé : les pages n'affichent jamais le mot maladie, mais l'API de lecture, ouverte, expose encore le type d'absence (QO-028, point 7).
- Chargement de la démonstration et nouvelles étapes de la CI : jamais exécutés ; un échec éventuel se lira dans le job de bout en bout. Le serveur factice des sources est dupliqué entre `scripts/e2e.mjs` et `scripts/sources-factices.mjs`.
- Procédure de déploiement et exemple de service systemd : rédigés mais jamais exécutés sur un serveur réel.
- Démonstration : `npm run demo` refuse une base non vide, mais n'est pas conçu pour la production et n'a pas de commande de nettoyage.
- Test de cohérence de la matrice : il dépend du format des tableaux de `matrice.md` et de `02-exigences.md` ; un changement de colonnes le fera échouer.

## Décisions à prendre par le commanditaire

- Livrer l'authentification et les rôles (EXG-029, EXG-030) avant toute exposition des données réelles, ou accepter l'écriture sur réseau de confiance avec un pare-feu.
- Reprendre ou abandonner définitivement EXG-018 et EXG-019.
- Définir le télétravail déclaré avec quota (EXG-009) et la protection du type d'absence dans l'API (QO-013, QO-028).
- Ajouter la modification et la suppression d'une absence ou d'une assignation.
- Ajouter les liens manquants dans la navigation.
