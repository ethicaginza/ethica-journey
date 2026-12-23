(function (w, d) {
  'use strict';
  var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
  var root = d.documentElement, reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = w.matchMedia('(pointer: coarse)').matches;
  var IO = 'IntersectionObserver' in w, q = location.search;
  if (/[?&]still=1/.test(q)) root.classList.add('still');
  w.__ethica = 1; root.classList.add('js');

  /* メニュー */
  var mb = $('.mb'), mn = $('.mn');
  function menu(on) {
    root.classList.toggle('open', on);
    mb.setAttribute('aria-expanded', on ? 'true' : 'false');
    mb.setAttribute('aria-label', mb.getAttribute(on ? 'data-close' : 'data-open'));
  }
  mb.addEventListener('click', function () { menu(!root.classList.contains('open')); });
  mn.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
  $('.lang select').addEventListener('change', function () {
    if (!this.value) return;
    try { localStorage.setItem('ethica_lang', this.value); } catch (e) {}
    location.href = this.value;
  });

  /* 文字の出方：ゆっくり送るときは、画面に少し入った所でふわっと出す。
     速く送るときは、次に画面へ入る位置を先読みして早めに出し始め、出る時間も短くする */
  var wait = reduce || root.classList.contains('still') ? [] : $$('.rise'), ly = w.scrollY, lt = 0, sp = 0;
  function reveal(now) {
    var y = w.scrollY, dt = now - lt;
    /* 一度に大きく動いたとき（目次から飛ぶ・表示が追いつかない速さ）も、速い動きとして扱う */
    if (lt && dt > 0 && dt < 200) sp = sp * 0.4 + (y - ly) / dt * 0.6; else sp = 0;
    if (Math.abs(y - ly) > w.innerHeight * 0.4) sp = y > ly ? 4 : -4;
    ly = y; lt = now;
    if (!wait.length) return;
    var vh = w.innerHeight, v = Math.abs(sp), edge = vh - Math.min(56, vh * 0.08) + Math.max(0, v - 0.9) * 280;
    wait = wait.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top > edge) return true;
      el.style.setProperty('--rt', v > 2.2 || (v > 0.4 && r.top < vh * 0.5) ? '.18s' : v > 1.2 ? '.36s' : '.65s');
      el.classList.add('in');
      return false;
    });
  }

  /* スクロールに合わせるもの：上のメニューの地・時代の図の線・下の予約バー */
  var hd = $('.hd'), log = $('.log'), rows = $$('.log li'), dk = $('.dk'), h0 = $('.hero .go'), f0 = $('.fin .go'), lit = -1, tick = 0, rest = 0;
  function seen(el) { var r = el.getBoundingClientRect(); return r.bottom > 60 && r.top < w.innerHeight - 20; }
  function sync(now) {
    tick = 0;
    reveal(now || performance.now());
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
  function req() {
    if (!tick) tick = w.requestAnimationFrame(sync);
    clearTimeout(rest); rest = setTimeout(function () { if (!tick) tick = w.requestAnimationFrame(sync); }, 120);
  }
  w.addEventListener('scroll', req, { passive: true });
  w.addEventListener('resize', req);
  w.addEventListener('load', req);
  sync();

  /* 電話の受付（12:00〜17:00 日本時間）の外は、受付時間を出す */
  var hr = (new Date().getUTCHours() + 9) % 24;
  $('.dk .tel').classList.toggle('shut', hr < 12 || hr >= 17);

  /* 店内の写真とスプーンの写真は、見えている間ゆっくり寄る（画面から出たら元に戻す） */
  function watch(el, inn, out, th) {
    if (!IO) { inn(el); return; }
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      if (e.intersectionRatio >= th) inn(el); else if (!e.isIntersecting && out) out(el);
    }, { threshold: [0, th] }).observe(el);
  }
  var addIn = function (el) { el.classList.add('in'); }, delIn = function (el) { el.classList.remove('in'); };
  $$('.zoom').forEach(function (el) { watch(el, addIn, delIn, 0.3); });
  $$('.spoon').forEach(function (el) { watch(el, addIn, delIn, 0.3); });

  /* コースの一覧：開くのは1つだけ */
  var rs = $$('.row');
  rs.forEach(function (r) {
    r.addEventListener('toggle', function () { if (r.open) rs.forEach(function (o) { if (o !== r) o.open = false; }); });
  });

  /* 背景の動画：近づいたら読み込み、見えている間だけ動かす */
  $$('video[data-bg]').forEach(function (v) {
    if (reduce || !IO) return;
    var on = false, small = w.matchMedia('(max-aspect-ratio: 4/5)').matches;
    var go = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    v.muted = true;
    w.addEventListener('load', function () {
      new IntersectionObserver(function (es) {
        on = es[es.length - 1].isIntersecting;
        if (on && !v.src) v.src = v.getAttribute(small ? 'data-src-m' : 'data-src');
        if (on) go(); else if (v.src) v.pause();
      }, { rootMargin: '40px 0px' }).observe(v.closest('[data-vbox]') || v);
    });
    /* 最後の節の静止画は、近づいてから読む */
    var ps = v.getAttribute('data-poster');
    if (ps) new IntersectionObserver(function (es, o) { if (es[es.length - 1].isIntersecting) { v.poster = ps; o.disconnect(); } }, { rootMargin: '1200px 0px' }).observe(v);
    d.addEventListener('visibilitychange', function () { if (!d.hidden && on) go(); });
  });

  /* シェフのインタビュー：画面に入ったら、音なしで自動再生。音声ボタンを押すと、最初から音ありで流れる。
     自動再生が止められている端末（省電力モードなど）では、再生ボタンを出す */
  var fm = $('.film');
  if (fm) {
    var v = fm.querySelector('video'), sb = fm.querySelector('.snd'), tp = fm.querySelector('.tapv'), vis = false, hold = reduce, first = true, ht = 0;
    var get = function () { if (!v.src) { v.src = v.getAttribute('data-src'); v.load(); } };
    var play = function () {
      get();
      var p = v.play();
      if (p && p.then) p.then(function () { fm.classList.remove('tap'); }, function () { if (vis && v.paused) fm.classList.add('tap'); });
    };
    var peek = function (on) { clearTimeout(ht); fm.classList.toggle('peek', on); if (on) ht = setTimeout(function () { fm.classList.remove('peek'); }, 2600); };
    var sound = function (on) {
      v.muted = !on; fm.classList.toggle('snd-on', on); sb.setAttribute('aria-pressed', on ? 'true' : 'false'); hold = false;
      if (on) { if (first) { first = false; try { v.currentTime = 0; } catch (e) {} } play(); peek(false); }
    };
    if (reduce) fm.classList.add('tap');
    sb.addEventListener('click', function (e) { e.stopPropagation(); sound(v.muted); });
    tp.addEventListener('click', function (e) { e.stopPropagation(); hold = false; play(); });
    fm.addEventListener('click', function () { if (!v.muted) peek(true); });
    fm.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && !v.muted) peek(true); });
    if (IO) {
      new IntersectionObserver(function (es) {
        vis = es[es.length - 1].intersectionRatio >= 0.35;
        if (vis) { if (!hold) play(); } else if (v.src) v.pause();
      }, { threshold: [0, 0.35] }).observe(fm.querySelector('.v'));
      /* 読み込みは、最初のスクロールのあと、画面の少し手前から。大きく離れたら読み込みをやめ、戻ったら続きから流す */
      var at = 0;
      v.addEventListener('loadedmetadata', function () { if (at) { v.currentTime = at; at = 0; } });
      w.addEventListener('scroll', function () {
        new IntersectionObserver(function (es) {
          if (es[es.length - 1].isIntersecting) { if (!hold) get(); }
          else if (v.getAttribute('src')) { at = v.currentTime; v.pause(); v.removeAttribute('src'); v.load(); }
        }, { rootMargin: '700px 0px' }).observe(fm);
      }, { passive: true, once: true });
    }
    d.addEventListener('visibilitychange', function () { if (d.hidden) { if (v.src) v.pause(); } else if (vis && !hold) play(); });
  }

  /* 最初の画面：セノーテ → 写真4枚。次の写真が届いて描ける状態になってから切り替える（届くまでは今の写真のまま） */
  var hero = $('.hero'), sls = $$('.sl'), cur = 0, inView = true, ok = [true], rip = [];
  var MASK = 'assets/img/hero_mask.png?v=5';
  function fetchSl(i) {
    var im = sls[i].querySelector('img'), so = sls[i].querySelector('source');
    if (ok[i] !== undefined) return;
    ok[i] = false;
    if (so) so.srcset = so.getAttribute('data-srcset');
    im.src = im.getAttribute('data-src');
    var yes = function () { ok[i] = true; }, no = function () { ok[i] = undefined; };
    if (im.decode) im.decode().then(yes, no); else { im.onload = yes; im.onerror = no; }
  }
  function wopt(el) {
    return { ambient: coarse ? 0 : 2600, pert: coarse ? 0.06 : 0.03, zoomFrom: 1, zoomTo: 1, pan: 0, panY: 0, period: 14, dpr: 2, lite: coarse, thr: coarse ? 0.015 : 0.03,
      touch: { r: 42, s: 0.2, move: 0.06, echo: true },
      onLost: function () { el.classList.remove('water'); }, onBack: function () { el.classList.add('water'); } };
  }
  /* コンセプトの背景：最初の画面の2枚目と同じ写真。近づいたら、青い部分だけを同じ水面にする */
  function pool() {
    var el = $('.hbg'), sec = el && el.closest('section'), cv = el && el.querySelector('canvas'), im = el && el.querySelector('img');
    if (!cv || !IO || reduce) return;
    var made = false;
    var make = function () {
      if (made || !im.naturalWidth) return;
      made = true;
      try {
        var o = wopt(el);
        /* 文字のために背景を暗くしてある分、光を少しだけ強める。スマホは岩の近くを押すことが多いので、岩の色を水の中へ引き込みすぎないようにする */
        o.glint = 0.55; if (coarse) o.pert = 0.04;
        o.mask = { landscape: MASK, portrait: MASK };
        var r = new w.EthicaRipple(cv, im.currentSrc || im.src, o);
        if (!r.ok) return;
        r.start(function () { el.classList.add('water'); });
        r.bind(sec);
      } catch (e) {}
    };
    new IntersectionObserver(function (es, ob) {
      if (!es[es.length - 1].isIntersecting) return;
      ob.disconnect();
      if (im.complete && im.naturalWidth) make(); else { im.loading = 'eager'; im.addEventListener('load', make); }
    }, { rootMargin: '300px 0px' }).observe(el);
  }
  function water(i) {
    if (rip[i] || reduce || !w.EthicaRipple) return;
    var el = sls[i], im = el.querySelector('img'), cv = el.querySelector('canvas');
    if (!cv || !im.naturalWidth) return;
    try {
      var o = wopt(el);
      if (i === 0) { o.zoomTo = 1.2; o.panY = 0.02; o.dpr = 3; } else o.mask = { landscape: MASK, portrait: MASK };
      var r = new w.EthicaRipple(cv, im.currentSrc || im.src, o);
      if (!r.ok) return;
      rip[i] = r;
      r.start(function () { el.classList.add('water'); });
      r.bind(hero);
      r.inView = inView && cur === i;
    } catch (e) {}
  }
  function feel() { rip.forEach(function (r, i) { if (!r) return; r.inView = inView && (i === 0 || cur === i); if (r.inView) r.kick(); }); }
  var pt = 0;
  function show(n) {
    var was = cur; cur = n;
    /* 進むとき：前の写真を下に残し、次の写真を上に重ねる。先頭へ戻るとき：セノーテを下に出し、上の写真を薄くする */
    sls.forEach(function (el, i) { el.classList.toggle('on', i === n); el.classList.toggle('prev', n > was ? i === was : i === n); });
    clearTimeout(pt); pt = setTimeout(function () { sls.forEach(function (el) { el.classList.remove('prev'); }); }, 1700);
    if (n + 1 < sls.length) fetchSl(n + 1);
    if (sls[n].hasAttribute('data-water')) water(n);
    feel();
  }
  function next() {
    setTimeout(function step() {
      var n = (cur + 1) % sls.length;
      if (!inView || d.hidden) { setTimeout(step, 600); return; }
      if (ok[n] !== true) { fetchSl(n); setTimeout(step, 250); return; }
      show(n); next();
    }, cur === 0 ? 4000 : 3000);
  }
  var fix = (q.match(/[?&]slide=(\d)/) || [])[1];
  w.addEventListener('load', function () {
    (w.requestIdleCallback || function (f) { setTimeout(f, 400); })(function () {
      if (+fix) { fetchSl(+fix); setTimeout(function () { show(+fix); }, 900); }
      else if (!reduce && !fix) { fetchSl(1); next(); }
      if (reduce) return;
      var s = d.createElement('script');
      s.src = hero.getAttribute('data-js');
      s.onload = function () { water(0); pool(); };
      d.body.appendChild(s);
    }, { timeout: 1500 });
  });
  if (IO) new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; feel(); }).observe(hero);
})(window, document);
