// Enregistre le service worker (voir sw.js). Sans effet en double-clic (file://), déjà hors ligne.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () { /* le musée reste utilisable en ligne */ });
  });
}
