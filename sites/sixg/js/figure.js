// The falling figure: a procedural, faceless mannequin in a puffer suit and glossy pink sneakers, built from
// lathed tubes (no scan, no model file). Its materials share one set of uniforms that drive the "look sweep"
// (a ragged front running head to feet, burning pink at its edge), the glass look on About (it bends what is
// drawn behind it), cracks in that glass, cloth waves, and the cursor's coloured trail.
import * as THREE from 'three';

export const LOOK = { NONE: -1, CLOTH: 0, GLASS: 1 };

export const U = {
  uTime: { value: 0 },
  uSweep: { value: 1 },
  uLookFrom: { value: -1 },
  uLookTo: { value: 0 },
  uEdge: { value: new THREE.Color('#ff295e') },
  uMinY: { value: -6 },
  uSizeY: { value: 12 },
  uRootInv: { value: new THREE.Matrix4() },
  uCloth: { value: 0.05 },
  uBehind: { value: null },
  uScreen: { value: new THREE.Vector2(1, 1) },
  uGround: { value: new THREE.Color(1, 1, 1) },
  uGlassA: { value: new THREE.Vector4(0.018, 0.07, 0, 0.22) }, // bend, edge bend, frost, parting
  uGlassB: { value: new THREE.Vector4(0.5, 0.2, 0.42, 0.55) }, // folds, rough, reflect, rim
  uGlassTint: { value: new THREE.Color(0.97, 0.98, 1.0) },
  uGlassDeep: { value: new THREE.Color(0.72, 0.78, 0.9) },
  uCracks: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  uTrail: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) },
  uTrailOn: { value: 0 },
};

const NOISE = /* glsl */ `
float fhash3(vec3 p) { p = fract(p * 0.3183099 + 0.1) * 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float fnoise3(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(fhash3(i), fhash3(i + vec3(1,0,0)), f.x), mix(fhash3(i + vec3(0,1,0)), fhash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(fhash3(i + vec3(0,0,1)), fhash3(i + vec3(1,0,1)), f.x), mix(fhash3(i + vec3(0,1,1)), fhash3(i + 1.0), f.x), f.y), f.z);
}
vec3 fcell(vec3 c) { vec3 p = fract(c * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec2 fshard(vec3 p) {
  vec3 at = floor(p), inn = fract(p); float d1 = 64.0, d2 = 64.0; vec3 home = vec3(0.0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z)); vec3 r = g + fcell(at + g) - inn; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; home = g; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d2) - sqrt(d1), fhash3(at + home + 3.1));
}`;

function patch(mat, kind) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.defines = sh.defines || {};
    sh.defines.KIND = kind;
    if (kind === 0) sh.defines.CLOTH = 1;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uCloth; uniform mat4 uRootInv;
        varying vec3 vW; varying vec3 vFig;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef CLOTH
        {
          vec3 wp0 = (modelMatrix * vec4(position, 1.0)).xyz;
          float wa = dot(wp0, vec3(0.35, 1.0, 0.25)) * 0.9 - uTime * 2.6;
          float wb = dot(wp0, vec3(-0.6, 0.8, 0.45)) * 1.5 - uTime * 4.1 + 1.3;
          transformed += normal * uCloth * (0.62 * sin(wa) + 0.38 * sin(wb));
        }
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vFig = (uRootInv * vec4(vW, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uSweep; uniform float uLookFrom; uniform float uLookTo; uniform vec3 uEdge;
        uniform float uMinY; uniform float uSizeY; uniform sampler2D uBehind; uniform vec2 uScreen; uniform vec3 uGround;
        uniform vec4 uGlassA; uniform vec4 uGlassB; uniform vec3 uGlassTint; uniform vec3 uGlassDeep; uniform vec4 uCracks[3];
        uniform vec4 uTrail[16]; uniform float uTrailOn;
        varying vec3 vW; varying vec3 vFig;
        ${NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        // the look's sweep: head to feet, a ragged blocky front, burning pink at its edge
        vec3 qb = floor(vFig * 3.2) / 3.2;
        float patches = uSweep < 1.0 ? smoothstep(0.2, 0.8, fnoise3(qb * 0.9) * 0.65 + fnoise3(qb * 2.3 + 7.0) * 0.35) : 0.0;
        float fromHead = 1.0 - (vW.y - uMinY) / uSizeY;
        float field = fromHead * 0.8 + patches * 0.2;
        float cutC = mix(-0.12, 1.07, uSweep);
        bool swept = field <= cutC;
        float L = swept ? uLookTo : uLookFrom;
        if (L < -0.5) discard;
        float burn = uSweep >= 1.0 ? 0.0 : swept ? smoothstep(cutC - 0.12, cutC, field) : (uLookTo < -0.5 ? 1.0 - smoothstep(cutC, cutC + 0.12, field) : 0.0);
        if (L > 0.5) diffuseColor.rgb = vec3(1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, burn);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        if (L > 0.5) metalnessFactor = 1.0;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (L > 0.5) roughnessFactor = uGlassB.y;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uEdge * burn * 0.6;`)
      .replace('#include <opaque_fragment>', `
        {
          float facing = clamp(dot(nonPerturbedNormal, geometryViewDir), 0.0, 1.0);
          if (L > 0.5) {
            float edge = pow(1.0 - facing, 2.2);
            vec2 wide = vec2(uScreen.y / uScreen.x, 1.0);
            vec3 bn = normalize(mix(nonPerturbedNormal, normal, uGlassB.x));
            vec2 at = gl_FragCoord.xy / uScreen - bn.xy * (uGlassA.x + uGlassA.y * edge) * wide;
            float crack = 0.0, shardLight = 0.0;
            for (int i = 0; i < 3; i++) {
              float reach = uCracks[i].w; if (reach <= 0.0) continue;
              vec3 from = (vFig - uCracks[i].xyz) * 0.8; float far = length(from);
              if (far >= reach) continue;
              float ragged = far < reach * 0.51 ? reach : reach * (0.72 + 0.28 * fnoise3(vFig * 1.3 + float(i) * 9.0));
              if (far >= ragged) continue;
              vec2 s = fshard((from / max(far, 1e-3)) * (3.4 + 1.5 * log(far + 0.22)) + float(i) * 5.0);
              float inside = smoothstep(ragged, ragged * 0.72, far);
              float line = 1.0 - smoothstep(0.0, max(fwidth(s.x) * 1.3, 0.008) * (0.55 + 0.75 * inside), s.x);
              crack = max(crack, line); shardLight += (s.y - 0.5) * inside;
              at += (vec2(s.y, fract(s.y * 7.13)) - 0.5) * 0.034 * inside * wide;
            }
            vec2 parted = bn.xy * uGlassA.w * (uGlassA.x + uGlassA.y * edge) * wide;
            vec3 seen = vec3(texture2D(uBehind, at - parted).r, texture2D(uBehind, at).g, texture2D(uBehind, at + parted).b);
            vec3 through = mix(uGlassTint, uGlassDeep, edge);
            outgoingLight = mix(seen * through, outgoingLight, clamp(uGlassB.z + uGlassB.w * edge, 0.0, 1.0));
            outgoingLight = mix(outgoingLight * (1.0 + shardLight * 0.22), vec3(1.0), crack * 0.92);
          }
          outgoingLight = mix(outgoingLight, uEdge, burn);
          // the cursor's trail across him: colour by speed, added on display values
          if (uTrailOn > 0.5) {
            float blk = 7.0 * uScreen.y / 900.0; vec2 px = (floor(gl_FragCoord.xy / blk) + 0.5) * blk; float best = 0.0, sp = 0.0;
            for (int i = 0; i < 15; i++) {
              vec4 a = uTrail[i], b = uTrail[i + 1];
              if (a.z <= 0.0 || b.z <= 0.0) continue;
              vec2 e = b.xy - a.xy, w = px - a.xy; float h = clamp(dot(w, e) / max(dot(e, e), 1.0), 0.0, 1.0);
              float d = length(w - e * h); float r = 26.0 * uScreen.y / 900.0;
              float k = exp(-d * d / (r * r)) * mix(a.z, b.z, h);
              if (k > best) { best = k; sp = mix(a.w, b.w, h); }
            }
            vec3 lo = vec3(0.85, 0.05, 0.12), mid = vec3(1.0, 0.16, 0.37), hi = vec3(1.0, 0.62, 0.74);
            vec3 ramp = mix(mix(lo, mid, smoothstep(0.0, 0.5, sp)), hi, smoothstep(0.5, 1.0, sp));
            vec3 shown = clamp(pow(max(outgoingLight, 0.0), vec3(1.0 / 2.2)) + ramp * best * (0.6 + sp), 0.0, 1.0);
            outgoingLight = pow(shown, vec3(2.2));
          }
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'fig' + kind;
  return mat;
}

// ---- geometry ----
const TAU = Math.PI * 2;
// a tube hanging from its joint along -Y: profile r(t), cross-section scale, folds; hemispherical caps
function tube(len, prof, { sx = 1, sz = 1, folds = 0.05, foldFreq = 5.5, seed = 1, N = 30, M = 34, capTop = 1, capEnd = 1 } = {}) {
  const rings = [];
  const r0 = prof(0), r1 = prof(1);
  for (let k = 0; k <= 7; k++) { const f = (k / 7) * Math.PI / 2; rings.push([r0 * Math.cos(f) * 0.9 * capTop, r0 * Math.sin(f), 0]); }
  for (let k = 1; k < M; k++) { const t = k / M; rings.push([-t * len, prof(t), t]); }
  for (let k = 0; k <= 7; k++) { const f = Math.PI / 2 + (k / 7) * Math.PI / 2; rings.push([-len + r1 * Math.cos(f) * 0.9 * capEnd, r1 * Math.sin(f), 1]); }
  const pos = [], idx = [];
  rings.forEach(([y, r, t], j) => {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const fold = 1 + folds * (Math.sin(t * len * foldFreq + 1.7 * Math.sin(a * 2 + seed) + seed) * 0.7 + Math.sin(a * 5 + t * 9 + seed * 3) * 0.3) * Math.min(1, r * 3);
      const rr = r * fold;
      pos.push(Math.sin(a) * rr * sx, y, Math.cos(a) * rr * sz);
    }
  });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i, b = j * N + ((i + 1) % N), c = (j + 1) * N + i, d = (j + 1) * N + ((i + 1) % N);
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Figure {
  constructor() {
    const cloth = patch(new THREE.MeshPhysicalMaterial({ color: 0x1f1f22, roughness: 0.72, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0x707078), sheenRoughness: 0.45, envMapIntensity: 0.8 }), 0);
    const knit = patch(new THREE.MeshPhysicalMaterial({ color: 0x1e1e20, roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color(0x666666), envMapIntensity: 0.3 }), 0);
    const skin = patch(new THREE.MeshPhysicalMaterial({ color: 0xd9b39b, roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color(0xffd8c8), envMapIntensity: 0.5 }), 1);
    const shoe = patch(new THREE.MeshPhysicalMaterial({ color: 0xff2a5c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1 }), 2);
    const sole = patch(new THREE.MeshPhysicalMaterial({ color: 0xff4f78, roughness: 0.4, clearcoat: 0.6, envMapIntensity: 0.8 }), 2);
    const visor = patch(new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.06, metalness: 0.4, clearcoat: 1, envMapIntensity: 1.4, side: THREE.DoubleSide }), 3);
    this.materials = [cloth, knit, skin, shoe, sole, visor];

    const root = (this.root = new THREE.Group());
    const body = (this.body = new THREE.Group());
    root.add(body);
    const add = (parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s); parent.add(m); return m;
    };
    const joint = (parent, p) => { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; };

    // pelvis + pants top
    add(body, new THREE.SphereGeometry(1, 40, 28), cloth, [0, -0.25, 0], [0, 0, 0], [1.28, 0.92, 0.92]);
    // torso: puffer jacket hanging from the collar
    const torso = (this.torso = joint(body, [0, 0.1, 0]));
    const jacket = tube(3.55, (t) => 0.82 + 0.5 * smooth(0, 0.16, t) - 0.1 * smooth(0.3, 0.8, t) + 0.12 * smooth(0.8, 0.95, t), { sx: 1.08, sz: 0.74, folds: 0.06, foldFreq: 3.2, seed: 2, N: 40 });
    add(torso, jacket, cloth, [0, 3.2, 0]);
    add(torso, new THREE.TorusGeometry(0.58, 0.33, 18, 36), cloth, [0, 3.22, 0.02], [Math.PI / 2 + 0.15, 0, 0], [1.05, 1, 1]); // collar
    add(torso, new THREE.SphereGeometry(1, 28, 18), cloth, [0, 2.92, -0.55], [0, 0, 0], [0.95, 0.58, 0.45]); // hood behind the neck
    // head
    const head = (this.head = joint(torso, [0, 3.5, 0.12]));
    add(head, new THREE.CylinderGeometry(0.3, 0.34, 0.6, 20), skin, [0, -0.05, 0]);
    add(head, new THREE.SphereGeometry(0.66, 40, 30), skin, [0, 0.48, 0.02], [0, 0, 0], [0.9, 1.08, 0.98]);
    add(head, new THREE.SphereGeometry(0.69, 40, 20, 0, TAU, 0, 1.62), knit, [0, 0.66, -0.03], [-0.18, 0, 0.06], [1.02, 1.12, 1.03]); // beanie
    add(head, new THREE.TorusGeometry(0.67, 0.11, 12, 40), knit, [0, 0.62, -0.02], [Math.PI / 2 - 0.18, 0, 0.06], [1, 1.04, 1]); // its cuff
    add(head, new THREE.CylinderGeometry(0.66, 0.6, 0.27, 40, 1, true, -1.35, 2.7), visor, [0, 0.46, 0.06], [0.06, 0, 0]);
    add(head, new THREE.SphereGeometry(0.11, 12, 10), skin, [0, 0.28, 0.6], [0, 0, 0], [0.8, 1, 1]); // nose bump

    // arms (tubes hang along -Y from the shoulder joints)
    const arm = (side) => {
      const sh = joint(torso, [side * 1.32, 2.55, 0]);
      add(sh, new THREE.SphereGeometry(0.58, 24, 18), cloth, [0, -0.05, 0]);
      add(sh, tube(1.7, (t) => 0.53 - 0.08 * t, { folds: 0.07, foldFreq: 5, seed: 3 + side }), cloth);
      const el = joint(sh, [0, -1.65, 0]);
      add(el, tube(1.6, (t) => 0.46 - 0.08 * t + 0.09 * smooth(0.6, 0.85, t) - 0.1 * smooth(0.9, 1, t), { folds: 0.08, foldFreq: 6, seed: 5 + side }), cloth);
      const wr = joint(el, [0, -1.6, 0]);
      const hand = joint(wr, [0, -0.1, 0]);
      add(hand, new THREE.SphereGeometry(0.3, 20, 16), skin, [0, -0.38, 0], [0, 0, 0], [0.95, 1.45, 0.62]);
      add(hand, new THREE.CapsuleGeometry(0.1, 0.32, 6, 10), skin, [side * 0.24, -0.25, 0.08], [0, 0, side * 0.6]);
      return { sh, el, wr };
    };
    this.armR = arm(-1); this.armL = arm(1);

    // legs
    const leg = (side) => {
      const hp = joint(body, [side * 0.62, -0.45, 0]);
      add(hp, tube(2.95, (t) => 0.7 - 0.12 * t, { folds: 0.075, foldFreq: 4.2, seed: 7 + side }), cloth);
      const kn = joint(hp, [0, -2.9, 0]);
      add(kn, tube(2.75, (t) => 0.58 - 0.06 * t + 0.14 * smooth(0.55, 0.85, t) - 0.16 * smooth(0.9, 1, t), { folds: 0.1, foldFreq: 5.2, seed: 9 + side }), cloth);
      const an = joint(kn, [0, -2.75, 0]);
      // chunky sneaker: an upper and a thick sole, toe toward +Z
      const ft = joint(an, [0, -0.15, 0.1]);
      add(ft, new THREE.CapsuleGeometry(0.42, 0.95, 10, 24), shoe, [0, -0.08, 0.35], [Math.PI / 2, 0, 0], [1.0, 1, 0.82]);
      add(ft, new THREE.CapsuleGeometry(0.46, 1.05, 10, 24), sole, [0, -0.36, 0.36], [Math.PI / 2, 0, 0], [1.04, 1, 0.42]);
      add(ft, new THREE.SphereGeometry(0.4, 20, 14), shoe, [0, 0.22, -0.05], [0, 0, 0], [1, 0.8, 1]);
      return { hp, kn, an, ft };
    };
    this.legR = leg(-1); this.legL = leg(1);

    root.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; } });
    this.meshes = []; root.traverse((o) => o.isMesh && this.meshes.push(o));
    // a sample of vertices for the silhouette (About's text flows round it)
    this.samples = this.meshes.map((m) => { const p = m.geometry.attributes.position, s = []; for (let i = 0; i < p.count; i += 5) s.push(new THREE.Vector3().fromBufferAttribute(p, i)); return { m, s }; });
    this.box = new THREE.Box3();
  }

  // the pose of a free fall, plus slow flailing; state: { spinY, tipX, tipZ, flail }
  pose(t, st) {
    const f = st.flail ?? 1, s = (fq, ph, a) => Math.sin(t * fq + ph) * a * f;
    const { armR, armL, legR, legL } = this;
    this.body.rotation.set(0.12 + s(0.9, 1, 0.03), 0, -0.06 + s(0.7, 2, 0.03));
    this.torso.rotation.set(0.1 + s(1.1, 0.4, 0.03), s(0.6, 1.2, 0.05), 0.04);
    this.head.rotation.set(-0.12 + s(1.3, 0.2, 0.05), 0.18 + s(0.8, 2.1, 0.08), 0.1);
    // his right arm (screen left): out to the side, forearm up
    armR.sh.rotation.set(0.1 + s(1.7, 0.3, 0.08), -0.25, -1.55 + s(1.4, 1.1, 0.08));
    armR.el.rotation.set(0.15, 0, -0.12 + s(2.1, 0.5, 0.1));
    armR.wr.rotation.set(0.3, 0, -0.4 + s(2.5, 1.5, 0.15));
    // his left arm (screen right): raised high
    armL.sh.rotation.set(-0.05 + s(1.5, 2.4, 0.08), 0.2, 2.35 + s(1.2, 0.7, 0.08));
    armL.el.rotation.set(0.15, 0, 0.62 + s(1.9, 1.7, 0.12));
    armL.wr.rotation.set(0.2, 0, 0.2 + s(2.3, 0.9, 0.15));
    // his right leg (screen left): down, knee bent back
    legR.hp.rotation.set(0.32 + s(1.3, 0.1, 0.08), 0.15, -0.28 + s(1.1, 2.5, 0.06));
    legR.kn.rotation.set(-0.95 + s(1.6, 1.4, 0.1), 0, 0.62);
    legR.an.rotation.set(0.35, 0, 0.25);
    // his left leg (screen right): knee up and out
    legL.hp.rotation.set(0.35 + s(1.2, 2.9, 0.08), -0.2, 1.42 + s(1.0, 0.6, 0.06));
    legL.kn.rotation.set(-1.25 + s(1.5, 0.4, 0.1), 0.1, -1.2);
    legL.an.rotation.set(0.45, 0, 0.05);
    // whole body: centred on its middle, turned and tipped by the drag / zero gravity
    this.root.rotation.set(st.tipX || 0, st.spinY || 0, st.tipZ || 0, 'YXZ');
    this.root.position.set(0, (st.bob || 0) - 0.25, 0);
    this.root.scale.setScalar(1.04);
  }

  // after posing: the world box (the sweep runs over it) and the root's inverse (cracks and blocks stick to him)
  measure() {
    this.root.updateMatrixWorld(true);
    U.uRootInv.value.copy(this.root.matrixWorld).invert();
    this.box.makeEmpty();
    for (const { m, s } of this.samples) for (let i = 0; i < s.length; i += 6) this.box.expandByPoint(_v.copy(s[i]).applyMatrix4(m.matrixWorld));
    U.uMinY.value = this.box.min.y; U.uSizeY.value = Math.max(1, this.box.max.y - this.box.min.y);
  }

  // left/right edges of him on screen, per band of `step` css px
  silhouette(camera, W, H, step = 8) {
    const rows = Math.ceil(H / step), L = new Float32Array(rows).fill(1e9), R = new Float32Array(rows).fill(-1e9);
    for (const { m, s } of this.samples) for (const p of s) {
      _v.copy(p).applyMatrix4(m.matrixWorld).project(camera);
      const x = (_v.x * 0.5 + 0.5) * W, y = (-_v.y * 0.5 + 0.5) * H, r = Math.floor(y / step);
      if (r < 0 || r >= rows) continue;
      if (x < L[r]) L[r] = x; if (x > R[r]) R[r] = x;
    }
    return { L, R, step };
  }
}
const _v = new THREE.Vector3();

// lights and a soft studio environment, the same in both canvases
export function dressScene(scene, renderer, RoomEnvironment) {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.8); key.position.set(-3, 6, 8); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.7); fill.position.set(5, 1, 4); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.3); rim.position.set(1, 4, -7); scene.add(rim);
}

// the studio mark as 3D shapes (Contact's glass marks); parsed from the logo's own SVG path (M, C, H, L, Z)
export function logoShapes(svg) {
  const shapes = [];
  svg.querySelectorAll('path').forEach((p) => {
    const d = p.getAttribute('d').match(/[MCHLZ]|-?\d*\.?\d+/g); let i = 0, cmd = '', x = 0, y = 0;
    const s = new THREE.Shape(), n = () => +d[i++];
    while (i < d.length) {
      if (/[MCHLZ]/.test(d[i])) cmd = d[i++];
      if (cmd === 'M') { x = n(); y = n(); s.moveTo(x, -y); cmd = 'L'; }
      else if (cmd === 'L') { x = n(); y = n(); s.lineTo(x, -y); }
      else if (cmd === 'H') { x = n(); s.lineTo(x, -y); }
      else if (cmd === 'C') { const a = n(), b = n(), c = n(), e = n(); x = n(); y = n(); s.bezierCurveTo(a, -b, c, -e, x, -y); }
      else if (cmd === 'Z') { s.closePath(); }
    }
    shapes.push(s);
  });
  return shapes;
}
