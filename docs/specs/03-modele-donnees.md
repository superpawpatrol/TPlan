# 03 – Modèle de données

Modèle logique, indépendant de la pile technique (voir 04-architecture.md). Les attributs marqués « QO-xxx » dépendent d'une question ouverte.

## Schéma

```mermaid
erDiagram
    DEPARTEMENT ||--o{ EQUIPE : contient
    EQUIPE ||--o{ COLLABORATEUR : regroupe
    COLLABORATEUR ||--o{ ENTREE_PLANNING : possede
    COLLABORATEUR ||--o{ ABSENCE : demande
    COLLABORATEUR ||--o{ SOLDE : detient
    COLLABORATEUR ||--o| COLLABORATEUR : responsable_de
    TYPE_ABSENCE ||--o{ ABSENCE : qualifie
    TYPE_ABSENCE ||--o{ SOLDE : concerne
    CATEGORIE ||--o{ ENTREE_PLANNING : classe
    CATEGORIE ||--o{ ASSIGNATION : appliquee_par
    ASSIGNATION ||--o{ ENTREE_PLANNING : genere
    JOUR_FERIE }o--|| ZONE_FERIE : appartient
    VACANCES_SCOLAIRES }o--|| ZONE_SCOLAIRE : concerne
    COLLABORATEUR }o--|| ZONE_SCOLAIRE : affiche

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
        uuid responsable_id FK
        string nom
        string email
        string role "QO-001"
        date date_entree
        date date_sortie
        decimal heures_par_jour "QO-006"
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
        string statut "BROUILLON|EN_ATTENTE|VALIDEE|REFUSEE|ANNULEE (QO-002)"
    }
    SOLDE {
        uuid id PK
        uuid collaborateur_id FK
        uuid type_absence_id FK
        string periode_reference
        decimal acquis "QO-004"
        decimal report "QO-004"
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

- `SOLDE` ne stocke que `acquis` et `report` ; `pris`, `planifié` et `restant` sont calculés à partir des `ABSENCE` (validées pour « pris » et « planifié » selon la date du jour).
- `ABSENCE.duree_calculee` est exprimée dans l'unité de `TYPE_ABSENCE.unite`, hors week-ends et jours fériés selon l'unité (EXG-013).
- `ASSIGNATION` génère des `ENTREE_PLANNING` ; en cas de conflit, la cible la plus spécifique prévaut (EXG-025).
- `VACANCES_SCOLAIRES.date_fin_reprise` est la date de reprise des cours, comme dans la source officielle.
- Les données calendaires sont issues des sources listées dans 05-donnees-calendaires-france.md ; elles sont en lecture seule.
- `ABSENCE` de type maladie : donnée sensible, exposition restreinte (QO-013).
