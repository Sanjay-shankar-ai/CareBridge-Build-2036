#!/usr/bin/env node
// Automated quality & tone gate for CareBridge launch film.
// 1. Verifies ZERO forbidden words appear anywhere in narration, captions, or UI copy.
// 2. Verifies ZERO font sizes under 28px exist across all scenes and UI components.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '../src');

const FORBIDDEN = [
  'english',
  'give up',
  'abandon',
  'stalled',
  'struggle',
  "can't",
  'can’t',
  'low-literacy',
  'helpless',
  'burden',
  'hurdles',
  'drop-off',
];

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (/\.(jsx|mjs|js|json)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = collectFiles(SRC_DIR);
const wordHits = [];
const fontHits = [];

for (const file of files) {
  const rel = path.relative(SRC_DIR, file);
  const raw = fs.readFileSync(file, 'utf8');

  // Strip JS comments before checking copy/code
  const cleaned = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const lower = cleaned.toLowerCase();

  for (const term of FORBIDDEN) {
    const idx = lower.indexOf(term);
    if (idx !== -1) {
      const snippet = cleaned.slice(Math.max(0, idx - 35), Math.min(cleaned.length, idx + 45)).replace(/\s+/g, ' ');
      wordHits.push({ rel, term, snippet });
    }
  }

  // Check every literal fontSize: N across scenes & components
  if (rel.startsWith('scenes') || rel.startsWith('components')) {
    const regex = /fontSize\s*:\s*(\d+(?:\.\d+)?)\b/g;
    let m;
    while ((m = regex.exec(cleaned)) !== null) {
      const size = Number(m[1]);
      if (size < 28) {
        fontHits.push({ rel, size });
      }
    }
  }
}

console.log(`\nAudited ${files.length} source/manifest files in demo-video/src/`);

if (wordHits.length === 0) {
  console.log('  [PASS] Zero forbidden words found in narration, captions, or UI text.');
} else {
  console.error('  [FAIL] Forbidden words detected:');
  for (const h of wordHits) {
    console.error(`    - "${h.term}" in ${h.rel}: ...${h.snippet}...`);
  }
}

if (fontHits.length === 0) {
  console.log('  [PASS] All literal UI/caption font sizes are >= 28px.');
} else {
  console.error('  [FAIL] Sub-28px font sizes detected:');
  for (const h of fontHits) {
    console.error(`    - fontSize: ${h.size} in ${h.rel}`);
  }
}

if (wordHits.length > 0 || fontHits.length > 0) {
  process.exit(1);
}
console.log('');
