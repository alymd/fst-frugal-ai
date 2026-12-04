/*
 * frugal-ai/frugal-ai.js — Point d'accroche unique de l'assistant frugal.
 *
 * Le site n'a qu'une ligne à ajouter :
 *   <script src="/frugal-ai/frugal-ai.js" defer></script>
 *
 * Ce chargeur résout tous les chemins par rapport à sa propre URL (chemins
 * relatifs), ajoute la feuille de style, puis charge les modules dans l'ordre (moteur, état, voix, mesures, effets, interface).
 * Les données (hassaniya.json, site_index.json) ne sont lues qu'à la première
 * ouverture ; le corpus d1.csv seulement quand il sert.
 */
(function () {
  'use strict';

  var script = document.currentScript;
  var base = new URL('./', script ? script.src : location.href).href;
  var MODULES = ['normalize.js', 'engine.js', 'store.js', 'voice.js', 'telemetry.js', 'fx.js', 'ui.js'];

  window.FrugalAI = window.FrugalAI || {};
  window.FrugalAI.base = base;
  window.FrugalAI.version = '1.2.0';

  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = base + 'frugal-ai.css';
  document.head.appendChild(css);

  var remaining = MODULES.length;
  MODULES.forEach(function (name) {
    var s = document.createElement('script');
    s.src = base + name;
    s.async = false; // conserve l'ordre d'exécution
    s.onload = function () {
      if (--remaining === 0) start();
    };
    s.onerror = function () {
      // L'assistant est optionnel : en cas d'échec, le site continue sans lui.
      remaining = -1;
    };
    document.head.appendChild(s);
  });

  function start() {
    var go = function () { window.FrugalAI.ui.mount({ base: base }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  }
})();
