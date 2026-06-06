// GitHub Pages サブディレクトリ対応: pathname で自動判定
// ローカル (localhost:5555/): SITE_BASE = ''
// GitHub Pages (yukoi.github.io/rs-test/): SITE_BASE = '/rs-test'
window.SITE_BASE = location.pathname.startsWith('/rs-test') ? '/rs-test' : '';

/* サイト構造データ。
   「文言」は i18n/{ja,vi}.json、「構造」（URL/画像/順序/リンク先）はここ。
   この分離で、フレームワーク移行時（Astro 等）にデータをそのまま持っていける。

   命名規則:
     i18nKey         — i18n 辞書の翻訳キー（普通の用途）
     legacyContentKey — 「URL の意味」と「i18n 辞書キー」がズレているサービス用の旧キー
*/
window.SITE_DATA = {
  nav: [
    { key: 'home',    path: '/',                      i18nKey: 'nav.home' },
    { key: 'about',   path: '/about',                 i18nKey: 'nav.about' },
    { key: 'service', path: '/services/cleanService', i18nKey: 'nav.service', hasDropdown: true },
    { key: 'contact', path: '/contact',               i18nKey: 'nav.contact' }
  ],
  services: [
    { key: 'cleanService',      path: '/services/cleanService',      legacyContentKey: 'services.cleanService',      hero: '/images/bg1.jpg' },
    { key: 'workerSupport',     path: '/services/workerSupport',     legacyContentKey: 'services.workerSupport',     hero: '/images/bg1.jpg' },
    { key: 'restaurantSupport', path: '/services/restaurantSupport', legacyContentKey: 'services.restaurantSupport', hero: '/images/services/restaurant/service1.jpg' }
  ],
  homeHero: {
    images: ['/images/bg1.jpg', '/images/bg2.jpg', '/images/bg3.jpg', '/images/bg4.jpg'],
    intervalMs: 5000
  },
  coreMembers: [
    { image: '/images/members/member1.jpg' },
    { image: '/images/members/member2.jpg' }
  ],
  homeServices: [
    { image: '/images/services/bg1.jpg', titleKey: 'home.service1Title', textKey: 'home.service1Text', linkTo: '/services/cleanService' },
    { image: '/images/services/bg2.jpg', titleKey: 'home.service2Title', textKey: 'home.service2Text', linkTo: '/services/workerSupport' }
  ],
  footer: {
    company: 'Royal sky 合同会社',
    locations: [
      { titleKey: 'home.footerTitle1', postalKey: 'contact.addressMain1',   addressKey: 'contact.addressMain2' },
      { titleKey: 'home.footerTitle2', postalKey: 'contact.addressBranch1', addressKey: 'contact.addressBranch2' }
    ],
    social: [
      { type: 'line', url: 'https://line.me/ti/p/3wtM27YyDs', icon: '/images/line.png' }
    ],
    copyright: '© 2024 Royal sky 合同会社. All Rights Reserved.'
  },
  logo: '/images/logo.png',
  cta: {
    titleKey: 'common.contactUs',
    subtitleKey: 'common.contactSubtitle',
    linkTo: '/contact'
  },
  pages: {
    'home':              { path: 'index.html',                              titleKey: 'pages.home.metaTitle',               descKey: 'pages.home.metaDesc' },
    'about':             { path: 'about/index.html',                        titleKey: 'about.pageTitle',                    descKey: 'about.mission.content' },
    'contact':           { path: 'contact/index.html',                      titleKey: 'contact.heroTitle',                  descKey: 'contact.heroSubtitle' },
    'cleanService':      { path: 'services/cleanService/index.html',        titleKey: 'services.cleanService.title',        descKey: 'services.cleanService.desc' },
    'workerSupport':     { path: 'services/workerSupport/index.html',       titleKey: 'services.workerSupport.title',       descKey: 'services.workerSupport.desc1' },
    'restaurantSupport': { path: 'services/restaurantSupport/index.html',   titleKey: 'services.restaurantSupport.title',   descKey: 'services.restaurantSupport.desc' }
  }
};
