// Small page pieces: tweens, clocks, the nav's dotted mark, the cursor followers and tags, the sound and its chip,
// the brand logos' pixel swaps.
import { BRANDS, drawBrand } from './cards.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3.2), // ~ cubic-bezier(.16,1,.3,1)
  in: (t) => t * t * t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  lin: (t) => t,
};

// ---------- tweens ----------
const tweens = [];
export function tween(obj, key, to, dur, e = ease.out, delay = 0) {
  for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].obj === obj && tweens[i].key === key) tweens.splice(i, 1);
  return new Promise((res) => tweens.push({ obj, key, from: null, to, dur: Math.max(dur, 1e-4), e, delay, t: 0, res }));
}
export function stepTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i];
    if (w.delay > 0) { w.delay -= dt; continue; }
    if (w.from === null) w.from = w.obj[w.key];
    w.t += dt / w.dur;
    const k = w.e(clamp(w.t, 0, 1));
    w.obj[w.key] = lerp(w.from, w.to, k);
    if (w.t >= 1) { tweens.splice(i, 1); w.res(); }
  }
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- clocks ----------
export function startClocks() {
  const tick = () => {
    for (const el of $$('[data-tz]')) {
      const tz = el.dataset.tz;
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(new Date());
      const h = parts.find((p) => p.type === 'hour').value, m = parts.find((p) => p.type === 'minute').value, ap = parts.find((p) => p.type === 'dayPeriod').value;
      el.textContent = `${h}:${m}`;
      const a = $(`[data-ampm="${tz}"]`); if (a) a.textContent = ap.toUpperCase();
    }
  };
  tick(); setInterval(tick, 1000);
  for (const y of $$('[data-year]')) y.textContent = new Date().getFullYear();
}

// ---------- the nav's dotted mark under the active link ----------
export function markLink(route) {
  const links = $('.links'), mark = $('.links-mark');
  $$('.links a').forEach((a) => {
    const on = route === 'home' ? a.hasAttribute('data-home') : a.dataset.open === route;
    a.classList.toggle('is-active', on);
    if (on) {
      const W = links.offsetWidth, l = a.offsetLeft, r = W - (l + a.offsetWidth);
      mark.style.top = a.offsetTop + a.offsetHeight + 2 + 'px';
      mark.style.clipPath = `inset(0px ${r}px 0px ${l}px)`;
    }
  });
  if (!mark.style.transition) requestAnimationFrame(() => (mark.style.transition = 'clip-path .5s cubic-bezier(.16,1,.3,1)'));
}

// ---------- cursor followers ----------
const ICON = (d, extra = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" fill="currentColor" color="#a6a6a6"><path d="${d}" fill="none" stroke="#a6a6a6" stroke-width="1.3"/>${extra}</svg>`)}")`;
export const ICONS = {
  view: ICON('M1 4.4V1H4.4M3.2 3.2L5.2 5.2M13 4.4V1H9.6M10.8 3.2L8.8 5.2M1 9.6V13H4.4M3.2 10.8L5.2 8.8M13 9.6V13H9.6M10.8 10.8L8.8 8.8', '<circle cx="7" cy="7" r=".85" fill="#a6a6a6"/>'),
  close: ICON('M3 3L11 11M11 3L3 11'),
  previous: ICON('M8.5 2.5L4 7L8.5 11.5'),
  next: ICON('M5.5 2.5L10 7L5.5 11.5'),
  mail: ICON('M1.5 3.5H12.5V10.5H1.5ZM1.5 3.5L7 8L12.5 3.5'),
  phone: ICON('M4 1.5H10V12.5H4ZM6 10.5H8'),
  glass: ICON('M7 1L6 5L8.5 7L5.5 13M8.5 7L12.5 8.5M6 5L1.5 4'),
  filter: ICON('M7 1L7 3.4M7 4.6L7 5.8M7 13L7 10.6M7 9.4L7 8.2M1 7L3.4 7M4.6 7L5.8 7M13 7L10.6 7M9.4 7L8.2 7', '<circle cx="7" cy="7" r=".85" fill="#a6a6a6"/>'),
};
export const cursor = { x: -100, y: -100, tags: {} };
export function buildCursors() {
  const mk = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.appendChild(d); return d; };
  cursor.cube = mk('cursor-cube cursor-sound', '<i></i>');
  cursor.label = mk('cursor-label cursor-sound', '<span>Click to enable sound</span>');
  const names = { close: 'Close', previous: 'Previous work', next: 'Next work', mail: 'Send email', phone: 'Call the studio', glass: 'Break glass', view: 'View work' };
  for (const [k, txt] of Object.entries(names)) {
    const d = mk(`cursor-cube cursor-${k} cursor-tag`, `<i><span><b>${txt}</b></span></i>`);
    d.style.setProperty('--icon', ICONS[k]);
    cursor.tags[k] = d;
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { cursor.x = e.clientX; cursor.y = e.clientY; } }, { passive: true });
}
export function showTag(name) {
  for (const [k, d] of Object.entries(cursor.tags)) {
    const on = k === name;
    if (on !== d.classList.contains('is-shown')) d.classList.toggle('is-shown', on);
  }
}
export function placeCursors(soundOff, loading) {
  const tr = `translate(${cursor.x}px, ${cursor.y}px)`;
  cursor.cube.style.transform = tr; cursor.label.style.transform = tr;
  const show = soundOff && !loading && cursor.x > 0;
  cursor.cube.classList.toggle('is-shown', show); cursor.label.classList.toggle('is-shown', show);
  for (const d of Object.values(cursor.tags)) {
    d.style.transform = tr;
    d.classList.toggle('to-left', cursor.x > innerWidth - 170);
    d.classList.toggle('to-up', cursor.y > innerHeight - 70);
  }
}

// ---------- sound: an airy fall, made live (no audio files) ----------
export const sound = { on: false, ctx: null, levels: new Float32Array(9), speed: 0 };
function buildAudio() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  const an = ctx.createAnalyser(); an.fftSize = 64; master.connect(an);
  // wind: looped noise through a moving band-pass
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0);
  let b = 0; for (let i = 0; i < d.length; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 6 + (Math.random() * 2 - 1) * 0.05; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.7;
  const wind = ctx.createGain(); wind.gain.value = 0.55;
  src.connect(bp).connect(wind).connect(master); src.start();
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09; const lg = ctx.createGain(); lg.gain.value = 260; lfo.connect(lg).connect(bp.frequency); lfo.start();
  // a low hum underneath
  for (const [f, g] of [[55, 0.05], [82.4, 0.035], [110.2, 0.018]]) { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = g; o.connect(og).connect(master); o.start(); }
  // a rush that follows the scroll
  const rush = ctx.createGain(); rush.gain.value = 0; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
  src.connect(hp).connect(rush).connect(master);
  Object.assign(sound, { ctx, master, an, rush, bins: new Uint8Array(an.frequencyBinCount) });
}
export function setSound(on) {
  if (on && !sound.ctx) buildAudio();
  sound.on = on;
  if (sound.ctx) {
    if (on) sound.ctx.resume();
    sound.master.gain.setTargetAtTime(on ? 0.32 : 0, sound.ctx.currentTime, 0.25);
  }
  const btn = $('.sound');
  btn.classList.toggle('is-off', !on); btn.setAttribute('aria-pressed', on);
  $('.sound-label').textContent = on ? 'Sound on' : 'Sound off';
}
export function drawChip(dt) {
  if (sound.ctx && sound.on) {
    sound.an.getByteFrequencyData(sound.bins);
    sound.rush.gain.setTargetAtTime(clamp(sound.speed * 0.6, 0, 0.6), sound.ctx.currentTime, 0.1);
  }
  const L = sound.levels;
  for (let i = 0; i < 9; i++) {
    const target = sound.on && sound.bins ? (sound.bins[i + 1] / 255) * (0.6 + 0.4 * Math.sin(performance.now() / 300 + i)) : 0;
    L[i] += (target - L[i]) * Math.min(1, dt * 10);
  }
  const xs = [1.72, 3.88, 6.04, 8.74, 10.9, 13.24, 15.4, 17.47, 19.0], rx = [0.63, 0.67, 0.72, 1.53, 1.71, 1.71, 1.53, 1.26, 0.8];
  let d = '';
  for (let i = 0; i < 8; i++) {
    const ry = 0.5 + L[i] * 9, x0 = (xs[i] - rx[i]).toFixed(2), x1 = (xs[i] + rx[i]).toFixed(2), r = rx[i].toFixed(2), q = ry.toFixed(2);
    d += `M${x0} 12A${r} ${q} 0 1 0 ${x1} 12A${r} ${q} 0 1 0 ${x0} 12Z`;
  }
  d += 'M18.73 11.50H1.09V12.50H18.73Z';
  $('.chip svg path').setAttribute('d', d);
}

// ---------- brand logos: one slot at a time swaps, pixelating out and back in ----------
export function startBrands() {
  const slots = $$('.brand-logos canvas');
  const art = BRANDS.map((b) => { const c = document.createElement('canvas'); drawBrand(b, c); return c; });
  const shown = [0, 1, 2];
  const paint = (cv, src, block) => {
    cv.width = 392; cv.height = 150;
    const g = cv.getContext('2d'); g.clearRect(0, 0, 392, 150);
    if (block <= 1) { g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0); return; }
    const w = Math.max(1, Math.round(392 / block)), h = Math.max(1, Math.round(150 / block));
    const t = paint.tmp || (paint.tmp = document.createElement('canvas')); t.width = w; t.height = h;
    const tg = t.getContext('2d'); tg.clearRect(0, 0, w, h); tg.drawImage(src, 0, 0, w, h);
    g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, 392, 150);
  };
  slots.forEach((c, i) => { c.parentElement.style.setProperty('--i', i); paint(c, art[shown[i]], 1); });
  let slot = 0, next = 3;
  setInterval(() => {
    if (document.hidden) return;
    const cv = slots[slot], from = art[shown[slot]];
    while (shown.includes(next % art.length)) next++;
    const to = art[next % art.length]; shown[slot] = next % art.length; next++;
    const t0 = performance.now();
    const run = () => {
      const k = (performance.now() - t0) / 640;
      if (k < 0.45) paint(cv, from, 1 + Math.round(ease.in(k / 0.45) * 22));
      else paint(cv, to, 1 + Math.round((1 - ease.out(clamp((k - 0.45) / 0.55, 0, 1))) * 22));
      if (k < 1) requestAnimationFrame(run); else paint(cv, to, 1);
    };
    run();
    slot = (slot + 1) % 3;
  }, 2600);
}
