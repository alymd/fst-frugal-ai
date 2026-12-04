/*
 * frugal-ai/voice.js — Reconnaissance (STT) et synthèse (TTS) vocales via Web Speech,
 * avec repli propre.
 *
 * Limites honnêtes :
 *  - Dans Chrome, la reconnaissance vocale passe par un serveur : elle ne marche
 *    pas hors ligne. Le micro est alors désactivé, avec une explication.
 *  - La synthèse utilise les voix installées sur l'appareil (locale, 0 octet réseau).
 *    Il n'existe pas de voix hassaniya : on prend une voix arabe si elle existe.
 */
(function (root) {
  'use strict';

  var STT_LANG = { has: 'ar-MA', ar: 'ar-SA', fr: 'fr-FR', en: 'en-US' };
  var TTS_PREFIX = { has: 'ar', ar: 'ar', fr: 'fr', en: 'en' };

  var Recognition = root.SpeechRecognition || root.webkitSpeechRecognition || null;
  var synth = root.speechSynthesis || null;
  var voices = [];
  var listeners = [];

  function refreshVoices() {
    try { voices = synth ? synth.getVoices() : []; } catch (e) { voices = []; }
    listeners.forEach(function (fn) { try { fn(); } catch (e) { /* ignoré */ } });
  }
  if (synth) {
    refreshVoices();
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', refreshVoices);
  }

  function voiceFor(lang) {
    var prefix = TTS_PREFIX[lang] || 'ar';
    // Voix installées sur l'appareil seulement : une voix distante enverrait le texte à un serveur.
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      if (v.localService && v.lang && v.lang.toLowerCase().indexOf(prefix) === 0) return v;
    }
    return null;
  }

  /** État du micro : 'ok' | 'offline' | 'unsupported'. */
  function sttState() {
    if (!Recognition) return 'unsupported';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
    return 'ok';
  }

  /**
   * Démarre l'écoute. Renvoie une fonction d'arrêt, ou null si impossible.
   * handlers : { onText(text), onEnd(), onError(code) }
   */
  function listen(lang, handlers) {
    if (sttState() !== 'ok') return null;
    var rec;
    try {
      rec = new Recognition();
      rec.lang = STT_LANG[lang] || 'ar-MA';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = function (e) {
        var r = e.results && e.results[0] && e.results[0][0];
        if (r && r.transcript) handlers.onText(r.transcript);
      };
      rec.onerror = function (e) { if (handlers.onError) handlers.onError(e.error || 'error'); };
      rec.onend = function () { if (handlers.onEnd) handlers.onEnd(); };
      rec.start();
    } catch (err) {
      if (handlers.onError) handlers.onError('start-failed');
      return null;
    }
    return function stop() { try { rec.stop(); } catch (e) { /* déjà arrêté */ } };
  }

  function canSpeak(lang) {
    return !!(synth && voiceFor(lang));
  }

  function speak(text, lang) {
    if (!canSpeak(lang)) return false;
    try {
      synth.cancel();
      var u = new SpeechSynthesisUtterance(text);
      var v = voiceFor(lang);
      u.voice = v;
      u.lang = v.lang;
      u.rate = 1;
      synth.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopSpeaking() {
    try { if (synth) synth.cancel(); } catch (e) { /* ignoré */ }
  }

  root.FrugalAI = root.FrugalAI || {};
  root.FrugalAI.voice = {
    sttState: sttState,
    listen: listen,
    canSpeak: canSpeak,
    speak: speak,
    stopSpeaking: stopSpeaking,
    onVoicesChanged: function (fn) { listeners.push(fn); }
  };
})(typeof self !== 'undefined' ? self : globalThis);
