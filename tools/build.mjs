// Génère musee-2046-autonome.html à partir de musee-2046/. Usage : node tools/build.mjs
// Déterministe : mêmes sources, même fichier. `node tools/build.mjs --check` vérifie sans écrire.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { buildIndex } from './build_assistant.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'musee-2046');
const out = join(root, 'musee-2046-autonome.html');
const check = process.argv.includes('--check');

const text = p => readFileSync(join(src, p), 'utf8').replace(/\r\n/g, '\n');
const dataUri = (p, mime) => `data:${mime};base64,${readFileSync(join(src, p)).toString('base64')}`;
const inlineScript = code => `<script>${code.replace(/<\/script/gi, '<\\/script')}</script>`;

// Page autonome
const css = text('styles.css').replaceAll('url(palais.webp)', () => `url(${dataUri('palais.webp', 'image/webp')})`)
  .replace(/url\((['"])palais\.webp\1\)/g, () => `url(${dataUri('palais.webp', 'image/webp')})`);
const imports = {
  three: dataUri('vendor/build/three.module.js', 'text/javascript')
};
for (const addon of ['environments/RoomEnvironment.js', 'controls/OrbitControls.js', 'utils/BufferGeometryUtils.js']) {
  imports['three/addons/' + addon] = dataUri('vendor/examples/jsm/' + addon, 'text/javascript');
}

let html = text('index.html');
const swap = (pattern, value) => {
  if (!pattern.test(html)) throw new Error('Motif introuvable dans index.html : ' + pattern);
  html = html.replace(pattern, () => value);
};
swap(/<link rel="stylesheet" href="styles\.css">/, `<style>${css}</style>`);
swap(/<script type="importmap">[\s\S]*?<\/script>/, `<script type="importmap">${JSON.stringify({ imports })}</script>`);
// Narrations : chaque fichier annoncé par le manifeste est intégré à la page autonome.
const audioMime = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav' };
function inlinedManifest() {
  const sandbox = { window: {} };
  runInNewContext(text('audio/manifest.js'), sandbox);
  const clips = {};
  for (const [id, file] of Object.entries(sandbox.window.MUSEE_AUDIO.clips)) {
    const mime = audioMime[file.split('.').pop().toLowerCase()];
    if (!mime || !existsSync(join(src, file))) throw new Error(`Narration « ${id} » : fichier absent ou format non pris en charge (${file}).`);
    clips[id] = dataUri(file, mime);
  }
  console.log(`Narrations intégrées : ${Object.keys(clips).length}.`);
  return `window.MUSEE_AUDIO = ${JSON.stringify({ clips, transcripts: sandbox.window.MUSEE_AUDIO.transcripts })};`;
}
// Assistant : la page autonome ne peut rien télécharger (file://), tout est donc intégré.
function inlinedAssistant() {
  const data = Object.fromEntries(['hassaniya.json', 'site_index.json', 'hassaniya_corpus.json']
    .map(name => [name, JSON.parse(text('frugal-ai/' + name))]));
  const modules = ['normalize', 'engine', 'store', 'voice', 'telemetry', 'fx', 'ui']
    .map(name => inlineScript(text(`frugal-ai/${name}.js`))).join('\n');
  return [
    `<style>${text('frugal-ai/frugal-ai.css')}</style>`,
    inlineScript(`window.FrugalAI = {}; window.FRUGAL_AI_DATA = ${JSON.stringify(data)};`),
    modules,
    inlineScript(`window.FrugalAI.ui.mount({ base: '' });`)
  ].join('\n');
}
// Le service worker ne concerne que la version servie.
swap(/<script src="offline\.js" defer><\/script>\n?/, '');
swap(/<script src="frugal-ai\/frugal-ai\.js" defer><\/script>/, '<!--assistant-->');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, file) =>
  inlineScript(file === 'audio/manifest.js' ? inlinedManifest() : text(file)));
swap(/<!--assistant-->/, inlinedAssistant());
swap(/<\/body>/, `<!-- Three.js\n${text('vendor/LICENSE')}\n-->\n</body>`);

if (/(src|href)="(?!https?:|data:|#)[^"]+\.(js|css|webp)"/.test(html)) throw new Error('Une ressource locale n’a pas été intégrée.');

// Version du service worker : empreinte des fichiers qu'il garde, pour que toute modification se propage.
const swPath = join(src, 'sw.js');
const sw = text('sw.js');
const core = JSON.parse(sw.match(/const CORE = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"')).filter(p => p !== './');
const hash = createHash('sha256');
for (const file of core) hash.update(file).update(/\.webp$/.test(file) ? readFileSync(join(src, file)) : text(file));
const stampedSw = sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${hash.digest('hex').slice(0, 12)}';`);
const indexCurrent = text('frugal-ai/site_index.json') === buildIndex();

if (check) {
  const same = existsSync(out) && readFileSync(out, 'utf8') === html && sw === stampedSw && indexCurrent;
  console.log(same ? 'Synchronisé.' : 'DÉSYNCHRONISÉ : lancez node tools/build.mjs');
  process.exit(same ? 0 : 1);
}
if (!indexCurrent) throw new Error('Index de l’assistant périmé : lancez node tools/build_assistant.mjs');
writeFileSync(out, html);
writeFileSync(swPath, stampedSw);
console.log(`${basename(out)} : ${(Buffer.byteLength(html) / 1e6).toFixed(2)} Mo.`);
