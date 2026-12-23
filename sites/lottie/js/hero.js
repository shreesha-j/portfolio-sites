/* Hero gallery: WebGL liquid wipe between images (new image rises from the bottom with a wavy,
   smeared leading edge). Intro: blurred first image → sharp. Autoplay every 2.5 s; hovering a
   thumbnail jumps to that image. Timing measured on the reference: sweep ≈1.7 s, f = 1-(1-t)^1.6. */
const N = 9, SWEEP = 1.7, EVERY = 2.5, FIRST_WAIT = 4.5;
const cv = document.getElementById('gal');
const gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
const thumbs = [...document.querySelectorAll('.thumbs .th')];

const VS = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const FS = `precision highp float; varying vec2 v;
uniform sampler2D A, B; uniform vec2 res, ia, ib; uniform float prog, time, seed;
vec2 cover(vec2 uv, vec2 img){ float r = res.x/res.y, ir = img.x/img.y; vec2 s = r > ir ? vec2(1., ir/r) : vec2(r/ir, 1.); return (uv-.5)*s+.5; }
float h(float n){ return fract(sin(n)*43758.5453); }
float noise(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h(i+seed), h(i+1.+seed), f); }
void main(){
  vec2 uv = v; float y = uv.y;                       // 0 = bottom
  float w = .16;                                       // wave height of the leading edge
  float n = noise(uv.x*3.1 + time*.35)*.62 + noise(uv.x*7.3 - time*.5 + 9.)*.38;
  float edge = prog*(1.+w*1.6) - w*.8 + (n-.5)*w;      // per-column front
  float band = .22;                                    // smear zone below the front
  float d = edge - y;                                  // >0 : new image
  vec2 ua = uv, ub = uv;
  if (d > 0.) {
    float k = clamp(d/band, 0., 1.);                   // 0 at the front, 1 deep inside
    float pull = (1.-k)*(1.-k)*band*.75;               // stretch pixels up toward the front
    ub.y = y - pull; ub.x += (1.-k)*(n-.5)*.03;
  } else {
    float k = clamp(-d/.08, 0., 1.);
    ua.y = y + (1.-k)*.025;                            // old image drags a little ahead of the front
  }
  vec3 ca = texture2D(A, cover(ua, ia)).rgb, cb = texture2D(B, cover(ub, ib)).rgb;
  float m = smoothstep(-.002, .002, d);
  float gloss = (1.-smoothstep(0., .035, abs(d))) * step(0., d) * .08;  // thin wet highlight at the front
  gl_FragColor = vec4(mix(ca, cb, m) + gloss, 1.);
}`;
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
const U = {}; ['A', 'B', 'res', 'ia', 'ib', 'prog', 'time', 'seed'].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

const tex = (src) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); return { t, w: src.width, h: src.height }; };
const load = (u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });

let T = [], blur = null, from = null, to = null, cur = 0, t0 = -1, next = Infinity, ready = false;
const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d); gl.viewport(0, 0, cv.width, cv.height); };
size(); addEventListener('resize', size);

const go = (i, now) => {
  if (!ready || i === cur && t0 < 0) return;
  from = t0 >= 0 && (now - t0) / 1000 / SWEEP > .5 ? to : (t0 >= 0 ? from : T[cur]);
  cur = i; to = T[i]; t0 = now; gl.uniform1f(U.seed, Math.random() * 50);
  thumbs.forEach((b, k) => b.classList.toggle('on', k === i));
};
thumbs.forEach((b, i) => b.addEventListener('pointerenter', () => { go(i, performance.now()); next = performance.now() + 2000; }));

(async () => {
  const first = await load('assets/img/hero-1.jpg');
  // intro: blurred placeholder of the first image
  const c = document.createElement('canvas'); c.width = 480; c.height = 300; const g = c.getContext('2d');
  g.filter = 'blur(14px)'; g.drawImage(first, -30, -30, 540, 360); blur = tex(c);
  T[0] = tex(first); from = blur; to = blur; draw(0, performance.now());
  const rest = await Promise.all(Array.from({ length: N - 1 }, (_, i) => load(`assets/img/hero-${i + 2}.jpg`)));
  rest.forEach((im, i) => { T[i + 1] = im ? tex(im) : T[0]; });
  ready = true; from = blur; to = T[0]; cur = 0; t0 = performance.now() + 300; next = t0 + (SWEEP + FIRST_WAIT) * 1000;
  requestAnimationFrame(loop);
})();

function draw(p, now) {
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, to.t);
  gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.ia, from.w, from.h); gl.uniform2f(U.ib, to.w, to.h);
  gl.uniform1f(U.prog, p); gl.uniform1f(U.time, now / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
let vis = true; new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(cv);
function loop(now) {
  if (now >= next) { go((cur + 1) % N, now); next = now + EVERY * 1000; }
  let p = 1;
  if (t0 >= 0) { const k = (now - t0) / 1000 / SWEEP; p = k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(1 - k, 1.6); if (k >= 1) { from = to; t0 = -1; } }
  if (vis) draw(p, now);
  requestAnimationFrame(loop);
}
