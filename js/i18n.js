/* i18n: 辞書読み込み + data-i18n 描画 + 言語切替 + localStorage 永続化。
   依存: window.I18N_JA / window.I18N_VI（HTML 側で <script src="i18n/{ja,vi}.json"> ではなく
   fetch() で読み込んで window に置く）。
   公開API:
     i18n.init()             — 起動時 1 回呼ぶ
     i18n.apply()            — 全 [data-i18n] / [data-i18n-html] を再描画
     i18n.switch(lang)       — 'ja' | 'vi' に切替（localStorage 保存）
     i18n.get(key)           — 1 key を取得（layout.js / home-hero.js 等から）
     i18n.lang               — 現在の言語コード
     i18n.dict               — 現在の辞書オブジェクト
*/
window.i18n = (function () {
  'use strict';

  var STORAGE_KEY = 'preferred-lang';
  var current = 'ja';
  var dicts = { ja: null, vi: null };
  var loaded = false;
  var listeners = [];

  // 永続化済みの言語を復元
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'ja' || saved === 'vi') current = saved;
  } catch (_) {}

  function resolve(obj, p) {
    return p.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }

  function get(key) {
    if (!dicts[current]) return '';
    var v = resolve(dicts[current], key);
    return v == null ? '' : v;
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function apply() {
    if (!dicts[current]) return;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = get(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      // 改行のみ <br> に変換、それ以外はエスケープ
      el.innerHTML = escapeHtml(get(el.getAttribute('data-i18n-html'))).replace(/\n/g, '<br>');
    });
    document.documentElement.lang = current;
    // 各モジュール（layout.js / home-hero.js）が再描画する用
    listeners.forEach(function (fn) { try { fn(current); } catch (e) { console.error(e); } });
  }

  function on(fn) { listeners.push(fn); }

  function switchLang(lang) {
    if (lang !== 'ja' && lang !== 'vi') return;
    current = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (_) {}
    apply();
  }

  function loadDict(lang) {
    return fetch((window.SITE_BASE||'') + '/i18n/' + lang + '.json', { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('i18n fetch failed: ' + lang);
        return r.json();
      })
      .then(function (d) { dicts[lang] = d; });
  }

  function init() {
    if (loaded) return Promise.resolve();
    return Promise.all([loadDict('ja'), loadDict('vi')]).then(function () {
      loaded = true;
      apply();
    });
  }

  return {
    init: init,
    apply: apply,
    switch: switchLang,
    get: get,
    on: on,
    get lang() { return current; },
    get dict() { return dicts[current]; }
  };
})();
