// Your Studio — a gallery that falls round a figure in free fall. Boot, routes, interactions and the frame loop.
import * as THREE from 'three';
import { PROJECTS, VISUALS, CATEGORIES, CLIENTS, visualsFor, drawVisual, tintsOf } from './cards.js';
import { MainStage, FrontStage } from './world.js';
import { U, LOOK } from './figure.js';
import { Trail } from './trail.js';
import { $, $$, clamp, lerp, ease, tween, stepTweens, wait, startClocks, markLink, buildCursors, showTag, placeCursors, cursor, sound, setSound, drawChip, startBrands, ICONS } from './ui.js';

const html = document.documentElement, body = document.body;
const PINK = new THREE.Color('#ff295e'), WHITE = new THREE.Color('#ffffff');
const phone = () => innerWidth <= 640 || (innerWidth <= 1100 && innerHeight > innerWidth);

const S = {
  route: null, work: null, filter: 'Featured work',
  scroll: 0, turn: 0, speed: 0.5, boost: 0, vel: 0, lean: 0,
  burst: 1, fade: 1, hide: 0,
  front: false, frontOn: 0, groundPink: 0,
  fig: { spinY: 0, spinV: 0, tipX: 0, tipZ: 0, tipV: 0, flail: 1, bob: 0 },
  ptr: new THREE.Vector2(), ptrSmooth: new THREE.Vector2(), ptrIn: false,
  zeroG: false, ready: false, revealed: false,
  sweep: { v: 1 },
  about: { y: 0, target: 0 }, clients: { off: 0, target: 0 }, lb: { y: 0, target: 0 },
  pointer: { x: -1, y: -1, down: null, moved: 0 },
  trail: [],
};

// ---------- boot ----------
const trail = new Trail();
const main = new MainStage($('#gl'), trail);
const front = new FrontStage($('#gl-front'), $('.logo svg'), trail);
const behind = document.createElement('canvas'); // what lies behind him for the glass (About, Contact)
const behindTex = new THREE.CanvasTexture(behind); behindTex.colorSpace = THREE.SRGBColorSpace; behindTex.minFilter = THREE.LinearFilter; behindTex.generateMipmaps = false;
U.uBehind.value = behindTex;
if (CSS.supports('backdrop-filter', 'url(#edge-rgb-near)')) html.classList.add('can-edge-rgb');

function resize() {
  const w = innerWidth, h = innerHeight;
  main.resize(w, h); front.resize(w, h);
  const pr = main.renderer.getPixelRatio();
  U.uScreen.value.set(w * pr, h * pr);
  behind.width = Math.round(w / 2); behind.height = Math.round(h / 2);
  layoutAboutMark(); layoutClients();
  if (S.route) markLink(S.route);
}

// loader: on the pink, the mark flies in from the camera to a resting size at the centre (380 px wide on a
// 1600 x 900 frame), turns there in perspective, then flies out through the camera. Times are from the page's
// start (navigation), like the original's.
const loader = $('.loader');
const lmark = $('.logo svg').cloneNode(true);
lmark.removeAttribute('width'); lmark.removeAttribute('height');
Object.assign(lmark.style, { position: 'absolute', left: '50%', top: '50%', height: 'auto', color: '#000', transformOrigin: '50% 50%', willChange: 'transform', opacity: '0' });
loader.querySelector('canvas').style.display = 'none';
loader.appendChild(lmark);
loader.style.perspective = '1100px';
const lTop = lmark.querySelector('.logo-top'), lBottom = lmark.querySelector('.logo-bottom');
if (lTop) { lTop.style.transformBox = 'fill-box'; lTop.style.transformOrigin = '50% 50%'; }
// The mark's flight, read off the original's frames (60 fps): seconds since it starts, its scale against the
// resting size, the 2x2 shape it is drawn with (a b c d, a shear that reads as a turn in perspective) and its
// offset on a 1600 x 900 frame. At rest it is still and flat; the exit grows and shears it through the camera.
const FLY_IN = [[0, 21.84], [0.033, 16.82], [0.067, 12.09], [0.1, 8.24], [0.133, 5.65], [0.167, 4.24], [0.2, 3.66], [0.233, 3.0], [0.267, 2.36], [0.3, 1.87],
  [0.333, 1.49], [0.367, 1.245], [0.4, 1.141], [0.433, 1.109], [0.467, 1.084], [0.5, 1.063], [0.533, 1.046], [0.567, 1.033], [0.6, 1.022], [0.633, 1.013], [0.667, 1.007], [0.7, 1.003], [0.767, 1]];
const IN_SHAPE = [[0, [1.05, -0.15, -0.65, 1.04, -7.4, -6.3]], [0.067, [1.04, -0.34, -1.12, 1.33, -7.4, -5.4]], [0.133, [1.1, -0.53, -1.58, 1.68, -6.2, -4.4]], [0.2, [1.06, -0.5, -1.45, 1.64, -3.9, -3.5]],
  [0.267, [0.97, -0.32, -0.92, 1.33, -1.3, -3.4]], [0.333, [0.95, -0.11, -0.32, 1.09, 1.3, -3.2]], [0.4, [1, 0, 0, 1, 0, 0]]];
const FLY_OUT = [[0, 1], [0.017, 1.021], [0.05, 1.2], [0.083, 1.596], [0.117, 2.284], [0.15, 3.37], [0.183, 5.0], [0.217, 7.38], [0.25, 10.75], [0.283, 15.42], [0.317, 21.75]];
const OUT_SHAPE = [[0, [1, 0, 0, 1, 0, 0]], [0.083, [0.965, -0.055, -0.033, 1.04, -1.3, 15.9]], [0.183, [0.88, -0.21, -0.13, 1.16, 2.8, 27.1]], [0.25, [0.84, -0.31, -0.19, 1.26, 7.3, 27.1]], [0.317, [0.82, -0.39, -0.24, 1.34, 11.5, 26.2]]];
function track(tab, t) {
  if (t <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (t <= tab[i][0]) {
    const [t0, a] = tab[i - 1], [t1, b] = tab[i], u = (t - t0) / (t1 - t0);
    return Array.isArray(a) ? a.map((x, k) => x + (b[k] - x) * u) : Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * u);
  }
  return tab[tab.length - 1][1];
}
const L = { in: 1.58, outAt: Infinity, out: 0.317, gone: false };
function drawLoader(t) {
  if (L.gone) return;
  const o = Math.max(innerWidth / 1600, innerHeight / 900), restW = 380 * o;
  lmark.style.width = restW.toFixed(1) + 'px';
  if (t < L.in) { lmark.style.opacity = '0'; return; }
  let s, m, topShift = 0, top = null;
  if (t < L.outAt) {
    const k = t - L.in;
    s = track(FLY_IN, k); m = track(IN_SHAPE, k);
    topShift = -12 * Math.max(0, 1 - k / 0.4);                    // the upper stroke catches up as it lands
  } else {
    const k = t - L.outAt;
    if (k >= L.out) { lmark.style.opacity = '0'; return; }
    s = track(FLY_OUT, k); m = track(OUT_SHAPE, k);
    const e = Math.min(1, k / L.out) ** 2;                        // and tears away from the lower one on the way out
    top = [1 + 0.85 * e, 0.53 * e, 1.3 * e, 1 - 0.27 * e, 10.5 * e, 6.2 * e];
  }
  lmark.style.opacity = '1';
  lmark.style.transform = `translate(-50%, -50%) matrix(${(m[0] * s).toFixed(4)}, ${(m[1] * s).toFixed(4)}, ${(m[2] * s).toFixed(4)}, ${(m[3] * s).toFixed(4)}, ${(m[4] * o).toFixed(2)}, ${(m[5] * o).toFixed(2)})`;
  if (lTop) {
    const u = 64 / 380; // design px -> the mark's own units
    lTop.style.transform = top ? `matrix(${top.slice(0, 4).map((x) => x.toFixed(4)).join(', ')}, ${(top[4] * u).toFixed(3)}, ${(top[5] * u).toFixed(3)})` : `translate(${(topShift * u).toFixed(3)}px, 0)`;
  }
}

const ART = { photos: {} };
function drawArt(v) { if (!v.canvas) { v.canvas = drawVisual(v, ART.photos); v.tints = tintsOf(v.canvas); } return v; }
async function prepareArt() {
  await document.fonts.load('600 20px Studio'); await document.fonts.load('400 20px StudioCond');
  const photos = {};
  await Promise.all(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'].map((n) => new Promise((res) => {
    const im = new Image(); im.onload = () => { photos[n] = im; res(); }; im.onerror = res; im.src = `assets/art/${n}.jpg`;
  })));
  ART.photos = photos;
  // the opening set now; the rest a little later, between frames
  for (const v of visualsFor(S.filter)) drawArt(v);
  const rest = VISUALS.filter((v) => !v.canvas);
  const more = () => { const v = rest.shift(); if (!v) return; drawArt(v); (window.requestIdleCallback || setTimeout)(more); };
  setTimeout(more, 6000);
}

async function boot() {
  resize();
  addEventListener('resize', resize);
  buildCursors(); startClocks(); buildFilters(); buildClients(); buildAbout(); startBrands();
  requestAnimationFrame(frame);
  const mark = (k) => ((window.__boot ||= {})[k] = Math.round(performance.now()));
  // his shaders compile in the background while the cards are drawn
  const figPrep = Promise.all([main.figure.ready, front.figure.ready]).then(() => { mark('fig'); return Promise.all([main.renderer.compileAsync(main.figScene, main.camera), front.renderer.compileAsync(front.figScene, front.camera)]); }).then(() => mark('compiled'));
  await prepareArt();
  mark('art');
  layoutAboutMark();
  main.setCards(visualsFor(S.filter));
  main.layoutCards(0, 0, 1, 0, 0, 0, false, 1);
  main.renderer.compile(main.scene, main.camera); front.renderer.compile(front.scene, front.camera);
  const route = parseHash();
  await figPrep;
  S.figReady = true;
  // draw everything once under the pink (shaders, buffers, textures), so the reveal does not stall
  U.uLookTo.value = LOOK.CLOTH; U.uSweep.value = 1;
  main.layoutCards(0, 0, 0, 0, 0, 0, false, 0);
  main.render(true); front.render(true, 0);
  U.uLookTo.value = LOOK.GLASS; front.render(true, 0);
  U.uLookTo.value = LOOK.NONE;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  mark('ready');
  // out no sooner than the original's typical load: the mark rests, then flies out; then the pink lifts
  L.outAt = Math.max(3.4, performance.now() / 1000 + 0.05);
  await wait((L.outAt - performance.now() / 1000) * 1000);
  body.classList.add('is-ready');
  await wait(L.out * 1000);
  loader.style.transition = 'opacity .5s ease-out'; loader.style.opacity = '0'; loader.classList.add('is-out');
  S.ready = true;
  go(route.page, { first: true, work: route.work });
  await wait(520);
  loader.style.display = 'none'; L.gone = true;
  body.classList.remove('is-loading'); body.classList.add('is-revealed');
  S.revealed = true;
  const todo = VISUALS.slice();
  const idle = () => { const v = todo.shift(); if (!v) return; drawArt(v).canvas.toBlob((b) => { shotURL.set(v, URL.createObjectURL(b)); (window.requestIdleCallback || setTimeout)(idle); }, 'image/jpeg', 0.9); };
  idle();
}

// ---------- the look sweep ----------
let sweepId = 0;
function sweepTo(look, delay = 0) {
  const id = ++sweepId;
  setTimeout(() => {
    if (id !== sweepId) return;
    const cur = U.uLookTo.value;
    if (look === cur) return;
    // still being built from nothing: just change what he is being built in
    if (U.uLookFrom.value === LOOK.NONE && look !== LOOK.NONE && S.sweep.v < 1) { U.uLookTo.value = look; return; }
    if (S.sweep.v >= 0.5) U.uLookFrom.value = cur;
    U.uLookTo.value = look; S.sweep.v = 0; U.uSweep.value = 0;
  }, delay * 1000);
}

// ---------- routes ----------
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('work/')) return { page: 'home', work: h.slice(5) };
  if (['about', 'clients', 'contact'].includes(h)) return { page: h };
  return { page: 'home' };
}
addEventListener('hashchange', () => {
  if (!S.ready) return;
  const r = parseHash();
  if (r.work) { const pi = PROJECTS.findIndex((p) => p.slug === r.work); if (pi >= 0 && S.work !== pi) openWork(pi, true); return; }
  if (S.work !== null) closeWork(true);
  if (r.page !== S.route) go(r.page);
});

function go(page, { first = false, work = null } = {}) {
  const prev = S.route;
  S.route = page;
  if (!first) body.classList.add('by-page');
  body.classList.toggle('is-home', page === 'home');
  body.classList.toggle('on-about', page === 'about');
  body.classList.toggle('on-pink', page === 'clients');
  body.classList.toggle('has-overlay', page !== 'home');
  body.classList.toggle('on-contact', page === 'contact');
  body.classList.remove('about-moved');
  markLink(page);
  $$('.panel').forEach((p) => p.classList.toggle('is-open', p.dataset.panel === page));
  $('.cl-views').toggleAttribute('inert', page !== 'clients');
  // the ground
  tween(S, 'groundPink', page === 'clients' ? 1 : 0, 0.6, ease.inOut);
  // the gallery: melts away on a page, flies back in on Works
  if (page === 'home') {
    S.front = false;
    if (first) { S.burst = 1; S.fade = 1; S.hide = 0; sweepFirst(); flyIn(0.55); }
    else { S.hide = 0; S.fade = 1; S.burst = 1; flyIn(0.9); }
    sweepTo(LOOK.CLOTH, 0);
  } else {
    if (prev === 'home' || prev === null) tween(S, 'hide', 1, 0.3, ease.out);
    S.front = true;
    if (first) { S.hide = 1; sweepFirst(); }
    sweepTo(page === 'about' ? LOOK.GLASS : LOOK.CLOTH, 0);
  }
  tween(front, 'marksOn', page === 'contact' ? 1 : 0, page === 'contact' ? 1.4 : 0.4, page === 'contact' ? ease.out : ease.in, page === 'contact' ? 0.5 : 0);
  if (page === 'about') { S.about.y = S.about.target = 0; }
  if (page !== 'about') for (const c of U.uCracks.value) c.w = 0;
  if (!first && location.hash.replace('#', '') !== (page === 'home' ? '' : page)) history.pushState(null, '', page === 'home' ? location.pathname : '#' + page);
  if (work) { const pi = PROJECTS.findIndex((p) => p.slug === work); if (pi >= 0) setTimeout(() => openWork(pi, true), 1600); }
}
function sweepFirst() {
  U.uLookFrom.value = LOOK.NONE; U.uLookTo.value = LOOK.NONE; U.uSweep.value = 1; S.sweep.v = 1;
}
function flyIn(delay) {
  tween(S, 'fade', 0, 0.4, ease.out, delay);
  tween(S, 'burst', 0, 1.0, ease.out, delay);
}

// ---------- nav ----------
$$('[data-home]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); if (S.work !== null) closeWork(); if (S.route !== 'home') go('home'); }));
$$('[data-open]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); if (S.work !== null) closeWork(); if (S.route !== a.dataset.open) go(a.dataset.open); }));
$('.sound').addEventListener('click', (e) => { e.stopPropagation(); setSound(!sound.on); });
const toggleWorld = () => {
  S.zeroG = !S.zeroG;
  html.classList.add('world-switching'); requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('world-switching')));
  html.classList.toggle('is-dark', S.zeroG);
  const sw = $('.switch'); sw.classList.add('has-flipped'); sw.setAttribute('aria-checked', S.zeroG); $('.theme').setAttribute('aria-checked', S.zeroG);
  if (S.zeroG) { S.fig.spinV += 0.6; S.fig.tipV += 0.4; }
};
$('.theme').addEventListener('click', toggleWorld);
$('.switch').addEventListener('click', toggleWorld);

// ---------- filters ----------
function buildFilters() {
  const nav = $('.filters');
  nav.innerHTML = `<span class="filters-arrow-box" aria-hidden="true"><span class="filters-arrow"><i class="rise" style="--i:0"></i></span></span>
    <button class="filters-toggle sweep" style="--i:0;--side:-1" type="button" aria-expanded="false"><span>Featured work</span><i aria-hidden="true" style='--icon: ${ICONS.filter}'></i></button>
    <div class="filters-panel"><i class="filters-surface"></i><div class="filters-items"><ul>${CATEGORIES.map((c, i) => `<li class="rise" style="--i:${i}"><button type="button" data-filter="${c}" aria-pressed="${i === 0}">${c}</button></li>`).join('')}</ul><button class="filters-close" type="button">Close</button></div></div>`;
  const scrim = document.createElement('div'); scrim.className = 'filters-scrim'; body.appendChild(scrim);
  const close = () => { if (!nav.classList.contains('is-open')) return; nav.classList.remove('is-open'); nav.classList.add('is-closing'); scrim.classList.remove('is-on'); setTimeout(() => nav.classList.remove('is-closing'), 320); };
  $('.filters-toggle').addEventListener('click', () => { nav.classList.add('is-open'); scrim.classList.add('is-on'); $('.filters-toggle').setAttribute('aria-expanded', 'true'); });
  $('.filters-close').addEventListener('click', close); scrim.addEventListener('click', close);
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => { setFilter(b.dataset.filter); close(); }));
  requestAnimationFrame(placeArrow);
}
function placeArrow() {
  const b = $(`[data-filter="${S.filter}"]`); if (!b) return;
  const li = b.parentElement;
  $('.filters-arrow').style.transform = `translate(0px, ${li.offsetTop + (b.offsetHeight - 7) / 2}px)`;
}
async function setFilter(f) {
  if (f === S.filter) return;
  S.filter = f;
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === f));
  $('.filters-toggle span').textContent = f;
  placeArrow();
  await tween(S, 'hide', 1, 0.35, ease.in);
  main.setCards(visualsFor(f).map(drawArt));
  S.hide = 0; S.fade = 1; S.burst = 1; flyIn(0);
}

// ---------- about ----------
const ABOUT_WORD = 'YOURSTUDIO';
const FLOW = [
  { side: 'L', big: 1, gap: 0.0, text: 'We\u2019re an independent design studio working between Lisbon and Tokyo, with nearly a decade of experience in the creative industry. It all started with a shared love of posters and late-night edits.' },
  { side: 'R', big: 1, gap: 0.5, text: 'Our work is driven by bold storytelling and a constant appetite for image-making.' },
  { side: 'L', big: 0, gap: 0.42, text: 'Today, we work with labels, creators and young brands across sport, music and culture. Moving between these worlds lets us test new aesthetics and shape a visual approach for each project.' },
  { side: 'R', big: 0, gap: 0.12, text: 'Blending art direction and graphic design, we build distinctive visual identities and experiences that give ideas a voice of their own.' },
  { side: 'L', big: 0, gap: 0.35, title: '(Services)', text: 'Branding, social media design, thumbnails, cover art, motion, decks.' },
  { side: 'R', big: 0, gap: 0.05, title: '(Languages)', text: 'English, Portuguese, Japanese, French.' },
];
let aboutLines = [];
function buildAbout() {
  const mark = $('.about-mark');
  const letters = (word, cls) => `<div class="am-word ${cls}">${[...word].map((ch, i) => `<span class="about-letter" style="--n:${i}">${ch}</span>`).join('')}<span class="about-letter am-reg" style="--n:${word.length}"><span>R</span></span></div>`;
  mark.innerHTML = letters(ABOUT_WORD, 'mark-full') + letters('YS', 'mark-short');
  const flow = $('.about-flow');
  flow.innerHTML = '';
  aboutLines = [];
  layoutAboutMark();
}
function layoutAboutMark() {
  const mark = $('.about-mark'); if (!mark) return;
  const word = phone() ? 'YS' : ABOUT_WORD;
  const avail = innerWidth - 2 * (phone() ? 16 : 24);
  const g = (layoutAboutMark.g ||= document.createElement('canvas').getContext('2d'));
  g.font = '400 100px StudioCond';
  const w = g.measureText(word).width + 100 * (0.19 * 1.05 + 0.06);
  mark.style.fontSize = (100 * avail / w).toFixed(2) + 'px';
  mark.style.setProperty('--mk', (100 * avail / w).toFixed(2) + 'px');
  // flow lines: break each block into lines at its measure
  const flow = $('.about-flow'); flow.innerHTML = ''; aboutLines = [];
  const big = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--type-big')) || Math.min(40, Math.max(22, innerWidth * 0.0293));
  let y = innerHeight * 0.02;
  for (const b of FLOW) {
    const size = b.big ? big : 10, lh = b.big ? 1.2 * size : 13, measure = b.big ? size * 10.2 : 232;
    g.font = `500 ${size}px Studio`;
    y += innerHeight * b.gap;
    const words = (b.title ? '' : '') + b.text.toUpperCase();
    const lines = [];
    if (b.title) lines.push({ t: b.title.toUpperCase(), title: 1 });
    let cur = '';
    for (const wd of words.split(' ')) { const tryL = cur ? cur + ' ' + wd : wd; if (g.measureText(tryL).width * (b.big ? 1 : 1.04) > measure && cur) { lines.push({ t: cur }); cur = wd; } else cur = tryL; }
    if (cur) lines.push({ t: cur });
    for (const ln of lines) {
      const el = document.createElement('p');
      el.className = 'about-line ' + (b.big ? 'about-big' : 'about-small') + (ln.title ? ' about-title' : '');
      el.innerHTML = `<span>${ln.t}</span>`;
      flow.appendChild(el);
      const width = g.measureText(ln.t).width;
      aboutLines.push({ el, y, h: lh, side: b.side, width, text: ln.t, size, x: null });
      y += lh;
    }
  }
  S.aboutMax = y + innerHeight * 0.55;
  $('.about-cycle').style.height = innerHeight + S.aboutMax + 'px';
}
function flowAbout(sil) {
  const hero = innerHeight, pad = phone() ? 16 : 24, gap = phone() ? 10 : 22;
  for (const ln of aboutLines) {
    const top = hero + ln.y - S.about.y;
    if (top < -80 || top > innerHeight + 80) { ln.el.style.visibility = 'hidden'; continue; }
    ln.el.style.visibility = '';
    let edge = ln.side === 'L' ? 1e9 : -1e9, found = false;
    const r0 = Math.floor((top - 6) / sil.step), r1 = Math.floor((top + ln.h + 6) / sil.step);
    for (let r = r0; r <= r1; r++) { if (r < 0 || r >= sil.L.length || sil.L[r] > 1e8) continue; found = true; if (ln.side === 'L') edge = Math.min(edge, sil.L[r]); else edge = Math.max(edge, sil.R[r]); }
    if (!found) edge = ln.side === 'L' ? innerWidth * 0.44 : innerWidth * 0.56;
    let x = ln.side === 'L' ? edge - gap - ln.width : edge + gap;
    x = clamp(x, pad, innerWidth - pad - ln.width);
    ln.x = ln.x === null ? x : lerp(ln.x, x, 0.35);
    ln.el.style.transform = `translate(${ln.x.toFixed(1)}px, ${ln.y.toFixed(1)}px)`;
  }
}
function paintBehind() {
  // the page behind him, drawn at half size: white, the mark's letters, the flow lines / Contact's words
  const g = behind.getContext('2d'), k = behind.width / innerWidth;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, behind.width, behind.height);
  g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
  if (S.route === 'about') {
    const fs = parseFloat($('.about-mark').style.fontSize) || 100;
    g.font = `400 ${fs}px StudioCond`;
    for (const sp of $$('.about-mark .am-word:not([style*="none"]) > .about-letter:not(.am-reg)')) {
      const r = sp.getBoundingClientRect(); if (!r.width) continue;
      g.fillText(sp.textContent, r.left, r.top + fs * 0.78);
    }
    for (const ln of aboutLines) {
      if (ln.el.style.visibility === 'hidden') continue;
      const r = ln.el.getBoundingClientRect();
      g.font = `500 ${ln.size}px Studio`; g.fillText(ln.text, r.left, r.top + ln.size * 0.95);
    }
  } else if (S.route === 'contact') {
    for (const el of $$('.panel-contact .ct-label span, .panel-contact .ct-link')) {
      const r = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize);
      g.fillStyle = el.classList.contains('ct-link') ? '#000' : '#808080'; g.font = `500 ${fs}px Studio`; g.fillText(el.textContent.toUpperCase(), r.left, r.top + fs * 0.95);
    }
  }
  behindTex.needsUpdate = true;
}

// ---------- clients ----------
let clLines = [], clGroups = [];
function buildClients() {
  const wave = $('.cl-wave');
  const sorted = [...CLIENTS].sort((a, b) => a.localeCompare(b));
  const left = CLIENTS.filter((_, i) => i % 2 === 0), right = CLIENTS.filter((_, i) => i % 2 === 1);
  const col = (list, side) => `<ul class="cl-col cl-${side}">${list.map((n) => `<li class="cl-line"><span>${n}</span></li>`).join('')}</ul>`;
  const groups = {}; sorted.forEach((n) => (groups[n[0].toUpperCase()] ||= []).push(n));
  clGroups = Object.entries(groups);
  const index = `<div class="cl-index"></div>`;
  wave.innerHTML = col([...left, ...left], 'left') + col([...right, ...right], 'right') + index;
  clLines = [...$$('.cl-left .cl-line'), ...$$('.cl-right .cl-line')].map((el) => ({ el, side: el.parentElement.classList.contains('cl-left') ? 'L' : 'R' }));
  clLines.forEach((ln, i) => ln.el.style.setProperty('--k', i % (clLines.length / 2)));
  const views = document.createElement('div');
  views.className = 'cl-views'; views.setAttribute('inert', '');
  views.innerHTML = `<div class="views-box" role="radiogroup" aria-label="Clients view" style="--count: 2; --at: 0;"><i class="views-mark"></i><button type="button" role="radio" data-choice="wave" aria-checked="true">Wave</button><button type="button" role="radio" data-choice="index" aria-checked="false">Index</button></div>`;
  body.appendChild(views);
  $$('[data-choice]', views).forEach((b, i) => b.addEventListener('click', () => {
    $$('[data-choice]', views).forEach((x) => x.setAttribute('aria-checked', x === b));
    $('.views-box').style.setProperty('--at', i);
    wave.classList.toggle('is-small', b.dataset.choice === 'index');
  }));
  layoutClients();
}
function layoutClients() {
  const box = $('.cl-index'); if (!box || !clGroups.length) return;
  const pad = phone() ? 16 : 24, cols = phone() ? 3 : 8, colW = (innerWidth - 2 * pad) / cols;
  let out = '', g = 0;
  for (let k = 0; k < cols; k++) {
    let y = innerHeight * 0.13 + (k % 2) * 22;
    while (y < innerHeight * 0.9) {
      const [l, v] = clGroups[g++ % clGroups.length];
      out += `<div class="cl-cell" style="left:${(pad + k * colW).toFixed(1)}px;top:${y.toFixed(1)}px"><b>(${l})</b>${v.map((n) => `<span>${n}</span>`).join('')}</div>`;
      y += v.length * 15 + 34;
    }
  }
  box.innerHTML = out;
}
function waveClients(dt) {
  const big = Math.min(40, Math.max(22, innerWidth * 0.0293)), lh = big * 1.075, H = innerHeight;
  const n = clLines.length / 2, total = n * lh;
  S.clients.off += (S.clients.target - S.clients.off) * Math.min(1, dt * 4);
  const P = H * 0.67, A = Math.min(128, innerWidth * 0.09), yMax = H * 0.61;
  let best = [1e9, 1e9], bestEl = [null, null];
  clLines.forEach((ln, i) => {
    const k = ln.side === 'L' ? i : i - n;
    let y = k * lh - S.clients.off * (ln.side === 'L' ? 1 : 0.94) - lh * 1.5;
    y = ((y % total) + total) % total - lh * 1.5;
    const dx = (A / 2) * (1 - Math.cos((2 * Math.PI * (y + lh / 2 - (yMax - P / 2))) / P));
    ln.el.style.transform = `translate(${ln.side === 'L' ? dx : -dx}px, ${y.toFixed(1)}px)`;
    const s = ln.side === 'L' ? 0 : 1, d = Math.abs(y + lh / 2 - H / 2);
    if (d < best[s]) { best[s] = d; bestEl[s] = ln.el; }
  });
  for (const ln of clLines) ln.el.classList.toggle('is-focus', ln.el === bestEl[0] || ln.el === bestEl[1]);
}

// ---------- contact ----------
$$('.ct-link').forEach((el) => {
  el.addEventListener('pointerenter', () => (S.tagOver = el.closest('.ct-mail') ? 'mail' : 'phone'));
  el.addEventListener('pointerleave', () => (S.tagOver = null));
  el.addEventListener('click', () => { if (el.dataset.href.startsWith('mailto:')) location.href = el.dataset.href; });
});

// ---------- lightbox ----------
const lb = $('.lightbox');
const shotURL = new Map();
function fillWork(pi) {
  const p = PROJECTS[pi];
  $('.lb-title').textContent = p.title;
  $('.lb-text').textContent = p.text;
  $('.lb-client dd span').textContent = p.client;
  $('.lb-category dd span').textContent = p.cat;
  $('.lb-year dd span').textContent = p.year;
  const reel = $('.lb-reel'); reel.innerHTML = '';
  VISUALS.filter((v) => v.project === pi).forEach((v) => {
    if (!shotURL.has(v)) shotURL.set(v, drawArt(v).canvas.toDataURL('image/jpeg', 0.9));
    const im = new Image(); im.className = 'lb-shot is-loaded is-soft'; setTimeout(() => im.classList.remove('is-soft'), 260); im.src = shotURL.get(v); im.alt = ''; im.dataset.aspect = v.aspect; im.draggable = false;
    reel.appendChild(im);
  });
  S.lb.y = S.lb.target = 0;
  layoutReel();
}
function layoutReel() {
  const reel = $('.lb-reel'); if (!reel) return;
  if (innerWidth <= 900 || innerWidth / innerHeight <= 1) { $$('.lb-shot', reel).forEach((im) => { im.style.width = Math.min(reel.clientWidth, 420) + 'px'; im.style.height = 'auto'; im.style.transform = ''; }); return; }
  const u = Math.min(innerWidth / 1770, innerHeight / 954), W = reel.clientWidth, H = reel.clientHeight, pad = 50 * u;
  let y = pad;
  $$('.lb-shot', reel).forEach((im) => {
    const a = +im.dataset.aspect; let h = H - 2 * pad, w = h * a; if (w > W) { w = W; h = w / a; }
    im.style.width = w + 'px'; im.style.height = h + 'px';
    im.dataset.x = (W - w) / 2; im.dataset.y = y; y += h + pad;
  });
  S.lb.max = Math.max(0, y - H);
}
function openWork(pi, fromHash = false) {
  const was = S.work !== null;
  S.work = pi; fillWork(pi);
  body.classList.add('has-work', 'keep-home');
  if (!was) { lb.classList.remove('is-leaving', 'is-closing'); lb.classList.add('is-open', 'is-arriving'); setTimeout(() => lb.classList.remove('is-arriving'), 560); }
  const h = '#work/' + PROJECTS[pi].slug; if (!fromHash && location.hash !== h) history.pushState(null, '', h);
}
function closeWork(fromHash = false) {
  if (S.work === null) return;
  S.work = null;
  lb.classList.add('is-leaving', 'is-closing');
  setTimeout(() => { lb.classList.remove('is-open', 'is-leaving', 'is-closing'); body.classList.remove('has-work', 'keep-home'); }, 320);
  if (!fromHash) history.pushState(null, '', location.pathname);
}
function stepWork(d) { const n = PROJECTS.length; const pi = (S.work + d + n) % n; fillWork(pi); S.work = pi; history.replaceState(null, '', '#work/' + PROJECTS[pi].slug); }
$('.lb-close').addEventListener('click', (e) => { e.stopPropagation(); closeWork(); });
$('.lb-previous').addEventListener('click', (e) => { e.stopPropagation(); stepWork(-1); });
$('.lb-next').addEventListener('click', (e) => { e.stopPropagation(); stepWork(1); });
lb.addEventListener('click', (e) => {
  if (S.work === null || e.target.closest('.lb-close, .lb-step')) return;
  const box = $('.lb-box').getBoundingClientRect();
  const inside = e.clientX > box.left && e.clientX < box.right && e.clientY > box.top && e.clientY < box.bottom;
  if (!inside) return closeWork();
  if (innerWidth > 900) stepWork(e.clientX < box.left + box.width * 0.5 ? -1 : 1);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (S.work !== null) closeWork(); else if ($('.filters').classList.contains('is-open')) $('.filters-close').click(); } if (S.work !== null && e.key === 'ArrowRight') stepWork(1); if (S.work !== null && e.key === 'ArrowLeft') stepWork(-1); });
$('.lb-box').classList.add('has-steps');

// ---------- pointer, wheel, touch ----------
let hit = {};
const follow = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
addEventListener('pointermove', (e) => {
  const p = S.pointer; p.x = e.clientX; p.y = e.clientY;
  S.ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); S.ptrIn = e.pointerType === 'mouse';
  if (p.down) {
    const dx = e.clientX - p.down.x, dy = e.clientY - p.down.y; p.moved = Math.max(p.moved, Math.hypot(dx, dy));
    if (p.down.him) { S.fig.spinV = (e.clientX - p.lx) * 0.011 / Math.max(1 / 120, p.dt || 1 / 60) * 0.016 * 60; S.fig.spinY += (e.clientX - p.lx) * 0.011; S.fig.tipX = clamp(S.fig.tipX + (e.clientY - p.ly) * 0.004, -0.5, 0.5); }
    else if (p.down.touch && S.route === 'home' && S.work === null) { const d = -(e.clientY - p.ly) * 0.012; S.scroll += d; S.turn += d; }
    else if (p.down.touch && S.route === 'about') S.about.target = clamp(S.about.target - (e.clientY - p.ly) * 1.4, 0, S.aboutMax);
    else if (p.down.touch && S.route === 'clients') S.clients.target -= (e.clientY - p.ly) * 1.2;
  }
  p.lx = e.clientX; p.ly = e.clientY;
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { S.ptrIn = false; S.pointer.x = S.pointer.y = -1; });
addEventListener('pointerdown', (e) => {
  if (!S.revealed || e.target.closest('button, a, .lightbox, .filters, .cl-views, .ct-link')) return;
  const p = S.pointer; p.x = p.lx = e.clientX; p.y = p.ly = e.clientY; p.moved = 0;
  p.down = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', him: !!hit.him && S.route === 'home' && !S.zeroG, card: hit.card, glass: !!hit.glass };
  if (!sound.on && !sound.asked && e.pointerType === 'mouse') { sound.asked = true; setSound(true); }
  if (p.down.him) body.classList.add('grabbing');
  if (p.down.card !== undefined) main.cards[p.down.card].pressT = 1;
  if (p.down.glass) crackAt(hit.point);
});
addEventListener('pointerup', () => {
  const p = S.pointer; if (!p.down) return;
  if (p.down.card !== undefined) { const c = main.cards[p.down.card]; c.pressT = 0; if (p.moved < 8 && hit.card === p.down.card && c.vis) openWork(c.vis.project); }
  body.classList.remove('grabbing');
  p.down = null;
});
addEventListener('wheel', (e) => {
  if (!S.revealed) return;
  const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  if (S.work !== null && lb.classList.contains('is-open')) { S.lb.target = clamp(S.lb.target + d, 0, S.lb.max || 0); return; }
  // Works: a push on the screw (it carries on, then settles back to its own fall)
  if (S.route === 'home') S.boost = clamp(S.boost + clamp(d, -120, 120) * 0.012 * 0.45, -6.3, 6.3);
  else if (S.route === 'about') { S.about.target = clamp(S.about.target + d, 0, S.aboutMax); }
  else if (S.route === 'clients') S.clients.target += d * 0.8;
}, { passive: true });
function crackAt(point) {
  if (!point) return;
  const c = U.uCracks.value.reduce((a, b) => (a.w <= b.w ? a : b));
  const local = point.clone().applyMatrix4(U.uRootInv.value);
  c.set(local.x, local.y, local.z, 0.001);
  tween(c, 'w', 3.4, 0.7, ease.out);
}

// ---------- the frame ----------
let last = performance.now(), T = 0;
const ray = new THREE.Raycaster();
const FALL = 0.5, HOVER_PACE = 0.2, FLOAT_PACE = 0.65, TURN_SHARE = 0.085 / ((Math.PI / 4) * FALL);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  stepTweens(dt);
  drawLoader(now / 1000);
  U.uTime.value = T;
  // the look's sweep: from nothing 1.8 s, from another look 1.6 s, easing out
  if (S.sweep.v < 1) S.sweep.v = Math.min(1, S.sweep.v + dt / (U.uLookFrom.value === LOOK.NONE ? 1.8 : 1.6));
  U.uSweep.value = 1 - (1 - S.sweep.v) ** 2;
  U.uCloth.value.x += 5.5 * dt;

  // the gallery's screw: its own fall (slower under the cursor), pushes from the wheel, all in cards
  const home = S.route === 'home' && S.work === null;
  const base = !S.ready || !home ? 0 : S.zeroG ? FALL / FLOAT_PACE : FALL;
  S.boost = follow(S.boost, 0, 1.4, dt);
  S.speed = follow(S.speed, (hit.card !== undefined && !S.zeroG ? base * HOVER_PACE : base) + (home ? S.boost : 0), 5, dt);
  const u = S.speed * dt, own = clamp(u, 0, base * dt);
  S.scroll += u; S.turn += u - own * (1 - TURN_SHARE);
  S.vel = S.speed;
  sound.speed = Math.abs(S.speed - base) * 0.6;
  S.lean = follow(S.lean, clamp((S.speed - base) * 0.04, -0.25, 0.25), 3, dt);

  // the pointer, smoothed: the camera leans with it and he turns toward it
  S.ptrSmooth.lerp(S.ptrIn ? S.ptr : _zero, 1 - Math.exp(-3 * dt));
  main.view(S.ptrSmooth); front.view(S.ptrSmooth);

  // him: spin with friction, level back, tumble in zero gravity
  const F = S.fig;
  if (!S.pointer.down?.him) {
    F.spinY += F.spinV * dt; F.spinV *= Math.exp(-dt * 2.2);
    if (S.zeroG) { F.tipX += F.tipV * dt * 0.6; F.tipZ += F.tipV * dt * 0.35; F.spinV = Math.max(F.spinV, 0.18); }
    else { F.tipX *= Math.exp(-dt * 2.4); F.tipZ *= Math.exp(-dt * 2.4); F.tipV *= Math.exp(-dt * 2); }
  }
  if (!S.pointer.down?.him && !S.zeroG) { const h = Math.round(F.spinY / (Math.PI * 2)) * Math.PI * 2; F.spinY += (h - F.spinY) * (1 - Math.exp(-dt * 0.6)); }
  const ps = S.ptrSmooth;
  const st = { spinY: -0.225 + Math.sin(T * 0.31) * 0.22 + ps.x * 0.528 + F.spinY, tipX: Math.sin(T * 0.47) * 0.05 - ps.y * 0.24 - S.lean + F.tipX,
    tipZ: Math.sin(T * 0.53) * 0.06 + F.tipZ, bob: Math.sin(T * 0.9) * 0.12, air: S.speed - base, weight: S.zeroG ? 1 : 0 };
  const fig = S.front ? front.figure : main.figure, stage = S.front ? front : main;
  main.figure.pose(T, st, dt); front.figure.pose(T, st, dt);
  fig.measure();

  // the trail: the sweep's front draws a line of stamps down him, the cursor its own
  const box = fig.screenBox(stage.camera);
  trail.setNear(box);
  if (box && U.uSweep.value < 1 && S.ready) {
    const f = clamp((-0.07 + 1.14 * U.uSweep.value) / 0.8 + 0.05, 0, 1);
    const top = (1 - box.y1) * innerHeight, bottom = (1 - box.y0) * innerHeight;
    trail.steer([box.x0 * innerWidth, box.x1 * innerWidth], top + (bottom - top) * f, U.uLookFrom.value === LOOK.NONE);
  } else trail.steer(null);
  trail.uniforms.uTrailSign.value = S.zeroG ? -1 : 1;
  trail.update(dt, S.ptrIn && S.pointer.x >= 0 ? S.pointer : null, S.ready && !phone());

  // ground and cards
  main.ground.copy(WHITE).lerp(PINK, S.groundPink);
  if (S.lastPink !== S.groundPink) {
    S.lastPink = S.groundPink;
    const c = new THREE.Color(); main.ground.getRGB(c, THREE.SRGBColorSpace); const rgb = `rgb(${Math.round(c.r * 255)} ${Math.round(c.g * 255)} ${Math.round(c.b * 255)})`, half = `rgb(${Math.round(c.r * 127)} ${Math.round(c.g * 127)} ${Math.round(c.b * 127)})`;
    for (const el of [$('.nav'), $('.foot')]) { el.style.setProperty('--ground', rgb); el.style.setProperty('--ground-grey', half); }
  }
  U.uGround.value.copy(main.ground);
  main.gridMat.uniforms.uAlpha.value = 1 - S.groupPinkFade(S.groundPink);
  main.gridMat.uniforms.uScroll.value = S.scroll * 0.6 * 0.2;
  main.gridMat.uniforms.uTurn.value = S.turn * 0.06 * 160 / 8;
  for (const c of main.cards) {
    c.hover += ((hit.card === c.mesh.userData.card && S.route === 'home' && S.work === null ? 1 : 0) - c.hover) * (1 - Math.exp(-dt * 9));
    c.press += ((c.pressT || 0) - c.press) * (1 - Math.exp(-dt * 7));
  }
  main.layoutCards(S.scroll, S.turn, S.burst, S.hide, T, dt, S.zeroG, S.fade);
  main.cardGroup.visible = S.hide < 0.999;

  // what the pointer is over
  hit = {};
  if (S.revealed && S.pointer.x >= 0 && S.work === null && !S.pointer.down?.touch) {
    if (S.route === 'home') hit = main.pick(S.pointer.x, S.pointer.y);
    else if (S.route === 'about') {
      ray.setFromCamera(new THREE.Vector2((S.pointer.x / innerWidth) * 2 - 1, -(S.pointer.y / innerHeight) * 2 + 1), front.camera);
      const h = ray.intersectObjects(front.figure.meshes, false)[0]; if (h) hit = { glass: true, point: h.point };
    }
  }
  body.classList.toggle('on-card', hit.card !== undefined);
  body.classList.toggle('can-grab', !!hit.him && !S.zeroG);
  body.classList.toggle('on-him', !!hit.glass);
  let tag = null;
  if (hit.card !== undefined) tag = 'view';
  else if (hit.glass) tag = 'glass';
  else if (S.tagOver && S.route === 'contact') tag = S.tagOver;
  else if (S.work !== null && innerWidth > 900) {
    const lbBox = $('.lb-box').getBoundingClientRect(), x = S.pointer.x, y = S.pointer.y;
    const inside = x > lbBox.left && x < lbBox.right && y > lbBox.top && y < lbBox.bottom;
    tag = !inside ? 'close' : x < lbBox.left + lbBox.width * 0.5 ? 'previous' : 'next';
  }
  showTag(tag);
  placeCursors(!sound.on, !S.revealed);
  drawChip(dt);

  // panels
  if (S.route === 'about') {
    S.about.y += (S.about.target - S.about.y) * Math.min(1, dt * 5);
    $('.about-cycle').style.transform = `translate3d(0, ${(-S.about.y).toFixed(2)}px, 0)`;
    if (S.about.y > 12) body.classList.add('about-moved');
    flowAbout(front.figure.silhouette(front.camera, innerWidth, innerHeight));
  }
  if (S.route === 'clients' || S.groundPink > 0.001) { S.clients.target += dt * 16; waveClients(dt); }
  if (S.work !== null) {
    S.lb.y += (S.lb.target - S.lb.y) * Math.min(1, dt * 6);
    $$('.lb-shot').forEach((im) => { if (im.dataset.x !== undefined) im.style.transform = `translate(${im.dataset.x}px, ${(+im.dataset.y - S.lb.y).toFixed(1)}px)`; });
  }

  // draw
  const frontVisible = S.front || front.marksOn > 0.001;
  if (frontVisible && (S.route === 'about' || S.route === 'contact')) paintBehind();
  main.render(!S.front && S.ready && S.figReady);
  const fc = $('#gl-front');
  fc.classList.toggle('is-on', frontVisible);
  if (frontVisible) front.render(S.front && S.figReady, T);
  requestAnimationFrame(frame);
}
const _zero = new THREE.Vector2();
S.groupPinkFade = (k) => clamp(k * 1.4, 0, 1);
window.__ys = { main, front, S, U, trail };

boot();
