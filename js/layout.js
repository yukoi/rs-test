/* Layout: header / footer / scroll-top / CTA の共通挿入 + 操作。
   依存: window.SITE_DATA, window.i18n
   公開API:
     layout.init(pageKey)  — HTML body の data-page 属性 or 明示 pageKey を渡す
*/
window.layout = (function () {
  'use strict';

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---- Header / Nav HTML を組み立てる ---- */
  function buildHeader() {
    var SITE = window.SITE_DATA;
    var base = window.SITE_BASE || '';

    var navItemsHtml = SITE.nav.map(function (n) {
      var href = base + n.path;
      if (n.hasDropdown) {
        var dropdownItemsHtml = SITE.services.map(function (s) {
          var sHref = base + s.path;
          var titleKey = s.legacyContentKey + '.title';
          var descKey  = s.legacyContentKey + '.desc';
          return '<a href="' + sHref + '" class="dropdown-item">' +
                   '<h4 data-i18n="' + titleKey + '"></h4>' +
                   '<p data-i18n-html="' + descKey + '"></p>' +
                 '</a>';
        }).join('');
        return '<div class="nav-item has-dropdown" data-nav-item="' + n.key + '">' +
                 '<a href="' + href + '" data-nav-link="' + n.key + '" data-i18n="' + n.i18nKey + '"></a>' +
                 '<div class="dropdown-menu">' + dropdownItemsHtml + '</div>' +
               '</div>';
      }
      return '<div class="nav-item">' +
               '<a href="' + href + '" data-nav-link="' + n.key + '" data-i18n="' + n.i18nKey + '"></a>' +
             '</div>';
    }).join('');

    return '' +
      '<header class="header-visible" id="siteHeader" role="banner">' +
        '<a href="' + base + '/" class="logo" aria-label="Royal Sky - ホーム">' +
          '<img src="' + base + SITE.logo + '" alt="" class="logo-image" />' +
        '</a>' +
        '<button type="button" class="hamburger" id="hamburger" aria-label="メニュー" aria-expanded="false" aria-controls="siteNav">' +
          '<span></span><span></span><span></span>' +
        '</button>' +
        '<nav id="siteNav" aria-label="主要ナビゲーション">' + navItemsHtml + '</nav>' +
        '<div class="language-switcher">' +
          '<div class="lang-dropdown">' +
            '<button type="button" class="lang-current" aria-label="言語切替" aria-haspopup="true">' +
              '<span class="flag" id="currentFlag" aria-hidden="true"></span>' +
            '</button>' +
            '<div class="lang-options" role="menu">' +
              '<button type="button" class="lang-option" data-lang="ja" id="langJa" role="menuitem"><span class="flag" aria-hidden="true">JP</span><span class="lang-name">日本語</span></button>' +
              '<button type="button" class="lang-option" data-lang="vi" id="langVi" role="menuitem"><span class="flag" aria-hidden="true">VN</span><span class="lang-name">Tiếng Việt</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<div class="mobile-overlay" id="mobileOverlay" aria-hidden="true"></div>';
  }

  /* ---- Footer HTML ---- */
  function buildFooter() {
    var SITE = window.SITE_DATA;
    var base = window.SITE_BASE || '';

    var locationsHtml = SITE.footer.locations.map(function (loc) {
      return '<div class="footer-section">' +
               '<h3 data-i18n="' + loc.titleKey + '"></h3>' +
               '<p class="address" data-i18n="' + loc.postalKey + '"></p>' +
               '<p class="address" data-i18n="' + loc.addressKey + '"></p>' +
             '</div>';
    }).join('');

    var socialHtml = SITE.footer.social.map(function (s) {
      return '<a href="' + s.url + '" target="_blank" rel="noopener" class="social-icon ' + s.type + '">' +
               '<img src="' + base + s.icon + '" alt="' + s.type.toUpperCase() + '" width="40" height="40" />' +
             '</a>';
    }).join('');

    return '<footer>' +
             '<div class="footer-content">' +
               '<div class="footer-section">' +
                 '<div class="footer-logo">' +
                   '<div class="logo">Royal Sky</div>' +
                   '<p class="company-name">' + escapeHtml(SITE.footer.company) + '</p>' +
                 '</div>' +
                 '<div class="social-icons">' + socialHtml + '</div>' +
               '</div>' +
               locationsHtml +
             '</div>' +
             '<div class="copyright">' + escapeHtml(SITE.footer.copyright) + '</div>' +
           '</footer>';
  }

  /* ---- 共通 CTA セクション ---- */
  function buildCta() {
    var SITE = window.SITE_DATA;
    var base = window.SITE_BASE || '';
    return '<section class="cta-section">' +
             '<div class="container">' +
               '<div class="cta-content">' +
                 '<h2 data-i18n="' + SITE.cta.titleKey + '"></h2>' +
                 '<p data-i18n="' + SITE.cta.subtitleKey + '"></p>' +
                 '<a href="' + base + SITE.cta.linkTo + '" class="cta-button" data-i18n="' + SITE.cta.titleKey + '"></a>' +
               '</div>' +
             '</div>' +
           '</section>';
  }

  /* ---- Scroll-top button ---- */
  function buildScrollTop() {
    return '<div class="scroll-top" id="scrollTop">↑</div>';
  }

  /* ---- DOM 挿入 ---- */
  function inject() {
    var headerHost = document.getElementById('layout-header');
    var footerHost = document.getElementById('layout-footer');
    var ctaHost    = document.getElementById('layout-cta');     // CTA 不要なページでは省略可

    if (headerHost) headerHost.innerHTML = buildHeader();
    if (footerHost) footerHost.innerHTML = buildFooter();
    if (ctaHost)    ctaHost.innerHTML    = buildCta();

    if (!document.getElementById('scrollTop')) {
      var wrap = document.createElement('div');
      wrap.innerHTML = buildScrollTop();
      document.body.appendChild(wrap.firstChild);
    }
  }

  /* ---- 操作: ハンバーガー / メガメニュー / 言語切替 / current page 判定 ---- */
  var lastScrollTop = 0;

  function bindHeader(pageKey) {
    var hamburger = document.getElementById('hamburger');
    var nav = document.getElementById('siteNav');
    var overlay = document.getElementById('mobileOverlay');
    if (!hamburger || !nav || !overlay) return;

    function closeMenu() {
      hamburger.classList.remove('active');
      hamburger.setAttribute('aria-expanded', 'false');
      nav.classList.remove('active');
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
      nav.querySelectorAll('.has-dropdown.active').forEach(function (el) { el.classList.remove('active'); });
      document.body.style.overflow = '';
    }

    hamburger.addEventListener('click', function () {
      var open = !nav.classList.contains('active');
      hamburger.classList.toggle('active', open);
      hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('active', open);
      overlay.classList.toggle('active', open);
      overlay.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.style.overflow = open ? 'hidden' : '';
    });

    overlay.addEventListener('click', closeMenu);

    nav.addEventListener('click', function (e) {
      var dropdownParent = e.target.closest && e.target.closest('.has-dropdown');
      // モバイルでサービスをタップ → ドロップダウン開閉（href 遷移を抑止）
      if (window.innerWidth <= 768 && dropdownParent && e.target.tagName === 'A' && e.target.parentElement === dropdownParent) {
        e.preventDefault();
        dropdownParent.classList.toggle('active');
        return;
      }
      // 通常リンク → メニュー閉じる
      if (e.target.tagName === 'A' && !dropdownParent) closeMenu();
      if (e.target.tagName === 'A' && dropdownParent && e.target.parentElement !== dropdownParent) closeMenu();
    });

    // 言語切替
    var langJa = document.getElementById('langJa');
    var langVi = document.getElementById('langVi');
    var langDropdown = document.querySelector('.lang-dropdown');
    var langCurrent = document.querySelector('.lang-current');
    function closeLangDropdown() { if (langDropdown) langDropdown.classList.remove('active'); }
    if (langJa) langJa.addEventListener('click', function () { window.i18n.switch('ja'); closeLangDropdown(); });
    if (langVi) langVi.addEventListener('click', function () { window.i18n.switch('vi'); closeLangDropdown(); });
    // lang-current クリックでドロップダウン開閉（タッチ環境向け）
    if (langCurrent && langDropdown) {
      langCurrent.addEventListener('click', function (e) {
        e.stopPropagation();
        langDropdown.classList.toggle('active');
      });
      document.addEventListener('click', function (e) {
        if (!langDropdown.contains(e.target)) closeLangDropdown();
      });
    }

    // current page ハイライト
    if (pageKey) {
      var current = nav.querySelector('a[data-nav-link="' + pageKey + '"]');
      if (current) current.classList.add('router-link-active');
    }

    // ヘッダー隠れ（下スクロール時）
    window.addEventListener('scroll', function () {
      var header = document.getElementById('siteHeader');
      if (!header) return;
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      if (Math.abs(scrollTop - lastScrollTop) > 5) {
        if (scrollTop > lastScrollTop && scrollTop > 100) {
          header.classList.add('header-hidden');
          header.classList.remove('header-visible');
        } else {
          header.classList.remove('header-hidden');
          header.classList.add('header-visible');
        }
        lastScrollTop = scrollTop;
      }
    });
  }

  /* ---- 言語切替時の表示更新（lang-option active / 国旗） ---- */
  function syncLangIndicators() {
    var lang = window.i18n.lang;
    var flag = document.getElementById('currentFlag');
    if (flag) flag.textContent = lang === 'ja' ? '🇯🇵' : '🇻🇳';
    var ja = document.getElementById('langJa');
    var vi = document.getElementById('langVi');
    if (ja) ja.classList.toggle('active', lang === 'ja');
    if (vi) vi.classList.toggle('active', lang === 'vi');
  }

  /* ---- Scroll-top ---- */
  function bindScrollTop() {
    var btn = document.getElementById('scrollTop');
    if (!btn) return;
    window.addEventListener('scroll', function () {
      btn.classList.toggle('show', window.scrollY > 500);
    });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---- Reveal アニメーション（スクロール出現） ---- */
  function bindReveal() {
    if (!('IntersectionObserver' in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) entry.target.classList.add('animate');
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -50px 0px' });
    document.querySelectorAll(
      '.section-title, .about-content p, .team-illustration, .member-card, .service-content, .service-image, ' +
      '.mv-card, .value-card, .timeline-item, .info-grid, .cta-content, ' +
      '.services-intro, .services-offered, .support-manager-card, ' +
      '.cs-card, .service-card, .info-card, .map-wrapper'
    ).forEach(function (el) { observer.observe(el); });
  }

  /* ---- SEO meta: title / description / canonical / OG / lang ---- */
  function ensureMetaTag(selector, attrs) {
    var tag = document.querySelector(selector);
    if (!tag) {
      tag = document.createElement('meta');
      Object.keys(attrs).forEach(function (k) { tag.setAttribute(k, attrs[k]); });
      document.head.appendChild(tag);
    }
    return tag;
  }
  function ensureLinkTag(rel) {
    var tag = document.querySelector('link[rel="' + rel + '"]');
    if (!tag) {
      tag = document.createElement('link');
      tag.setAttribute('rel', rel);
      document.head.appendChild(tag);
    }
    return tag;
  }

  function applyMeta(pageKey) {
    var SITE = window.SITE_DATA;
    var meta = SITE.pages[pageKey];
    if (!meta) return;

    var update = function () {
      var title = window.i18n.get(meta.titleKey) + ' - Royal Sky';
      var desc = window.i18n.get(meta.descKey);
      var url = location.origin + location.pathname;

      document.title = title;

      var d = document.querySelector('meta[name="description"]');
      if (d) d.setAttribute('content', desc);

      // canonical
      ensureLinkTag('canonical').setAttribute('href', url);

      // Open Graph
      ensureMetaTag('meta[property="og:title"]',       { property: 'og:title' }).setAttribute('content', title);
      ensureMetaTag('meta[property="og:description"]', { property: 'og:description' }).setAttribute('content', desc);
      ensureMetaTag('meta[property="og:url"]',         { property: 'og:url' }).setAttribute('content', url);
      ensureMetaTag('meta[property="og:type"]',        { property: 'og:type' }).setAttribute('content', 'website');
      ensureMetaTag('meta[property="og:site_name"]',   { property: 'og:site_name' }).setAttribute('content', 'Royal Sky');
      ensureMetaTag('meta[property="og:locale"]',      { property: 'og:locale' }).setAttribute('content', window.i18n.lang === 'vi' ? 'vi_VN' : 'ja_JP');

      // Twitter Card
      ensureMetaTag('meta[name="twitter:card"]',        { name: 'twitter:card' }).setAttribute('content', 'summary_large_image');
      ensureMetaTag('meta[name="twitter:title"]',       { name: 'twitter:title' }).setAttribute('content', title);
      ensureMetaTag('meta[name="twitter:description"]', { name: 'twitter:description' }).setAttribute('content', desc);
    };
    update();
    window.i18n.on(update);  // 言語切替時にも再適用
  }

  /* ---- Init ---- */
  function init(pageKey) {
    pageKey = pageKey || (document.body && document.body.getAttribute('data-page')) || '';
    inject();
    // HTML を inject した後、改めて i18n を全要素に適用する
    // （i18n.init() 中の最初の apply() は inject 前なので、ヘッダー / フッター / CTA に届かない）
    window.i18n.apply();
    bindHeader(pageKey);
    bindScrollTop();
    bindReveal();
    syncLangIndicators();
    window.i18n.on(syncLangIndicators);
    if (pageKey) applyMeta(pageKey);
  }

  return { init: init };
})();
