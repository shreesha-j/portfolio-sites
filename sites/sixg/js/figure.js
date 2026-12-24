// The falling figure: an original young man (built in tools/make_figure.py from the MakeHuman CC0 base mesh,
// posed mid-jump and dressed in our own puffer jacket, baggy trousers, knit cap, sunglasses and pink sneakers),
// loaded from assets/figure/ as one skinned mesh with 19 bones. Its materials share one set of uniforms that
// drive the "look sweep" (a ragged front running head to feet, burning pink at its edge), the glass look on
// About (it bends what is drawn behind it), cracks in that glass, and cloth waves.
import * as THREE from 'three';

export const LOOK = { NONE: -1, CLOTH: 0, GLASS: 1 };
export const FIG_H = 5.2; // his height in world units (head-to-toe of the pose, hands included)

export const U = {
  uTime: { value: 0 },
  uSweep: { value: 1 },
  uLookFrom: { value: -1 },
  uLookTo: { value: 0 },
  uEdge: { value: new THREE.Color('#ff295e') },
  uMinY: { value: -2.6 },
  uSizeY: { value: 5.2 },
  uRootInv: { value: new THREE.Matrix4() },
  uCloth: { value: new THREE.Vector2(0, 0.06) }, // phase, amplitude (model units)
  uBehind: { value: null },
  uScreen: { value: new THREE.Vector2(1, 1) },
  uGround: { value: new THREE.Color(1, 1, 1) },
  uGlassA: { value: new THREE.Vector4(0.016, 0.05, 0.0065, 0.5) }, // bend, edge bend, frost, parting
  uGlassB: { value: new THREE.Vector4(0.55, 0.2, 0.11, 0.68) }, // folds, rough, reflect, rim
  uGlassTint: { value: new THREE.Color(0.975, 0.98, 0.995) },
  uGlassDeep: { value: new THREE.Color(0.5, 0.56, 0.74) },
  uCracks: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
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

// kind: 0 cloth, 1 skin, 2 shoe, 3 hard gloss (glasses, eyes)
function patch(mat, kind) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.defines = sh.defines || {};
    sh.defines.KIND = kind;
    if (kind === 0) sh.defines.CLOTH = 1;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform vec2 uCloth; uniform mat4 uRootInv; uniform float uMinY; uniform float uSizeY;
        varying vec3 vW; varying vec3 vFig; varying vec3 vRest;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRest = position;
        #ifdef CLOTH
        {
          // waves running up his clothes in the air (none at the cuffs' ends: the colour's alpha carries how loose)
          vec3 at = position / 17.0;
          float wa = dot(at, vec3(0.35, 1.0, 0.25)) * 6.2 * 6.2832 * 0.16 - uCloth.x;
          float wb = dot(at, vec3(-0.6, 0.8, 0.45)) * 6.2 * 6.2832 * 0.27 - uCloth.x * 1.6 + 1.3;
          transformed += uCloth.y * vec3(0.62 * sin(wa), 0.25 * sin(wb + 0.7), 0.38 * sin(wb) + 0.3 * cos(wa * 0.8));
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
        varying vec3 vW; varying vec3 vFig; varying vec3 vRest;
        ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // the look's sweep: head to feet (as posed), a ragged front, burning pink at its edge
        vec3 qb = vFig * (17.0 / ${FIG_H.toFixed(1)}) * 0.3;
        float patches = uSweep < 1.0 ? smoothstep(0.2, 0.8, fnoise3(qb * 1.7) * 0.65 + fnoise3(qb * 4.3 + 7.0) * 0.35) : 0.0;
        float fromHead = 1.0 - (vW.y - uMinY) / uSizeY;
        float field = fromHead * 0.8 + patches * 0.2;
        float cutC = mix(-0.07, 1.07, uSweep);
        bool swept = field <= cutC;
        float L = swept ? uLookTo : uLookFrom;
        if (L < -0.5) discard;
        float burn = uSweep >= 1.0 ? 0.0 : swept ? smoothstep(cutC - 0.07, cutC, field) : (uLookTo < -0.5 ? 1.0 - smoothstep(cutC, cutC + 0.07, field) : 0.0);
        float shade = vColor.g;
        #if KIND == 1
        {
          // a faint unevenness in the skin; the short hair painted at his temples and nape gets its strands
          float hairK = 1.0 - smoothstep(0.08, 0.5, vColor.r);
          float hn = fnoise3(vRest * vec3(70.0, 150.0, 70.0)) * 0.6 + fnoise3(vRest * 210.0) * 0.4;
          diffuseColor.rgb *= mix(0.95 + 0.1 * fnoise3(vRest * 38.0), 0.5 + 1.1 * hn, hairK);
        }
        #endif
        if (L > 0.5) diffuseColor.rgb = vec3(mix(1.0, shade, 0.6));
        diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, burn);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #if KIND == 1
        if (L < 0.5) {
          // pores and stubble: a fine bump, stronger where the map is dark (beard, brows)
          float dark = 1.0 - smoothstep(0.08, 0.35, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)));
          float h = fnoise3(vRest * 95.0) * 0.6 + fnoise3(vRest * vec3(160.0, 320.0, 160.0)) * 0.4 * (0.3 + dark);
          vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
          vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
          float det = dot(dpdx, r1);
          vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
          normal = normalize(abs(det) * normal - grad * (0.00025 + 0.0006 * dark));
        }
        #endif
        #if KIND == 0 && !defined(USE_MAP)
        if (L < 0.5) {
          // fine crumples in the fabric (as a bump on the rest shape)
          vec3 rp = vRest * vec3(3.2, 4.4, 3.2);
          float h = fnoise3(rp) * 0.7 + fnoise3(rp * 2.3 + 4.1) * 0.3;
          vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
          float dhx = dFdx(h), dhy = dFdy(h);
          vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
          float det = dot(dpdx, r1);
          vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
          normal = normalize(abs(det) * normal - grad * 0.011);
        }
        #endif`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        if (L > 0.5) metalnessFactor = 1.0;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        #if KIND == 1
        roughnessFactor *= 0.8 + 0.4 * fnoise3(vRest * 22.0);    // oilier on the nose and forehead, drier elsewhere
        #endif
        if (L > 0.5) roughnessFactor = uGlassB.y;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #if KIND == 1
        if (L < 0.5) totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.06, 0.045);   // light scattered under the skin
        #endif
        totalEmissiveRadiance += uEdge * burn;`)
      .replace('#include <opaque_fragment>', `
        #if KIND == 0
        if (L < 0.5) {
          // matte cloth under a big even studio light: a soft grey sheen where the folds turn away from us,
          // a little stronger on the faces that look up into the light; the fold bottoms stay dark
          float fr = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0);
          float up = 0.55 + 0.45 * clamp(dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.25, 0.0)).xyz)), 0.0, 1.0);
          float occ = 1.0;
          #ifdef USE_COLOR
          occ = smoothstep(0.15, 0.9, vColor.g);
          #endif
          // (both follow the photographed fabric: brighter where its weave and creases are lighter, so it stays cloth)
          float weave = clamp(dot(diffuseColor.rgb, vec3(0.333)) / 0.012, 0.4, 1.6);
          outgoingLight += vec3(0.34, 0.34, 0.35) * pow(fr, 2.0) * up * occ * weave;
          // and a broad, faint lift on the faces turned to the key light (top left, in front): matte, no gloss
          vec3 keyV = normalize((viewMatrix * vec4(-0.3, 0.6, 0.75, 0.0)).xyz);
          outgoingLight += vec3(0.1, 0.1, 0.105) * pow(clamp(dot(normal, keyV), 0.0, 1.0), 3.0) * occ * weave;
        }
        #endif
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
              vec3 from = (vFig - uCracks[i].xyz) * (${(17 / FIG_H).toFixed(3)} * 0.3); float far = length(from);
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
            // a little frost: eight reads on a golden spiral, each colour from its own side
            float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
            vec3 seen = vec3(0.0);
            for (int i = 0; i < 8; i++) {
              float turn = spin + float(i) * 2.39996;
              vec2 p = at + vec2(cos(turn), sin(turn)) * sqrt((float(i) + 0.5) / 8.0) * uGlassA.z * wide;
              seen.r += texture2D(uBehind, p - parted).r;
              seen.g += texture2D(uBehind, p).g;
              seen.b += texture2D(uBehind, p + parted).b;
            }
            seen /= 8.0;
            vec3 through = mix(uGlassTint, uGlassDeep, edge);
            vec3 surface = vec3(dot(outgoingLight, vec3(0.299, 0.587, 0.114)));
            outgoingLight = mix(seen * uGround * through, surface, clamp(uGlassB.z + uGlassB.w * edge, 0.0, 1.0));
            outgoingLight = mix(outgoingLight * (1.0 + shardLight * 0.22), vec3(1.0), crack * 0.92);
          }
          outgoingLight = mix(outgoingLight, uEdge, burn);
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'fig' + kind;
  return mat;
}

// ---- the model: one fetch, shared by both canvases ----
const BASE = new URL('../assets/figure/', import.meta.url);
const small = matchMedia('(max-width: 640px), (max-width: 1100px) and (orientation: portrait)').matches;
const NAME = small ? 'figure-phone' : 'figure';
export const figureData = Promise.all([
  fetch(new URL(NAME + '.json', BASE)).then((r) => r.json()),
  fetch(new URL(NAME + '.bin', BASE)).then((r) => r.arrayBuffer()),
]).then(([meta, buf]) => ({ meta, buf }));

function buildGeometry({ meta, buf }) {
  const L = meta.layout, n = meta.count;
  const view = (T, key, k = 1) => new T(buf, L[key][0], L[key][1]);
  const g = new THREE.BufferGeometry();
  // positions arrive as int16 in the box bmin..bmax
  const q = view(Int16Array, 'position'), lo = meta.bmin, hi = meta.bmax, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = lo[k] + ((q[i * 3 + k] + 32768) / 65535) * (hi[k] - lo[k]);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const nq = view(Int8Array, 'normal'), nn = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = nq[i * 4] / 127, y = nq[i * 4 + 1] / 127, z = nq[i * 4 + 2] / 127, l = Math.hypot(x, y, z) || 1; nn[i * 3] = x / l; nn[i * 3 + 1] = y / l; nn[i * 3 + 2] = z / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(view(Uint8Array, 'skinIndex'), 4));
  g.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(view(Uint8Array, 'skinWeight'), 4, true));
  g.setAttribute('color', new THREE.Uint8BufferAttribute(view(Uint8Array, 'color'), 3, true));
  if (L.uv) g.setAttribute('uv', new THREE.Uint16BufferAttribute(view(Uint16Array, 'uv'), 2, true));
  g.setIndex(new THREE.BufferAttribute(view(meta.index32 ? Uint32Array : Uint16Array, 'index'), 1));
  meta.parts.forEach((pt, i) => g.addGroup(pt.start, pt.count, i));
  g.computeBoundingSphere();
  let pick = null;
  if (L.pickPosition) {
    pick = new THREE.BufferGeometry();
    pick.setAttribute('position', new THREE.BufferAttribute(view(Float32Array, 'pickPosition'), 3));
    pick.setIndex(new THREE.BufferAttribute(view(meta.pick32 ? Uint32Array : Uint16Array, 'pickIndex'), 1));
    pick.computeBoundingSphere(); pick.computeBoundingBox();
  }
  return { g, pick };
}
let shared = null;

// his skin's colour map (MakeHuman's UV layout): an even tone and, over the face, a photograph of an original man
const skinMap = new THREE.TextureLoader().load(new URL('skin.jpg', BASE).href);
skinMap.colorSpace = THREE.SRGBColorSpace; skinMap.anisotropy = 8;
// his jacket and trousers: a colour map baked from photographs of the cloth (tools/make_cloth3d.py)
const clothMap = new THREE.TextureLoader().load(new URL(small ? 'cloth-phone.jpg' : 'cloth.jpg', BASE).href);
clothMap.colorSpace = THREE.SRGBColorSpace; clothMap.anisotropy = 8;
function materials() {
  const M = (o, kind) => patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o }), kind);
  return {
    skin: M({ map: skinMap, color: 0xffffff, roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color(0xffb8a0), sheenRoughness: 0.55, envMapIntensity: 0.5 }, 1),
    eyes: M({ color: 0x0c0a09, roughness: 0.08, clearcoat: 1, envMapIntensity: 1 }, 3),
    jacket: M({ map: clothMap, color: 0xffffff, roughness: 0.82, sheen: 1, sheenColor: new THREE.Color(0x4a4a50), sheenRoughness: 0.5, envMapIntensity: 0.5, side: THREE.DoubleSide }, 0),
    pants: M({ map: clothMap, color: 0xffffff, roughness: 0.88, sheen: 1, sheenColor: new THREE.Color(0x46464c), sheenRoughness: 0.55, envMapIntensity: 0.45, side: THREE.DoubleSide }, 0),
    cap: M({ color: 0x0f0f11, roughness: 0.95, sheen: 0.8, sheenColor: new THREE.Color(0x26262a), sheenRoughness: 0.7, envMapIntensity: 0.35, side: THREE.DoubleSide }, 0),
    frame: M({ color: 0x040405, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.32, side: THREE.DoubleSide }, 3),
    lens: M({ color: 0x010102, roughness: 0.05, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 0.3, side: THREE.DoubleSide }, 3),
    shoe: M({ color: 0xe01848, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2 }, 2),
    sole: M({ color: 0xe83a66, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 1.4 }, 2),
  };
}

// the idle motion of his limbs: six chains (body, head, two arms, two legs), each bone a damped echo of its chain
const CHAINS = [[0.53, 0], [0.33, 5.1], [0.78, 1.3], [0.71, 3.9], [0.63, 0.7], [0.58, 2.4]];
const AXIS_PHASE = [0, 2.3, 4.1];
const arm = (c, s) => ({ [`clavicle${s > 0 ? 'L' : 'R'}`]: { c, lag: 0, amp: [0.033, 0.015, 0.058 * s], air: [-0.045, 0, 0.06 * s], k: 28 },
  [`upperarm${s > 0 ? 'L' : 'R'}`]: { c, lag: 0.25, amp: [0.13, 0.065, 0.16 * s], air: [-0.24, 0, 0.18 * s], k: 22 },
  [`forearm${s > 0 ? 'L' : 'R'}`]: { c, lag: 0.65, amp: [0.16, 0.08, 0.19 * s], air: [-0.21, 0, 0.15 * s], k: 15 },
  [`hand${s > 0 ? 'L' : 'R'}`]: { c, lag: 1.1, amp: [0.22, 0.13, 0.22 * s], air: [-0.27, 0, 0.18 * s], k: 10 } });
const leg = (c, s) => ({ [`thigh${s > 0 ? 'L' : 'R'}`]: { c, lag: 0, amp: [0.11, 0.05, 0.08 * s], air: [0.15, 0, 0.045 * s], k: 20 },
  [`shin${s > 0 ? 'L' : 'R'}`]: { c, lag: 0.5, amp: [0.16, 0.05, 0.065 * s], air: [0.21, 0, 0], k: 14 },
  [`foot${s > 0 ? 'L' : 'R'}`]: { c, lag: 1, amp: [0.22, 0.065, 0.095 * s], air: [0.24, 0, 0], k: 10 } });
const MOVES = {
  hips: { c: 0, lag: 0, amp: [0.025, 0.033, 0.033], air: [0.045, 0, 0], k: 30 },
  spine: { c: 0, lag: 0.3, amp: [0.04, 0.033, 0.033], air: [0.06, 0, 0], k: 26 },
  chest: { c: 0, lag: 0.6, amp: [0.048, 0.048, 0.033], air: [0.075, 0, 0], k: 22 },
  neck: { c: 1, lag: 0, amp: [0.035, 0.05, 0.02], air: [-0.04, 0, 0], k: 20 },
  head: { c: 1, lag: 0.5, amp: [0.05, 0.09, 0.03], air: [-0.06, 0, 0], k: 16 },
  ...arm(2, 1), ...arm(3, -1), ...leg(4, 1), ...leg(5, -1),
};

export class Figure {
  constructor() {
    this.materials = materials();
    this.root = new THREE.Group();      // turned by drag, idle and zero gravity
    this.body = new THREE.Group();      // scaled to FIG_H and centred
    this.root.add(this.body);
    this.meshes = [];                   // what rays hit (a light copy of him, not drawn)
    this.samples = [];
    this.box = new THREE.Box3();
    this.chainAt = CHAINS.map(([, ph]) => ph);
    this.ready = figureData.then((d) => this.build(d));
  }
  // his materials keep their own reflection strengths: give them the scene's studio directly
  useEnvironment(tex) {
    for (const m of Object.values(this.materials)) { m.envMap = tex; m.envMapIntensity *= 0.8; m.needsUpdate = true; }
  }

  build(d) {
    shared ||= buildGeometry(d);
    const { meta } = d, m = this.materials;
    const bones = meta.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; return o; });
    meta.bones.forEach((b, i) => {
      const o = bones[i];
      if (b.parent >= 0) { bones[b.parent].add(o); const p = meta.bones[b.parent].pos; o.position.set(b.pos[0] - p[0], b.pos[1] - p[1], b.pos[2] - p[2]); }
      else o.position.fromArray(b.pos);
    });
    const mesh = new THREE.SkinnedMesh(shared.g, meta.parts.map((p) => m[p.name] || m.jacket));
    mesh.add(bones[0]);
    mesh.bind(new THREE.Skeleton(bones));
    mesh.frustumCulled = false;
    this.mesh = mesh; this.bones = bones;
    this.moves = bones.map((b) => ({ bone: b, move: MOVES[b.name], react: [0, 0, 0], speed: [0, 0, 0] })).filter((x) => x.move);
    const scale = (FIG_H * 1.05) / (meta.maxY - meta.minY), mid = (meta.maxY + meta.minY) / 2; // (a touch taller than the frame's measure: he reads as big as the original)
    this.body.scale.setScalar(scale);
    this.body.position.y = -mid * scale;
    this.body.add(mesh);
    if (shared.pick) {
      const pk = new THREE.Mesh(shared.pick, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      pk.visible = false; this.body.add(pk); this.meshes = [pk];
      const p = shared.pick.attributes.position;
      for (let i = 0; i < p.count; i += 2) this.samples.push(new THREE.Vector3().fromBufferAttribute(p, i));
      this.pickMesh = pk;
    }
    return this;
  }

  // st: { spinY, tipX, tipZ, bob, air (scroll speed, -1..1), weight (0..1, zero gravity) }
  pose(t, st, dt = 1 / 60) {
    this.root.rotation.set(st.tipX || 0, st.spinY || 0, st.tipZ || 0, 'YXZ');
    this.root.position.set(0, st.bob || 0, 0);
    if (!this.mesh) return;
    const w = st.weight || 0, pace = 1 + (0.7 - 1) * w, amp = 1 + (1.6 - 1) * w, lagK = 1 + (2 - 1) * w;
    const h = Math.min(dt, 1 / 20);
    for (let c = 0; c < CHAINS.length; c++) this.chainAt[c] += CHAINS[c][0] * pace * h;
    const air = Math.max(-1, Math.min(1, (st.air || 0) * 0.12)) * (1 + (0.15 - 1) * w);
    for (const b of this.moves) {
      const { move } = b, r = this.chainAt[move.c] - move.lag * lagK * CHAINS[move.c][0] * pace, k = move.c === 1 ? 1 : amp;
      const e = [0, 0, 0];
      for (let i = 0; i < 3; i++) {
        const damp = 1.6 * Math.sqrt(move.k);
        b.speed[i] += (move.k * (air - b.react[i]) - damp * b.speed[i]) * h; b.react[i] += b.speed[i] * h;
        const s = r + AXIS_PHASE[i];
        e[i] = move.amp[i] * k * (0.75 * Math.sin(s) + 0.25 * Math.sin(1.73 * s + 2.1)) + move.air[i] * b.react[i];
      }
      b.bone.rotation.set(e[0], e[1], e[2]);
    }
  }

  // after posing: the world box (the sweep runs over it) and the root's inverse (cracks stick to him)
  measure() {
    this.root.updateMatrixWorld(true);
    U.uRootInv.value.copy(this.root.matrixWorld).invert();
    if (!this.pickMesh) return;
    this.box.makeEmpty();
    const mw = this.pickMesh.matrixWorld;
    for (let i = 0; i < this.samples.length; i += 3) this.box.expandByPoint(_v.copy(this.samples[i]).applyMatrix4(mw));
    U.uMinY.value = this.box.min.y; U.uSizeY.value = Math.max(1, this.box.max.y - this.box.min.y);
  }

  // left/right edges of him on screen, per band of `step` css px
  silhouette(camera, W, H, step = 8) {
    const rows = Math.ceil(H / step), L = new Float32Array(rows).fill(1e9), R = new Float32Array(rows).fill(-1e9);
    if (!this.pickMesh) return { L, R, step };
    const mw = this.pickMesh.matrixWorld;
    for (const p of this.samples) {
      _v.copy(p).applyMatrix4(mw).project(camera);
      const x = (_v.x * 0.5 + 0.5) * W, y = (-_v.y * 0.5 + 0.5) * H, r = Math.floor(y / step);
      if (r < 0 || r >= rows) continue;
      if (x < L[r]) L[r] = x; if (x > R[r]) R[r] = x;
    }
    return { L, R, step };
  }

  // his box on screen (0..1, y up), for the burn's front and the trail
  screenBox(camera) {
    const b = { x0: 1, y0: 1, x1: 0, y1: 0 };
    if (!this.pickMesh) return null;
    const mw = this.pickMesh.matrixWorld;
    for (let i = 0; i < this.samples.length; i += 4) {
      _v.copy(this.samples[i]).applyMatrix4(mw).project(camera);
      const x = _v.x * 0.5 + 0.5, y = _v.y * 0.5 + 0.5;
      if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
    }
    return b;
  }
}
const _v = new THREE.Vector3();

// lights and a soft studio environment, the same in both canvases
export function dressScene(scene, renderer, RoomEnvironment) {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environmentIntensity = 0.54;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d8d8, 0.67));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.6); rim.position.set(2, 4, -7); scene.add(rim);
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
