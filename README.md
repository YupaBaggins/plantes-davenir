# Plantes d'Avenir — paquet de données v1.0.0

Base de **7 417 plantes** utiles (comestibles, médicinales, fibres,
teintures…) : la base **PFAF (Plants For A Future, Ken Fern)** traduite en
français par le projet *Plantes d'Avenir*.

- **Version du paquet** : 1.0.0 (celle de la base source)
- **Généré le** : 2026-12-27 16:07 UTC — instantané de la base source du 2026-12-27T17:06:31
- **Licence** : **CC BY-NC-SA 2.0 FR** — voir `LICENSE`. Attribution requise :
  Plants For A Future / Ken Fern (pfaf.org) + traduction FR Plantes d'Avenir.
  **Usage non commercial**, partage à l'identique.
- **Avertissement** : certaines plantes sont toxiques voire mortelles.
  Informations fournies sans garantie — vérifiez avant tout usage.

Pas de serveur, pas d'API, pas de base vectorielle : **un seul fichier de
données à télécharger** (`plants.jsonl.gz`, 6,7 Mo), à interroger
vous-même ou à confier à votre IA locale.

## Contenu du paquet

| Fichier | Rôle | Taille | SHA-256 |
|---|---|---|---|
| `plants.jsonl.gz` | Export **complet et fidèle** : 7 417 fiches JSON, une par ligne | 6,7 Mo | `d0cdcacd5781791284cf96d1c44fa29b0adbd971e3247215dc1324d6caf2126a` |
| `plant.schema.json` | JSON Schema (draft 2020-12) d'une fiche | — | — |
| `references.json` | 288 références bibliographiques (ids stables, dont `"K"`) | — | — |
| `use_tags.json` | 278 tags d'usage (slug, type E/M/O, nom FR, description) | — | — |
| `README.md` | ce guide | — | — |
| `CHANGELOG.md` | historique des versions | — | — |
| `LICENSE` | licence CC BY-NC-SA + attribution | — | — |
| `datapackage.json` | descripteur Frictionless : version, provenance, ressources, licence, checksums de **tous** les fichiers | — | — |

Cette publication est **allégée** : l'export SQLite (SQL + plein texte) n'est
pas inclus — le jsonl contient déjà l'intégralité des fiches. Il se régénère
avec `python3 data-builder/build_package.py` (sans `--no-sqlite`). L'export
jsonl est **relu depuis le fichier puis vérifié** (schéma, slugs uniques et
triés, références et tags tous résolus, copies conformes de la source,
checksums) ; le résultat est consigné dans `datapackage.json`
(`x-verification`).

## Conventions à connaître avant de requêter

### Identifiants stables — ne pas les réinventer
- **`slug`** : identifiant stable d'une plante = nom latin en minuscules,
  espaces remplacés par des tirets (`Allium sativum` → `allium-sativum`).
  C'est le nom du fichier source, la clé primaire de `plants`, et la clé des
  jointures. Il ne change pas d'une version à l'autre.
- **Références bibliographiques** : les nombres `[n]` **écrits dans les
  textes** (`[146]`, `[2, 9, 14]`) sont les **ids stables** de
  `references.json`. Ne pas les renuméroter.
  `[K]` = Ken Fern, communication personnelle (entrée `"K"`, sans valeur
  bibliographique). La liste `references` de chaque fiche donne les ids
  cités.
- **`uses_tags`** : slugs de `use_tags.json`. Préfixes : `edible-*`,
  `medicinal-*`, autres usages sinon. Colonne `type` : `E`/`M`/`O`.

### Valeurs absentes, inconnues, nulles — elles ne sont PAS équivalentes
La base distingue plusieurs « vides ». Ne les confondez pas dans vos requêtes :

| Cas | Exemple | Signification |
|---|---|---|
| **Champ absent** | `common_name_src` (présent dans ~1 026 fiches sur 7 417) | l'info n'a pas été collectée / ne s'applique pas |
| **`null`** | `morphology.leaf_fall`, `growth_rate`, `site.wind`, `record_checked` | clé présente, valeur **non renseignée** dans la source |
| **`""` (texte vide)** | `common_name` (≈ 4 471 fiches sans nom FR), `pollinators`, `phenology.*` | texte non renseigné |
| **`0` sentinelle** | `morphology.hardiness_zone = 0` (≈ 2 538 fiches), `height_m`/`width_m = 0` | **non renseigné** — ce n'est PAS une zone 0 ni une plante de 0 m |
| **liste vide** | `infos.medicinal = []`, `uses_tags = []` | section sans contenu |

Dans le jsonl, la distinction se lit **directement** dans chaque fiche :
clé absente de l'objet, `"clé": null`, ou `"clé": ""`.

Conséquences pratiques :
- Filtre de rusticité : `hardiness_zone BETWEEN 1 AND 8` **exclut** les
  inconnues (0) — c'est généralement ce qu'on veut ; utiliser `<= 8` les
  inclurait à tort.
- Dimensions : `height_m > 0` pour ne garder que les valeurs connues.
- Notes `ratings.*` : entiers 0-5, **appréciations** PFAF, pas des mesures.

## `plants.jsonl.gz` — l'export fidèle

Une fiche JSON **complète** par ligne (JSON compact UTF-8, ordre des clés
préservé), triée par `slug`. C'est le format d'échange de référence.

```bash
# décompresser sans extraire, première fiche :
zcat plants.jsonl.gz | head -1 | python3 -m json.tool | head -40

# compter les fiches :
zcat plants.jsonl.gz | wc -l

# avec jq : noms français des plantes de note globale 5 :
zcat plants.jsonl.gz | jq -r 'select(.ratings.overall == 5) | .common_name'

# Python, sans jq :
python3 - <<'PY'
import gzip, json
with gzip.open('plants.jsonl.gz', 'rt', encoding='utf-8') as fh:
    for line in fh:
        p = json.loads(line)
        if p['ratings']['overall'] >= 4 and p['morphology']['hardiness_zone'] in range(1, 9):
            print(p['slug'], '|', p['common_name'] or p['latin_name'])
PY
```

### Filtrer et chercher sans SQLite

Le jsonl se suffit à lui-même : un script Python de quelques lignes remplace
avantageusement le SQL pour les filtres courants.

```bash
# filtres combinés (note, rusticité, usages) — l'équivalent des requêtes SQL :
python3 - <<'PY'
import gzip, json
with gzip.open('plants.jsonl.gz', 'rt', encoding='utf-8') as fh:
    plantes = [json.loads(l) for l in fh]
sel = [p for p in plantes
       if p['ratings']['overall'] >= 3
       and 1 <= (p['morphology']['hardiness_zone'] or 0) <= 8   # 0 = inconnu : exclu
       and 'vivace' in (p['plant_type'] or '').lower()
       and (p['site']['flags'].get('heavy_clay'))
       and any(t.startswith('edible-') for t in p['uses_tags'])]
sel.sort(key=lambda p: (-p['ratings']['overall'], p['latin_name']))
print(len(sel), 'plantes comestibles vivaces, zone 1-8, sol argileux toléré')
for p in sel[:5]:
    print(' ', p['slug'], '|', p['common_name'] or p['latin_name'])
PY

# recherche plein texte rapide (toute la ligne JSON, accents NON pliés) :
zcat plants.jsonl.gz | grep -i 'cynorrhodon' | head -3

# recherche plein texte avec accents pliés (églantier trouve Églantier) :
python3 - <<'PY'
import gzip, json, unicodedata
def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s)
                   if unicodedata.category(c) != 'Mn').lower()
terme = fold('églantier')
with gzip.open('plants.jsonl.gz', 'rt', encoding='utf-8') as fh:
    for line in fh:
        if terme in fold(line):
            p = json.loads(line)
            print(p['slug'], '|', p['common_name'] or p['latin_name'])
PY
```

Note : ces recherches sur la ligne JSON portent sur **tous** les champs, y
compris `original_comment` (anglais legacy) ; sans index, elles parcourent les
7 417 fiches à chaque fois (quelques secondes).

Validation d'une fiche contre le schéma (si `jsonschema` est installé) :
```python
import json, gzip, jsonschema
schema = json.load(open('plant.schema.json'))
with gzip.open('plants.jsonl.gz', 'rt', encoding='utf-8') as fh:
    jsonschema.validate(json.loads(fh.readline()), schema)
```

## Donner ce paquet à une IA locale

Les deux formats sont pensés pour être exploités par un LLM qui tourne chez
vous (Ollama, LM Studio, llama.cpp, …), **sans envoyer vos requêtes à un
service en ligne** :

1. **Pour des questions en langage naturel → Python** : donnez
   `plants.jsonl.gz` et ce README (format des fiches + conventions). Prompt
   type :

   > « Voici un fichier jsonl de 7 417 plantes utiles (PFAF traduite
   > en français), une fiche JSON par ligne, et la description du format.
   > Réponds à ma question en écrivant d'abord un script Python qui lit le
   > fichier (gzip + json), puis en l'exécutant. Attention : hardiness_zone =
   > 0 et height_m = 0 signifient “inconnu”, common_name = '' signifie “pas de
   > nom français”, un champ absent de l'objet signifie “non collecté”.
   > Question : quelles plantes comestibles vivaces pour un sol argileux en
   > zone 8 ? »
2. **Pour lire des fiches entières** : donnez `plants.jsonl.gz` et demandez
   des synthèses, comparaisons, tableaux. Exemple :

   > « Dans ce fichier jsonl, compare les besoins de culture (sol, pH,
   > humidité, rusticité) de l'ail, de l'oignon et de l'échalote sous forme de
   > tableau. Signale les valeurs inconnues plutôt que de les inventer. »

3. **Bonnes pratiques avec une IA** :
   - demandez-lui de **montrer le script Python** avant de l'exécuter, et de
     **ne pas inventer** les valeurs manquantes (absent / null / '' / 0 = inconnu) ;
   - rappelez les sentinelles : `hardiness_zone = 0` n'est pas une zone de
     rusticité, `height_m = 0` n'est pas une taille ;
   - pour la recherche plein texte, passez par `plants_fts` (accents gérés) ;
   - les notes `ratings` sont des appréciations, pas des mesures — demandez
     des formulations prudentes sur les usages médicinaux ;
   - pour la recherche plein texte sans SQLite, demandez un script Python qui
     plie les accents (`unicodedata.normalize('NFD', …)`) — voir les exemples
     plus haut ; `zgrep` dépanne pour une recherche simple (accents non pliés) ;

## Vérifier l'intégrité du paquet

```bash
# les checksums de référence sont dans datapackage.json (ressources[].hash)
sha256sum plants.jsonl.gz
# comparer avec :
python3 -c "import json; d=json.load(open('datapackage.json'));
[print(r['path'], r.get('hash')) for r in d['resources']]"
```

## Régénérer ce paquet (mainteneurs)

Depuis le dépôt du projet, la base `plantes-davenir-db/` étant la source de
vérité :

```bash
python3 data-builder/build_package.py            # -> data/v1.0.0/ (jsonl + sqlite)
python3 data-builder/build_package.py --no-sqlite   # paquet allégé : jsonl seul
python3 data-builder/build_package.py --version 1.1.0
```

Le build recharge la base, produit les exports dans le même passage, puis
**revérifie** le résultat en relisant les fichiers : jsonl ↔ sqlite fiche par
fiche quand les deux sont présents (jointures, tables de référence, FTS),
ou schéma / slugs / références / tags pour le jsonl seul — plus les
checksums dans les deux cas. Il échoue (exit 1) à la moindre divergence.
