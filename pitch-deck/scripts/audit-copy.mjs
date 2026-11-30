import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const slidesDir = path.resolve(__dirname, '..', 'src', 'slides');
const compsDir = path.resolve(__dirname, '..', 'src', 'components');

const BANNED_PATTERNS = [
  /\benglish\s+barrier\b/i,
  /\bno\s+english\b/i,
  /\benglish\s+required\b/i,
  /\bgive\s+up\b/i,
  /\bgives\s+up\b/i,
  /\bgiving\s+up\b/i,
  /\babandon(?:ed|s|ing)?\b/i,
  /\bstalled\b/i,
  /\bstruggl(?:e|es|ing|ed)\b/i,
  /\bcan't\b/i,
  /\bcannot\b/i,
  /\bhelpless\b/i,
  /\bburden\b/i,
  /\blow[- ]literacy\b/i,
  /\billiterate\b/i,
];

function collectFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.jsx') || f.endsWith('.js'))
    .sort()
    .map((f) => path.join(dir, f));
}

const files = [...collectFiles(slidesDir), ...collectFiles(compsDir)];
let violations = 0;
const placeholders = [];

for (const file of files) {
  const base = path.basename(file);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    for (const pattern of BANNED_PATTERNS) {
      if (pattern.test(line)) {
        console.error(
          `[audit-copy] BANNED WORD in ${base}:${idx + 1} -> ${pattern}: ${line.trim()}`
        );
        violations += 1;
      }
    }

    // Collect bracketed content placeholders like [Name 1], [number + source], [email]
    if (base.startsWith('Slide')) {
      const matches = line.match(/\[[A-Za-z][^\]\n]{1,70}\]/g);
      if (matches) {
        for (const m of matches) {
          if (!/^\[(data-|aria-)/i.test(m)) {
            placeholders.push({ file: base, placeholder: m });
          }
        }
      }
    }
  });
}

if (violations > 0) {
  console.error(`[audit-copy] FAILED with ${violations} tone violation(s).`);
  process.exit(1);
}

console.log(`[audit-copy] PASSED (${files.length} files checked, 0 banned terms).`);
if (placeholders.length) {
  console.log('[audit-copy] Placeholders detected:');
  for (const p of placeholders) {
    console.log(`  - ${p.file}: ${p.placeholder}`);
  }
}
