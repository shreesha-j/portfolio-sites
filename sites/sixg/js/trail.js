// The pink trail over him: a coarse grid over the screen holding a push (x, y) and an amount per cell. The cursor
// stamps into it as it crosses him; while a look sweeps over him, a line of stamps runs down with the front, so he
// is built (or burnt away) in pink blocks that drip. The figure's composite reads it: the push shifts his picture
// cell by cell, the amount lights it red -> pink, added on display values.
import * as THREE from 'three';

const SIZE = 1.4, BRUSH = 0.05, STRENGTH = 0.7, DECAY = 0.83, WARP = 0.5, BLUR = 0.02, INTENSITY = 5.5, BLOOM = 0.05;
const K = 0.6;                         // the grid's scale against the original tuning
const LR = 202, GAIN = 0.3, SPEED_EXP = 0.9, FALL_EXP = 2.6, PEAK = 2, CROSS = 0.1, DIAG = 0.92;
const STEER_DECAY = 0.85, STEER_V = 0.1, STEER_GAIN = 2.5, STEER_STEP = 0.05 * K, NEAR = 0.2, QUIET = 0.001;
const COLORS = ['#ff4242', '#ff429e', '#ff295e'];

export const TRAIL_GLSL = /* glsl */ `
uniform sampler2D uTrail; uniform float uTrailOn; uniform float uTrailBlur; uniform float uTrailWarp;
uniform vec3 uTrailLow; uniform vec3 uTrailMid; uniform vec3 uTrailHigh; uniform float uTrailSign; uniform vec2 uTrailGlow;
// the field blurred as it is read (1 2 1 over nine taps); the grid itself stays blocky
vec4 trailField(vec2 uv) {
  float r = uTrailBlur;
  return (texture2D(uTrail, uv + vec2(-r, -r)) + texture2D(uTrail, uv + vec2(r, -r)) + texture2D(uTrail, uv + vec2(-r, r)) + texture2D(uTrail, uv + vec2(r, r))
    + 2.0 * (texture2D(uTrail, uv + vec2(0.0, -r)) + texture2D(uTrail, uv + vec2(-r, 0.0)) + texture2D(uTrail, uv + vec2(r, 0.0)) + texture2D(uTrail, uv + vec2(0.0, r)))
    + 4.0 * texture2D(uTrail, uv)) / 16.0;
}
vec3 trailColor(float b) {
  float s = clamp(b, 0.0, 1.0);
  vec3 ramp = mix(mix(uTrailLow, uTrailMid, smoothstep(0.0, 0.5, s)), uTrailHigh, smoothstep(0.5, 1.0, s));
  float glow = clamp(pow(uTrailGlow.y / max(1.0 - s, 0.001), 1.4), 0.0, 4.0);
  return ramp * s * (1.0 + glow) * uTrailGlow.x;
}
vec3 withTrail(vec3 lin, vec3 tr) {
  vec3 shown = clamp(pow(max(lin, 0.0), vec3(1.0 / 2.2)) + uTrailSign * tr, 0.0, 1.0);
  return pow(shown, vec3(2.2));
}`;

// a disc with its plus-shaped middle lines cut away (the stamps' blocky look)
function mask(x, y) {
  const onCross = Math.abs(x) <= CROSS || Math.abs(y) <= CROSS ? 1 : 0;
  const d1 = 1 - Math.abs((x - y) * Math.SQRT1_2) >= DIAG ? 1 : 0, d2 = 1 - Math.abs((x + y) * Math.SQRT1_2) >= DIAG ? 1 : 0;
  return Math.min(1, 1 - onCross + Math.min(1, d1 + d2));
}

export class Trail {
  constructor() {
    this.grid = Math.max(8, Math.round(LR / (K * SIZE)));
    this.data = new Float32Array(4 * this.grid * this.grid);
    this.texture = new THREE.DataTexture(this.data, this.grid, this.grid, THREE.RGBAFormat, THREE.FloatType);
    this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter;
    this.texture.needsUpdate = true;
    const col = (h) => new THREE.Color(h); // used as display (sRGB) values
    const [lo, mid, hi] = COLORS.map((h) => { const c = col(h); c.convertLinearToSRGB(); return c; });
    this.uniforms = {
      uTrail: { value: this.texture }, uTrailOn: { value: 0 }, uTrailBlur: { value: BLUR * K }, uTrailWarp: { value: WARP * K },
      uTrailLow: { value: lo }, uTrailMid: { value: mid }, uTrailHigh: { value: hi }, uTrailSign: { value: 1 }, uTrailGlow: { value: new THREE.Vector2(INTENSITY, BLOOM) },
    };
    this.x0 = this.y0 = this.grid; this.x1 = this.y1 = -1;
    this.prev = null; this.steered = null; this.near = { x0: 0, y0: 0, x1: 2, y1: 2 }; this.reach = 0;
  }
  // his box on screen (0..1, y up) -> where the cursor may stamp (0..2, y down)
  setNear(b) {
    if (!b) return;
    this.near.x0 = (b.x0 - NEAR) * 2; this.near.x1 = (b.x1 + NEAR) * 2; this.near.y0 = (1 - b.y1 - NEAR) * 2; this.near.y1 = (1 - b.y0 + NEAR) * 2;
  }
  // a horizontal line of stamps (css px) running with the sweep's front; null when no sweep
  steer(span, y, fresh) {
    const was = !!this.steered;
    this.steered = span ? { x0: (span[0] / innerWidth) * 2, x1: (span[1] / innerWidth) * 2, y: (y / innerHeight) * 2, fresh } : null;
    if (was !== !!this.steered) this.prev = null;
  }
  // pointer in css px or null
  update(dt, pointer, on = true) {
    const t = dt * 60; if (t <= 0) return;
    const st = on ? this.steered : null;
    const r = on ? (st ? { x: (st.x0 + st.x1) / 2, y: st.y } : pointer && { x: Math.min(2, Math.max(0, (pointer.x / innerWidth) * 2)), y: Math.min(2, Math.max(0, (pointer.y / innerHeight) * 2)) }) : null;
    if (r && !this.prev) this.prev = { ...r };
    const vx = r && this.prev && !st ? (r.x - this.prev.x) / t : 0, vy = r && this.prev ? (r.y - this.prev.y) / t : 0;
    if (r) this.prev = { ...r };
    const n = this.near;
    const stamping = (vx !== 0 || vy !== 0) && !!r && (!!st || (r.x > n.x0 && r.x < n.x1 && r.y > n.y0 && r.y < n.y1));
    if (!stamping && this.x0 > this.x1) { this.uniforms.uTrailOn.value = 0; return; }
    const a = this.data, G = this.grid, k = Math.pow(st ? STEER_DECAY : DECAY, t);
    let most = 0;
    for (let y = this.y0; y <= this.y1; y++) for (let i = 4 * (this.x0 + G * y), e = 4 * (this.x1 + G * y); i <= e; i += 4) {
      a[i] *= k; a[i + 1] *= k; a[i + 2] *= k;
      most = Math.max(most, a[i + 2], Math.abs(a[i]), Math.abs(a[i + 1]));
    }
    if (stamping) {
      if (st) {
        const w = (Math.abs(vy) / STEER_V) * (STEER_STEP / (4 * BRUSH * K)) * STEER_GAIN;
        for (let x = st.x0; x <= st.x1; x += STEER_STEP) this.stamp(x, st.y, 0, Math.sign(vy) * (st.fresh ? -1 : 1) * STEER_V, t, w);
      } else {
        const steps = Math.round(1 / K);
        for (let s = 1; s <= steps; s++) this.stamp(r.x - vx * t * (1 - s / steps), r.y - vy * t * (1 - s / steps), vx, vy, t, 1 / (K * steps));
      }
    } else if (most < QUIET) {
      for (let y = this.y0; y <= this.y1; y++) a.fill(0, 4 * (this.x0 + G * y), 4 * (this.x1 + G * y + 1));
      this.x0 = this.y0 = G; this.x1 = this.y1 = -1;
      this.texture.needsUpdate = true; this.uniforms.uTrailOn.value = 0;
      return;
    }
    this.uniforms.uTrailOn.value = this.x0 <= this.x1 ? 1 : 0;
    this.texture.needsUpdate = true;
  }
  stamp(px, py, vx, vy, t, weight) {
    const a = this.data, G = this.grid, s = G * BRUSH * K;
    const cx = px * 0.5 * G - s * 0.5, cy = (2 - py) * 0.5 * G + s * 0.5;
    const u = (LR / 2) * vx, d = -vy * (LR / 2);
    const f = Math.pow(Math.hypot(u, d), SPEED_EXP);
    const pu = Math.sign(u) * Math.pow(Math.abs(u), SPEED_EXP), pd = Math.sign(d) * Math.pow(Math.abs(d), SPEED_EXP), h = Math.hypot(pu, pd) || 1;
    const gx = pu / h, gy = pd / h;
    const xa = Math.max(0, Math.floor(cx - s)), xb = Math.min(G - 1, Math.ceil(cx + s)), ya = Math.max(0, Math.floor(cy - s)), yb = Math.min(G - 1, Math.ceil(cy + s));
    if (xa > xb || ya > yb) return;
    this.x0 = Math.min(this.x0, xa); this.x1 = Math.max(this.x1, xb); this.y0 = Math.min(this.y0, ya); this.y1 = Math.max(this.y1, yb);
    for (let x = xa; x <= xb; x++) for (let y = ya; y <= yb; y++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, q = dx * dx + dy * dy;
      if (q >= s * s || q <= 0) continue;
      const w = mask(dx / s, dy / s) * Math.pow(1 - Math.sqrt(q) / s, FALL_EXP) * PEAK;
      if (w <= 0) continue;
      const p = GAIN * STRENGTH * w * f * t * weight, m = 4 * (x + G * y);
      a[m] += p * -gx; a[m + 1] += p * gy; a[m + 2] = Math.min(1, a[m + 2] + p);
    }
  }
}
