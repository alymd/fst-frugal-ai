/*
 * Hors ligne, avec sobriété :
 *  - à l'installation : le musée en 2D et l'assistant (CORE) ;
 *  - à la première utilisation seulement : le moteur 3D et chaque narration.
 * La version est calculée par tools/build.mjs à partir du contenu des fichiers : ne pas l'éditer.
 */
const VERSION = 'b5e9d1f94ac5';
const CORE_CACHE = 'musee-core-' + VERSION;
const MEDIA_CACHE = 'musee-media-v1';
const CORE = [
  './', 'index.html', 'styles.css', 'palais.webp',
  'sources.js', 'audio/manifest.js', 'audio.js', 'app.js', 'museum3d.js', 'offline.js',
  'frugal-ai/frugal-ai.js', 'frugal-ai/frugal-ai.css', 'frugal-ai/normalize.js', 'frugal-ai/engine.js',
  'frugal-ai/store.js', 'frugal-ai/voice.js', 'frugal-ai/telemetry.js', 'frugal-ai/fx.js', 'frugal-ai/ui.js',
  'frugal-ai/hassaniya.json', 'frugal-ai/site_index.json', 'frugal-ai/hassaniya_corpus.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CORE_CACHE)
    .then(cache => cache.addAll(CORE.map(url => new Request(url, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('musee-core-') && k !== CORE_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Les lecteurs audio demandent des tranches (Range) : on les découpe dans le fichier gardé en entier.
async function slice(response, range) {
  const match = /^bytes=(\d+)-(\d*)$/.exec(range || '');
  if (!match) return response;
  const body = await response.arrayBuffer();
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), body.byteLength - 1) : body.byteLength - 1;
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${body.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}

async function respond(request) {
  const url = new URL(request.url);
  const core = await caches.open(CORE_CACHE);
  const media = await caches.open(MEDIA_CACHE);
  const options = { ignoreVary: true, ignoreSearch: true };
  let hit = await core.match(url.href, options) || await media.match(url.href, options);
  if (!hit) {
    // Fichier entier (sans en-tête Range) pour pouvoir le garder.
    const response = await fetch(url.href);
    if (!response.ok || !/\/(audio|vendor)\//.test(url.pathname)) return response;
    await media.put(url.href, response.clone()).catch(() => { /* quota plein : on sert sans garder */ });
    hit = response;
  }
  return slice(hit, request.headers.get('Range'));
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(request));
});
