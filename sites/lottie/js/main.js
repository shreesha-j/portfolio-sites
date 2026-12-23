/* Your Studio — page behaviour (own code). Constants were measured on the reference page:
   ring -12.5°/s · project ticker 100 px/s · logo wave 70 px/s along a sine path (λ 735, A 128, spacing 183)
   service cards: scale .7→1, rotate ∓30°→0 over the first 42.8 % of the viewport · archive fan over 1000 px
   char reveal: spring (k≈440, c≈9.2) with a 5 ms stagger per character */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const PHONE = () => innerWidth < 810;
  const vh = () => innerHeight;
  const TAU = Math.PI * 2;

  /* ---------- shapes ---------- */
  const polar = (n, fn, cx = 50, cy = 50) => {
    let d = '';
    for (let i = 0; i <= n; i++) { const t = (i / n) * TAU, r = fn(t); d += (i ? 'L' : 'M') + (cx + r * Math.sin(t)).toFixed(2) + ',' + (cy - r * Math.cos(t)).toFixed(2); }
    return d + 'Z';
  };
  // 24-point sunburst (outer 48, inner 39)
  const burst = []; for (let k = 0; k < 48; k++) { const r = k % 2 ? 39 : 48, a = (k / 48) * TAU; burst.push((50 + r * Math.sin(a)).toFixed(3) + ',' + (50 - r * Math.cos(a)).toFixed(3)); }
  $('.s-burst polygon').setAttribute('points', burst.join(' '));
  // eight soft petals
  $('.s-flower .shape path').setAttribute('d', polar(320, (t) => 47 * (0.6 + 0.4 * Math.pow(Math.abs(Math.cos(4 * t)), 0.85))));
  // avatar scallop
  $('.avatar svg path').setAttribute('d', polar(240, (t) => 49 * (0.9 + 0.1 * Math.pow(Math.abs(Math.cos(4 * t)), 0.6))));
  // project stickers: squiggly badge
  const pst = polar(360, (t) => 100 * (0.86 + 0.12 * Math.sin(11 * t + 0.4)), 132, 132);
  $$('.pst-shape').forEach((p) => p.setAttribute('d', pst));
  // about section dark mask (container units 1428 × 2059)
  const MASK_D = 'M0,423 L109,417 L127,108 Q130,30 205,58 L494,192 L624,0 L804,0 L934,192 L1223,58 Q1298,30 1301,108 L1319,417 L1428,423 ' +
    'L1428,1635 L1321,1640 L1301,1950 Q1298,2029 1223,2001 L934,1867 L804,2059 L624,2059 L494,1867 L205,2001 Q130,2029 127,1950 L107,1640 L0,1635 Z';
  const MASK_P = 'M0,165 L39,177 L159,0 L232,0 L339,177 L378,165 L378,1351 L339,1339 L232,1516 L159,1516 L39,1339 L0,1351 Z';  // phone shows only the notches
  const setMask = () => { const m = $('#about .mask'), ph = PHONE(); m.setAttribute('viewBox', ph ? '0 0 378 1516' : '0 0 1428 2059'); $('path', m).setAttribute('d', ph ? MASK_P : MASK_D); };
  setMask();

  /* ---------- cursor + sparkle trail ---------- */
  const cur = $('#cursor'), trail = $('#trail'), tctx = trail.getContext('2d');
  let mx = -200, my = -200, lmx = null, lmy = null, acc = 0, sparkAcc = 0; const parts = [];
  const sizeTrail = () => { const d = Math.min(2, devicePixelRatio || 1); trail.width = innerWidth * d; trail.height = innerHeight * d; tctx.setTransform(d, 0, 0, d, 0, 0); };
  sizeTrail();
  addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    cur.style.transform = `translate(${mx}px, ${my}px)`;
    if (lmx !== null) {
      const dx = mx - lmx, dy = my - lmy, dist = Math.hypot(dx, dy);
      acc += dist; sparkAcc += dist;
      while (acc > 11) { acc -= 11; const f = acc / (dist || 1); parts.push({ x: mx - dx * f, y: my - dy * f, s: 1.3 + Math.random() * .8, star: false, t: performance.now() }); }
      if (sparkAcc > 90) { sparkAcc = 0; parts.push({ x: mx, y: my, s: 7 + Math.random() * 3, star: true, t: performance.now() }); }
    }
    lmx = mx; lmy = my;
  }, { passive: true });
  const drawStar = (c, x, y, s) => { c.beginPath(); c.moveTo(x, y - s); c.bezierCurveTo(x + s * .14, y - s * .32, x + s * .32, y - s * .14, x + s, y); c.bezierCurveTo(x + s * .32, y + s * .14, x + s * .14, y + s * .32, x, y + s); c.bezierCurveTo(x - s * .14, y + s * .32, x - s * .32, y + s * .14, x - s, y); c.bezierCurveTo(x - s * .32, y - s * .14, x - s * .14, y - s * .32, x, y - s); c.fill(); };
  const drawTrail = (now) => {
    tctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i], a = (now - p.t) / (p.star ? 900 : 600);
      if (a >= 1) { parts.splice(i, 1); continue; }
      tctx.globalAlpha = (1 - a) * (p.star ? 1 : .8); tctx.fillStyle = '#f2edc7';
      if (p.star) drawStar(tctx, p.x, p.y + a * 6, p.s * (1 - a * .5));
      else { tctx.beginPath(); tctx.arc(p.x, p.y + a * 4, p.s * (1 - a * .4), 0, TAU); tctx.fill(); }
    }
    tctx.globalAlpha = 1;
  };

  /* ---------- menu (opens on hover, click toggles for touch) ---------- */
  const menu = $('#menu'); let mclose = 0;
  menu.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(mclose); menu.classList.add('open'); } });
  menu.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') mclose = setTimeout(() => menu.classList.remove('open'), 120); });
  $('.mt', menu).addEventListener('click', () => menu.classList.toggle('open'));
  $$('.links a', menu).forEach((a) => a.addEventListener('click', () => menu.classList.remove('open')));

  /* ---------- hero stickers: sway, bob, ring + text spin ---------- */
  const sw = [
    [$('.s-burst .sway'), 3.0, 3.2, 7.4, 0, 0, 1], [$('.s-star .sway'), 6.8, 2.4, 8.2, 2.1, 0, 1],
    [$('.s-four .sway'), 14.0, 3.0, 6.1, 1.2, 7, 4.3], [$('.s-flower .sway'), 3.8, 2.6, 6.6, 4.0, 8, 4.7]];
  const ring = $('.s-burst .ring'), hire = $('.s-flower .stxt');
  const stickers = (t) => {
    for (const [el, base, amp, per, ph, bob, bper] of sw) el.style.transform = `translateY(${(bob * Math.sin(TAU * t / bper + ph)).toFixed(2)}px) rotate(${(base + amp * Math.sin(TAU * t / per + ph)).toFixed(2)}deg)`;
    ring.style.transform = `rotate(${(-55 - 12.5 * t) % 360}deg)`;
    hire.style.transform = `translate(-50%, -50%) rotate(${(150 - 24 * t) % 360}deg)`;
  };

  /* ---------- split text + spring reveal ---------- */
  const SA = 4.6, SW = 20.5;
  const spring = (t) => (t <= 0 ? 0 : 1 - Math.exp(-SA * t) * (Math.cos(SW * t) + (SA / SW) * Math.sin(SW * t)));
  const splits = [];
  $$('.split').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    const chars = [];
    words.forEach((w, i) => {
      const ws = document.createElement('span'); ws.className = 'w';
      for (const c of w) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; ws.appendChild(s); chars.push(s); }
      el.appendChild(ws); if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    splits.push({ el, chars, t0: 0, done: false });
  });
  const splitIO = new IntersectionObserver((ents) => ents.forEach((e) => {
    if (!e.isIntersecting) return; const s = splits.find((x) => x.el === e.target);
    if (s && !s.t0) s.t0 = performance.now(); splitIO.unobserve(e.target);
  }));
  splits.forEach((s) => splitIO.observe(s.el));
  const runSplits = (now) => {
    for (const s of splits) {
      if (!s.t0 || s.done) continue;
      const el = (now - s.t0) / 1000; let all = true;
      s.chars.forEach((c, i) => {
        const t = el - i * 0.005;
        if (t > 2.2) { if (c.style.transform !== 'none') c.style.transform = 'none'; return; }
        all = false; const x = spring(t);
        c.style.transform = `scale(${x.toFixed(4)}) rotateY(${(10 * (1 - x)).toFixed(3)}deg)`;
      });
      if (all) { s.done = true; s.el.classList.add('done'); }
    }
  };

  /* ---------- logo wave ticker ---------- */
  const tickWrap = $('.ticker-wrap'), ticker = $('.ticker');
  let logos = $$('.logo', ticker), arcTab = [], arcLen = 0, waveCfg = null;
  const buildWave = () => {
    const W = tickWrap.clientWidth, ph = PHONE();
    const lw = ph ? 115 : 158, A = ph ? 22 : 128, lam = ph ? 520 : 735, y0 = ph ? 70 : 171, x0 = ph ? 40 : 110, gap = ph ? 92 : 183;
    waveCfg = { lw, A, lam, y0, x0, gap };
    const xa = -lw - 30, xb = W + 30; arcTab = []; let s = 0, px = xa, py = y0 - A * Math.cos(TAU * (xa - x0) / lam);
    for (let x = xa; x <= xb; x += 2) { const y = y0 - A * Math.cos(TAU * (x - x0) / lam); s += Math.hypot(x - px, y - py); arcTab.push([s, x, y]); px = x; py = y; }
    arcLen = s;
    const need = Math.ceil(arcLen / gap);
    while (logos.length < need) { const c = logos[logos.length % 5].cloneNode(true); ticker.appendChild(c); logos.push(c); }
    logos.forEach((l, i) => { l.style.display = i < need ? '' : 'none'; });
    waveCfg.n = need; waveCfg.loop = need * gap;
  };
  const atArc = (s) => { let lo = 0, hi = arcTab.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (arcTab[m][0] < s) lo = m + 1; else hi = m; } return arcTab[lo]; };
  const runWave = (t) => {
    if (!waveCfg) return; const { n, gap, loop, lw } = waveCfg;
    for (let i = 0; i < n; i++) {
      let s = (i * gap - 70 * t) % loop; if (s < 0) s += loop;
      if (s > arcLen) { logos[i].style.transform = 'translate(-999px,0)'; continue; }
      const [, x, y] = atArc(s); logos[i].style.transform = `translate(${(x).toFixed(1)}px, ${(y).toFixed(1)}px)`;
    }
  };
  new IntersectionObserver((ents, io) => ents.forEach((e) => { if (e.isIntersecting) { ticker.style.transition = 'transform 1.3s cubic-bezier(.2,.8,.2,1)'; ticker.style.transform = 'translateY(0)'; io.disconnect(); } })).observe(tickWrap);

  /* ---------- project ticker (100 px/s, endless) ---------- */
  const pgrid = $('.pgrid'); let pLoop = 0;
  const sizeProjects = () => { const items = $$('.pitem', pgrid); const half = items.length / 2; pLoop = items[half].offsetLeft - items[0].offsetLeft; };
  const runProjects = (t) => {
    if (PHONE()) { pgrid.style.transform = ''; return; }
    const x = -((720 + 100 * t) % pLoop); pgrid.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
  };

  /* ---------- service cards: scroll-linked unrotate + falling tags ---------- */
  const M = window.Matter;
  const svc = $$('.scard').map((card) => ({ card, item: card.closest('.sitem'), dir: +card.dataset.dir, tags: $$('.tag', card), p: 0, world: null, dropAt: 0, bodies: [] }));
  const startTags = (s) => {
    const W = s.card.clientWidth, H = s.card.clientHeight;
    const eng = M.Engine.create(); eng.gravity.y = 2.2;
    const wall = { isStatic: true, friction: .6 };
    M.Composite.add(eng.world, [M.Bodies.rectangle(W / 2, H + 30, W * 2, 60, wall), M.Bodies.rectangle(-30, H / 2 - 400, 60, H * 3, wall), M.Bodies.rectangle(W + 30, H / 2 - 400, 60, H * 3, wall)]);
    s.bodies = s.tags.map((tg, i) => {
      const w = tg.offsetWidth, h = tg.offsetHeight;
      const b = M.Bodies.rectangle(40 + w / 2 + Math.random() * (W - w - 80), -50 - i * 34 - Math.random() * 24, w, h, { chamfer: { radius: 10 }, restitution: .25, friction: .5, frictionAir: .012, angle: (Math.random() - .5) * .7 });
      M.Body.setAngularVelocity(b, (Math.random() - .5) * .05);
      return [tg, b, w, h];
    });
    M.Composite.add(eng.world, s.bodies.map((x) => x[1]));
    s.world = eng;
  };
  const runServices = (now, dt) => {
    const H = vh(), span = PHONE() ? .34 * H : .428 * H;
    for (const s of svc) {
      const r = s.item.getBoundingClientRect();
      const p = clamp((H - r.top) / span, 0, 1);
      if (p !== s.p) { s.p = p; s.card.style.transform = p >= 1 ? 'none' : `scale(${(.7 + .3 * p).toFixed(4)}) rotate(${(30 * s.dir * (1 - p)).toFixed(3)}deg)`; }
      if (!s.dropAt && r.top < H && r.bottom > 0) s.dropAt = now + 650;
      if (s.dropAt && !s.world && now >= s.dropAt) startTags(s);
      if (s.world && r.bottom > -200 && r.top < H + 200) {
        M.Engine.update(s.world, Math.min(dt, 34));
        for (const [tg, b, w, h] of s.bodies) tg.style.transform = `translate(${(b.position.x - w / 2).toFixed(1)}px, ${(b.position.y - h / 2).toFixed(1)}px) rotate(${b.angle.toFixed(4)}rad)`;
      }
    }
  };

  /* ---------- big outline words (services / archive) drawn to fit ---------- */
  const words = $$('.big-word').map((el) => { const c = document.createElement('canvas'); el.appendChild(c); return { el, c, word: el.dataset.word }; });
  const drawWords = () => {
    const ph = PHONE();
    for (const w of words) {
      const W = w.el.clientWidth, H = w.el.clientHeight, d = Math.min(2, devicePixelRatio || 1);
      w.c.width = W * d; w.c.height = H * d; const g = w.c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      // targets measured on the reference (fractions of width / viewport height)
      const T = w.word === 'services'
        ? (ph ? { l: .064, r: .946, base: .76, xh: .115 } : { l: 34 / 1440, r: 1407 / 1440, base: 595 / 900, xh: 318 / 900 })
        : (ph ? { l: 14 / 382, r: 369 / 382, base: .547, xh: .083 } : { l: 35 / 1432, r: 1398 / 1432, base: 600 / 900, xh: 310 / 900 });
      g.font = '500 100px Fr'; const m = g.measureText(w.word), xm = g.measureText('x');
      const inkW = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, sx = ((T.r - T.l) * W) / inkW;
      const sy = (T.xh * H) / (xm.actualBoundingBoxAscent * 1);
      g.fillStyle = '#ff9ee4'; g.save(); g.translate(T.l * W + m.actualBoundingBoxLeft * sx, T.base * H); g.scale(sx, sy); g.fillText(w.word, 0, 0); g.restore();
    }
  };

  /* ---------- archive fan-out ---------- */
  const FAN = [[.6, 511, 246], [.5, 314, 306], [.5, 502, -211], [.55, 297, -291], [.6, -346, 257], [.6, -515, 328], [.6, -498, -211], [.6, -266, -179]];
  const FAN_P = [[.6, 116, 85], [.5, 149, 147], [.5, 158, -101], [.55, 136, -195], [.6, -129, 20], [.6, -131, 182], [.6, -124, -180], [.6, -150, -100]];
  const abot = $('.arch-bottom'), acards = $$('.acard:not(.insta)');
  const runArchive = () => {
    const r = abot.getBoundingClientRect(), q = clamp(-r.top / (r.height - vh()), 0, 1);
    const F = PHONE() ? FAN_P : FAN;
    acards.forEach((c, i) => { const [s, x, y] = F[i]; c.style.transform = q <= 0 ? 'none' : `translate(${(x * q).toFixed(2)}px, ${(y * q).toFixed(2)}px) scale(${(1 - (1 - s) * q).toFixed(4)})`; });
  };

  /* ---------- appear blocks ---------- */
  const apIO = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); apIO.unobserve(e.target); } }));
  $$('.appear').forEach((el) => apIO.observe(el));

  /* ---------- footer petals (matter.js) ---------- */
  const foot = $('#foot'), pc = $('#petals'), pg = pc.getContext('2d');
  const WORDS = ['Glow', 'Buzz', 'Hype', 'Fresh', 'Bold', 'Play', 'Glow', 'Buzz', 'Hype', 'Fresh', 'Bold', 'Play', 'Glow', 'Buzz', 'Hype', 'Play', 'Bold', 'Fresh'];
  let pEng = null, petals = [], fW = 0, fH = 0, pmx = -999, pmy = -999, ppx = -999, ppy = -999;
  const petalPath = new Path2D(polar(160, (t) => 50 * (0.86 + 0.14 * Math.pow(Math.abs(Math.cos(4 * t)), .55)), 0, 0));
  const buildPetals = () => {
    fW = foot.clientWidth; fH = foot.clientHeight; const d = Math.min(2, devicePixelRatio || 1);
    pc.width = fW * d; pc.height = fH * d; pg.setTransform(d, 0, 0, d, 0, 0);
    pEng = M.Engine.create(); pEng.gravity.y = 1;
    const wall = { isStatic: true, friction: .4 };
    M.Composite.add(pEng.world, [M.Bodies.rectangle(fW / 2, fH + 50, fW * 3, 100, wall), M.Bodies.rectangle(-50, 0, 100, fH * 6, wall), M.Bodies.rectangle(fW + 50, 0, 100, fH * 6, wall)]);
    const ph = PHONE(), n = ph ? 9 : 13;
    petals = [];
    for (let i = 0; i < n; i++) {
      const r = ph ? 46 + Math.random() * 12 : 64 + Math.random() * 18;
      const b = M.Bodies.circle(r + Math.random() * (fW - 2 * r), -150 - i * (ph ? 90 : 140) - Math.random() * 60, r * .93, { restitution: .35, friction: .3, frictionAir: .008, density: .0012 });
      M.Body.setAngle(b, Math.random() * TAU); petals.push({ b, r, word: WORDS[i % WORDS.length] });
    }
    M.Composite.add(pEng.world, petals.map((p) => p.b));
  };
  foot.addEventListener('pointermove', (e) => { const r = foot.getBoundingClientRect(); pmx = e.clientX - r.left; pmy = e.clientY - r.top; });
  foot.addEventListener('pointerleave', () => { pmx = pmy = ppx = ppy = -999; });
  const runPetals = (dt) => {
    if (!pEng) return;
    const fr = foot.getBoundingClientRect();
    if (pmx > -999 && ppx > -999) {
      const vx = (pmx - ppx), vy = (pmy - ppy);
      for (const p of petals) {
        const dx = p.b.position.x - pmx, dy = p.b.position.y - pmy, dist = Math.hypot(dx, dy), R = p.r + 34;
        if (dist < R) {
          const nx = dx / (dist || 1), ny = dy / (dist || 1), sp = Math.hypot(vx, vy);
          M.Body.setVelocity(p.b, { x: p.b.velocity.x * .4 + vx * .3 + nx * 3, y: Math.min(p.b.velocity.y * .4 + vy * .3 + ny * 3, -2.5 - sp * .22) });
          M.Body.setAngularVelocity(p.b, (Math.random() - .5) * .2);
        }
      }
    }
    ppx = pmx; ppy = pmy;
    M.Engine.update(pEng, Math.min(dt, 34));
    if (fr.bottom < 0 || fr.top > vh()) return;
    pg.clearRect(0, 0, fW, fH);
    for (const p of petals) {
      pg.save(); pg.translate(p.b.position.x, p.b.position.y); pg.rotate(p.b.angle); const k = p.r / 50; pg.scale(k, k);
      pg.fillStyle = '#ff9ee4'; pg.fill(petalPath);
      pg.fillStyle = '#ffbdee'; pg.font = '600 19px "Cal Sans", sans-serif'; pg.textAlign = 'center'; pg.textBaseline = 'middle'; pg.fillText(p.word, 0, 1);
      pg.restore();
    }
  };

  /* ---------- loop ---------- */
  const T0 = performance.now(); let last = T0;
  const frame = (now) => {
    const dt = now - last; last = now; const t = (now - T0) / 1000;
    stickers(t); runSplits(now); runWave(t); runProjects(t); runServices(now, dt); runArchive(); runPetals(dt); drawTrail(now);
    requestAnimationFrame(frame);
  };
  const layout = () => { setMask(); sizeTrail(); buildWave(); sizeProjects(); drawWords(); };
  document.fonts.ready.then(() => { layout(); buildPetals(); requestAnimationFrame(frame); });
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); buildPetals(); }, 150); });
})();
