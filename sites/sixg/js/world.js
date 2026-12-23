// The two WebGL canvases. #gl: the ground, the cylinder grid, the helix of cards and (on Works) him, then a lens
// pass that stretches the top and bottom bands with a split of colour. #gl-front: him alone (and Contact's glass
// marks) above the DOM panels, so About's letters and Clients' names sit behind him.
// He is drawn first into his own picture, then laid into the scene at his depth through the trail's field: the
// field bends his picture in blocks and lights it pink (the cursor's trail, and the burn that builds him).
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { Figure, U, FIG_H, dressScene, logoShapes } from './figure.js';
import { TRAIL_GLSL } from './trail.js';

export const CAM = { fov: 30, lift: [0.96, 0.576] };
// the helix: cards on a cylinder round him, four strands a quarter turn apart, each next card a sixteenth of a
// turn on and 0.6 lower; the cards are bent to the cylinder
export const HELIX = { R: 3.9, step: Math.PI / 16, drop: 0.6, area: 1.3 * 1.625, shells: [-0.3, 0.8, 1.9], turn: Math.PI / 4 };
const GRID_R = 32, GRID_H = 220, GRID_CELLS = 160;
const TAN = Math.tan(THREE.MathUtils.degToRad(CAM.fov / 2));

export function camDistance(w, h) {
  return Math.max(FIG_H / 0.68 / (2 * TAN), (FIG_H * 1.05) / (w / h) / (2 * TAN));
}

// his picture laid into the scene: blocks pushed by the trail's field, its colour added on display values
const COMPOSITE_V = /* glsl */ `uniform float uDepth; void main() { gl_Position = vec4(position.xy, uDepth, 1.0); }`;
const COMPOSITE_F = /* glsl */ `
uniform sampler2D uAvatar; uniform vec2 uViewport; uniform vec4 uBox;
${TRAIL_GLSL}
vec4 himAt(vec2 at) {
  if (at.x < uBox.x || at.y < uBox.y || at.x > uBox.z || at.y > uBox.w) return vec4(0.0);
  return texture2D(uAvatar, at);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uViewport;
  bool on = uTrailOn > 0.5;
  vec4 field = on ? trailField(uv) : vec4(0.0);
  vec4 av = himAt(uv + field.rg * uTrailWarp);
  if (av.a < 0.002) discard;
  vec3 lin = av.rgb / av.a;
  if (on) lin = withTrail(lin, trailColor(field.b));
  gl_FragColor = vec4(lin, av.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}`;

class Base {
  constructor(canvas, alpha, trail) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, premultipliedAlpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 400);
    // him in a scene of his own, drawn into his picture each frame
    this.figScene = new THREE.Scene();
    dressScene(this.figScene, this.renderer, RoomEnvironment);
    this.figure = new Figure();
    this.figure.useEnvironment(this.figScene.environment);
    this.figScene.add(this.figure.root);
    this.figRT = new THREE.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    this.composite = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: COMPOSITE_V, fragmentShader: COMPOSITE_F, transparent: true, premultipliedAlpha: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...trail.uniforms, uAvatar: { value: this.figRT.texture }, uViewport: { value: new THREE.Vector2(1, 1) }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uDepth: { value: 0 } },
    }));
    this.composite.frustumCulled = false;
    this.composite.renderOrder = 2;
    this.scene.add(this.composite);
    this.trail = trail;
    this.ptr = new THREE.Vector2();
  }
  resize(w, h) {
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    const pr = this.renderer.getPixelRatio();
    this.figRT.setSize(Math.round(w * pr), Math.round(h * pr));
    this.composite.material.uniforms.uViewport.value.set(Math.round(w * pr), Math.round(h * pr));
    this.camera.aspect = w / h;
    this.dist = camDistance(w, h);
    this.view(this.ptr);
    this.camera.updateProjectionMatrix();
  }
  // the camera leans with the (smoothed) pointer, always looking at him
  view(p) {
    this.ptr.copy(p);
    this.camera.position.set(p.x * CAM.lift[0], p.y * CAM.lift[1], this.dist || 14);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld();
  }
  drawFigure(show) {
    this.figure.root.visible = show;
    this.composite.visible = show;
    if (!show) return;
    const r = this.renderer, cc = r.getClearColor(_c), ca = r.getClearAlpha();
    // only his box (and what the trail may pull in) is drawn into his picture
    const b = this.figure.screenBox(this.camera), rt = this.figRT, m = 0.06 + (this.trail.uniforms.uTrailOn.value ? 0.35 : 0);
    if (b) {
      const x0 = Math.max(0, b.x0 - m), y0 = Math.max(0, b.y0 - m), x1 = Math.min(1, b.x1 + m), y1 = Math.min(1, b.y1 + m);
      rt.scissor.set(Math.floor(x0 * rt.width), Math.floor(y0 * rt.height), Math.ceil((x1 - x0) * rt.width) + 1, Math.ceil((y1 - y0) * rt.height) + 1);
      rt.scissorTest = true;
      this.composite.material.uniforms.uBox.value.set(x0, y0, x1, y1);
    }
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear();
    r.render(this.figScene, this.camera);
    rt.scissorTest = false;
    r.setRenderTarget(null); r.setClearColor(cc, ca);
    _p.set(0, 0, 0).project(this.camera);
    this.composite.material.uniforms.uDepth.value = Math.min(0.9999, _p.z);
  }
}
const _c = new THREE.Color(), _p = new THREE.Vector3();

// ---------- cards ----------
const CARD_V = /* glsl */ `
uniform vec2 uSize; uniform float uBendH; uniform float uBendV; uniform vec2 uTumble; uniform float uPress; uniform float uCenter;
varying vec2 vUv; varying float vBack; varying float vFacing;
void main() {
  vUv = uv;
  vec2 q = (uv - 0.5) * 2.0;
  vec3 n = normalize(normal);
  vec3 p = position - n * ((1.0 - q.x * q.x) * uBendH + (1.0 - q.y * q.y) * uBendV) * uSize.y / 2.09;
  // pressed: it swells from its own middle
  vec3 mid = vec3(0.0, 0.0, ${HELIX.R.toFixed(2)});
  p = mid + (p - mid) * (1.0 + uPress * 0.06);
  if (uTumble != vec2(0.0)) {
    mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(uTumble.x), sin(uTumble.x), 0.0, -sin(uTumble.x), cos(uTumble.x));
    mat3 rz = mat3(cos(uTumble.y), sin(uTumble.y), 0.0, -sin(uTumble.y), cos(uTumble.y), 0.0, 0.0, 0.0, 1.0);
    p = mid + rz * rx * (p - mid); n = rz * rx * n;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vBack = clamp((-mv.z - uCenter) / ${HELIX.R.toFixed(2)} * 0.5 + 0.5, 0.0, 1.0);
  vFacing = abs(dot(normalize(normalMatrix * n), normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const CARD_F = /* glsl */ `
uniform sampler2D uMap; uniform vec2 uSize; uniform vec3 uBg; uniform float uHover; uniform float uFade; uniform float uHide;
uniform float uLoad; uniform vec3 uTint[4]; uniform float uClock;
varying vec2 vUv; varying float vBack; varying float vFacing;
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float rad = 0.035;
  vec2 q = abs(p) - (uSize * 0.5 - rad);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  float w = fwidth(d);
  float alpha = 1.0 - smoothstep(-w, w, d);
  vec2 uv = vUv; if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
  float back = vBack * (1.0 - uHover);
  vec3 col = texture2D(uMap, uv).rgb;
  if (uLoad > 0.0) {
    vec2 a2 = clamp((uv - 0.25) * 2.0, 0.0, 1.0);
    vec3 base = mix(mix(uTint[2], uTint[3], a2.x), mix(uTint[0], uTint[1], a2.x), a2.y);
    float at = fract(uClock / 1.6) * 2.2 - 0.6;
    float band = exp(-pow((vUv.x * 0.8 + vUv.y * 0.2 - at) * 3.5, 2.0));
    vec3 lit = pow(mix(pow(base, vec3(1.0 / 2.2)), vec3(1.0), band * 0.3), vec3(2.2));
    col = mix(col, lit, uLoad);
  }
  float grey = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(grey), back * 0.15);
  col *= mix(0.9, 1.0, vFacing);
  col = mix(col, uBg, back * 0.15 + uFade);
  col = mix(col, uBg, uHide);
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}`;

// a plane bent round the helix's cylinder (its middle on the +z side, the axis at the origin)
function bentCard(w, h, sx = 28, sy = 24) {
  const g = new THREE.PlaneGeometry(w, h, sx, sy), p = g.attributes.position, n = g.attributes.normal, R = HELIX.R;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / R;
    p.setXYZ(i, Math.sin(a) * R, p.getY(i), Math.cos(a) * R);
    n.setXYZ(i, Math.sin(a), 0, Math.cos(a));
  }
  g.computeBoundingSphere();
  return g;
}

// ---------- grid ----------
const GRID_V = /* glsl */ `
uniform float uBendH; uniform float uBendV;
varying vec2 vUv; varying float vY;
void main() {
  vUv = uv; vY = position.y;
  vec4 at = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  if (at.w > 0.0) {
    vec2 q = clamp(at.xy / at.w, -1.0, 1.0);
    at.xy *= 1.0 - 0.15 * ((1.0 - q.x * q.x) * uBendH + (1.0 - q.y * q.y) * uBendV);
  }
  gl_Position = at;
}`;
const GRID_F = /* glsl */ `
uniform float uScroll; uniform float uTurn; uniform float uAlpha; uniform vec3 uColor; uniform float uLine;
varying vec2 vUv; varying float vY;
float lines(vec2 p) {
  vec2 d = abs(fract(p - 0.5) - 0.5); vec2 w = fwidth(p); float px = max(uLine, 1.0);
  vec2 l = 1.0 - smoothstep(vec2(0.0), w * px, d);
  return max(l.x, l.y) * uLine / px;
}
void main() {
  float cell = ${((Math.PI * 2 * GRID_R) / GRID_CELLS).toFixed(4)};
  vec2 p = vec2(vUv.x * ${GRID_CELLS.toFixed(1)} + uTurn, (vY - uScroll) / cell);
  float a = lines(p / 4.0);
  a *= 1.0 - smoothstep(${(GRID_H / 2 - 40).toFixed(1)}, ${(GRID_H / 2).toFixed(1)}, abs(vY));
  gl_FragColor = vec4(uColor, a * uAlpha);
  #include <colorspace_fragment>
}`;

// ---------- lens ----------
const LENS_F = /* glsl */ `
uniform sampler2D tDiffuse; uniform float uBand; varying vec2 vUv;
vec2 lens(vec2 uv, float spread) {
  float d = min(uv.y, 1.0 - uv.y);
  float t = clamp(1.0 - d / uBand, 0.0, 1.0);
  float k = t * t * (3.0 - 2.0 * t) * spread;
  float x = 0.5 + (uv.x - 0.5) / (1.0 + 0.3 * k);
  float ds = uBand - max(uBand - d, 0.0) / (1.0 + 0.9 * k);
  ds = d < uBand ? ds : d;
  return vec2(x, uv.y < 0.5 ? ds : 1.0 - ds);
}
void main() {
  vec4 c = texture2D(tDiffuse, vUv);
  if (min(vUv.y, 1.0 - vUv.y) < uBand) {
    c = texture2D(tDiffuse, lens(vUv, 1.0));
    c.r = texture2D(tDiffuse, lens(vUv, 1.1)).r;
    c.b = texture2D(tDiffuse, lens(vUv, 0.9)).b;
  }
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

const rand = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const wrap = (x, n) => ((x % n) + n) % n;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class MainStage extends Base {
  constructor(canvas, trail) {
    super(canvas, false, trail);
    this.ground = new THREE.Color(1, 1, 1);
    // the grid: a tall cylinder round the camera, seen from inside
    const gg = new THREE.CylinderGeometry(GRID_R, GRID_R, GRID_H, GRID_CELLS, 60, true);
    this.gridMat = new THREE.ShaderMaterial({
      vertexShader: GRID_V, fragmentShader: GRID_F, transparent: true, depthWrite: false, side: THREE.BackSide,
      uniforms: { uScroll: { value: 0 }, uTurn: { value: 0 }, uAlpha: { value: 1 }, uColor: { value: new THREE.Color('#ececec') }, uLine: { value: 1.2 }, uBendH: { value: 0.45 }, uBendV: { value: 0.35 } },
    });
    this.grid = new THREE.Mesh(gg, this.gridMat);
    this.grid.renderOrder = -1;
    this.scene.add(this.grid);

    this.cards = [];
    this.cardGroup = new THREE.Group();
    this.scene.add(this.cardGroup);
    this.raycaster = new THREE.Raycaster();
    this.visuals = [];
    this.float = 0;

    // the lens pass
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    this.post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: LENS_F, uniforms: { tDiffuse: { value: this.rt.texture }, uBand: { value: 0.12 } }, depthTest: false, depthWrite: false,
    }));
    this.postScene = new THREE.Scene(); this.postScene.add(this.post);
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  resize(w, h) {
    super.resize(w, h);
    const pr = this.renderer.getPixelRatio();
    this.rt.setSize(Math.round(w * pr), Math.round(h * pr));
    this.gridMat.uniforms.uLine.value = 1.2 * pr;
    // enough slots to fill the screen top to bottom, the ends fading
    const reach = (this.dist + HELIX.R + HELIX.shells[2] + 0.15) * TAN + (CAM.lift[1] * (HELIX.R + 2)) / this.dist + 0.9 + 0.5;
    const n = Math.max(16, 2 * Math.ceil(reach / HELIX.drop) + 4);
    if (n !== this.slots) { this.slots = n; if (this.visuals.length) this.setCards(this.visuals); }
  }
  view(p) {
    super.view(p);
    if (this.grid) this.grid.position.set(this.camera.position.x, this.camera.position.y, this.camera.position.z);
  }

  // build the card meshes (one per slot) for a list of visuals ({canvas, aspect, tints, ...})
  setCards(list) {
    this.visuals = list;
    for (const c of this.cards) { this.cardGroup.remove(c.mesh); c.mesh.material.dispose(); }
    const geos = new Map();
    const shape = (vis) => {
      if (!geos.has(vis)) { const w = Math.sqrt(HELIX.area * vis.aspect), h = Math.sqrt(HELIX.area / vis.aspect); geos.set(vis, { g: bentCard(w, h), w, h }); }
      return geos.get(vis);
    };
    for (const vis of list) if (!vis.tex && vis.canvas) { vis.tex = new THREE.CanvasTexture(vis.canvas); vis.tex.colorSpace = THREE.SRGBColorSpace; vis.tex.anisotropy = 8; }
    const n = this.slots || 28;
    this.cards = Array.from({ length: n }, (_, i) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_V, fragmentShader: CARD_F, side: THREE.DoubleSide, alphaToCoverage: true,
        uniforms: {
          uMap: { value: null }, uSize: { value: new THREE.Vector2(1, 1) }, uBg: { value: this.ground }, uHover: { value: 0 }, uFade: { value: 1 }, uHide: { value: 0 },
          uLoad: { value: 0 }, uTint: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uClock: { value: 0 },
          uBendH: { value: 0.16 }, uBendV: { value: 0.07 }, uTumble: { value: new THREE.Vector2() }, uPress: { value: 0 }, uCenter: { value: 14 },
        },
      });
      const mesh = new THREE.Mesh(shape(list[0] || { aspect: 1 }).g, mat);
      mesh.userData.card = i; mesh.frustumCulled = false;
      this.cardGroup.add(mesh);
      return { mesh, mat, slot: i, v: null, vis: null, seed: [0, 1, 2, 3, 4].map((k) => rand(i, k + 1) * Math.PI * 2), delay: rand(i, 9),
        shell: HELIX.shells[i === n - 1 && n % 3 === 1 ? 1 : i % 3], hover: 0, press: 0, tumble: [0, 0], spin: [(rand(i, 7) - 0.5) * 1.2, (rand(i, 8) - 0.5) * 1.2] };
    });
    this.shape = shape;
  }
  // which visual a logical index shows: the works dealt in rounds a little longer than the list, so a few
  // places stay empty; the strands follow the works in turn
  deal(c, v) {
    if (c.v === v) return;
    c.v = v;
    const list = this.visuals, n = list.length; if (!n) return;
    const reach = (this.dist + HELIX.R + HELIX.shells[2] + 0.15) * TAN + 0.9 + 0.5, span = Math.floor((2 * reach) / HELIX.drop) + 1;
    const r = Math.max(n, Math.min(this.cards.length, Math.max(Math.ceil(n * 1.15), Math.ceil(span / 2))));
    const round = Math.floor(v / r), a = v - round * r, o = Math.floor((a * n + r - 1) / r);
    const has = o < n && Math.floor((o * r) / n) === a;
    c.strand = wrap(round * n + o + (n % 2 ? 0 : round), 4);
    c.nudge = has ? (o * r) / n - a : 0;
    c.vis = has ? list[o] : null;
    if (!c.vis) return;
    const sh = this.shape(c.vis);
    c.mesh.geometry = sh.g;
    const u = c.mat.uniforms;
    u.uSize.value.set(sh.w, sh.h); u.uMap.value = c.vis.tex;
    u.uTint.value.forEach((t, k) => t.setRGB(...(c.vis.tints[k] || [0.92, 0.92, 0.92])));
  }

  // place the cards: scroll (in cards), turn, burst 0..1 (1 = flown out), hide 0..1 (melted), t = time
  layoutCards(scroll, turn, burst, hide, t, dt, zeroG, fadeIn = 0) {
    const n = this.cards.length;
    this.float += ((zeroG ? 1 : 0) - this.float) * (1 - Math.exp(-1.6 * dt));
    const f = this.float;
    for (const c of this.cards) {
      const k0 = wrap(c.slot - scroll + n / 2, n) - n / 2;    // where this slot sits, -n/2..n/2 round the middle
      this.deal(c, Math.round(scroll + k0));
      const k = k0 + (c.nudge || 0);
      let ang = k * HELIX.step + (c.strand || 0) * (Math.PI / 2) + HELIX.step * scroll - HELIX.turn * turn;
      let y = -k * HELIX.drop;
      let rad = 0, tang = 0, tx = (c.seed[3] / Math.PI - 1) * 0.105, ty = (c.seed[4] / Math.PI - 1) * 0.07;
      const fade = smooth(n / 2 - 1.6, n / 2 - 0.3, Math.abs(k));
      if (f > 0) {   // zero gravity: each card drifts off on its own shell
        rad = c.shell * f + Math.sin(t * 0.11 + c.seed[1]) * 0.15 * f; tang = Math.sin(t * 0.13 + c.seed[0]) * 0.35 * f;
        y += Math.sin(t * 0.09 + c.seed[2]) * 0.5 * f; tx += Math.sin(t * 0.21 + c.seed[3]) * 0.4 * f; ty += Math.cos(t * 0.17 + c.seed[4]) * 0.45 * f;
      }
      // the gallery's entrance: out wide and turned, pulling in
      ang += burst * 1.2; rad += burst * 4.5; y *= 1 + burst * 0.35;
      // leaving for a page: each card sinks back and down, a little smaller
      const m = Math.min(1, Math.max(0, hide * 1.7 - c.delay * 0.7)), v2 = m * m;
      const sc = 1 - v2 * 0.1;
      c.mesh.scale.setScalar(sc);
      c.mesh.rotation.set(0, ang, 0, 'YXZ');
      const ca = Math.cos(ang), sa = Math.sin(ang);
      c.mesh.position.set(sa * rad + ca * tang - sa * HELIX.R * (sc - 1), y + v2 * (c.delay - 0.5) * 2, ca * rad - sa * tang - ca * HELIX.R * (sc - 1) - v2 * 2.6);
      if (zeroG) { c.tumble[0] += c.spin[0] * dt; c.tumble[1] += c.spin[1] * dt; } else { c.tumble[0] *= Math.exp(-dt * 2.5); c.tumble[1] *= Math.exp(-dt * 2.5); }
      const u = c.mat.uniforms;
      u.uTumble.value.set(tx + c.tumble[0], ty + c.tumble[1]);
      u.uClock.value = t; u.uHover.value = c.hover; u.uPress.value = c.press;
      u.uCenter.value = this.camera.position.length();
      u.uHide.value = smooth(0, 0.75, m);
      u.uFade.value = Math.max(fade, fadeIn);
      c.mesh.visible = !!c.vis && fade < 0.99 && m < 0.999;
    }
  }
  pick(x, y) {
    const v = new THREE.Vector2((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1);
    this.raycaster.setFromCamera(v, this.camera);
    const hits = this.raycaster.intersectObjects(this.cards.filter((c) => c.mesh.visible).map((c) => c.mesh), false);
    const cardHit = hits.find((h) => h.object.material.uniforms.uHide.value < 0.5 && h.object.material.uniforms.uFade.value < 0.5);
    const him = this.figure.root.visible ? this.raycaster.intersectObjects(this.figure.meshes, false)[0] : null;
    if (cardHit && (!him || cardHit.distance < him.distance)) return { card: cardHit.object.userData.card };
    if (him) return { him: true };
    return {};
  }
  render(showFigure) {
    this.drawFigure(showFigure);
    this.renderer.setClearColor(this.ground, 1);
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCam);
  }
}

export class FrontStage extends Base {
  constructor(canvas, logoSvg, trail) {
    super(canvas, true, trail);
    this.renderer.setClearColor(0x000000, 0);
    dressScene(this.scene, this.renderer, RoomEnvironment);
    this.composite.material.depthTest = false;
    // Contact: the studio mark extruded in glass, drifting round him
    const shapes = logoShapes(logoSvg);
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: 5, curveSegments: 24, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.1, bevelOffset: -0.4, bevelSegments: 5 });
    geo.translate(-32, 12, -2.5); geo.computeVertexNormals();
    this.glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12, envMapIntensity: 1.25 });
    this.glassMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D uBehind; uniform vec2 uScreen; uniform vec3 uGround; uniform vec4 uGlassA; uniform vec4 uGlassB; uniform vec3 uGlassTint; uniform vec3 uGlassDeep;`)
        .replace('#include <opaque_fragment>', `{
          float facing = clamp(dot(normal, geometryViewDir), 0.0, 1.0); float edge = pow(1.0 - facing, 2.2);
          vec2 wide = vec2(uScreen.y / uScreen.x, 1.0);
          vec2 at = gl_FragCoord.xy / uScreen - normal.xy * (0.03 + 0.09 * edge) * wide;
          vec2 parted = normal.xy * 0.3 * (0.03 + 0.09 * edge) * wide;
          vec3 seen = vec3(texture2D(uBehind, at - parted).r, texture2D(uBehind, at).g, texture2D(uBehind, at + parted).b);
          outgoingLight = mix(seen * uGround * mix(uGlassTint, uGlassDeep, edge), outgoingLight, clamp(0.3 + 0.6 * edge, 0.0, 1.0));
        }
        #include <opaque_fragment>`);
    };
    // (placed for the old wider view: scaled to this camera)
    const k = 0.512;
    this.marks = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(geo, this.glassMat);
      m.userData = { i, s: [0.07, 0.036, 0.062][i] * k, x: [7.4, -9.4, -10.4][i] * k, y: [3.6, 1.4, -5.6][i] * k, z: [1, 2, 0][i] * k, tilt: [1.28, 1.2, 1.32][i], turn: [0.25, -0.35, 0.18][i] };
      m.visible = false; m.scale.setScalar(0.0001);
      this.scene.add(m);
      return m;
    });
    this.marksOn = 0;
  }
  render(showFigure, t) {
    this.drawFigure(showFigure);
    for (const m of this.marks) {
      const d = m.userData, k = this.marksOn;
      m.visible = k > 0.001;
      if (!m.visible) continue;
      const ax = Math.min(1, Math.max(0.42, this.camera.aspect / 1.6));
      m.position.set(d.x * ax + Math.sin(t * 0.31 + d.i * 2) * 0.31, d.y + Math.sin(t * 0.5 + d.i) * 0.23, d.z);
      m.rotation.set(d.tilt + Math.sin(t * 0.4 + d.i) * 0.1, 0.3 * (d.i - 1), -0.25 + Math.sin(t * d.turn + d.i) * 0.35, 'XYZ');
      m.scale.setScalar(d.s * (0.0001 + k));
    }
    this.renderer.render(this.scene, this.camera);
  }
}
