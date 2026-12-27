# 🌱 Plantes d'Avenir

Herbier en ligne de **7 417 plantes utiles** (comestibles, médicinales, autres
usages) : la base [Plants For A Future](https://pfaf.org) (Ken Fern) traduite en français.

## 🌐 **[Accéder au site → yupabaggins.github.io/plantes-davenir](https://yupabaggins.github.io/plantes-davenir/)**

Site 100 % statique — aucun serveur, aucun compte, aucun suivi :

- **7 417 fiches** : noms français et latins, description, culture, rusticité, usages…
- **Recherche et filtres** : plein texte (insensible aux accents), type de plante, cycle de
  vie, usages, zone de rusticité 1–10, score 1–5
- **« Ma liste »** : composez votre sélection, sauvegardée dans votre navigateur,
  partageable par URL
- **[FAQ](https://yupabaggins.github.io/plantes-davenir/faq/)** ·
  **[À propos](https://yupabaggins.github.io/plantes-davenir/a-propos/)**

## 📦 Données ouvertes

La base complète est téléchargeable sur la branche
[`data`](https://github.com/YupaBaggins/plantes-davenir/tree/data) (paquet v1.0.0) :

- [`plants.jsonl.gz`](https://raw.githubusercontent.com/YupaBaggins/plantes-davenir/data/plants.jsonl.gz) —
  7 417 fiches JSON, une par ligne (gzip)
- `plant.schema.json` (JSON Schema), `references.json`, `use_tags.json`, `README.md`
  (exemples pour humains et IA locales), `CHANGELOG.md`, `LICENSE`, `datapackage.json`
  (provenance + checksums SHA-256)

## 📂 Ce dépôt

| Branche | Contenu |
|---------|---------|
| `main` (celle-ci) | Le site statique, publié tel quel par **GitHub Pages** |
| [`data`](https://github.com/YupaBaggins/plantes-davenir/tree/data) | Le paquet de données (hors Pages) |

## 📜 Licence

[CC BY-NC-SA 2.0 FR](https://creativecommons.org/licenses/by-nc-sa/2.0/fr/) :
attribution requise, usage non commercial, partage à l'identique.
Données originales : *Plants For A Future* / Ken Fern — https://pfaf.org.
Texte complet : fichier `LICENSE` de la branche `data`.
