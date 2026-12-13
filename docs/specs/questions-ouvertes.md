# Questions ouvertes

Chaque question porte une option par défaut, appliquée tant qu'aucune décision n'est prise. Statut initial de toutes les questions : ouverte.

| ID | Sujet | Question | Option par défaut proposée | Exigences liées |
|----|-------|----------|-----------------------------|------------------|
| QO-001 | Rôles | Quels rôles et quelles permissions (collaborateur, responsable d'équipe, administrateur, RH) ? | Trois rôles : collaborateur (ses données), responsable (son équipe, validation), administrateur (paramétrage). | EXG-001, EXG-030 |
| QO-002 | Workflow de validation des congés | Les demandes sont-elles validées, par qui, avec quels statuts et délais ? | Validation par le responsable direct ; statuts : brouillon, en attente, validée, refusée, annulée ; pas de délai automatique. | EXG-015 |
| QO-003 | Authentification | SSO d'entreprise, e-mail et mot de passe, ou lien magique ? | Authentification par e-mail avec fournisseur externe, sans stockage de mots de passe par l'application. | EXG-029 |
| QO-004 | Acquisition et report des soldes | Quelles règles d'acquisition (mensuelle, annuelle), de période de référence, de plafond et d'expiration du report ? | Période du 1er juin au 31 mai ; acquisition mensuelle paramétrable par type ; report plafonné à une valeur paramétrable (0 par défaut) ; aucune règle conventionnelle codée en dur. | EXG-017 à EXG-019 |
| QO-005 | Hébergement | Où héberger les données (région, fournisseur, exigence de souveraineté) ? | Région UE, fournisseur à déterminer au Lot 1, données de production séparées de la prévisualisation. | 04-architecture.md |
| QO-006 | Unités de décompte | Quels jours sont ouvrés et ouvrables pour l'entreprise, et quelle durée journalière en heures ? | Jours ouvrés : lundi à vendredi hors fériés ; jours ouvrables : lundi à samedi hors fériés ; 7 heures par jour, paramétrable. | EXG-012, EXG-013 |
| QO-007 | Demi-journées | Les demi-journées sont-elles nécessaires pour les absences et le télétravail ? | Oui : matin ou après-midi. | EXG-009, EXG-011 |
| QO-008 | Congés spéciaux | Quelle liste et quelles durées pour les congés spéciaux et le congé parental ? | Liste paramétrable, vide au départ ; sans calcul de droits ; durées saisies par l'administrateur. | EXG-011 |
| QO-009 | Métriques du tableau de bord | Quelles métriques précises (jours par catégorie, taux de présence, taux de télétravail, absences) et quelles règles de comparaison ? | Jours par catégorie et par type d'absence, taux de télétravail, comparaison année par année en valeur et en écart. | EXG-026 à EXG-028 |
| QO-010 | Alsace-Moselle et outre-mer | Faut-il gérer les jours fériés et calendriers scolaires locaux ? | Non au Lot 0 : France métropolitaine uniquement ; zone `metropole` de l'API. | EXG-005, 05-donnees-calendaires-france.md |
| QO-011 | Volumétrie | Combien de collaborateurs, d'équipes et d'années d'historique ? | Jusqu'à 200 collaborateurs et 5 ans d'historique ; hypothèse à confirmer. | 04-architecture.md |
| QO-012 | Zone scolaire | La zone A, B ou C est-elle définie par utilisateur, par site ou pour l'entreprise ? | Zone choisie par chaque utilisateur dans son profil, avec une valeur d'entreprise par défaut. | EXG-007 |
| QO-013 | Données sensibles et RGPD | Quel traitement pour les arrêts maladie (donnée de santé) : visibilité, durée de conservation, base légale ? | Les autres utilisateurs voient seulement « absent », sans motif ; motif visible du collaborateur et des RH ; durée de conservation à définir avant production. | EXG-011, EXG-030 |
| QO-014 | Priorité des assignations | En cas de conflit entre assignations (collaborateur, service, entreprise), laquelle prévaut ? | Collaborateur avant service avant entreprise. | EXG-025 |
| QO-015 | Règles de télétravail | Existe-t-il des quotas ou des jours imposés de télétravail ? | Aucun quota ; simple déclaration. | EXG-009, EXG-010 |

## Note de cohérence

La référence de EXG-025 (« QO-012 ») correspond à la priorité des assignations, enregistrée ici sous QO-014. Cette référence est à corriger dans `02-exigences.md`.
