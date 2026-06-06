#!/usr/bin/env node
/* サイト構造の整合性を検証する（strict 版）。
   検証項目:
     1. site-data.js が参照する i18n キーが ja/vi 両方に存在し空文字でない
     2. site-data.js が参照する画像パスが実在（ルート絶対パス /... 形式）
     3. site-data.js pages のキーに対応する HTML が実在（strict・Phase 2 以降必須）
     4. 各 HTML が data-i18n / data-i18n-html で参照するキーが i18n に存在
     5. 各 HTML に <title> と <meta name="description"> が存在
     6. 各 HTML 内の href / src / inline url() が実在（ルート絶対パス / 外部URLを許容）
   一つでも不一致なら exit 1。

   コマンドラインオプション:
     --no-strict-pages  pages のキーに対応する HTML 不在を許容（Phase 1 専用）。
*/
const fs = require('fs');
const path = require('path');

const NO_STRICT_PAGES = process.argv.includes('--no-strict-pages');
const ROOT = path.resolve(__dirname, '..');
const ja = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n/ja.json'), 'utf8'));
const vi = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n/vi.json'), 'utf8'));

// ---- site-data.js を読む（window.SITE_DATA = {...} を eval して取得） ----
const siteDataRaw = fs.readFileSync(path.join(ROOT, 'js/site-data.js'), 'utf8');
const sandbox = {};
new Function('window', siteDataRaw)(sandbox);
const SITE = sandbox.SITE_DATA;
if (!SITE) {
  console.error('✗ site-data.js から SITE_DATA を取得できません');
  process.exit(1);
}

function resolve(obj, p) {
  return p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

const errors = [];

// ============================================================
// 1. site-data.js が参照する i18n key が ja/vi に存在し非空
// ============================================================
function checkI18nKey(keyPath, where) {
  const jaVal = resolve(ja, keyPath);
  const viVal = resolve(vi, keyPath);
  if (jaVal === undefined) errors.push(`[i18n] ja key 不在: ${keyPath} (${where})`);
  else if (typeof jaVal === 'string' && jaVal.trim() === '') errors.push(`[i18n] ja 空文字: ${keyPath} (${where})`);
  if (viVal === undefined) errors.push(`[i18n] vi key 不在: ${keyPath} (${where})`);
  else if (typeof viVal === 'string' && viVal.trim() === '') errors.push(`[i18n] vi 空文字: ${keyPath} (${where})`);
}

SITE.nav.forEach(n => checkI18nKey(n.i18nKey, `nav.${n.key}`));
SITE.services.forEach(s => {
  checkI18nKey(s.legacyContentKey + '.title', `services.${s.key}`);
  checkI18nKey(s.legacyContentKey + '.desc',  `services.${s.key}`);
});
SITE.footer.locations.forEach((l, i) => {
  checkI18nKey(l.titleKey,   `footer.locations[${i}]`);
  checkI18nKey(l.postalKey,  `footer.locations[${i}]`);
  checkI18nKey(l.addressKey, `footer.locations[${i}]`);
});
SITE.homeServices.forEach((s, i) => {
  checkI18nKey(s.titleKey, `homeServices[${i}]`);
  checkI18nKey(s.textKey,  `homeServices[${i}]`);
});
checkI18nKey(SITE.cta.titleKey,    'cta');
checkI18nKey(SITE.cta.subtitleKey, 'cta');
Object.entries(SITE.pages).forEach(([page, meta]) => {
  checkI18nKey(meta.titleKey, `pages.${page}`);
  checkI18nKey(meta.descKey,  `pages.${page}`);
});

// ============================================================
// 2. site-data.js が参照する画像パスが実在（ルート絶対パス /... 形式）
// ============================================================
function checkImage(p, where) {
  if (!p) return;
  if (/^https?:\/\//.test(p)) return; // 外部URLは許容
  // ルート絶対パス（/で始まる）を ROOT から解決
  const full = /^\//.test(p) ? path.join(ROOT, p) : path.join(ROOT, p);
  if (!fs.existsSync(full)) errors.push(`[asset] 画像不在: ${p} (${where})`);
}
SITE.homeHero.images.forEach((p, i) => checkImage(p, `homeHero.images[${i}]`));
SITE.coreMembers.forEach((m, i) => checkImage(m.image, `coreMembers[${i}]`));
SITE.homeServices.forEach((s, i) => checkImage(s.image, `homeServices[${i}]`));
SITE.services.forEach(s => checkImage(s.hero, `services.${s.key}.hero`));
SITE.footer.social.forEach((s, i) => checkImage(s.icon, `footer.social[${i}]`));
checkImage(SITE.logo, 'logo');

// ============================================================
// 3. pages の各エントリの path が実在（strict）
// ============================================================
const missingHtml = Object.entries(SITE.pages)
  .filter(([_, meta]) => !fs.existsSync(path.join(ROOT, meta.path)));
if (missingHtml.length > 0 && !NO_STRICT_PAGES) {
  missingHtml.forEach(([key, meta]) => errors.push(`[pages] HTML 不在: ${meta.path}（site-data.js pages.${key} で参照）`));
}

// ============================================================
// 4-6. 各 HTML を読んで data-i18n / href / src / title / meta を検証
// ============================================================
function collectHtml(dir) {
  const result = [];
  if (!fs.existsSync(dir)) return result;
  fs.readdirSync(dir, { withFileTypes: true }).forEach(ent => {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === 'node_modules' || ent.name.startsWith('.')) return;
      result.push(...collectHtml(full));
    } else if (ent.name.endsWith('.html')) {
      result.push(full);
    }
  });
  return result;
}
const htmlFiles = collectHtml(ROOT);

htmlFiles.forEach(full => {
  const rel = path.relative(ROOT, full);
  const dir = path.dirname(full);
  const content = fs.readFileSync(full, 'utf8');

  // 4. data-i18n / data-i18n-html のキー検証
  [...content.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)].forEach(m => {
    const key = m[1];
    if (resolve(ja, key) === undefined) errors.push(`[i18n] data-i18n ja key 不在: ${key} in ${rel}`);
    if (resolve(vi, key) === undefined) errors.push(`[i18n] data-i18n vi key 不在: ${key} in ${rel}`);
  });

  // 5. <title> と <meta name="description">
  if (!/<title>/.test(content)) errors.push(`[meta] <title> 無し: ${rel}`);
  if (!/<meta\s+name="description"/.test(content)) errors.push(`[meta] <meta name="description"> 無し: ${rel}`);

  // 6. href / src / inline url() の検証
  function checkAsset(asset, attr) {
    if (!asset) return;
    if (/^(https?:|mailto:|tel:|#|javascript:|data:)/i.test(asset)) return; // 外部/特殊スキーマは許容
    const assetClean = asset.split('?')[0].split('#')[0];
    // ルート絶対パス（/で始まる）→ ROOT から解決
    if (/^\//.test(assetClean)) {
      const resolvedPath = path.join(ROOT, assetClean);
      if (!fs.existsSync(resolvedPath)) errors.push(`[asset] 不在: ${attr}="${asset}" in ${rel}`);
      return;
    }
    const resolvedPath = path.join(dir, assetClean);
    if (!fs.existsSync(resolvedPath)) errors.push(`[asset] 不在: ${attr}="${asset}" in ${rel}`);
  }

  [...content.matchAll(/\bhref="([^"]+)"/g)].forEach(m => checkAsset(m[1], 'href'));
  [...content.matchAll(/\bsrc="([^"]+)"/g)].forEach(m => checkAsset(m[1], 'src'));
  // inline style url(...) は文字列のみ簡易チェック
  [...content.matchAll(/url\(['"]?([^)'"]+)['"]?\)/g)].forEach(m => {
    if (/^(https?:|data:)/i.test(m[1])) return;
    checkAsset(m[1], 'url()');
  });
});

// ============================================================
// 結果
// ============================================================
if (errors.length === 0) {
  const note = NO_STRICT_PAGES ? ' (--no-strict-pages)' : '';
  console.log(`✓ site check OK (services: ${SITE.services.length}, nav: ${SITE.nav.length}, html files: ${htmlFiles.length}, pages: ${Object.keys(SITE.pages).length})${note}`);
  process.exit(0);
}
console.error(`✗ site check FAILED (${errors.length} 件)`);
errors.forEach(e => console.error('  - ' + e));
process.exit(1);
