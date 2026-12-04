// Construit musee-2046/frugal-ai/site_index.json à partir du catalogue du musée (faits et sources
// français) et de tools/assistant_docs.mjs (autres langues, orientation).
// Usage : node tools/build_assistant.mjs  ·  --check vérifie sans écrire.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { loadCatalogue, SITE } from './catalogue.mjs';
import { PIECES, GUIDES, FICTION, LABELS } from './assistant_docs.mjs';

const LANGS = ['fr', 'ar', 'en', 'has'];
const OUT = new URL('frugal-ai/site_index.json', SITE);

function pieceSection(piece, catalogue) {
  const doc = PIECES[piece.id];
  if (!doc) throw new Error(`Pièce sans fiche d'assistant : ${piece.id} (tools/assistant_docs.mjs).`);
  const fiction = catalogue.isFuture(piece);
  const body = {
    fr: [piece.accroche, piece.texte, `${fiction ? LABELS.facts.fr : ''} ${piece.faits.join(' ')}`.trim()].join(' '),
    ar: (catalogue.audio.transcripts[piece.id + '-ar'] || '').replace(/^[^.]*\.\s*/, ''),
    en: doc.en,
    has: doc.has
  };
  const nuance = { fr: piece.nuance, ...doc.nuance };
  const imagined = fiction ? { fr: piece.imagine, ...doc.imagined } : null;
  const content = {};
  for (const l of LANGS) {
    content[l] = [
      fiction ? FICTION[l] : '',
      body[l],
      imagined ? `${LABELS.imagined[l]} ${imagined[l]}` : '',
      `${LABELS.limit[l]} ${nuance[l]}`
    ].filter(Boolean).join(' ');
    if (!body[l] || !nuance[l]) throw new Error(`Texte « ${l} » manquant pour ${piece.id}.`);
  }
  return {
    id: piece.id,
    title: { fr: piece.titre, ...doc.title },
    content,
    keywords: doc.keywords,
    route: '#fa/' + piece.id,
    origin: `${piece.code} · app.js`,
    fiction,
    links: piece.sources.map(s => ({ label: s.titre, publisher: s.editeur, url: s.url })),
    caution: piece.review ? { fr: piece.review, ...doc.caution } : null,
    action: { type: 'fiche', target: piece.id }
  };
}

export function buildIndex() {
  // app.js n'attache les sources et la part imaginée aux pièces qu'après le catalogue : on les relit ici.
  const catalogue = loadCatalogue();
  const sourcesScope = { window: {} };
  new Function('window', readFileSync(new URL('sources.js', SITE), 'utf8'))(sourcesScope.window);
  const app = readFileSync(new URL('app.js', SITE), 'utf8').replace(/\r\n/g, '\n');
  const imagine = new Function('return ' + app.match(/var IMAGINE = (\{[\s\S]*?\n {2}\});/)[1])();
  const pieces = catalogue.pieces.map(p => pieceSection({
    ...p,
    sources: sourcesScope.window.MUSEE_SOURCES.get(p.id),
    review: sourcesScope.window.MUSEE_SOURCES.review(p.id),
    imagine: imagine[p.id] || ''
  }, catalogue));
  const guides = GUIDES.map(g => ({
    id: g.id, title: g.title, content: g.content, keywords: g.keywords,
    route: '#fa/' + g.id, origin: 'guide du musée', links: [], caution: null, action: g.action
  }));
  return JSON.stringify({ version: 2, sections: [...pieces, ...guides] }, null, 1) + '\n';
}

if (process.argv[1]?.endsWith('build_assistant.mjs')) {
  const json = buildIndex();
  if (process.argv.includes('--check')) {
    const same = existsSync(OUT) && readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') === json;
    console.log(same ? 'Index synchronisé.' : 'DÉSYNCHRONISÉ : lancez node tools/build_assistant.mjs');
    process.exit(same ? 0 : 1);
  }
  writeFileSync(OUT, json);
  console.log(`site_index.json : ${JSON.parse(json).sections.length} fiches, ${(Buffer.byteLength(json) / 1024).toFixed(1)} Ko.`);
}
