// Your Studio — single page app: home poster carousel, project pages, about scene.
import { GL } from './gl.js';
import { POSTERS, FONTS_TO_LOAD } from './art.js';
import { PROJECTS } from './data.js';
import { drawAboutScene, MODES } from './aboutScene.js';
import { clamp, lerp, E, tween, tickTweens, wait, splitLetters, splitWords, springLetters, hideLetters, THUNDER, CHEVRON } from './core.js';

const $ = (s, r = document) => r.querySelector(s);
const body = document.body, main = $('.main'), pageEl = $('#page'), header = $('.app-header');
const N = PROJECTS.length;
const gl = new GL($('#gl'));
let W = innerWidth, H = innerHeight, DPR = Math.min(devicePixelRatio || 1, 2);
let isPhone = false, isWorkMobile = false;
let time = 0;
const mouse = { x: -999, y: -999, nx: 0, ny: 0, sx: 0, sy: 0, inside: false };
const mod = (a, n) => ((a % n) + n) % n;

// ---------------------------------------------------------------- poster textures
class PosterTex {
  constructor(i) { this.i = i; this.c = document.createElement('canvas'); this.x = this.c.getContext('2d'); this.tex = gl.texture(); this.ready = false; this.size(); }
  size() { const w = DPR >= 2 ? 960 : 768; if (this.c.width !== w) { this.c.width = w; this.c.height = w * 4 / 3; this.ready = false; } }
  draw() {
    const c = this.x, s = this.c.width / 600; c.setTransform(s, 0, 0, s, 0, 0);
    POSTERS[this.i](c, time, mouse.sx, mouse.sy);
    gl.upload(this.tex, this.c, true); this.ready = true;
  }
}
const ptex = PROJECTS.map((_, i) => new PosterTex(i));
function loadPaper() {
  return new Promise((res) => { const im = new Image(); im.onload = () => { gl.upload(gl.paper, im, true, false); res(); }; im.onerror = res; im.src = 'assets/paper-normals.jpg'; });
}

// ---------------------------------------------------------------- layout
function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
  isPhone = W <= 700;
  isWorkMobile = W <= 900 && W < H * 1.05;
  body.classList.toggle('is-mobile', isPhone);
  gl.resize(W, H, DPR);
  ptex.forEach((p) => p.size());
  if (route.name === 'work') { body.classList.toggle('is-work-mobile', isWorkMobile); work && work.measure(); }
  if (about) about.resize();
}

// poster geometry (measured: active poster 47.25vh x 63vh, sides at 1/1.12, spacing .539vh, 11deg per item)
const BASE_H = () => H * .5845;
function poseBase(i) { const h = BASE_H(); return { tex: ptex[i].tex, w: h * .75, h, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, crumple: .35, alpha: 1, seed: i * 1.37 + .21, bend: 0, light: 1, paper: .32 }; }
function mixPose(a, b, k) { const o = { ...b }; for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's', 'crumple', 'alpha', 'bend', 'w', 'h']) o[key] = lerp(a[key], b[key], k); return o; }

// ---------------------------------------------------------------- work names (home + next)
function makeNames(el) {
  el.innerHTML = `<div class="work-names__title"></div><span class="work-names__bar">${THUNDER}</span><div class="work-names__title work-names__title-2"></div><div class="work-names__type"></div>`;
  const n = { el, title: $('.work-names__title', el), ghost: $('.work-names__title-2', el), bar: $('.work-names__bar', el), type: $('.work-names__type', el), letters: [], shown: false, idx: -1, hover: 0 };
  n.set = (i) => { const p = PROJECTS[i]; n.idx = i; n.letters = splitLetters(n.title, p.title); n.ghost.textContent = p.title; n.type.textContent = p.type; };
  n.show = (i) => {
    n.set(i); n.shown = true; el.classList.add('is-shown'); el.style.opacity = 1;
    hideLetters(n.letters); n.type.style.opacity = 0; n.type.style.transform = 'translate(0px, 10px)';
    const d = springLetters(n.letters, 0);
    tween(650, (k, raw) => {
      const ms = raw * 650, y = ms < 200 ? 10 : ms < 300 ? lerp(10, -4.5, (ms - 200) / 100) : ms < 420 ? lerp(-4.5, 1.5, (ms - 300) / 120) : lerp(1.5, 1, (ms - 420) / 230);
      n.type.style.transform = `translate3d(0px, ${(y + n.hover * 4).toFixed(3)}px, 0px)`; n.type.style.opacity = clamp((ms - 200) / 300, 0, 1);
    }, E.linear);
    return d;
  };
  n.hide = () => { n.shown = false; el.style.opacity = 0; hideLetters(n.letters); n.type.style.opacity = 0; };
  n.setHover = (on) => {
    if (on === n.hoverOn) return; n.hoverOn = on;
    const from = n.hover, to = on ? 1 : 0, b0 = on ? .8 : 1;
    if (on) n.bar.style.opacity = 1;
    tween(on ? 280 : 230, (k) => {
      n.hover = lerp(from, to, k);
      n.bar.style.transform = `translate3d(0px, 0px, 0px) scale(${lerp(b0, 1, k).toFixed(4)}, 1)`;
      if (!on) n.bar.style.opacity = 1 - k;
      n.type.style.transform = `translate3d(0px, ${(1 + 4 * n.hover).toFixed(4)}px, 0px)`;
      n.ghost.style.transform = `translate3d(0px, ${(-4 * n.hover).toFixed(4)}px, 0px)`;
    }, E.outQuart);
  };
  return n;
}

// ---------------------------------------------------------------- HOME
const car = { pos: 0, target: 0, vel: 0, prev: 0, drag: false, downX: 0, downY: 0, downT: 0, startPos: 0, moved: false, entry: 0, fold: 0, wheelT: 0, hover: false, out: 0, flyIdx: -1, fly: null };
let home = null;
function buildHome(active) {
  pageEl.innerHTML = `<div class="page page--home home"><div class="home__links">${PROJECTS.map((p, i) => `<div class="home__link"><a href="#/work/${p.slug}" data-index="${i}">${p.title}</a></div>`).join('')}</div><div class="work-names"></div></div>`;
  home = { el: $('.home', pageEl), names: makeNames($('.work-names', pageEl)) };
  car.pos = car.target = active; car.vel = 0; car.out = 0; car.hover = false;
}
function homePose(i) {
  let o = mod(i - car.pos + N / 2, N) - N / 2;
  o += car.entry * 3.6;
  const p = poseBase(i), ao = Math.abs(o), S = H * .547, fold = i === car.flyIdx ? 0 : car.fold;
  p.x = o * S; p.y = H * .032 + fold * H * .1; p.z = 0;
  p.ry = o * .192; p.s = 1 + .096 * Math.max(0, 1 - ao);
  const v = clamp(Math.abs(car.vel) * .22, 0, 1.1);
  p.crumple = .3 + .5 * Math.min(1, ao) + v + fold * 1.4 - (car.hover && ao < .5 ? .12 : 0);
  p.bend = clamp(-car.vel * .12, -.9, .9) * (1 - fold);
  p.rx = fold * 1.42;
  if (car.out > 0 && i !== car.flyIdx) { p.rx += Math.min(1, car.out * 1.6) * 1.52; p.y += car.out * H * .17; p.alpha = car.out > .985 ? 0 : 1; p.crumple += car.out * .3; }
  return p;
}
function homeHitCentre(x, y) {
  const i = mod(Math.round(car.pos), N), p = homePose(i);
  const [sx, sy, sc] = gl.project(p.x, p.y, p.z), hw = p.w * p.s * sc / 2, hh = p.h * p.s * sc / 2;
  return Math.abs(car.pos - Math.round(car.pos)) < .2 && Math.abs(x - sx) < hw && Math.abs(y - sy) < hh;
}
function homeUpdate(dt) {
  if (!home) return;
  const k = 1 - Math.pow(.88, dt * 60);
  if (!car.drag && performance.now() - car.wheelT > 160 && car.entry === 0) car.target = Math.round(car.target);
  car.prev = car.pos; car.pos = lerp(car.pos, car.target, k);
  if (Math.abs(car.target - car.pos) < .0005) car.pos = car.target;
  car.vel = lerp(car.vel, (car.pos - car.prev) / Math.max(dt, .001), .25);
  const settled = !car.drag && Math.abs(car.target - car.pos) < .004 && car.entry === 0 && car.fold === 0 && car.out === 0;
  const idx = mod(Math.round(car.pos), N);
  if (settled && !home.names.shown && home.ready) home.names.show(idx);
  if (!settled && home.names.shown && car.out === 0) home.names.hide();
  // cursor
  if (route.name === 'home' && home.ready) {
    const overNames = home.names.shown && mouse.inside && (() => { const r = home.names.el.getBoundingClientRect(); return mouse.x > r.left && mouse.x < r.right && mouse.y > r.top && mouse.y < r.bottom; })();
    const h = !car.drag && car.out === 0 && mouse.inside && (overNames || homeHitCentre(mouse.x, mouse.y));
    car.hover = h;
    body.classList.toggle('cursor-grabbing', car.drag);
    body.classList.toggle('cursor-pointer', !car.drag && h);
    body.classList.toggle('cursor-grab', !car.drag && !h);
    home.names.setHover(h && home.names.shown);
  }
}
function homeList() {
  const list = [];
  for (let i = 0; i < N; i++) {
    let o = mod(i - car.pos + N / 2, N) - N / 2; o += car.entry * 3.6;
    if (Math.abs(o) > 2.6 && i !== car.flyIdx) continue;
    let p = homePose(i);
    if (i === car.flyIdx && car.fly) p = car.fly();
    list.push(p);
  }
  return list;
}
async function homeEnter(fromPose) {
  car.entry = fromPose ? 0 : 1; car.fold = fromPose ? 0 : 1; home.ready = false;
  if (fromPose) {
    // a poster coming back from a project page lands in the centre, the others unfold around it
    car.flyIdx = mod(Math.round(car.pos), N); const a = fromPose; car.fold = 1;
    const k0 = { v: 0 }; car.fly = () => mixPose(a, homePose(car.flyIdx), E.inOutCubic(k0.v)); carryHold = null;
    tween(900, (k) => { k0.v = k; }, E.linear);
    car.entryOthers = true;
    await tween(1100, (k) => { car.fold = 1 - k; }, E.outCubic, 250);
    car.fly = null; car.flyIdx = -1;
  } else {
    tween(1500, (k) => { car.entry = 1 - k; }, E.outCubic);
    await tween(1250, (k) => { car.fold = 1 - k; }, E.outQuart, 150);
    car.entry = 0;
  }
  car.fold = 0; home.ready = true;
}

// ---------------------------------------------------------------- WORK
let work = null;
function mediaHTML(cls = '') { return `<div class="work-media ${cls}"><div class="work-media__container"><div class="work-media__content"><canvas></canvas></div><div class="work-media__color-block"></div></div></div>`; }
function buildWork(i) {
  const p = PROJECTS[i], nx = PROJECTS[(i + 1) % N];
  const credits = p.credits.map(([t, els]) => `<div class="work-infos__credit-block"><span class="work-infos__detail-title">${t}</span><div>${els.map((e) => `<span class="work-infos__credit-el">${e}</span>`).join('')}</div></div>`).join('');
  pageEl.innerHTML = `<div class="page page--work work work--${p.slug}"><div class="work__wrapper"><div class="scroll-content"><div class="work__inner">
<div class="work__intro" style="background:${p.intro}"></div>
<div class="work__slice"><div class="work-infos" style="background:${p.infos[0]};color:${p.infos[1]}"><div class="work-infos__wrapper">
 <h1 class="work-infos__title ${p.big ? 'is-big' : ''}"></h1><p class="work-infos__sub ${p.big ? 'is-tight' : ''}"></p>
 <div class="work-infos__desc"><p></p></div>
 <svg class="work-infos__svg" width="311" height="6" viewBox="0 0 311 6" fill="none"><path d="M0 1H155.026L144.122 5H311"/></svg>
 <div class="work-infos__credit-list">${credits}</div>
 <div class="work-infos__arrows"><svg class="work-infos__arrow" viewBox="0 0 20 12"><path d="M1 1l9 9 9-9" stroke="currentColor" fill="none" stroke-width="1.5"/></svg></div>
</div></div></div>
<div class="work__slice"><div class="work-full-media" style="background:${p.mediaBg === '#fff' ? '#f4f0ed' : p.mediaBg}"><div class="work-full-media__container"><div class="work-full-media__content">${mediaHTML('is-video')}<div class="work-media__play"><div class="work-media__play-c"><div class="work-media__play-inner" style="background:${p.bar}"><span>Play</span><span>Play</span><span>Play</span></div></div></div></div></div></div></div>
<div class="work__slice"><div class="work-image-parallax" style="width:50vw"><div class="work-image-parallax__img"><canvas></canvas></div></div></div>
<div class="work__slice"><div class="work-stack-y"><div class="work-stack-y__container"><div class="work-stack-y__item">${mediaHTML()}</div><div class="work-stack-y__item">${mediaHTML()}</div></div></div></div>
<div class="work__slice"><div class="work-description" style="background:${p.descBg}"><div class="work-description__svg-c">${THUNDER.replace('<svg', '<svg class="work-description__svg"')}</div><div class="work-description__desc"><p>${p.desc}</p><p>Every frame was drawn by hand first, then cleaned up and coloured so that the motion keeps the warmth of the sketch.</p></div><div class="work-description__svg-c">${THUNDER.replace('<svg', '<svg class="work-description__svg work-description__svg--2"')}</div><div class="work-description__icon"><canvas></canvas></div></div></div>
<div class="work__slice"><div class="work-image-parallax" style="width:90vw"><div class="work-image-parallax__img"><canvas></canvas></div></div></div>
<div class="work__slice"><div class="work-two-parallax"><div class="work-two-parallax__container"><div class="work-two-parallax__item work-two-parallax__item--1">${mediaHTML()}</div><div class="work-two-parallax__item work-two-parallax__item--2">${mediaHTML()}</div></div></div></div>
<div class="work__slice x-extra"><div class="work-comic"><div class="work-comic__item">${mediaHTML()}</div><div class="work-comic__item">${mediaHTML()}</div></div></div>
<div class="work__slice x-extra"><div class="work-image-parallax" style="width:38vw"><div class="work-image-parallax__img"><canvas></canvas></div></div></div>
<div class="work__slice x-extra"><div class="work-stickers">${'<div class="work-stickers__item"><canvas></canvas></div>'.repeat(6)}</div></div>
<div class="work__slice x-extra"><div class="work-description work-description--b" style="background:${p.infos[0]};color:${p.infos[1]}"><div class="work-description__desc"><p class="work-description__kicker">${p.sub}</p><p>From the first pencil thumbnails to the last frame, the piece grew in small steps: a colour script, clean shapes, then motion tests until every part felt like it belonged on the same page.</p>${p.credits.map(([t, els]) => `<p class="work-description__credit"><b>${t}</b><br>${els.join(', ')}</p>`).join('')}</div></div></div>
<div class="work__slice x-extra"><div class="work-image-parallax" style="width:56vw;background:#fff"><div class="work-image-parallax__img"><canvas></canvas></div></div></div>
<div class="work__slice x-extra"><div class="work-stack-y"><div class="work-stack-y__container"><div class="work-stack-y__item">${mediaHTML()}</div><div class="work-stack-y__item">${mediaHTML()}</div></div></div></div>
<div class="work__slice x-extra"><div class="work-image-parallax" style="width:90vw"><div class="work-image-parallax__img"><canvas></canvas></div></div></div>
<div class="work-next"><a href="#/work/${nx.slug}"><div class="work-next__wrapper"><div class="work-next__content"><h1 class="work-next__title">next</h1><span class="work-next__underline"></span><div class="work-names"></div></div></div></a></div>
</div></div></div>
<div class="work__scroll-indicator"><div class="work__scroll-text">Scroll to see<b>more</b></div>${CHEVRON}${CHEVRON}${CHEVRON}</div>
<div class="work__x-progress"><div class="work__x-progress-bar" style="background:${p.bar}"></div></div></div>`;
  const el = $('.work', pageEl);
  const w = { i, p, el, sc: $('.scroll-content', el), intro: $('.work__intro', el), infos: $('.work-infos', el), wrap: $('.work-infos__wrapper', el), bar: $('.work__x-progress-bar', el), next: $('.work-next', el), cur: 0, target: 0, max: 0, media: [], revealed: new Set(), drag: null };
  w.titleL = splitLetters($('.work-infos__title', el), p.title);
  w.subW = splitWords($('.work-infos__sub', el), p.sub);
  w.descW = splitWords($('.work-infos__desc p', el), p.desc);
  const nn = makeNames($('.work-next .work-names', el)); nn.set((i + 1) % N); nn.el.style.opacity = 1; nn.el.classList.add('is-shown'); nn.type.style.opacity = 1;
  // media canvases (crops of the project art; "videos" animate)
  const views = p.views;
  const cvs = [...el.querySelectorAll('.work-media canvas, .work-image-parallax canvas')];
  const base = '.work__slice:not(.x-extra) ';
  const order = [$('.work-full-media canvas', el), ...el.querySelectorAll(base + '.work-image-parallax canvas'), ...el.querySelectorAll(base + '.work-stack-y canvas'), ...el.querySelectorAll(base + '.work-two-parallax canvas')];
  const anim = [false, false, false, true, true, true, true];
  order.forEach((c, k) => w.media.push({ c, x: c.getContext('2d'), view: views[k % views.length], animated: k === 0 ? true : anim[k], mock: k === 0, grid: k === 2, playing: k !== 0 ? anim[k] : false, drawn: false, slice: c.closest('.work__slice') }));
  // the longer second half of the page (comic grids, sticker sheet, second description, more frames)
  el.querySelectorAll('.x-extra canvas').forEach((c, j) => {
    const comic = !!c.closest('.work-comic'), sticker = !!c.closest('.work-stickers'), k = order.length + j, a = j % 3 === 2;
    w.media.push({ c, x: c.getContext('2d'), view: views[(j * 3 + 1) % views.length], animated: a, mock: false, grid: comic, goff: comic ? j * 3 : 0, sticker, sid: j, playing: a, drawn: false, slice: c.closest('.work__slice') });
  });
  const ic = $('.work-description__icon canvas', el); w.icon = { c: ic, x: ic.getContext('2d') };
  $('.work-media__play', el).addEventListener('click', () => { w.media[0].playing = true; $('.work-full-media .work-media', el).classList.add('is-playing'); });
  $('.work__scroll-indicator', el).addEventListener('click', () => { w.target = clamp(w.target + W * .8, 0, w.max); });
  w.measure = () => {
    body.classList.toggle('is-work-mobile', isWorkMobile);
    w.max = Math.max(0, w.sc.scrollWidth - W);
    w.media.forEach((m) => { const r = m.c.getBoundingClientRect(); const cw = Math.max(2, Math.round(r.width * DPR)), ch = Math.max(2, Math.round(r.height * DPR)); if (m.c.width !== cw || m.c.height !== ch) { m.c.width = cw; m.c.height = ch; m.drawn = false; } });
    const r = w.icon.c.getBoundingClientRect(); w.icon.c.width = Math.max(2, Math.round(r.width * DPR)); w.icon.c.height = Math.round(Math.max(2, r.width) * DPR); w.icon.drawn = false;
  };
  work = w;
  return w;
}
function drawCrop(m, i) {
  const c = m.x, cw = m.c.width, ch = m.c.height; let [cx, cy, z] = m.view; z = Math.min(z, 1.35);
  const tt = m.animated && m.playing ? time : 2.0 + i;
  if (m.grid) {
    // comic-page grid of detail panels
    const P = PROJECTS[i]; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, cw, ch);
    const g = Math.round(ch * .018), cols = cw > ch ? 3 : 2, rows = cw > ch ? 2 : 3, pw = (cw - g * (cols + 1)) / cols, ph = (ch - g * (rows + 1)) / rows;
    const spots = [[150, 200], [420, 260], [300, 420], [180, 620], [450, 600], [300, 720]];
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const n = r * cols + k, x0 = g + k * (pw + g), y0 = g + r * (ph + g), [sx, sy] = spots[(n + (m.goff || 0)) % 6], z = 1.7 + ((n + (m.goff || 0)) % 3) * .35;
      const sc = Math.max(pw * z / 600, ph / 800 * 1.2);
      c.save(); c.beginPath(); c.rect(x0, y0, pw, ph); c.clip();
      c.setTransform(sc, 0, 0, sc, x0 + pw / 2 - sx * sc, y0 + ph / 2 - sy * sc); POSTERS[i](c, tt + n * .7, 0, 0); c.restore();
      c.setTransform(1, 0, 0, 1, 0, 0); c.lineWidth = Math.max(2, ch * .006); c.strokeStyle = '#151515'; c.strokeRect(x0, y0, pw, ph);
    }
    return;
  }
  if (m.sticker) {
    // a die-cut sticker of one detail of the poster: white border, soft shadow, slight tilt
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch);
    const spots = [[300, 260], [180, 520], [430, 420], [300, 640], [160, 230], [450, 660]], [sx, sy] = spots[m.sid % 6];
    const R = Math.min(cw, ch) * .46, rot = ((m.sid * 37) % 11 - 5) * .025, zz = 2.1 + (m.sid % 3) * .3, s = R * 2 / (600 / zz);
    c.save(); c.translate(cw / 2, ch / 2); c.rotate(rot);
    c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = R * .12; c.shadowOffsetY = R * .05;
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-R * 1.08, -R * .86, R * 2.16, R * 1.72, R * .3); c.fill();
    c.shadowColor = 'transparent'; c.beginPath(); c.roundRect(-R, -R * .78, R * 2, R * 1.56, R * .24); c.clip();
    c.translate(-sx * s, -sy * s); c.scale(s, s); POSTERS[i](c, tt + m.sid, 0, 0); c.restore();
    return;
  }
  if (m.mock) {
    // the poster printed twice on a coloured wall
    const P = PROJECTS[i]; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = P.bar; c.fillRect(0, 0, cw, ch);
    c.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 14; k++) { c.beginPath(); c.arc(cw * ((k * 0.37) % 1), ch * ((k * 0.61) % 1), ch * .12, 0, Math.PI * 2); c.fill(); }
    const s = ch * .84 / 800;
    [[.66, .07, .8], [.38, -.05, 1]].forEach(([fx, rot, sc]) => { c.save(); c.translate(cw * fx, ch * .5); c.rotate(rot); c.scale(s * sc, s * sc); c.translate(-300, -400);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(14, 18, 600, 800); c.beginPath(); c.rect(0, 0, 600, 800); c.clip(); POSTERS[i](c, tt, 0, 0); c.restore(); });
    return;
  }
  let sc = Math.max(cw * z / 600, cw / 600, ch / 800);
  const hw = cw / 2 / sc, hh = ch / 2 / sc;
  cx = clamp(cx, hw, 600 - hw); cy = clamp(cy, hh, 800 - hh);
  c.setTransform(sc, 0, 0, sc, cw / 2 - cx * sc, ch / 2 - cy * sc);
  POSTERS[i](c, tt, mouse.sx * .5, mouse.sy * .5);
}
function workUpdate(dt) {
  const w = work; if (!w) return;
  if (!isWorkMobile) {
    const k = 1 - Math.pow(.9, dt * 60);
    w.cur = lerp(w.cur, w.target, k); if (Math.abs(w.cur - w.target) < .05) w.cur = w.target;
    w.sc.style.transform = `translate3d(${-w.cur.toFixed(2)}px, 0px, 0px)`;
    w.bar.style.transform = `scaleX(${(.05 + .95 * (w.max ? w.cur / w.max : 0)).toFixed(5)})`;
    const iw = w.infos.offsetWidth, q = clamp(w.cur / 2040, 0, 1);
    w.infos.style.transform = `translate3d(${(iw * .8 * Math.pow(q, 1.27)).toFixed(2)}px, 0px, 0px)`;
    w.wrap.style.transform = `scale(${(1 - .1 * q).toFixed(5)})`; w.wrap.style.opacity = (1 - .2 * q).toFixed(4);
    w.el.querySelectorAll('.work-image-parallax__img').forEach((im) => { const r = im.parentNode.getBoundingClientRect(); im.style.transform = `translate3d(${((r.left + r.width / 2 - W / 2) * -.12).toFixed(2)}px,0,0) scale(1.34)`; });
    const two = w.el.querySelectorAll('.work-two-parallax__item .work-media__container');
    if (two.length) { const r = two[0].closest('.work-two-parallax').getBoundingClientRect(); const d = (r.left + r.width / 2 - W / 2) * .06; two[0].style.transform = `translate3d(${d.toFixed(2)}px,0,0)`; two[1].style.transform = `translate3d(${(-d).toFixed(2)}px,0,0)`; }
  }
  // reveal + draw media in view
  const frame = Math.floor(time * 30);
  w.media.forEach((m, k) => {
    const r = m.c.getBoundingClientRect();
    const vis = r.right > -50 && r.left < W + 50 && r.bottom > -50 && r.top < H + 50;
    if (vis && !w.revealed.has(k) && (isWorkMobile ? r.top < H * .9 : r.left < W * .9)) {
      w.revealed.add(k);
      const block = m.c.closest('.work-media__container')?.querySelector('.work-media__color-block'); block && block.classList.add('loaded');
      const cont = m.c.closest('.work-media__content');
      if (cont) tween(1400, (e) => { cont.style.transform = `scale(${(1.2 - .2 * e).toFixed(4)})`; }, E.outExpo);
    }
    if (vis && (!m.drawn || (m.animated && m.playing && (frame + k) % 2 === 0))) { drawCrop(m, w.i); m.drawn = true; }
  });
  const ir = w.icon.c.getBoundingClientRect();
  if (ir.left < W && ir.right > 0) {
    if (!w.icon.shown) { w.icon.shown = true; tween(800, (e) => { w.icon.c.parentNode.style.opacity = e; w.icon.c.parentNode.style.transform = `translate3d(${(-30 * (1 - e)).toFixed(2)}px,0,0)`; }, E.outCubic, 200); }
    const c = w.icon.x, s = w.icon.c.width / 300; c.setTransform(s, 0, 0, s, 0, 0); c.clearRect(0, 0, 300, 300);
    // icon = the project's poster seen small and tilted
    c.save(); c.translate(150, 150); c.rotate(Math.sin(time * 1.2) * .08); c.scale(.3, .3); c.translate(-300, -400);
    c.beginPath(); c.rect(0, 0, 600, 800); c.clip(); POSTERS[w.i](c, time, 0, 0); c.restore();
  }
}
function introPose(w, i) {
  const p = poseBase(i), r = w.intro.getBoundingClientRect(), h = H * .69;
  p.h = h; p.w = h * .75; p.s = 1;
  p.x = r.left + r.width / 2 - W / 2; p.y = H / 2 - H * .475; p.crumple = .04; p.paper = .2;
  return p;
}
function nextPose(w) {
  const i = (w.i + 1) % N, p = poseBase(i), r = w.next.getBoundingClientRect(), h = H * .553;
  p.h = h; p.w = h * .75; p.s = 1; p.x = r.left + r.width / 2 - W / 2; p.y = H / 2 - H * .472; p.crumple = .3;
  p.alpha = clamp((W - r.left) / (W * .3), 0, 1) * (w.nextIn ?? 1);
  return p;
}
function workList() {
  const w = work; if (!w || isWorkMobile) return [];
  const list = [];
  let a = introPose(w, w.i); if (w.fly) a = w.fly(a);
  const r = w.intro.getBoundingClientRect(); if (r.right > -50) list.push(a);
  const nr = w.next.getBoundingClientRect(); if (nr.left < W) list.push(nextPose(w));
  return list;
}
async function workEnter(w, fromPose) {
  w.measure(); w.el.classList.add('enter-in');
  if (!isWorkMobile) {
    const start = fromPose || (() => { const p = introPose(w, w.i); p.y -= H * .25; p.x -= W * .1; p.rz = -.35; p.rx = .9; p.crumple = 1.6; p.alpha = 1; return p; })();
    const k0 = { v: 0 };
    w.fly = (b) => mixPose(start, b, E.inOutCubic(k0.v)); carryHold = null;
    await tween(fromPose ? 900 : 1100, (k) => { k0.v = k; }, E.linear);
    w.fly = null;
  }
  springLetters(w.titleL, 0, 40, 20);
  w.subW.forEach((el, k) => { el.style.transform = 'translate(0px, 100%)'; tween(700, (e) => { el.style.transform = `translate3d(0px, ${(100 * (1 - e)).toFixed(2)}%, 0px)`; }, E.outExpo, 200 + k * 60); });
  w.descW.forEach((el, k) => { el.style.opacity = 0; tween(500, (e) => { el.style.opacity = e; el.style.transform = `translate3d(0px, ${(8 * (1 - e)).toFixed(2)}px, 0px)`; }, E.outCubic, 300 + k * 12); });
}

// ---------------------------------------------------------------- ABOUT
let about = null;
function letterSpans(text) { return text.split(' ').map((w) => `<span class="w">${[...w].map((ch) => `<span class="l">${ch}</span>`).join('')}</span>`).join(' '); }
function buildAbout() {
  pageEl.innerHTML = `<div class="about page page--about"><div class="about__container"><h1 class="about__title">About</h1>
<div class="about__description">Your Studio is a small independent studio for art direction and illustration, with a soft spot for posters and characters.</div>
<p class="about__info about__info--top"><span>${letterSpans('CONTACT US')}</span></p>
<p class="about__info about__info--left"><span>${letterSpans('BASED BY THE SEA')}</span><span>${letterSpans('SINCE 2015')}</span></p>
<p class="about__info about__info--right"><span>${letterSpans('INDEPENDENT')}</span><span>${letterSpans('SINCE 2022')}</span></p>
<p class="about__info about__info--bottom">${letterSpans("WE'LL BE THERE RAIN OR SHINE")}</p>
<div class="about__credits">Portfolio coded with <span class="heart">❤️</span> by <a href="#/about">Your Studio</a></div>
<ul class="about__links"><li><a href="#/about">Mail</a>${THUNDER}</li><li><a href="#/about">Twitter</a>${THUNDER}</li><li><a href="#/about">Instagram</a>${THUNDER}</li></ul></div></div>`;
  const a = { el: $('.about', pageEl), A: document.createElement('canvas'), B: document.createElement('canvas'), texA: gl.texture(), texB: gl.texture(), mode: 0, prog: 0, portal: 0, ox: W / 2, oy: H / 2, leave: 0, fade: 0, busy: false };
  a.xa = a.A.getContext('2d'); a.xb = a.B.getContext('2d');
  a.resize = () => { const d = Math.min(DPR, 2); for (const c of [a.A, a.B]) { c.width = Math.round(W * d); c.height = Math.round(H * d); } a.d = d; };
  a.resize();
  about = a; return a;
}
function aboutUpdate(dt) {
  const a = about; if (!a) return;
  const nextMode = (a.mode + 1) % MODES.length;
  const wantPortal = mouse.inside && !isPhone && !a.hold && a.prog === 0 && a.leave === 0 && route.name === 'about' && !a.overUI;
  const pr = (wantPortal ? 112 * H / 900 : 0);
  a.portal = lerp(a.portal, pr, 1 - Math.pow(.82, dt * 60));
  const needB = a.portal > .5 || a.prog > 0 || a.leave > 0;
  a.xa.setTransform(a.d, 0, 0, a.d, 0, 0); drawAboutScene(a.xa, W, H, MODES[a.mode], time, mouse.sx, mouse.sy); gl.upload(a.texA, a.A, false);
  if (needB) { a.xb.setTransform(a.d, 0, 0, a.d, 0, 0); drawAboutScene(a.xb, W, H, MODES[nextMode], time, mouse.sx, mouse.sy); gl.upload(a.texB, a.B, false); }
}
function aboutClick(x, y) {
  const a = about; if (!a || a.prog > 0 || a.leave > 0) return;
  a.ox = x; a.oy = y; a.hold = true;
  tween(700, (k) => { a.prog = Math.max(.0001, k); }, E.outCubic).then(() => { a.mode = (a.mode + 1) % MODES.length; a.prog = 0; });
}
function aboutEnter(a) {
  a.el.classList.add('enter-in');
  tween(500, (k) => { a.fade = k; }, E.outCubic);
  const lines = [...a.el.querySelectorAll('.about__info')];
  lines.forEach((ln, j) => { const ls = [...ln.querySelectorAll('.l')]; springLetters(ls, 150 + j * 90, 35, 10); });
}

// ---------------------------------------------------------------- router + transitions
const route = { name: '', idx: 0 };
let busy = false;
function parse() {
  const h = location.hash.replace(/^#/, '') || '/';
  if (h.startsWith('/about')) return { name: 'about' };
  const m = h.match(/^\/work\/([^/?]+)/); if (m) { const i = PROJECTS.findIndex((p) => p.slug === m[1]); if (i >= 0) return { name: 'work', idx: i }; }
  return { name: 'home' };
}
function setHeader(name) {
  main.className = `main is-page-${name === 'work' ? 'work-id' : name}`;
  header.querySelectorAll('a').forEach((a) => a.classList.toggle('router-link-active', (a.dataset.route === '/' && name === 'home') || (a.dataset.route === '/about' && name === 'about')));
}
async function go(to, first = false) {
  if (busy) { pending = to; return; }
  busy = true;
  const from = route.name;
  let carry = null;
  // ---- leave
  if (from === 'home') {
    home.names.hide();
    if (to.name === 'work') {
      // centre poster flies to the project's intro slot; the others fold away
      car.flyIdx = mod(Math.round(car.pos), N); if (car.flyIdx !== to.idx) car.flyIdx = to.idx;
      carry = homePose(car.flyIdx);
      await tween(450, (k) => { car.out = k; }, E.outCubic);
    } else {
      home.el.classList.add('animate-out');
      await tween(350, (k) => { car.out = k; }, E.inCubic);
    }
    car.out = 0; carryHold = carry ? homePose(car.flyIdx) : null; car.flyIdx = -1; home = null;
  } else if (from === 'work') {
    const w = work;
    if (!isWorkMobile) {
      const nr = w.next.getBoundingClientRect();
      if (to.name === 'work' && to.idx === (w.i + 1) % N && nr.left < W) carry = nextPose(w);
      else if (to.name === 'home' && w.intro.getBoundingClientRect().right > 0) carry = introPose(w, w.i);
    }
    work.fly = null;
    if (!carry && to.name !== 'work') { usedBlocks = true; await blocksIn(); }
    else { w.el.classList.remove('enter-in'); w.el.classList.add('animate-out'); await wait(160); }
    carryHold = carry; work = null; body.classList.remove('is-work-mobile');
  } else if (from === 'about') {
    const a = about;
    a.el.classList.add('animate-out');
    await tween(850, (k) => { a.leave = Math.max(.0001, k); }, E.inOutCubic);
    about = null;
  }
  // ---- enter
  route.name = to.name; route.idx = to.idx; setHeader(to.name);
  if (usedBlocks) blocksOut();
  body.classList.remove('cursor-pointer', 'cursor-grab', 'cursor-grabbing');
  if (to.name === 'home') {
    const start = from === 'work' ? (PROJECTS.findIndex((p) => p === PROJECTS[route.lastWork ?? 0])) : car.pos;
    buildHome(from === 'work' ? route.lastWork : mod(Math.round(start || 0), N));
    busy = false;
    await homeEnter(carry);
  } else if (to.name === 'work') {
    route.lastWork = to.idx;
    const w = buildWork(to.idx); car.pos = car.target = to.idx;
    w.fly = carry ? (() => carry) : (() => ({ ...poseBase(to.idx), alpha: 0 }));
    await new Promise((r) => requestAnimationFrame(r));
    w.measure();
    busy = false;
    await workEnter(w, carry || (from === 'home' ? null : null));
  } else {
    const a = buildAbout();
    if (!first) { $('.preloader').style.opacity = 1; preloaderBar(0); tween(500, (k) => preloaderBar(k), E.outCubic); await wait(520); tween(300, (k) => { $('.preloader').style.opacity = 1 - k; }, E.outQuad); }
    busy = false;
    aboutEnter(a);
  }
  if (pending) { const p = pending; pending = null; go(p); }
}
const blockEls = [...document.querySelectorAll('.transition-blocks__el')];
let usedBlocks = false;
function blocksIn() { blockEls.forEach((b) => { b.style.transformOrigin = 'bottom'; }); return Promise.all(blockEls.map((b, k) => tween(520, (e) => { b.style.transform = `scaleY(${e.toFixed(4)})`; }, E.inOutQuart, k * 60))); }
function blocksOut() { usedBlocks = false; blockEls.forEach((b) => { b.style.transformOrigin = 'top'; }); return Promise.all(blockEls.map((b, k) => tween(520, (e) => { b.style.transform = `scaleY(${(1 - e).toFixed(4)})`; }, E.inOutQuart, 80 + k * 60))); }
let pending = null;
addEventListener('hashchange', () => { const r = parse(); if (r.name === route.name && r.idx === route.idx) return; go(r); });

// ---------------------------------------------------------------- input
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.inside = true;
  mouse.nx = (e.clientX / W) * 2 - 1; mouse.ny = (e.clientY / H) * 2 - 1;
  if (route.name === 'home' && car.drag) {
    const dx = e.clientX - car.downX; if (Math.abs(dx) > 4) car.moved = true;
    car.target = car.startPos - dx / 62;
  }
  if (about) { about.overUI = !!e.target.closest('a, li, .app-header'); if (about.prog === 0) about.hold = false; }
  if (work && work.drag) { work.target = clamp(work.drag.t - (e.clientX - work.drag.x) * 1.5, 0, work.max); }
});
document.addEventListener('pointerleave', () => { mouse.inside = false; });
addEventListener('blur', () => { mouse.inside = false; });
addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || busy) return;
  if (e.target.closest('a, .app-header, .work-media__play, .work__scroll-indicator')) return;
  if (route.name === 'home' && home && home.ready) {
    car.drag = true; car.moved = false; car.downX = e.clientX; car.downY = e.clientY; car.downT = performance.now(); car.startPos = car.target;
  }
  if (route.name === 'work' && work && !isWorkMobile && e.pointerType !== 'mouse') work.drag = { x: e.clientX, t: work.target };
  if (route.name === 'about') about && (about.down = { x: e.clientX, y: e.clientY });
});
addEventListener('pointerup', (e) => {
  if (route.name === 'home' && car.drag) {
    car.drag = false;
    if (!car.moved && homeHitCentre(e.clientX, e.clientY)) { location.hash = `#/work/${PROJECTS[mod(Math.round(car.pos), N)].slug}`; }
    else car.target = Math.round(car.target);
  }
  if (work) work.drag = null;
  if (route.name === 'about' && about && about.down) { if (Math.hypot(e.clientX - about.down.x, e.clientY - about.down.y) < 8 && !e.target.closest('a, li, .app-header')) aboutClick(e.clientX, e.clientY); about.down = null; }
});
addEventListener('wheel', (e) => {
  if (route.name === 'home' && home && home.ready && !car.drag) {
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    car.target += clamp(d, -120, 120) / 480; car.wheelT = performance.now();
  }
  if (route.name === 'work' && work && !isWorkMobile) { work.target = clamp(work.target + e.deltaY + e.deltaX, 0, work.max); }
}, { passive: true });
document.addEventListener('click', (e) => {
  const n = e.target.closest('.home .work-names');
  if (n && route.name === 'home' && home && home.names.shown) location.hash = `#/work/${PROJECTS[home.names.idx].slug}`;
});
addEventListener('resize', layout);

// ---------------------------------------------------------------- preloader + loop
function preloaderBar(k) { $('.preloader__svg-progress path').style.strokeDashoffset = (400 * (1 - k)).toFixed(3); }
let last = performance.now(), frameN = 0;
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt; frameN++;
  mouse.sx = lerp(mouse.sx, mouse.inside ? mouse.nx : 0, 1 - Math.pow(.93, dt * 60));
  mouse.sy = lerp(mouse.sy, mouse.inside ? mouse.ny : 0, 1 - Math.pow(.93, dt * 60));
  tickTweens(dt * 1000);
  homeUpdate(dt); workUpdate(dt); aboutUpdate(dt);
  gl.clear();
  if (route.name === 'about' || about) {
    const a = about; if (a) gl.drawAbout(a.texA, a.texB, { mx: mouse.x, my: mouse.y, ox: a.ox, oy: a.oy, portal: a.portal, prog: a.prog, time, leave: a.leave, fade: a.fade });
  }
  let list = [];
  if (home) list = homeList();
  else if (work) list = workList();
  else if (carryHold) list = [carryHold];
  // redraw visible poster textures (alternating, ~30fps each)
  const seen = new Set(list.map((p) => p.tex));
  ptex.forEach((pt, i) => { if (seen.has(pt.tex) && (!pt.ready || (frameN + i) % 2 === 0)) pt.draw(); });
  if (list.length) gl.drawPosters(list, time);
  requestAnimationFrame(loop);
}
let carryHold = null;

async function boot() {
  layout();
  const pre = $('.preloader'); header.classList.add('app-header--in');
  let shown = 0; const t0 = performance.now();
  const jobs = [loadPaper(), ...FONTS_TO_LOAD.map((f) => document.fonts.load(f).catch(() => {}))];
  let done = 0; jobs.forEach((j) => j.then(() => done++));
  requestAnimationFrame(loop);
  await new Promise((res) => {
    const step = () => {
      const el = (performance.now() - t0) / 1250, curve = el < .45 ? el / .45 * .34 : el < 1.95 ? .34 + (el - .45) / 1.5 * .42 : el < 2.6 ? .76 + (el - 1.95) / .65 * .04 : .8 + (el - 2.6) / .3 * .2;
      const target = Math.min(done / jobs.length, curve);
      shown = lerp(shown, target, .2); preloaderBar(shown);
      if (shown > .995 && done === jobs.length) res(); else requestAnimationFrame(step);
    };
    step();
  });
  preloaderBar(1);
  ptex.forEach((p) => p.draw());
  tween(350, (k) => { pre.style.opacity = (1 - k).toFixed(4); }, E.outQuad);
  const r = parse();
  go(r, true);
}
boot();
window.__ys = () => ({ route: route.name, busy, work: work && { cur: work.cur, target: work.target, max: work.max }, car: { pos: car.pos, target: car.target } });
window.__scrollTo = (x) => { if (work) work.target = clamp(x, 0, work.max); };
