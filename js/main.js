(function () {
  'use strict';

  // SP：ハンバーガーメニュー
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('gnav');
  if (menuBtn && nav) {
    var toggle = function (open) {
      document.body.classList.toggle('is-menu-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    };
    menuBtn.addEventListener('click', function () {
      toggle(!document.body.classList.contains('is-menu-open'));
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { toggle(false); });
    });
  }

  // SP：スクロールでヘッダーに背景
  var head = document.querySelector('.fv__head');
  if (head) {
    var onScroll = function () { head.classList.toggle('is-scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 外観の帯：画像を複製して無限ループ
  document.querySelectorAll('[data-loop]').forEach(function (loop) {
    if (reduceMotion) return;
    var track = loop.querySelector('.gaikan__track');
    Array.prototype.slice.call(track.children).forEach(function (img) {
      var clone = img.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
    loop.classList.add('is-loop');
  });

  // スクロールで表示
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var single = [
      '.sec-head', '.tag', '.tokuten', '.steps__ttl', '.about__note',
      '.scene__body', '.life__end',
      '.ptnav', '.tier__head', '.kaden__foot', '.kaden__bridge',
      '.quality__copy', '.quality__end',
      '.slider', '.visit__cta',
      '.info__head', '.last__head', '.last__msg', '.last .btn-gold', '.conds'
    ];
    var groups = [
      ['.steps__list', '.step'],
      ['.features', '.feature'],
      ['.info__list', '.info__row'],
      ['.scene__items', '.kcard'],
      ['.pcards', '.pcard']
    ];
    var targets = [];
    document.querySelectorAll(single.join(',')).forEach(function (el) {
      el.classList.add('reveal');
      targets.push(el);
    });
    groups.forEach(function (g) {
      document.querySelectorAll(g[0]).forEach(function (list) {
        list.querySelectorAll(':scope > ' + g[1]).forEach(function (el, i) {
          el.classList.add('reveal');
          el.style.setProperty('--d', i % 4);
          targets.push(el);
        });
      });
    });
    document.querySelectorAll('.scene__photo, .quality__photo').forEach(function (el) {
      el.classList.add('reveal-img');
      targets.push(el);
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-inview');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  // 見学できる家：スライダー（矢印・ドット）
  document.querySelectorAll('[data-slider]').forEach(function (slider) {
    var track = slider.querySelector('.slider__track');
    var items = track.children;
    var dots = slider.parentNode.querySelectorAll('.slider__dot');
    var current = function () {
      var x = track.scrollLeft, best = 0, min = Infinity;
      for (var i = 0; i < items.length; i++) {
        var d = Math.abs(items[i].offsetLeft - items[0].offsetLeft - x);
        if (d < min) { min = d; best = i; }
      }
      return best;
    };
    var goTo = function (i) {
      i = Math.max(0, Math.min(items.length - 1, i));
      track.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: 'smooth' });
    };
    slider.querySelector('.slider__arrow--prev').addEventListener('click', function () { goTo(current() - 1); });
    slider.querySelector('.slider__arrow--next').addEventListener('click', function () { goTo(current() + 1); });
    dots.forEach(function (dot, i) { dot.addEventListener('click', function () { goTo(i); }); });
    var timer;
    track.addEventListener('scroll', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var c = current();
        // 末尾まで来たら最後のドットを点灯
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) c = items.length - 1;
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === c); });
      }, 60);
    }, { passive: true });
  });
})();
