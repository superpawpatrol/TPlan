import {
  boolean,
  date as typeDate,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// Schéma ORM typé, miroir de db/migrations (source de vérité du schéma SQL)
// et de docs/specs/03-modele-donnees.md. Les clés étrangères et contraintes
// sont définies dans les migrations SQL.

export const zoneScolaire = pgTable("zone_scolaire", {
  code: text("code").$type<"A" | "B" | "C">().primaryKey(),
});

export const zoneFerie = pgTable("zone_ferie", {
  code: text("code").primaryKey(),
});

export const departement = pgTable("departement", {
  id: uuid("id").defaultRandom().primaryKey(),
  nom: text("nom").notNull(),
  couleur: text("couleur").notNull(),
});

export const equipe = pgTable("equipe", {
  id: uuid("id").defaultRandom().primaryKey(),
  departementId: uuid("departement_id").notNull(),
  nom: text("nom").notNull(),
  couleur: text("couleur").notNull(),
});

export const collaborateur = pgTable("collaborateur", {
  id: uuid("id").defaultRandom().primaryKey(),
  equipeId: uuid("equipe_id").notNull(),
  managerId: uuid("manager_id"),
  zoneScolaireCode: text("zone_scolaire_code"),
  nom: text("nom").notNull(),
  email: text("email").notNull(),
  motDePasseHache: text("mot_de_passe_hache").notNull(),
  echecsConnexion: integer("echecs_connexion").notNull().default(0),
  verrouille: boolean("verrouille").notNull().default(false),
  role: text("role")
    .$type<"COLLABORATEUR" | "MANAGER" | "ADMINISTRATEUR">()
    .notNull(),
  dateEntree: typeDate("date_entree").notNull(),
  dateSortie: typeDate("date_sortie"),
  heuresParJour: numeric("heures_par_jour", { precision: 5, scale: 2 })
    .notNull()
    .default("7"),
  quotaTeletravail: numeric("quota_teletravail", { precision: 5, scale: 2 }),
});

export const parametresEntreprise = pgTable("parametres_entreprise", {
  id: uuid("id").defaultRandom().primaryKey(),
  zoneScolaireCode: text("zone_scolaire_code").notNull(),
});

export const categorie = pgTable("categorie", {
  id: uuid("id").defaultRandom().primaryKey(),
  nom: text("nom").notNull(),
  couleur: text("couleur").notNull(),
  archivee: boolean("archivee").notNull().default(false),
});

export const assignation = pgTable("assignation", {
  id: uuid("id").defaultRandom().primaryKey(),
  categorieId: uuid("categorie_id").notNull(),
  cibleType: text("cible_type")
    .$type<"COLLABORATEUR" | "DEPARTEMENT" | "ENTREPRISE">()
    .notNull(),
  cibleId: uuid("cible_id"),
  dateDebut: typeDate("date_debut").notNull(),
  dateFin: typeDate("date_fin").notNull(),
});

export const typeAbsence = pgTable("type_absence", {
  id: uuid("id").defaultRandom().primaryKey(),
  nom: text("nom").notNull(),
  famille: text("famille")
    .$type<"CONGE" | "MALADIE" | "SPECIAL" | "PARENTAL">()
    .notNull(),
  unite: text("unite")
    .$type<"JOURS_OUVRES" | "JOURS_OUVRABLES" | "HEURES">()
    .notNull(),
  debiteSolde: boolean("debite_solde").notNull(),
});

export const absence = pgTable("absence", {
  id: uuid("id").defaultRandom().primaryKey(),
  collaborateurId: uuid("collaborateur_id").notNull(),
  typeAbsenceId: uuid("type_absence_id").notNull(),
  dateDebut: typeDate("date_debut").notNull(),
  dateFin: typeDate("date_fin").notNull(),
  portionDebut: text("portion_debut"),
  portionFin: text("portion_fin"),
  dureeCalculee: numeric("duree_calculee", {
    precision: 6,
    scale: 2,
  }).notNull(),
});

export const entreePlanning = pgTable("entree_planning", {
  id: uuid("id").defaultRandom().primaryKey(),
  collaborateurId: uuid("collaborateur_id").notNull(),
  categorieId: uuid("categorie_id").notNull(),
  assignationId: uuid("assignation_id"),
  dateDebut: typeDate("date_debut").notNull(),
  dateFin: typeDate("date_fin").notNull(),
  portion: text("portion")
    .$type<"JOURNEE" | "MATIN" | "APRES_MIDI">()
    .notNull()
    .default("JOURNEE"),
  retenue: boolean("retenue").notNull().default(true),
});

export const solde = pgTable("solde", {
  id: uuid("id").defaultRandom().primaryKey(),
  collaborateurId: uuid("collaborateur_id").notNull(),
  typeAbsenceId: uuid("type_absence_id").notNull(),
  annee: integer("annee").notNull(),
  acquis: numeric("acquis", { precision: 6, scale: 2 }).notNull().default("0"),
  report: numeric("report", { precision: 6, scale: 2 }).notNull().default("0"),
});

export const journalSolde = pgTable("journal_solde", {
  id: uuid("id").defaultRandom().primaryKey(),
  collaborateurId: uuid("collaborateur_id").notNull(),
  typeAbsenceId: uuid("type_absence_id").notNull(),
  annee: integer("annee").notNull(),
  champ: text("champ").$type<"ACQUIS" | "REPORT">().notNull(),
  ancienneValeur: numeric("ancienne_valeur", { precision: 6, scale: 2 }),
  nouvelleValeur: numeric("nouvelle_valeur", {
    precision: 6,
    scale: 2,
  }).notNull(),
  modifieLe: timestamp("modifie_le", { withTimezone: true })
    .notNull()
    .defaultNow(),
  auteurId: uuid("auteur_id"),
});

export const jourFerie = pgTable("jour_ferie", {
  date: typeDate("date").primaryKey(),
  zoneCode: text("zone_code").notNull(),
  libelle: text("libelle").notNull(),
});

export const vacancesScolaires = pgTable("vacances_scolaires", {
  id: uuid("id").defaultRandom().primaryKey(),
  zoneCode: text("zone_code").notNull(),
  description: text("description").notNull(),
  dateDebut: typeDate("date_debut").notNull(),
  dateFinReprise: typeDate("date_fin_reprise").notNull(),
  anneeScolaire: text("annee_scolaire").notNull(),
});
