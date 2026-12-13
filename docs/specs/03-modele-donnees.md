# 03 – Modèle de données

Modèle logique, indépendant de la pile technique (voir 04-architecture.md). Les attributs marqués « QO-xxx » dépendent d'une question ouverte ou partiellement tranchée.

Mise à jour du 13 décembre 2026 : alignement sur les décisions de `questions-ouvertes.md` (QO-001, 002, 003, 004, 012, 013, 014, 015, 019, 021). Ajout de l'entité `JOURNAL_SOLDE` au Lot 5 (QO-029).

## Schéma

```mermaid
erDiagram
    DEPARTEMENT ||--o{ EQUIPE : contient
    EQUIPE ||--o{ COLLABORATEUR : regroupe
    COLLABORATEUR ||--o{ ENTREE_PLANNING : possede
    COLLABORATEUR ||--o{ ABSENCE : saisit
    COLLABORATEUR ||--o{ SOLDE : detient
    COLLABORATEUR ||--o{ JOURNAL_SOLDE : concerne
    COLLABORATEUR ||--o| COLLABORATEUR : manager_de
    TYPE_ABSENCE ||--o{ ABSENCE : qualifie
    TYPE_ABSENCE ||--o{ SOLDE : concerne
    TYPE_ABSENCE ||--o{ JOURNAL_SOLDE : concerne
    CATEGORIE ||--o{ ENTREE_PLANNING : classe
    CATEGORIE ||--o{ ASSIGNATION : appliquee_par
    ASSIGNATION ||--o{ ENTREE_PLANNING : genere
    JOUR_FERIE }o--|| ZONE_FERIE : appartient
    VACANCES_SCOLAIRES }o--|| ZONE_SCOLAIRE : concerne
    COLLABORATEUR }o--o| ZONE_SCOLAIRE : affiche
    PARAMETRES_ENTREPRISE }o--|| ZONE_SCOLAIRE : zone_par_defaut

    DEPARTEMENT {
        uuid id PK
        string nom
        string couleur
    }
    EQUIPE {
        uuid id PK
        uuid departement_id FK
        string nom
        string couleur
    }
    COLLABORATEUR {
        uuid id PK
        uuid equipe_id FK
        uuid manager_id FK
        string zone_scolaire_code FK "QO-012"
        string nom
        string email "identifiant de connexion, QO-003"
        string mot_de_passe_hache "Argon2id, QO-019"
        int echecs_connexion "QO-019"
        boolean verrouille "QO-019, QO-021"
        string role "COLLABORATEUR|MANAGER|ADMINISTRATEUR, QO-001"
        date date_entree
        date date_sortie
        decimal heures_par_jour "QO-006"
        decimal quota_teletravail "QO-015, QO-017"
    }
    PARAMETRES_ENTREPRISE {
        uuid id PK
        string zone_scolaire_code FK "valeur par défaut, QO-012"
    }
    CATEGORIE {
        uuid id PK
        string nom
        string couleur
        boolean archivee
    }
    ASSIGNATION {
        uuid id PK
        uuid categorie_id FK
        string cible_type "COLLABORATEUR|DEPARTEMENT|ENTREPRISE"
        uuid cible_id
        date date_debut
        date date_fin
    }
    ENTREE_PLANNING {
        uuid id PK
        uuid collaborateur_id FK
        uuid categorie_id FK
        uuid assignation_id FK
        date date_debut
        date date_fin
        string portion "JOURNEE|MATIN|APRES_MIDI"
        boolean retenue "arbitrage du manager en cas de conflit, QO-014"
    }
    TYPE_ABSENCE {
        uuid id PK
        string nom
        string famille "CONGE|MALADIE|SPECIAL|PARENTAL"
        string unite "JOURS_OUVRES|JOURS_OUVRABLES|HEURES"
        boolean debite_solde
    }
    ABSENCE {
        uuid id PK
        uuid collaborateur_id FK
        uuid type_absence_id FK
        date date_debut
        date date_fin
        string portion_debut
        string portion_fin
        decimal duree_calculee
    }
    SOLDE {
        uuid id PK
        uuid collaborateur_id FK
        uuid type_absence_id FK
        int annee "année civile 1er janvier – 31 décembre, QO-004"
        decimal acquis "QO-004"
        decimal report "QO-004"
    }
    JOURNAL_SOLDE {
        uuid id PK
        uuid collaborateur_id FK
        uuid type_absence_id FK
        int annee "QO-029"
        string champ "ACQUIS|REPORT, QO-029"
        decimal ancienne_valeur "vide à la création de la ligne SOLDE, QO-029"
        decimal nouvelle_valeur "QO-029"
        timestamp modifie_le "QO-029"
        uuid auteur_id FK "vide avant EXG-029, QO-029"
    }
    ZONE_SCOLAIRE {
        string code PK "A|B|C"
    }
    ZONE_FERIE {
        string code PK "metropole (autres zones : QO-010)"
    }
    JOUR_FERIE {
        date date PK
        string zone_code FK
        string libelle
    }
    VACANCES_SCOLAIRES {
        uuid id PK
        string zone_code FK
        string description
        date date_debut
        date date_fin_reprise
        string annee_scolaire
    }
```

## Règles de gestion

- `SOLDE` ne stocke que `acquis` et `report` par année civile ; `pris`, `planifié` et `restant` sont calculés à partir des `ABSENCE` selon la date du jour. Il n'y a pas d'étape de validation (QO-002).
- Toute modification de `SOLDE.acquis` ou de `SOLDE.report` est conservée dans `JOURNAL_SOLDE`, en lecture seule, une ligne par champ modifié (QO-029).
- `ABSENCE` n'a pas de statut de validation : une absence enregistrée est immédiatement prise en compte.
- `ABSENCE.duree_calculee` est exprimée dans l'unité de `TYPE_ABSENCE.unite`, hors week-ends et jours fériés selon l'unité (EXG-013).
- `ASSIGNATION` génère des `ENTREE_PLANNING`. En cas de conflit, aucune priorité automatique : le manager arbitre et `ENTREE_PLANNING.retenue` désigne l'entrée affichée (EXG-025, QO-014).
- `VACANCES_SCOLAIRES.date_fin_reprise` est la date de reprise des cours, comme dans la source officielle.
- La zone scolaire d'un collaborateur est `COLLABORATEUR.zone_scolaire_code`, ou à défaut `PARAMETRES_ENTREPRISE.zone_scolaire_code` (QO-012).
- Les données calendaires sont issues des sources listées dans 05-donnees-calendaires-france.md ; elles sont en lecture seule.
- Les absences de type `MALADIE` ne portent aucun motif ni justificatif : aucun champ de santé n'est stocké (QO-013).
- `COLLABORATEUR.mot_de_passe_hache` contient uniquement un hachage Argon2id avec sel unique, jamais un mot de passe en clair (QO-019, EXG-029).
- `COLLABORATEUR.echecs_connexion` est remis à zéro après une connexion réussie ou un déblocage ; à 5 échecs consécutifs, `verrouille` passe à vrai et ne repasse à faux que par un déblocage manuel d'un administrateur, sans expiration automatique (QO-021).
