/* Home Hero: 4枚スライドショー + テキスト連動。
   依存: window.SITE_DATA, window.i18n
   起動: app.js から window.RS_PAGE_INIT として呼ばれる（home ページのみ） */
window.HomeHero = (function () {
  'use strict';

  var bg1, bg2, titleEl, subEl, sub1El;
  var currentIndex = 0;
  var isActiveFirst = true;
  var intervalId = null;
  var images = [];
  var intervalMs = 5000;

  function setHeroText(index) {
    var hero = window.i18n.dict.home.hero[index];
    if (!hero) return;
    titleEl.textContent = hero.title;
    subEl.textContent = hero.subtitle;
    sub1El.textContent = hero.subtitle1;
  }

  function fadeOutText() {
    [titleEl, subEl, sub1El].forEach(function (el) {
      el.style.transition = 'opacity 0.4s, transform 0.4s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-20px)';
    });
  }

  function fadeInText() {
    [titleEl, subEl, sub1El].forEach(function (el) {
      el.style.transition = 'none';
      el.style.opacity = '0';
      el.style.transform = 'translateY(40px)';
    });
    requestAnimationFrame(function () {
      [titleEl, subEl, sub1El].forEach(function (el) {
        el.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      });
    });
  }

  function tick() {
    fadeOutText();
    setTimeout(function () {
      currentIndex = (currentIndex + 1) % images.length;
      var activeEl = isActiveFirst ? bg1 : bg2;
      var inactiveEl = isActiveFirst ? bg2 : bg1;
      activeEl.style.backgroundImage = 'url("' + images[currentIndex] + '")';
      var nextIndex = (currentIndex + 1) % images.length;
      inactiveEl.style.backgroundImage = 'url("' + images[nextIndex] + '")';
      activeEl.classList.replace('active', 'inactive');
      inactiveEl.classList.replace('inactive', 'active');
      isActiveFirst = !isActiveFirst;
      setHeroText(currentIndex);
      fadeInText();
    }, 500);
  }

  function init() {
    bg1 = document.getElementById('heroBg1');
    bg2 = document.getElementById('heroBg2');
    titleEl = document.getElementById('heroTitle');
    subEl = document.getElementById('heroSubtitle');
    sub1El = document.getElementById('heroSubtitle1');
    if (!bg1 || !bg2 || !titleEl) return;

    var SITE = window.SITE_DATA;
    images = SITE.homeHero.images.slice().map(function(p){ return (window.SITE_BASE||'')+p; });
    intervalMs = SITE.homeHero.intervalMs;

    bg1.style.backgroundImage = 'url("' + images[0] + '")';
    bg2.style.backgroundImage = 'url("' + images[1] + '")';
    setHeroText(0);

    // 言語切替時に現在の hero テキストを再描画
    window.i18n.on(function () { setHeroText(currentIndex); });

    if (intervalId) clearInterval(intervalId);
    intervalId = setInterval(tick, intervalMs);
  }

  return { init: init };
})();
