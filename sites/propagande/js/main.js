/* Your Studio — page logic: loader, Lenis smooth scroll on #site-scroll, line/char splits and reveals, scroll-scrubbed pins
   and parallax, case asset strips + hover preview, showreel (WebGL card + full player), team hover labels, scotch-tape links. */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sc = $('#site-scroll'), content = $('#site-content'), wrapper = $('.wrapper');
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const E = {
    expoOut: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)), p3out: (t) => 1 - Math.pow(1 - t, 3), p2out: (t) => 1 - (1 - t) * (1 - t),
    sineIn: (t) => 1 - Math.cos((t * Math.PI) / 2), sineInOut: (t) => -(Math.cos(Math.PI * t) - 1) / 2, lin: (t) => t,
  };
  const pw = (pts) => (p) => { for (let i = 1; i < pts.length; i++) if (p <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return lerp(a[1], b[1], (p - a[0]) / (b[0] - a[0])); } return 1; };
  const ovlAbout = pw([[0, 0], [0.313, 0.1458], [0.758, 0.7543], [1, 1]]);
  const ovlServ = pw([[0, 0], [0.2167, 0.0705], [0.55, 0.4265], [1, 1]]);
  const isDesk = () => innerWidth >= 1024;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  // ---------- tiny tween engine ----------
  const tweens = new Set();
  function tween(d, e, fn, delay = 0) { const w = { t0: performance.now() + delay * 1000, d: d * 1000, e, fn, dead: false }; w.done = new Promise((r) => (w.res = r)); tweens.add(w); return w; }
  function runTweens(now) { for (const w of tweens) { if (w.dead) { tweens.delete(w); continue; } if (now < w.t0) continue; const k = clamp((now - w.t0) / w.d); w.fn(w.e(k)); if (k >= 1) { tweens.delete(w); w.res(); } } }

  // ---------- text splitting ----------
  function splitLines(p) {
    if (!p.dataset.src) p.dataset.src = p.innerHTML;
    const segs = p.dataset.src.split(/<br\s*\/?>/i);
    p.innerHTML = segs.map((s) => s.trim().split(/\s+/).filter(Boolean).map((w) => `<span class="w">${w}</span>`).join(' ')).join('<br>');
    const ws = $$('.w', p); if (!ws.length) return [];
    const rows = []; let top = null;
    for (const w of ws) { const t = w.offsetTop; if (top === null || Math.abs(t - top) > 2) { rows.push([]); top = t; } rows[rows.length - 1].push(w.innerHTML); }
    p.innerHTML = rows.map((r) => `<span class="split-line-mask"><span class="split-line" style="transform:translate3d(0,100%,0)">${r.join(' ')}</span></span>`).join('');
    return $$('.split-line', p);
  }
  function splitChars(el) {
    if (!el.dataset.src) el.dataset.src = el.textContent;
    el.innerHTML = `<span class="split-line-mask"><span class="split-line">${[...el.dataset.src].map((c) => `<span class="split-char">${c === ' ' ? '&nbsp;' : c.replace('&', '&amp;')}</span>`).join('')}</span></span>`;
    return $$('.split-char', el);
  }
  const revealed = new WeakSet();
  function splitPara(par) {
    const ps = $$('p', par).filter((p) => p.textContent.trim()); const lines = ps.flatMap(splitLines);
    par.classList.add('is-split'); par._lines = lines;
    if (revealed.has(par)) lines.forEach((l) => (l.style.transform = 'none'));
    return lines;
  }
  function revealPara(par, delay = 0) {
    if (revealed.has(par)) return; revealed.add(par);
    (par._lines || []).forEach((l, i) => tween(1.2, E.expoOut, (k) => (l.style.transform = `translate3d(0,${(1 - k) * 100}%,0)`), delay + i * 0.1));
  }

  // ---------- build cases ----------
  const CASES = ART.CASES, imgs = [];
  const casesEl = $('#cases');
  CASES.forEach((c, i) => {
    const img = new Image(); img.src = c.img; imgs.push(img);
    const d = document.createElement('div'); d.className = 'case-container'; d.style.zIndex = i;
    d.innerHTML = `<div class="l-case"><div class="case-image"><img src="${c.img}" alt="${c.name} website" draggable="false"></div>
      <div class="case-content"><h3 class="case-name">${c.name}</h3>
      <div class="assets-list">${Array.from({ length: c.n }, (_, k) => `<div class="asset-item" data-k="${k}"><canvas width="216" height="162"></canvas></div>`).join('')}</div>
      <div class="assets-mobile">${Array.from({ length: c.n }, (_, k) => `<canvas width="648" height="486" data-k="${k}"></canvas>`).join('')}</div>
      <div class="case-infos">
        <div class="info"><span class="info-label">Awards</span><span class="info-content">${c.awards}</span></div>
        <div class="info"><span class="info-label">YEAR</span><span class="info-content">${c.year}</span></div>
        <div class="info"><span class="info-label">${c.k}</span><span class="info-content">${c.v}</span></div>
        <div class="info mobile-only"><span class="info-label">SITE</span><span class="info-content"><a href="#cases" class="link">SEE LIVE<span class="scotch-layer" aria-hidden="true"><span class="scotch"></span></span></a></span></div>
        <a href="#cases" class="link link-desktop">SEE LIVE<span class="scotch-layer" aria-hidden="true"><span class="scotch"></span></span></a>
      </div></div></div>`;
    casesEl.appendChild(d);
  });
  function drawThumbs() {
    $$('.case-container').forEach((d, ci) => {
      $$('.asset-item canvas', d).forEach((cv, k) => ART.drawMock(cv.getContext('2d'), cv.width, cv.height, ci, k, imgs[ci]));
      $$('.assets-mobile canvas', d).forEach((cv, k) => ART.drawMock(cv.getContext('2d'), cv.width, cv.height, ci, k, imgs[ci]));
    });
  }

  // ---------- refs ----------
  const R = {
    heroInner: $('.hero-inner'), hero: $('#hero'), about: $('#about'), details: $('.about-details'), detailsC: $('.about-details-content'), detailsO: $('.about-details-overlay'),
    serv: $('#services'), servC: $('.services-content'), servO: $('.services-overlay'), team: $('#team'), teamImg: $('.img-wrapper'), foot: $('.l-footer'),
    footTitle: $('.footer-title'), sp: $('.start-project'), reelBtn: $('.showreel-video'), cta: $('.showreel-cta'), pageW: $('.page-wrapper'), pageC: $('.page-container'),
    loader: $('.loader-wrapper'), preview: $('.case-preview'), teamM: $('.l__team--mobile'),
  };
  const cases = $$('.case-container').map((d) => ({ d, img: $('.case-image', d), list: $('.assets-list', d), items: $$('.asset-item', d), shown: false }));
  const docTop = (el) => { let t = 0; while (el && el !== wrapper) { t += el.offsetTop; el = el.offsetParent; } return t; };
  let L = {};
  function layout() {
    const vh = sc.clientHeight;
    L = { vh, heroH: R.hero.offsetHeight, details: docTop(R.details) + R.details.offsetHeight, cases: cases.map((c) => docTop(c.d)), servTop: docTop(R.serv), servH: R.serv.offsetHeight,
      teamTop: docTop(R.team), teamH: R.team.offsetHeight, footTop: docTop(R.foot) };
  }

  // ---------- GL ----------
  const glOK = GLR.init($('#gl'));
  const reelCv = document.createElement('canvas'); reelCv.width = 640; reelCv.height = 360; const reelCtx = reelCv.getContext('2d');
  let titleT = null;
  function setTitle() { const w = R.heroInner.clientWidth; titleT = GLR.setTitle('YOUR STUDIO', w); }

  // ---------- mouse ----------
  const M = { x: -999, y: -999, px: -999, py: -999, s: 0, inReel: false, hoverK: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { M.x = e.clientX; M.y = e.clientY; if (M.px < -900) { M.px = M.x; M.py = M.y; } }, { passive: true });

  // ---------- loader + intro ----------
  const S = { fade: 0, titleReveal: 0, footReveal: 0, footStarted: false, done: false, t0: performance.now() };
  const lenis = new Lenis({ wrapper: sc, content, lerp: 0.1, smoothWheel: true });
  lenis.stop();
  async function boot() {
    await Promise.race([Promise.all([document.fonts.load('800 40px YS-Bold'), document.fonts.load('600 20px YS-Semi')]), new Promise((r) => setTimeout(r, 2500))]);
    $$('.paragraph[data-split]').forEach(splitPara);
    $$('.service-item').forEach((el) => { el._chars = splitChars(el); });
    $$('.case-name').forEach((el) => splitChars(el));
    layout(); setTitle(); drawThumbs();
    imgs.forEach((im) => im.addEventListener('load', drawThumbs));
    const ready = Promise.race([Promise.all(imgs.map((im) => (im.complete ? 1 : new Promise((r) => { im.onload = im.onerror = r; })))), new Promise((r) => setTimeout(r, 4000))]);
    let shown = 0;
    await tween(1.2, E.p2out, (k) => { const v = Math.round(k * 100); if (v !== shown) { shown = v; R.loader.textContent = v; } }).done;
    await Promise.race([ready, new Promise((r) => setTimeout(r, 300))]); await new Promise((r) => setTimeout(r, 350));
    R.pageW.dataset.loader = 'revealing';
    tween(2.0, E.p2out, (k) => (S.titleReveal = k), 0.2);
    await tween(0.65, E.sineInOut, (k) => { R.loader.style.opacity = 1 - k; S.fade = k; }).done;
    R.pageW.dataset.loader = 'done'; R.pageC.removeAttribute('inert'); S.done = true; lenis.start(); layout(); drawThumbs();
    intro();
  }
  function intro() {
    $$('.hero .paragraph[data-split]').forEach((p, i) => revealPara(p, 0.05 + i * 0.08));
    const logo = $('.hero-head--logo'); logo.style.visibility = 'inherit';
    tween(1, E.p3out, (k) => { logo.style.opacity = k; logo.style.transform = `translate(0,${30 * (1 - k)}%)`; }, 0.05);
    $$('.hero-bottom p').forEach((p, i) => { p.style.visibility = 'inherit'; p.style.overflow = 'clip'; tween(1, E.p3out, (k) => { p.style.opacity = k; p.style.transform = `translate(0,${100 * (1 - k)}%)`; }, 0.15 + i * 0.05); });
    R.sp.style.visibility = 'inherit'; R.sp.style.opacity = 1; const a = $('.s-p', R.sp);
    tween(1, E.expoOut, (k) => (a.style.transform = `translate(0,${100 * (1 - k)}%)`), 0.1);
    // reveal-on-enter for every other split paragraph
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { revealPara(e.target); io.unobserve(e.target); } }), { root: sc, rootMargin: '0px 0px -8% 0px' });
    $$('.paragraph[data-split]').filter((p) => !p.closest('.hero')).forEach((p) => io.observe(p));
    const io2 = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; io2.unobserve(e.target);
      (e.target._chars || []).forEach((c, i) => tween(1.1, E.expoOut, (k) => (c.style.transform = `translateY(${100 * (1 - k)}%) rotateX(${-30 * (1 - k)}deg)`), i * 0.025));
    }), { root: sc, rootMargin: '0px 0px -25% 0px' });
    $$('.service-item').forEach((el) => io2.observe(el));
  }

  // ---------- asset strip reveal ----------
  function showAssets(c) {
    if (c.shown) return; c.shown = true; const n = c.items.length, mid = (n - 1) / 2;
    c.items.forEach((it, k) => {
      const side = k < mid - 0.01 ? -1 : k > mid + 0.01 ? 1 : 0, dist = Math.abs(k - mid);
      tween(1.1, E.expoOut, (e) => { it.style.opacity = e; it.style.transform = `translate(${side * 200 * (1 - e)}%,${-side * 20 * (1 - e)}%) scale(${0.6 + 0.4 * e})`; }, dist * 0.04);
    });
  }
  cases.forEach((c) => c.items.forEach((it) => { it.style.transform = `translate(${0}%,0) scale(.6)`; }));
  cases.forEach((c) => { const n = c.items.length, mid = (n - 1) / 2; c.items.forEach((it, k) => { const side = k < mid - 0.01 ? -1 : k > mid + 0.01 ? 1 : 0; it.style.transform = `translate(${side * 200}%,${-side * 20}%) scale(.6)`; }); });

  // ---------- case asset hover preview ----------
  const pvPh = $('.canvas-placeholder', R.preview), pvC = $('.canvas-preview', R.preview);
  let pvTimer = 0;
  function showPreview(ci, k) {
    const w = Math.round(Math.min(innerWidth * 0.75, innerHeight * 0.9 * 4 / 3)), h = Math.round(w * 0.75), s = Math.min(2, devicePixelRatio || 1);
    for (const cv of [pvPh, pvC]) { cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    pvPh.width = Math.round(w / 6); pvPh.height = Math.round(h / 6); pvC.width = w * s; pvC.height = h * s;
    ART.drawMock(pvPh.getContext('2d'), pvPh.width, pvPh.height, ci, k, imgs[ci]);
    R.preview.classList.remove('ready'); R.preview.classList.add('on');
    clearTimeout(pvTimer); pvTimer = setTimeout(() => { ART.drawMock(pvC.getContext('2d'), pvC.width, pvC.height, ci, k, imgs[ci]); R.preview.classList.add('ready'); }, 90);
  }
  if (fine) cases.forEach((c, ci) => {
    c.items.forEach((it, k) => it.addEventListener('mouseenter', () => { c.list.classList.add('hovered'); showPreview(ci, k); }));
    c.list.addEventListener('mouseleave', () => { c.list.classList.remove('hovered'); R.preview.classList.remove('on', 'ready'); clearTimeout(pvTimer); });
  });

  // ---------- scotch tape links ----------
  function scotch(link) {
    const s = $('.scotch', link); if (!s) return; let tw = null;
    link.addEventListener('mouseenter', () => { if (tw) tw.dead = true; s.style.visibility = 'visible'; s.style.opacity = 1; tw = tween(0.45, E.expoOut, (k) => (s.style.clipPath = `inset(0 ${100 * (1 - k)}% 0 0)`)); });
    link.addEventListener('mouseleave', () => { if (tw) tw.dead = true; tw = tween(0.35, E.p3out, (k) => (s.style.clipPath = `inset(0 0 0 ${100 * k}%)`)); tw.done.then(() => { if (!tw.dead) { s.style.visibility = 'hidden'; s.style.opacity = 0; } }); });
  }
  if (fine) $$('.link').forEach(scotch);
  // anchors
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const id = a.getAttribute('href'); if (id.length < 2) return; const t = $(id); if (!t) return; e.preventDefault(); lenis.scrollTo(docTop(t), { duration: 1.6 }); }));
  $('.back-top').addEventListener('click', () => lenis.scrollTo(0, { duration: 2 }));

  // ---------- showreel card + overlay ----------
  R.reelBtn.addEventListener('pointerenter', () => (M.inReel = true));
  R.reelBtn.addEventListener('pointerleave', () => (M.inReel = false));
  const cta = { x: 0, y: 0, init: false };
  const ov = $('.showreel-overlay'), fullCv = $('.reel-full', ov), fullCtx = fullCv.getContext('2d');
  const P = { open: false, playing: true, t: 0, last: 0, idle: 0 };
  R.reelBtn.addEventListener('click', () => { P.open = true; P.t = 0; P.playing = true; ov.removeAttribute('inert'); ov.classList.add('open'); lenis.stop(); setIdle(); });
  const close = () => { P.open = false; ov.classList.remove('open'); ov.setAttribute('inert', ''); lenis.start(); };
  $('.action-back', ov).addEventListener('click', (e) => { e.preventDefault(); close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && P.open) close(); });
  $('.state', ov).addEventListener('click', () => { P.playing = !P.playing; $('.play-icon', ov).classList.toggle('active', !P.playing); $('.pause-icon', ov).classList.toggle('active', P.playing); });
  $('.action-mute', ov).addEventListener('click', (e) => { const pre = $('.label-prefix', ov); pre.firstChild.textContent = pre.firstChild.textContent ? '' : 'Un'; });
  $('.action-fullscreen', ov).addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : ov.requestFullscreen && ov.requestFullscreen()));
  $('.track', ov).addEventListener('pointerdown', (e) => { const r = e.currentTarget.getBoundingClientRect(); P.t = clamp((e.clientX - r.left) / r.width) * 48; });
  function setIdle() { ov.classList.remove('is-idle'); clearTimeout(P.idle); P.idle = setTimeout(() => ov.classList.add('is-idle'), 2200); }
  ov.addEventListener('pointermove', setIdle);
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // ---------- team hover lines ----------
  const TEAM = [
    ['Ada Vell', 'Builder & Co-Founder', 'Art direction, motion', '& interaction feel', 'ada@yourstudio.example'],
    ['Noor Kade', 'Builder & Co-Founder', 'Real-time graphics', '& generative systems', 'noor@yourstudio.example'],
    ['Teo Brann', 'Builder & Co-Founder', 'Technical direction, architecture', '& creative code', 'teo@yourstudio.example'],
  ];
  const lines = $$('.l-team .content-line'), lineTx = $$('.l-team .line-text');
  const DEF = lineTx.map((l) => l.innerHTML), DX = [0, 0.9, 0.25, 0, 0.75], DY = [-50, -50, 0, 0, 50], JIT = [0, -73, 2, -72, 1], SPD = [0.1, 0.075, 0.12, 0.085, 0.11];
  const LP = lines.map(() => ({ x: 0, y: 0, init: false }));
  let who = -1;
  $$('.portrait').forEach((g) => {
    g.addEventListener('pointerenter', () => { who = +g.dataset.i; TEAM[who].forEach((t, i) => (lineTx[i].textContent = t)); });
    g.addEventListener('pointerleave', () => { who = -1; lineTx.forEach((l, i) => (l.innerHTML = DEF[i])); });
  });

  // ---------- main loop ----------
  addEventListener('resize', () => { GLR.resize(); $$('.paragraph[data-split]').forEach(splitPara); layout(); setTitle(); });
  function frame(now) {
    lenis.raf(now); runTweens(now);
    const y = sc.scrollTop, vh = L.vh || innerHeight, W = innerWidth, desk = isDesk();
    // hero parallax
    if (R.heroInner) R.heroInner.style.transform = `translate(0,${10 * clamp(y / (L.heroH || vh))}%)`;
    if (desk) {
      // about details pinned while cases slide over it
      const off = clamp(y - (L.details - vh), 0, vh), p = off / vh;
      R.details.style.transform = off ? `translate3d(0,${off}px,0)` : 'none'; R.details.style.setProperty('--details-pin-offset', off + 'px');
      R.detailsC.style.transform = `translate(0,${-40 * E.p2out(p)}%) scale(${1 - 0.04 * E.sineIn(p)})`;
      const o = ovlAbout(p); R.detailsO.style.opacity = o; R.detailsO.style.visibility = o > 0 ? 'inherit' : 'hidden';
      // services pinned while the team slides over it
      const so = clamp(y - (L.servTop + L.servH - vh), 0, vh), sp = so / vh;
      R.serv.style.transform = so ? `translate3d(0,${so}px,0)` : 'none'; R.serv.style.setProperty('--services-pin-offset', so + 'px');
      R.servC.style.transform = `translate(0,${-40 * (1 - Math.pow(1 - sp, 1.5))}%) scale(${1 - 0.1 * E.sineIn(sp)})`;
      const so2 = ovlServ(sp); R.servO.style.opacity = so2; R.servO.style.visibility = so2 > 0 ? 'inherit' : 'hidden'; R.servO.style.transform = `scale(${1 + 0.2 * so2})`;
      R.teamImg.style.transform = `translate(0,${-20 + 40 * clamp((y - (L.teamTop - vh)) / (L.teamH + vh))}%)`;
    } else {
      R.details.style.transform = R.serv.style.transform = R.servC.style.transform = R.detailsC.style.transform = 'none';
    }
    // cases: image parallax + counter-moving asset strip
    cases.forEach((c, i) => {
      const p = clamp((y - L.cases[i]) / vh, -1, 1);
      c.img.style.transform = `translate3d(0,${20 * p}%,0)`; c.list.style.transform = `translate3d(0,${-200 * p}%,0)`;
      if (S.done && y >= L.cases[i] - 0.345 * vh) showAssets(c);
    });
    // start-project hides over the footer
    if (S.done) { const hide = y >= L.footTop - 20; R.sp.style.opacity = hide ? 0 : 1; R.sp.style.visibility = hide ? 'hidden' : 'inherit'; }
    // footer title erosion reveal on enter
    const fr = R.footTitle.getBoundingClientRect();
    if (S.done && !S.footStarted && fr.height && fr.top < vh) { S.footStarted = true; tween(1.6, E.p2out, (k) => (S.footReveal = k)); }
    // showreel CTA follows the pointer
    const rr = R.reelBtn.getBoundingClientRect();
    if (M.inReel) { const tx = M.x - rr.left, ty = M.y - rr.top; if (!cta.init) { cta.x = tx; cta.y = ty; cta.init = true; } cta.x = lerp(cta.x, tx, 0.18); cta.y = lerp(cta.y, ty, 0.18); }
    else { cta.x = lerp(cta.x, rr.width / 2, 0.08); cta.y = lerp(cta.y, rr.height / 2, 0.08); cta.init = false; }
    R.cta.style.left = cta.x + 'px'; R.cta.style.top = cta.y + 'px';
    M.hoverK = lerp(M.hoverK, M.inReel ? 1 : 0, 0.07);
    M.tx = lerp(M.tx, M.inReel ? clamp((M.x - rr.left) / rr.width * 2 - 1, -1, 1) : 0, 0.06); M.ty = lerp(M.ty, M.inReel ? clamp((M.y - rr.top) / rr.height * 2 - 1, -1, 1) : 0, 0.06);
    // team lines
    if (desk && R.team.offsetParent) {
      const cr = $('.l-team .content').getBoundingClientRect();
      lines.forEach((ln, i) => {
        const lw = lineTx[i].offsetWidth; let tx, ty;
        if (who >= 0) { tx = clamp(M.x - cr.left - 60 + JIT[i], 0, cr.width - lw); ty = 0; } else { tx = DX[i] * cr.width; if (tx + lw > cr.width) tx = cr.width - lw; ty = DY[i]; }
        const q = LP[i]; if (!q.init) { q.x = tx; q.y = ty; q.init = true; }
        q.x = lerp(q.x, tx, who >= 0 ? SPD[i] : 0.12); q.y = lerp(q.y, ty, 0.12);
        ln.style.transform = `translate3d(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px,0)`;
      });
    }
    // showreel textures
    const t = (now - S.t0) / 1000;
    const reelVis = rr.bottom > 0 && rr.top < vh;
    if (reelVis) ART.drawReel(reelCtx, 640, 360, t, imgs);
    if (P.open) {
      const dt = P.last ? (now - P.last) / 1000 : 0; if (P.playing) P.t = (P.t + dt) % 48;
      ART.drawReel(fullCtx, fullCv.width, fullCv.height, P.t, imgs);
      $('.t-cur', ov).textContent = fmt(P.t); $('.track-fill', ov).style.transform = `scaleX(${P.t / 48})`;
    }
    P.last = now;
    // trail strength from pointer speed
    const sp = Math.hypot(M.x - M.px, M.y - M.py); M.s = M.px < -900 ? 0 : clamp(sp / 30);
    if (glOK && titleT) {
      const hr = R.hero.getBoundingClientRect(), ir = R.heroInner.getBoundingClientRect();
      const ar = R.about.getBoundingClientRect(), sr = R.serv.getBoundingClientRect(), ftr = R.foot.getBoundingClientRect();
      const tw = titleT.w, th = titleT.h, hx = ir.left - titleT.pad;
      const hcy = hr.top + hr.height / 2 + (desk ? 0 : 0.02 * vh);
      const titles = [{ r: [hx, hcy - th / 2, tw, th], reveal: S.titleReveal, seed: 3.1 }];
      if (fr.height) titles.push({ r: [fr.left - titleT.pad, fr.top + fr.height / 2 - th / 2, tw, th], reveal: S.footReveal, seed: 8.7, clip: ftr.top });
      GLR.frame({ t, scroll: y, fade: S.fade, decay: 0.972, mouse: { x: M.x, y: M.y, px: M.px, py: M.py, s: M.s },
        zones: { dimTop: ar.top, dimBot: ar.bottom, servTop: sr.top, servBot: sr.bottom, dim2Top: sr.bottom, footTop: ftr.top },
        reel: reelVis ? { r: [rr.left, rr.top, rr.width, rr.height], canvas: reelCv, hover: M.hoverK, tx: M.tx, ty: M.ty } : null, titles });
    }
    M.px = M.x; M.py = M.y;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  boot();
  window.__ys = { lenis, L: () => L, S };
})();
