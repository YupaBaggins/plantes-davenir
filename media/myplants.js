/* ==========================================================================
   Ma liste de plantes — pendant statique de l'app legacy Django « myplants ».
   (modèle MyPlant : owner -> plant + tags libres ; listes publiques par username)

   En site statique, pas de comptes utilisateur : la liste est stockée dans
   le navigateur (localStorage, clé 'pfaf-maliste' = JSON {slug: "tags"}).
   Partage par URL : ma-liste.html?liste=slug1,slug2:tag1~tag2,…
   Fonctionne en file:// comme en HTTP. Aucune donnée n'est envoyée à un serveur.

   Chargé dans le <head> de toutes les pages par gen_site.py (layout page()).
   Expose window.MyPlants + gère les boutons .myplants-toggle[data-slug]
   (délégation sur document). L'ajout se fait depuis les FICHES plantes
   (bouton « + Ajouter à ma liste » en tête de fiche) : les listes de
   plantes n'ont pas de bouton, choix porteur du 2026-12-27 (« ça fait trop »).
   ========================================================================== */
(function(){
  var KEY = 'pfaf-maliste';
  var available = true;   // localStorage utilisable ?
  var memory = null;      // fallback en mémoire (navigation privée, file:// restreint)

  try {
    localStorage.setItem('__mp_test', '1');
    localStorage.removeItem('__mp_test');
  } catch(e) {
    available = false;
    memory = {};
  }

  function read(){
    if(memory) return memory;
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); }
    catch(e){ return {}; }
  }
  function write(obj){
    if(memory){ memory = obj; return; }
    try { localStorage.setItem(KEY, JSON.stringify(obj)); }
    catch(e){ available = false; memory = obj; }  // quota dépassé / stockage bloqué
  }
  function own(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }

  // Table de pliage des accents — MIROIR de FOLD/norm() de FILTER_JS et de
  // _FOLD/strip_acc() côté Python. Exposée pour ma-liste.html (tri français).
  var FOLD = {'à':'a','â':'a','ä':'a','á':'a','ã':'a','å':'a',
    'é':'e','è':'e','ê':'e','ë':'e','î':'i','ï':'i','í':'i','ì':'i',
    'ô':'o','ö':'o','ó':'o','ò':'o','õ':'o','ù':'u','û':'u','ü':'u','ú':'u',
    'ÿ':'y','ñ':'n','ç':'c','œ':'oe','æ':'ae','’':"'",'ø':'o','ł':'l'};

  var MyPlants = {
    available: available,

    all: read,
    has: function(slug){ return own(read(), slug); },
    count: function(){ return Object.keys(read()).length; },
    add: function(slug){
      var o = read();
      if(!own(o, slug)){ o[slug] = ''; write(o); }
    },
    remove: function(slug){
      var o = read();
      if(own(o, slug)){ delete o[slug]; write(o); }
    },
    toggle: function(slug){
      if(MyPlants.has(slug)){ MyPlants.remove(slug); return false; }
      MyPlants.add(slug); return true;
    },
    setTags: function(slug, tags){
      var o = read();
      if(own(o, slug)){ o[slug] = tags; write(o); }
    },
    clear: function(){ write({}); },
    // Fusion : ajoute les plantes de obj sans écraser les tags existants.
    merge: function(obj){
      var o = read();
      Object.keys(obj).forEach(function(k){
        if(!own(o, k)) o[k] = obj[k] || '';
      });
      write(o);
    },
    replace: function(obj){ write(obj); },

    // Slug dérivé du nom latin — MIROIR de slugOf() de FILTER_JS.
    slugOf: function(p){ return p.l.toLowerCase().split(/\s+/).join('-'); },
    norm: function(s){
      return String(s || '').toLowerCase().replace(
        /[àâäáãåéèêëîïíìôöóòõùûüúÿñçœæ’øł]/g, function(c){ return FOLD[c]; });
    },
    esc: function(s){
      return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    },

    /* Export / import par URL — format lisible :
         ?liste=slug1,slug2:tag1~tag2,slug3
       - plantes séparées par des virgules ;
       - tags d'une plante après « : », séparés par « ~ » ;
       - chaque slug/tag est encodeURIComponent (accents, apostrophes, espaces
         en %20, virgules en %2C… — aucun caractère du format n'est ambigu).
       Séparateur « ~ » et non « + » : dans une query string, « + » est la
       convention formulaire pour « espace » — ambigu avec un séparateur de
       tags (bug trouvé en test 2026-12-27 : « à+trouver » coupé en 2 tags).
       Les tags sont stockés en localStorage en texte libre séparé par
       des virgules (« mon-jardin, à trouver ») comme dans le legacy. */
    exportParam: function(){
      var o = read();
      return Object.keys(o).sort().map(function(slug){
        var tags = String(o[slug] || '').split(',')
          .map(function(t){ return t.replace(/^\s+|\s+$/g, ''); })
          .filter(function(t){ return t; });
        var s = encodeURIComponent(slug);
        if(tags.length) s += ':' + tags.map(encodeURIComponent).join('~');
        return s;
      }).join(',');
    },
    exportURL: function(){
      var base = location.href.split('#')[0].split('?')[0];
      var p = MyPlants.exportParam();
      return p ? base + '?liste=' + p : base;
    },
    /* Accepte une URL complète, un « ?liste=… » ou la seule valeur.
       Retourne {slug: "tag1, tag2"} (tags re-joints par virgule). */
    parseImport: function(str){
      var out = {};
      if(!str) return out;
      var m = String(str).match(/[?&]liste=([^&]*)/);
      var raw = m ? m[1] : String(str).replace(/^\?/, '');
      if(raw.indexOf('liste=') === 0) raw = raw.substring(6);
      if(!raw) return out;
      raw.split(',').forEach(function(item){
        if(!item) return;
        var idx = item.indexOf(':');
        var slug = idx === -1 ? item : item.substring(0, idx);
        var tags = idx === -1 ? '' : item.substring(idx + 1);
        try { slug = decodeURIComponent(slug); } catch(e){ return; }
        if(!slug) return;
        if(tags){
          try {
            tags = tags.split('~').map(function(t){
              return decodeURIComponent(t);
            }).join(', ');
          } catch(e){ tags = ''; }
        }
        out[slug] = tags;
      });
      return out;
    },

    /* --- Boutons .myplants-toggle (fiches plantes) ----------------------- */
    /* L'état d'un bouton est entièrement déterminé par data-slug + le
       contenu de la liste : on repeint tout en une passe (sans interpolation
       de slug dans un sélecteur CSS — 16 slugs contiennent une apostrophe). */
    refreshAllButtons: function(){
      var o = read();
      var els = document.querySelectorAll('.myplants-toggle');
      for(var i = 0; i < els.length; i++){
        var el = els[i];
        var inList = own(o, el.getAttribute('data-slug'));
        el.classList.toggle('in-list', inList);
        el.textContent = inList
          ? (el.getAttribute('data-label-on') || '★')
          : (el.getAttribute('data-label-add') || '+');
        el.title = inList ? 'Retirer de ma liste' : 'Ajouter à ma liste';
      }
      MyPlants.refreshCount();
    },
    refreshCount: function(){
      var n = MyPlants.count();
      var tabs = document.querySelectorAll('.tab_myplants a');
      for(var i = 0; i < tabs.length; i++){
        tabs[i].textContent = n > 0 ? 'Ma liste (' + n + ')' : 'Ma liste';
      }
    }
  };

  // Délégation : un seul listener pour tous les boutons .myplants-toggle
  // (présents en tête des fiches plantes).
  document.addEventListener('click', function(e){
    var t = e.target;
    if(t.classList && t.classList.contains('myplants-toggle')){
      e.preventDefault();
      var slug = t.getAttribute('data-slug');
      if(slug){
        MyPlants.toggle(slug);
        MyPlants.refreshAllButtons();
      }
    }
  });

  function init(){
    MyPlants.refreshAllButtons();
    // Signale les pages où le stockage local est indisponible.
    if(!MyPlants.available){
      var w = document.getElementById('mp-warning');
      if(w) w.style.display = '';
    }
  }
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.MyPlants = MyPlants;
})();
