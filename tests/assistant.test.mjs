import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { readSite, loadCatalogue, SITE } from '../tools/catalogue.mjs';
import { buildIndex } from '../tools/build_assistant.mjs';

function cjs(file, scope) {
  const module = { exports: {} };
  new Function('module', 'require', 'self', readSite('frugal-ai/' + file))(module, null, scope);
  return module.exports;
}
const scope = {};
cjs('normalize.js', scope);
const { createEngine } = cjs('engine.js', scope);
const json = file => JSON.parse(readSite('frugal-ai/' + file));
const lexicon = json('hassaniya.json');
const site = json('site_index.json');
let corpusLoads = 0;
const engine = createEngine({ lexicon, site, loadCorpus: async () => { corpusLoads++; return json('hassaniya_corpus.json'); } });

// [langue de l'interface, question, fiche attendue]
const EXPECTED = [
  ['fr', 'Quelles sont les pièces ?', 'pieces'], ['fr', 'Parle-moi du télescope James Webb', 'jwst'],
  ['fr', 'Comment visiter hors ligne ?', 'horsligne'], ['fr', 'La fusion ITER, c’est vrai ?', 'fusion'],
  ['fr', 'C’est quoi ce musée ?', 'musee'], ['fr', 'Où sont les salles ?', 'salles'],
  ['fr', 'Comment agrandir le texte ?', 'accessibilite'], ['fr', 'Quelles sont mes données personnelles ?', 'confidentialite'],
  ['fr', 'eau dans le désert', 'eau'], ['fr', 'les aveugles', 'artha'], ['fr', 'comment archiver un souvenir', 'memoire'],
  ['fr', 'trous noirs', 'lisa'], ['fr', 'stocker le carbone', 'basalte'], ['fr', 'telescop', 'jwst'],
  ['fr', 'Comment ça marche la 3D ?', 'palais3d'],
  ['en', 'What are the exhibits?', 'pieces'], ['en', 'Tell me about the James Webb telescope', 'jwst'],
  ['en', 'Does the museum work offline?', 'horsligne'], ['en', 'Is the ITER fusion real?', 'fusion'],
  ['en', 'where are the rooms', 'salles'], ['en', 'blind people', 'artha'],
  ['ar', 'ما هي المعروضات؟', 'pieces'], ['ar', 'حدثني عن تلسكوب جيمس ويب', 'jwst'],
  ['ar', 'كيف أستعمل المتحف دون إنترنت؟', 'horsligne'], ['ar', 'هل اندماج ITER حقيقي؟', 'fusion'],
  ['has', 'شنه هو المتحف', 'musee'], ['has', 'گولي على التلسكوب', 'jwst'], ['has', 'وين القاعات', 'salles'],
  ['has', 'كيف نكبر الخط', 'accessibilite'], ['has', 'المتحف يخدم بلا ريزو ولا لا', 'horsligne'],
  ['has', 'نبغي نشوف الزيارات', 'visites'],
  ['fr', 'Parle-moi de CRISPR', 'crispr'], ['en', 'Tell me about CRISPR', 'crispr'], ['ar', 'حدثني عن CRISPR', 'crispr'],
  ['fr', 'C’est quoi ITER ?', 'fusion'], ['fr', 'Dis-moi ce que tu sais sur le télescope', 'jwst'], ['fr', 'Raconte-moi le basalte', 'basalte']
];

for (const [lang, question, id] of EXPECTED) {
  test(`${lang} · « ${question} » mène à la fiche ${id}`, async () => {
    const res = await engine.answer(question, { lang });
    assert.equal(res.section, id, `${res.layer} ${res.section || res.reason} (${res.confidence})`);
    assert.ok(res.sources.length > 0);
  });
}

test('hors sujet : refus honnête, sans charger le corpus', async () => {
  corpusLoads = 0;
  for (const [lang, q] of [['fr', 'Prix du pétrole à Tokyo'], ['fr', 'recette de couscous'], ['en', 'Oil price in Tokyo'], ['ar', 'ثمن البترول في طوكيو'], ['has', 'ثمن البترول ف طوكيو'],
    ['en', 'what is the weather'], ['fr', 'il fait beau'], ['en', 'I am at home'], ['en', 'I love football'], ['fr', 'mon chat dort']]) {
    const res = await engine.answer(q, { lang });
    assert.equal(res.layer, 'refusal', q);
    assert.equal(res.confidence, 0);
  }
  assert.equal(corpusLoads, 0);
});

test('une question en hassaniya reçoit une réponse en hassaniya, même interface en français', async () => {
  const res = await engine.answer('گولي على التلسكوب', { lang: 'fr' });
  assert.equal(res.textLang, 'has');
});

test('la traduction ne se fait que sur demande', async () => {
  assert.equal((await engine.answer('I am at home', { lang: 'en' })).layer, 'refusal');
  assert.equal((await engine.answer('translate: I am at home', { lang: 'en' })).layer, 'corpus');
});

test('chaque souvenir de 2046 est annoncé comme fiction dans les quatre langues', () => {
  const { pieces, isFuture } = loadCatalogue();
  for (const piece of pieces) {
    const section = site.sections.find(s => s.id === piece.id);
    assert.ok(section, `pièce sans fiche : ${piece.id}`);
    assert.equal(section.fiction, isFuture(piece));
    for (const lang of ['fr', 'ar', 'en', 'has']) {
      assert.ok(section.content[lang], `${piece.id} ${lang}`);
      if (isFuture(piece)) assert.match(section.content[lang], /2046/);
    }
    assert.ok(section.links.length > 0, `pièce sans source : ${piece.id}`);
  }
});

test('l’index est à jour avec le catalogue du musée', () => {
  assert.equal(readSite('frugal-ai/site_index.json'), buildIndex());
});

test('chaque action d’orientation vise un élément qui existe', () => {
  const html = readSite('index.html');
  const { routes, pieces } = loadCatalogue();
  for (const { id, action } of site.sections) {
    if (!action) continue;
    if (action.type === 'fiche') assert.ok(pieces.some(p => p.id === action.target), id);
    else if (action.type === 'tour') assert.ok(routes.some(r => r.key === action.target), id);
    else if (action.target.startsWith('#')) assert.ok(html.includes(`id="${action.target.slice(1)}"`), id);
    else assert.ok(html.includes(action.target.slice(1, -1)), id);
  }
});

test('le service worker garde des fichiers qui existent, et rien du moteur 3D ni de l’audio d’avance', () => {
  const core = JSON.parse(readSite('sw.js').match(/const CORE = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  for (const file of core) if (file !== './') assert.ok(existsSync(new URL(file, SITE)), file);
  assert.ok(!core.some(f => /vendor\/|\.mp3$/.test(f)));
});

test('l’assistant n’appelle aucun service distant', () => {
  const files = ['frugal-ai/frugal-ai.js', 'frugal-ai/engine.js', 'frugal-ai/ui.js', 'frugal-ai/voice.js', 'frugal-ai/telemetry.js', 'frugal-ai/frugal-ai.css', 'sw.js', 'offline.js'];
  for (const file of files) {
    const urls = (readFileSync(new URL(file, SITE), 'utf8').match(/https?:\/\/[^\s"'`)<\\]+/g) || [])
      .filter(u => !u.startsWith('http://www.w3.org/'));
    assert.deepEqual(urls, [], file);
  }
});
