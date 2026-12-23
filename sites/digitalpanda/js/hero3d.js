// Your Studio hero: a holiday cubicle (all procedural), a scroll-driven camera on the same four presets as the
// reference, a voxel stand-in that sweeps away into the real scene, a CRT you can click and type into
// (YS-DOS), a showreel inside the screen, a tiny game, a screensaver, a live desk clock and the header head.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const YS = window.YS;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('glcanvas');
const wrapper = document.getElementById('anim-wrapper');

// ---------------- renderer ----------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
let DEF = scene;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;
const camera = new THREE.PerspectiveCamera(25, innerWidth / innerHeight, 0.1, 200);

DEF.add(new THREE.HemisphereLight(0xffffff, 0xcfc6dc, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(-6, 14, 12); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -18; key.shadow.camera.right = 14; key.shadow.camera.top = 14; key.shadow.camera.bottom = -10; key.shadow.camera.far = 60; key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
DEF.add(key);
const fill = new THREE.DirectionalLight(0xf3ecff, 0.45); fill.position.set(10, 4, 8); DEF.add(fill);

// ---------------- helpers ----------------
const FLOOR = -3.27, DESK = -0.6;
const mats = new Map();
function mat(color, o = {}) {
  const k = color + JSON.stringify(o); if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.75, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, map: o.map || null, transparent: !!o.t, opacity: o.op ?? 1 });
  m.userData.vox = o.vox ?? color; mats.set(k, m); return m;
}
function mesh(geo, m, x = 0, y = 0, z = 0, parent = DEF, o = {}) {
  const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); if (o.ry) me.rotation.y = o.ry; if (o.rx) me.rotation.x = o.rx; if (o.rz) me.rotation.z = o.rz;
  me.castShadow = o.cast !== false; me.receiveShadow = true; if (o.novox) me.userData.novox = true; parent.add(me); return me;
}
// box by min/max corners
function boxMM(x0, y0, z0, x1, y1, z1, m, r = 0.05, parent = DEF, o = {}) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0; const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  return mesh(g, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent, o);
}
const box = (w, h, d, m, x, y, z, r = 0.05, parent = DEF, o = {}) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), m, x, y, z, parent, o);
const cyl = (rt, rb, h, m, x, y, z, parent = DEF, o = {}) => mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 28), m, x, y, z, parent, o);
const sph = (r, m, x, y, z, parent = DEF, o = {}) => mesh(new THREE.SphereGeometry(r, 28, 20), m, x, y, z, parent, o);
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { canvas: c, ctx: g }; return t; }
function plane(w, h, tex, x, y, z, parent = DEF, o = {}) { const m = new THREE.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.85, transparent: !!o.t }); m.userData.vox = o.vox ?? 0xdddddd; return mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, parent, { ...o, cast: false }); }

// ---------------- palette ----------------
const C = { wall: 0x8b8a92, wallIn: 0x86858d, wallDark: 0x4e4d54, trim: 0x77767d, desk: 0xe9e9ec, deskEdge: 0xd2d2d6, modesty: 0x3f3e45, drawer: 0xc9c9cf, drawerD: 0xb4b4bb,
  crt: 0xeeece6, crtD: 0xd9d6cf, screen: 0x111711, snow: 0xffffff, orange: 0xf0622a, chairDark: 0x2c2c30, metal: 0xb9bcc4, hoodie: 0x7a27f8, hoodie2: 0x5a1ad0, bot: 0xf4f3f6, visor: 0x101018 };

// ---------------- cubicle ----------------
const room = new THREE.Group(); scene.add(room); DEF = room;
const WALL_TOP = 3.55;
const mWall = mat(C.wall, { r: 0.95 }), mWallIn = mat(C.wallIn, { r: 0.98 }), mTrim = mat(C.trim, { r: 0.6 }), mSnow = mat(C.snow, { r: 0.9 });
// back walls (two panels, the raised centre one behind)
boxMM(-12.4, FLOOR, -3.05, 6.75, WALL_TOP, -2.65, mWallIn, 0.06);
boxMM(-8.8, FLOOR, -4.4, 2.6, WALL_TOP + 0.75, -4.0, mWall, 0.06);
// left + right walls
boxMM(-12.85, FLOOR, -3.05, -12.45, WALL_TOP, 4.6, mWallIn, 0.06);
boxMM(6.35, FLOOR, -3.05, 6.75, WALL_TOP - 0.25, 3.3, mat(C.wallDark, { r: 0.95 }), 0.06);
// wall caps with snow
function snowCap(x0, z0, x1, z1, y) { boxMM(x0 - .04, y - .06, z0 - .04, x1 + .04, y + .06, z1 + .04, mTrim, 0.04); const n = Math.max(3, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.7));
  for (let i = 0; i < n; i++) { const t = (i + .5) / n; const sx = lerp(x0, x1, t), sz = lerp(z0, z1, t); const s = 0.75 + Math.sin(i * 7.3) * 0.25;
    box(Math.max(.45, (x1 - x0) / n * 1.3), 0.12 * s + 0.06, Math.max(.45, (z1 - z0) / n * 1.3), mSnow, sx, y + 0.1 + 0.03 * s, sz, 0.06, DEF, { cast: false }); } }
snowCap(-12.4, -3.05, 6.75, -2.65, WALL_TOP); snowCap(-12.85, -3.05, -12.45, 4.6, WALL_TOP); snowCap(-8.8, -4.4, 2.6, -4.0, WALL_TOP + 0.75); snowCap(6.35, -3.05, 6.75, 3.3, WALL_TOP - 0.25);

// desks: main along back wall + return along left wall
const mDesk = mat(C.desk, { r: 0.55 }), mDeskE = mat(C.deskEdge, { r: 0.6 });
boxMM(-12.4, DESK - 0.18, -2.65, 5.6, DESK, 0.85, mDesk, 0.08);
boxMM(-12.45, DESK - 0.18, 0.85, -9.1, DESK, 4.4, mDesk, 0.08);
// snow drifts along the desk edges
for (let i = 0; i < 16; i++) { const x = -11.9 + i * 1.1, s = 0.7 + 0.3 * Math.sin(i * 2.1); if (x > -1.6 && x < 1.4) continue; box(0.9 * s, 0.07, 0.5, mSnow, x, DESK + 0.035, 0.6 - (i % 3) * 0.12, 0.03, DEF, { cast: false }); }
for (let i = 0; i < 4; i++) box(0.8, 0.07, 0.6, mSnow, -10.9 + (i % 2) * 0.6, DESK + 0.035, 1.4 + i * 0.75, 0.03, DEF, { cast: false });
boxMM(-12.2, FLOOR + 0.25, -2.55, 5.4, DESK - 0.18, -2.4, mat(C.modesty, { r: 0.9 }), 0.03);
boxMM(-12.35, FLOOR, 0.9, -12.2, DESK - 0.18, 4.3, mat(C.modesty, { r: 0.9 }), 0.03);
// right pedestal (3 drawers) + left mobile pedestal
const mDr = mat(C.drawer, { r: 0.5 }), mDrD = mat(C.drawerD, { r: 0.5 }), mHandle = mat(0x8d8d95, { r: 0.35, m: 0.6 });
function pedestal(x0, x1, z0, z1, y0, y1, n) { boxMM(x0, y0, z0, x1, y1, z1, mDrD, 0.06); const h = (y1 - y0 - 0.12) / n;
  for (let i = 0; i < n; i++) { const yb = y0 + 0.06 + i * h; const hh = i === 0 && n === 3 ? h * 1.25 : h; boxMM(x0 + 0.06, yb + 0.03, z1 - 0.02, x1 - 0.06, yb + h - 0.03, z1 + 0.06, mDr, 0.04); box(0.5, 0.06, 0.06, mHandle, (x0 + x1) / 2, yb + h - 0.22, z1 + 0.09, 0.02); } }
pedestal(2.0, 5.1, -2.3, 0.75, FLOOR, DESK - 0.18, 3);
pedestal(-8.3, -5.6, -0.8, 1.6, FLOOR + 0.28, -1.15, 2);
for (const [x, z] of [[-8.1, -0.6], [-5.8, -0.6], [-8.1, 1.4], [-5.8, 1.4]]) sph(0.13, mat(0x222226), x, FLOOR + 0.13, z);

// ---------------- computer ----------------
DEF = scene;
const mCrt = mat(C.crt, { r: 0.45 }), mCrtD = mat(C.crtD, { r: 0.5 });
const CPU_TOP = 0.55;
boxMM(-1.4, DESK, -2.2, 1.1, CPU_TOP, 0.42, mCrt, 0.1); // desktop case
boxMM(-0.05, -0.2, 0.42, 0.95, -0.02, 0.46, mat(0x2a2a2a), 0.02); // floppy slot
boxMM(-0.05, 0.08, 0.42, 0.95, 0.3, 0.46, mCrtD, 0.02);
for (let i = 0; i < 14; i++) boxMM(-1.25 + i * 0.07, -0.42, 0.42, -1.21 + i * 0.07, -0.05, 0.45, mat(0x222222), 0.005);
cyl(0.09, 0.09, 0.04, mat(0x444444), -1.1, 0.3, 0.44, scene, { rx: Math.PI / 2 }); cyl(0.07, 0.07, 0.04, mat(0x9a9a9a), -0.8, 0.3, 0.44, scene, { rx: Math.PI / 2 });
const stickerCols = [0xf0622a, 0x7a27f8, 0x39c539, 0x2a6bff, 0xffc83a, 0xff6ad5];
stickerCols.forEach((c, i) => boxMM(-0.65 + (i % 3) * 0.2, 0.05 + Math.floor(i / 3) * 0.18, 0.42, -0.5 + (i % 3) * 0.2, 0.18 + Math.floor(i / 3) * 0.18, 0.445, mat(c, { r: 0.5 }), 0.01));
// CRT (group origin = bottom centre of the body)
const crt = new THREE.Group(); crt.position.set(-0.12, CPU_TOP, 0); scene.add(crt);
box(2.64, 2.15, 1.5, mCrt, 0, 1.075, -0.8, 0.3, crt);
box(2.2, 1.8, 1.3, mCrtD, 0, 1.05, -1.85, 0.38, crt);
box(1.8, 1.5, 0.4, mCrtD, 0, 1.05, -2.45, 0.33, crt);
box(1.98, 1.68, 0.08, mat(0xd3d0c8, { r: 0.5 }), -0.14, 0.915, -0.07, 0.17, crt);
const screenTex = canvasTex(1024, 846, () => {}); screenTex.minFilter = THREE.LinearFilter;
const sg = new THREE.PlaneGeometry(1.82, 1.5, 24, 24); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.91, y = p.getY(i) / 0.75; p.setZ(i, 0.06 * (1 - x * x) * (1 - y * y)); } sg.computeVertexNormals(); }
const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }); screenMat.userData.vox = 0x1c241c;
const screen = mesh(sg, screenMat, -0.14, 0.915, -0.03, crt, { cast: false });
const glass = mesh(sg.clone(), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.08, metalness: 0, envMapIntensity: 1.4 }), -0.14, 0.915, 0.0, crt, { cast: false, novox: true });
box(0.4, 1.66, 0.06, mat(0xe2dfd8, { r: 0.5 }), 1.02, 0.95, -0.05, 0.05, crt);
box(0.28, 0.28, 0.05, mat(0x8c63ff, { r: 0.35, e: 0x2a0d70, ei: 0.4 }), 1.02, 1.58, -0.01, 0.05, crt);
const badge = plane(0.2, 0.2, canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.font = '900 92px "Wide Sub",Arial'; g.textAlign = 'center'; g.fillText('Y', 64, 98); }), 1.02, 1.58, 0.02, crt, { t: true, vox: 0x8c63ff });
for (let i = 0; i < 3; i++) box(0.22, 0.05, 0.03, mat(0x9a9890), 1.02, 1.18 - i * 0.08, -0.01, 0.01, crt);
box(0.22, 0.05, 0.03, mat(0x39c539, { e: 0x39c539, ei: 0.5 }), 1.02, 0.95, -0.01, 0.01, crt);
for (let i = 0; i < 3; i++) { cyl(0.1, 0.11, 0.08, mat(0xcfccc4, { r: 0.35 }), 1.02, 0.72 - i * 0.24, 0.0, crt, { rx: Math.PI / 2 }); }
box(2.4, 0.1, 1.3, mSnow, 0, 2.2, -0.85, 0.05, crt, { cast: false }); box(0.9, 0.08, 0.7, mSnow, -0.6, 2.27, -0.7, 0.04, crt, { cast: false });
box(2.3, 0.08, 1.0, mSnow, -0.3, CPU_TOP + 0.04, 0.0, 0.04, scene, { cast: false });
// keyboard
const kb = new THREE.Group(); kb.position.set(-0.4, DESK, 1.35); kb.rotation.x = 0.06; DEF.add(kb);
box(2.3, 0.12, 0.8, mCrt, 0, 0.06, 0, 0.04, kb);
for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) box(0.13, 0.05, 0.13, mat(0xdedbd3, { r: 0.6 }), -1.0 + c * 0.155, 0.14, -0.27 + r * 0.17, 0.02, kb, { cast: false });
// mouse
box(0.26, 0.12, 0.38, mCrt, 1.4, DESK + 0.06, 1.5, 0.1);

DEF = room;
// ---------------- desk props ----------------
// mug
const mug = new THREE.Group(); mug.position.set(1.85, DESK, 0.55); DEF.add(mug);
cyl(0.27, 0.25, 0.55, mat(0x7fd36a, { r: 0.35 }), 0, 0.275, 0, mug); cyl(0.23, 0.23, 0.02, mat(0x3a2a20, { r: 0.2 }), 0, 0.52, 0, mug);
mesh(new THREE.TorusGeometry(0.15, 0.045, 10, 20), mat(0x7fd36a, { r: 0.35 }), 0.3, 0.28, 0, mug, { rz: Math.PI / 2 });
// LED clock
const clockTex = canvasTex(256, 96, () => {});
const clock = new THREE.Group(); clock.position.set(2.85, DESK, 0.15); clock.rotation.y = -0.25; DEF.add(clock);
box(0.95, 0.42, 0.32, mat(0xf5c21b, { r: 0.4 }), 0, 0.42, 0, 0.06, clock);
plane(0.8, 0.28, clockTex, 0, 0.42, 0.165, clock, { vox: 0x3a1c00 });
for (const sx of [-0.3, 0.3]) { box(0.05, 0.3, 0.05, mat(0xf5c21b), sx, 0.12, 0.05, 0.02, clock); }
// mini figurine of the mascot
const fig = new THREE.Group(); fig.position.set(2.15, DESK, -0.25); DEF.add(fig);
sph(0.2, mat(C.bot, { r: 0.3 }), 0, 0.62, 0, fig); box(0.26, 0.12, 0.05, mat(C.visor, { r: 0.15 }), 0, 0.64, 0.17, 0.05, fig);
box(0.3, 0.36, 0.22, mat(0x7a27f8, { r: 0.6 }), 0, 0.3, 0, 0.08, fig); box(0.3, 0.12, 0.22, mat(0xf0622a, { r: 0.6 }), 0, 0.06, 0, 0.04, fig);
// lamp
const lamp = new THREE.Group(); lamp.position.set(-5.6, DESK, -2.0); DEF.add(lamp);
cyl(0.32, 0.36, 0.08, mat(0xf2f2f2, { r: 0.4 }), 0, 0.04, 0, lamp);
const arm1 = cyl(0.04, 0.04, 2.2, mat(0xeeeeee, { r: 0.3, m: 0.2 }), 0.25, 1.05, 0.35, lamp, { rz: -0.25, rx: 0.32 });
const arm2 = cyl(0.04, 0.04, 1.6, mat(0xeeeeee, { r: 0.3, m: 0.2 }), 0.82, 2.1, 0.75, lamp, { rz: 1.1 });
const shade = cyl(0.12, 0.34, 0.45, mat(0xf4f4f4, { r: 0.35 }), 1.45, 1.85, 0.95, lamp, { rz: 0.9 });
// file holders
for (let i = 0; i < 2; i++) { boxMM(-4.6 + i * 0.62, DESK, -1.9, -4.08 + i * 0.62, DESK + 1.05 - i * 0.12, -0.9, mat(0x4a8fd6, { r: 0.5 }), 0.03); for (let k = 0; k < 4; k++) boxMM(-4.52 + i * 0.62 + k * 0.1, DESK + 0.1, -1.8, -4.46 + i * 0.62 + k * 0.1, DESK + 0.95 - i * 0.12 - k * 0.03, -1.0, mat(0xf7f7f2), 0.01); }
// pen cup
cyl(0.17, 0.15, 0.42, mat(0xfafafa, { r: 0.4 }), 3.55, DESK + 0.21, -1.1);
[[0xf0622a, .1], [0x7a27f8, -.1], [0x39c539, .05], [0x2a6bff, -.05]].forEach(([c, a], i) => cyl(0.025, 0.025, 0.7, mat(c), 3.55 + a, DESK + 0.6, -1.1 + (i % 2) * .06 - .03, DEF, { rz: a }));
// plants
function plant(x, z, s = 1) { const g = new THREE.Group(); g.position.set(x, DESK, z); g.scale.setScalar(s); DEF.add(g);
  cyl(0.34, 0.26, 0.42, mat(0xd8875a, { r: 0.7 }), 0, 0.21, 0, g); cyl(0.3, 0.3, 0.03, mat(0x4a3424), 0, 0.42, 0, g);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; const lf = sph(0.16, mat(0x3f9a4a, { r: 0.6 }), Math.cos(a) * 0.18, 0.6 + (i % 3) * 0.16, Math.sin(a) * 0.18, g); lf.scale.set(0.7, 1.6, 0.7); lf.rotation.z = Math.cos(a) * 0.5; lf.rotation.x = Math.sin(a) * 0.5; }
  box(0.4, 0.07, 0.4, mSnow, 0, 0.98, 0, 0.03, g, { cast: false }); return g; }
plant(-8.6, -1.6, 1.1); plant(4.45, -1.45, 1.0);
// tiny christmas tree with ornaments
const tree = new THREE.Group(); tree.position.set(-6.4, DESK, -1.4); DEF.add(tree);
cyl(0.32, 0.28, 0.32, mat(0xf2f2f2, { r: 0.5 }), 0, 0.16, 0, tree);
[[0.75, 0.75, 0.7], [0.58, 0.68, 1.2], [0.4, 0.58, 1.65], [0.22, 0.5, 2.05]].forEach(([r, h, y]) => { mesh(new THREE.ConeGeometry(r, h, 18), mat(0x2f7d43, { r: 0.75 }), 0, y, 0, tree); mesh(new THREE.ConeGeometry(r * 0.9, h * 0.35, 18), mSnow, 0, y + h * 0.2, 0, tree, { cast: false }); });
const ornCols = [0xff3b3b, 0xffd23a, 0x3a8bff, 0xff6ad5, 0xffffff];
for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.55 + (i / 14) * 1.5, r = 0.72 * (1 - (y - 0.4) / 2.0); sph(0.07, mat(ornCols[i % 5], { r: 0.25, m: 0.3 }), Math.cos(a) * r, y, Math.sin(a) * r, tree); }
mesh(new THREE.OctahedronGeometry(0.16), mat(0xffd23a, { e: 0xffb000, ei: 0.6 }), 0, 2.45, 0, tree);
// snowman
const sm = new THREE.Group(); sm.position.set(-5.35, DESK, -0.8); DEF.add(sm);
sph(0.34, mSnow, 0, 0.32, 0, sm); sph(0.24, mSnow, 0, 0.78, 0, sm); cyl(0.2, 0.2, 0.05, mat(0x222222), 0, 1.0, 0, sm); cyl(0.14, 0.14, 0.32, mat(0x222222), 0, 1.18, 0, sm);
mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 16), mat(0x39c539), 0, 0.6, 0, sm, { rx: Math.PI / 2 });
mesh(new THREE.ConeGeometry(0.04, 0.2, 8), mat(0xff7a1a), 0, 0.8, 0.28, sm, { rx: Math.PI / 2 });
// gifts
function gift(x, z, w, h, c, rib) { const g = new THREE.Group(); g.position.set(x, DESK, z); g.rotation.y = (x * 13) % 1; DEF.add(g); box(w, h, w * 0.9, mat(c, { r: 0.6 }), 0, h / 2, 0, 0.02, g); box(w + 0.02, h + 0.02, 0.08, mat(rib, { r: 0.4 }), 0, h / 2, 0, 0.01, g); box(0.08, h + 0.02, w * 0.9 + 0.02, mat(rib, { r: 0.4 }), 0, h / 2, 0, 0.01, g); sph(0.08, mat(rib), 0, h + 0.04, 0, g); }
gift(-6.4, -0.3, 0.42, 0.35, 0xff6ad5, 0x39c539); gift(3.6, 0.45, 0.5, 0.42, 0x2f9a55, 0xff3b3b); gift(4.15, 0.2, 0.42, 0.34, 0xf0622a, 0xffffff); gift(-7.6, 0.6, 0.45, 0.35, 0x47b6c9, 0xffd23a);
gift(-8.0, -1.15 + 0.6, 0.4, 0.3, 0x47b6c9, 0xffd23a);

// ---------------- posters + corkboard ----------------
function poster(w, h, x, y, z, draw, ry = 0, wall = DEF) { const t = canvasTex(Math.round(w * 160), Math.round(h * 160), draw); const p = plane(w, h, t, x, y, z, wall, { ry }); p.rotation.y = ry; return p; }
const ink = '#14121a';
poster(1.6, 2.15, -11.0, 1.35, -2.62, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h * .45, w * .36, 0, 7); g.stroke(); g.strokeRect(w * .2, h * .2, w * .6, w * .6);
  g.fillStyle = ink; g.beginPath(); g.arc(w / 2, h * .3, w * .1, 0, 7); g.fill(); g.fillRect(w * .44, h * .36, w * .12, h * .2); [[-1, -.2], [1, -.2], [-1, .2], [1, .2]].forEach(([s, a]) => { g.save(); g.translate(w / 2, h * .42); g.rotate(s * (1.3 + a)); g.fillRect(0, -6, w * .3, 12); g.restore(); });
  ['#e5432f', '#2a6bff', '#ffc83a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(w * (.18 + i * .22), h * .72, w * .18, h * .06); }); g.font = `700 ${w * .06}px Georgia`; g.fillStyle = ink; g.textAlign = 'center'; g.fillText('THE PROPORTIONAL BOT', w / 2, h * .88); });
poster(1.5, 2.1, -9.25, 1.5, -2.62, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b5c8a'); gr.addColorStop(1, '#10243b'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(w * .7, h * .22, w * .12, 0, 7); g.fill();
  g.fillStyle = '#f4f3f6'; g.beginPath(); g.arc(w * .45, h * .55, w * .2, 0, 7); g.fill(); g.fillStyle = '#101018'; g.fillRect(w * .3, h * .5, w * .3, h * .07); g.fillStyle = '#5fe0ff'; g.fillRect(w * .36, h * .52, w * .05, h * .03); g.fillRect(w * .48, h * .52, w * .05, h * .03);
  g.fillStyle = '#7a27f8'; g.fillRect(w * .25, h * .66, w * .4, h * .22); g.strokeStyle = '#e8e8f0'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); });
poster(1.7, 1.7, -7.25, 2.0, -2.62, (g, w, h) => { g.fillStyle = '#3fb4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w * (.1 + i * .17), h * (.18 + (i % 2) * .08), w * .1, 0, 7); g.fill(); }
  g.fillStyle = '#ffb02e'; g.save(); g.translate(w / 2, h * .58); for (let k = 0; k < 5; k++) { g.rotate(1.2566); g.fillRect(-w * .05, 0, w * .1, h * .3); } g.restore(); g.fillStyle = '#f0622a'; g.beginPath(); g.arc(w / 2, h * .58, w * .09, 0, 7); g.fill(); });
// sticky notes near poster wall
const noteCols = ['#fff38a', '#b8f2a0', '#ffc7e8', '#bfe6ff', '#ffd8a8'];
for (let i = 0; i < 7; i++) poster(0.42, 0.42, -6.6 + (i % 3) * 0.5 + (i * 0.37 % 0.2), 2.9 - Math.floor(i / 3) * 0.55, -2.615 + i * 0.001, (g, w, h) => { g.fillStyle = noteCols[i % 5]; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(10, 18 + k * 16); g.lineTo(w - 12 - k * 8, 18 + k * 16); g.stroke(); } });
// band poster left of the monitor
poster(1.55, 2.25, -2.55, 1.95, -2.6, (g, w, h) => { g.fillStyle = '#1d1a2a'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, h, w, 0); gr.addColorStop(0, '#39c539'); gr.addColorStop(1, '#2a6bff'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h * .45); g.lineTo(w, h); g.fill();
  g.fillStyle = '#f4f3f6'; g.beginPath(); g.arc(w * .5, h * .38, w * .2, 0, 7); g.fill(); g.fillStyle = '#101018'; g.fillRect(w * .33, h * .35, w * .34, h * .06); g.fillStyle = '#ffd23a'; g.save(); g.translate(w * .5, h * .62); g.rotate(-.5); g.fillRect(-w * .32, -h * .025, w * .64, h * .05); g.restore();
  g.fillStyle = '#ff8a5a'; g.fillRect(0, h * .83, w, h * .17); g.fillStyle = ink; g.font = `900 ${w * .12}px "Wide Sub",Arial`; g.textAlign = 'center'; g.fillText('LIVE TONIGHT', w / 2, h * .94); g.fillStyle = '#fff'; g.font = `900 ${w * .11}px "Wide Sub",Arial`; g.fillText('PIXEL PUSHERS', w / 2, h * .12); });
// corkboard + fitness poster right of monitor
boxMM(1.75, 0.3, -2.66, 5.0, 3.0, -2.56, mat(0x9b6a43, { r: 0.95 }), 0.03);
boxMM(1.7, 0.25, -2.67, 5.05, 3.05, -2.62, mat(0x6b6a70), 0.02);
for (let i = 0; i < 8; i++) poster(0.42, 0.42, 3.4 + (i % 4) * 0.42, 2.6 - Math.floor(i / 4) * 0.5, -2.55 + i * 0.001, (g, w, h) => { g.fillStyle = noteCols[(i + 2) % 5]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(10, 14, w * .6, 4); g.fillRect(10, 26, w * .4, 4); }, -0.08 + (i % 3) * 0.06);
poster(1.35, 1.85, 2.55, 1.55, -2.53, (g, w, h) => { g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e6b4a'; g.font = `800 ${w * .085}px Inter,Arial`; g.textAlign = 'center'; g.fillText('BOT-STENICS', w / 2, h * .09); g.font = `600 ${w * .05}px Inter,Arial`; g.fillText('DESK STRETCH GUIDE', w / 2, h * .14);
  for (let k = 0; k < 6; k++) { const x = (k % 2) * w * .48 + w * .06, y = h * (.2 + Math.floor(k / 2) * .26); g.fillStyle = '#e9f3ee'; g.fillRect(x, y, w * .42, h * .22); g.fillStyle = '#14121a'; g.beginPath(); g.arc(x + w * .12, y + h * .07, w * .05, 0, 7); g.fill(); g.fillRect(x + w * .18, y + h * .1, w * .18, h * .03); g.fillStyle = '#39c539'; g.fillRect(x + w * .04, y + h * .17, w * .3, h * .02); } });
poster(0.7, 0.85, 5.6, 2.2, -2.62, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a8fd6'; g.fillRect(10, 10, w - 20, h * .7); g.fillStyle = '#f4f3f6'; g.beginPath(); g.arc(w / 2, h * .4, w * .2, 0, 7); g.fill(); });

// ---------------- garland + lights ----------------
const bulbCols = [0xff3b3b, 0xffd23a, 0x3a8bff, 0xff6ad5, 0x39c539, 0xffffff];
function garland(x0, z0, x1, z1, y, sag, color, n) {
  const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, sw = Math.abs(Math.sin(t * Math.PI * Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.2))); pts.push(new THREE.Vector3(lerp(x0, x1, t), y - sag * sw, lerp(z0, z1, t))); }
  const curve = new THREE.CatmullRomCurve3(pts); const tube = mesh(new THREE.TubeGeometry(curve, n * 4, 0.11, 6, false), mat(color, { r: 0.9 }), 0, 0, 0, DEF, { cast: false });
  for (let i = 0; i < n * 3; i++) { const p = curve.getPoint(i / (n * 3)); const s = sph(0.12, mat(color, { r: 0.95 }), p.x + Math.sin(i) * 0.05, p.y + Math.cos(i * 1.7) * 0.06, p.z, DEF, { cast: false }); s.scale.set(1, 0.8, 1); }
  for (let i = 0; i < n; i++) { const p = curve.getPoint((i + 0.5) / n); const c = bulbCols[i % bulbCols.length]; sph(0.11, mat(c, { e: c, ei: 0.9, r: 0.3 }), p.x, p.y - 0.18, p.z + 0.05, DEF, { cast: false }); }
}
garland(-12.35, -2.55, -1.0, -2.55, WALL_TOP - 0.05, 0.55, 0x2f7d43, 22);
garland(-1.0, -2.55, 6.6, -2.55, WALL_TOP - 0.05, 0.55, 0x2a8a96, 14);
garland(-12.35, -2.6, -12.35, 4.4, WALL_TOP - 0.05, 0.5, 0x2f7d43, 12);

// ---------------- chair + mascot ----------------
const mOrange = mat(C.orange, { r: 0.55 }), mMetal = mat(C.metal, { r: 0.25, m: 0.85 });
const chair = new THREE.Group(); chair.position.set(-3.75, FLOOR, 1.35); chair.rotation.y = 0.55; scene.add(chair);
for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + 0.3; const leg = box(1.5, 0.1, 0.16, mMetal, Math.cos(a) * 0.72, 0.38, Math.sin(a) * 0.72, 0.04, chair); leg.rotation.y = -a; sph(0.15, mat(0x1d1d20, { r: 0.4 }), Math.cos(a) * 1.42, 0.15, Math.sin(a) * 1.42, chair); }
cyl(0.11, 0.11, 1.5, mMetal, 0, 1.15, 0, chair);
box(2.05, 0.38, 2.0, mOrange, 0, 2.05, 0, 0.18, chair);
const back = box(2.0, 2.3, 0.35, mOrange, 0, 3.3, 0.95, 0.17, chair); back.rotation.x = -0.12;
for (let k = 0; k < 2; k++) box(1.7, 0.05, 0.38, mat(0xd94f1c, { r: 0.6 }), 0, 2.75 + k * 0.8, 0.97, 0.02, chair).rotation.x = -0.12;
for (const s of [-1, 1]) { box(0.12, 0.85, 0.12, mMetal, s * 1.08, 2.55, -0.1, 0.03, chair); box(0.22, 0.12, 1.2, mat(0x2a2a2a, { r: 0.5 }), s * 1.08, 2.98, -0.15, 0.05, chair); box(0.12, 0.12, 0.9, mMetal, s * 1.08, 2.6, 0.6, 0.03, chair).rotation.x = 0.9; }
// mascot ("Bit"): round white head with a dark visor, purple hoodie, santa hat; seated, facing the screen
function mascotHead(parent, scale = 1, holiday = true) {
  const h = new THREE.Group(); h.scale.setScalar(scale); parent.add(h);
  const skull = sph(1, mat(C.bot, { r: 0.28 }), 0, 0, 0, h); skull.scale.set(1.08, 0.98, 1.0);
  const visor = sph(1, mat(C.visor, { r: 0.12, m: 0.2 }), 0, -0.02, 0.22, h); visor.scale.set(0.92, 0.6, 0.82);
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x9ff4ff, emissive: 0x5fe8ff, emissiveIntensity: 1.6, roughness: 0.3 }); eyeM.userData.vox = 0x9ff4ff;
  const eyes = []; for (const s of [-1, 1]) { const e = sph(0.15, eyeM, s * 0.32, 0.02, 0.98, h); e.scale.set(1, 1.25, 0.4); eyes.push(e); }
  for (const s of [-1, 1]) { cyl(0.32, 0.32, 0.18, mat(0xc9c6d6, { r: 0.35 }), s * 1.05, 0, 0, h, { rz: Math.PI / 2 }); cyl(0.2, 0.2, 0.2, mat(0x7a27f8, { r: 0.4 }), s * 1.12, 0, 0, h, { rz: Math.PI / 2 }); }
  const ant = new THREE.Group(); ant.position.set(0.35, 0.92, 0); h.add(ant); cyl(0.035, 0.035, 0.45, mat(0xc9c6d6), 0, 0.22, 0, ant); const tip = sph(0.11, mat(0xff5a8a, { e: 0xff2a6a, ei: 0.6 }), 0, 0.48, 0, ant);
  let hat = null; if (holiday) { hat = new THREE.Group(); hat.position.set(-0.1, 0.62, -0.05); hat.rotation.z = 0.22; h.add(hat);
    cyl(0.95, 0.95, 0.32, mSnow, 0, 0.05, 0, hat); const cone = mesh(new THREE.ConeGeometry(0.85, 1.6, 24), mat(0xe2312b, { r: 0.6 }), 0.15, 0.9, 0, hat); cone.rotation.z = -0.35; sph(0.24, mSnow, 0.62, 1.55, 0, hat); }
  return { h, eyes, ant, tip, visor };
}
const bot = new THREE.Group(); bot.position.set(-3.75, FLOOR, 1.35); bot.rotation.y = 0.55; scene.add(bot);
const mHood = mat(C.hoodie, { r: 0.85 }), mHood2 = mat(C.hoodie2, { r: 0.85 });
const torso = sph(1, mHood, 0, 3.35, 0.15, bot); torso.scale.set(1.25, 1.35, 1.0);
box(1.6, 0.5, 0.25, mat(0x39c539, { r: 0.8 }), 0, 3.05, 1.02, 0.12, bot); // pocket stripe on the back
box(2.1, 0.32, 0.9, mat(0xf0622a, { r: 0.8 }), 0, 4.35, 0.55, 0.15, bot); // hood bunched on the back
for (const s of [-1, 1]) { const up = cyl(0.36, 0.33, 1.3, mHood2, s * 1.2, 3.55, -0.35, bot, { rx: 1.05 }); up.rotation.z = s * 0.2; sph(0.34, mat(0x2a2a30, { r: 0.6 }), s * 0.95, 3.1, -1.05, bot); }
for (const s of [-1, 1]) { cyl(0.42, 0.42, 1.7, mat(0x2c2c34, { r: 0.8 }), s * 0.55, 2.45, -0.75, bot, { rx: Math.PI / 2 }); cyl(0.38, 0.38, 1.45, mat(0x2c2c34, { r: 0.8 }), s * 0.55, 1.6, -1.55, bot); box(0.62, 0.38, 0.9, mat(0x1d1d22, { r: 0.6 }), s * 0.55, 0.88, -1.7, 0.15, bot); }
const headPivot = new THREE.Group(); headPivot.position.set(0, 4.95, -0.05); bot.add(headPivot);
const H1 = mascotHead(headPivot, 1.02, true); H1.h.rotation.y = Math.PI; // facing the screen (away from the camera)

// coworker: peeks over the right wall once you scroll
const cow = new THREE.Group(); cow.position.set(5.6, FLOOR, -3.9); cow.rotation.y = -0.35; scene.add(cow);
const cowBody = sph(1, mat(0x39c539, { r: 0.85 }), 0, 4.3, 0, cow); cowBody.scale.set(1.35, 1.5, 1.0);
const cowHead = new THREE.Group(); cowHead.position.set(0, 6.25, 0.1); cow.add(cowHead); const H2 = mascotHead(cowHead, 1.0, false);
for (const s of [-1, 1]) { const a = cyl(0.3, 0.3, 1.6, mat(0x2fa82f, { r: 0.85 }), s * 1.0, 4.6, 0.95, cow, { rx: 1.35 }); a.rotation.z = s * -0.2; sph(0.32, mat(0x2a2a30), s * 0.9, 4.75, 1.75, cow); }
cow.position.y = FLOOR - 6;

// shadow-catcher floor
const floorM = new THREE.ShadowMaterial({ opacity: 0.12 }); const floor = mesh(new THREE.PlaneGeometry(60, 60), floorM, -4, FLOOR, 0, DEF, { rx: -Math.PI / 2, cast: false, novox: true }); floor.rotation.x = -Math.PI / 2;

room.position.set(0, 0, -1); room.rotation.y = 0.1; room.updateMatrix(); { const P = new THREE.Vector3(0, 0, -1); room.position.copy(P.clone().sub(P.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.1))); }
// ---------------- camera presets (same numbers as the reference) ----------------
const PRESETS = {
  desktop: [[0.6, 2.2, 3.0, -2.1, -41, 25],  // wide view re-framed by eye to the reference render (their model sits rotated/tilted in the patch)
    [-0.05, 0.33, -0.02, -1.25, -2.51, 25], [-0.14, 0, 0.12, -1.62, -1.75, 12.0], [0.17, 0.89, 0.17, -1.48, 0.67, 12.6]],
  mobile: [[5.93, 0.9, 1.4, -1.47, -53.93, 28.54], [0.04, 0.63, 0.18, -1.13, -16.11, 16.37], [0.04, 0.63, 0.16, -1.53, -5.37, 19.24], [0.04, 0.63, 0.2, -1.52, -0.44, 13.92]]
};
const MOBILE_UA = /\b(?:Android|iPhone|iPad|iPod|Mobile)\b/i.test(navigator.userAgent);
const track = (aspect) => (MOBILE_UA && aspect < 1.4 ? 'mobile' : 'desktop');
function preset(name, s) { const sets = PRESETS[name]; const a = clamp(Math.floor(s), 0, 3), b = clamp(Math.ceil(s), 0, 3); if (s < 0) return sets[0]; const f = s % 1; return sets[a].map((v, i) => v + (sets[b][i] - v) * f); }
function applyCamera(cam, vals, aspect, name) {
  const [ex, ey, tr, bo, dl, fov] = vals; const ez = name === 'mobile' ? 5 : clamp(12 - 6 * aspect, 6, 12);
  cam.position.set(ex, ey, ez); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.translateX(-tr); cam.translateY(-bo); cam.translateZ(-dl);
  cam.fov = fov; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}

// ---------------- CRT screen: terminal / showreel / game / screensaver ----------------
const SC = screenTex.userData.ctx, SW = 1024, SH = 846;
const T = { lines: [], input: '', focused: false, mode: 'term', modeT: 0, lastInput: performance.now(), sound: false, game: null };
const P = YS.terminal.prompt;
function out(...ls) { ls.forEach((l) => T.lines.push(l)); }
function boxed(title, rows, w = 46) { const top = '╔' + '═'.repeat(w) + '╗', bot = '╚' + '═'.repeat(w) + '╝'; const r = (s) => '║ ' + s.padEnd(w - 2) + ' ║'; const o = [top]; if (title) { o.push(r(title)); o.push('╟' + '─'.repeat(w) + '╢'); } rows.forEach((x) => o.push(r(x))); o.push(bot); return o; }
const BAR = '§BAR';
function help() { out(BAR, ...boxed('YS-DOS v1.0  ::  COMMAND REFERENCE', ['', 'ARCHIVE', '  DIR /WORK        List the archive', '  WATCH SHOWREEL    Roll the tape', '', 'SIGNAL', '  PLAY GAME         Play the game', '  CONTACT US        Open a line to a human', '', 'SYSTEM', '  WHOAMI            Identify the operator', '  CREDITS           The people responsible', '  HELP              This list', '  CLS               Wipe the screen']), BAR, ''); }
function boot() { T.lines = []; out('Hello, human. What can I do for you today?', '', P + ' help'); help(); }
boot();
function run(cmd) {
  const c = cmd.trim().toLowerCase().replace(/\s+/g, ' ');
  out(P + ' ' + cmd);
  if (!c) return;
  if (c === 'help' || c === '?') help();
  else if (c === 'cls' || c === 'clear') T.lines = [];
  else if (c === 'dir /work' || c === 'dir' || c === 'dir/work' || c === 'ls') { out(' Volume in drive A is YS_ARCHIVE', ' Directory of A:\\WORK', ''); YS.terminal.work.forEach(([n, d]) => out(' ' + n.padEnd(11) + 'DSK  ' + d)); out('', '        ' + YS.terminal.work.length + ' file(s)', '        Type a name to read it.', ''); }
  else if (c === 'whoami') { out(BAR, ...boxed('', ['USER       : GUEST', 'PRIVILEGE  : OBSERVER', 'SESSION    : ACTIVE', '', 'You are the one on the other side of the', 'glass. I can see you. Figuratively.'], 44), BAR, ''); }
  else if (c === 'credits') { out(BAR, ...boxed('BEHIND THE GLASS', ['', ...YS.terminal.credits.map(([r, n]) => r.padEnd(19) + n), '', 'Built in a small room. Assembled everywhere.'], 46), BAR, ''); }
  else if (c === 'play game' || c === 'play') { out('Launching the game...'); setTimeout(() => { T.mode = 'loading'; T.modeT = performance.now(); setTimeout(startGame, 2600); }, 1800); }
  else if (c === 'watch showreel' || c === 'showreel') { out('Rewinding the tape...'); setTimeout(() => YS.playShowreel && YS.playShowreel(), 300); }
  else if (c === 'contact us' || c === 'contact') { out('Opening a line to a human...'); setTimeout(() => YS.openContact && YS.openContact(), 500); }
  else { const hit = YS.terminal.work.find(([n]) => n.toLowerCase() === c); const cs = YS.cases.find((k) => k.slug === c);
    if (cs) { out('Reading ' + c.toUpperCase() + '...'); setTimeout(() => { location.href = 'project/?p=' + cs.slug; }, 700); }
    else if (hit) out(hit[0] + ' is in cold storage. Try TIDEWELL, BRIGHTLOOP or HALVEX.', '');
    else out('Bad command or file name', ''); }
}
// --- tiny platformer ---
function startGame() {
  const map = ['################', '#..............#', '#..............#', '#.........*....#', '#.......####...#', '#..............#', '#...###........#', '#.........###..#', '#..............#', '#.###.......####', '#..............#', '################'];
  T.game = { map, x: 2.2, y: 9.6, vx: 0, vy: 0, on: false, keys: {}, won: false, t: performance.now() }; T.mode = 'game';
}
function stepGame(dt) {
  const g = T.game; if (!g) return; const solid = (x, y) => (g.map[Math.floor(y)] || '#')[Math.floor(x)] === '#';
  g.vx = (g.keys.ArrowRight ? 6 : 0) - (g.keys.ArrowLeft ? 6 : 0); g.vy += 30 * dt; if (g.keys.jump && g.on) { g.vy = -13; g.on = false; } g.keys.jump = false;
  let nx = g.x + g.vx * dt; if (!solid(nx - 0.35, g.y - 0.4) && !solid(nx + 0.35, g.y - 0.4) && !solid(nx - .35, g.y + .38) && !solid(nx + .35, g.y + .38)) g.x = nx;
  let ny = g.y + g.vy * dt; if (solid(g.x - 0.3, ny + 0.4) || solid(g.x + 0.3, ny + 0.4)) { if (g.vy > 0) { g.on = true; g.y = Math.floor(ny + 0.4) - 0.4; } g.vy = 0; } else if (solid(g.x - .3, ny - .45) || solid(g.x + .3, ny - .45)) { g.vy = 0; } else { g.y = ny; g.on = false; }
  if ((g.map[Math.floor(g.y)] || '')[Math.floor(g.x)] === '*') g.won = true;
}
// --- drawing ---
const GREEN = '#d6f5cf';
function crtFrame(g, bright = 1) {
  const v = g.createRadialGradient(SW / 2, SH / 2, SH * 0.2, SW / 2, SH / 2, SW * 0.75); v.addColorStop(0, `rgba(0,0,0,0)`); v.addColorStop(1, `rgba(0,0,0,${0.75})`); g.fillStyle = v; g.fillRect(0, 0, SW, SH);
  g.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < SH; y += 4) g.fillRect(0, y, SW, 2);
}
function drawTerm(now) {
  const g = SC; g.fillStyle = '#18201a'; g.fillRect(0, 0, SW, SH);
  const bg = g.createRadialGradient(SW / 2, SH * .45, 0, SW / 2, SH / 2, SW * .7); bg.addColorStop(0, 'rgba(70,95,70,.35)'); bg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = bg; g.fillRect(0, 0, SW, SH);
  g.font = '34px "Term", monospace'; g.textBaseline = 'top'; g.shadowColor = 'rgba(190,255,190,.55)'; g.shadowBlur = 8; g.fillStyle = GREEN;
  const lh = 31, x0 = 70, maxL = Math.floor((SH - 130) / lh);
  const caret = (Math.floor(now / 530) % 2 === 0) || !T.focused;
  const lines = [...T.lines, P + ' ' + T.input + '\u0000']; const view = lines.slice(-maxL);
  view.forEach((l, i) => { const y = 64 + i * lh;
    if (l === BAR) { const gr = g.createLinearGradient(x0, 0, x0 + 700, 0); gr.addColorStop(0, 'rgba(214,245,207,.85)'); gr.addColorStop(1, 'rgba(214,245,207,.55)'); g.fillStyle = gr; g.fillRect(x0, y + 6, 720, 16); g.fillStyle = GREEN; return; }
    const txt = l.replace('\u0000', ''); g.fillText(txt, x0, y); if (l.endsWith('\u0000') && caret) { const w = g.measureText(txt).width; g.fillRect(x0 + w + 4, y + 2, 16, 26); } });
  g.shadowBlur = 0; crtFrame(g);
}
const titles = ['Your Studio', 'Living, Breathing, Digital Experiences', 'Showreel'];
function drawReel(now, fade) {
  const g = SC, t = (now - T.modeT) / 1000; const clip = Math.floor(t / 2.0) % 3, ct = (t % 2.0) / 2.0;
  const pals = [['#1b3a2c', '#7ef0a0', '#ffd23a'], ['#160f2e', '#7a27f8', '#5fe8ff'], ['#0f1e33', '#39c539', '#ff6ad5']]; const [a, b, c] = pals[clip];
  g.fillStyle = a; g.fillRect(0, 0, SW, SH);
  // stage beams
  for (let k = 0; k < 5; k++) { const ang = Math.sin(t * 0.9 + k * 1.3) * 0.5; g.save(); g.translate(SW * (0.15 + k * 0.18), -40); g.rotate(ang); const gr = g.createLinearGradient(0, 0, 0, SH * 1.1); gr.addColorStop(0, b + 'aa'); gr.addColorStop(1, b + '00'); g.fillStyle = gr; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.lineTo(150, SH * 1.1); g.lineTo(-150, SH * 1.1); g.fill(); g.restore(); }
  // hero object per clip
  g.save(); g.translate(SW / 2 + Math.sin(t) * 40, SH * 0.55);
  if (clip === 0) { g.rotate(t * 0.6); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = i % 2 ? b : c; g.fillRect(60, -18, 200 + Math.sin(t * 3 + i) * 40, 36); } }
  else if (clip === 1) { for (let i = 0; i < 7; i++) { const r = 60 + i * 45 + (ct * 45); g.strokeStyle = i % 2 ? b : c; g.globalAlpha = 1 - i / 8; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); } g.globalAlpha = 1; }
  else { g.fillStyle = '#f4f3f6'; g.beginPath(); g.arc(0, -40, 150, 0, 7); g.fill(); g.fillStyle = '#101018'; g.beginPath(); g.ellipse(0, -30, 130, 70, 0, 0, 7); g.fill(); g.fillStyle = '#5fe8ff'; g.shadowColor = '#5fe8ff'; g.shadowBlur = 30; const bl = Math.abs(Math.sin(t * 2)) > 0.1 ? 1 : 0.15; g.fillRect(-70, -50, 36, 46 * bl); g.fillRect(34, -50, 36, 46 * bl); g.shadowBlur = 0; g.fillStyle = c; g.fillRect(-200, 120, 400, 200); }
  g.restore();
  for (let i = 0; i < 40; i++) { const x = (i * 97 + t * 60 * (1 + i % 3)) % SW, y = (i * 53 + Math.sin(t + i) * 30) % SH; g.fillStyle = `rgba(255,255,255,${0.08 + (i % 5) * 0.03})`; g.beginPath(); g.arc(x, y, 3 + (i % 4) * 3, 0, 7); g.fill(); }
  const tt = titles[clip], ta = clamp(Math.min(ct * 5, (1 - ct) * 5), 0, 1);
  g.fillStyle = `rgba(255,255,255,${0.85 * ta})`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 64px "Mori Sub",Arial'; g.fillText(tt, SW / 2, SH * 0.47); g.textAlign = 'left';
  // mute icon
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.fillStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; const mx = SW / 2 - 24, my = SH - 120;
  g.beginPath(); g.moveTo(mx, my - 10); g.lineTo(mx + 14, my - 10); g.lineTo(mx + 30, my - 26); g.lineTo(mx + 30, my + 26); g.lineTo(mx + 14, my + 10); g.lineTo(mx, my + 10); g.closePath(); g.stroke();
  if (!T.sound) { g.beginPath(); g.moveTo(mx + 42, my - 12); g.lineTo(mx + 64, my + 12); g.moveTo(mx + 64, my - 12); g.lineTo(mx + 42, my + 12); g.stroke(); } else { g.beginPath(); g.arc(mx + 34, my, 20, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(mx + 34, my, 34, -0.8, 0.8); g.stroke(); }
  // end-of-tape logo glow as the camera dives in
  if (fade > 0) { g.fillStyle = `rgba(4,3,8,${fade})`; g.fillRect(0, 0, SW, SH); const lg = clamp(fade * 1.6 - 0.2, 0, 1) * clamp((1 - fade) * 3, 0, 1) * 0.45; g.globalAlpha = lg; g.fillStyle = '#39c539'; g.shadowColor = '#39c539'; g.shadowBlur = 60; g.font = '900 300px "Wide Sub",Arial'; g.textAlign = 'center'; g.fillText('YS', SW / 2, SH * 0.6); g.shadowBlur = 0; g.textAlign = 'left'; g.globalAlpha = 1; }
  crtFrame(g);
}
function drawGame(now) {
  const g = SC, gm = T.game; g.fillStyle = '#10141a'; g.fillRect(0, 0, SW, SH); const s = 56, ox = (SW - 16 * s) / 2, oy = 90;
  gm.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { g.fillStyle = (x + y) % 2 ? '#7fa9b8' : '#6b95a6'; g.fillRect(ox + x * s, oy + y * s, s - 2, s - 2); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(ox + x * s, oy + y * s, s - 2, 6); } else if (ch === '*') { g.fillStyle = '#ffd23a'; g.save(); g.translate(ox + (x + .5) * s, oy + (y + .5) * s); g.rotate(now / 400); g.fillRect(-14, -14, 28, 28); g.restore(); } }));
  g.fillStyle = '#f4f3f6'; g.fillRect(ox + (gm.x - .35) * s, oy + (gm.y - .45) * s, .7 * s, .85 * s); g.fillStyle = '#101018'; g.fillRect(ox + (gm.x - .28) * s, oy + (gm.y - .3) * s, .56 * s, .22 * s); g.fillStyle = '#5fe8ff'; g.fillRect(ox + (gm.x - .18) * s, oy + (gm.y - .26) * s, 8, 8); g.fillRect(ox + (gm.x + .06) * s, oy + (gm.y - .26) * s, 8, 8);
  g.font = '34px "Term",monospace'; g.fillStyle = GREEN; g.textBaseline = 'top'; g.fillText(gm.won ? 'LEVEL CLEAR!  ESC TO EXIT' : 'LEVEL 1      ← → MOVE   SPACE JUMP   ESC QUIT', ox, SH - 120); crtFrame(g);
}
function drawLoading(now) { const g = SC; g.fillStyle = '#18201a'; g.fillRect(0, 0, SW, SH); g.font = '40px "Term",monospace'; g.fillStyle = GREEN; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Loading' + '.'.repeat(1 + Math.floor(now / 300) % 3), SW / 2, SH / 2); g.textAlign = 'left'; crtFrame(g); }
function drawSaver(now) {
  const g = SC, t = now / 1000; g.fillStyle = '#141a15'; g.fillRect(0, 0, SW, SH); const cx = SW / 2, cy = SH / 2, s = 22;
  const sp = Math.cos(t * 1.4); const pix = ['..XXXXXX..', '.XXXXXXXX.', 'XXXXXXXXXX', 'XOOOOOOOOX', 'XOEOOOOEOX', 'XOOOOOOOOX', 'XXXXXXXXXX', '.XXXXXXXX.', '..XXXXXX..'];
  pix.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; g.fillStyle = ch === 'X' ? (sp > 0 ? '#d6f5cf' : '#9bb89a') : ch === 'E' ? '#5fe8ff' : '#2a3a2c'; g.fillRect(cx + (x - 5) * s * sp, cy + (y - 4.5) * s, s * Math.max(0.08, Math.abs(sp)), s - 2); }));
  crtFrame(g);
}
// keyboard for the terminal
addEventListener('keydown', (e) => {
  T.lastInput = performance.now(); if (T.mode === 'saver') { T.mode = 'term'; return; }
  if (T.mode === 'game') { if (e.key === 'Escape') { T.mode = 'term'; T.game = null; out(P + ' play game', 'Thanks for playing.', ''); } else if (e.key === ' ' || e.key === 'ArrowUp') { T.game.keys.jump = true; e.preventDefault(); } else if (e.key.startsWith('Arrow')) { T.game.keys[e.key] = true; e.preventDefault(); } return; }
  if (!T.focused || T.mode !== 'term') return; if (e.metaKey || e.ctrlKey) return;
  if (e.key === 'Enter') { const v = T.input; T.input = ''; run(v); e.preventDefault(); }
  else if (e.key === 'Backspace') { T.input = T.input.slice(0, -1); e.preventDefault(); }
  else if (e.key === 'Escape') T.focused = false;
  else if (e.key.length === 1 && T.input.length < 40) { T.input += e.key; e.preventDefault(); }
});
addEventListener('keyup', (e) => { if (T.game && e.key.startsWith('Arrow')) T.game.keys[e.key] = false; });

// ---------------- clock ----------------
let lastClock = '';
function drawClock() { const d = new Date(); const s = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':'); if (s === lastClock) return; lastClock = s;
  const g = clockTex.userData.ctx; g.fillStyle = '#2a1405'; g.fillRect(0, 0, 256, 96); g.font = '64px "Term",monospace'; g.fillStyle = '#ff9a1a'; g.shadowColor = '#ff7a00'; g.shadowBlur = 10; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, 50); g.shadowBlur = 0; clockTex.needsUpdate = true; }

// ---------------- voxel stand-in ----------------
const BG = [0.965, 0.937, 1];
function voxelize() {
  scene.updateMatrixWorld(true);
  const pts = [], cols = []; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isMesh || o.userData.novox || !o.visible) return; let hidden = false; for (let q = o; q; q = q.parent) if (q === cow) hidden = true; if (hidden) return;
    const g = o.geometry, pos = g.attributes.position, idx = g.index; const col = new THREE.Color(o.material.userData.vox ?? 0xcccccc);
    const tri = idx ? idx.count / 3 : pos.count / 3; const m = o.matrixWorld;
    for (let i = 0; i < tri; i++) {
      const i0 = idx ? idx.getX(i * 3) : i * 3, i1 = idx ? idx.getX(i * 3 + 1) : i * 3 + 1, i2 = idx ? idx.getX(i * 3 + 2) : i * 3 + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(m); b.fromBufferAttribute(pos, i1).applyMatrix4(m); c.fromBufferAttribute(pos, i2).applyMatrix4(m);
      const area = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; let n = Math.min(160, Math.floor(area * 45) + (Math.random() < (area * 45) % 1 ? 1 : 0));
      for (let k = 0; k < n; k++) { let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; } p.copy(a).addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v); pts.push(p.x, p.y, p.z); cols.push(col.r, col.g, col.b); }
    }
  });
  const SIZES = [1.6, 0.8, 0.4]; const levels = [];
  SIZES.forEach((sz, li) => { const map = new Map();
    for (let i = 0; i < pts.length; i += 3) { const kx = Math.floor(pts[i] / sz), ky = Math.floor((pts[i + 1] - FLOOR) / sz), kz = Math.floor(pts[i + 2] / sz); const k = kx + ',' + ky + ',' + kz; let e = map.get(k); if (!e) { e = [kx, ky, kz, 0, 0, 0, 0]; map.set(k, e); } e[3] += cols[i]; e[4] += cols[i + 1]; e[5] += cols[i + 2]; e[6]++; }
    const arr = []; map.forEach((e) => { if (e[6] < 3 && li === 2) return; const cx = (e[0] + 0.5) * sz, cy = FLOOR + (e[1] + 0.5) * sz, cz = (e[2] + 0.5) * sz; let par = [cx, cy, cz, sz];
      if (li > 0) { const ps = SIZES[li - 1]; par = [(Math.floor(cx / ps) + 0.5) * ps, FLOOR + (Math.floor((cy - FLOOR) / ps) + 0.5) * ps, (Math.floor(cz / ps) + 0.5) * ps, ps]; }
      arr.push([cx, cy, cz, sz, ...par, e[3] / e[6], e[4] / e[6], e[5] / e[6], ((e[0] * 73856093 ^ e[1] * 19349663 ^ e[2] * 83492791) >>> 0) % 1000 / 1000]); });
    levels.push(arr); });
  return levels;
}
const VX = { canvas: null, renderer: null, scene: null, mesh: null, bg: null, level: -1, split: 1, splitStart: 0, gone: 0, goneStart: 0, dissolving: false, done: false, levels: null };
const COMMON = `uniform float uGone, uAspect; float ease(float t){t=clamp(t,0.,1.);return t*t*(3.-2.*t);} const float FEATHER=.35; float front(vec2 ndc){float r=(1.-ndc.y)*.5;return ease((uGone*(1.+FEATHER)-r)/FEATHER);}`;
function buildVoxels() {
  const cv = document.createElement('canvas'); cv.id = 'voxel-proxy'; cv.setAttribute('aria-hidden', 'true'); wrapper.after(cv); VX.canvas = cv;
  VX.renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, premultipliedAlpha: true }); VX.renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); VX.renderer.setClearColor(0, 0);
  VX.scene = new THREE.Scene(); VX.levels = voxelize();
  const bgMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uBg: { value: new THREE.Vector3(...BG) }, uRes: { value: new THREE.Vector2(1, 1) }, uGone: { value: 0 }, uAspect: { value: 1 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}', fragmentShader: `precision highp float; uniform vec3 uBg; uniform vec2 uRes; ${COMMON} void main(){vec2 ndc=gl_FragCoord.xy/uRes*2.-1.; float a=1.-front(ndc); gl_FragColor=vec4(uBg*a,a);}` });
  bgMat.blending = THREE.CustomBlending; bgMat.blendSrc = THREE.OneFactor; bgMat.blendDst = THREE.OneMinusSrcAlphaFactor;
  VX.bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bgMat); VX.bg.frustumCulled = false; VX.bg.renderOrder = -1; VX.scene.add(VX.bg);
  VX.mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { uSplit: { value: 1 }, uIntro: { value: 0 }, uGone: { value: 0 }, uAspect: { value: 1 }, uTint: { value: 0.8 }, uTintCol: { value: new THREE.Vector3(...BG) } },
    vertexShader: `attribute vec4 aPos; attribute vec4 aParent; attribute vec3 aCol; attribute float aSeed; uniform float uSplit, uIntro, uTint; uniform vec3 uTintCol; varying vec3 vCol; varying float vAlpha; ${COMMON}
      void main(){ float s=ease(uSplit*1.6-aSeed*.6); vec3 c=mix(aParent.xyz,aPos.xyz,s); float size=mix(aParent.w,aPos.w,s)*1.002;
        vec4 cc=projectionMatrix*viewMatrix*vec4(c,1.); float a=ease((uIntro*(1.+FEATHER)-(1.+cc.y/max(cc.w,1e-4))*.5)/FEATHER); size*= a>.001?mix(.7,1.,a):0.;
        float k=front(cc.xy/max(cc.w,1e-4)); size*=1.-.3*k; vAlpha=1.-k;
        vec3 n=normal; float shade=n.y>.5?1.:n.y<-.5?.72:abs(n.x)>.5?.86:.94; vCol=mix(mix(aCol*shade,uTintCol,uTint),uTintCol,1.-a);
        gl_Position=projectionMatrix*viewMatrix*vec4(c+position*size,1.); }`,
    fragmentShader: `precision highp float; varying vec3 vCol; varying float vAlpha; void main(){ gl_FragColor=vec4(vCol*vAlpha,vAlpha);} ` });
  VX.mat.blending = THREE.CustomBlending; VX.mat.blendSrc = THREE.OneFactor; VX.mat.blendDst = THREE.OneMinusSrcAlphaFactor;
  setLevel(0, false);
}
function setLevel(li, animate = true) {
  const arr = VX.levels[li]; const g = new THREE.InstancedBufferGeometry(); const base = new THREE.BoxGeometry(1, 1, 1); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.normal = base.attributes.normal;
  const P4 = new Float32Array(arr.length * 4), Q4 = new Float32Array(arr.length * 4), C3 = new Float32Array(arr.length * 3), S1 = new Float32Array(arr.length);
  arr.forEach((v, i) => { P4.set(v.slice(0, 4), i * 4); Q4.set(animate ? v.slice(4, 8) : v.slice(0, 4), i * 4); C3.set(v.slice(8, 11), i * 3); S1[i] = v[11]; });
  g.setAttribute('aPos', new THREE.InstancedBufferAttribute(P4, 4)); g.setAttribute('aParent', new THREE.InstancedBufferAttribute(Q4, 4)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(C3, 3)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(S1, 1)); g.instanceCount = arr.length;
  if (VX.mesh) { VX.scene.remove(VX.mesh); VX.mesh.geometry.dispose(); }
  VX.mesh = new THREE.Mesh(g, VX.mat); VX.mesh.frustumCulled = false; VX.scene.add(VX.mesh); VX.level = li; VX.split = animate ? 0 : 1; VX.splitStart = performance.now();
}
const easeCss = (t) => { // cubic-bezier(.25,.1,.25,1)
  const at = (s, a, b) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3, sl = (s, a, b) => 3 * a * (1 - s) ** 2 + 6 * (b - a) * s * (1 - s) + 3 * (1 - b) * s * s;
  if (t <= 0 || t >= 1) return clamp(t, 0, 1); let s = t; for (let i = 0; i < 8; i++) { const e = at(s, .25, .25) - t, d = sl(s, .25, .25); if (Math.abs(e) < 1e-6 || !d) break; s = clamp(s - e / d, 0, 1); } return at(s, .1, 1); };
const VT = { introDelay: 1500, introMs: 1000, l1: 2300, l2: 2950, dissolve: 3700, fxMs: 450 };
function tickVoxels(now) {
  if (VX.done || !VX.renderer) return;
  const w = innerWidth, h = innerHeight; VX.renderer.setSize(w, h, false);
  if (VX.level === 0 && now > VT.l1) setLevel(1); if (VX.level === 1 && now > VT.l2) setLevel(2);
  if (VX.split < 1) VX.split = Math.min(1, (now - VX.splitStart) / 700);
  if (!VX.dissolving && now > VT.dissolve && YS.heroS() < 3) { VX.dissolving = true; VX.goneStart = now; }
  VX.gone = VX.dissolving ? easeCss(Math.min(1, (now - VX.goneStart) / VT.fxMs)) : 0;
  const intro = reduced ? 1 : easeCss(clamp((now - VT.introDelay) / VT.introMs, 0, 1));
  VX.mat.uniforms.uSplit.value = VX.split; VX.mat.uniforms.uIntro.value = intro; VX.mat.uniforms.uGone.value = VX.gone; VX.bg.material.uniforms.uGone.value = VX.gone;
  VX.bg.material.uniforms.uRes.value.set(VX.renderer.domElement.width, VX.renderer.domElement.height);
  VX.canvas.style.opacity = String(clamp((3 - YS.heroS()) / 0.2, 0, 1));
  VX.renderer.render(VX.scene, camera);
  if (VX.gone >= 1) { VX.done = true; VX.renderer.dispose(); VX.canvas.remove(); document.dispatchEvent(new CustomEvent('voxel:handoff')); }
}

// ---------------- header head (own renderer) ----------------
const headCanvas = document.getElementById('studio-head');
const HR = { r: new THREE.WebGLRenderer({ canvas: headCanvas, alpha: true, antialias: true, preserveDrawingBuffer: true }), scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 1, 0.1, 50), mx: 0, my: 0, rx: 0, ry: 0, wake: 0 };
HR.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); HR.r.outputColorSpace = THREE.SRGBColorSpace; HR.r.toneMapping = THREE.ACESFilmicToneMapping; HR.r.setClearColor(0, 0);
HR.scene.environment = scene.environment; HR.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a6e6, 1.0)); const hk = new THREE.DirectionalLight(0xffffff, 1.4); hk.position.set(-3, 4, 6); HR.scene.add(hk);
const HH = mascotHead(HR.scene, 1, false); HR.cam.position.set(0, 0.05, 6.1); HR.cam.lookAt(0, 0.05, 0);
addEventListener('pointermove', (e) => { HR.mx = (e.clientX / innerWidth) * 2 - 1; HR.my = -((e.clientY / innerHeight) * 2 - 1); }, { passive: true });
document.getElementById('logo-mark').addEventListener('mouseenter', () => { HR.wake = performance.now(); });
function tickHead(now) {
  const size = headCanvas.clientWidth; if (!size) return; HR.r.setSize(size, size, false);
  HR.ry += (HR.mx * 0.6 - HR.ry) * 0.08; HR.rx += (-HR.my * 0.35 - HR.rx) * 0.08;
  const wk = HR.wake && now - HR.wake < 7000 ? (now - HR.wake) / 1000 : -1;
  HH.h.rotation.set(HR.rx, HR.ry + (wk >= 0 && wk < 0.9 ? easeCss(wk / 0.9) * Math.PI * 2 : 0), wk >= 0 ? Math.sin(wk * 6) * 0.08 * Math.max(0, 1 - wk / 3) : 0);
  const blink = (now % 3800) < 120 ? 0.1 : 1; HH.eyes.forEach((e) => { e.scale.set(wk >= 0 ? 1.35 : 1, (wk >= 0 ? 1.6 : 1.25) * blink, 0.4); });
  HH.tip.material.emissiveIntensity = wk >= 0 ? 1 + Math.sin(now / 80) : 0.6;
  HR.r.render(HR.scene, HR.cam);
}
let footerHeadDone = false;

// ---------------- interaction: click the screen ----------------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitScreen(x, y) { ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObject(screen, false)[0]; }
const heroActive = () => { const s = YS.heroS(); return s > -0.5 && s < 2.6; };
addEventListener('pointermove', (e) => { if (!heroActive() || e.target.closest('a,button,input,textarea,label,.nav-form')) { document.body.style.cursor = ''; return; } document.body.style.cursor = hitScreen(e.clientX, e.clientY) ? 'pointer' : ''; }, { passive: true });
addEventListener('click', (e) => {
  if (!heroActive() || e.target.closest('a,button,input,textarea,label,.nav-form,.header')) { T.focused = false; return; }
  const h = hitScreen(e.clientX, e.clientY); T.lastInput = performance.now();
  if (!h) { T.focused = false; return; }
  if (T.mode === 'reel') { const u = h.uv; if (u && Math.abs(u.x - 0.5) < 0.08 && u.y < 0.2) { T.sound = !T.sound; YS.reelSound && YS.reelSound(T.sound); } return; }
  if (T.mode === 'saver') T.mode = 'term'; T.focused = true;
});
// showreel autoscroll: crossing s = 1.5 downwards eases the page to s = 2 over 1.2 s
YS.playShowreel = () => { const y = YS.heroYFor(2); window.lenis ? window.lenis.scrollTo(y, { duration: 1.2 }) : scrollTo(0, y); };
let prevTarget = null;
// a soft pad for the showreel when unmuted
let actx = null, pad = null;
YS.reelSound = (on) => { try { if (on) { actx = actx || new AudioContext(); pad = actx.createGain(); pad.gain.value = 0.04; pad.connect(actx.destination); [220, 277.2, 329.6].forEach((f) => { const o = actx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(pad); o.start(); }); } else if (pad) { pad.disconnect(); pad = null; } } catch (er) {} };

// ---------------- main loop ----------------
let s = null, lastT = 0, cowY = FLOOR - 6;
const darkEl = document.createElement('div'); darkEl.style.cssText = 'position:absolute;inset:0;background:#05010e;opacity:0;pointer-events:none'; wrapper.appendChild(darkEl);
function frame(now) {
  requestAnimationFrame(frame);
  const w = innerWidth, h = innerHeight; const aspect = w / h;
  renderer.setSize(w, h, false);
  const target = YS.heroS ? YS.heroS() : 0;
  if (s === null || now - lastT > 500) s = target; else { s += (target - s) / 10; if (Math.abs(target - s) < 1e-5) s = target; }
  lastT = now;
  if (prevTarget !== null && prevTarget < 1.56 && target >= 1.56 && target < 1.9 && target > prevTarget) YS.playShowreel();
  prevTarget = target;
  const name = track(aspect); applyCamera(camera, preset(name, s), aspect, name);
  // screen mode by section
  const wantReel = s > 1.62;
  if (wantReel && T.mode !== 'reel') { T.prev = T.mode === 'reel' ? T.prev : T.mode; T.mode = 'reel'; T.modeT = now; }
  if (!wantReel && T.mode === 'reel') { T.mode = T.game ? 'game' : 'term'; T.lastInput = now; if (T.sound) { T.sound = false; YS.reelSound(false); } }
  if (s < 0.5) T.lastInput = now; if (T.mode === 'term' && !T.focused && now - T.lastInput > 25000) T.mode = 'saver';
  if (T.mode === 'game') stepGame(1 / 60);
  const fade = clamp((s - 2.55) / 0.3, 0, 1);
  if (T.mode === 'term') drawTerm(now); else if (T.mode === 'reel') drawReel(now, fade); else if (T.mode === 'game') drawGame(now); else if (T.mode === 'loading') drawLoading(now); else drawSaver(now);
  screenTex.needsUpdate = true; drawClock();
  darkEl.style.opacity = String(clamp((s - 2.5) / 0.25, 0, 1) * 0.82 + clamp((s - 2.92) / 0.08, 0, 1) * 0.18);
  wrapper.style.visibility = s > 3.4 ? 'hidden' : 'visible';
  // coworker pops up once scrolled
  const cowT = s > 0.1 && s < 1.2 ? -0.35 : FLOOR - 6; cowY += (cowT - cowY) * 0.08; cow.position.y = cowY; cow.visible = cowY > FLOOR - 5.2; cowHead.rotation.z = Math.sin(now / 600) * 0.08; cowHead.rotation.y = -0.5 + Math.sin(now / 900) * 0.15;
  // idle motion of the seated mascot
  headPivot.rotation.x = 0.06 + Math.sin(now / 1400) * 0.03; headPivot.rotation.z = Math.sin(now / 2100) * 0.03; H1.tip.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(now / 300);
  if (wrapper.style.visibility !== 'hidden') renderer.render(scene, camera);
  if (!reduced) tickVoxels(now);
  tickHead(now);
  if (!footerHeadDone && now > 6000) { footerHeadDone = true; const fh = document.getElementById('footer-head'); if (fh) fh.src = headCanvas.toDataURL('image/png'); }
}
// head shows inside the disc once the scene is in
setTimeout(() => headCanvas.classList.add('start'), reduced ? 0 : 4900);
if (!reduced) buildVoxels();
requestAnimationFrame(frame);
window.__hero = { scene, camera, T, run, VX };
