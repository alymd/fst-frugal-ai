/*
 * frugal-ai/fx.js — Contrôleur visuel, mouvement et audio.
 *
 * Tout effet est COUPÉ quand :
 *  - le mode Ultra-Éco est actif ;
 *  - l'utilisateur demande moins de mouvement (prefers-reduced-motion) ;
 *  - l'onglet est caché (visibilitychange) ;
 *  - le tiroir est fermé.
 * Aucune boucle requestAnimationFrame permanente : un seul rAF par mouvement de
 * pointeur, et aucun quand rien ne bouge.
 *
 * Effets : lumière qui suit le pointeur (souris uniquement), dunes procédurales
 * en SVG (générées une fois, identité « désert mauritanien »), transitions de vue,
 * impulsions de succès, retour haptique léger sur mobile.
 */
(function (root) {
  'use strict';

  var doc = root.document;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function mql(q) {
    return root.matchMedia ? root.matchMedia(q) : { matches: false, addEventListener: function () {} };
  }

  /** Générateur pseudo-aléatoire déterministe (mulberry32) : mêmes dunes à chaque visite. */
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /**
   * Dunes procédurales : 3 crêtes superposées en courbes de Bézier.
   * Renvoie un <svg> décoratif (aria-hidden), sans coût après sa création.
   */
  function dunes(seed, className) {
    var rand = rng(seed || 2026);
    var W = 400, H = 120;
    var svg = doc.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', className || 'fa-dunes');
    for (var layer = 0; layer < 3; layer++) {
      var base = 52 + layer * 22;
      var amp = 16 - layer * 4;
      var d = 'M0 ' + H + ' L0 ' + (base + (rand() - 0.5) * amp);
      var x = 0;
      while (x < W) {
        var step = 70 + rand() * 60;
        var nx = Math.min(W, x + step);
        var crest = base - amp * (0.4 + rand() * 0.6);
        var ny = base + (rand() - 0.5) * amp;
        d += ' Q' + (x + step * 0.55).toFixed(1) + ' ' + crest.toFixed(1) + ' ' + nx.toFixed(1) + ' ' + ny.toFixed(1);
        x = nx;
      }
      d += ' L' + W + ' ' + H + ' Z';
      var p = doc.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', 'fa-dune fa-dune-' + layer);
      svg.appendChild(p);
    }
    return svg;
  }

  function createFx(deps) {
    var store = deps.store;
    var voice = deps.voice;
    var reduce = mql('(prefers-reduced-motion: reduce)');
    var finePointer = mql('(pointer: fine)');
    var coarsePointer = mql('(pointer: coarse)');
    var drawer = null;
    var rootEl = null;
    var pointerBound = false;
    var frame = 0;
    var px = 0, py = 0;

    function hidden() { return doc.visibilityState === 'hidden'; }

    function motionAllowed() {
      var s = store.get();
      var html = doc.documentElement.dataset; // réglages « éco » et « animations réduites » du musée
      return !s.eco && !reduce.matches && html.motion !== 'reduced' && html.eco !== 'on' && !hidden() && s.open;
    }

    function onPointer(e) {
      if (!drawer) return;
      var r = drawer.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      if (frame) return;
      frame = root.requestAnimationFrame(function () {
        frame = 0;
        if (!drawer) return;
        // Consommé par .fa-glow via transform : composition GPU, aucun repaint.
        drawer.style.setProperty('--fa-lx', px.toFixed(0) + 'px');
        drawer.style.setProperty('--fa-ly', py.toFixed(0) + 'px');
      });
    }

    function bindPointer() {
      if (pointerBound || !drawer || !finePointer.matches) return;
      drawer.addEventListener('pointermove', onPointer, { passive: true });
      pointerBound = true;
    }

    function unbindPointer() {
      if (!pointerBound || !drawer) return;
      drawer.removeEventListener('pointermove', onPointer);
      if (frame) { root.cancelAnimationFrame(frame); frame = 0; }
      pointerBound = false;
    }

    /** Recalcule l'état actif / en pause de tous les effets. */
    function sync() {
      var on = motionAllowed();
      if (rootEl) {
        rootEl.classList.toggle('fa-motion', on);
        rootEl.classList.toggle('fa-paused', !on);
      }
      if (on) bindPointer(); else unbindPointer();
    }

    function onVisibility() {
      // Contrôleur audio : on ne parle pas dans un onglet caché.
      if (hidden() && voice) voice.stopSpeaking();
      sync();
    }

    doc.addEventListener('visibilitychange', onVisibility);
    if (reduce.addEventListener) reduce.addEventListener('change', sync);
    var unsubscribe = store.subscribe(function (s, changed) {
      if (changed.indexOf('eco') >= 0 || changed.indexOf('open') >= 0) sync();
      if (changed.indexOf('eco') >= 0 && s.eco && voice) voice.stopSpeaking();
    });

    return {
      /** Relie le contrôleur au tiroir courant (appelé après chaque rendu du tiroir). */
      attach: function (drawerEl, rootElement) {
        unbindPointer();
        drawer = drawerEl;
        rootEl = rootElement;
        sync();
      },
      dunes: dunes,
      motionAllowed: motionAllowed,
      /** Transition de vue native si disponible et autorisée, sinon changement direct. */
      transition: function (update) {
        if (doc.startViewTransition && motionAllowed()) {
          try { doc.startViewTransition(update); return; } catch (e) { /* repli */ }
        }
        update();
      },
      /** Impulsion visuelle courte (succès, envoi) ; ne fait rien si le mouvement est coupé. */
      pulse: function (el, cls) {
        if (!el || !motionAllowed()) return;
        var c = cls || 'fa-pulse';
        el.classList.remove(c);
        void el.offsetWidth; // relance l'animation
        el.classList.add(c);
        root.setTimeout(function () { el.classList.remove(c); }, 700);
      },
      /** Vibration très courte sur écran tactile (jamais en Ultra-Éco). */
      haptic: function (ms) {
        if (store.get().eco || !coarsePointer.matches || !root.navigator.vibrate) return;
        try { root.navigator.vibrate(ms || 8); } catch (e) { /* non supporté */ }
      },
      destroy: function () {
        unbindPointer();
        doc.removeEventListener('visibilitychange', onVisibility);
        unsubscribe();
      }
    };
  }

  root.FrugalAI = root.FrugalAI || {};
  root.FrugalAI.fx = { createFx: createFx, dunes: dunes };
})(typeof self !== 'undefined' ? self : globalThis);
