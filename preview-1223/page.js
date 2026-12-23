(function (w, d) {
  'use strict';
  var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
  var root = d.documentElement, reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = w.matchMedia('(pointer: coarse)').matches;

  /* メニュー */
  var mb = $('.mb'), mn = $('.mn');
  function menu(on) {
    root.classList.toggle('open', on);
    mb.setAttribute('aria-expanded', on ? 'true' : 'false');
    mb.setAttribute('aria-label', on ? 'メニューを閉じる' : 'メニューを開く');
  }
  mb.addEventListener('click', function () { menu(!root.classList.contains('open')); });
  mn.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
  $('.lang select').addEventListener('change', function () {
    if (!this.value) return;
    try { localStorage.setItem('ethica_lang', this.value); } catch (e) {}
    location.href = this.getAttribute('data-base') + this.value;
  });

  /* スクロールに合わせるもの：上のメニューの地・旅の線・下の予約バー */
  var hd = $('.hd'), log = $('.log'), rows = $$('.log li'), dk = $('.dk'), h0 = $('.hero .go'), f0 = $('.fin .go'), lit = -1, tick = 0;
  function seen(el) { var r = el.getBoundingClientRect(); return r.bottom > 60 && r.top < w.innerHeight - 20; }
  function sync() {
    tick = 0;
    hd.classList.toggle('on', w.scrollY > 24);
    dk.classList.toggle('on', !seen(h0) && !seen(f0));
    var r = log.getBoundingClientRect();
    if (r.bottom > -200 && r.top < w.innerHeight + 200) {
      var p = reduce ? 1 : Math.max(0, Math.min(1, (w.innerHeight * 0.66 - r.top) / r.height));
      log.style.setProperty('--p', (Math.max(0, Math.min(1, (p * rows.length - 0.5) / (rows.length - 1))) * 100).toFixed(1) + '%');
      var n = Math.floor(p * rows.length - 0.5);
      if (n !== lit) {
        lit = n;
        rows.forEach(function (li, i) { li.classList.toggle('on', i <= n); li.classList.toggle('now', !reduce && i === n && p < 1); });
      }
    }
  }
  function req() { if (!tick) tick = w.requestAnimationFrame(sync); }
  w.addEventListener('scroll', req, { passive: true });
  w.addEventListener('resize', req);
  sync();

  /* 電話の受付（12:00〜17:00 日本時間）の外は、受付時間を出す */
  var hr = (new Date().getUTCHours() + 9) % 24;
  $('.dk .tel').classList.toggle('shut', hr < 12 || hr >= 17);

  /* 大きな写真：画面に入ったら一度だけ、ゆっくり引く */
  var z = $$('.zoom');
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    z.forEach(function (el) { io.observe(el); });
  } else z.forEach(function (el) { el.classList.add('in'); });

  /* コースの一覧：開くのは1つだけ */
  var rs = $$('.row');
  rs.forEach(function (r) {
    r.addEventListener('toggle', function () { if (r.open) rs.forEach(function (o) { if (o !== r) o.open = false; }); });
  });

  /* 動画：押したときだけ読み込む */
  var pl = $('.pl'), dg = $('dialog'), v = dg && dg.querySelector('video');
  if (pl && dg && dg.showModal) {
    var shut = function () { v.pause(); if (dg.open) dg.close(); };
    pl.addEventListener('click', function () {
      if (!v.src) v.src = v.getAttribute('data-src');
      dg.showModal();
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
    dg.querySelector('button').addEventListener('click', shut);
    dg.addEventListener('click', function (e) { if (e.target === dg) shut(); });
    dg.addEventListener('close', function () { v.pause(); });
  }

  /* 最初の画面の水面：青いレジンの所だけ、触れると揺れる。文字とボタンが出たあとで読み込む */
  var st = $('.stage'), im = st.querySelector('img'), cv = st.querySelector('canvas');
  function water() {
    if (reduce || !w.EthicaRipple || !im.naturalWidth) return;
    try {
      var M = st.getAttribute('data-mask');
      var r = new w.EthicaRipple(cv, im.currentSrc || im.src, {
        ambient: 0, pert: coarse ? 0.06 : 0.03, zoomFrom: 1, zoomTo: 1, pan: 0, panY: 0,
        dpr: 2, lite: coarse, thr: coarse ? 0.015 : 0.03,
        touch: { r: 42, s: 0.2, move: 0.06, echo: true },
        mask: { landscape: M + 'hero_mask.png?v=5', portrait: M + 'hero_mask_m.png?v=5' },
        onLost: function () { st.classList.remove('water'); },
        onBack: function () { st.classList.add('water'); }
      });
      if (!r.ok) return;
      var hint = function () {
        var b = st.getBoundingClientRect(), wide = b.width >= 1000;
        r.drop(b.width * (wide ? 0.8 : 0.6), b.height * (wide ? 0.3 : 0.5), 34, 0.12);
      };
      r.start(function () { st.classList.add('water'); setTimeout(hint, 900); setTimeout(hint, 2300); });
      r.bind($('.hero'));
      if ('IntersectionObserver' in w) {
        new IntersectionObserver(function (es) {
          r.inView = es[es.length - 1].isIntersecting;
          if (r.inView) r.kick();
        }).observe(st);
      }
    } catch (e) {}
  }
  function loadWater() {
    if (reduce) return;
    var s = d.createElement('script');
    s.src = st.getAttribute('data-js');
    s.onload = water;
    d.body.appendChild(s);
  }
  w.addEventListener('load', function () {
    (w.requestIdleCallback || function (f) { setTimeout(f, 600); })(loadWater, { timeout: 2500 });
  });
})(window, document);
