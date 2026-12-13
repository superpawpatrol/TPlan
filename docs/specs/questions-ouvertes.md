# Questions ouvertes

Chaque question ouverte porte une option par défaut, appliquée tant qu'aucune décision n'est prise. Statuts : ouverte, tranchée (décision du 13 décembre 2026), partiellement tranchée.

## Questions tranchées ou partiellement tranchées

| ID | Sujet | Décision | Statut | Reste à préciser | Impact |
|----|-------|----------|--------|------------------|--------|
| QO-001 | Rôles | Option proposée retenue : trois rôles – collaborateur (ses données), manager (son équipe, arbitrage des assignations), administrateur (paramétrage). | Tranchée | Aucun | EXG-030 ; Lot 1. |
| QO-002 | Workflow de validation des congés | Pas de validation dans l'outil : une absence saisie est enregistrée directement. | Tranchée | Aucun | EXG-015 devient W (hors périmètre) ; statuts d'absence de 03-modele-donnees.md simplifiés ; EXG-017 sans distinction « validé ». |
| QO-003 | Authentification | En v1, authentification simple par compte dans l'application. | Tranchée | Aucun (règles de sécurité : voir QO-019). | EXG-029 précisée ; « aucun mot de passe stocké » de l'option par défaut précédente abandonnée. |
| QO-004 | Acquisition et report des soldes | Période d'acquisition du 1er janvier au 31 décembre. | Partiellement tranchée | Taux d'acquisition, plafond et expiration du report : défaut inchangé (acquisition mensuelle paramétrable ; report plafonné à une valeur paramétrable, 0 par défaut). | EXG-018, EXG-019 sur l'année civile. |
| QO-005 | Hébergement | Serveur personnel en France (voir QO-018). | Tranchée | Aucun | 04-architecture.md : serveur personnel en France. |
| QO-009 | Métriques du tableau de bord | Jours par catégorie, taux de présence, taux de télétravail, absences. | Tranchée pour la liste | Formules des taux : voir QO-016. | EXG-026 à EXG-028. |
| QO-011 | Volumétrie | Hypothèse confirmée : jusqu'à 200 collaborateurs et 5 ans d'historique. | Tranchée | Aucun | 04-architecture.md. |
| QO-012 | Zone scolaire | La zone est visible dans le planning et se réfère au calendrier des vacances scolaires. | Tranchée | Aucun (la zone reste choisie par utilisateur, avec une valeur d'entreprise par défaut). | EXG-007. |
| QO-013 | Données sensibles | Aucun traitement de données de santé. Seule la notion « maladie » sert à distinguer le type d'absence ; aucun motif ni justificatif n'est stocké. | Tranchée | Visibilité du type « maladie » pour les autres utilisateurs (défaut : les autres voient seulement « absent »). | EXG-011 ; 03-modele-donnees.md. |
| QO-014 | Priorité des assignations | À l'appréciation du manager : pas de règle automatique. | Tranchée | Aucun | EXG-025. |
| QO-015 | Règles de télétravail | Quota adaptable selon le collaborateur. | Partiellement tranchée | Période et unité du quota : voir QO-017. | EXG-009, EXG-010. |
| QO-018 | Hébergement « local » | Hébergé en local sur un serveur personnel en France (et non chez un hébergeur). | Tranchée | Aucun (exploitation : voir QO-020). | 04-architecture.md ; Lot 1. |
| QO-019 | Sécurité des comptes | Mot de passe d'au moins 20 caractères avec majuscule, minuscule, chiffre et caractère spécial ; hachage Argon2id avec sel unique (décision du 13 décembre 2026, qui remplace SHA-256 initialement demandé, inadapté au stockage de mots de passe) ; paramètres minimaux OWASP : 19 MiB de mémoire, 2 itérations, parallélisme 1 ; verrouillage après 5 échecs. | Tranchée | Aucun (déblocage : voir QO-021). | EXG-029 ; 03-modele-donnees.md ; Lot 1. |
| QO-020 | Exploitation du serveur personnel | Tout est local : aucune exposition à Internet. | Tranchée | Sauvegardes : défaut sur un support local distinct du serveur, chiffrées, restauration testée. | 04-architecture.md ; EXG-032 ; Lot 1. |
| QO-021 | Verrouillage et réinitialisation des comptes | Après 5 échecs, le compte reste verrouillé jusqu'à un déblocage manuel par un administrateur ; pas de verrouillage temporaire. | Tranchée | Défaut : au moins deux comptes administrateur pour qu'un administrateur verrouillé puisse être débloqué par un autre. | EXG-029 ; 03-modele-donnees.md (champ `verrouille`). |
| QO-022 | Déploiement vers un serveur non exposé | Déploiement manuel. | Tranchée | Défaut : la CI produit une archive de build ; un administrateur l'installe selon une procédure documentée au Lot 1 ; le serveur n'ouvre que des connexions sortantes (sources calendaires officielles, mises à jour Debian). | 04-architecture.md ; EXG-008 ; EXG-032 ; Lot 1. |
| QO-023 | Accès hors du réseau local | L'accès se fait depuis le réseau local uniquement en v1. | Tranchée | Aucun. Conséquence : les saisies de télétravail se font depuis le réseau local ; un VPN pourra être étudié après la v1. | EXG-009, EXG-010 ; 04-architecture.md. |

## Questions ouvertes

| ID | Sujet | Question | Option par défaut proposée | Exigences liées |
|----|-------|----------|-----------------------------|------------------|
| QO-006 | Unités de décompte | Quels jours sont ouvrés et ouvrables pour l'entreprise, et quelle durée journalière en heures ? | Jours ouvrés : lundi à vendredi hors fériés ; jours ouvrables : lundi à samedi hors fériés ; 7 heures par jour, paramétrable. | EXG-012, EXG-013 |
| QO-007 | Demi-journées | Les demi-journées sont-elles nécessaires pour les absences et le télétravail ? | Oui : matin ou après-midi. | EXG-009, EXG-011 |
| QO-008 | Congés spéciaux | Quelle liste et quelles durées pour les congés spéciaux et le congé parental ? | Liste paramétrable, vide au départ ; sans calcul de droits ; durées saisies par l'administrateur. | EXG-011 |
| QO-010 | Alsace-Moselle et outre-mer | Faut-il gérer les jours fériés et calendriers scolaires locaux ? | Non au Lot 0 : France métropolitaine uniquement ; zone `metropole` de l'API. | EXG-005, 05-donnees-calendaires-france.md |
| QO-016 | Formules des taux du tableau de bord | Comment calculer le taux de présence et le taux de télétravail ? | Taux de présence = jours ouvrés sans absence ÷ jours ouvrés de la période ; taux de télétravail = jours de télétravail ÷ jours ouvrés sans absence. | EXG-026 à EXG-028 |
| QO-017 | Période du quota de télétravail | Le quota est-il hebdomadaire, mensuel ou annuel, et en jours ou en demi-journées ? | Quota hebdomadaire en jours, modifiable par collaborateur ; dépassement signalé sans blocage. | EXG-009, EXG-010 |
| QO-024 | Pile technique et contraintes de persistance du Lot 1 | Les versions et contraintes suivantes, non fixées par les spécifications, conviennent-elles ? Versions installées sur le serveur Debian : Node.js et PostgreSQL. | Appliqué par défaut : Next.js 16.5, React 19, Drizzle ORM 0.45, Node.js 24, PostgreSQL 13 ou plus ; e-mail unique ; `equipe_id` obligatoire, `manager_id`, zone et `assignation_id` facultatifs ; `heures_par_jour` = 7 par défaut (QO-006) ; `retenue` vraie par défaut ; clé primaire de `jour_ferie` = `date` (conforme au modèle, à revoir si QO-010 élargit les zones) ; unicité (collaborateur, type, année) pour les soldes ; formatage non bloquant en CI ; `package-lock.json` produit par la CI. | EXG-029, EXG-032, 03-modele-donnees.md, 04-architecture.md |
