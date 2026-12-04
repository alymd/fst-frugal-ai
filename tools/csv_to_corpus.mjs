#!/usr/bin/env node
/**
 * Convertit d1.csv (english, hassaniya-ar, hassaniya-en) en hassaniya_corpus.json
 * au format compact [[en, ar, lat], ...].
 *
 * Usage : node tools/csv_to_corpus.mjs [entrée.csv] [sortie.json]
 * Par défaut : tools/d1.csv -> musee-2046/frugal-ai/hassaniya_corpus.json
 *
 * Aucune dépendance : parseur CSV RFC 4180 (guillemets, virgules et "" échappés).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const input = resolve(process.argv[2] ?? resolve(here, 'd1.csv'));
const output = resolve(process.argv[3] ?? resolve(here, '../musee-2046/frugal-ai/hassaniya_corpus.json'));

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

const raw = readFileSync(input, 'utf8').replace(/^﻿/, '');
const [header, ...body] = parseCsv(raw);
const col = (name) => {
  const idx = header.findIndex((h) => clean(h).toLowerCase() === name);
  if (idx < 0) throw new Error(`Colonne manquante : ${name}`);
  return idx;
};
const iEn = col('english');
const iAr = col('hassaniya-ar');
const iLat = col('hassaniya-en');

const seen = new Set();
const corpus = [];
let skippedEmpty = 0;
let skippedDup = 0;
for (const r of body) {
  const en = clean(r[iEn]);
  const ar = clean(r[iAr]);
  const lat = clean(r[iLat]);
  if (!en || !ar) { skippedEmpty++; continue; }
  const key = `${en.toLowerCase()}|${ar}`;
  if (seen.has(key)) { skippedDup++; continue; }
  seen.add(key);
  corpus.push([en, ar, lat]);
}

const json = JSON.stringify(corpus);
writeFileSync(output, json);
const bytes = Buffer.byteLength(json);
const gz = gzipSync(json, { level: 9 }).length;
console.log(
  `Lignes lues : ${body.length} | gardées : ${corpus.length} | vides : ${skippedEmpty} | doublons : ${skippedDup}\n` +
  `Sortie : ${output}\nTaille : ${(bytes / 1024).toFixed(1)} Ko brut, ${(gz / 1024).toFixed(1)} Ko gzip`
);
