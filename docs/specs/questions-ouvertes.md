# Questions ouvertes

Chaque question ouverte porte une option par défaut, appliquée tant qu'aucune décision n'est prise. Statuts : ouverte, tranchée (décision du 13 décembre 2026), partiellement tranchée.

## Questions tranchées ou partiellement tranchées

| ID | Sujet | Décision | Statut | Reste à préciser | Impact |
|----|-------|----------|--------|------------------|--------|
| QO-002 | Workflow de validation des congés | Pas de validation dans l'outil : une absence saisie est enregistrée directement. | Tranchée | Aucun | EXG-015 devient W (hors périmètre) ; statuts d'absence de 03-modele-donnees.md à simplifier ; EXG-017 sans distinction « validé ». |
| QO-003 | Authentification | En v1, authentification simple par compte dans l'application. | Tranchée | Politique de mot de passe, réinitialisation, hachage : voir QO-019. | EXG-029 précisée ; « aucun mot de passe stocké » de l'option par défaut précédente abandonnée. |
| QO-004 | Acquisition et report des soldes | Période d'acquisition du 1er janvier au 31 décembre. | Partiellement tranchée | Taux d'acquisition, plafond et expiration du report : défaut inchangé (acquisition mensuelle paramétrable ; report plafonné à une valeur paramétrable, 0 par défaut). | Glossaire (période de référence) et EXG-018, EXG-019 à aligner sur l'année civile. |
| QO-005 | Hébergement | Hébergement « local en UE ». | Partiellement tranchée | Sens de « local » et choix de l'hébergeur : voir QO-018. | 04-architecture.md : serveur Debian situé dans l'UE. |
| QO-009 | Métriques du tableau de bord | Jours par catégorie, taux de présence, taux de télétravail, absences. | Tranchée pour la liste | Formules des taux : voir QO-016. | EXG-026 à EXG-028 à détailler. |
| QO-011 | Volumétrie | Hypothèse confirmée : jusqu'à 200 collaborateurs et 5 ans d'historique. | Tranchée | Aucun | 04-architecture.md : condition QO-011 levée. |
| QO-012 | Zone scolaire | La zone est visible dans le planning et se réfère au calendrier des vacances scolaires. | Tranchée | Aucun (la zone reste choisie par utilisateur, avec une valeur d'entreprise par défaut, comme prévu). | EXG-007 : affichage de la zone dans la vue planning. |
| QO-013 | Données sensibles | Aucun traitement de données de santé. Seule la notion « maladie » sert à distinguer le type d'absence ; aucun motif ni justificatif n'est stocké. | Tranchée | Visibilité du type « maladie » pour les autres utilisateurs (défaut : les autres voient seulement « absent »). | EXG-011 inchangée ; 03-modele-donnees.md : aucun champ de motif. |
| QO-014 | Priorité des assignations | À l'appréciation du manager : pas de règle automatique. | Tranchée | Aucun | EXG-025 reformulée (arbitrage manuel par le manager) ; sa référence « QO-012 » devient QO-014. |
| QO-015 | Règles de télétravail | Quota adaptable selon le collaborateur. | Partiellement tranchée | Période et unité du quota : voir QO-017. | EXG-009, EXG-010 ; attribut de quota sur COLLABORATEUR. |

## Questions ouvertes

| ID | Sujet | Question | Option par défaut proposée | Exigences liées |
|----|-------|----------|-----------------------------|------------------|
| QO-001 | Rôles | Quels rôles et quelles permissions (collaborateur, manager, administrateur, RH) ? | Trois rôles : collaborateur (ses données), manager (son équipe, arbitrage des assignations), administrateur (paramétrage). | EXG-001, EXG-030 |
| QO-006 | Unités de décompte | Quels jours sont ouvrés et ouvrables pour l'entreprise, et quelle durée journalière en heures ? | Jours ouvrés : lundi à vendredi hors fériés ; jours ouvrables : lundi à samedi hors fériés ; 7 heures par jour, paramétrable. | EXG-012, EXG-013 |
| QO-007 | Demi-journées | Les demi-journées sont-elles nécessaires pour les absences et le télétravail ? | Oui : matin ou après-midi. | EXG-009, EXG-011 |
| QO-008 | Congés spéciaux | Quelle liste et quelles durées pour les congés spéciaux et le congé parental ? | Liste paramétrable, vide au départ ; sans calcul de droits ; durées saisies par l'administrateur. | EXG-011 |
| QO-010 | Alsace-Moselle et outre-mer | Faut-il gérer les jours fériés et calendriers scolaires locaux ? | Non au Lot 0 : France métropolitaine uniquement ; zone `metropole` de l'API. | EXG-005, 05-donnees-calendaires-france.md |
| QO-016 | Formules des taux du tableau de bord | Comment calculer le taux de présence et le taux de télétravail ? | Taux de présence = jours ouvrés sans absence ÷ jours ouvrés de la période ; taux de télétravail = jours de télétravail ÷ jours ouvrés sans absence. | EXG-026 à EXG-028 |
| QO-017 | Période du quota de télétravail | Le quota est-il hebdomadaire, mensuel ou annuel, et en jours ou en demi-journées ? | Quota hebdomadaire en jours, modifiable par collaborateur ; dépassement signalé sans blocage. | EXG-009, EXG-010 |
| QO-018 | Hébergement « local en UE » | « Local » signifie-t-il sur site (propres locaux) ou chez un hébergeur situé dans l'UE ? Quel hébergeur ? | Serveur Debian chez un hébergeur situé dans l'UE ; hébergeur à choisir au Lot 1. | 04-architecture.md |
| QO-019 | Sécurité des comptes | Quelles règles pour les mots de passe (longueur, hachage, réinitialisation, verrouillage après échecs) ? | Hachage avec algorithme éprouvé pour mots de passe, longueur minimale de 12 caractères, réinitialisation par e-mail à usage unique, limitation des tentatives. | EXG-029 |
