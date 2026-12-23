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

  // 100万ポイント：画面に入ったら 0 → 100 にカウントアップ
  var countEl = document.querySelector('.tokuten__num span');
  if (countEl && !reduceMotion && 'IntersectionObserver' in window) {
    var goal = parseInt(countEl.textContent, 10);
    countEl.style.display = 'inline-block';
    // 数字が変わっても幅がぶれないよう、フォント読み込み後の最終幅で固定
    var fixWidth = function () {
      var t = countEl.textContent;
      countEl.style.minWidth = '';
      countEl.textContent = goal;
      countEl.style.minWidth = countEl.getBoundingClientRect().width + 'px';
      countEl.textContent = t;
    };
    fixWidth();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fixWidth);
    window.addEventListener('resize', fixWidth);
    countEl.textContent = '0';
    var countIo = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      countIo.disconnect();
      var start = null, dur = 1400;
      var step = function (t) {
        if (start === null) start = t;
        var p = Math.min((t - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        countEl.textContent = Math.round(goal * eased);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      // 描画が止まる環境（非表示タブなど）でも、最後は必ず目標値で終える
      setTimeout(function () { start = -Infinity; countEl.textContent = goal; }, dur + 200);
    }, { threshold: 0.6 });
    countIo.observe(countEl);
  }

  // ポイント一覧から移動した段に、金の線で合図
  document.querySelectorAll('.ptnav a').forEach(function (a) {
    a.addEventListener('click', function () {
      var tier = document.querySelector(a.getAttribute('href'));
      if (!tier) return;
      var done = false;
      var mark = function () {
        if (done) return;
        done = true;
        window.removeEventListener('scrollend', mark);
        tier.classList.remove('is-arrived');
        void tier.offsetWidth; // 連続で押したときもアニメーションをやり直す
        tier.classList.add('is-arrived');
      };
      if ('onscrollend' in window) window.addEventListener('scrollend', mark);
      setTimeout(mark, 'onscrollend' in window ? 1500 : 700);
    });
  });

  // 見学できる家：スライダー（自動送り・矢印・ドット・ドラッグ／スワイプ）
  document.querySelectorAll('[data-slider]').forEach(function (slider) {
    var track = slider.querySelector('.slider__track');
    var items = track.children;
    var dots = slider.parentNode.querySelectorAll('.slider__dot');
    var INTERVAL = 4500;

    var atEnd = function () { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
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
    // 最後まで来たら先頭へ、先頭で戻ると最後へ
    var next = function () { if (atEnd()) goTo(0); else goTo(current() + 1); };
    var prev = function () { if (track.scrollLeft <= 4) goTo(items.length - 1); else goTo(current() - 1); };

    // 自動送り：画面に見えていて、操作中でないときだけ動かす
    var autoTimer = null, inView = false, hovering = false, focused = false, dragging = false, touchHold = false;
    var canPlay = function () {
      return !reduceMotion && inView && !hovering && !focused && !dragging && !touchHold && !document.hidden;
    };
    var stop = function () { clearInterval(autoTimer); autoTimer = null; };
    var play = function () {
      stop();
      if (canPlay()) autoTimer = setInterval(next, INTERVAL);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        play();
      }, { threshold: 0.4 }).observe(slider);
    }
    document.addEventListener('visibilitychange', play);
    slider.addEventListener('mouseenter', function () { hovering = true; play(); });
    slider.addEventListener('mouseleave', function () { hovering = false; play(); });
    slider.addEventListener('focusin', function () { focused = true; play(); });
    slider.addEventListener('focusout', function () { focused = false; play(); });
    var touchTimer;
    track.addEventListener('touchstart', function () { touchHold = true; clearTimeout(touchTimer); play(); }, { passive: true });
    track.addEventListener('touchend', function () {
      // 指を離してから少し待って自動送りを再開
      clearTimeout(touchTimer);
      touchTimer = setTimeout(function () { touchHold = false; play(); }, INTERVAL);
    }, { passive: true });

    // 矢印・ドット
    slider.querySelector('.slider__arrow--prev').addEventListener('click', function () { prev(); play(); });
    slider.querySelector('.slider__arrow--next').addEventListener('click', function () { next(); play(); });
    dots.forEach(function (dot, i) { dot.addEventListener('click', function () { goTo(i); play(); }); });

    // PC：マウスでつかんで動かす
    var startX = 0, startLeft = 0, moved = false;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true; moved = false;
      startX = e.clientX; startLeft = track.scrollLeft;
      track.classList.add('is-dragging');
      track.setPointerCapture(e.pointerId);
      play();
    });
    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 3) moved = true;
      track.scrollLeft = startLeft - dx;
    });
    var endDrag = function (e) {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('is-dragging');
      if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
      // 動かした向きに1枚分スナップ
      var dx = e.clientX - startX, c = current();
      if (dx < -40 && items[c].offsetLeft - items[0].offsetLeft < track.scrollLeft) c++;
      else if (dx > 40 && items[c].offsetLeft - items[0].offsetLeft > track.scrollLeft) c--;
      goTo(c);
      play();
    };
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    // ドラッグ後のクリックや画像のドラッグを止める
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // ドットの表示を同期
    var timer;
    track.addEventListener('scroll', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var c = current();
        // 末尾まで来たら最後のドットを点灯
        if (atEnd()) c = items.length - 1;
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === c); });
      }, 60);
    }, { passive: true });
  });
})();
