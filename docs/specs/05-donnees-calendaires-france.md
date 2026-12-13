# 05 – Données calendaires France

Vérification effectuée le 13 décembre 2026 par consultation des pages publiques des sources. Aucune donnée n'a été téléchargée ni intégrée au Lot 0.

## 1. Jours fériés

### Source retenue : API Jours fériés (calendrier.api.gouv.fr) et jeu de données data.gouv.fr

| Élément | Constat |
|---------|---------|
| Existence actuelle | Jeu de données « Jours fériés en France » sur data.gouv.fr, mis à jour le 12 décembre 2026 ; API associée publiée par la DINUM. |
| URL de base de l'API | `https://calendrier.api.gouv.fr/jours-feries/` |
| Points d'accès | `{zone}.json` (20 ans dans le passé et 5 ans dans le futur) et `{zone}/{annee}.json` (une année). |
| Format | JSON : objet `{ "AAAA-MM-JJ": "libellé" }`. Exports CSV, JSON et ICS disponibles sur data.gouv.fr. |
| Zones disponibles | metropole, alsace-moselle, guadeloupe, guyane, la-reunion, martinique, mayotte, nouvelle-caledonie, polynesie-francaise, saint-barthelemy, saint-martin, saint-pierre-et-miquelon, wallis-et-futuna. |
| Conditions d'usage | Données sous Licence Ouverte / Open Licence 2.0 ; code de l'API sous licence MIT ; accès ouvert. Attribution à prévoir. |
| Stabilité | Le jeu de données indique que les URL des exports sont stables. |

Décision par défaut : zone `metropole` uniquement (voir QO-010). Les données sont chargées dans une table locale `JOUR_FERIE` et non appelées à chaque affichage (EXG-008).

## 2. Vacances scolaires (zones A, B, C)

### Source retenue : « Le calendrier scolaire » (data.education.gouv.fr, dataset `fr-en-calendrier-scolaire`)

| Élément | Constat |
|---------|---------|
| Existence actuelle | Jeu publié par le ministère de l'Éducation nationale sur data.education.gouv.fr et référencé sur data.gouv.fr (mise à jour affichée : 1er octobre 2026). |
| Champs observés | Description, Population (enseignants / élèves), Date de début, Date de fin, Académies, Zones, annee_scolaire. |
| Convention de dates | Le départ en vacances a lieu après la classe du jour indiqué ; la reprise a lieu le matin du jour indiqué (la date de fin est la date de reprise). |
| Formats | Export et API du portail (Explore). Calendriers ICS par zone : `https://fr.ftp.opendatasoft.com/openscol/fr-en-calendrier-scolaire/Zone-A.ics`, `Zone-B.ics`, `Zone-C.ics`. |
| Conditions d'usage | Le portail indique que, sauf mention contraire, les contenus sont sous licence Etalab 2.0 (équivalent de la Licence Ouverte 2.0). |
| Source juridique | Arrêté du 22 octobre 2025 fixant le calendrier scolaire 2026-2027 (Légifrance), publié au Journal officiel du 23 octobre 2025. |

### Repères 2026-2027 (métropole, d'après l'arrêté et service-public.gouv.fr)

| Période | Zone A | Zone B | Zone C |
|---------|--------|--------|--------|
| Toussaint | 17 oct. 2026 → reprise 2 nov. 2026 | idem | idem |
| Noël | 19 déc. 2026 → reprise 4 janv. 2027 | idem | idem |
| Hiver | 13 févr. → reprise 1er mars 2027 | 20 févr. → reprise 8 mars 2027 | 6 févr. → reprise 22 févr. 2027 |
| Printemps | 10 avr. → reprise 26 avr. 2027 | 17 avr. → reprise 3 mai 2027 | 3 avr. → reprise 19 avr. 2027 |
| Début des vacances d'été | 3 juil. 2027 | 3 juil. 2027 | 3 juil. 2027 |

Rentrée des élèves 2026 : mardi 1er septembre 2026 (Corse : jeudi 3 septembre 2026).

Rattachement des académies : zone A (Besançon, Bordeaux, Clermont-Ferrand, Dijon, Grenoble, Limoges, Lyon, Poitiers) ; zone C (Créteil, Montpellier, Paris, Toulouse, Versailles) ; zone B (les autres académies métropolitaines).

## 3. Ce qui n'a pas pu être vérifié

- Quotas, limites de débit et engagements de disponibilité des API (aucune information trouvée).
- Structure exacte de la réponse JSON de l'API Explore v2.1 de `fr-en-calendrier-scolaire` : l'appel de test n'a pas abouti. Les champs listés proviennent de la page d'information du jeu de données.
- Licence précise propre au jeu `fr-en-calendrier-scolaire` : seule la mention générale du portail (Etalab 2.0) a été relevée.
- Disponibilité des données scolaires pour les années futures au-delà de 2027-2028 et profondeur historique pour la comparaison pluriannuelle (EXG-028).
- Liste officielle des jours fériés d'Alsace-Moselle et d'outre-mer : seule l'existence des zones dans l'API a été constatée ; le détail provient de sources secondaires non retenues.
- Rattachement officiel des départements aux zones : il dépend de l'académie (correspondance département-académie non vérifiée ici).
- Certains sites tiers indiquent une fin d'année scolaire différente (juillet 2027) ; seul l'arrêté officiel (3 juillet 2027) est retenu.

## 4. Questions ouvertes

- **Alsace-Moselle** : jours fériés locaux spécifiques et zone dans l'API (`alsace-moselle`). QO-010, défaut : non géré ; zone `metropole` uniquement.
- **Outre-mer** : jours fériés par territoire et calendriers scolaires propres. QO-010, défaut : non géré.
- **Zone scolaire par collaborateur ou par site** : QO-012, défaut : une zone choisie par utilisateur dans son profil.

## 5. Stratégie d'intégration (à spécifier au Lot 1)

- Chargement périodique vers la base locale, avec historique conservé.
- Contrôle de cohérence : nombre de jours fériés attendu par année en métropole (11).
- Mention de l'attribution de la Licence Ouverte dans l'interface.
