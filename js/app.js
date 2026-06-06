/* エントリポイント。各 HTML から最後に読み込む。
   依存順序: site-data.js → i18n.js → layout.js → home-hero.js（home のみ） → app.js
   起動順序: i18n.init() → layout.init(pageKey) → ページ別フック（home-hero など）
*/
document.addEventListener('DOMContentLoaded', function () {
  window.i18n.init()
    .then(function () {
      window.layout.init();
      // ページ別フック（home の Hero スライドショー等）は各ページで window.RS_PAGE_INIT に登録
      if (typeof window.RS_PAGE_INIT === 'function') {
        try { window.RS_PAGE_INIT(); } catch (e) { console.error('RS_PAGE_INIT error:', e); }
      }
    })
    .catch(function (err) {
      console.error('i18n init failed:', err);
      // fallback: i18n 失敗してもレイアウトは出す
      window.layout.init();
    });
});
