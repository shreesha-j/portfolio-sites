// Your Studio home: layout build, intro, header collapse, statement typing + pixel wipe, cases, tag piles,
// team discs, blog rows, footer wordmark. The 3D hero lives in hero3d.js.
(function () {
  'use strict';
  const D = window.YS, A = window.YSArt;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const html = document.documentElement;
  const phone = () => matchMedia('(max-width: 767px)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  gsap.registerPlugin(ScrollTrigger);

  // ---------- smooth scroll ----------
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  window.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  addEventListener('keydown', (e) => { if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.target.closest('input,textarea')) e.preventDefault(); }, { passive: false });

  // hero scroll section: 0 = hero about to enter, 1 = fully past; s = p*5-1 (camera presets)
  const heroEl = $('#hero-statement');
  YS.heroS = () => { const r = heroEl.getBoundingClientRect(), vh = innerHeight; return clamp((vh - r.top) / (r.height + vh), 0, 1) * 5 - 1; };
  YS.heroYFor = (s) => { const r = heroEl.getBoundingClientRect(), vh = innerHeight; return Math.round(scrollY + r.top + ((s + 1) / 5) * (r.height + vh) - vh); };

  // ---------- roll links ----------
  $$('.roll').forEach((r) => { const t = r.textContent; r.textContent = ''; [...t].forEach((c, i) => { const s = el('span', 'ch', c); s.dataset.c = c; s.style.setProperty('--i', i); r.appendChild(s); }); });

  // ---------- wordmarks ----------
  function buildWord(w) { const inner = el('div', 'wm__inner'); [...w.dataset.word].forEach((c) => inner.appendChild(el('span', 'ltr', c))); w.appendChild(inner); }
  $$('.wm__word').forEach(buildWord);
  function fitMark(root) {
    const words = $$('.wm__word', root), head = $('.wordmark-lockup__head', root);
    if (phone()) {
      root.classList.add('is-stack');
      // stacked: line 1 = YOUR (full width), line 2 = head + STUDIO
      const W = root.clientWidth; root.style.height = 'auto';
      words.forEach((w) => { w.style.height = ''; });
      const h1 = W * 0.165; const hd = W * 0.19;
      head.style.height = hd + 'px'; head.style.order = 2; words[0].style.order = 1; words[1].style.order = 3;
      [[words[0], W, h1], [words[1], W - hd - 4, h1]].forEach(([w, tw, th]) => sizeWord(w, tw, th));
      words[0].style.flexBasis = '100%';
      return;
    }
    root.classList.remove('is-stack'); words[0].style.flexBasis = ''; head.style.height = ''; head.style.order = words[0].style.order = words[1].style.order = '';
    const H = root.clientHeight * 0.8, W = root.clientWidth - head.offsetWidth - 32;
    const nat = words.map((w) => natural(w, H)); const sum = nat[0] + nat[1];
    words.forEach((w, i) => sizeWord(w, W * nat[i] / sum, H));
  }
  function natural(w, H) { const inner = $('.wm__inner', w); inner.style.transform = ''; $$('.ltr', w).forEach((l) => { l.style.fontSize = (H / 0.72) + 'px'; l.style.lineHeight = H + 'px'; }); w.style.width = 'auto'; return inner.scrollWidth; }
  function sizeWord(w, tw, th) {
    const inner = $('.wm__inner', w); $$('.ltr', w).forEach((l) => { l.style.fontSize = (th / 0.72) + 'px'; l.style.lineHeight = th * 1.0 + 'px'; l.style.height = th + 'px'; l.style.marginTop = (-th * 0.165) + 'px'; });
    w.style.width = 'auto'; w.style.height = th + 'px'; const nw = inner.scrollWidth; inner.style.transform = `scaleX(${tw / nw})`; w.style.width = tw + 'px';
  }
  const fitAll = () => $$('.wordmark-lockup').forEach(fitMark);

  // ---------- content ----------
  const stripe = $('#logo-stripe');
  D.logos.forEach((n, i) => { const s = el('div', 'hero-statement__logo-slide'); s.innerHTML = A.marks[i](n); stripe.appendChild(s); });
  if (matchMedia('(max-width: 991px)').matches && !reduced) [...stripe.children].forEach((c) => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); stripe.appendChild(k); });

  const casesEl = $('#cases');
  D.cases.forEach((c, ci) => {
    const item = el('div', 'featured-cases__item'); const ct = el('div', 'case-thumb'); item.appendChild(ct);
    const info = el('div', 'case-thumb__info');
    const t = el('a', 'text-serif-l case-thumb__title', c.title); t.href = 'project/?p=' + c.slug; info.appendChild(t);
    const meta = el('div', 'case-thumb__meta'); const tags = el('div', 'case-thumb__tags'); c.tags.forEach((g) => tags.appendChild(el('div', 'text-subtitle', g)));
    meta.appendChild(tags); meta.appendChild(el('p', 'text-body-r', c.body));
    const cta = el('a', 'text-navlink case-thumb__cta'); cta.href = t.href; cta.innerHTML = '<span class="roll">view project</span>'; meta.appendChild(cta); info.appendChild(meta); ct.appendChild(info);
    const pv = el('div', 'case-thumb__previews');
    A.caseArt[c.art].forEach((draw, k) => {
      const th = el('a', 'case-item__thumb'); th.href = t.href; th.dataset.vtCard = '';
      const wr = el('div', 'case-thumb--wrapper'); const st = el('canvas', 'still'), vd = el('canvas', 'vid');
      wr.append(st, vd); th.appendChild(wr); pv.appendChild(th); th._draw = draw; th._st = st; th._vd = vd;
    });
    ct.appendChild(pv); casesEl.appendChild(item);
  });
  $$('.featured-cases .roll, .case-thumb__cta .roll').forEach((r) => { if (r.firstChild && r.firstChild.nodeType === 3) { const t = r.textContent; r.textContent = ''; [...t].forEach((ch, i) => { const s = el('span', 'ch', ch); s.dataset.c = ch; s.style.setProperty('--i', i); r.appendChild(s); }); } });
  // thumbnails: still frame + "video" on hover
  function paintThumbs() {
    $$('.case-item__thumb').forEach((th) => {
      const r = th._st.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      [th._st, th._vd].forEach((cv) => { cv.width = w; cv.height = h; });
      th._draw(th._st.getContext('2d'), w, h, 0);
    });
  }
  $$('.case-item__thumb').forEach((th) => {
    let raf = 0, t0 = 0; const wr = th.firstChild;
    const loop = (now) => { const t = (now - t0) / 1000; th._draw(th._vd.getContext('2d'), th._vd.width, th._vd.height, t); raf = requestAnimationFrame(loop); };
    th.addEventListener('mouseenter', () => { if (phone()) return; t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); wr.classList.add('is-playing'); });
    th.addEventListener('mouseleave', () => { wr.classList.remove('is-playing'); setTimeout(() => { if (!wr.classList.contains('is-playing')) cancelAnimationFrame(raf); }, 400); });
  });
  // count + in-view stagger (rows of thumbs)
  function countThumbs() { $$('.case-thumb__previews').forEach((p) => { let n = 0, prev = 0; [...p.children].forEach((c, i) => { const top = c.getBoundingClientRect().top; if (i && top - prev > 7) n = 0; c.style.setProperty('--index', n++); prev = top; }); }); }
  const thumbIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('start'); thumbIO.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });

  // services
  const track = $('#services-track');
  const SPOTS = { a1: [69.5, 405.5], a2: [169, 353.5], a3: [154.5, 450.5], a4: [242, 492.5], a5: [333, 426.5], a6: [364.5, 495.5], a7: [81, 502],
    b1: [195, 516], b2: [351.5, 493], b3: [68.5, 491], b4: [151, 441.5], b5: [259, 423.5], c1: [133.5, 467.5], c2: [339, 485.5], c3: [215, 516] };
  D.services.forEach((s) => {
    const cell = el('div', 'services__cell'); const card = el('div', 'card-service'); const top = el('div', 'card-service__top');
    top.append(el('h3', 'text-serif-l', s.title), el('p', 'text-body-r', s.body)); card.appendChild(top); cell.appendChild(card);
    const pile = el('a', 'tag-pile'); pile.href = s.href;
    s.pills.forEach(([label, col, ang, id]) => { const sp = el('div', 'tag-spot is-' + id); const p = el('div', 'tag-pill' + (col === 'dark' ? '' : ' is-' + col)); p.appendChild(el('div', 'text-subtitle is-light', label)); sp.appendChild(p); sp._ang = ang; sp._spot = SPOTS[id]; pile.appendChild(sp); });
    cell.appendChild(pile); track.appendChild(cell);
  });
  function placeSpots() { $$('.tag-spot').forEach((sp) => { if (sp._live) return; const w = sp.offsetWidth, h = sp.offsetHeight, cw = sp.parentNode.clientWidth / 452; sp.style.transform = `translate(${sp._spot[0] * cw - w / 2}px,${sp._spot[1] - h / 2 - 540}px) rotate(${sp._ang}deg)`; sp.style.top = '540px'; sp.style.bottom = 'auto'; }); }

  // tag piles: rigid pills on Matter.js, dropped when the card is first seen, draggable
  function initPiles() {
    if (reduced || !window.Matter) return;
    const { Engine, Bodies, Composite, Body, Query, Constraint } = Matter;
    $$('.services__cell').forEach((cell) => {
      const pile = $('.tag-pile', cell); const spots = $$('.tag-spot', cell);
      let engine = null, bodies = [], visible = false, dropped = false, grab = null, dragged = false, still = 0;
      const W = () => cell.clientWidth, H = () => cell.clientHeight;
      function setup() {
        engine = Engine.create({ gravity: { x: 0, y: 2, scale: 0.001 } });
        const w = W(), h = H(), t = 200;
        Composite.add(engine.world, [Bodies.rectangle(w / 2, h + t / 2, w * 3, t, { isStatic: true, friction: .35 }), Bodies.rectangle(-t / 2, h / 2 - 600, t, h * 3, { isStatic: true }), Bodies.rectangle(w + t / 2, h / 2 - 600, t, h * 3, { isStatic: true })]);
      }
      function drop() {
        dropped = true; setup();
        [...spots].sort((a, b) => b._spot[1] - a._spot[1]).forEach((sp, i) => {
          setTimeout(() => {
            const pw = sp.offsetWidth, ph = sp.offsetHeight, cw = W() / 452;
            const b = Bodies.rectangle(sp._spot[0] * cw, sp._spot[1] - 620, pw, ph, { chamfer: { radius: Math.min(18, ph / 2) - 1 }, angle: sp._ang * Math.PI / 180, friction: .35, restitution: .25, frictionAir: .01, density: .002 });
            b._sp = sp; sp._live = true; sp._w = pw; sp._h = ph; sp.style.top = '0'; bodies.push(b); Composite.add(engine.world, b); still = 0;
          }, i * 90);
        });
      }
      const local = (e) => { const r = cell.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      cell.addEventListener('pointerdown', (e) => {
        if (!engine || e.button !== 0) return; const p = local(e); const hit = Query.point(bodies, p)[0]; if (!hit) return;
        e.preventDefault(); dragged = false; grab = Constraint.create({ pointA: p, bodyB: hit, pointB: { x: p.x - hit.position.x, y: p.y - hit.position.y }, stiffness: .2, damping: .1, length: 0 });
        grab._start = p; Composite.add(engine.world, grab); still = 0;
      });
      addEventListener('pointermove', (e) => { if (!grab) return; const p = local(e); if (Math.hypot(p.x - grab._start.x, p.y - grab._start.y) > 5) dragged = true; grab.pointA = p; still = 0; });
      addEventListener('pointerup', () => { if (grab) { Composite.remove(engine.world, grab); grab = null; } });
      cell.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
      cell.addEventListener('dragstart', (e) => e.preventDefault());
      new IntersectionObserver((es) => es.forEach((en) => { visible = en.isIntersecting; if (visible && !dropped) drop(); })).observe(cell);
      let last = performance.now(), lastY = scrollY;
      (function tick(now) {
        const dt = Math.min(32, now - last); last = now;
        if (engine && visible) {
          const dy = scrollY - lastY; if (Math.abs(dy) > 2) { bodies.forEach((b) => Body.applyForce(b, b.position, { x: 0, y: -Math.min(.0006, Math.abs(dy) * .00001) * b.mass })); still = 0; }
          if (still < 90) { Engine.update(engine, dt); }
          let speed = 0;
          bodies.forEach((b) => { if (Math.abs(b.angularVelocity) > 0.2) Body.setAngularVelocity(b, Math.sign(b.angularVelocity) * .2); speed = Math.max(speed, b.speed);
            const sp = b._sp; sp.style.transform = `translate(${b.position.x - sp._w / 2}px,${b.position.y - sp._h / 2}px) rotate(${b.angle}rad)`; });
          if (speed < .2 && !grab) still++; else still = 0;
        }
        lastY = scrollY; requestAnimationFrame(tick);
      })(last);
    });
  }

  // team
  const tw = $('#team-wrapper'); const discUrl = A.disc(700);
  D.team.forEach(([n, role, hob], i) => {
    const s = el('div', 'swiper-slide team__slide'); const d = el('div', 'disc-team');
    const im = el('img', 'disc-team__img'); im.src = discUrl; im.alt = ''; const ph = el('img', 'disc-team__photo'); ph.src = A.avatar(i, 420); ph.alt = '';
    const lb = el('div', 'disc-team__label'); lb.append(el('div', 'text-subtitle', n), el('div', 'text-body-s', role), el('div', 'text-body-s', hob));
    d.append(im, ph, lb); s.appendChild(d); tw.appendChild(s);
  });
  const hobbies = D.team.map((t) => t[2]); const order = [3, 0, 11, 6, 13, 16, 14, 2, 1, 8, 15, 17, 7, 5, 4, 9, 18, 12, 10];
  const allH = [...hobbies, ...D.extraHobbies];
  const plist = $('#passion-list'); const pEls = [];
  order.forEach((k, i) => { const p = el('p', 'p', allH[k] + ', '); p.dataset.k = k; pEls.push(p); plist.appendChild(p); plist.appendChild(document.createTextNode(' ')); });
  plist.appendChild(el('p', 'p', 'etc.'));
  let swiper = null;
  function initTeam() {
    swiper = new Swiper('#team-carousel', {
      slidesPerView: 'auto', centeredSlides: true, loop: true, initialSlide: D.teamStart, speed: 700, grabCursor: true, watchSlidesProgress: true,
      on: {
        progress(sw) { sw.slides.forEach((sl) => { const d = sl.firstChild; d.style.transform = `rotate(${sl.progress * -30.9}deg)`; }); },
        setTransition(sw, ms) { sw.slides.forEach((sl) => { sl.firstChild.style.transition = `transform ${ms}ms`; }); },
        slideChange(sw) { const k = sw.realIndex; pEls.forEach((p) => p.classList.toggle('team__accent', +p.dataset.k === k)); }
      }
    });
    $('#team-prev').onclick = () => swiper.slidePrev(); $('#team-next').onclick = () => swiper.slideNext();
    const k = swiper.realIndex; pEls.forEach((p) => p.classList.toggle('team__accent', +p.dataset.k === k));
  }

  // blog
  const bt = $('#blog-track');
  D.blog.forEach((b) => {
    const s = el('div', 'blog__slide'); const row = el('div', 'article-row'); const ct = el('div', 'article-row__content');
    ct.appendChild(el('div', 'text-subtitle article-row__date', b.date));
    const mn = el('div', 'article-row__main'); mn.append(el('h3', 'text-subtitle article-row__title', b.title), el('p', 'text-body-s article-row__blurb', b.blurb)); ct.appendChild(mn);
    const tg = el('div', 'article-row__tags'); b.tags.forEach((g) => { const p = el('div', 'tag-pill'); p.appendChild(el('div', 'text-subtitle is-light', g)); tg.appendChild(p); }); ct.appendChild(tg);
    const pv = el('img', 'article-row__preview'); pv.alt = ''; pv.src = A.blogCover(b.art, 994, 616);
    const ln = el('a', 'article-row__link'); ln.href = 'blog/'; ln.setAttribute('aria-label', b.title);
    row.append(ct, pv, ln); s.appendChild(row); bt.appendChild(s);
  });
  let blogI = 0; const blogGo = (d) => { blogI = clamp(blogI + d, 0, D.blog.length - 1); bt.style.transform = `translateX(${-blogI * 100}%)`; };
  $('#blog-prev').onclick = () => blogGo(-1); $('#blog-next').onclick = () => blogGo(1);

  // ---------- tagline split + intro ----------
  const tag = $('#tagline'); const words = tag.textContent.split(' '); tag.textContent = '';
  words.forEach((w, wi) => { const ws = el('span', 'w'); [...w].forEach((c) => ws.appendChild(el('span', 'l', c))); tag.appendChild(ws); if (wi < words.length - 1) tag.appendChild(document.createTextNode(' ')); });
  function intro() {
    const L = $$('.l', tag);
    if (reduced) { gsap.set(L, { opacity: 1 }); html.classList.add('is-intro', 'is-intro-logos'); gsap.set(['#lockup-zone', '#header-bar'], { opacity: 1 }); return; }
    const at = (t) => Math.max(0, t - performance.now() / 1000); // timeline is pinned to navigation start
    gsap.to(L, { opacity: 1, duration: .45, ease: 'power1.out', stagger: .0095, delay: at(1.6) });
    gsap.to(['#lockup-zone', '#header-bar'], { opacity: 1, duration: .25, delay: at(2.95), onStart: () => html.classList.add('is-intro') });
    setTimeout(() => html.classList.add('is-intro-logos'), at(3.3) * 1000);
  }

  // ---------- header collapse ----------
  const zone = $('#lockup-zone'); let hdrLetters = [];
  function collectLetters() {
    const L = $$('#wordmark .wm__l .ltr'), R = $$('#wordmark .wm__r .ltr');
    hdrLetters = [...L.map((l, i) => [l, i]), ...R.map((l, i) => [l, R.length - 1 - i])];
  }
  function header(y) {
    if (phone()) { zone.style.transform = ''; const k = clamp(y / 160, 0, 1); hdrLetters.forEach(([l, rank]) => { l.style.transform = `translateY(${-clamp((y - 2 - rank * 2.2) * 9, 0, l.offsetHeight * 1.34)}px)`; }); html.classList.toggle('is-scrolled', y > 1); return; }
    const s = Math.max(.3, 1 - y * .7 / 72), ty = 1.3 * Math.min(y, 72);
    zone.style.transform = `translateY(${ty}px) scale(${s})`;
    hdrLetters.forEach(([l, rank]) => { const off = clamp((y - 1.5 - rank * 1.72) * 12.15, 0, l.offsetHeight * 1.34); l.style.transform = `translateY(${-off}px)`; });
    html.classList.toggle('is-scrolled', y > 1);
  }

  // ---------- statement: wrapper fade, typing, pixel wipe ----------
  const wrap = $('#statement-wrapper'); const typed = [];
  ['.old-screen .statement__stat:nth-child(1) [data-type]', '.old-screen .statement__stat:nth-child(2) [data-type]', '.old-screen .statement__stat:nth-child(3) [data-type]'].forEach((sel) => $$(sel).forEach((e) => typed.push(e)));
  const statChars = [], textChars = [];
  typed.forEach((e) => { const t = e.textContent; e.textContent = ''; [...t].forEach((c) => { const s = el('span', 'tc', c); e.appendChild(s); statChars.push(s); }); });
  $$('#old-text [data-type]').forEach((e) => { const t = e.textContent; e.textContent = ''; [...t].forEach((c) => { const s = el('span', 'tc', c); e.appendChild(s); textChars.push(s); }); });
  let shownS = -1, shownT = -1;
  function statement() {
    const s = YS.heroS(); wrap.style.opacity = clamp((s - 2.9) / 0.1, 0, 1);
    const r = wrap.getBoundingClientRect(), vh = innerHeight; const p = -r.top / vh;
    const ns = clamp(Math.floor((p - .16) * 290), 0, statChars.length), nt = clamp(Math.floor((p - .665) * 520), 0, textChars.length);
    if (ns !== shownS) { statChars.forEach((c, i) => c.classList.toggle('on', i < ns)); shownS = ns; }
    if (nt !== shownT) { textChars.forEach((c, i) => c.classList.toggle('on', i < nt)); shownT = nt; }
  }
  // 30-frame pixel wipe, drawn once into one sheet; scroll only moves mask-position
  function wipeSheet() {
    const cols = 6, rows = 5, fw = 384, fh = 240, B = 4, gx = fw / B, gy = fh / B;
    const cv = document.createElement('canvas'); cv.width = cols * fw; cv.height = rows * fh; const c = cv.getContext('2d'); c.fillStyle = '#fff';
    const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return rnd(i, 3) * (1 - u) + rnd(i + 1, 3) * u; };
    for (let f = 0; f < 30; f++) {
      const ox = (f % cols) * fw, oy = Math.floor(f / cols) * fh; const cov = Math.pow(clamp((f - 3) / 15, 0, 1), 1.4) * 1.1;
      if (cov <= 0) continue;
      for (let x = 0; x < gx; x++) {
        const edge = cov * gy * 1.06 + (vn(x * .3 + f * .9) - .5) * 5 + (rnd(x, f) - .5) * 2.5;
        for (let y = 0; y < gy; y++) { const fromB = gy - y; const d = fromB - edge;
          if (d < 0) { c.globalAlpha = 1; c.fillRect(ox + x * B, oy + y * B, B, B); }
          else if (d < 4 && rnd(x * 3 + f, y * 7) < .55 - d * .13) { c.globalAlpha = .35 + rnd(y, x + f) * .65; c.fillRect(ox + x * B, oy + y * B, B, B); } }
        c.globalAlpha = 1;
      }
    }
    return { url: cv.toDataURL('image/png'), cols, rows };
  }
  function initWipe() {
    const ns = $('#new-screen'); const sh = wipeSheet(); const stepX = 100 / (sh.cols - 1), stepY = 100 / (sh.rows - 1);
    ns.style.setProperty('--wipe-mask', `url("${sh.url}")`); ns.style.setProperty('--wipe-size', `${sh.cols * 100}% ${sh.rows * 100}%`);
    let cur = -1; const draw = (fr) => { if (fr === cur) return; cur = fr; ns.style.setProperty('--wipe-pos', `${(fr % sh.cols) * stepX}% ${Math.floor(fr / sh.cols) * stepY}%`); };
    draw(0); wrap.classList.add('is-ready');
    const toFrame = (self) => draw(clamp(Math.round(self.progress * 29), 0, 29));
    ScrollTrigger.create({ trigger: wrap, start: '20% top', end: 'bottom top', scrub: 1, onUpdate: toFrame, onRefresh: toFrame });
  }

  // ---------- footer wordmark: letters rise in from the outside in ----------
  let footL = [];
  function footer() {
    const fw = $('#footer-wordmark'); const r = fw.getBoundingClientRect(); const vh = innerHeight;
    const p = clamp((vh - r.top) / (r.height + vh * .35), 0, 1.2);
    footL.forEach(([l, rank, n]) => { const k = clamp((p * 1.7 - (n - 1 - rank) * .12), 0, 1); l.style.transform = `translateY(${(1 - k) * 110}%)`; });
  }

  // ---------- contact panel + menu ----------
  const navForm = $('#nav-form'), menu = $('#nav-menu');
  const openForm = (e) => { if (e) e.preventDefault(); menu.classList.remove('is-open'); html.classList.remove('menu-open'); navForm.classList.add('is-open'); lenis.stop(); };
  const closeForm = (e) => { if (e) e.preventDefault(); navForm.classList.remove('is-open'); lenis.start(); };
  YS.openContact = openForm;
  document.addEventListener('click', (e) => { const o = e.target.closest('[data-navform-open], a[href$="#contact"]'); if (o) return openForm(e); if (e.target.closest('[data-navform-close]')) closeForm(e); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeForm(); menu.classList.remove('is-open'); html.classList.remove('menu-open'); } });
  $('#menu-btn').addEventListener('click', (e) => { e.preventDefault(); const o = menu.classList.toggle('is-open'); html.classList.toggle('menu-open', o); });
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const h = a.getAttribute('href'); if (h.length > 1 && !a.hasAttribute('data-navform-open')) { const t = $(h); if (t) { e.preventDefault(); menu.classList.remove('is-open'); html.classList.remove('menu-open'); lenis.scrollTo(t, { duration: 1.4 }); } } }));

  // ---------- loop ----------
  function onScroll() { const y = scrollY; header(y); statement(); footer(); }
  lenis.on('scroll', onScroll); addEventListener('scroll', onScroll, { passive: true });

  function layout() { fitAll(); collectLetters(); footL = [...$$('#footer-wordmark .wm__l .ltr').map((l, i, a) => [l, a.length - 1 - i, a.length]), ...$$('#footer-wordmark .wm__r .ltr').map((l, i, a) => [l, i, a.length])].map(([l, r, n]) => [l, r, n]); paintThumbs(); countThumbs(); placeSpots(); onScroll(); ScrollTrigger.refresh(); }
  let lastW = innerWidth; addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; layout(); });

  document.fonts.ready.then(() => {
    layout(); intro(); initWipe(); initTeam(); initPiles();
    $$('.case-item__thumb').forEach((t) => thumbIO.observe(t));
    html.classList.add('is-ready');
    if (location.hash === '#contact') setTimeout(openForm, 600);
  });
})();
