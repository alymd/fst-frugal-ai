/*
 * frugal-ai/engine.js — Moteur hybride en 3 couches, 100 % local.
 *
 *  Couche 1 : intents hassaniya codés en dur (hassaniya.json), priorité maximale.
 *  Couche 2 : micro-RAG BM25 sur le contenu du site (site_index.json), tolérant
 *             aux fautes (Levenshtein), avec la source citée.
 *  Couche 3 : corpus d1.csv (hassaniya_corpus.json) pour la traduction, chargé
 *             à la demande, avec index inversé.
 *  Sinon    : refus honnête + les 3 sujets les plus proches.
 *
 * Toutes les réponses portent une confiance entre 0 et 1.
 * Aucune dépendance ; utilisable dans le navigateur et dans Node (tests).
 */
(function (root) {
  'use strict';

  var N = root.FrugalAI && root.FrugalAI.normalize;
  if (!N && typeof require === 'function') N = require('./normalize.js');

  var STOPWORDS = toSet([
    // français
    'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'l', 'et', 'ou', 'en', 'a', 'au', 'aux',
    'dans', 'sur', 'pour', 'par', 'avec', 'ce', 'cet', 'cette', 'ces', 'il', 'elle', 'je', 'j',
    'tu', 'nous', 'vous', 'mon', 'ma', 'mes', 'est', 'sont', 'comment', 'quel', 'quelle',
    'quels', 'quelles', 'quoi', 'qui', 'que', 'qu', 'ne', 'pas', 'plus', 'se', 's', 'c',
    'peux', 'peut', 'faire', 'fait', 'marche', 'fonctionne', 'moi', 'me', 'm',
    // anglais
    'the', 'is', 'are', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'by',
    'what', 'how', 'who', 'why', 'when', 'where', 'which', 'do', 'does', 'can', 'i', 'you',
    'it', 'me', 'my', 'your', 'this', 'that', 'please', 'tell', 'about', 'work', 'works',
    // arabe (forme pliée)
    'في', 'من', 'الي', 'علي', 'عن', 'مع', 'او', 'ثم', 'هذا', 'هذه', 'ذلك', 'هو', 'هي',
    'انا', 'انت', 'ما', 'ماذا', 'كيف', 'هل', 'اين', 'متي', 'لماذا', 'التي', 'الذي', 'ان',
    'كان', 'يمكن', 'يعمل', 'تعمل', 'لي', 'لك', 'كل', 'اي', 'هو', 'ماهو', 'ماهي',
    // hassaniya courant
    'شي', 'ذا', 'هاذ', 'هاذا', 'ال', 'و', 'ف', 'ب', 'ل'
  ]);

  // Ignorés par la recherche dans les fiches seulement : le corpus de traduction en a besoin.
  var SEARCH_ONLY_STOPWORDS = ['ca', 'suis', 'es', 'am', 'at', 'be', 'parle', 'parlez', 'dis', 'raconte', 'sait', 'sais', 'savoir', 'حدثني', 'اخبرني'];

  function toSet(arr) {
    var s = Object.create(null);
    for (var i = 0; i < arr.length; i++) s[N ? N.normalizeText(arr[i]) : arr[i]] = true;
    return s;
  }

  function now() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }

  function round2(x) { return Math.round(x * 100) / 100; }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function createEngine(opts) {
    var lex = opts.lexicon;
    var sections = opts.site.sections;
    var loadCorpusRows = opts.loadCorpus; // async () => [[en, ar, lat], ...]
    var clock = opts.clock || function () { return new Date(); };
    var TH = lex.thresholds;

    // ---------- mots outils hassaniya (synonymes) ----------
    var hasFiller = Object.create(null);
    var q = lex.synonyms.question;
    Object.keys(q).forEach(function (k) { q[k].forEach(function (w) { hasFiller[N.normalizeText(w)] = true; }); });
    lex.synonyms.request.forEach(function (w) { hasFiller[N.normalizeText(w)] = true; });
    var expansions = Object.create(null);
    Object.keys(lex.synonyms.expansions).forEach(function (w) {
      var list = lex.synonyms.expansions[w].map(N.normalizeText);
      var n = N.normalizeText(w);
      expansions[n] = list;
      expansions[N.lightStem(n)] = list; // « الريزو » et « ريزو »
    });
    lex.synonyms.context.forEach(function (w) {
      var n = N.normalizeText(w);
      if (!expansions[n]) hasFiller[n] = true;
    });

    var markers = Object.create(null);
    lex.hassaniyaMarkers.forEach(function (w) { markers[N.normalizeText(w)] = true; });

    /** Le message est-il écrit en hassaniya (mot caractéristique ou lettre گ) ? */
    function looksHassaniya(text) {
      return /گ/.test(text) || N.tokenize(text).some(function (t) { return markers[t]; });
    }

    var cmdSimplify = toNormSet(lex.commands.simplify);
    var cmdTranslate = toNormSet(lex.commands.translate);
    function toNormSet(arr) {
      var s = Object.create(null);
      arr.forEach(function (w) { s[N.normalizeText(w)] = true; });
      return s;
    }

    // ================= COUCHE 1 : INTENTS =================
    var intentPatterns = [];
    lex.intents.forEach(function (intent) {
      Object.keys(intent.patterns).forEach(function (plang) {
        intent.patterns[plang].forEach(function (p) {
          var semitic = plang === 'has' || plang === 'ar';
          intentPatterns.push({
            intent: intent,
            lang: plang,
            text: p,
            tokens: semitic ? N.skeletonTokens(p) : N.tokenize(p)
          });
        });
      });
    });

    function tokenEq(a, b) {
      if (a === b) return true;
      var len = Math.min(a.length, b.length);
      var budget = N.typoBudget(len);
      return budget > 0 && N.levenshtein(a, b, budget) <= budget;
    }

    function matchIntent(text) {
      var qFold = N.tokenize(text);
      var qSkel = qFold.map(N.skeleton); // aligné mot à mot sur qFold
      var best = null;
      for (var i = 0; i < intentPatterns.length; i++) {
        var p = intentPatterns[i];
        var semitic = p.lang === 'has' || p.lang === 'ar';
        var qt = semitic ? qSkel : qFold;
        if (!qt.length || !p.tokens.length) continue;
        var used = [];
        var matched = 0;
        for (var a = 0; a < p.tokens.length; a++) {
          for (var b = 0; b < qt.length; b++) {
            if (used[b]) continue;
            if (tokenEq(p.tokens[a], qt[b])) { used[b] = true; matched++; break; }
          }
        }
        var coverage = matched / p.tokens.length;
        if (coverage < 1) continue;
        var extra = 0;
        for (var c = 0; c < qt.length; c++) {
          if (used[c]) continue;
          var f = qFold[c] || '';
          if (!qt[c] || hasFiller[f] || STOPWORDS[f]) extra += 0.25; else extra += 1;
        }
        var pl = p.tokens.length;
        var score = (pl + 1) / (pl + 1 + 0.5 * extra);
        if (!best || score > best.score) best = { pattern: p, score: score };
      }
      return best;
    }

    function intentAnswer(m, uiLang) {
      var intent = m.pattern.intent;
      // Motif hassaniya ou arabe : réponse hassaniya imposée, mot pour mot.
      var respLang = (m.pattern.lang === 'has' || m.pattern.lang === 'ar')
        ? (intent.responses[m.pattern.lang] ? m.pattern.lang : 'has')
        : (intent.responses[uiLang] ? uiLang : (intent.responses[m.pattern.lang] ? m.pattern.lang : 'has'));
      var text = intent.responses[respLang] || intent.responses.has;
      if (intent.dynamic === 'time') {
        var d = clock();
        text = text.replace('{HH:MM}', pad2(d.getHours()) + ':' + pad2(d.getMinutes()));
      }
      return {
        layer: 'intent',
        text: text,
        textLang: respLang,
        confidence: round2(m.score),
        sources: [{ id: 'intent:' + intent.id, label: 'hassaniya.json · ' + intent.id }]
      };
    }

    // ================= COUCHE 2 : MICRO-RAG BM25 =================
    var K1 = 1.2, B = 0.75;
    var docs = sections.map(function (s) {
      var tf = Object.create(null);
      var len = 0;
      function add(text, weight) {
        var toks = N.tokenize(text);
        for (var i = 0; i < toks.length; i++) {
          var t = N.lightStem(toks[i]);
          if (STOPWORDS[t] || t.length < 2) continue;
          tf[t] = (tf[t] || 0) + weight;
          len += weight;
        }
      }
      ['fr', 'ar', 'en', 'has'].forEach(function (l) {
        add(s.title[l] || '', 3);
        add(s.content[l] || '', 1);
      });
      add(s.keywords.join(' '), 3);
      return { section: s, tf: tf, len: len };
    });
    var df = Object.create(null);
    docs.forEach(function (d) { Object.keys(d.tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; }); });
    var vocab = Object.keys(df);
    var avgLen = docs.reduce(function (a, d) { return a + d.len; }, 0) / Math.max(1, docs.length);
    function idf(t) {
      var n = df[t] || 0;
      return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
    }
    var maxIdf = idf('\u0000');

    function fuzzyVocab(term) {
      var budget = N.typoBudget(term.length);
      // En lettres latines, un mot court voisin est souvent un autre mot (« weather » / « water »,
      // « beau » / « eau ») : tolérance plus stricte et même première lettre.
      var latin = !N.isArabicScript(term);
      if (latin) budget = term.length >= 8 ? 2 : term.length >= 5 ? 1 : 0;
      if (!budget) return null;
      var best = null, bestD = budget + 1;
      for (var i = 0; i < vocab.length; i++) {
        var v = vocab[i];
        if ((latin && v[0] !== term[0]) || Math.abs(v.length - term.length) > budget) continue;
        var d = N.levenshtein(term, v, budget);
        if (d < bestD) { bestD = d; best = v; if (d === 1) break; }
      }
      return best;
    }

    /** Termes de requête pondérés : stopwords et mots outils retirés, synonymes et fautes gérés. */
    function queryTerms(text) {
      var toks = N.tokenize(text);
      var terms = [];
      for (var i = 0; i < toks.length; i++) {
        var raw = toks[i];
        if (cmdSimplify[raw] || cmdTranslate[raw]) continue;
        if (expansions[raw]) {
          expansions[raw].forEach(function (e) { terms.push({ t: N.lightStem(e), w: 0.7, src: raw }); });
          continue;
        }
        if (hasFiller[raw] || STOPWORDS[raw] || SEARCH_ONLY_STOPWORDS.indexOf(raw) >= 0) continue;
        var t = N.lightStem(raw);
        if (t.length < 2) continue;
        if (df[t]) { terms.push({ t: t, w: 1, src: raw }); continue; }
        var fz = fuzzyVocab(t);
        if (fz) terms.push({ t: fz, w: 0.8, src: raw, fuzzy: true });
        else terms.push({ t: t, w: 1, src: raw, unknown: true });
      }
      return terms;
    }

    function rankSections(text) {
      var terms = queryTerms(text);
      if (!terms.length) return { ranked: [], terms: terms, coverage: 0 };
      // Couverture : part de l'information de la requête retrouvée dans l'index.
      var bySrc = Object.create(null);
      // Un mot inconnu de l'index pèse 0,6 × l'idf maximal : il fait baisser la
      // confiance sans à lui seul annuler une requête par ailleurs bien couverte.
      terms.forEach(function (x) {
        var w = x.unknown ? 0.6 * maxIdf : idf(x.t);
        if (!bySrc[x.src] || (!x.unknown && w * x.w > bySrc[x.src].w * bySrc[x.src].wt)) {
          bySrc[x.src] = { w: w, wt: x.unknown ? 1 : x.w };
        }
      });
      var ranked = docs.map(function (d) {
        var score = 0, matchedSrc = Object.create(null);
        terms.forEach(function (x) {
          var f = d.tf[x.t];
          if (!f) return;
          matchedSrc[x.src] = true;
          var norm = f * (K1 + 1) / (f + K1 * (1 - B + B * d.len / avgLen));
          score += x.w * idf(x.t) * norm;
        });
        var tot = 0, got = 0;
        Object.keys(bySrc).forEach(function (s) {
          tot += bySrc[s].w;
          if (matchedSrc[s]) got += bySrc[s].w * bySrc[s].wt;
        });
        return { section: d.section, score: score, coverage: tot ? got / tot : 0 };
      }).filter(function (r) { return r.score > 0; })
        .sort(function (a, b) { return b.score - a.score; });
      return { ranked: ranked, terms: terms };
    }

    function ragConfidence(ranked) {
      if (!ranked.length) return 0;
      var top = ranked[0];
      var second = ranked[1] ? ranked[1].score : 0;
      var margin = 1 - second / top.score; // 0 : ex aequo, 1 : seul candidat
      var strength = 1 - Math.exp(-top.score / 3);
      return clamp01(top.coverage * (0.55 + 0.25 * margin + 0.2 * strength));
    }

    /** Texte d'une fiche dans la langue demandée ; la hassaniya retombe sur l'arabe, le reste sur le français. */
    function pick(texts, lang) {
      return (texts && (texts[lang] || (lang === 'has' && texts.ar) || texts.fr)) || '';
    }

    var ENGLISH = toSet(['the', 'what', 'is', 'are', 'how', 'who', 'where', 'tell', 'about', 'does', 'can', 'museum', 'offline']);
    var FRENCH = toSet(['le', 'la', 'les', 'un', 'une', 'est', 'comment', 'quoi', 'quel', 'quelle', 'moi', 'des', 'du', 'parle', 'musée']);

    /** On répond dans la langue de la question quand elle se reconnaît, sinon dans celle de l'interface. */
    function replyLang(text, uiLang) {
      if (looksHassaniya(text)) return 'has';
      if (/[\u0600-\u06FF]/.test(text)) return uiLang === 'fr' || uiLang === 'en' ? 'ar' : uiLang;
      var toks = N.tokenize(text);
      var en = toks.filter(function (t) { return ENGLISH[t]; }).length;
      var fr = toks.filter(function (t) { return FRENCH[t]; }).length;
      return en > fr ? 'en' : fr > en ? 'fr' : uiLang;
    }

    // Résumé « En bref » : les premières phrases entières tenant dans maxLen. Une
    // simple phrase d'introduction (« Résilience hors-ligne de NEXA : ») ne suffit
    // pas : on complète alors avec la phrase suivante, coupée proprement à un mot.
    var MIN_SUMMARY = 80;

    function clip(s, maxLen) {
      if (s.length <= maxLen) return s;
      var cut = s.slice(0, maxLen);
      var space = cut.lastIndexOf(' ');
      return (space > maxLen * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:،–-]+$/, '') + '…';
    }

    function firstSentences(text, maxLen) {
      var parts = text.split(/(?<=[.!?؟:])\s+|\n+/);
      var out = '';
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i].trim();
        if (!part) continue;
        var next = out ? out + ' ' + part : part;
        if (next.length <= maxLen) { out = next; continue; }
        if (out.length < MIN_SUMMARY) out = clip(next, maxLen);
        break;
      }
      return out || clip(text, maxLen);
    }

    function sectionRef(s, lang) {
      return { id: s.id, label: pick(s.title, lang), route: s.route };
    }

    // ================= COUCHE 3 : CORPUS d1.csv =================
    var corpus = null;        // { rows, inv, idf, vocab, buildMs }
    var corpusPromise = null;

    function corpusTokens(row) {
      var toks = [];
      N.tokenize(row[0]).forEach(function (t) { if (!STOPWORDS[t]) toks.push('e:' + t); });
      N.skeletonTokens(row[1]).forEach(function (t) { toks.push('s:' + t); });
      N.skeletonTokens(row[2]).forEach(function (t) { toks.push('s:' + t); });
      return toks;
    }

    function buildCorpus(rows) {
      var t0 = now();
      var inv = Object.create(null);
      var rowTerms = new Array(rows.length);
      for (var i = 0; i < rows.length; i++) {
        var seen = Object.create(null);
        var toks = corpusTokens(rows[i]);
        var list = [];
        for (var j = 0; j < toks.length; j++) {
          var t = toks[j];
          if (seen[t]) continue;
          seen[t] = true;
          list.push(t);
          (inv[t] || (inv[t] = [])).push(i);
        }
        rowTerms[i] = list;
      }
      var cidf = Object.create(null);
      var keys = Object.keys(inv);
      for (var k = 0; k < keys.length; k++) cidf[keys[k]] = Math.log(1 + rows.length / inv[keys[k]].length);
      return { rows: rows, inv: inv, idf: cidf, vocab: keys, rowTerms: rowTerms, buildMs: now() - t0 };
    }

    function ensureCorpus() {
      if (corpus) return Promise.resolve(corpus);
      if (!corpusPromise) {
        corpusPromise = Promise.resolve()
          .then(loadCorpusRows)
          .then(function (rows) { corpus = buildCorpus(rows); return corpus; })
          .catch(function (e) { corpusPromise = null; throw e; });
      }
      return corpusPromise;
    }

    function fuzzyCorpusTerm(term) {
      var prefix = term.slice(0, 2);
      var body = term.slice(2);
      var budget = N.typoBudget(body.length);
      if (!budget) return null;
      var best = null, bestD = budget + 1;
      for (var i = 0; i < corpus.vocab.length; i++) {
        var v = corpus.vocab[i];
        if (v.slice(0, 2) !== prefix || Math.abs(v.length - term.length) > budget) continue;
        var d = N.levenshtein(body, v.slice(2), budget);
        if (d < bestD) { bestD = d; best = v; if (d === 1) break; }
      }
      return best;
    }

    function searchCorpus(text) {
      var qTerms = [];
      var seen = Object.create(null);
      function push(t) { if (!seen[t]) { seen[t] = true; qTerms.push(t); } }
      N.tokenize(text).forEach(function (t) {
        if (cmdTranslate[t]) return;
        if (!N.isArabicScript(t) && !STOPWORDS[t]) push('e:' + t);
        var sk = N.skeleton(t);
        if (sk) push('s:' + sk);
      });
      if (!qTerms.length) return null;
      var qMass = 0;
      var scores = Object.create(null);
      var qSkel = N.skeletonTokens(text.replace(/^\s*\S+\s*[:：]/, '')).join(' ');
      var qFold = N.tokenize(text).filter(function (t) { return !cmdTranslate[t]; }).join(' ');
      qTerms.forEach(function (t) {
        var key = corpus.inv[t] ? t : fuzzyCorpusTerm(t);
        var w = key ? corpus.idf[key] * (key === t ? 1 : 0.8) : Math.log(1 + corpus.rows.length);
        // Les termes « e: » et « s: » d'un même mot latin comptent pour moitié chacun.
        qMass += w;
        if (!key) return;
        var post = corpus.inv[key];
        for (var i = 0; i < post.length; i++) scores[post[i]] = (scores[post[i]] || 0) + w;
      });
      var cand = Object.keys(scores).map(function (id) { return { id: +id, s: scores[id] }; })
        .sort(function (a, b) { return b.s - a.s; }).slice(0, 25);
      if (!cand.length) return null;
      var best = null;
      cand.forEach(function (c) {
        var row = corpus.rows[c.id];
        var rowMass = 0;
        corpus.rowTerms[c.id].forEach(function (t) { rowMass += corpus.idf[t]; });
        var dice = clamp01(2 * c.s / (qMass + rowMass / 2));
        var sSk = Math.max(
          N.similarity(qSkel, N.skeletonTokens(row[1]).join(' ')),
          N.similarity(qSkel, N.skeletonTokens(row[2]).join(' '))
        );
        var sEn = N.similarity(qFold, N.tokenize(row[0]).join(' '));
        var sim = Math.max(sSk, sEn);
        var score = clamp01(0.5 * dice + 0.5 * sim);
        if (!best || score > best.score) best = { row: c.id, score: score, side: sEn > sSk ? 'en' : 'has' };
      });
      return best;
    }

    function corpusAnswer(hit, uiLang) {
      var r = corpus.rows[hit.row];
      return {
        layer: 'corpus',
        text: hit.side === 'en' ? r[1] : r[0],
        textLang: hit.side === 'en' ? 'has' : 'en',
        confidence: round2(hit.score),
        translation: { en: r[0], ar: r[1], lat: r[2], line: hit.row + 2, from: hit.side },
        sources: [{ id: 'd1:' + (hit.row + 2), label: 'd1.csv · ligne ' + (hit.row + 2) }]
      };
    }

    // ================= REFUS HONNÊTE =================
    function refusal(uiLang, ranked, reason) {
      var closest = (ranked && ranked.length ? ranked.slice(0, 3).map(function (r) { return r.section; }) : [])
        .concat(lex.topicsFallback.map(function (id) { return byId[id]; }).filter(Boolean));
      var uniq = [], seenIds = Object.create(null);
      closest.forEach(function (s) { if (!seenIds[s.id] && uniq.length < 3) { seenIds[s.id] = true; uniq.push(s); } });
      return {
        layer: 'refusal',
        text: lex.refusal[uiLang] || lex.refusal.has,
        textLang: uiLang,
        confidence: 0,
        reason: reason || null,
        closest: uniq.map(function (s) { return sectionRef(s, uiLang); }),
        sources: []
      };
    }

    var byId = Object.create(null);
    sections.forEach(function (s) { byId[s.id] = s; });

    /** Quelqu'un parle hassaniya : on répond en hassaniya, sans traduire ni inventer. */
    function spokenUnknown(ranked) {
      var res = refusal('has', ranked, 'no-reply');
      res.text = lex.chatUnknown.has;
      res.spoken = true;
      return res;
    }

    function detectCommand(text) {
      var toks = N.tokenize(text);
      if (!toks.length) return { type: null };
      for (var i = 0; i < Math.min(2, toks.length); i++) {
        if (cmdTranslate[toks[i]]) {
          var rest = text.replace(/^[^:：]*[:：]/, '');
          if (rest === text) rest = toks.slice(i + 1).join(' ');
          return { type: 'translate', rest: rest.trim() };
        }
      }
      for (var j = 0; j < toks.length; j++) if (cmdSimplify[toks[j]]) return { type: 'simplify' };
      return { type: null };
    }

    /**
     * Point d'entrée. Renvoie une promesse (la couche 3 peut charger le corpus).
     * options : { lang: 'has'|'ar'|'fr'|'en', eco: boolean }
     */
    function answer(text, options) {
      var uiLang = (options && options.lang) || 'has';
      var eco = !!(options && options.eco);
      var t0 = now();
      function done(res) {
        res.ms = round2(now() - t0);
        return res;
      }
      var clean = String(text || '').trim();
      if (!clean) return Promise.resolve(done(refusal(uiLang, null, 'empty')));

      var cmd = detectCommand(clean);
      if (cmd.type === 'translate') {
        if (eco) return Promise.resolve(done(Object.assign(refusal(uiLang, null, 'eco'), { layer: 'corpus' })));
        return ensureCorpus().then(function () {
          var hit = searchCorpus(cmd.rest || clean);
          if (hit && hit.score >= TH.corpus) return done(corpusAnswer(hit, uiLang));
          return done(refusal(uiLang, rankSections(clean).ranked, 'low-corpus'));
        }, function () { return done(refusal(uiLang, null, 'corpus-unavailable')); });
      }

      // Couche 1
      var im = matchIntent(clean);
      if (im && im.score >= TH.intent) return Promise.resolve(done(intentAnswer(im, uiLang)));

      // Couche 2
      var rk = rankSections(clean);
      var conf = ragConfidence(rk.ranked);
      if (rk.ranked.length && conf >= TH.rag) {
        var s = rk.ranked[0].section;
        var cl = replyLang(clean, uiLang);
        var body = pick(s.content, cl);
        var simplified = cmd.type === 'simplify';
        return Promise.resolve(done({
          layer: 'rag',
          text: simplified ? firstSentences(body, 220) : body,
          simplified: simplified,
          textLang: cl,
          confidence: round2(conf),
          section: s.id,
          fiction: !!s.fiction,
          action: s.action || null,
          links: s.links || [],
          caution: s.caution ? pick(s.caution, cl) : null,
          sources: [sectionRef(s, cl)].concat(
            rk.ranked.slice(1, 3).filter(function (r) { return r.score > rk.ranked[0].score * 0.6; })
              .map(function (r) { return sectionRef(r.section, cl); })
          )
        }));
      }

      // Couche 3 (jamais en Ultra-Éco, ni quand la traduction automatique est désactivée)
      if (!eco && lex.autoTranslate !== false) {
        return ensureCorpus().then(function () {
          var hit = searchCorpus(clean);
          var found = hit && hit.score >= TH.corpus;
          // La traduction d'une phrase hassaniya ne se fait que sur demande (ترجم:)
          if ((found && hit.side === 'has') || looksHassaniya(clean)) return done(spokenUnknown(rk.ranked));
          if (found) return done(corpusAnswer(hit, uiLang));
          return done(refusal(uiLang, rk.ranked, 'low-confidence'));
        }, function () { return done(unanswered()); });
      }
      return Promise.resolve(done(unanswered()));

      function unanswered() {
        return looksHassaniya(clean) ? spokenUnknown(rk.ranked) : refusal(replyLang(clean, uiLang), rk.ranked, 'low-confidence');
      }
    }

    return {
      answer: answer,
      section: function (id) { return byId[id] || null; },
      pick: pick,
      sections: sections,
      ensureCorpus: ensureCorpus,
      corpusInfo: function () {
        return corpus ? { loaded: true, rows: corpus.rows.length, terms: corpus.vocab.length, buildMs: round2(corpus.buildMs) } : { loaded: false };
      },
      resetCorpus: function () { corpus = null; corpusPromise = null; },
      _debug: { matchIntent: matchIntent, rankSections: rankSections, ragConfidence: ragConfidence, searchCorpus: function (t) { return corpus ? searchCorpus(t) : null; } }
    };
  }

  var api = { createEngine: createEngine };
  root.FrugalAI = root.FrugalAI || {};
  root.FrugalAI.engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
