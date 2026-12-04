/*
 * frugal-ai/store.js — Source unique de vérité de l'assistant.
 *
 * - état persistant : langue, mode Ultra-Éco, taille du texte, historique ;
 * - état de session (non persisté) : ouverture, réponse en cours, vue section ;
 * - abonnement : chaque changement notifie les abonnés avec la liste des clés modifiées.
 *
 * Aucune dépendance au DOM : testable dans Node.
 */
(function (root) {
  'use strict';

  var STORE_KEY = 'musee2046.assistant';
  var LANGS = ['has', 'ar', 'fr', 'en'];
  var MAX_HISTORY = 40;
  var SCALE_MIN = 0.85;
  var SCALE_MAX = 1.5;

  function clampScale(x) {
    return Math.round(Math.min(SCALE_MAX, Math.max(SCALE_MIN, x)) * 100) / 100;
  }

  function defaults() {
    return { lang: 'fr', eco: false, scale: 1, history: [] };
  }

  function readStorage() {
    var def = defaults();
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORE_KEY);
      if (!raw) return def;
      var s = JSON.parse(raw);
      return {
        lang: LANGS.indexOf(s.lang) >= 0 ? s.lang : def.lang,
        eco: !!s.eco,
        scale: typeof s.scale === 'number' ? clampScale(s.scale) : 1,
        history: Array.isArray(s.history) ? s.history.filter(isValidMessage).slice(-MAX_HISTORY) : []
      };
    } catch (e) {
      return def;
    }
  }

  function isValidMessage(m) {
    if (!m || typeof m !== 'object') return false;
    if (m.role === 'user') return typeof m.text === 'string';
    return m.role === 'bot' && m.res && typeof m.res.text === 'string' && typeof m.res.confidence === 'number';
  }

  function createStore() {
    var persisted = readStorage();
    var state = {
      lang: persisted.lang,
      eco: persisted.eco,
      scale: persisted.scale,
      history: persisted.history,
      // session
      open: false,
      busy: false,
      section: null,
      online: root.navigator ? root.navigator.onLine !== false : true
    };
    var listeners = [];
    var PERSISTED = { lang: true, eco: true, scale: true, history: true };

    function save() {
      try {
        root.localStorage.setItem(STORE_KEY, JSON.stringify({
          lang: state.lang, eco: state.eco, scale: state.scale,
          history: state.history.slice(-MAX_HISTORY)
        }));
      } catch (e) { /* quota plein ou stockage bloqué : on continue en mémoire */ }
    }

    function set(patch) {
      var changed = [];
      var mustSave = false;
      Object.keys(patch).forEach(function (k) {
        if (state[k] === patch[k]) return;
        state[k] = patch[k];
        changed.push(k);
        if (PERSISTED[k]) mustSave = true;
      });
      if (!changed.length) return;
      if (mustSave) save();
      listeners.slice().forEach(function (fn) { fn(state, changed); });
    }

    return {
      get: function () { return state; },
      set: set,
      subscribe: function (fn) {
        listeners.push(fn);
        return function unsubscribe() {
          var i = listeners.indexOf(fn);
          if (i >= 0) listeners.splice(i, 1);
        };
      },
      setLang: function (l) { if (LANGS.indexOf(l) >= 0) set({ lang: l }); },
      toggleEco: function () { set({ eco: !state.eco }); },
      bumpScale: function (delta) { set({ scale: clampScale(state.scale + delta) }); },
      pushMessage: function (msg) {
        var h = state.history.concat([msg]);
        if (h.length > MAX_HISTORY) h = h.slice(-MAX_HISTORY);
        set({ history: h });
      },
      /** Efface historique et préférences ; la langue choisie est conservée. */
      reset: function () {
        try { root.localStorage.removeItem(STORE_KEY); } catch (e) { /* ignoré */ }
        set({ history: [], eco: false, scale: 1, section: null });
      },
      LANGS: LANGS
    };
  }

  var api = { createStore: createStore, STORE_KEY: STORE_KEY };
  root.FrugalAI = root.FrugalAI || {};
  root.FrugalAI.store = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
