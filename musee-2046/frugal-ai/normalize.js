/*
 * frugal-ai/normalize.js — Normaliseur hassaniya, arabe, arabizi et latin.
 * Vanilla JS, sans dépendance. Fonctionne dans le navigateur et dans Node (tests).
 *
 * Deux représentations par mot :
 *  - la forme « pliée » (fold) : minuscules, sans accents ni diacritiques,
 *    hamzas أ/إ/آ → ا, ة → ه, ى → ي, گ/ق → ك, ظ/ض → ذ ;
 *  - le « squelette » consonantique : écriture arabe et arabizi ramenées aux
 *    mêmes consonnes (ch7alak et اشحالك donnent tous deux شحلك).
 *    C'est ce qui permet de faire correspondre l'arabizi et l'écriture arabe.
 */
(function (root) {
  'use strict';

  var TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g;
  var TATWEEL = /ـ/g;
  var ARABIC_CHAR = /[؀-ۿ]/;

  // Correspondances souples demandées par le cahier des charges.
  var ARABIC_FOLD = {
    'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا',
    'ة': 'ه', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و',
    'گ': 'ك', 'ڭ': 'ك', 'ق': 'ك', 'ک': 'ك',
    'ظ': 'ذ', 'ض': 'ذ',
    'ڤ': 'ف', 'پ': 'ب', 'ی': 'ي',
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9'
  };

  // Arabizi selon le codage de d1.csv :
  // 2=أ/ء 3=ع 4=ذ 5=خ 6=ط 7=ح 8=ظ/ض 9=ق v=ف g=گ (ici déjà pliés : ق,گ → ك ; ظ,ض → ذ).
  var ARABIZI_DIGRAPHS = [
    ['ch', 'ش'], ['sh', 'ش'], ['kh', 'خ'], ['gh', 'غ'], ['dh', 'ذ'], ['th', 'ث']
  ];
  var ARABIZI_SINGLE = {
    '2': '', '3': 'ع', '4': 'ذ', '5': 'خ', '6': 'ط', '7': 'ح', '8': 'ذ', '9': 'ك',
    'v': 'ف', 'g': 'ك', 'q': 'ك', 'k': 'ك', 'c': 'ك', 'x': 'كس',
    'b': 'ب', 'p': 'ب', 't': 'ت', 'j': 'ج', 'd': 'د', 'r': 'ر', 'z': 'ز',
    's': 'س', 'f': 'ف', 'l': 'ل', 'm': 'م', 'n': 'ن', 'h': 'ه',
    // voyelles et semi-voyelles : retirées du squelette
    'a': '', 'e': '', 'i': '', 'o': '', 'u': '', 'w': '', 'y': ''
  };
  // Lettres retirées du squelette arabe (voyelles longues, hamza).
  var ARABIC_VOWELS = /[اويء]/g;

  function stripLatinAccents(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  var FOLD_RE = new RegExp('[' + Object.keys(ARABIC_FOLD).join('') + ']', 'g');
  function foldChar(c) { return ARABIC_FOLD[c]; }

  function foldArabic(s) {
    return s.replace(FOLD_RE, foldChar);
  }

  /** Texte plié : minuscules, sans diacritiques, tatweel ni ponctuation. */
  function normalizeText(input) {
    var s = String(input == null ? '' : input);
    s = s.replace(TASHKEEL, '').replace(TATWEEL, '');
    s = foldArabic(s);
    s = s.toLowerCase();
    // NFD seulement s'il y a des lettres latines accentuées (coûteux sinon inutile).
    if (/[À-ɏ]/.test(s)) s = stripLatinAccents(s);
    s = s.replace(/[’'`]/g, ' ');
    // Garde lettres arabes, lettres latines et chiffres (utiles à l'arabizi).
    s = s.replace(/[^ء-يa-z0-9]+/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  function tokenize(input) {
    var n = normalizeText(input);
    return n ? n.split(' ') : [];
  }

  function isArabicScript(token) {
    return ARABIC_CHAR.test(token);
  }

  function collapseRepeats(s) {
    return s.replace(/(.)\1+/g, '$1');
  }

  var ARABIZI_RE = /ch|sh|kh|gh|dh|th|ou|./g;
  var DIGRAPH = {};
  for (var d = 0; d < ARABIZI_DIGRAPHS.length; d++) DIGRAPH[ARABIZI_DIGRAPHS[d][0]] = ARABIZI_DIGRAPHS[d][1];
  DIGRAPH.ou = '';
  function arabiziUnit(u) {
    if (u.length === 2) return DIGRAPH[u];
    if (Object.prototype.hasOwnProperty.call(ARABIZI_SINGLE, u)) return ARABIZI_SINGLE[u];
    return ARABIC_CHAR.test(u) ? u : ''; // chiffres 0/1 et autres : ignorés
  }

  function arabiziToArabic(token) {
    return token.replace(ARABIZI_RE, arabiziUnit);
  }

  /** Squelette consonantique commun à l'écriture arabe et à l'arabizi. */
  function skeleton(token) {
    if (!token) return '';
    var s = isArabicScript(token) ? token : arabiziToArabic(token);
    s = s.replace(ARABIC_VOWELS, '');
    s = collapseRepeats(s);
    if (s.length > 2 && s[s.length - 1] === 'ه') s = s.slice(0, -1);
    return s;
  }

  function skeletonTokens(input) {
    var toks = tokenize(input);
    var out = [];
    for (var i = 0; i < toks.length; i++) {
      var sk = skeleton(toks[i]);
      if (sk) out.push(sk);
    }
    return out;
  }

  /** Variante d'indexation : article ال retiré, pluriel latin simple retiré. */
  function lightStem(token) {
    if (isArabicScript(token)) {
      if (token.length > 4 && token.indexOf('ال') === 0) return token.slice(2);
      if (token.length > 5 && token.indexOf('وال') === 0) return token.slice(3);
      return token;
    }
    if (token.length > 4 && /[^s]s$/.test(token)) return token.slice(0, -1);
    return token;
  }

  /** Distance de Levenshtein bornée : renvoie max+1 dès que la borne est dépassée. */
  function levenshtein(a, b, max) {
    if (a === b) return 0;
    var la = a.length, lb = b.length;
    if (max == null) max = Math.max(la, lb);
    if (Math.abs(la - lb) > max) return max + 1;
    var prev = new Array(lb + 1), cur = new Array(lb + 1);
    for (var j = 0; j <= lb; j++) prev[j] = j;
    for (var i = 1; i <= la; i++) {
      cur[0] = i;
      var rowMin = cur[0];
      for (var k = 1; k <= lb; k++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(k - 1) ? 0 : 1;
        cur[k] = Math.min(prev[k] + 1, cur[k - 1] + 1, prev[k - 1] + cost);
        if (cur[k] < rowMin) rowMin = cur[k];
      }
      if (rowMin > max) return max + 1;
      var t = prev; prev = cur; cur = t;
    }
    return prev[lb];
  }

  /** Tolérance aux fautes selon la longueur du mot. */
  function typoBudget(len) {
    if (len <= 3) return 0;
    if (len <= 6) return 1;
    return 2;
  }

  /** Similarité 0..1 entre deux chaînes. */
  function similarity(a, b) {
    if (!a && !b) return 1;
    var m = Math.max(a.length, b.length);
    return 1 - levenshtein(a, b, m) / m;
  }

  var api = {
    normalizeText: normalizeText,
    tokenize: tokenize,
    skeleton: skeleton,
    skeletonTokens: skeletonTokens,
    arabiziToArabic: arabiziToArabic,
    isArabicScript: isArabicScript,
    lightStem: lightStem,
    levenshtein: levenshtein,
    typoBudget: typoBudget,
    similarity: similarity
  };

  root.FrugalAI = root.FrugalAI || {};
  root.FrugalAI.normalize = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
