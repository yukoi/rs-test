#!/usr/bin/env node
/* ja.json と vi.json の shape が一致することを検証する。
   一致しなければ exit 1 で抜ける（pre-commit hook 推奨）。 */
const fs = require('fs');
const path = require('path');

const I18N_DIR = path.resolve(__dirname, '../i18n');
const ja = JSON.parse(fs.readFileSync(path.join(I18N_DIR, 'ja.json'), 'utf8'));
const vi = JSON.parse(fs.readFileSync(path.join(I18N_DIR, 'vi.json'), 'utf8'));

function walk(obj, prefix = '') {
  if (obj === null || typeof obj !== 'object') return [];
  if (Array.isArray(obj)) {
    return obj.flatMap((v, i) => walk(v, `${prefix}[${i}]`));
  }
  return Object.entries(obj).flatMap(([k, v]) => {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') return [p, ...walk(v, p)];
    return [p];
  });
}

const jaKeys = new Set(walk(ja));
const viKeys = new Set(walk(vi));
const jaOnly = [...jaKeys].filter(k => !viKeys.has(k));
const viOnly = [...viKeys].filter(k => !jaKeys.has(k));

if (jaOnly.length === 0 && viOnly.length === 0) {
  console.log(`✓ i18n shape OK (ja: ${jaKeys.size} keys, vi: ${viKeys.size} keys, 完全一致)`);
  process.exit(0);
}

console.error('✗ i18n shape mismatch');
if (jaOnly.length) {
  console.error(`  ja にあり vi に無い (${jaOnly.length}):`);
  jaOnly.forEach(k => console.error('    - ' + k));
}
if (viOnly.length) {
  console.error(`  vi にあり ja に無い (${viOnly.length}):`);
  viOnly.forEach(k => console.error('    - ' + k));
}
process.exit(1);
