// WebGL layer for the Your Studio page: silk background / tunnel, hello tube, 3D cursor,
// sticker physics, DOM-tracked images (reveal + pixel-dissolve hover) and the footer balloon word.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const SRGB2LIN = /* glsl */`
vec3 toLin(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045, c)); }`;
const NOISE = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }`;

const BG_FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform float uTime, uTT, uDark, uTun, uWarp, uHole, uLight;
varying vec2 vUv;
${NOISE}
${SRGB2LIN}
vec3 silk(vec2 uv){
  vec2 p = vec2(uv.x*uRes.x/uRes.y, uv.y);
  float t = uTime*0.05;
  vec2 q = p + vec2(fbm(p*1.1 + t), fbm(p*1.1 - t + 3.1))*0.55;
  float s = dot(q, vec2(0.62, 0.78))*2.6 + t*1.2;
  float b = pow(sin(s*3.14159)*0.5+0.5, 4.0);
  float b2 = pow(sin(s*6.28318 + 1.3)*0.5+0.5, 6.0);
  float m = fbm(q*0.8 + 7.0);
  vec3 deep = uLight > .5 ? vec3(178.,208.,236.)/255. : vec3(4.,12.,62.)/255.;
  vec3 mid  = uLight > .5 ? vec3(203.,226.,246.)/255. : vec3(9.,24.,110.)/255.;
  vec3 hi   = uLight > .5 ? vec3(255.,246.,226.)/255. : vec3(26.,52.,196.)/255.;
  vec3 c = mix(deep, mid, smoothstep(0.25, 0.75, m));
  c = mix(c, hi, clamp(b*smoothstep(0.35, 0.8, m+0.15) + b2*0.35*smoothstep(0.5,0.9,m), 0., 1.));
  return c;
}
vec3 pal(float h){
  if(h<.42) return vec3(100.,240.,255.)/255.;
  if(h<.60) return vec3(80.,200.,255.)/255.;
  if(h<.72) return vec3(70.,125.,255.)/255.;
  if(h<.83) return vec3(140.,90.,255.)/255.;
  if(h<.95) return vec3(215.,100.,255.)/255.;
  return vec3(210.,252.,255.)/255.;
}
vec3 streaks(vec2 frag){
  vec2 q = (frag - 0.5*uRes)/uRes.y;
  float r = length(q), a = atan(q.y, q.x);
  vec3 acc = vec3(0.);
  for(int L=0; L<4; L++){
    float N = 190.0 + float(L)*140.0;
    float id = floor((a/6.2831853 + 0.5)*N);
    for(int k=-1; k<=1; k++){
      float sid = mod(id + float(k), N);
      float h1 = h11(sid*1.37 + float(L)*91.7), h2 = h11(sid*7.13 + float(L)*13.1), h3 = h11(sid*3.71 + float(L)*47.3);
      float ac = ((sid + 0.5 + (h1-0.5)*0.8)/N - 0.5)*6.2831853;
      float dperp = r*abs(sin(a-ac))*uRes.y;
      if(cos(a-ac) < 0.) continue;
      float spd = (0.3 + 0.55*h2);
      float z = fract(h3 + h1*7.0 - uTT*spd);
      float z1 = z*1.5 + 0.035;
      float len = (0.18 + 0.35*h1)*(0.6 + 1.4*uWarp);
      float k0 = 0.05 + 0.07*h2;
      float rIn = k0/(z1 + len), rOut = k0/z1;
      float along = smoothstep(rIn, rIn + 0.012, r)*(1. - smoothstep(rOut - 0.006, rOut, r));
      float w = (1.2 + 2.1*h2)*(0.6 + r*1.6)*(0.9 + 0.7*uWarp);
      float line = 1. - smoothstep(w*0.5 - 0.6, w*0.5 + 0.6, dperp);
      float show = step(h11(sid*5.9 + float(L)*3.3), 0.7 + 0.5*uWarp - float(L)*0.12*(1.0-uWarp));
      acc += pal(fract(h1*3.1 + h3)) * line * along * show * smoothstep(0.03 + 0.06*uWarp, 0.24 + 0.1*uWarp, r) * (0.75 + 0.3*h3);
    }
  }
  return min(acc, vec3(1.));
}
void main(){
  vec3 blue = silk(vUv);
  vec3 dark = uLight > .5 ? vec3(251.,250.,244.)/255. : vec3(15.,17.,17.)/255.;
  vec3 c = mix(blue, dark, uDark);
  if(uTun > 0.001){
    vec2 frag = vUv*uRes;
    vec3 tun = vec3(0.0, 0.004, 0.02) + streaks(frag);
    float rr = length((frag - 0.5*uRes)/uRes.y);
    tun *= smoothstep(uHole, uHole + 0.05, rr);
    c = mix(c, tun, uTun);
  }
  gl_FragColor = vec4(toLin(c), 1.0);
  #include <colorspace_fragment>
}`;

const IMG_FRAG = /* glsl */`
precision highp float;
uniform sampler2D t1, t2; uniform float rv, hv, hasT2; uniform vec2 sz;
varying vec2 vUv;
${NOISE}
${SRGB2LIN}
void main(){
  vec2 uv = vUv;
  vec2 big = floor(uv*sz/48.0);
  float cell = h21(big + 3.1) > 0.45 ? 16.0 : 48.0;
  vec2 cid = floor(uv*sz/cell);
  vec2 cuv = (cid + 0.5)*cell/sz;
  float r = h21(cid*1.13 + cell);
  float d = length((cuv - 0.5)*vec2(sz.x/sz.y, 1.0));
  float thr = r*0.55 + clamp(d, 0., 1.)*0.45;
  float p = hv*1.3;
  float win = step(thr - 0.22, p)*(1. - step(thr + 0.05, p))*step(0.002, hv);
  vec2 suv = mix(uv, cuv, win);
  vec3 c1 = texture2D(t1, suv).rgb;
  vec3 col = c1;
  if(hasT2 > .5){ vec3 c2 = texture2D(t2, suv).rgb; col = mix(c1, c2, step(thr, p)); }
  vec3 bl = mix(col, toLin(vec3(0.91, 0.955, 0.965)), 0.84);
  col = mix(bl, col, smoothstep(0., 1., rv));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const BAL_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tH; uniform vec2 tsz; uniform float uTime, uK, uLight, uOp;
varying vec2 vUv;
${SRGB2LIN}
void main(){
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec4 s = texture2D(tH, uv);
  float a = s.g;
  if(a < 0.003) discard;
  vec2 px = 1.5/tsz;
  float hx = texture2D(tH, uv + vec2(px.x,0.)).r - texture2D(tH, uv - vec2(px.x,0.)).r;
  float hy = texture2D(tH, uv + vec2(0.,px.y)).r - texture2D(tH, uv - vec2(0.,px.y)).r;
  vec3 n = normalize(vec3(-hx*uK, hy*uK, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.75, 0.65));
  float diff = clamp(dot(n, L), 0., 1.);
  float sp1 = pow(max(dot(n, normalize(L + vec3(0,0,1))), 0.), 70.);
  float sp2 = pow(max(dot(n, normalize(vec3(0.55, 0.35, 1.0))), 0.), 160.);
  float fres = pow(1.0 - n.z, 2.2);
  vec3 base = uLight > .5 ? vec3(150.,175.,255.)/255. : vec3(38.,52.,226.)/255.;
  vec3 col = base*(0.32 + 0.8*diff) + vec3(0.62, 0.66, 1.0)*fres*0.55 + vec3(1.0)*(sp1*0.9 + sp2*0.9);
  col *= 0.92 + 0.08*sin(uTime*0.7 + vUv.x*6.0);
  gl_FragColor = vec4(toLin(min(col, vec3(1.))), a*(0.86 + 0.14*s.r)*uOp);
  #include <colorspace_fragment>
}`;

const VERT_UV = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const VERT_FS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy*2.0, 0.0, 1.0); }`;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- balloon heightfield from text ----------
function edt(mask, w, h) { // squared EDT (Felzenszwalb) of inside pixels to nearest outside pixel
  const INF = 1e20, out = new Float32Array(w * h), f = new Float32Array(Math.max(w, h)), d = new Float32Array(Math.max(w, h)), v = new Int32Array(Math.max(w, h)), z = new Float32Array(Math.max(w, h) + 1);
  const pass = (n) => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p); if (s <= z[k]) k--; else break; } while (k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p]; } };
  for (let i = 0; i < w * h; i++) out[i] = mask[i] > 0.5 ? INF : 0;
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = out[y * w + x]; pass(h); for (let y = 0; y < h; y++) out[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = out[y * w + x]; pass(w); for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]); }
  return out;
}
function balloonTexture(words) {
  const W = 1200, H = 860, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const fs = 360; g.font = `900 ${fs}px tiktok`;
  try { g.fontStretch = 'condensed'; } catch (e) { /* older canvas */ }
  g.save(); g.translate(W / 2, 0); g.scale(1, 1.2); g.fillText(words[0], 0, 300, W * 0.98); g.fillText(words[1], 0, 610, W * 0.98); g.restore();
  const img = g.getImageData(0, 0, W, H).data, mask = new Float32Array(W * H), cov = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { cov[i] = img[i * 4] / 255; mask[i] = cov[i]; }
  const dist = edt(mask, W, H); let mx = 0; for (let i = 0; i < W * H; i++) mx = Math.max(mx, dist[i]);
  const R = mx * 0.95, data = new Uint16Array(W * H * 4), hf = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const t = Math.min(dist[i] / R, 1); hf[i] = Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))); }
  const br = Math.max(3, Math.round(R * 0.22)), tmp = new Float32Array(W * H);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) { let acc = 0; const o = y * W; for (let x = -br; x <= br; x++) acc += hf[o + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { tmp[o + x] = acc / (2 * br + 1); acc += hf[o + Math.min(W - 1, x + br + 1)] - hf[o + Math.max(0, x - br)]; } }
    for (let x = 0; x < W; x++) { let acc = 0; for (let y = -br; y <= br; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { hf[y * W + x] = acc / (2 * br + 1) * (cov[y * W + x] > 0.02 ? 1 : 0.0) + 0; acc += tmp[Math.min(H - 1, y + br + 1) * W + x] - tmp[Math.max(0, y - br) * W + x]; } }
  }
  for (let i = 0; i < W * H; i++) {
    const hgt = hf[i];
    data[i * 4] = THREE.DataUtils.toHalfFloat(hgt); data[i * 4 + 1] = THREE.DataUtils.toHalfFloat(cov[i]);
    data[i * 4 + 2] = 0; data[i * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.flipY = false; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return { tex, W, H, R };
}

function sparkTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(.12, 'rgba(220,230,255,.8)'); grd.addColorStop(.4, 'rgba(160,180,255,.12)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[128, 5], [5, 128], [60, 3], [3, 60]]) { const l = g.createLinearGradient(64 - w / 2, 64 - h / 2, 64 + w / 2, 64 + h / 2); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(64, 64, w / 2, h / 2, w === h ? 0 : (w < 10 && h < 70 ? Math.PI / 4 : 0), 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createScene({ canvas, scroller, helloPts, stickerUrls, imgEls, footerEl, stkEl, words, onProgress }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;

  let W = innerWidth, H = innerHeight, D = 1;
  const camP = new THREE.PerspectiveCamera(30, W / H, 10, 20000);
  const camO = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -100, 100);
  const sceneBG = new THREE.Scene(), sceneImg = new THREE.Scene(), scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(-1, 1.4, 1.2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9a90ff, 1.6); rim.position.set(1.2, -0.4, 0.6); scene.add(rim);
  scene.add(new THREE.AmbientLight(0x2030ff, 0.35));

  // background quad
  const bgU = { uRes: { value: new THREE.Vector2(W, H) }, uTime: { value: 0 }, uTT: { value: 0 }, uDark: { value: 0 }, uTun: { value: 0 }, uWarp: { value: 0 }, uHole: { value: 0 }, uLight: { value: 0 } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: bgU, vertexShader: VERT_FS, fragmentShader: BG_FRAG, depthTest: false, depthWrite: false }));
  bg.frustumCulled = false; sceneBG.add(bg);

  const loader = new THREE.TextureLoader(); let pending = 0, done = 0;
  const load = (url) => { pending++; return loader.load(url, (t) => { done++; onProgress && onProgress(done / pending); }, undefined, () => { done++; onProgress && onProgress(done / pending); }); };
  const srgb = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // ---------- hello tube ----------
  const helloMat = new THREE.MeshPhysicalMaterial({ color: 0x2830e6, roughness: 0.24, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.25, iridescenceIOR: 1.3, iridescenceThicknessRange: [200, 500], envMapIntensity: 0.75 });
  const pts = helloPts.map(([x, y], i) => new THREE.Vector3(x - 500, (y - 180) * 0.88, 22 * Math.sin(i * 0.55)));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const hello = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 900, 33, 28, false), helloMat); hello.add(tube);
  for (const p of [pts[0], pts[pts.length - 1]]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(33, 28, 20), helloMat); cap.position.copy(p); hello.add(cap); }
  const sparkT = sparkTex(), sparks = [];
  for (const [t, sz] of [[0.06, 70], [0.2, 55], [0.36, 65], [0.5, 45], [0.66, 60], [0.83, 50]]) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkT, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false }));
    const p = curve.getPointAt(t); s.position.set(p.x - 18, p.y - 22, 40); s.userData = { sz, ph: t * 17 }; hello.add(s); sparks.push(s);
  }
  scene.add(hello);

  // ---------- 3D cursor ----------
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1, -0.36); sh.lineTo(0.47, -0.47); sh.lineTo(0.36, -1); sh.closePath();
  const cg = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.055, bevelSegments: 6, curveSegments: 6 });
  cg.translate(-0.42, 0.42, -0.08);
  const curMat = new THREE.MeshPhysicalMaterial({ color: 0x1d5cf5, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.7 });
  const cursor = new THREE.Mesh(cg, curMat); scene.add(cursor);
  const curSpark = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkT, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
  scene.add(curSpark);

  // ---------- balloon ----------
  let balloon = null;
  const makeBalloon = () => {
    const bt = balloonTexture(words);
    const u = { tH: { value: bt.tex }, tsz: { value: new THREE.Vector2(bt.W, bt.H) }, uTime: { value: 0 }, uK: { value: bt.R * 0.9 }, uLight: { value: 0 }, uOp: { value: 1 } };
    balloon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT_UV, fragmentShader: BAL_FRAG, transparent: true, depthWrite: false }));
    balloon.userData.aspect = bt.H / bt.W; scene.add(balloon);
  };

  // ---------- stickers ----------
  const stTex = stickerUrls.map((u) => srgb(load(u)));
  const stGeo = new THREE.PlaneGeometry(1, 1);
  const stickers = []; let stIdx = 0;
  const MAXST = 26;
  function spawnSticker(sx, sy, vx, vy) {
    let s;
    if (stickers.length < MAXST) {
      const m = new THREE.Mesh(stGeo, new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      scene.add(m); s = { m }; stickers.push(s);
    } else { s = stickers.reduce((a, b) => (a.born < b.born ? a : b)); }
    s.m.material.map = stTex[stIdx++ % stTex.length]; s.m.material.needsUpdate = true;
    const small = W < 768;
    s.size = (small ? 70 : 104) + Math.random() * (small ? 20 : 30);
    s.x = sx - W / 2; s.y = H / 2 - sy; s.z = (Math.random() - 0.5) * 160;
    s.vx = vx * 0.25 + (Math.random() - 0.5) * 260; s.vy = 620 + Math.random() * 380 - vy * 0.15; s.vz = (Math.random() - 0.5) * 60;
    s.rx = (Math.random() - 0.5) * 0.8; s.ry = (Math.random() - 0.5) * 0.8; s.rz = (Math.random() - 0.5) * 1.2;
    s.wx = (Math.random() - 0.5) * 3; s.wy = (Math.random() - 0.5) * 3; s.wz = (Math.random() - 0.5) * 2.4;
    s.born = performance.now(); s.ph = Math.random() * 100;
  }

  // ---------- DOM-tracked images ----------
  const imgs = imgEls.map((el) => {
    const t2u = el.dataset.tex2;
    const u = { t1: { value: srgb(load(el.dataset.tex)) }, t2: { value: t2u ? srgb(load(t2u)) : null }, hasT2: { value: t2u ? 1 : 0 }, rv: { value: 0 }, hv: { value: 0 }, sz: { value: new THREE.Vector2(1, 1) } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT_UV, fragmentShader: IMG_FRAG }));
    sceneImg.add(m);
    const card = el.closest('a') || el;
    const o = { el, m, u, card, rvT: 0, rv: 0, hv: 0, hvT: 0, seen: false };
    return o;
  });

  // ---------- input ----------
  const mouse = { x: W / 2, y: H / 2, nx: 0, ny: 0, sx: 0, sy: 0, last: null, acc: 0, vx: 0, vy: 0, t: 0 };
  addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (mouse.last) {
      const dx = e.clientX - mouse.last[0], dy = e.clientY - mouse.last[1], dt = Math.max(8, now - mouse.t);
      mouse.vx = dx / dt * 1000; mouse.vy = -dy / dt * 1000; mouse.acc += Math.hypot(dx, dy);
      if (mouse.acc > 150 && e.pointerType !== 'touch') { mouse.acc = 0; spawnSticker(e.clientX, e.clientY, mouse.vx, mouse.vy); }
    }
    mouse.last = [e.clientX, e.clientY]; mouse.t = now; mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = e.pointerType === 'mouse' || e.pointerType === 'pen';
    mouse.nx = e.clientX / W - 0.5; mouse.ny = e.clientY / H - 0.5;
  });
  document.addEventListener('pointerleave', () => { mouse.in = false; });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') spawnSticker(e.clientX, e.clientY, 0, 0); });

  // ---------- layout ----------
  let offs = { stk: 0, foot: 0 };
  function measure() {
    const st = scroller.scrollTop;
    offs.stk = stkEl.getBoundingClientRect().top + st; offs.foot = footerEl.getBoundingClientRect().top + st;
  }
  function resize() {
    W = innerWidth; H = innerHeight; renderer.setSize(W, H, false);
    D = (H / 2) / Math.tan(THREE.MathUtils.degToRad(15));
    camP.aspect = W / H; camP.position.set(0, 0, D); camP.near = 10; camP.far = D * 4; camP.updateProjectionMatrix();
    camO.left = -W / 2; camO.right = W / 2; camO.top = H / 2; camO.bottom = -H / 2; camO.updateProjectionMatrix();
    bgU.uRes.value.set(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
    measure();
  }
  addEventListener('resize', resize); resize();

  const state = { dark: 0, light: 0, lightT: 0, tt: 0, lastScroll: 0, vel: 0 };
  let last = performance.now(), t0 = last;
  function frame(now) {
    const rdt = Math.min(0.25, (now - last) / 1000), dt = Math.min(0.1, rdt); last = now; const t = (now - t0) / 1000;
    const y = scroller.scrollTop, vh = H, u = (y - offs.stk) / vh;
    state.vel = lerp(state.vel, (y - state.lastScroll) / Math.max(dt, 1e-3), 0.1); state.lastScroll = y;
    state.light = lerp(state.light, state.lightT, 1 - Math.exp(-dt * 6));

    // background phases
    const darkT = (y > vh * 0.62 && u < 7.1) ? 1 : 0;
    state.dk = (state.dk ?? 0) + (darkT - (state.dk ?? 0)) * (1 - Math.exp(-dt * 5));
    const dark = state.dk;
    const tun = sstep(0.1, 0.38, u) * (1 - sstep(6.82, 7.0, u));
    state.tt += dt * (0.09 + Math.min(Math.abs(state.vel) / vh, 3) * 0.12);
    bgU.uTime.value = t; bgU.uTT.value = state.tt; bgU.uDark.value = dark; bgU.uTun.value = tun;
    bgU.uWarp.value = sstep(0.3, 1.2, u) * 0.35 + sstep(5.95, 6.6, u) * 0.65;
    bgU.uHole.value = sstep(5.45, 5.85, u) * (1 - sstep(5.95, 6.2, u)) * 0.11;
    bgU.uLight.value = state.light > 0.5 ? 1 : 0;
    state.dark = dark;

    // hello (hero, scrolls with page)
    const small = W < 768;
    const hw = small ? W * 0.9 : W * 0.6, hs = hw / 1000;
    hello.visible = y < vh * 1.3 && dark < 0.6;
    if (hello.visible) {
      const cx = W * 0.49 - W / 2, cy = H / 2 - (small ? H * 0.53 : H * 0.535) + y * 0.7;
      hello.position.set(cx, cy + Math.sin(t * 0.9) * 4, 0); hello.scale.setScalar(hs);
      hello.rotation.y = lerp(hello.rotation.y, mouse.nx * 0.22, 0.05);
      hello.rotation.x = lerp(hello.rotation.x, mouse.ny * 0.14 + y / vh * 0.55, 0.08);
      for (const s of sparks) { const k = 0.55 + 0.45 * Math.sin(t * 2.2 + s.userData.ph); s.scale.setScalar(s.userData.sz / hs * k); s.material.opacity = k; }
    }
    helloMat.color.set(state.light > 0.5 ? 0xc9d4ff : 0x2830e6); helloMat.roughness = state.light > 0.5 ? 0.35 : 0.24;

    // cursor
    let cv = true, cx, cy, cz = 0, cs = small ? 82 : 132, rotX = -0.45, rotY = 0.5, rotZ = 0;
    const Sin = Math.exp(14 * Math.max(0, u + 0.4) ** 2), Sout = Math.exp(31.6 * Math.max(0, 7.3 - u) ** 2);
    if (y < vh * 1.4) {
      cv = dark < 0.6;
      cx = (small ? 0.846 : 0.865) * W - W / 2; cy = H / 2 - (small ? 0.665 : 0.722) * H + y * 0.68;
      rotX = -0.45 + y / vh * 1.6 + Math.sin(t * 1.1) * 0.06; rotY = 0.5 + mouse.nx * 0.3 + Math.sin(t * 0.8) * 0.08; rotZ = y / vh * 0.5;
      cy += Math.sin(t * 1.3) * 5;
    } else if (u < 0.35 && u > -0.9) {
      const S = Sin; cv = S < 70; cs = small ? 58 : 92;
      const g = Math.min(1, (S - 1) / 12); cx = lerp(0, -0.12 * W, g) / S; cy = lerp(-0.06 * H, 0.12 * H, g) / S; cz = D * (1 - 1 / S);
      rotX = -0.3 + (S - 1) * 0.01; rotY = 0.35 - Math.min(S, 20) * 0.02; rotZ = 0.1;
    } else if (u > 6.75) {
      const S = Sout; cv = S < 70; cs = small ? 70 : 96;
      const anchorY = H / 2 - (7.77 - u) * vh, f = sstep(6.95, 7.3, u);
      cx = lerp(-W * 0.2, 0, f) / S; cy = lerp(-H * 0.02, anchorY, f) / S; cz = D * (1 - 1 / S);
      rotX = lerp(-0.25, -0.35, f); rotY = lerp(0.25, 0.45, f); rotZ = lerp(0.15, 0, f);
      if (u > 7.3) { cy += Math.sin(t * 1.3) * 4; rotY += Math.sin(t * 0.8) * 0.08; }
    } else cv = false;
    const zoomy = (u > -0.3 && u < 0.4) || (u > 6.7 && u < 7.28);
    curMat.envMapIntensity = zoomy ? 0.22 : 0.7; curMat.clearcoat = zoomy ? 0.25 : 1; curMat.roughness = zoomy ? 0.45 : 0.22;
    cursor.visible = cv;
    if (cv) { cursor.position.set(cx, cy, cz); cursor.scale.setScalar(cs); cursor.rotation.set(rotX, rotY, rotZ); }
    curSpark.visible = cv && u > 7.25;
    if (curSpark.visible) { curSpark.position.set(cx - cs * 0.42, cy + cs * 0.42, cz + 30); const k = 0.6 + 0.4 * Math.sin(t * 2.5); curSpark.scale.setScalar(70 * k); curSpark.material.opacity = k; }
    curMat.color.set(state.light > 0.5 ? 0x4a86ff : (u > 6.7 && u < 7.25) || (u > -0.2 && u < 0.4) ? 0x3a8ef5 : 0x1d5cf5);

    // balloon
    if (balloon) {
      const fy = offs.foot + vh * 0.5 - y; const bin = (offs.foot - y) < vh * 0.42 ? 1 : 0;
      state.bal = (state.bal ?? 0) + (bin - (state.bal ?? 0)) * (1 - Math.exp(-dt * (bin ? 3.2 : 6)));
      balloon.visible = state.bal > 0.01 && fy < vh * 1.6 && fy > -vh;
      if (balloon.visible) {
        const bw = small ? W * 0.92 : Math.min(W * 0.64, H * 1.05);
        const bk = 0.7 + 0.3 * state.bal + 0.06 * Math.sin(state.bal * Math.PI); balloon.scale.set(bw * bk, bw * balloon.userData.aspect * bk, 1); balloon.material.uniforms.uOp.value = Math.min(1, state.bal * 1.4);
        balloon.position.set(W * 0.005 + Math.sin(t * 0.6) * 4, H / 2 - fy + Math.sin(t * 0.9) * 6, -40);
        balloon.rotation.set(mouse.ny * 0.12, mouse.nx * 0.18, 0);
        balloon.material.uniforms.uTime.value = t; balloon.material.uniforms.uLight.value = state.light > 0.5 ? 1 : 0;
      }
    }

    // stickers
    const dim = 1 - 0.88 * dark * (1 - tun) - 0.97 * tun;
    const mx = W / 2 - 40, my = H / 2 - 40;
    for (const s of stickers) {
      const age = (now - s.born) / 1000;
      s.vx += (-s.x * 0.012 + Math.sin(t * 0.5 + s.ph) * 18) * dt; s.vy += (Math.cos(t * 0.4 + s.ph) * 18) * dt;
      if (s.x > mx) s.vx -= (s.x - mx) * 6 * dt; if (s.x < -mx) s.vx -= (s.x + mx) * 6 * dt;
      if (s.y > my) s.vy -= (s.y - my) * 5 * dt; if (s.y < -my) s.vy -= (s.y + my) * 6 * dt;
      s.vz += -s.z * 0.5 * dt;
      const damp = Math.exp(-dt * 0.9); s.vx *= damp; s.vy *= damp; s.vz *= damp;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      s.rx += s.wx * dt; s.ry += s.wy * dt; s.rz += s.wz * dt;
      const wd = Math.exp(-dt * 0.7); s.wx = s.wx * wd + Math.sin(t + s.ph) * 0.15 * dt; s.wy = s.wy * wd + Math.cos(t * 0.8 + s.ph) * 0.15 * dt; s.wz *= wd;
      s.rx *= Math.exp(-dt * 0.25); s.ry *= Math.exp(-dt * 0.25);
      const pop = Math.min(1, age / 0.35), sc = s.size * (pop < 1 ? 1 + 0.25 * Math.sin(pop * Math.PI) * (1 - pop) : 1) * Math.min(1, pop * 1.6);
      s.m.position.set(s.x, s.y, s.z); s.m.rotation.set(s.rx, s.ry, s.rz); s.m.scale.setScalar(sc);
      const face = Math.abs(Math.cos(s.rx) * Math.cos(s.ry));
      s.m.material.color.setScalar(0.72 + 0.28 * face); s.m.material.opacity = dim;
    }
    for (let i = 0; i < stickers.length; i++) for (let j = i + 1; j < stickers.length; j++) {
      const a = stickers[i], b = stickers[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = (a.size + b.size) * 0.45;
      if (d < min) { const f = (min - d) * 3 * dt; a.vx -= dx / d * f * 30; a.vy -= dy / d * f * 30; b.vx += dx / d * f * 30; b.vy += dy / d * f * 30; }
    }

    // images
    for (const o of imgs) {
      const r = o.el.getBoundingClientRect();
      const vis = r.bottom > -50 && r.top < H + 50 && r.width > 0;
      o.m.visible = vis;
      if (!vis) continue;
      if (!o.seen && r.top < H * 0.92) { o.seen = true; o.rvT = 1; }
      if (o.card !== o.el) { const c = o.card.getBoundingClientRect(); o.hvT = mouse.in && mouse.x >= c.left && mouse.x <= c.right && mouse.y >= c.top && mouse.y <= c.bottom ? 1 : 0; }
      o.rv = o.rvT ? Math.min(1, o.rv + rdt / 0.7) : 0;
      o.hv += (o.hvT - o.hv) * (1 - Math.exp(-rdt * 5.5));
      o.u.rv.value = 1 - Math.pow(1 - o.rv, 3); o.u.hv.value = o.hv;
      o.u.sz.value.set(r.width, r.height);
      o.m.position.set(r.left + r.width / 2 - W / 2, H / 2 - (r.top + r.height / 2), 0); o.m.scale.set(r.width, r.height, 1);
    }

    renderer.clear(); renderer.render(sceneBG, camO); renderer.render(sceneImg, camO); renderer.clearDepth(); renderer.render(scene, camP);
    requestAnimationFrame(frame);
  }

  return {
    start() { measure(); requestAnimationFrame(frame); },
    measure, makeBalloon,
    setLight(on) { state.lightT = on ? 1 : 0; },
    get dark() { return state.dark; },
    pendingCount: () => [done, pending],
  };
}
