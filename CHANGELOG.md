# Changelog — paquet de données « Plantes d'Avenir »

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
versionnement sémantique. Le numéro de version du paquet est celui de la base
source `plantes-davenir-db/meta.json` (source de vérité).

## [1.0.0] - 2026-12-27

Première publication du paquet de données, généré par `data-builder/build_package.py`
depuis la base source de vérité `plantes-davenir-db/` (version 1.0.0, 7 417 fiches).

### Ajouté
- `plants.jsonl.gz` : export complet et fidèle — une fiche JSON par ligne
  (JSON compact UTF-8, ordre des clés préservé), trié par slug. Gzip à
  `mtime=0` pour des builds reproductibles (même SHA-256 à données identiques).
- `plants.sqlite` : export dérivé pour requêtes SQL — table `plants`
  (colonnes aplaties + `data` = fiche JSON identique au jsonl + `search_text`),
  tables de jointure `plant_uses_tag` et `plant_reference`, tables
  `references` (288 entrées, ids stables dont "K") et `use_tags` (278),
  et `plants_fts` : recherche plein texte FTS5 (contenu externe, accents
  pliés `remove_diacritics 2`, textes FR des 6 sections + noms + habitat).
- `plant.schema.json` : JSON Schema (draft 2020-12) d'une fiche, établi par
  énumération exhaustive des 7 417 fiches ; documente les conventions
  absent / null / "" / sentinelles 0.
- `references.json` et `use_tags.json` : copies conformes de la source de
  vérité, pour que `plants.jsonl.gz` seul soit exploitable (ids de refs
  résolus).
- `README.md` : guide d'utilisation (humains et IA locales), schéma SQL,
  conventions de valeurs vides, exemples de requêtes.
- `LICENSE` : CC BY-NC-SA 2.0 FR (licence référencée par le site du projet),
  attribution PFAF / Ken Fern + traduction FR.
- `datapackage.json` : descripteur Frictionless Data Package — version,
  provenance, ressources, licence, tailles et checksums SHA-256.
- Vérification croisée intégrée au build : ré-lecture des deux exports et
  comparaison fiche par fiche (même instantané), jointures, tables de
  référence et checksums ; le build échoue en cas de divergence.
- Option de build `--no-sqlite` (choix porteur 2026-12-27) : **publication
  allégée jsonl seul** (~7 Mo) — le sqlite (~90 Mo, dont ~63 Mo de
  duplications du jsonl) reste générable à la demande ; le README du paquet
  s'adapte (exemples Python/jq/grep sans SQL, blocs SQL retirés) et la
  vérification porte sur le jsonl (schéma, slugs, refs/tags résolus,
  copies conformes, checksums).

### Conventions documentées (rappel)
- Slugs stables : nom latin en minuscules, espaces → tirets (clé primaire).
- Références : ids stables de `references.json`, écrits `[n]` dans les
  textes ; `[K]` = Ken Fern, communication personnelle.
- Valeurs vides : champ absent ≠ `null` ≠ `""` ; `hardiness_zone = 0` et
  `height_m`/`width_m = 0` = non renseigné (sentinelles legacy).
