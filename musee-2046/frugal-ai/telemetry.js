/*
 * frugal-ai/telemetry.js — Mesures réelles prises dans le navigateur.
 *
 *  - temps de réponse : performance.now() autour de chaque réponse ;
 *  - taille des fichiers de l'assistant : Resource Timing (decodedBodySize) ;
 *  - octets réseau : transferSize (0 quand la réponse vient du cache du service worker) ;
 *  - mémoire JS : performance.memory (Chrome/Edge), sinon « non fourni ».
 *
 * Seule la comparaison avec un modèle cloud est une estimation, signalée comme telle.
 */
(function (root) {
  'use strict';

  var MARK = '/frugal-ai/';
  var perf = root.performance;

  // Ordre de grandeur d'un aller-retour vers une API de chat LLM (requête JSON +
  // réponse de quelques centaines de tokens, en-têtes TLS/HTTP compris).
  // VALEUR ESTIMÉE, non mesurée ici.
  var CLOUD_ESTIMATE_KB = { min: 4, max: 15 };

  var responseTimes = [];
  var last = null;

  function entries() {
    if (!perf || typeof perf.getEntriesByType !== 'function') return [];
    return perf.getEntriesByType('resource').filter(function (e) { return e.name.indexOf(MARK) !== -1; });
  }

  if (perf && typeof perf.setResourceTimingBufferSize === 'function') {
    try { perf.setResourceTimingBufferSize(500); } catch (e) { /* ignoré */ }
  }

  /** Fichiers de l'assistant chargés jusqu'ici : nombre, taille décodée, octets réseau. */
  function assetStats() {
    var seen = Object.create(null);
    var decoded = 0, transfer = 0, count = 0;
    entries().forEach(function (e) {
      var key = e.name.split('?')[0];
      if (seen[key]) return;
      seen[key] = true;
      count++;
      decoded += e.decodedBodySize || 0;
      transfer += e.transferSize || 0;
    });
    return { count: count, decodedKB: decoded / 1024, transferKB: transfer / 1024 };
  }

  /** À appeler avant une réponse ; renvoie une fonction qui mesure le réseau utilisé depuis. */
  function begin() {
    var before = entries().length;
    return function end() {
      var after = entries().slice(before);
      var bytes = 0;
      after.forEach(function (e) { bytes += e.transferSize || 0; });
      return { requests: after.length, networkKB: bytes / 1024 };
    };
  }

  function record(result, network) {
    responseTimes.push(result.ms);
    if (responseTimes.length > 50) responseTimes.shift();
    last = {
      ms: result.ms,
      layer: result.layer,
      confidence: result.confidence,
      networkKB: network ? network.networkKB : 0,
      requests: network ? network.requests : 0
    };
  }

  function memoryMB() {
    var m = perf && perf.memory;
    if (!m || !m.usedJSHeapSize) return null;
    return { used: m.usedJSHeapSize / 1048576, total: m.totalJSHeapSize / 1048576 };
  }

  function snapshot() {
    var avg = responseTimes.length
      ? responseTimes.reduce(function (a, b) { return a + b; }, 0) / responseTimes.length
      : null;
    return {
      last: last,
      avgMs: avg,
      answers: responseTimes.length,
      assets: assetStats(),
      memory: memoryMB(),
      cloudEstimateKB: CLOUD_ESTIMATE_KB
    };
  }

  function reset() {
    responseTimes = [];
    last = null;
  }

  root.FrugalAI = root.FrugalAI || {};
  root.FrugalAI.telemetry = { begin: begin, record: record, snapshot: snapshot, reset: reset };
})(typeof self !== 'undefined' ? self : globalThis);
