// DOM behaviour for the Your Studio page: loader, text scramble, header widgets, theme, sound,
// passcode, phone menu, scroll UI, warp-section text phases; starts the WebGL layer.
import { createScene } from './scene.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), scroller = $('#scroller'), content = $('#content');
const LIME = 'rgb(192, 254, 4)', LIME2 = 'rgb(223, 255, 129)';
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*()_+-=[]{};:<>/?~^';
const rg = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- scramble ----------
const jobs = new Set();
function scramble(el, text, { delay = 0, spread, life = 420, keep = false } = {}) {
  text = text ?? el.dataset.txt ?? el.textContent; el.dataset.txt = text;
  const chars = [...text]; const n = chars.length;
  const sp = spread ?? Math.min(n * 55, 1000);
  el.textContent = '';
  const spans = chars.map((c, i) => { const s = document.createElement('span'); s.textContent = c === ' ' ? ' ' : c; if (c !== ' ') s.style.opacity = '0'; el.appendChild(s); return { s, c, st: delay + (i / Math.max(1, n)) * sp, last: 0 }; });
  const job = { el, spans, t0: performance.now(), life, text, keep };
  for (const j of jobs) if (j.el === el) jobs.delete(j);
  jobs.add(job); kick();
  return job;
}
let ticking = false;
function kick() { if (!ticking) { ticking = true; requestAnimationFrame(tickScr); } }
function tickScr(now) {
  for (const j of jobs) {
    const t = now - j.t0; let all = true;
    for (const o of j.spans) {
      if (o.c === ' ') continue;
      const k = t - o.st;
      if (k < 0) { all = false; continue; }
      if (k < j.life) {
        all = false; o.s.style.opacity = '';
        if (now - o.last > 55) { o.s.textContent = rg(); o.last = now; }
        o.s.style.color = k < j.life / 2 ? LIME : LIME2;
      } else if (o.s.style.color || o.s.textContent !== o.c) { o.s.textContent = o.c; o.s.style.color = ''; o.s.style.opacity = ''; }
    }
    if (all) { jobs.delete(j); if (!j.keep) j.el.textContent = j.text; }
  }
  if (jobs.size) requestAnimationFrame(tickScr); else ticking = false;
}
function fadeChars(el) { // per-char fade, random delay < .35s, .23s each
  const txt = el.textContent; el.textContent = '';
  for (const c of txt) { const s = document.createElement('span'); s.className = 'ch out'; s.textContent = c; s.style.animationDelay = (Math.random() * 0.35).toFixed(3) + 's'; el.appendChild(s); }
}

// ---------- header widgets ----------
const pad4 = (v) => String(Math.max(0, Math.round(v))).padStart(4, '0');
const coordsEl = $('#coords span');
addEventListener('pointermove', (e) => {
  if (coordsEl && !coordsEl.dataset.busy) coordsEl.textContent = `${pad4(e.clientX)} X ${pad4(e.clientY)} Y`;
  cur.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
});
const cur = $('#cur');

let temp = '';
const tz = 'Europe/Lisbon';
const hhmm = () => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const gmt = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find((x) => x.type === 'timeZoneName'); const v = (p ? p.value : 'GMT').replace('GMT', ''); return 'GMT' + (v || '+0'); };
let footMode = false;
const clockTxt = () => footMode ? 'YOUR STUDIO (C) 2026' : `${gmt()} LIS ${hhmm()}${temp ? ' ' + temp : ''}`;
const clockMTxt = () => footMode ? 'YOUR STUDIO (C) 2026' : `${hhmm()}${temp ? ' ' + temp : ''}`;
function updClock(force) {
  for (const [el, f] of [[$('.js-clock'), clockTxt], [$('.js-clock-m'), clockMTxt], [$('.js-clock-m2'), clockMTxt]]) {
    if (!el) continue; const v = f(); if (force) scramble(el, v, { spread: 500 }); else if (![...jobs].some((j) => j.el === el)) el.textContent = v; el.dataset.txt = v;
  }
}
fetch('https://api.open-meteo.com/v1/forecast?latitude=38.72&longitude=-9.14&current=temperature_2m').then((r) => r.json()).then((j) => { const v = j?.current?.temperature_2m; if (typeof v === 'number') { temp = Math.round(v) + '°C'; updClock(); } }).catch(() => {});
setInterval(() => updClock(), 10000);

// theme
const themes = ['system', 'light', 'dark'], tl = { system: 'A', light: 'L', dark: 'D' };
let theme = 'system', scene = null;
const mq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const dark = theme === 'dark' || (theme === 'system' && mq.matches);
  document.documentElement.classList.toggle('dark', dark); document.documentElement.classList.toggle('light', !dark);
  for (const el of $$('.js-theme')) { el.setAttribute('aria-label', 'Theme: ' + theme); el.firstElementChild.textContent = `THEME[${tl[theme]}]`; }
  scene && scene.setLight(!dark);
}
mq.addEventListener('change', applyTheme);
for (const el of $$('.js-theme')) el.addEventListener('click', () => { theme = themes[(themes.indexOf(theme) + 1) % 3]; applyTheme(); });

// sound: generative pad (own WebAudio, no files)
let soundOn = true, ac = null, master = null, spin = 0;
function startAudio() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(master); master.connect(ac.destination);
  const chords = [[220, 277.2, 329.6, 415.3], [196, 246.9, 293.7, 370], [174.6, 220, 261.6, 329.6], [196, 246.9, 311.1, 392]];
  const voices = chords[0].map(() => { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o2.type = 'sine'; o2.detune.value = 7; g.gain.value = 0.05; o.connect(g); o2.connect(g); g.connect(lp); o.start(); o2.start(); return [o, o2]; });
  let ci = 0; const step = () => { const ch = chords[ci++ % chords.length]; voices.forEach(([o, o2], i) => { o.frequency.setTargetAtTime(ch[i], ac.currentTime, 0.6); o2.frequency.setTargetAtTime(ch[i] * 2, ac.currentTime, 0.6); }); };
  step(); setInterval(step, 4200);
}
function setSound(on) {
  soundOn = on;
  for (const el of $$('.js-sound')) { el.setAttribute('aria-pressed', String(on)); el.setAttribute('aria-label', on ? 'Sound playing, click to pause' : 'Sound paused, click to play'); }
  if (ac && master) master.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.3);
}
for (const el of $$('.js-sound')) el.addEventListener('click', (e) => { e.stopPropagation(); if (!ac) startAudio(); setSound(!soundOn); });
const firstGesture = () => { if (soundOn) { startAudio(); setSound(true); } removeEventListener('pointerdown', firstGesture); removeEventListener('keydown', firstGesture); };
addEventListener('pointerdown', firstGesture); addEventListener('keydown', firstGesture);
setInterval(() => { const c = soundOn ? '|/-\\'[spin++ % 4] : ' '; for (const el of $$('.js-sound')) el.firstElementChild.textContent = `SOUND[${c}]`; }, 160);

// passcode
const pass = $('#pass'), dots = $$('#pass .dots i'), lock = $('#lock'); let code = '';
const drawDots = () => dots.forEach((d, i) => { d.classList.toggle('f', i < code.length); d.classList.toggle('cur', i === code.length); });
function openPass() { code = ''; drawDots(); pass.classList.add('on'); pass.setAttribute('aria-hidden', 'false'); $('#passin').focus({ preventScroll: true }); }
function closePass() { pass.classList.remove('on'); pass.setAttribute('aria-hidden', 'true'); }
lock.addEventListener('click', openPass); lock.addEventListener('keydown', (e) => { if (e.key === 'Enter') openPass(); });
pass.addEventListener('click', closePass);
addEventListener('keydown', (e) => {
  if (!pass.classList.contains('on')) return;
  if (e.key === 'Escape') return closePass();
  if (e.key === 'Backspace') { code = code.slice(0, -1); return drawDots(); }
  if (/^[0-9]$/.test(e.key) && code.length < 4) {
    code += e.key; drawDots();
    if (code.length === 4) setTimeout(() => {
      if (code === '2026') { closePass(); lock.replaceWith(Object.assign(document.createElement('span'), { textContent: 'Nimbus' })); }
      else { pass.classList.add('shake'); setTimeout(() => { pass.classList.remove('shake'); code = ''; drawDots(); }, 420); }
    }, 180);
  }
});

// phone menu + nav
const lenis = new window.Lenis({ wrapper: scroller, content, lerp: 0.1, smoothWheel: true });
window.lenis = lenis;
function go(target) { if (target === 'top') return lenis.scrollTo(0, { duration: 1.6 }); const el = $(target); if (el) lenis.scrollTo(el, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) }); }
for (const el of $$('[data-go]')) el.addEventListener('click', (e) => { e.preventDefault(); app.classList.remove('menu-open'); go(el.dataset.go); });
$('#logo').addEventListener('click', (e) => { e.preventDefault(); go('top'); });
$('#burger').addEventListener('click', () => app.classList.toggle('menu-open'));
$('#totop').addEventListener('click', () => go('top'));
for (const a of $$('.card')) a.addEventListener('click', (e) => e.preventDefault());

// grid overlay
function drawGrid() {
  const W = innerWidth, H = innerHeight, lg = W >= 1024, px = lg ? 56 : 16;
  const xs = [0, 1, 2, 3].map((k) => px + k * (W - 2 * px) / 3 + 0.5), ys = [H / 3, 2 * H / 3 + (lg ? 12 : 0)];
  let v = '', h = '', p = '';
  for (const x of xs) { v += `M${x} 0V${ys[0] - 12}M${x} ${ys[0] + 12}V${ys[1] - 12}M${x} ${ys[1] + 12}V${H}`; }
  for (const y of ys) { let x0 = 0; for (const x of xs) { h += `M${x0} ${y}H${x - 12}`; x0 = x + 12; } h += `M${x0} ${y}H${W}`; for (const x of xs) p += `M${x} ${y - 6}V${y + 6}M${x - 6} ${y}H${x + 6}`; }
  const s = $('#gridsvg'); s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = `<path d="${v}" stroke="rgba(255,255,255,0.1)" stroke-width="1" fill="none"/><path d="${h}" stroke="rgba(255,255,255,0.1)" stroke-width="1" fill="none"/><path d="${p}" stroke="#FFFFFF" stroke-width="1" fill="none" opacity="0.4"/>`;
}
drawGrid(); addEventListener('resize', drawGrid);

// signature draw
const sig = $('#sig');
{ let d = 0; for (const p of $$('.sp', sig)) { const L = p.getTotalLength(); const t = Math.max(0.12, L / 700); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.setProperty('--d', d.toFixed(2) + 's'); p.style.setProperty('--t', t.toFixed(2) + 's'); d += t * 0.92; } }
new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) sig.classList.add('is-drawing'); }, { threshold: 0.35 }).observe($('.ab-img'));

// footer scrambles
let footDone = false;
new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && !footDone) { footDone = true; $$('#contact [data-scr]').forEach((el, i) => scramble(el, null, { delay: i < 4 ? i * 320 : 700, life: 520 })); } }, { threshold: 0.6 }).observe($('#contact'));

// ---------- warp-section text phases ----------
const stkTxt = $('#stktxt'), labels = $$('#labels > span'), rings = $('#rings'), stk = $('#stk');
const PH = { A: ['Build', 'with', 'intent'], B: ['Build', 'with a', 'steady hand'], D: ['Human-first', 'always'] };
let phase = null;
function setPhase(p) {
  if (p === phase) return; const prev = phase; phase = p;
  if (!p) { for (const l of $$('.ln', stkTxt)) fadeChars(l); return; }
  const lines = PH[p]; const old = $$('.ln', stkTxt);
  stkTxt.textContent = '';
  lines.forEach((t, i) => { const l = document.createElement('span'); l.className = 'ln'; stkTxt.appendChild(l); scramble(l, t, { delay: prev && old.length ? 0 : i * 120, spread: Math.min(t.length * 45, 600), life: 380 }); });
}
let labOn = false;
const labTxt = labels.map((l) => l.innerHTML.split('<br>'));
labels.forEach((l) => { l.textContent = ''; });
function setLabels(on) {
  if (on === labOn) return; labOn = on;
  labels.forEach((l, k) => {
    if (on) { l.textContent = ''; labTxt[k].forEach((t, i) => { const s = document.createElement('span'); s.style.display = 'block'; l.appendChild(s); scramble(s, t.replace('&amp;', '&'), { delay: k * 140 + i * 90, spread: 380, life: 360 }); }); }
    else for (const s of l.children) fadeChars(s);
  });
}
const LAB = [[0.506, 0.247], [0.66, 0.39], [0.12, 0.52], [0.277, 0.653]];
// lime rings: 7 ellipses on a 300 px sphere profile, 50 px apart; they enter one by one from the top (scroll 0-300 of
// 945), cycle downward (300-600), then leave at the bottom (600-945). Scroll progress = (u - 4) / 2 inside stage 4-6.
rings.setAttribute('viewBox', '0 0 344 344');
rings.innerHTML = '<defs><clipPath id="rclip"><polygon points="20,22 324,22 324,322 20,322"/></clipPath></defs><g clip-path="url(#rclip)">' +
  Array.from({ length: 7 }, () => '<ellipse cx="172" cy="22" rx="0" ry="0" stroke="#C0FE04" stroke-width="2" fill="none" vector-effect="non-scaling-stroke" visibility="hidden"/>').join('') + '</g>';
const ringEls = [...rings.querySelectorAll('ellipse')], ringProf = (h) => { const b = h - 150, c = 22500 - b * b; return c > 0 ? Math.sqrt(c) : 0; };
function drawRings(u) {
  const on = u >= 4 && u < 6; rings.style.display = on ? '' : 'none';
  if (!on) return;
  const c = Math.max(0, Math.min(1, (u - 4) / 2)) * 945, used = [];
  let stage = 0, e = c;
  if (c > 300) { if (c <= 600) { stage = 1; e = c - 300; } else { stage = 2; e = c - 600; } }
  const f = stage === 0 ? (e / 50) | 0 : 0;
  ringEls.forEach((el, b) => {
    let h = 0, vis = false;
    if (stage === 0) { if (e >= 50 * b) { h = e - (Math.min(f, 6) - b) * 50; vis = h > 0 && h < 300; } }
    else if (stage === 1) { h = ((e + 50 * b) % 300 + 300) % 300; vis = h > 0 && h < 300; }
    else { h = e + 50 * b; vis = h > 0 && h < 300; }
    const rx = vis ? ringProf(h) : 0;
    if (!vis || rx <= 0 || used.some((v) => Math.abs(v - h) < 0.5)) { el.setAttribute('visibility', 'hidden'); return; }
    used.push(h); el.setAttribute('visibility', 'visible'); el.setAttribute('cy', 22 + h); el.setAttribute('rx', rx); el.setAttribute('ry', 0.1 * rx);
  });
}

// ---------- per-frame UI ----------
const sthumb = $('#sthumb');
let stkTop = 0, footTop = 0;
const measure = () => { const st = scroller.scrollTop; stkTop = stk.getBoundingClientRect().top + st; footTop = $('#contact').getBoundingClientRect().top + st; scene && scene.measure(); };
addEventListener('resize', measure);
function ui(time) {
  lenis.raf(time);
  const y = scroller.scrollTop, H = innerHeight, W = innerWidth, max = scroller.scrollHeight - H;
  const p = max > 0 ? y / max : 0; sthumb.setAttribute('d', `M 16 ${6 + p * 168} V ${26 + p * 168}`);
  const u = (y - stkTop) / H;
  if (started) {
    setPhase(u < -0.2 ? null : u < 2 ? 'A' : u < 4 ? 'B' : u < 6 ? null : u < 8 ? 'D' : null);
    setLabels(u >= 4 && u < 6);
    const fm = y > footTop - H * 0.5; if (fm !== footMode) { footMode = fm; updClock(true); }
  }
  if (labOn) labels.forEach((l, i) => { const k = W < 768 ? 0.9 : 1; l.style.transform = `translate(${Math.min(LAB[i][0] * W, W - l.offsetWidth - 16) * k + (1 - k) * 16}px,${LAB[i][1] * H}px)`; });
  drawRings(u);
  cur.classList.toggle('on', W >= 1024 && y > H * 0.9 && y < footTop - H * 0.3);
  requestAnimationFrame(ui);
}

// ---------- boot ----------
let started = false;
const fill = $('#loadfill'), loaderEl = $('#loader');
const helloData = await (await fetch('assets/hello.json')).json();
const imgEls = $$('.js-gl');
scene = createScene({
  canvas: $('#gl'), scroller, helloData, imgEls, footerEl: $('#contact'), stkEl: stk, words: ['FOCUS', 'FLAIR'],
  stickerUrls: Array.from({ length: 12 }, (_, i) => `assets/stickers/s${String(i + 1).padStart(2, '0')}.png`),
  onProgress: () => {},
});
applyTheme(); updClock(); measure();
requestAnimationFrame(ui);
const tStart = performance.now();
await document.fonts.ready; await Promise.all(['400 16px tronica-mono', '700 16px tiktok', '900 100px tiktok', '400 16px mono'].map((f) => document.fonts.load(f)));
fill.style.width = '50%';
scene.makeBalloon(); scene.start();
await new Promise((r) => { const chk = () => { const [d, p] = scene.pendingCount(); if (d >= p || performance.now() - tStart > 8000) r(); else setTimeout(chk, 50); }; chk(); });
await new Promise((r) => setTimeout(r, Math.max(0, 1750 - performance.now(), 900 - (performance.now() - tStart))));
fill.style.width = '100%';
await new Promise((r) => setTimeout(r, 560));
loaderEl.style.opacity = '0';
await new Promise((r) => setTimeout(r, 260));
app.classList.remove('is-hidden'); $('#glwrap').classList.add('on'); measure(); started = true; scene.ready(); window.__scene = scene;
// reveal: header + hero scramble
$$('header [data-scr], .hrow1 [data-scr]').forEach((el) => scramble(el, null, { delay: 0 }));
$$('.h-big [data-scr]').forEach((el, i) => scramble(el, null, { delay: [0, 450, 1050][i] }));
