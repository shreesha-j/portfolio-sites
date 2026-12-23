// Your Studio — per-section behaviour: tool wheel, case ink reveal, wood cards, skills physics,
// testimonials, the brush stroke, the circle gate and the footer rotator.
(() => {
  const D = window.SITE, APP = window.APP, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const inView = (F, x, w, pad = 0) => F + 1440 > x - pad && F < x + w + pad;
  const hook = (f) => APP.hooks.push(f);
  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---------- shogi tiles (code-drawn) ----------
  const shogi = 'M50 3 L84 16 L96 97 L4 97 L16 16 Z';
  const tileSVG = (g, dark) => `<svg viewBox="0 0 100 100"><defs><pattern id="wp${dark ? 'd' : 'l'}" patternUnits="userSpaceOnUse" width="100" height="100"><image href="assets/wood.jpg" width="160" height="160" x="-30" y="-30" opacity="${dark ? 1 : .55}"/></pattern></defs>
    <path d="${shogi}" fill="${dark ? '#5b3520' : '#cdaa7c'}"/><path d="${shogi}" fill="url(#wp${dark ? 'd' : 'l'})" style="mix-blend-mode:multiply"/>
    <path d="${shogi}" fill="none" stroke="${dark ? '#2e1a0e' : '#a07a50'}" stroke-width="1.5" opacity=".7"/>
    <rect x="27" y="33" width="46" height="46" rx="10" fill="${dark ? '#f1dfc0' : '#24150b'}"/>
    <g transform="translate(36 41) scale(1.16)"><path d="${g}" fill="none" stroke="${dark ? '#3d2416' : '#e9cfa6'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  const glyph = (g) => (typeof g === 'number' ? D.glyphs[g] : g);

  // ---------- tech stack wheel: 12 tiles on a 318px ring, turning ~7.2°/s ----------
  const wheel = $('#wheel'); const sizes = [108, 100, 118];
  for (let k = 0; k < 12; k++) {
    const a = k % 6, b = Math.floor(k / 6), ang = -90 + a * 30 + b * 180, r = (ang * Math.PI) / 180, sz = sizes[a % 3];
    const t = document.createElement('div'); t.className = 'tile';
    t.style.cssText = `width:${sz}px;height:${sz}px;transform:translate(${318 * Math.cos(r) - sz / 2}px,${318 * Math.sin(r) - sz / 2}px) rotate(${ang + 90}deg)`;
    t.innerHTML = tileSVG(D.glyphs[(k * 5) % 12], false).replace(/wpl/g, 'wpt' + k);
    wheel.appendChild(t);
  }
  hook((F) => { if (inView(F, 1440, 1300)) wheel.style.transform = `rotate(${53 + ((performance.now() - APP.t0) / 1000) * 7.2}deg)`; });

  // ---------- case study: ink-spill reveal ----------
  const spill = $('.spill'), sx = spill.getContext('2d'), pic = $('.cm-pic'); let spilled = false;
  pic.style.opacity = 0;
  const doSpill = () => {
    spilled = true; const t0 = performance.now(); const blobs = Array.from({ length: 9 }, () => ({ x: 70 + rand() * 556, y: 50 + rand() * 355, r: 40 + rand() * 90, d: rand() * 300 }));
    const step = () => {
      const t = performance.now() - t0; sx.clearRect(0, 0, 696, 455);
      blobs.forEach((b) => { const k = clamp((t - b.d) / 900, 0, 1), fade = 1 - clamp((t - 700 - b.d) / 700, 0, 1); if (k <= 0) return;
        const g = sx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * (0.3 + k)); g.addColorStop(0, `rgba(40,38,34,${.5 * fade})`); g.addColorStop(.7, `rgba(40,38,34,${.25 * fade})`); g.addColorStop(1, 'rgba(40,38,34,0)');
        sx.fillStyle = g; sx.beginPath(); sx.arc(b.x, b.y, b.r * (0.3 + k), 0, 7); sx.fill(); });
      pic.style.opacity = clamp((t - 250) / 900, 0, 1);
      if (t < 1800) requestAnimationFrame(step); else sx.clearRect(0, 0, 696, 455);
    };
    requestAnimationFrame(step);
  };
  hook((F) => { if (!spilled && F + 1440 > 2375 + 100 + 300) doSpill(); });

  // ---------- wood cards: sheen + read more ----------
  $$('.wood').forEach((w) => {
    w.addEventListener('pointermove', (e) => { const r = w.getBoundingClientRect(); w.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%'); w.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%'); });
    const m = $('.more', w); if (m) m.addEventListener('click', () => { const s = $('.sum', w); const o = s.toggleAttribute('data-open'); m.textContent = o ? 'Read less' : 'Read more'; });
  });

  // ---------- skills wall: tiles + falling pills (Matter.js) ----------
  const skw = $('#skw'), grid = $('#skGrid');
  const pieces = D.tools.map(([name, g], i) => {
    const p = document.createElement('div'); p.className = 'piece'; p.dataset.i = i;
    p.innerHTML = `<div style="position:absolute;inset:0">${tileSVG(glyph(g), false).replace(/wpl/g, 'wps' + i)}</div><div class="dk" style="position:absolute;inset:0">${tileSVG(glyph(g), true).replace(/wpd/g, 'wpk' + i)}</div>`;
    grid.appendChild(p); return p;
  });
  // faint grid lines between the tiles
  (() => { const gx = 560 - 348, gy = 170, L = [];
    [144, 348, 552].forEach((x) => L.push(`<path d="M${gx + x} ${gy - 30} V${gy + 413 + 30}"/>`));
    [129, 282].forEach((y) => L.push(`<path d="M${gx - 40} ${gy + y} H${gx + 696 + 40}"/>`));
    $('#skLines').innerHTML = `<g stroke="#3d3d36" stroke-width="1.2" fill="none" stroke-dasharray="3 0">${L.join('')}</g>`; })();
  const pills = D.pills.map(([name, rel]) => { const el = document.createElement('div'); el.className = 'pill'; el.textContent = name; el.rel = rel; skw.appendChild(el); return el; });
  const M = window.Matter, eng = M.Engine.create({ gravity: { y: 1.1 } }); let dropped = false, bodies = [];
  const W = 1120, H = 770;
  M.Composite.add(eng.world, [M.Bodies.rectangle(W / 2, H + 30, W * 2, 60, { isStatic: true, friction: .9 }), M.Bodies.rectangle(-30, H / 2, 60, H * 3, { isStatic: true }), M.Bodies.rectangle(W + 30, H / 2, 60, H * 3, { isStatic: true })]);
  const drop = () => {
    dropped = true;
    pills.forEach((el, i) => {
      const w = el.offsetWidth, h = el.offsetHeight;
      const b = M.Bodies.rectangle(60 + rand() * (W - 120), -60 - i * 38 - rand() * 60, w, h, { chamfer: { radius: h / 2 - 1 }, friction: .6, frictionAir: .012, restitution: .15, density: .002, angle: (rand() - .5) * 0.9 });
      b.el = el; el.body = b; bodies.push(b); el.classList.add('in');
    });
    M.Composite.add(eng.world, bodies);
  };
  const lift = new Set(); let held = null, holdC = null;
  const place = () => bodies.forEach((b) => { b.el.style.transform = `translate(${b.position.x - b.el.offsetWidth / 2}px,${b.position.y - b.el.offsetHeight / 2}px) rotate(${b.angle}rad)`; });
  hook((F) => {
    if (!dropped && F > 2200) drop();
    if (!dropped || !inView(F, 4615, 1200, 200)) return;
    lift.forEach((b) => { // lifted pills ease up to a line under the first row and straighten
      let a = b.angle % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
      M.Body.setPosition(b, { x: b.position.x + (b.lx - b.position.x) * .12, y: b.position.y + (b.ly - b.position.y) * .12 }); M.Body.setAngle(b, a * .85);
    });
    M.Engine.update(eng, 1000 / 60); place();
  });
  const local = (e) => { const r = skw.getBoundingClientRect(), k = r.width / W; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
  const setHot = (els, on) => els.forEach((p) => p && p.toggleAttribute('data-hot', on));
  pieces.forEach((p, i) => {
    p.addEventListener('pointerenter', () => {
      setHot([p], true); p.setAttribute('data-tip', ''); p.insertAdjacentHTML('beforeend', `<span class="tip">${D.tools[i][0]}</span>`);
      let n = 0; pills.forEach((el) => { if (el.rel.includes(i) && el.body) { el.setAttribute('data-up', ''); const b = el.body; b.lx = clamp(b.position.x, 120, W - 120); b.ly = 455 - (n++ % 2) * 4; M.Body.setStatic(b, true); lift.add(b); } });
    });
    p.addEventListener('pointerleave', () => { setHot([p], false); p.removeAttribute('data-tip'); $$('.tip', p).forEach((t) => t.remove()); pills.forEach((el) => { el.removeAttribute('data-up'); }); lift.forEach((b) => { M.Body.setStatic(b, false); M.Body.setVelocity(b, { x: 0, y: 0 }); }); lift.clear(); });
  });
  pills.forEach((el) => {
    el.addEventListener('pointerenter', () => { el.setAttribute('data-hot', ''); setHot(el.rel.map((i) => pieces[i]), true); });
    el.addEventListener('pointerleave', () => { if (held && held.el === el) return; el.removeAttribute('data-hot'); setHot(el.rel.map((i) => pieces[i]), false); });
    el.addEventListener('pointerdown', (e) => {
      if (!el.body) return; e.preventDefault(); held = el.body; const p = local(e);
      holdC = M.Constraint.create({ pointA: p, bodyB: held, pointB: { x: p.x - held.position.x, y: p.y - held.position.y }, stiffness: .2, damping: .1, length: 0 });
      M.Composite.add(eng.world, holdC); el.setAttribute('data-up', ''); skw.classList.add('grabbing');
    });
  });
  addEventListener('pointermove', (e) => { if (holdC) holdC.pointA = local(e); });
  addEventListener('pointerup', () => {
    if (!holdC) return; M.Composite.remove(eng.world, holdC); holdC = null; const el = held.el; held = null; skw.classList.remove('grabbing');
    el.removeAttribute('data-up'); el.removeAttribute('data-hot'); setHot(el.rel.map((i) => pieces[i]), false);
  });

  // ---------- testimonials: strike the fake, write the real ----------
  const cols = $('.tst-cols');
  const strikeSVG = '<svg viewBox="0 0 100 60" preserveAspectRatio="none"><path pathLength="1" d="M0 20 C30 17 60 17 104 15" stroke="#8b2a22" stroke-width="3" fill="none" stroke-linecap="round"/><path pathLength="1" d="M-2 47 C25 45 50 44 76 43 C84 42 92 40 100 41" stroke="#8b2a22" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
  cols.innerHTML = D.quotes.map((q, c) => `<figure class="col">${c ? '<div class="dv"><svg viewBox="0 0 10 100" preserveAspectRatio="none"><path d="M5 0 C4 30 6 60 5 100" stroke="rgba(61,61,54,.28)" stroke-width="1.4" fill="none"/></svg><span class="bead"></span></div>' : ''}
    <p class="fake">${q.fake}<span class="strike">${strikeSVG}</span></p><span class="kidding">just kidding</span>
    <blockquote class="real">${q.real.split(' ').map((w) => `<span class="word" data-w="0">${w}</span>`).join(' ')}</blockquote><figcaption class="meta">${q.who}</figcaption></figure>`).join('');
  const colEls = $$('.col', cols), stage = $('#tstStage');
  hook((F) => {
    if (!inView(F, 5815, 2736, 100)) return;
    const pin = clamp(F - 5815, 0, 1296), p = pin / 1296; stage.style.transform = `translateX(${pin}px)`;
    colEls.forEach((col, c) => {
      const st = 0.1 + c * 0.13;
      $$('.strike path', col).forEach((pa, k) => (pa.style.strokeDashoffset = (1 - sm(st + k * .03, st + .05 + k * .03, p)).toFixed(3)));
      col.style.setProperty('--k', sm(st + .05, st + .09, p).toFixed(3));
      const ws = $$('.word', col), n = ws.length, a0 = .45 + c * .06, span = .15;
      ws.forEach((w, j) => { const v = clamp(((p - a0) / span) * n - j, 0, 1); w.dataset.w = v <= 0 ? '0' : v >= 1 ? '1' : 'p'; w.style.setProperty('--p', v.toFixed(3)); });
      col.style.setProperty('--m', sm(a0 + span, a0 + span + .04, p).toFixed(3));
    });
  });

  // ---------- results: the brush paints one long stroke while the panel is pinned ----------
  const bc = $('#brush'), bx = bc.getContext('2d'), pin = $('#brPin'), tool = $('#brTool'), texts = $$('.br-t');
  const dpr = Math.min(2, devicePixelRatio || 1); bc.width = 1440 * dpr; bc.height = 923 * dpr; bx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ctrl = [[92, 352], [300, 432], [470, 556], [650, 700], [860, 796], [1040, 768], [1168, 650], [1222, 482]];
  const path = []; // dense Catmull-Rom samples with arc length
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let t = 0; t < 1; t += 0.01) { const t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      path.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
  }
  path.push(ctrl[ctrl.length - 1]);
  const acc = [0]; for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const LEN = acc[acc.length - 1];
  const at = (s) => { let i = acc.findIndex((v) => v >= s); if (i <= 0) i = 1; const k = (s - acc[i - 1]) / (acc[i] - acc[i - 1] || 1); const a = path[i - 1], b = path[i]; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const width = (u) => 6 + 40 * sm(0, .16, u) + 8 * Math.sin(u * 17) * sm(.1, .3, u) - 10 * sm(.88, 1, u);
  const N = 15, bristle = Array.from({ length: 22 }, () => ({ off: rand() * 2 - 1, ph: rand() * 50, fr: .02 + rand() * .05, a: .45 + rand() * .5 }));
  const dots = Array.from({ length: 110 }, () => ({ u: .05 + rand() * .93, side: rand() < .5 ? -1 : 1, d: 26 + rand() * 80, r: .8 + rand() * rand() * 7 }));
  let drawn = 0;
  const paint = (uTo) => {
    const sTo = uTo * LEN;
    if (sTo < drawn - 1) { bx.clearRect(0, 0, 1440, 923); drawn = 0; }
    if (drawn === 0) { bx.fillStyle = 'rgba(28,28,26,.95)'; bx.beginPath(); bx.arc(92, 352, 6.5, 0, 7); bx.fill(); bx.fillRect(78, 351, 14, 1.6); }
    for (let s = drawn; s < sTo; s += 2) {
      const u = s / LEN, p = at(s), w = width(u), nx = -Math.sin(p.ang), ny = Math.cos(p.ang);
      if ((s | 0) % 4 < 2) for (let q = 0; q < 3; q++) { const o = (rand() * 2 - 1) * w * .8, rr = w * (.25 + rand() * .8); bx.fillStyle = `rgba(55,55,50,${(.012 + rand() * rand() * .12).toFixed(3)})`; bx.beginPath(); bx.arc(p.x + nx * o, p.y + ny * o, rr, 0, 7); bx.fill(); }
      bx.fillStyle = 'rgba(40,40,36,.025)'; bx.beginPath(); bx.arc(p.x, p.y, w * .5, 0, 7); bx.fill();
      bristle.forEach((b) => { const v = Math.sin(s * b.fr + b.ph) * .5 + .5; if (v < .4 && u > .08) return;
        const o = b.off * w * .5; bx.fillStyle = `rgba(30,30,28,${(b.a * (v - .3) * .7).toFixed(3)})`; bx.fillRect(p.x + nx * o - 1.4, p.y + ny * o - 1.4, 2.8, 2.8); });
      dots.forEach((d) => { if (Math.abs(d.u * LEN - s) < 1) { const q = at(s); bx.fillStyle = 'rgba(32,32,30,.8)'; bx.beginPath(); bx.arc(q.x - Math.sin(q.ang) * d.side * d.d, q.y + Math.cos(q.ang) * d.side * d.d, d.r, 0, 7); bx.fill(); } });
    }
    drawn = Math.max(drawn, sTo);
  };
  hook((F) => {
    if (!inView(F, 9791, 3400, 200)) return;
    const pinX = clamp(F - 9791, 0, 1960), p = pinX / 1960; pin.style.transform = `translateX(${pinX}px)`;
    const u = Math.max(0.0001, p); paint(u);
    const tip = at(u * LEN), ang = -62 - 28 * p + Math.sin(p * 9) * 3, pr = (F - 9791) / 1960;
    tool.style.transform = `translate(${tip.x - 30}px,${tip.y + 12 - 478}px) rotate(${ang + 90}deg) scale(1.7,1)`;
    texts.forEach((t) => { const [a, b] = t.dataset.r.split(',').map(Number);
      const op = (a <= 0 ? sm(-.14, -.03, pr) : sm(a, a + .05, pr)) * (1 - sm(b - .05, b, pr)), mid = (a + Math.min(b, 1)) / 2;
      t.style.opacity = op.toFixed(3); t.style.filter = `blur(${((1 - op) * 4).toFixed(2)}px)`; t.style.transform = `translateX(${((mid - p) * 60).toFixed(1)}px)`; });
  });

  // ---------- explore gate: draw a circle ----------
  const gate = $('#gate'), gc = $('.g-canvas', gate), gx = gc.getContext('2d'); gc.width = 920; gc.height = 920; gx.scale(2, 2);
  let stroke = null;
  const gpos = (e) => { const r = gc.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 460, y: ((e.clientY - r.top) / r.height) * 460 }; };
  gc.addEventListener('pointerdown', (e) => { if (gate.dataset.state === 'done') return; gc.setPointerCapture(e.pointerId); gx.clearRect(0, 0, 460, 460); stroke = [gpos(e)]; gate.dataset.state = 'drawing'; });
  gc.addEventListener('pointermove', (e) => {
    if (!stroke) return; const p = gpos(e), q = stroke[stroke.length - 1]; stroke.push(p);
    const sp = Math.hypot(p.x - q.x, p.y - q.y), w = clamp(13 - sp * .12, 7, 13);
    gx.strokeStyle = 'rgba(28,28,26,.92)'; gx.lineCap = 'round'; gx.lineWidth = w; gx.beginPath(); gx.moveTo(q.x, q.y); gx.lineTo(p.x, p.y); gx.stroke();
    gx.strokeStyle = 'rgba(28,28,26,.35)'; gx.lineWidth = 1; gx.beginPath(); gx.moveTo(q.x + w * .6, q.y + 1); gx.lineTo(p.x + w * .6, p.y + 1); gx.stroke();
  });
  const finish = () => {
    if (!stroke) return; const pts = stroke; stroke = null;
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    const rs = pts.map((p) => Math.hypot(p.x - cx, p.y - cy)), mr = rs.reduce((a, b) => a + b, 0) / rs.length;
    const sd = Math.sqrt(rs.reduce((a, r) => a + (r - mr) ** 2, 0) / rs.length);
    let sweep = 0; for (let i = 1; i < pts.length; i++) { let d = Math.atan2(pts[i].y - cy, pts[i].x - cx) - Math.atan2(pts[i - 1].y - cy, pts[i - 1].x - cx); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; sweep += d; }
    if (pts.length > 8 && mr > 55 && sd / mr < .25 && Math.abs(sweep) > 5.2) {
      gate.dataset.state = 'done'; setTimeout(() => (location.href = 'about/'), 1500);
    } else { gate.dataset.state = 'fail'; setTimeout(() => { gx.clearRect(0, 0, 460, 460); gate.dataset.state = 'idle'; }, 450); }
  };
  gc.addEventListener('pointerup', finish); gc.addEventListener('pointercancel', finish);

  // ---------- footer rotator ----------
  const fr = $('#frot'), out = $('.fr-cell', fr); let fi = 0, last = performance.now();
  const showLine = (dir) => {
    const old = $('.fr-out:not(.fr-gone)', out); if (old) { old.classList.add('fr-gone'); old.style.setProperty('--dir', dir); setTimeout(() => old.remove(), 500); }
    const p = document.createElement('p'); p.className = 'fr-out';
    p.innerHTML = D.footerLines[fi].split(' ').map((w, i) => `<span class="fr-word" style="--i:${i}">${w}</span>`).join(' ');
    out.appendChild(p); last = performance.now();
  };
  $('.fr-out', out).remove(); showLine(1);
  $('.next', fr).addEventListener('click', () => { fi = (fi + 1) % D.footerLines.length; showLine(1); });
  $('.prev', fr).addEventListener('click', () => { fi = (fi - 1 + D.footerLines.length) % D.footerLines.length; showLine(-1); });
  let seen = false;
  hook((F) => { const v = inView(F, 15044, 1400); if (v && !seen) last = performance.now(); seen = v; if (v && performance.now() - last > 4500) { fi = (fi + 1) % D.footerLines.length; showLine(1); } });

  // ---------- phone list (the short version reuses the desktop rows) ----------
  const pl = $('.ph-list'); if (pl) $$('.cs-list .row').forEach((r) => { const c = r.cloneNode(true); c.style.top = ''; pl.appendChild(c); });
  const sk = $('.ph-sk'); if (sk) sk.textContent = D.pills.map((p) => p[0]).join(' · ');
  // desktop rows sit at the reference offsets
  [241, 347, 453, 559, 677, 795].forEach((y, i) => { const r = $$('.cs-list .row')[i]; if (r) r.style.top = y - 241 + 'px'; });
})();
