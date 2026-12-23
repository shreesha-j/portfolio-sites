// The two WebGL canvases. #gl: the ground, the cylinder grid, the helix of cards and (on Works) him, then a lens
// pass that stretches the top and bottom bands with a split of colour. #gl-front: him alone (and Contact's glass
// marks) above the DOM panels, so About's letters and Clients' names sit behind him.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { Figure, U, dressScene, logoShapes } from './figure.js';

export const CAM = { fov: 40, dist: 20.5 };
const GRID_R = 32, GRID_H = 220, GRID_CELLS = 160;
const HELIX_R = 9, HELIX_H = 26;
const TAU_ = Math.PI * 2, SCREW_TURN = 0.35, SCREW_RISE = 1.6;
export const SCREW = { turn: SCREW_TURN, rise: SCREW_RISE }; // per scroll unit: radians round, units up

function camFor(w, h) {
  const aspect = w / h;
  // portrait screens step back so his arms still fit the width
  const d = CAM.dist * Math.max(1, 0.92 / aspect);
  return d;
}

class Base {
  constructor(canvas, alpha) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, premultipliedAlpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 400);
    dressScene(this.scene, this.renderer, RoomEnvironment);
    this.figure = new Figure();
    this.scene.add(this.figure.root);
  }
  resize(w, h) {
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.position.set(0, 0, camFor(w, h));
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
  }
}

// ---------- cards ----------
const CARD_V = /* glsl */ `
uniform vec2 uSize; uniform float uBendH; uniform float uBendV; uniform vec2 uTumble; uniform float uPress; uniform float uCenter;
varying vec2 vUv; varying float vBack; varying float vFacing;
void main() {
  vUv = uv;
  vec2 q = (uv - 0.5) * 2.0;
  vec3 p = position - vec3(0.0, 0.0, 1.0) * ((1.0 - q.x * q.x) * uBendH + (1.0 - q.y * q.y) * uBendV) * uSize.y / 2.09;
  vec3 n = vec3(0.0, 0.0, 1.0);
  p *= 1.0 + uPress * 0.06;
  if (uTumble != vec2(0.0)) {
    mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(uTumble.x), sin(uTumble.x), 0.0, -sin(uTumble.x), cos(uTumble.x));
    mat3 rz = mat3(cos(uTumble.y), sin(uTumble.y), 0.0, -sin(uTumble.y), cos(uTumble.y), 0.0, 0.0, 0.0, 1.0);
    p = rz * rx * p; n = rz * rx * n;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vBack = clamp((-mv.z - uCenter) / ${HELIX_R.toFixed(1)} * 0.5 + 0.5, 0.0, 1.0);
  vFacing = abs(dot(normalize(normalMatrix * n), normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const CARD_F = /* glsl */ `
uniform sampler2D uMap; uniform vec2 uSize; uniform vec3 uBg; uniform float uHover; uniform float uFade; uniform float uHide;
uniform float uLoad; uniform vec3 uTint[4]; uniform float uClock;
varying vec2 vUv; varying float vBack; varying float vFacing;
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float rad = 0.07;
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
uniform float uScroll; uniform float uAlpha; uniform vec3 uColor; uniform float uLine;
varying vec2 vUv; varying float vY;
float lines(vec2 p) {
  vec2 d = abs(fract(p - 0.5) - 0.5); vec2 w = fwidth(p); float px = max(uLine, 1.0);
  vec2 l = 1.0 - smoothstep(vec2(0.0), w * px, d);
  return max(l.x, l.y) * uLine / px;
}
void main() {
  float cell = ${(TAU_ * GRID_R / GRID_CELLS).toFixed(4)};
  vec2 p = vec2(vUv.x * ${GRID_CELLS.toFixed(1)} + uScroll * ${(0.06 * SCREW_TURN / TAU_ * GRID_CELLS).toFixed(4)}, (vY - uScroll * ${(0.2 * SCREW_RISE).toFixed(4)}) / cell);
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

export class MainStage extends Base {
  constructor(canvas) {
    super(canvas, false);
    this.ground = new THREE.Color(1, 1, 1);
    // the grid: a tall cylinder round the camera, seen from inside
    const gg = new THREE.CylinderGeometry(GRID_R, GRID_R, GRID_H, GRID_CELLS, 60, true);
    this.gridMat = new THREE.ShaderMaterial({
      vertexShader: GRID_V, fragmentShader: GRID_F, transparent: true, depthWrite: false, side: THREE.BackSide,
      uniforms: { uScroll: { value: 0 }, uAlpha: { value: 1 }, uColor: { value: new THREE.Color('#ececec') }, uLine: { value: 1.2 }, uBendH: { value: 0.45 }, uBendV: { value: 0.35 } },
    });
    this.grid = new THREE.Mesh(gg, this.gridMat);
    this.grid.renderOrder = -1;
    this.scene.add(this.grid);

    this.cards = [];
    this.cardGroup = new THREE.Group();
    this.scene.add(this.cardGroup);
    this.raycaster = new THREE.Raycaster();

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
    this.grid.position.set(0, 0, this.camera.position.z);
    const pr = this.renderer.getPixelRatio();
    this.rt.setSize(Math.round(w * pr), Math.round(h * pr));
    this.gridMat.uniforms.uLine.value = 1.2 * pr;
  }

  // build the card meshes for a list of visuals ({canvas, aspect, tints, ...})
  setCards(list) {
    if (list.length) { const base = list.slice(); while (list.length < 24) list = list.concat(base); }
    for (const c of this.cards) { this.cardGroup.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.dispose(); }
    this.cards = list.map((vis, i) => {
      const area = 2.09 * 2.09 * 1.78 * 0.62, hgt = Math.sqrt(area / vis.aspect), wid = hgt * vis.aspect;
      const geo = new THREE.PlaneGeometry(wid, hgt, 20, 12);
      if (!vis.tex) { vis.tex = new THREE.CanvasTexture(vis.canvas); vis.tex.colorSpace = THREE.SRGBColorSpace; vis.tex.anisotropy = 8; }
      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_V, fragmentShader: CARD_F, transparent: true, side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: vis.tex }, uSize: { value: new THREE.Vector2(wid, hgt) }, uBg: { value: this.ground }, uHover: { value: 0 }, uFade: { value: 1 }, uHide: { value: 0 },
          uLoad: { value: 0 }, uTint: { value: vis.tints.map((t) => new THREE.Color(...t)) }, uClock: { value: 0 },
          uBendH: { value: 0.16 }, uBendV: { value: 0.07 }, uTumble: { value: new THREE.Vector2() }, uPress: { value: 0 }, uCenter: { value: CAM.dist },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.card = i;
      this.cardGroup.add(mesh);
      const n = list.length;
      const r = (k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
      return { vis, mesh, mat, a0: i * 2.39996 + 0.6, y0: (i / n - 0.5) * HELIX_H + (r(1) - 0.5) * 0.8, rad: HELIX_R * (0.9 + r(2) * 0.2), tilt: (r(3) - 0.5) * 0.18, hover: 0, press: 0,
        spin: [(r(4) - 0.5) * 1.2, (r(5) - 0.5) * 1.2], tumble: [0, 0], born: 0 };
    });
  }

  // place the cards on the screw; s = scroll, burst 0..1 (1 = flown out), t = time
  layoutCards(s, burst, t, dt, zeroG) {
    const half = HELIX_H / 2;
    for (const c of this.cards) {
      let y = c.y0 + s * SCREW.rise;
      y = ((((y + half) % HELIX_H) + HELIX_H) % HELIX_H) - half;
      const a = c.a0 + s * SCREW.turn + burst * 1.2;
      const rad = c.rad * (1 + burst * 0.9);
      c.mesh.position.set(Math.sin(a) * rad, y * (1 + burst * 0.35), Math.cos(a) * rad);
      c.mesh.rotation.set(0, a, c.tilt);
      if (zeroG) { c.tumble[0] += c.spin[0] * dt; c.tumble[1] += c.spin[1] * dt; } else { c.tumble[0] *= Math.exp(-dt * 2.5); c.tumble[1] *= Math.exp(-dt * 2.5); }
      c.mat.uniforms.uTumble.value.set(c.tumble[0], c.tumble[1]);
      c.mat.uniforms.uClock.value = t;
      c.mat.uniforms.uHover.value = c.hover;
      c.mat.uniforms.uPress.value = c.press;
      c.mat.uniforms.uCenter.value = this.camera.position.z;
      // drawn behind him or in front of him, by which side of his plane the card's middle is
      c.mesh.renderOrder = c.mesh.position.z < 0 ? 1 : 3;
    }
  }
  pick(x, y) {
    const v = new THREE.Vector2((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1);
    this.raycaster.setFromCamera(v, this.camera);
    const hits = this.raycaster.intersectObjects(this.cards.map((c) => c.mesh), false);
    const cardHit = hits.find((h) => h.object.material.uniforms.uHide.value < 0.5 && h.object.material.uniforms.uFade.value < 0.5);
    const him = this.figure.root.visible ? this.raycaster.intersectObjects(this.figure.meshes, false)[0] : null;
    if (cardHit && (!him || cardHit.distance < him.distance)) return { card: cardHit.object.userData.card };
    if (him) return { him: true };
    return {};
  }
  render(showFigure) {
    this.figure.root.visible = showFigure;
    this.renderer.setClearColor(this.ground, 1);
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCam);
  }
}

export class FrontStage extends Base {
  constructor(canvas, logoSvg) {
    super(canvas, true);
    this.renderer.setClearColor(0x000000, 0);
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
    this.marks = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(geo, this.glassMat);
      m.userData = { i, s: [0.07, 0.036, 0.062][i], x: [7.4, -9.4, -10.4][i], y: [3.6, 1.4, -5.6][i], z: [1, 2, 0][i], tilt: [1.28, 1.2, 1.32][i], turn: [0.25, -0.35, 0.18][i] };
      m.visible = false; m.scale.setScalar(0.0001);
      this.scene.add(m);
      return m;
    });
    this.marksOn = 0;
  }
  render(showFigure, t) {
    this.figure.root.visible = showFigure;
    for (const m of this.marks) {
      const d = m.userData, k = this.marksOn;
      m.visible = k > 0.001;
      if (!m.visible) continue;
      const ax = Math.min(1, Math.max(0.42, this.camera.aspect / 1.6));
      m.position.set(d.x * ax + Math.sin(t * 0.31 + d.i * 2) * 0.6, d.y + Math.sin(t * 0.5 + d.i) * 0.45, d.z);
      m.rotation.set(d.tilt + Math.sin(t * 0.4 + d.i) * 0.1, 0.3 * (d.i - 1), -0.25 + Math.sin(t * d.turn + d.i) * 0.35, 'XYZ');
      m.scale.setScalar(d.s * (0.0001 + k));
    }
    this.renderer.render(this.scene, this.camera);
  }
}
