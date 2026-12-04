/*
 * frugal-ai/ui.js — Interface de l'assistant : bouton flottant, tiroir (bureau)
 * ou feuille basse (mobile), conversation, fiches, télémétrie.
 *
 * Architecture :
 *  - état : FrugalAI.store (source unique, persistance) ; l'UI s'y abonne ;
 *  - moteur : FrugalAI.engine (aucun accès au DOM) ;
 *  - effets : FrugalAI.fx (mis en pause quand inutile) ;
 *  - événements : UN écouteur délégué par type (click, submit, keydown) sur la
 *    racine, actions déclarées par data-action. Les nœuds supprimés n'emportent
 *    aucun écouteur : pas de fuite mémoire.
 *  - sécurité : tout le contenu passe par textContent, jamais par innerHTML.
 *
 * Accessibilité : role=dialog + aria-modal, focus piégé, Échap, Entrée, Ctrl+K et « / »,
 * role=log + aria-live=polite pour les réponses, aria-busy pendant la réflexion,
 * cibles tactiles ≥ 44 px, A-/A+, contraste WCAG AA.
 */
(function (root) {
  'use strict';

  var FA = root.FrugalAI;
  var doc = root.document;
  var LANG_SHORT = { has: 'HAS', ar: 'AR', fr: 'FR', en: 'EN' };
  var RTL = { has: true, ar: true };
  var HTML_LANG = { has: 'ar', ar: 'ar', fr: 'fr', en: 'en' };
  var SKELETON_DELAY_MS = 90;
  var CLOSE_ANIM_MS = 360;
  var SWIPE_CLOSE_PX = 110;
  var RING_LEN = 50.27; // 2πr, r = 8
  // Libellés du bouton flottant, disponibles avant le chargement de hassaniya.json.
  var FAB_LABEL = {
    has: ['حل المساعد', 'متصل', 'بلا ريزو'],
    ar: ['افتح المساعد', 'متصل', 'غير متصل'],
    fr: ["Ouvrir l'assistant", 'en ligne', 'hors ligne'],
    en: ['Open the assistant', 'online', 'offline']
  };

  var store = null;
  var fx = null;
  var base = '';
  var lex = null;
  var engine = null;
  var dataPromise = null;
  var els = {};
  var cardText = new WeakMap(); // carte de réponse -> texte (lecture, copie)
  var stopListening = null;
  var closeTimer = 0;
  var clearArmTimer = 0;
  var WARM_DELAY_MS = 4000;
  var DEMO_STEP_MS = 1800;
  var DEMO_MAX_WAITS = 100; // 15 s au plus par question
  var demoTimer = 0;
  var returnFocus = null;

  // ================================================================ utilitaires
  function t(key) {
    var ui = lex && (lex.ui[store.get().lang] || lex.ui.fr);
    return (ui && ui[key]) || key;
  }

  function h(tag, attrs, children) {
    var el = doc.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else el.setAttribute(k, v === true ? '' : String(v));
      });
    }
    (children || []).forEach(function (c) {
      if (c == null || c === false) return;
      el.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c);
    });
    return el;
  }

  var ICONS = {
    chat: 'M4 5h16v11H8l-4 4z',
    close: 'M6 6l12 12M18 6L6 18',
    send: 'M4 12l16-8-6 16-2-6z',
    mic: 'M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3',
    speak: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6',
    copy: 'M9 9h10v11H9zM5 15V4h10',
    check: 'M5 12l5 5 9-10',
    leaf: 'M5 19c0-9 6-14 14-14 0 9-5 14-14 14zM5 19l7-7',
    trash: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13',
    back: 'M15 6l-6 6 6 6',
    bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
    search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l4 4',
    play: 'M8 5.5v13l10.5-6.5z',
    swap: 'M7 7h11l-3-3M17 17H6l3 3'
  };
  function icon(name, cls) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'fa-ico' + (cls ? ' ' + cls : ''));
    var p = doc.createElementNS(ns, 'path');
    p.setAttribute('d', ICONS[name]);
    svg.appendChild(p);
    return svg;
  }

  /** Anneau de confiance (indicateur d'état animé). */
  function ring(conf) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'fa-ring');
    var bg = doc.createElementNS(ns, 'circle');
    bg.setAttribute('cx', '10'); bg.setAttribute('cy', '10'); bg.setAttribute('r', '8');
    bg.setAttribute('class', 'fa-ring-bg');
    var fg = doc.createElementNS(ns, 'circle');
    fg.setAttribute('cx', '10'); fg.setAttribute('cy', '10'); fg.setAttribute('r', '8');
    fg.setAttribute('class', 'fa-ring-val');
    fg.setAttribute('style', '--fa-off:' + (RING_LEN * (1 - conf)).toFixed(2));
    svg.appendChild(bg);
    svg.appendChild(fg);
    return svg;
  }

  function announce(msg) {
    if (!els.sr) return;
    els.sr.textContent = '';
    root.setTimeout(function () { if (els.sr) els.sr.textContent = msg; }, 30);
  }

  function online() { return root.navigator.onLine !== false; }
  function isTouch() { return root.matchMedia && root.matchMedia('(pointer: coarse)').matches; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clock(ts) { var d = new Date(ts); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  /** Données intégrées par la page autonome (aucun fetch possible depuis file://). */
  function inline(name) {
    var d = root.FRUGAL_AI_DATA;
    return d && d[name] ? Promise.resolve(JSON.parse(JSON.stringify(d[name]))) : null;
  }

  // ================================================================ données
  function loadData() {
    if (dataPromise) return dataPromise;
    function getJSON(name) {
      return inline(name) || root.fetch(base + name).then(function (r) {
        if (!r.ok) throw new Error(name + ' : HTTP ' + r.status);
        return r.json();
      });
    }
    // Hors ligne, pas de requête vouée à l'échec (elle laisserait une erreur
    // réseau dans la console) : on lit le cache, sinon on refuse proprement.
    function loadCorpus() {
      if (inline('hassaniya_corpus.json') || online() || !root.caches) return getJSON('hassaniya_corpus.json');
      var url = new URL('hassaniya_corpus.json', new URL(base, root.location.href)).href;
      return root.caches.match(url, { ignoreVary: true }).then(function (r) {
        if (!r) throw new Error('corpus absent du cache');
        return r.json();
      });
    }
    dataPromise = Promise.all([getJSON('hassaniya.json'), getJSON('site_index.json')])
      .then(function (res) {
        lex = res[0];
        engine = FA.engine.createEngine({ lexicon: lex, site: res[1], loadCorpus: loadCorpus });
      })
      .catch(function (err) {
        dataPromise = null;
        throw err;
      });
    return dataPromise;
  }

  function prefetchCorpus() {
    var s = store.get();
    if (s.eco || !online() || !engine) return;
    var idle = root.requestIdleCallback || function (fn) { return root.setTimeout(fn, 1500); };
    idle(function () { engine.ensureCorpus().then(updateTelemetry, function () { /* chargé plus tard */ }); });
  }

  // Met le corpus en cache (sans le lire ni l'indexer) après la première visite,
  // pour que la traduction marche hors ligne même si l'assistant n'a jamais été
  // ouvert. Respecte Ultra-Éco, « Économiseur de données » et la 2G.
  function shouldWarm() {
    var c = root.navigator.connection;
    if (store.get().eco || !online()) return false;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return false;
    return !!(root.caches && root.navigator.serviceWorker);
  }

  function warmCorpus() {
    if (!shouldWarm()) return;
    var url = new URL('hassaniya_corpus.json', new URL(base, root.location.href)).href;
    root.caches.match(url, { ignoreVary: true }).then(function (hit) {
      if (hit || !shouldWarm() || !root.navigator.serviceWorker.controller) return;
      // Le service worker (cache-first sur /frugal-ai/) garde la réponse.
      return root.fetch(url).then(function (r) { return r.ok ? r.arrayBuffer() : null; });
    }).catch(function () { /* nouvel essai à la prochaine visite */ });
  }

  function scheduleWarm() {
    var sw = root.navigator.serviceWorker;
    if (!sw) return;
    var idle = root.requestIdleCallback || function (fn) { return root.setTimeout(fn, 1500); };
    var later = function () { root.setTimeout(function () { idle(warmCorpus); }, WARM_DELAY_MS); };
    sw.ready.then(function () {
      if (sw.controller) later();
      else sw.addEventListener('controllerchange', later, { once: true });
    }, function () { /* pas de service worker : rien à préchauffer */ });
  }

  // API publique : même moteur, mêmes
  // seuils, même refus honnête. Aucun accès réseau hors fichiers de l'assistant.
  function ask(text, opts) {
    var o = opts || {};
    return loadData().then(function () {
      var end = FA.telemetry.begin();
      return engine.answer(String(text || ''), { lang: o.lang || store.get().lang, eco: store.get().eco })
        .then(function (res) { FA.telemetry.record(res, end()); return res; });
    });
  }

  // ================================================================ bouton flottant
  function mountShell() {
    els.root = h('div', { id: 'fa-root', class: 'fa-root' });
    els.fab = h('button', {
      type: 'button', class: 'fa-fab', 'data-action': 'toggle',
      'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': 'fa-drawer',
      'aria-keyshortcuts': 'Control+K'
    }, [icon('chat'), h('span', { class: 'fa-dot', 'aria-hidden': 'true' })]);
    els.scrim = h('div', { class: 'fa-scrim', 'data-action': 'close', 'aria-hidden': 'true' });
    // Le bouton flottant n'est pas affiché : le tiroir s'ouvre avec Ctrl+K ou « / ».
    els.root.appendChild(els.scrim);
    doc.body.appendChild(els.root);

    els.root.addEventListener('click', onClick);
    els.root.addEventListener('submit', onSubmit);
    els.root.addEventListener('keydown', onDrawerKey);
    els.root.addEventListener('pointerdown', onSwipeStart);
    if (!store.get().history.length && !store.get().eco) els.fab.classList.add('fa-fab-invite');
    applyRootFlags();
    updateNetwork();
  }

  function applyRootFlags() {
    var s = store.get();
    els.root.classList.toggle('fa-eco', s.eco);
    els.root.style.setProperty('--fa-scale', String(s.scale));
  }

  function updateFabLabel() {
    var L = FAB_LABEL[store.get().lang];
    els.fab.setAttribute('aria-label', L[0] + ' — ' + (online() ? L[1] : L[2]));
  }

  // ================================================================ tiroir
  function buildDrawer() {
    var s = store.get();
    var L = s.lang;
    var drawer = h('section', {
      id: 'fa-drawer', class: 'fa-drawer', role: 'dialog', 'aria-modal': 'true',
      'aria-labelledby': 'fa-title', 'aria-describedby': 'fa-sub',
      dir: RTL[L] ? 'rtl' : 'ltr', lang: HTML_LANG[L], hidden: true
    });

    // Poignée de la feuille basse (mobile) : toucher ou glisser vers le bas pour fermer.
    els.grabber = h('button', { type: 'button', class: 'fa-grabber', 'data-action': 'close', 'aria-label': t('close') }, [
      h('span', { class: 'fa-grabber-bar', 'aria-hidden': 'true' })
    ]);

    els.netBadge = h('span', { class: 'fa-net' });
    els.eco = h('button', {
      type: 'button', class: 'fa-eco-btn', 'data-action': 'eco', 'aria-pressed': String(s.eco)
    }, [icon('leaf'), h('span', { text: t('eco') })]);

    var head = h('header', { class: 'fa-head' }, [
      fx.dunes(7, 'fa-dunes fa-head-dunes'),
      h('div', { class: 'fa-head-text' }, [
        h('h2', { id: 'fa-title', class: 'fa-title', tabindex: '-1', text: t('title') }),
        h('p', { id: 'fa-sub', class: 'fa-sub' }, [els.netBadge, h('span', { text: t('subtitle') })])
      ]),
      els.eco,
      h('button', { type: 'button', class: 'fa-icon-btn fa-close', 'data-action': 'close', 'aria-label': t('close'), title: t('close') + ' (Échap)' }, [icon('close')])
    ]);

    var langGroup = h('div', { class: 'fa-langs', role: 'group', 'aria-label': t('langLabel') },
      store.LANGS.map(function (l) {
        return h('button', {
          type: 'button', class: 'fa-lang', lang: HTML_LANG[l], 'data-action': 'lang', 'data-lang': l,
          'aria-pressed': String(l === L), title: lex.ui[l].langName
        }, [LANG_SHORT[l]]);
      }));
    els.clear = h('button', {
      type: 'button', class: 'fa-icon-btn fa-clear', 'data-action': 'clear', 'aria-label': t('clear'), title: t('clear')
    }, [icon('trash')]);
    var tools = h('div', { class: 'fa-tools' }, [
      langGroup,
      h('div', { class: 'fa-tools-right' }, [
        h('button', { type: 'button', class: 'fa-icon-btn fa-txt', dir: 'ltr', 'data-action': 'font-down', 'aria-label': t('fontDown'), title: t('fontDown') }, ['A-']),
        h('button', { type: 'button', class: 'fa-icon-btn fa-txt', dir: 'ltr', 'data-action': 'font-up', 'aria-label': t('fontUp'), title: t('fontUp') }, ['A+']),
        els.clear
      ])
    ]);

    els.offline = h('p', { class: 'fa-offline', role: 'status' }, [t('offlineNotice')]);

    els.tmBody = h('dl', { class: 'fa-tm-list' });
    els.telemetry = h('details', { class: 'fa-tm' }, [
      h('summary', null, [h('span', { text: t('telemetry') }), h('span', { class: 'fa-tm-note', text: t('tm_measured') })]),
      els.tmBody
    ]);
    els.telemetry.addEventListener('toggle', updateTelemetry); // « toggle » ne remonte pas : écouteur local, détruit avec le nœud

    els.log = h('div', {
      class: 'fa-log', role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions',
      'aria-label': t('title'), tabindex: '0'
    });
    els.sectionView = h('div', { class: 'fa-section', role: 'region', 'aria-labelledby': 'fa-sec-title', hidden: true });

    var demoChip = h('button', { type: 'button', class: 'fa-chip fa-chip-demo', 'data-action': 'demo' }, [icon('play'), h('span', { text: t('demo') })]);
    els.suggest = h('div', { class: 'fa-suggest', role: 'group', 'aria-label': t('onbLead') }, [demoChip].concat(lex.suggestions[L].map(function (q) {
      return h('button', { type: 'button', class: 'fa-chip', 'data-action': 'ask', 'data-q': q, dir: 'auto' }, [q]);
    })));

    els.input = h('input', {
      id: 'fa-input', class: 'fa-input', type: 'text', autocomplete: 'off', enterkeyhint: 'send',
      dir: 'auto', placeholder: t('placeholder'), 'aria-label': t('placeholder'), maxlength: '500'
    });
    els.mic = h('button', { type: 'button', class: 'fa-icon-btn fa-mic', 'data-action': 'mic', 'aria-pressed': 'false' }, [icon('mic')]);
    els.send = h('button', { type: 'submit', class: 'fa-send', 'aria-label': t('send'), title: t('send') + ' (Entrée)' }, [icon('send')]);
    var form = h('form', { class: 'fa-form' }, [els.input, lex.mic === false ? null : els.mic, els.send]);
    var hint = h('p', { class: 'fa-hint', dir: 'ltr', text: t('shortcuts') });

    els.sr = h('div', { class: 'fa-sr-only', 'aria-live': 'polite' });

    var composer = h('div', { class: 'fa-composer' }, [els.suggest, form, hint]);
    var body = h('div', { class: 'fa-body' }, [els.offline, els.telemetry, els.log, els.sectionView]);
    var glow = h('div', { class: 'fa-glow', 'aria-hidden': 'true' });
    [glow, els.grabber, head, tools, body, composer, els.sr].forEach(function (n) { drawer.appendChild(n); });
    return drawer;
  }

  function renderDrawer() {
    var keepInput = els.input ? els.input.value : '';
    var telemetryOpen = els.telemetry ? els.telemetry.open : false;
    var wasOpen = store.get().open;
    if (els.drawer) els.drawer.remove();
    els.drawer = buildDrawer();
    els.root.appendChild(els.drawer);
    els.input.value = keepInput;
    els.telemetry.open = telemetryOpen;
    renderLog();
    updateNetwork();
    updateMic();
    updateTelemetry();
    if (wasOpen) {
      els.drawer.hidden = false;
      els.drawer.classList.add('fa-open');
    }
    if (store.get().section) showSection(store.get().section, true);
    fx.attach(els.drawer, els.root);
  }

  // ================================================================ conversation
  function renderLog() {
    var history = store.get().history;
    els.log.textContent = '';
    els.suggest.hidden = !history.length; // l'accueil contient déjà les suggestions
    if (!history.length) {
      els.log.appendChild(renderOnboarding());
      return;
    }
    history.forEach(function (m) { els.log.appendChild(renderMessage(m)); });
    scrollLog(false);
  }

  function renderOnboarding() {
    var L = store.get().lang;
    var layers = [['bolt', 'onbL1'], ['search', 'onbL2'], ['swap', 'onbL3']];
    return h('div', { class: 'fa-onb' }, [
      fx.dunes(11, 'fa-dunes fa-onb-dunes'),
      h('p', { class: 'fa-onb-title', text: t('onbTitle') }),
      h('p', { class: 'fa-onb-lead', text: t('onbLead') }),
      h('ul', { class: 'fa-onb-layers' }, layers.map(function (x, i) {
        return h('li', { class: 'fa-onb-layer' }, [icon(x[0]), h('span', { class: 'fa-mono', text: String(i + 1) }), h('span', { text: t(x[1]) })]);
      })),
      h('div', { class: 'fa-onb-grid' }, lex.suggestions[L].map(function (q) {
        return h('button', { type: 'button', class: 'fa-tile', 'data-action': 'ask', 'data-q': q, dir: 'auto' }, [h('span', { text: q }), icon('send', 'fa-tile-ico')]);
      })),
      h('button', { type: 'button', class: 'fa-chip fa-chip-demo fa-onb-demo', 'data-action': 'demo' }, [icon('play'), h('span', { text: t('demo') })])
    ]);
  }

  function scrollLog(smooth) {
    var reduce = !fx.motionAllowed();
    els.log.scrollTo({ top: els.log.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }

  function confLevel(c) { return c >= 0.75 ? 'hi' : c >= 0.5 ? 'mid' : 'lo'; }

  function displayText(res) {
    if (res.layer === 'corpus' && res.reason === 'eco') return t('corpusEco');
    if (res.reason === 'corpus-unavailable') return res.text + '\n' + t('corpusFailed');
    return res.text;
  }

  function renderMessage(m) {
    if (m.role === 'user') {
      return h('div', { class: 'fa-msg fa-user' }, [
        h('p', { class: 'fa-text', dir: 'auto', text: m.text }),
        m.at ? h('time', { class: 'fa-time fa-mono', datetime: new Date(m.at).toISOString(), text: clock(m.at) }) : null
      ]);
    }
    var s = store.get();
    var res = m.res;
    var text = displayText(res);
    var textLang = HTML_LANG[res.textLang] || HTML_LANG[s.lang];
    var card = h('article', { class: 'fa-msg fa-bot', 'data-layer': res.layer, 'aria-label': t('resultsFor') + ' · ' + t('layer_' + res.layer) });

    card.appendChild(h('div', { class: 'fa-meta' }, [
      h('span', { class: 'fa-layer', text: t('layer_' + res.layer) }),
      h('span', { class: 'fa-conf fa-conf-' + confLevel(res.confidence) }, [ring(res.confidence), h('span', { class: 'fa-mono', text: t('confidence') + ' ' + res.confidence.toFixed(2) })]),
      res.ms != null ? h('span', { class: 'fa-ms fa-mono', dir: 'ltr', text: res.ms.toFixed(1) + ' ms' }) : null,
      m.at ? h('time', { class: 'fa-time fa-mono', datetime: new Date(m.at).toISOString(), text: clock(m.at) }) : null
    ]));

    if (res.fiction) card.appendChild(h('p', { class: 'fa-fiction', text: t('fiction') }));
    if (res.simplified) card.appendChild(h('p', { class: 'fa-kicker', text: t('simplified') }));
    card.appendChild(h('p', { class: 'fa-text', lang: textLang, dir: 'auto', text: text }));
    appendExtras(card, res, textLang);

    if (res.translation) {
      var tr = res.translation;
      card.appendChild(h('div', { class: 'fa-tr' }, [
        h('p', { class: 'fa-kicker', text: t('translation') + ' · ' + t('similarity') + ' ' + res.confidence.toFixed(2) }),
        h('dl', null, [
          h('dt', { class: 'fa-mono', text: 'EN' }), h('dd', { lang: 'en', dir: 'ltr', text: tr.en }),
          h('dt', { class: 'fa-mono', text: 'HAS' }), h('dd', { lang: 'ar', dir: 'rtl', text: tr.ar }),
          h('dt', { class: 'fa-mono', text: 'LAT' }), h('dd', { dir: 'ltr', class: 'fa-mono', text: tr.lat })
        ])
      ]));
    }

    if (res.closest && res.closest.length) {
      card.appendChild(h('p', { class: 'fa-kicker', text: t('closest') }));
      card.appendChild(h('div', { class: 'fa-chips' }, res.closest.map(function (c) {
        return h('a', { class: 'fa-chip fa-chip-link', href: c.route }, [c.label]);
      })));
    }

    if (res.sources && res.sources.length) {
      card.appendChild(h('div', { class: 'fa-chips fa-sources', role: 'list', 'aria-label': t('sources') }, res.sources.map(function (src) {
        return src.route
          ? h('a', { class: 'fa-src', role: 'listitem', href: src.route, title: t('section') }, [h('span', { class: 'fa-mono', 'aria-hidden': 'true', text: '§' }), src.label])
          : h('span', { class: 'fa-src', role: 'listitem' }, [h('span', { class: 'fa-mono', 'aria-hidden': 'true', text: '§' }), src.label]);
      })));
    }

    var canSpeak = FA.voice.canSpeak(res.textLang || s.lang) && !s.eco;
    card.appendChild(h('div', { class: 'fa-actions' }, [
      h('button', {
        type: 'button', class: 'fa-act', 'data-action': 'speak', 'data-lang': res.textLang || s.lang,
        disabled: !canSpeak, title: canSpeak ? t('speak') : t('speakUnavailable')
      }, [icon('speak'), h('span', { text: t('speak') })]),
      h('button', { type: 'button', class: 'fa-act', 'data-action': 'copy' }, [icon('copy'), h('span', { class: 'fa-act-label', text: t('copy') })])
    ]));
    cardText.set(card, text);
    return card;
  }

  /** Limite des sources, bouton d'orientation et références vérifiables d'une fiche. */
  function appendExtras(box, info, lang) {
    if (info.caution) {
      box.appendChild(h('p', { class: 'fa-caution' }, [h('strong', { text: t('caution') + ' : ' }), h('span', { lang: lang, dir: 'auto', text: info.caution })]));
    }
    if (info.action) {
      var label = info.action.type === 'fiche' ? t('act_fiche') : info.action.type === 'tour' ? t('act_tour') : t('act_go');
      box.appendChild(h('button', {
        type: 'button', class: 'fa-go', 'data-action': 'go', 'data-type': info.action.type, 'data-target': info.action.target
      }, [h('span', { text: label })]));
    }
    var links = (info.links || []).filter(function (l) { return /^https:\/\//.test(l.url); });
    if (links.length) {
      box.appendChild(h('details', { class: 'fa-links' }, [
        h('summary', { text: t('ext') + ' · ' + links.length }),
        h('ul', null, links.map(function (l) {
          return h('li', null, [
            h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', dir: 'auto', text: l.label }),
            h('span', { text: ' — ' + l.publisher })
          ]);
        }))
      ]));
    }
  }

  /** Conduit le visiteur à l'endroit voulu du musée (l'assistant se ferme d'abord). */
  function goTo(type, target) {
    close();
    root.setTimeout(function () {
      if (type === 'fiche') {
        if (root.Musee) root.Musee.openFiche(target, doc.querySelector('[data-assistant-open]'));
        return;
      }
      if (type === 'click') {
        var control = doc.querySelector(target);
        if (control) control.click();
        return;
      }
      // Visite et défilement se passent dans l'archive 2D.
      var flat = doc.querySelector('.view-switch [data-view="2d"]');
      if (flat && flat.getAttribute('aria-pressed') !== 'true') flat.click();
      root.setTimeout(function () {
        if (type === 'tour') {
          var start = doc.querySelector('button[data-tour="' + target + '"]');
          if (start) start.click();
          return;
        }
        var place = doc.querySelector(target);
        if (!place) return;
        place.scrollIntoView({ block: 'start' });
        if (!place.hasAttribute('tabindex')) place.setAttribute('tabindex', '-1');
        place.focus({ preventScroll: true });
      }, 60);
    }, 0);
  }

  function renderSkeleton() {
    return h('div', { class: 'fa-msg fa-bot fa-skel', 'aria-hidden': 'true' }, [
      h('span', { class: 'fa-skel-bar fa-skel-short' }),
      h('span', { class: 'fa-skel-bar' }),
      h('span', { class: 'fa-skel-bar fa-skel-mid' })
    ]);
  }

  // ================================================================ envoi
  function send(raw) {
    var s = store.get();
    var text = String(raw || '').trim();
    if (!text || s.busy || !engine) return false;
    store.set({ busy: true });
    closeSection(true);
    var userMsg = { role: 'user', text: text, at: Date.now() };
    var wasEmpty = !s.history.length;
    store.pushMessage(userMsg);
    if (wasEmpty) { els.log.textContent = ''; els.suggest.hidden = false; }
    els.log.appendChild(renderMessage(userMsg));
    els.log.setAttribute('aria-busy', 'true');
    scrollLog(true);
    fx.haptic(8);
    fx.pulse(els.send);

    var skel = null;
    var skelTimer = root.setTimeout(function () {
      skel = renderSkeleton();
      els.log.appendChild(skel);
      scrollLog(true);
      announce(t('thinking'));
    }, SKELETON_DELAY_MS);

    var end = FA.telemetry.begin();
    engine.answer(text, { lang: s.lang, eco: s.eco }).catch(function () {
      // Le moteur ne rejette pas, mais on reste honnête et visible en toute hypothèse.
      return { layer: 'refusal', text: lex.refusal[s.lang], textLang: s.lang, confidence: 0, sources: [], ms: 0 };
    }).then(function (res) {
      root.clearTimeout(skelTimer);
      if (skel) skel.remove();
      FA.telemetry.record(res, end());
      var botMsg = { role: 'bot', res: res, at: Date.now() };
      store.pushMessage(botMsg);
      var card = renderMessage(botMsg);
      els.log.appendChild(card);
      els.log.removeAttribute('aria-busy');
      scrollLog(true);
      updateTelemetry();
      store.set({ busy: false });
    });
    return true;
  }

  // ================================================================ fiches (#fa/<id>)
  function routeFromHash() {
    var m = /^#fa\/([\w-]+)$/.exec(root.location.hash);
    return m ? m[1] : null;
  }

  function onHashChange() {
    var id = routeFromHash();
    if (!id) return;
    open().then(function () {
      fx.transition(function () { store.set({ section: id }); showSection(id); });
    });
  }

  function showSection(id, silent) {
    var sec = engine && engine.section(id);
    if (!sec) return;
    var lang = store.get().lang;
    var cl = HTML_LANG[lang];
    var v = els.sectionView;
    v.textContent = '';
    var title = h('h3', { id: 'fa-sec-title', class: 'fa-sec-title', tabindex: '-1', lang: cl, text: engine.pick(sec.title, lang) });
    v.appendChild(h('button', { type: 'button', class: 'fa-back', 'data-action': 'back' }, [icon('back'), h('span', { text: t('back') })]));
    v.appendChild(title);
    v.appendChild(h('p', { class: 'fa-text', lang: cl, dir: 'auto', text: engine.pick(sec.content, lang) }));
    appendExtras(v, { caution: sec.caution ? engine.pick(sec.caution, lang) : null, action: sec.action, links: sec.links }, cl);
    v.appendChild(h('p', { class: 'fa-src-line fa-mono', dir: 'ltr', text: '§ ' + sec.origin + ' · ' + sec.route }));
    v.hidden = false;
    els.log.hidden = true;
    if (!silent) title.focus();
  }

  function closeSection(silent) {
    if (!els.sectionView || els.sectionView.hidden) return;
    var apply = function () {
      els.sectionView.hidden = true;
      els.log.hidden = false;
      store.set({ section: null });
      if (routeFromHash()) root.history.replaceState(null, '', root.location.pathname + root.location.search);
    };
    if (silent) apply(); else fx.transition(apply);
    if (!silent) els.input.focus();
  }

  // ================================================================ ouverture / fermeture
  function setOpeners(expanded) {
    Array.prototype.forEach.call(doc.querySelectorAll('[data-assistant-open]'), function (b) {
      b.setAttribute('aria-expanded', String(expanded));
    });
  }

  function open() {
    if (store.get().open) return Promise.resolve();
    returnFocus = doc.activeElement;
    els.fab.setAttribute('aria-busy', 'true');
    return loadData().then(function () {
      els.fab.removeAttribute('aria-busy');
      els.fab.classList.remove('fa-fab-invite', 'fa-fab-error');
      if (!els.drawer) renderDrawer();
      root.clearTimeout(closeTimer);
      store.set({ open: true });
      els.drawer.hidden = false;
      els.root.classList.add('fa-is-open');
      els.fab.setAttribute('aria-expanded', 'true');
      setOpeners(true);
      // laisse le navigateur peindre l'état fermé avant d'animer (ressort CSS)
      root.requestAnimationFrame(function () {
        root.requestAnimationFrame(function () { els.drawer.classList.add('fa-open'); });
      });
      if (els.sectionView.hidden) {
        // Sur écran tactile, on ne fait pas surgir le clavier : focus sur le titre.
        (isTouch() ? doc.getElementById('fa-title') : els.input).focus({ preventScroll: true });
      }
      prefetchCorpus();
    }, function () {
      els.fab.removeAttribute('aria-busy');
      els.fab.classList.add('fa-fab-error');
    });
  }

  function close() {
    if (!els.drawer || !store.get().open) return;
    if (stopListening) stopListening();
    stopDemo();
    FA.voice.stopSpeaking();
    closeSection(true);
    els.drawer.classList.remove('fa-open');
    els.drawer.style.removeProperty('--fa-drag');
    els.root.classList.remove('fa-is-open');
    els.fab.setAttribute('aria-expanded', 'false');
    var animated = fx.motionAllowed();
    store.set({ open: false });
    root.clearTimeout(closeTimer);
    closeTimer = root.setTimeout(function () { if (!store.get().open) els.drawer.hidden = true; }, animated ? CLOSE_ANIM_MS : 0);
    setOpeners(false);
    var back = returnFocus && doc.contains(returnFocus) && returnFocus !== doc.body ? returnFocus : doc.querySelector('[data-assistant-open]');
    if (back) back.focus({ preventScroll: true });
  }

  // ================================================================ démo guidée
  // Enchaîne une question par couche (intent, RAG, corpus, identité, refus) pour
  // un jury : aucune faute de frappe possible, même scénario en ligne et hors ligne.
  function runDemo() {
    var qs = (lex.demo && (lex.demo[store.get().lang] || lex.demo.fr)) || [];
    var i = 0;
    stopDemo();
    announce(t('demoRunning'));
    var waits = 0;
    (function next() {
      if (!store.get().open || i >= qs.length || waits > DEMO_MAX_WAITS) { stopDemo(); return; }
      // Réponse précédente encore en cours (corpus en chargement) : on réessaie
      // au lieu de sauter la question.
      if (store.get().busy || !send(qs[i])) { waits++; demoTimer = root.setTimeout(next, 150); return; }
      i++;
      waits = 0;
      demoTimer = root.setTimeout(next, DEMO_STEP_MS);
    })();
  }

  function stopDemo() {
    root.clearTimeout(demoTimer);
    demoTimer = 0;
  }

  // ================================================================ événements délégués
  function onClick(e) {
    var target = e.target.closest('[data-action]');
    if (!target || !els.root.contains(target) || target.disabled) return;
    var action = target.getAttribute('data-action');
    switch (action) {
      case 'toggle': store.get().open ? close() : open(); break;
      case 'close': close(); break;
      case 'eco': store.toggleEco(); break;
      case 'lang': fx.transition(function () { store.setLang(target.getAttribute('data-lang')); }); break;
      case 'font-down': store.bumpScale(-0.15); break;
      case 'font-up': store.bumpScale(0.15); break;
      case 'clear': onClear(); break;
      case 'ask': stopDemo(); send(target.getAttribute('data-q')); break;
      case 'demo': runDemo(); break;
      case 'back': closeSection(); break;
      case 'mic': toggleMic(); break;
      case 'go': goTo(target.getAttribute('data-type'), target.getAttribute('data-target')); break;
      case 'speak': {
        var card = target.closest('.fa-bot');
        if (card) FA.voice.speak(cardText.get(card) || '', target.getAttribute('data-lang'));
        break;
      }
      case 'copy': {
        var c = target.closest('.fa-bot');
        if (c) copy(cardText.get(c) || '', target);
        break;
      }
      default: break;
    }
  }

  function onSubmit(e) {
    if (!e.target.classList.contains('fa-form')) return;
    e.preventDefault();
    // N'efface la saisie que si elle a vraiment été envoyée (sinon elle était perdue
    // quand une réponse était encore en cours).
    if (send(els.input.value)) els.input.value = '';
    else if (store.get().busy) announce(t('thinking'));
  }

  function onDrawerKey(e) {
    if (!els.drawer || !els.drawer.contains(e.target)) return;
    // Les flèches et chiffres du musée (visites, terminal) ne doivent pas agir sous le tiroir.
    if (!((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!els.sectionView.hidden) closeSection();
      else close();
      return;
    }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(
      els.drawer.querySelectorAll('button, [href], input, summary, [tabindex]:not([tabindex="-1"])'),
      function (n) { return !n.disabled && n.offsetParent !== null; }
    );
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /** Raccourcis globaux : Ctrl/Cmd+K ouvre ou ferme, « / » ouvre (hors champ de saisie). */
  function onGlobalKey(e) {
    // Une boîte de dialogue du musée est au premier plan : le tiroir s'ouvrirait derrière elle.
    if (doc.querySelector('dialog[open]')) return;
    var typing = e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (store.get().open) close(); else open().then(function () { els.input.focus(); });
      return;
    }
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !store.get().open) {
      e.preventDefault();
      open().then(function () { els.input.focus(); });
    }
  }

  // Glisser la poignée vers le bas ferme la feuille (mobile).
  function onSwipeStart(e) {
    if (!e.target.closest('.fa-grabber') || e.pointerType === 'mouse') return;
    var startY = e.clientY;
    var dy = 0;
    var moved = false;
    var grabber = els.grabber;
    grabber.setPointerCapture(e.pointerId);
    els.drawer.classList.add('fa-dragging');
    function move(ev) {
      dy = Math.max(0, ev.clientY - startY);
      if (dy > 4) moved = true;
      els.drawer.style.setProperty('--fa-drag', dy + 'px');
    }
    function up() {
      grabber.removeEventListener('pointermove', move);
      grabber.removeEventListener('pointerup', up);
      grabber.removeEventListener('pointercancel', up);
      els.drawer.classList.remove('fa-dragging');
      if (dy > SWIPE_CLOSE_PX) close();
      else els.drawer.style.removeProperty('--fa-drag');
      if (moved) {
        // empêche le « click » de fin de geste de refermer deux fois
        grabber.addEventListener('click', function stop(ev) { ev.stopPropagation(); ev.preventDefault(); }, { once: true, capture: true });
      }
    }
    grabber.addEventListener('pointermove', move);
    grabber.addEventListener('pointerup', up);
    grabber.addEventListener('pointercancel', up);
  }

  // ================================================================ actions
  function onClear() {
    // Confirmation en deux temps, sans boîte modale bloquante.
    if (!els.clear.classList.contains('fa-armed')) {
      els.clear.classList.add('fa-armed');
      els.clear.setAttribute('aria-label', t('clearArm'));
      els.clear.title = t('clearArm');
      announce(t('clearArm'));
      root.clearTimeout(clearArmTimer);
      clearArmTimer = root.setTimeout(disarmClear, 4000);
      return;
    }
    disarmClear();
    stopDemo();
    FA.telemetry.reset();
    if (engine) engine.resetCorpus();
    if (root.caches) {
      var url = new URL('hassaniya_corpus.json', new URL(base, root.location.href)).href;
      root.caches.keys().then(function (keys) {
        keys.forEach(function (k) { root.caches.open(k).then(function (c) { c.delete(url, { ignoreVary: true }); }); });
      });
    }
    store.reset();
    announce(t('cleared'));
    els.input.focus();
  }

  function disarmClear() {
    root.clearTimeout(clearArmTimer);
    if (!els.clear) return;
    els.clear.classList.remove('fa-armed');
    els.clear.setAttribute('aria-label', t('clear'));
    els.clear.title = t('clear');
  }

  function copy(text, btn) {
    var label = btn.querySelector('.fa-act-label');
    function done(ok) {
      label.textContent = ok ? t('copied') : t('copyFailed');
      btn.classList.toggle('fa-ok', ok);
      announce(label.textContent);
      if (ok) fx.pulse(btn, 'fa-pulse-ok');
      root.setTimeout(function () { label.textContent = t('copy'); btn.classList.remove('fa-ok'); }, 1600);
    }
    function fallback() {
      var ta = h('textarea', { class: 'fa-sr-only', 'aria-hidden': 'true' });
      ta.value = text;
      doc.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      done(ok);
    }
    if (root.navigator.clipboard && root.isSecureContext) {
      root.navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else fallback();
  }

  // ================================================================ micro
  function updateMic() {
    if (!els.mic) return;
    var st = FA.voice.sttState();
    var listening = !!stopListening;
    els.mic.disabled = st !== 'ok' && !listening;
    var label = st === 'offline' ? t('micOffline') : st === 'unsupported' ? t('micUnsupported') : listening ? t('micStop') : t('micStart');
    els.mic.setAttribute('aria-label', label);
    els.mic.title = label;
    els.mic.setAttribute('aria-pressed', String(listening));
  }

  function toggleMic() {
    if (stopListening) { stopListening(); return; }
    var stop = FA.voice.listen(store.get().lang, {
      onText: function (txt) { send(txt); },
      onError: function (code) { announce(code === 'network' ? t('micOffline') : t('micError')); },
      onEnd: function () { stopListening = null; updateMic(); }
    });
    if (stop) {
      stopListening = stop;
      announce(t('listening'));
    }
    updateMic();
  }

  // ================================================================ réseau
  function updateNetwork() {
    var on = online();
    if (store.get().online !== on) store.set({ online: on });
    els.root.classList.toggle('fa-offline-mode', !on);
    updateFabLabel();
    if (els.netBadge) {
      els.netBadge.textContent = on ? t('online') : t('offline');
      els.netBadge.className = 'fa-net ' + (on ? 'fa-net-on' : 'fa-net-off');
    }
    if (els.offline) els.offline.hidden = on;
    updateMic();
  }

  function onNetworkChange() {
    updateNetwork();
    fx.pulse(els.fab.querySelector('.fa-dot'), 'fa-dot-ping');
  }

  // ================================================================ télémétrie
  function fmtKB(x) { return x.toFixed(x < 10 ? 2 : 1) + ' Ko'; }

  function updateTelemetry() {
    if (!els.tmBody || !els.telemetry.open) return;
    var s = FA.telemetry.snapshot();
    var c = engine ? engine.corpusInfo() : { loaded: false };
    var eco = store.get().eco;
    var rows = [
      [t('tm_last'), s.last ? s.last.ms.toFixed(2) + ' ms' : '—'],
      [t('tm_avg'), s.avgMs != null ? s.avgMs.toFixed(2) + ' ms · ' + s.answers + ' ' + t('tm_answers') : '—'],
      [t('tm_layer'), s.last ? t('layer_' + s.last.layer) + ' · ' + s.last.confidence.toFixed(2) : '—'],
      [t('tm_network'), s.last ? fmtKB(s.last.networkKB) + ' · ' + s.last.requests + ' ' + t('tm_requests') : '—'],
      [t('tm_assets'), fmtKB(s.assets.decodedKB) + ' · ' + s.assets.count + ' · ↓ ' + fmtKB(s.assets.transferKB)],
      [t('tm_corpus'), eco ? t('corpusEco') : c.loaded ? c.rows + ' ' + t('tm_rows') + ' · ' + t('tm_index') + ' ' + c.buildMs.toFixed(0) + ' ms' : t('tm_notLoaded')],
      [t('tm_memory'), s.memory ? s.memory.used.toFixed(1) + ' / ' + s.memory.total.toFixed(1) + ' Mo' : t('unknownMemory')],
      [t('tm_cloud'), '≈ ' + s.cloudEstimateKB.min + '–' + s.cloudEstimateKB.max + ' Ko (' + t('tm_estimated') + ')'],
      [t('tm_saved'), s.answers ? '≈ ' + s.answers * s.cloudEstimateKB.min + '–' + s.answers * s.cloudEstimateKB.max + ' Ko · ' + s.answers + ' ' + t('tm_answers') + ' (' + t('tm_estimated') + ')' : '—']
    ];
    els.tmBody.textContent = '';
    rows.forEach(function (r) {
      els.tmBody.appendChild(h('dt', { text: r[0] }));
      els.tmBody.appendChild(h('dd', { class: 'fa-mono', dir: 'ltr', text: r[1] }));
    });
  }

  // ================================================================ réactions au store
  function onStoreChange(s, changed) {
    var has = function (k) { return changed.indexOf(k) >= 0; };
    if (has('lang')) {
      updateFabLabel();
      if (els.drawer) {
        renderDrawer();
        var btn = els.drawer.querySelector('.fa-lang[aria-pressed="true"]');
        if (btn) btn.focus();
      }
      return;
    }
    if (has('eco') || has('scale')) applyRootFlags();
    if (!els.drawer) return;
    if (has('eco')) {
      els.eco.setAttribute('aria-pressed', String(s.eco));
      renderLog(); // les boutons de lecture changent d'état
      updateTelemetry();
      if (!s.eco) prefetchCorpus();
    }
    if (has('history') && !s.history.length) renderLog(); // après « Effacer »
  }

  // ================================================================ démarrage
  function mount(opts) {
    if (doc.getElementById('fa-root')) return;
    base = opts.base;
    store = FA.store.createStore();
    fx = FA.fx.createFx({ store: store, voice: FA.voice });
    store.subscribe(onStoreChange);
    mountShell();
    root.addEventListener('online', onNetworkChange);
    root.addEventListener('offline', onNetworkChange);
    doc.addEventListener('click', function (e) {
      var opener = e.target.closest && e.target.closest('[data-assistant-open]');
      if (!opener) return;
      if (store.get().open) close(); else open();
    });
    root.addEventListener('hashchange', onHashChange);
    scheduleWarm();
    doc.addEventListener('keydown', onGlobalKey);
    FA.voice.onVoicesChanged(function () { if (store.get().open) renderLog(); });
    if (routeFromHash()) onHashChange();
  }

  FA.ui = { mount: mount, open: function () { return open(); }, close: function () { close(); } };
  FA.ask = function (text, opts) { return store ? ask(text, opts) : Promise.reject(new Error('assistant non monté')); };
  FA.layerLabel = function (layer, lang) {
    var L = lang || (store ? store.get().lang : 'fr');
    return lex && lex.ui[L] ? lex.ui[L]['layer_' + layer] : null;
  };
})(typeof self !== 'undefined' ? self : globalThis);
