// WebGL layer for the Your Studio page: silk background, falling stickers, glass 'hello' and cursor (screen-space
// refraction of the scene behind them + pointer-steered specular), halftone dark overlay, warp tunnel,
// DOM-tracked images (reveal + pixel-dissolve hover), the footer balloon word and a star-flare pass on highlights.
import * as THREE from 'three';

const SRGB2LIN = /* glsl */`
vec3 toLin(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045, c)); }`;
const NOISE = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }`;

const STREAKS = /* glsl */`
vec3 pal(float h){
  if(h<.44) return vec3(80.,228.,250.)/255.;
  if(h<.60) return vec3(100.,175.,255.)/255.;
  if(h<.72) return vec3(70.,110.,255.)/255.;
  if(h<.84) return vec3(125.,85.,255.)/255.;
  if(h<.93) return vec3(190.,95.,255.)/255.;
  return vec3(175.,238.,255.)/255.;
}
// short, thick dashes flying out of the centre (reference: ~6 px wide, about a fifth of their radius long)
vec3 streaks(vec2 frag){
  vec2 q = (frag - 0.5*uRes)/uRes.y;
  float r = length(q), a = atan(q.y, q.x), px = uRes.y/900.0;
  vec3 acc = vec3(0.);
  for(int L=0; L<6; L++){
    float N = 140.0 + float(L)*90.0;
    float dens = L < 4 ? clamp(0.42 + 0.9*uWarp, 0., 1.) : smoothstep(0.4, 0.8, uWarp);
    float id = floor((a/6.2831853 + 0.5)*N);
    for(int k=-1; k<=1; k++){
      float sid = mod(id + float(k), N);
      float h1 = h11(sid*1.37 + float(L)*91.7), h2 = h11(sid*7.13 + float(L)*13.1), h3 = h11(sid*3.71 + float(L)*47.3), h4 = h11(sid*2.17 + float(L)*5.9);
      if(h11(sid*5.9 + float(L)*3.3) > dens) continue;
      float ac = ((sid + 0.5 + (h1-0.5)*0.8)/N - 0.5)*6.2831853;
      if(cos(a-ac) < 0.) continue;
      float dperp = r*abs(sin(a-ac))*uRes.y;
      float w = (3.2 + 3.0*h2)*(0.5 + r*1.2)*(1.0 + 0.45*uWarp)*px;
      float line = 1. - smoothstep(w*0.5 - 0.7*px, w*0.5 + 0.7*px, dperp);
      if(line <= 0.) continue;
      float spd = 0.3 + 0.55*h2;
      float z1 = fract(h3 + h1*7.0 - uTT*spd)*1.5 + 0.035;
      float k0 = 0.05 + 0.07*h2;
      float rOut = k0/z1, rIn = rOut/(1.0 + (0.16 + 0.22*h4)*(1.0 + 1.8*uWarp));
      float along = smoothstep(rIn, rIn + 0.01, r)*(1. - smoothstep(rOut - 0.006, rOut, r));
      float head = 0.85 + 0.3*clamp((r - rIn)/max(rOut - rIn, 1e-4), 0., 1.);
      acc += pal(fract(h1*3.1 + h3)) * line * along * head * smoothstep(0.04 + 0.1*uWarp, 0.24 + 0.16*uWarp, r);
    }
  }
  return min(acc, vec3(1.));
}`;

const BG_FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform float uTime, uTT, uTun, uWarp, uHole, uLight, uMode;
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
  vec3 deep = uLight > .5 ? vec3(178.,208.,236.)/255. : vec3(5.,18.,70.)/255.;
  vec3 mid  = uLight > .5 ? vec3(203.,226.,246.)/255. : vec3(7.,21.,86.)/255.;
  vec3 hi   = uLight > .5 ? vec3(255.,246.,226.)/255. : vec3(9.,25.,118.)/255.;
  vec3 c = mix(deep, mid, smoothstep(0.25, 0.75, m));
  c = mix(c, hi, clamp(b*smoothstep(0.35, 0.8, m+0.15) + b2*0.35*smoothstep(0.5,0.9,m), 0., 1.));
  return c;
}
${STREAKS}
void main(){
  if(uMode < .5){
    gl_FragColor = vec4(toLin(silk(vUv)), 1.0);
  } else {
    vec2 frag = vUv*uRes;
    vec3 tun = mix(vec3(0., 8., 19.)/255., vec3(0.), smoothstep(0.0, 0.2, uWarp)) + streaks(frag);
    float rr = length((frag - 0.5*uRes)/uRes.y);
    tun *= smoothstep(uHole, uHole + 0.05, rr);
    gl_FragColor = vec4(toLin(tun), uTun);
  }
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
uniform sampler2D tH, tBg; uniform vec2 tsz, uRes; uniform float uTime, uK, uLight, uOp; uniform vec3 uL;
varying vec2 vUv;
${SRGB2LIN}
void main(){ // inflated word as glass: same refraction / tint / specular recipe as the hello, normals from the height field
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec4 s = texture2D(tH, uv);
  float a = s.g;
  if(a < 0.003) discard;
  vec2 px = 1.5/tsz;
  float hx = texture2D(tH, uv + vec2(px.x,0.)).r - texture2D(tH, uv - vec2(px.x,0.)).r;
  float hy = texture2D(tH, uv + vec2(0.,px.y)).r - texture2D(tH, uv - vec2(0.,px.y)).r;
  vec3 n = normalize(vec3(-hx*uK, hy*uK, 1.0)), e = vec3(0.0, 0.0, -1.0);
  vec2 suv = gl_FragCoord.xy/uRes; vec3 col = vec3(0.);
  vec3 rR = refract(e, n, 1.0/1.15), rG = refract(e, n, 1.0/1.18), rB = refract(e, n, 1.0/1.22);
  for(int i = 0; i < 3; i++){
    float o = (0.72 + float(i)/30.0)*0.14;
    col += vec3(texture2D(tBg, suv + rR.xy*o).r, texture2D(tBg, suv + rG.xy*o).g, texture2D(tBg, suv + rB.xy*o).b);
  }
  col /= 3.0;
  float lum = dot(col, vec3(0.2125, 0.7154, 0.0721)); col = mix(vec3(lum), col, 1.2);
  bool lt = uLight > .5;
  col *= lt ? 0.9 : 0.6; col = (col - 0.5)*(lt ? 0.9 : 0.98) + 0.5; col = max(col, 0.0);
  vec3 ta = lt ? vec3(1.0) : toLin(vec3(142., 157., 196.)/255.), tb = lt ? toLin(vec3(0., 157., 255.)/255.) : toLin(vec3(100., 195., 255.)/255.);
  vec3 tc = mix(tb, ta, vUv.y);
  float edge = clamp(1.0 - n.z, 0.0, 1.0), al = mix(lt ? 0.72 : 0.4, 1.0, edge);
  vec3 b = clamp(col, 0.0, 1.0);
  vec3 hl = mix(2.0*b*tc, 1.0 - 2.0*(1.0 - tc)*(1.0 - b), step(vec3(0.5), tc));
  col = lt ? mix(col, col*tc, al) : mix(col, hl, al);
  vec3 lv = normalize(-uL), hv = normalize(e + lv);
  col += (pow(abs(dot(n, hv)), lt ? 120.0 : 100.0) + max(0.0, dot(n, lv))*(lt ? 0.1 : 0.05))*1.2;
  col += pow(1.0 - abs(n.z), lt ? 1.0 : 3.0)*smoothstep(-0.5, 0.5, dot(n, normalize(vec3(-1., 1., -1.))))*(lt ? 0.24 : 0.72);
  gl_FragColor = vec4(col, a*(0.86 + 0.14*s.r)*uOp);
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

// ---------- glass: refraction of the half-res scene behind it, tint, pointer-steered specular, side fresnel ----------
const GLASS_VERT = /* glsl */`
varying vec3 vN; varying vec3 vEye; varying float vLY;
void main(){
  vec4 wp = modelMatrix*vec4(position, 1.0);
  gl_Position = projectionMatrix*viewMatrix*wp;
  vN = normalize((modelMatrix*vec4(normal, 0.0)).xyz);
  vEye = normalize(wp.xyz - cameraPosition);
  vLY = position.y;
}`;
const GLASS_FRAG = /* glsl */`
uniform sampler2D tBg; uniform vec2 uRes; uniform vec3 uLight, uIor, uSide;
uniform float uPow, uCA, uSat, uShin, uDiff, uFPow, uFStr, uBright, uContrast, uGamma, uSpec, uHard, uTintMix, uAMin, uAMax;
uniform vec4 uTA, uTB; uniform vec2 uYR;
varying vec3 vN; varying vec3 vEye; varying float vLY;
float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy/uRes;
  vec3 n = normalize(vN), e = normalize(vEye);
  vec3 rR = refract(e, n, 1.0/uIor.r), rG = refract(e, n, 1.0/uIor.g), rB = refract(e, n, 1.0/uIor.b);
  float jit = rnd(uv)*0.025; vec3 col = vec3(0.0);
  for(int i = 0; i < 3; i++){            // three dispersed taps per channel, each nudged a little further
    float o = (uPow + float(i)/3.0*0.1 + jit)*uCA;
    col.r += texture2D(tBg, uv + rR.xy*o).r;
    col.g += texture2D(tBg, uv + rG.xy*o).g;
    col.b += texture2D(tBg, uv + rB.xy*o).b;
  }
  col /= 3.0;
  float lum = dot(col, vec3(0.2125, 0.7154, 0.0721)); col = mix(vec3(lum), col, uSat);
  col *= uBright; col = (col - 0.5)*uContrast + 0.5; col = pow(max(col, 0.0), vec3(1.0/max(uGamma, 1e-4)));
  vec4 tc = mix(uTB, uTA, clamp((vLY - uYR.x)/max(uYR.y - uYR.x, 1e-5), 0.0, 1.0));   // vertical tint gradient
  float edge = clamp(1.0 - abs(dot(n, e)), 0.0, 1.0);
  float ta = clamp(tc.a, 0.0, 1.0)*mix(uAMax, uAMin, edge);
  vec3 beer = mix(col, col*pow(clamp(tc.rgb, 0.001, 1.0), vec3(clamp(uTintMix, 0.01, 3.0))), ta);   // light theme
  vec3 b = clamp(col, 0.0, 1.0), t = clamp(tc.rgb, 0.0, 1.0);
  vec3 hl = mix(2.0*b*t, 1.0 - 2.0*(1.0 - t)*(1.0 - b), step(vec3(0.5), t));                      // dark theme
  col = mix(beer, mix(col, hl, clamp(uTintMix, 0.0, 1.0)*ta), uHard);
  vec3 lv = normalize(-uLight), hv = normalize(e + lv);
  col += (pow(abs(dot(n, hv)), uShin) + max(0.0, dot(n, lv))*uDiff)*uSpec;
  col += pow(1.0 - abs(dot(e, n)), uFPow)*smoothstep(-0.5, 0.5, dot(n, normalize(uSide)))*uFStr;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
const GLASS_THEME = {
  dark: { uShin: 100, uDiff: 0.05, uFPow: 3, uFStr: 0.72, uBright: 0.6, uContrast: 0.98, uAMin: 1, uAMax: 0.4, uHard: 1 },
  light: { uShin: 120, uDiff: 0.1, uFPow: 1, uFStr: 0.24, uBright: 0.9, uContrast: 0.9, uAMin: 1, uAMax: 0.5, uHard: 0 }, // reference constants .78/.92, lifted to match its clearer captures
};
function glassMaterial(tint) { // tint: { light: [A, B], dark: [A, B] }
  const u = {
    tBg: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uLight: { value: new THREE.Vector3(4, 9, 0.5) },
    uIor: { value: new THREE.Vector3(1.15, 1.18, 1.22) }, uSide: { value: new THREE.Vector3(-1, 1, -1) },
    uPow: { value: 0.72 }, uCA: { value: 0.14 }, uSat: { value: 1.2 }, uGamma: { value: 1 }, uSpec: { value: 1.2 }, uTintMix: { value: 1 },
    uTA: { value: new THREE.Vector4(1, 1, 1, 1) }, uTB: { value: new THREE.Vector4(1, 1, 1, 1) }, uYR: { value: new THREE.Vector2(0, 1) },
  };
  for (const k of Object.keys(GLASS_THEME.dark)) u[k] = { value: GLASS_THEME.dark[k] };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, toneMapped: false });
  const c = new THREE.Color();
  m.userData.setTheme = (light) => {
    const p = light ? GLASS_THEME.light : GLASS_THEME.dark; for (const k in p) u[k].value = p[k];
    const [a, b] = light ? tint.light : tint.dark;
    c.set(a); u.uTA.value.set(c.r, c.g, c.b, 1); c.set(b); u.uTB.value.set(c.r, c.g, c.b, 1);
  };
  m.userData.setTheme(false);
  return m;
}


// warp cursor: flat azure body that carries the tunnel's streak field (reference: accent #009dff, stripes #009dff/#64c3ff)
const WARP_VERT = /* glsl */`
varying vec3 vN; varying vec3 vEye;
void main(){ vec4 wp = modelMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*viewMatrix*wp;
  vN = normalize((modelMatrix*vec4(normal, 0.0)).xyz); vEye = normalize(wp.xyz - cameraPosition); }`;
const WARP_FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform float uTT, uWarp, uDen, uLight;
varying vec3 vN; varying vec3 vEye;
${NOISE}
${SRGB2LIN}
${STREAKS}
void main(){
  vec3 n = normalize(vN), e = normalize(vEye);
  vec3 base = uLight > .5 ? vec3(74., 150., 240.)/255. : vec3(29., 135., 213.)/255.;
  vec3 st = streaks(gl_FragCoord.xy);
  float l = dot(st, vec3(.33));
  vec3 c = base*(0.8 + 0.2*abs(n.z)) + mix(vec3(100., 195., 255.)/255., vec3(190., 235., 255.)/255., clamp(l, 0., 1.))*l*uDen;
  c += vec3(150., 160., 248.)/255.*pow(1. - abs(dot(n, e)), 4.)*0.6;
  gl_FragColor = vec4(toLin(min(c, vec3(1.))), 1.0);
  #include <colorspace_fragment>
}`;

// ---------- star flare: one point per 8x8 tile, placed on the luminance centroid of its highlights ----------
const FLARE_VERT = /* glsl */`
uniform sampler2D tSrc; uniform float uTh, uHot, uGate, uLen, uScale;
varying float vW; varying float vE;
float hi(vec3 c){
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  if(l <= uTh) return 0.0;
  float m = pow(smoothstep(uTh, 1.0, l), uHot);
  return m*clamp((m - uGate)/max(1.0 - uGate, 1e-5), 0.0, 1.0);
}
void main(){
  ivec2 sz = textureSize(tSrc, 0); int cols = (sz.x + 7)/8;
  ivec2 o = ivec2(gl_VertexID % cols, gl_VertexID / cols)*8;
  vec2 mom = vec2(0.0); float en = 0.0;
  for(int y = 0; y < 8; y += 2) for(int x = 0; x < 8; x += 2){
    ivec2 p = o + ivec2(x, y);
    if(p.x >= sz.x || p.y >= sz.y) continue;
    float w = 4.0*hi(textureLod(tSrc, (vec2(p) + 1.0)/vec2(sz), 0.0).rgb);
    mom += (vec2(x, y) + 1.0)*w; en += w;
  }
  vW = 0.0; vE = 0.0;
  if(en <= 0.0){ gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 1.0; return; }
  vec2 c = vec2(o) + mom/en; float hw = 2.75 + 1.1*sqrt(en);
  gl_Position = vec4(c*2.0/vec2(sz) - 1.0, 0.0, 1.0);
  gl_PointSize = 2.0*uLen*uScale;
  vW = uLen/hw; vE = en/hw;
}`;
const FLARE_FRAG = /* glsl */`
uniform float uInt; uniform vec3 uTail;
varying float vW; varying float vE;
void main(){
  vec2 p = abs(gl_PointCoord*2.0 - 1.0);
  float da = min(p.x, abs(0.5*p.x - 0.8660254*p.y));     // six rays: vertical and +-30 degrees
  float t = length(p), fo = 1.0/(1.0 + 2.64*t), d = da*vW;
  float s = vE*uInt*0.22*exp2(-6.0*d*d)*fo*fo*(1.0 - smoothstep(0.72, 1.0, t));
  gl_FragColor = vec4(mix(vec3(1.0), uTail, sqrt(min(t*1.5, 1.0)))*s, 1.0);
}`;
const COMP_FRAG = /* glsl */`
uniform sampler2D tBase, tFlare; uniform float uFl; varying vec2 vUv;
void main(){
  gl_FragColor = vec4(texture2D(tBase, vUv).rgb + texture2D(tFlare, vUv).rgb*uFl, 1.0);
  #include <colorspace_fragment>
}`;
const COPY_FRAG = /* glsl */`uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tSrc, vUv); }`;
const DOTS_FRAG = /* glsl */`
uniform vec3 uColor; uniform float uA, uCell;
void main(){ // halftone dark overlay: dot radius follows the amount, 4 px cells
  vec2 cell = fract(gl_FragCoord.xy/uCell);
  float r = 0.9*clamp(uA, 0.0, 1.0), d = distance(cell, vec2(0.5)), aa = fwidth(d)*1.5;
  gl_FragColor = vec4(uColor, smoothstep(r, r - aa, d));
  #include <colorspace_fragment>
}`;

const K_UNIT = (W) => W / (48 * Math.tan(THREE.MathUtils.degToRad(W >= 1024 ? 30 : 19))); // px per scene unit (camera 24 units away)
const K_REF = K_UNIT(1440);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function createScene({ canvas, scroller, helloData, stickerUrls, imgEls, footerEl, stkEl, words, onProgress }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(DPR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;

  let W = innerWidth, H = innerHeight, K = K_UNIT(W), small = W < 1024;
  const camP = new THREE.PerspectiveCamera(40, W / H, 10, 50000); // hero/footer: intro dolly, dark dolly, pointer parallax
  const camW = new THREE.PerspectiveCamera(40, W / H, 10, 50000); // warp section: fixed, 1 unit = 1 px at z = 0
  const camO = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -100, 100);
  const sceneBG = new THREE.Scene(), sceneStk = new THREE.Scene(), sceneG1 = new THREE.Scene(), sceneG2 = new THREE.Scene(), sceneImg = new THREE.Scene();
  const fsq = (mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return s; };

  const rtOpt = { type: THREE.HalfFloatType, depthBuffer: true, samples: 4 };
  const rtBase = new THREE.WebGLRenderTarget(1, 1, rtOpt);
  const rtHalf = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const rtFlare = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });

  // background quads: silk (mode 0) and tunnel (mode 1)
  const bgU = { uRes: { value: new THREE.Vector2(W, H) }, uTime: { value: 0 }, uTT: { value: 0 }, uTun: { value: 0 }, uWarp: { value: 0 }, uHole: { value: 0 }, uLight: { value: 0 }, uMode: { value: 0 } };
  const bgMat = new THREE.ShaderMaterial({ uniforms: bgU, vertexShader: VERT_FS, fragmentShader: BG_FRAG, depthTest: false, depthWrite: false });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bgMat); bg.frustumCulled = false; sceneBG.add(bg);
  const tunMat = bgMat.clone(); tunMat.uniforms = { ...bgU, uMode: { value: 1 } }; tunMat.transparent = true;
  const sceneTun = fsq(tunMat);
  const dotsU = { uColor: { value: new THREE.Color(0x0f1111) }, uA: { value: 0 }, uCell: { value: 4 * DPR } };
  const sceneDots = fsq(new THREE.ShaderMaterial({ uniforms: dotsU, vertexShader: VERT_FS, fragmentShader: DOTS_FRAG, transparent: true, depthTest: false, depthWrite: false }));
  const copyU = { tSrc: { value: null } };
  const sceneCopy = fsq(new THREE.ShaderMaterial({ uniforms: copyU, vertexShader: VERT_FS, fragmentShader: COPY_FRAG, depthTest: false, depthWrite: false }));
  const compU = { tBase: { value: rtBase.texture }, tFlare: { value: rtFlare.texture }, uFl: { value: 0 } };
  const sceneComp = fsq(new THREE.ShaderMaterial({ uniforms: compU, vertexShader: VERT_FS, fragmentShader: COMP_FRAG, depthTest: false, depthWrite: false }));
  const flU = { tSrc: { value: rtBase.texture }, uTh: { value: 0.98 }, uHot: { value: 2 }, uGate: { value: 0.08 }, uLen: { value: 72 }, uScale: { value: 0.5 }, uInt: { value: 0.7 }, uTail: { value: new THREE.Color(0x1600ff) } };
  const flGeo = new THREE.BufferGeometry(); let flCount = 0;
  const flPts = new THREE.Points(flGeo, new THREE.ShaderMaterial({ uniforms: flU, vertexShader: FLARE_VERT, fragmentShader: FLARE_FRAG, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true }));
  flPts.frustumCulled = false; const sceneFlare = new THREE.Scene(); sceneFlare.add(flPts);

  const loader = new THREE.TextureLoader(); let pending = 0, done = 0;
  const load = (url, cb) => { pending++; return loader.load(url, (t) => { done++; cb && cb(t); onProgress && onProgress(done / pending); }, undefined, () => { done++; onProgress && onProgress(done / pending); }); };
  const srgb = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // ---------- hello: one constant-radius tube through a hand-drawn cursive centre-line ----------
  const helloTint = { light: ['#009dff', '#ffffff'], dark: ['#64c3ff', '#8e9dc4'] };
  const helloMat = glassMaterial(helloTint);
  const hp = helloData.pts, hz = 22 / 24; // path is in screen px of the 1440x900 rest view, seen at depth 2 units
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  for (const [x, y] of hp) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
  const pcx = (bx0 + bx1) / 2, pcy = (by0 + by1) / 2; // pivot = centre of the word
  const toU = (v) => v / K_REF * hz;                   // reference screen px -> scene units at depth 2
  const curve = new THREE.CatmullRomCurve3(hp.map(([x, y, z]) => new THREE.Vector3(toU(x - pcx), -toU(y - pcy), toU(z))), false, 'centripetal', 0.5);
  const rU = toU(helloData.r);
  const tubeGeo = new THREE.TubeGeometry(curve, Math.min(1400, hp.length * 2), rU, 40, false);
  const hello = new THREE.Group(), helloSpin = new THREE.Group(), helloMesh = new THREE.Group();
  helloMesh.add(new THREE.Mesh(tubeGeo, helloMat));
  for (const t of [0, 1]) {                            // round caps
    const cap = new THREE.Mesh(new THREE.SphereGeometry(rU, 40, 24), helloMat); cap.position.copy(curve.getPointAt(t)); helloMesh.add(cap);
  }
  tubeGeo.computeBoundingBox(); helloMat.uniforms.uYR.value.set(tubeGeo.boundingBox.min.y, tubeGeo.boundingBox.max.y);
  helloSpin.add(helloMesh); hello.add(helloSpin); sceneG1.add(hello);
  helloSpin.rotation.y = THREE.MathUtils.degToRad(240); // spins in to 4 degrees once the page is ready

  // ---------- 3D cursor (glass) ----------
  // pointer arrow with filleted corners (proportions read off the reference capture: tip, wing, notch, tail)
  const arrow = [[0, 0], [1, -0.39], [0.58, -0.6], [0.41, -0.98]], fr = [0.045, 0.02, 0.03, 0.04];
  const sh = new THREE.Shape();
  arrow.forEach((p, i) => {
    const a = arrow[(i + 3) % 4], c = arrow[(i + 1) % 4], r = fr[i];
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), dc = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const p0 = [p[0] + (a[0] - p[0]) / da * r, p[1] + (a[1] - p[1]) / da * r], p1 = [p[0] + (c[0] - p[0]) / dc * r, p[1] + (c[1] - p[1]) / dc * r];
    if (i === 0) sh.moveTo(p0[0], p0[1]); else sh.lineTo(p0[0], p0[1]);
    sh.quadraticCurveTo(p[0], p[1], p1[0], p1[1]);
  });
  sh.closePath();
  const cg = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 10, curveSegments: 10 });
  cg.translate(-0.47, 0.47, -0.05); cg.computeVertexNormals(); cg.computeBoundingBox();
  const curMat = glassMaterial({ light: ['#009dff', '#009dff'], dark: ['#64c3ff', '#64c3ff'] });
  curMat.uniforms.uYR.value.set(cg.boundingBox.min.y, cg.boundingBox.max.y);
  const warpU = { uRes: bgU.uRes, uTT: bgU.uTT, uWarp: bgU.uWarp, uDen: { value: 0.6 }, uLight: bgU.uLight };
  const warpMat = new THREE.ShaderMaterial({ uniforms: warpU, vertexShader: WARP_VERT, fragmentShader: WARP_FRAG, toneMapped: false });
  const cursorA = new THREE.Mesh(cg, curMat), cursorB = new THREE.Mesh(cg, warpMat); sceneG2.add(cursorB);
  // hero cursor: spins two turns about an axis tilted 45 degrees as the hero scrolls away (reference: tilt [0,0,45], after [0,720,0])
  const curTilt = new THREE.Group(), curSpin = new THREE.Group(), curUn = new THREE.Group();
  curTilt.rotation.z = Math.PI / 4; curUn.rotation.z = -Math.PI / 4; curTilt.add(curSpin); curSpin.add(curUn); curUn.add(cursorA); sceneG1.add(curTilt);
  const glint = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.4), toneMapped: false })); sceneG2.add(glint);

  // ---------- balloon ----------
  let balloon = null;
  const makeBalloon = () => {
    const bt = balloonTexture(words);
    const u = { tH: { value: bt.tex }, tsz: { value: new THREE.Vector2(bt.W, bt.H) }, uTime: { value: 0 }, uK: { value: bt.R * 0.9 }, uLight: { value: 0 }, uOp: { value: 1 }, tBg: { value: rtHalf.texture }, uRes: helloMat.uniforms.uRes, uL: helloMat.uniforms.uLight };
    balloon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT_UV, fragmentShader: BAL_FRAG, transparent: true, depthWrite: false }));
    balloon.userData.aspect = bt.H / bt.W; sceneG1.add(balloon);
  };

  // ---------- stickers: a steady rain of 12 plus a burst of 12 on every click (units: see K_UNIT) ----------
  const ST = { n: 12, spawnW: 32, clickW: 24, spawnH: 24, clickH: 24, posY: 24, fall: 48, zDepth: 4, zOff: -6, wind: 1.8, windF: 0.3, scale: 1.4, rot: 0.8, fallS: 1.8 };
  const stAsp = stickerUrls.map(() => 1);
  const stMats = stickerUrls.map((u, i) => new THREE.MeshBasicMaterial({ map: srgb(load(u, (t) => { stAsp[i] = t.image.width / t.image.height; })), transparent: true, alphaTest: 0.01, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  const stGeo = new THREE.PlaneGeometry(2, 2), NT = stMats.length;
  let parts = [], stT = 0, lastEmit = 0;
  const newPart = (tex, one) => { const m = new THREE.Mesh(stGeo, stMats[tex]); m.visible = false; sceneStk.add(m); return { m, tex, one, started: true, dead: false, emitAt: 0, ox: 0, oy: 0, oz: 0 }; };
  function spawnPart(p, click) {
    const q = Math.min(0.5 * Math.max(click ? ST.clickH : ST.spawnH, 0), 8);
    const r = click ? ST.posY + (2 * Math.random() - 1) * q : ST.posY + Math.random() * ST.spawnH;
    p.x = p.ox + (Math.random() - 0.5) * (click ? ST.clickW : ST.spawnW); p.y = p.oy + r; p.z = p.oz + (Math.random() - 0.5) * ST.zDepth + ST.zOff;
    p.sy = p.y; p.fs = ST.fallS * (0.6 + 0.8 * Math.random()); p.rotZ = Math.random() * Math.PI * 2; p.rs = (Math.random() - 0.5) * ST.rot * 2;
    p.wp = Math.random() * Math.PI * 2; p.wa = 0.3 + Math.random() * ST.wind; p.dead = false; p.started = true; p.emitAt = 0;
  }
  shuffle([...Array(NT).keys()]).forEach((tex) => { const p = newPart(tex, false); spawnPart(p, false); parts.push(p); });
  const freeTex = () => { const used = new Set(parts.filter((p) => !p.one && !p.dead && p.started).map((p) => p.tex)); const f = [...Array(NT).keys()].filter((i) => !used.has(i)); return f.length ? f[(Math.random() * f.length) | 0] : (Math.random() * NT) | 0; };
  function burst(wx, wy) {
    let t = 0.05 * Math.random();
    for (const tex of shuffle([...Array(NT).keys()])) { const p = newPart(tex, true); p.started = false; p.emitAt = stT + t; t += 0.04 + 0.04 * Math.random(); p.ox = wx; p.oy = wy - ST.posY; parts.push(p); }
    const ones = parts.filter((p) => p.one && !p.dead);
    if (ones.length > 384) { ones.sort((a, b) => b.emitAt - a.emitAt); for (const p of ones.slice(384)) { p.dead = true; sceneStk.remove(p.m); } parts = parts.filter((p) => !p.one || !p.dead); }
  }
  function updateStickers(dt, run) {
    if (run) stT += dt;
    let prune = false;
    for (const p of parts) {
      if (run) {
        if (!p.started) { if (stT >= p.emitAt) spawnPart(p, true); else { p.m.visible = false; continue; } }
        if (p.dead) { p.m.visible = false; prune = true; continue; }
        p.y -= p.fs * dt; p.x += Math.sin(stT * ST.windF + p.wp) * p.wa * dt; p.rotZ += p.rs * dt;
        if (p.y < p.sy - ST.fall) {
          if (p.one) { p.dead = true; p.m.visible = false; sceneStk.remove(p.m); prune = true; continue; }
          p.tex = freeTex(); p.m.material = stMats[p.tex]; p.emitAt = Math.max(lastEmit, stT) + 0.04 + 0.04 * Math.random(); lastEmit = p.emitAt; p.started = false; p.m.visible = false; continue;
        }
      }
      if (!p.started || p.dead) continue;
      const c = clamp((p.sy - p.y) / ST.fall, 0, 1); let e = 1;
      if (c < 0.05) e = c / 0.05; else if (c > 0.9) e = (1 - c) / 0.1;
      const s = ST.scale * clamp(e, 0, 1) * K;
      p.m.visible = s > 0.01; p.m.position.set(p.x * K, p.y * K, p.z * K); p.m.rotation.set(0, 0, p.rotZ); p.m.scale.set(s * stAsp[p.tex], s, 1);
    }
    if (prune) parts = parts.filter((p) => !(p.one && p.dead));
  }

  // ---------- DOM-tracked images ----------
  const imgs = imgEls.map((el) => {
    const t2u = el.dataset.tex2;
    const u = { t1: { value: srgb(load(el.dataset.tex)) }, t2: { value: t2u ? srgb(load(t2u)) : null }, hasT2: { value: t2u ? 1 : 0 }, rv: { value: 0 }, hv: { value: 0 }, sz: { value: new THREE.Vector2(1, 1) } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT_UV, fragmentShader: IMG_FRAG }));
    sceneImg.add(m);
    const card = el.closest('a') || el;
    return { el, m, u, card, rvT: 0, rv: 0, hv: 0, hvT: 0, seen: false };
  });

  // ---------- input ----------
  const mouse = { x: W / 2, y: H / 2, nx: 0, ny: 0, in: false };
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = e.pointerType === 'mouse' || e.pointerType === 'pen';
    mouse.nx = e.clientX / W - 0.5; mouse.ny = e.clientY / H - 0.5;
  });
  document.addEventListener('pointerleave', () => { mouse.in = false; });
  // click (short press, no drag, no text selection) -> sticker burst at that point on the z = 0 plane
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  let press = null, solid = false;
  addEventListener('pointerdown', (e) => { if (e.isPrimary && (e.pointerType === 'touch' || e.button === 0)) press = { id: e.pointerId, t: e.pointerType, x: e.clientX, y: e.clientY, at: performance.now(), off: false }; }, { capture: true, passive: true });
  addEventListener('pointermove', (e) => { if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > (press.t === 'touch' ? 10 : 4)) press.off = true; }, { capture: true, passive: true });
  addEventListener('pointerup', (e) => {
    const p = press; press = null;
    if (!p || p.off || e.pointerId !== p.id || performance.now() - p.at > 600 || solid) return;
    const sel = getSelection(); if (sel && !sel.isCollapsed && sel.toString().trim()) return;
    ndc.set(e.clientX / W * 2 - 1, -(e.clientY / H * 2 - 1)); ray.setFromCamera(ndc, camP);
    if (ray.ray.intersectPlane(plane, hit)) burst(hit.x / K, hit.y / K);
  }, { capture: true, passive: true });
  addEventListener('pointercancel', () => { press = null; }, { capture: true, passive: true });

  // ---------- layout ----------
  let offs = { stk: 0, foot: 0 };
  function measure() {
    const st = scroller.scrollTop;
    offs.stk = stkEl.getBoundingClientRect().top + st; offs.foot = footerEl.getBoundingClientRect().top + st;
  }
  function resize() {
    W = innerWidth; H = innerHeight; K = K_UNIT(W); small = W < 1024; renderer.setSize(W, H, false);
    const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(small ? 19 : 30)) / (W / H)));
    for (const c of [camP, camW]) { c.fov = vfov; c.aspect = W / H; c.near = 10; c.far = K * 200; c.updateProjectionMatrix(); }
    camW.position.set(0, 0, 24 * K); camW.lookAt(0, 0, 0);
    camO.left = -W / 2; camO.right = W / 2; camO.top = H / 2; camO.bottom = -H / 2; camO.updateProjectionMatrix();
    const bw = Math.floor(W * DPR), bh = Math.floor(H * DPR);
    bgU.uRes.value.set(bw, bh); rtBase.setSize(bw, bh); rtHalf.setSize(Math.floor(bw * 0.5), Math.floor(bh * 0.5)); rtFlare.setSize(Math.floor(bw * 0.5), Math.floor(bh * 0.5));
    for (const m of [helloMat, curMat]) m.uniforms.uRes.value.set(bw, bh);
    flCount = Math.ceil(bw / 8) * Math.ceil(bh / 8);
    flGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(flCount * 3), 3)); flGeo.setDrawRange(0, flCount);
    flU.uLen.value = 12 * 8 * (W / 1920) * (small ? 2 : 1);
    measure();
  }
  addEventListener('resize', resize); resize();

  const state = { dark: 0, light: 0, lightT: 0, tt: 0, lastScroll: 0, vel: 0, ready: false, readyT: 0, la: Math.atan2(9, 4), par: new THREE.Vector2(), look: new THREE.Vector2() };
  const blit = () => { copyU.tSrc.value = rtBase.texture; renderer.setRenderTarget(rtHalf); renderer.render(sceneCopy, camO); renderer.setRenderTarget(rtBase); };
  let last = performance.now(), t0 = last;
  function frame(now) {
    const rdt = Math.min(0.25, (now - last) / 1000), dt = Math.min(0.1, rdt); last = now; const t = (now - t0) / 1000;
    const y = scroller.scrollTop, vh = H, u = (y - offs.stk) / vh;
    state.vel = lerp(state.vel, (y - state.lastScroll) / Math.max(dt, 1e-3), 0.1); state.lastScroll = y;
    state.light = lerp(state.light, state.lightT, 1 - Math.exp(-dt * 6));
    const light = state.light > 0.5;

    // dark amount: halftone overlay grows as the hero scrolls away, clears again before the footer
    const dark = clamp(y / (0.75 * vh), 0, 1) * clamp((7.35 - u) / 0.25, 0, 1);
    state.dark = dark;
    if (!solid && dark >= 0.9) solid = true; else if (solid && dark <= 0.82) solid = false;
    const tun = sstep(0.1, 0.38, u) * (1 - sstep(6.82, 7.0, u));
    state.tt += dt * (0.09 + Math.min(Math.abs(state.vel) / vh, 3) * 0.12);
    bgU.uTime.value = t; bgU.uTT.value = state.tt; bgU.uTun.value = tun;
    bgU.uWarp.value = sstep(0.3, 2.4, u) * 0.55 + sstep(4.3, 6.0, u) * 0.15 + sstep(5.95, 6.6, u) * 0.3;
    bgU.uHole.value = sstep(5.45, 5.85, u) * (1 - sstep(5.95, 6.2, u)) * 0.11;
    bgU.uLight.value = light ? 1 : 0;
    dotsU.uA.value = dark; dotsU.uColor.value.set(light ? 0xfbfaf4 : 0x0f1111);

    // camera: dolly in after load, back out with the dark overlay, lagging pointer parallax
    if (state.ready) state.readyT = Math.min(1, state.readyT + dt / 1.2);
    const sCam = lerp(24, 32, dark);
    camP.position.z = lerp(sCam + 8, sCam, easeOutCubic(state.readyT)) * K;
    const pin = mouse.in && !small;
    const px = pin ? (0.5 - mouse.x / W) * 2 * 1.4 : 0, py = pin ? (0.5 - (1 - mouse.y / H)) * 2 * 1.4 * 0.6 : 0;
    const lag = pin ? 0.18 : 0.05;
    state.par.x = lerp(state.par.x, px, lag); state.par.y = lerp(state.par.y, py, lag);
    state.look.x = lerp(state.look.x, -px * 0.12, lag); state.look.y = lerp(state.look.y, -py * 0.12, lag);
    camP.position.x = state.par.x * K; camP.position.y = state.par.y * K; camP.lookAt(state.look.x * K, state.look.y * K, 0);
    camP.updateMatrixWorld();

    // specular light swings toward the side opposite the pointer
    let la = Math.atan2(9, 4);
    if (pin) {
      ndc.set(mouse.x / W * 2 - 1, -(mouse.y / H * 2 - 1)); ray.setFromCamera(ndc, camP);
      if (ray.ray.intersectPlane(plane, hit) && hit.lengthSq() > 1e-6 * K * K) la = Math.atan2(-hit.y, -hit.x); else la = state.la;
    }
    state.la += wrapA(la - state.la) * (1 - Math.exp(-6 * dt));
    for (const m of [helloMat, curMat]) { m.uniforms.uLight.value.set(Math.hypot(4, 9) * Math.cos(state.la), Math.hypot(4, 9) * Math.sin(state.la), 0.5); m.userData.setTheme(light); }

    // hello: centred in the hero, rides up at 0.72x scroll, floats, spins in then turns edge-on as it leaves
    const hk = (small ? 19 / 22 : 1) * K;
    hello.visible = y < vh * 1.3 && dark < 0.985;
    {
      const vis = vh * (camP.position.z - 2 * K) / (24 * K);             // viewport height (world px) at the word's depth
      const fl = state.ready ? 0.18 * Math.sin(1.2 * t) + 0.06 * Math.sin(0.6 * t) : 0;
      hello.position.set((pcx - 720) / K_REF * hz * K, (450 - pcy) / K_REF * hz * hk + 0.72 * y * vis / vh + fl * K, 2 * K);
      helloMesh.scale.setScalar(hk);
      const after = clamp(y / vh, 0, 1), tgt = THREE.MathUtils.degToRad(lerp(4, 90, after));
      if (state.ready) helloSpin.rotation.y += (tgt - helloSpin.rotation.y) * (1 - Math.exp(-6 * dt));
    }

    // cursor
    let cv = true, cx, cy, cz = 0, cs = small ? 82 : 132, rotX = -0.45, rotY = 0.5, rotZ = 0, warp = false;
    const Dw = 24 * K;
    const Sin = Math.exp(14 * Math.max(0, u + 0.4) ** 2), Sout = Math.exp(31.6 * Math.max(0, 7.3 - u) ** 2);
    if (y < vh * 1.4) {
      cv = dark < 0.985;
      const visC = vh * (camP.position.z + 3 * K) / (24 * K), fl = state.ready ? 0.18 * Math.sin(1.2 * t + 1.3) + 0.06 * Math.sin(0.6 * t) : 0;
      curTilt.position.set((small ? 6.6 : 11.6) * K, (small ? -5.6 : -4.2) * K + 0.72 * y * visC / vh + fl * K, -3 * K);
      cursorA.scale.setScalar((small ? 0.8 : 1) * 2.49 * K);
      const tgt = clamp(y / vh, 0, 1) * Math.PI * 4;
      curSpin.rotation.y += (tgt - curSpin.rotation.y) * (1 - Math.exp(-6 * dt));
    } else if (u < 0.35 && u > -0.9) {
      warp = true; const S = Sin; cv = S < 70; cs = small ? 58 : 92;
      const g = Math.min(1, (S - 1) / 12); cx = lerp(0, -0.12 * W, g) / S; cy = lerp(-0.06 * H, 0.12 * H, g) / S; cz = Dw * (1 - 1 / S);
      rotX = -0.3 + (S - 1) * 0.01; rotY = 0.35 - Math.min(S, 20) * 0.02; rotZ = 0.1;
    } else if (u > 6.75) {
      warp = true; const S = Sout; cv = S < 70; cs = small ? 70 : 96;
      const anchorY = H / 2 - (7.77 - u) * vh, f = sstep(6.95, 7.3, u);
      cx = lerp(-W * 0.2, 0, f) / S; cy = lerp(-H * 0.02, anchorY, f) / S; cz = Dw * (1 - 1 / S);
      rotX = lerp(-0.25, -0.35, f); rotY = lerp(0.25, 0.45, f); rotZ = lerp(0.15, 0, f);
      if (u > 7.3) { cy += Math.sin(t * 1.3) * 4; rotY += Math.sin(t * 0.8) * 0.08; }
    } else cv = false;
    cursorA.visible = cv && !warp; cursorB.visible = cv && warp; curTilt.visible = cursorA.visible;
    warpU.uDen.value = u > 3 ? 0.55 + 0.45 * sstep(6.75, 7.05, u) * (1 - sstep(7.2, 7.4, u)) : 0.35;
    glint.visible = cursorB.visible && u > 7.25;
    const cur = cursorB;
    if (cv && warp) { cur.position.set(cx, cy, cz); cur.scale.setScalar(cs); cur.rotation.set(rotX, rotY, rotZ); cur.updateMatrixWorld(); }
    if (glint.visible) { glint.position.set(-0.42, 0.42, 0.2).applyMatrix4(cursorB.matrixWorld); glint.scale.setScalar(2.2 + 0.8 * Math.sin(t * 2.5)); }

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
        balloon.material.uniforms.uTime.value = t; balloon.material.uniforms.uLight.value = light ? 1 : 0;
      }
    }

    // stickers (frozen while the overlay is opaque)
    if (!state.frz && dark >= 0.985) state.frz = true; else if (state.frz && dark <= 0.965) state.frz = false;
    updateStickers(dt, !state.frz);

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

    // ---- render: scene behind glass -> glass -> overlay -> tunnel -> warp glass -> images -> flare -> screen
    renderer.setRenderTarget(rtBase); renderer.setClearColor(0x000000, 1); renderer.clear();
    renderer.render(sceneBG, camO); renderer.render(sceneStk, camP);
    const g1 = hello.visible || cursorA.visible || (balloon && balloon.visible);
    if (g1) { blit(); helloMat.uniforms.tBg.value = rtHalf.texture; curMat.uniforms.tBg.value = rtHalf.texture; renderer.clearDepth(); renderer.render(sceneG1, camP); }
    if (dark > 0.001) renderer.render(sceneDots, camO);
    if (tun > 0.001) renderer.render(sceneTun, camO);
    if (cursorB.visible) { renderer.clearDepth(); renderer.render(sceneG2, camW); }
    renderer.render(sceneImg, camO);
    const flareOn = y < vh || y > offs.foot - vh;
    if (flareOn) {
      flU.uTail.value.set(light ? 0xffa300 : 0x1600ff);
      renderer.setRenderTarget(rtFlare); renderer.clear(); renderer.render(sceneFlare, camO);
    }
    compU.uFl.value = flareOn ? 1 : 0;
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(sceneComp, camO);
    requestAnimationFrame(frame);
  }

  return {
    start() { measure(); requestAnimationFrame(frame); },
    ready() { state.ready = true; },
    measure, makeBalloon,
    setLight(on) { state.lightT = on ? 1 : 0; },
    get dark() { return state.dark; },
    pendingCount: () => [done, pending],
    debug: () => ({ parts: parts.length, vis: parts.filter((p) => p.m.visible).length, K, cam: camP.position.toArray().map((v) => Math.round(v)), dark: state.dark, rotY: helloSpin.rotation.y }),
  };
}
