// Small WebGL2 layer: crumpled-paper poster planes (perspective camera in CSS-px world units)
// and a full-screen compositor used by the about scene (two weather modes, portal + swirl mask).

const POSTER_VS = `#version 300 es
in vec2 aPos;
uniform mat4 uProj, uModel;
uniform vec2 uSize;
uniform float uTime, uCrumple, uSeed, uBend, uUnit;
out vec2 vUv; out vec3 vWorld;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
void main(){
  vec2 uv = aPos + .5;
  vec3 p = vec3(aPos * uSize, 0.);
  float n1 = noise(uv*vec2(1.7, 2.2) + uSeed + vec2(uTime*.05, -uTime*.035)) - .5;
  float n2 = noise(uv*vec2(4.5, 5.5) + uSeed*1.7 + vec2(-uTime*.04, uTime*.03)) - .5;
  float n3 = noise(uv*vec2(11., 13.) + uSeed*2.3) - .5;
  float k = uCrumple * uUnit;
  p.z += k * (n1*58. + n2*20. + n3*5.);
  p.x += k * (noise(uv*vec2(2.3,3.1) + uSeed + 3.1 + uTime*.03) - .5) * 9.;
  p.y += k * (noise(uv*vec2(3.1,2.3) + uSeed + 7.7 - uTime*.03) - .5) * 9.;
  p.z += uBend * uUnit * (1. - 4.*(uv.x-.5)*(uv.x-.5)) * 40.;
  vec4 w = uModel * vec4(p, 1.);
  vWorld = w.xyz; vUv = vec2(uv.x, 1. - uv.y);
  gl_Position = uProj * w;
}`;

const POSTER_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vWorld;
uniform sampler2D uTex, uPaper;
uniform float uAlpha, uPaperAmt, uSeed, uLight;
uniform float uBright;
out vec4 o;
void main(){
  vec4 c = texture(uTex, vUv);
  vec3 ng = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (ng.z < 0.) ng = -ng;
  vec3 np = texture(uPaper, vUv*vec2(.75, 1.) + vec2(fract(uSeed*.37), fract(uSeed*.61))).xyz*2. - 1.;
  vec3 n = normalize(vec3(ng.xy*1.15 + np.xy*uPaperAmt, ng.z));
  vec3 L = normalize(vec3(-.35, .55, 1.));
  float d = dot(n, L) - L.z;
  float spec = pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 24.);
  vec3 col = c.rgb * clamp(1. + uLight*.6*d, .8, 1.1) + vec3(spec*.1*uLight);
  o = vec4(col, 1.) * uAlpha;
}`;

const QUAD_VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos*.5+.5; gl_Position = vec4(aPos, 0., 1.); }`;

// about compositor: A = current mode, B = next mode. portal = cursor circle, swirl = click transition.
const ABOUT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uA, uB;
uniform vec2 uRes, uMouse, uOrigin;
uniform float uPortal, uProg, uTime, uLeave, uFade;
uniform vec3 uBg;
out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 swirl(vec2 p, vec2 c, float a){ vec2 d = p - c; float s = sin(a), co = cos(a); return c + mat2(co, -s, s, co) * d; }
void main(){
  vec2 px = vec2(vUv.x, 1.-vUv.y) * uRes;
  float diag = length(uRes);
  // click transition: twisted growing blob around uOrigin
  vec2 d = px - uOrigin; float r = length(d); float th = atan(d.y, d.x);
  float R = uProg * diag * 1.05;
  float twist = (1. - uProg) * 3.2;
  float arms = sin(th*3. + r/diag*9.*twist + uTime*.6)*.5 + sin(th*5. - r/diag*6. + 1.3)*.25;
  float edge = R * (1. + .22*arms*(1.-uProg*.7));
  float inB = uProg > 0. ? 1. - smoothstep(edge - 2., edge + 2., r) : 0.;
  // swirl distortion near the moving edge
  float band = exp(-pow((r - edge) / (diag*.12 + 1.), 2.)) * (uProg > 0. && uProg < 1. ? 1. : 0.);
  vec2 pA = swirl(px, uOrigin, band * 1.1 * (1.-uProg));
  vec2 pB = swirl(px, uOrigin, -band * 1.4 * (1.-uProg));
  // portal under the cursor
  float pr = uPortal;
  float inP = 1. - smoothstep(pr - 1.5, pr + 1.5, length(px - uMouse));
  vec4 a = texture(uA, vec2(pA.x, pA.y) / uRes);
  vec4 b = texture(uB, vec2(pB.x, pB.y) / uRes);
  float m = max(inB, inP);
  vec3 col = mix(a.rgb, b.rgb, m);
  // leave: scene collapses into a twisted blob around the centre, page bg outside
  if (uLeave > 0.) {
    vec2 c = uRes*.5; vec2 dd = px - c; float rr = length(dd); float t2 = atan(dd.y, dd.x);
    float RL = (1. - uLeave) * diag * .62;
    float e2 = RL * (1. + .3*sin(t2*2. + rr/diag*14.*uLeave + 1.) + .12*sin(t2*5. - rr/diag*8.));
    float inside = 1. - smoothstep(e2 - 2., e2 + 2., rr);
    vec2 q = swirl(px, c, uLeave*2.4*(rr/diag));
    vec3 cs = mix(texture(uA, q/uRes).rgb, texture(uB, q/uRes).rgb, m);
    col = mix(uBg, cs, inside);
  }
  // film grain
  float g = hash(px + fract(uTime*7.)*91.) - .5;
  col += g * .12 * (uLeave > 0. ? .5 : 1.);
  o = vec4(mix(uBg, col, uFade), 1.);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}

// --- tiny mat4 (column-major) ---
export const M4 = {
  persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; },
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  // T * Ry * Rx * Rz * S
  model(x, y, z, rx, ry, rz, s) {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    // R = Ry*Rx*Rz
    const r00 = cy * cz + sy * sx * sz, r01 = -cy * sz + sy * sx * cz, r02 = sy * cx;
    const r10 = cx * sz, r11 = cx * cz, r12 = -sx;
    const r20 = -sy * cz + cy * sx * sz, r21 = sy * sz + cy * sx * cz, r22 = cy * cx;
    return [r00 * s, r10 * s, r20 * s, 0, r01 * s, r11 * s, r21 * s, 0, r02 * s, r12 * s, r22 * s, 0, x, y, z, 1];
  },
};

export class GL {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    this.gl = gl;
    this.poster = program(gl, POSTER_VS, POSTER_FS);
    this.about = program(gl, QUAD_VS, ABOUT_FS);
    // grid mesh
    const NX = 44, NY = 58, pos = [], idx = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) pos.push(i / NX - .5, .5 - j / NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    let b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    this.count = idx.length;
    this.qvao = gl.createVertexArray(); gl.bindVertexArray(this.qvao);
    b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.paper = this.texture();
    this.fov = 45 * Math.PI / 180;
  }
  texture() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([244, 240, 237, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }
  upload(tex, src, mip = true, clamp = true) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (clamp) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.D = (h / 2) / Math.tan(this.fov / 2);
    // camera at (0,0,D) looking -z; world units = css px; world origin = screen centre
    const P = M4.persp(this.fov, w / h, 10, this.D * 6);
    const V = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -this.D, 1];
    this.proj = M4.mul(P, V);
  }
  clear() { const gl = this.gl; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  // screen-space (css px, y down) centre of a poster at world (x,y,z)
  project(x, y, z) { const s = this.D / (this.D - z); return [this.w / 2 + x * s, this.h / 2 - y * s, s]; }
  drawPosters(list, time) {
    const gl = this.gl, P = this.poster;
    gl.useProgram(P.p); gl.bindVertexArray(this.vao);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(P.u.uProj, false, this.proj);
    gl.uniform1f(P.u.uTime, time);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.paper); gl.uniform1i(P.u.uPaper, 1);
    gl.uniform1i(P.u.uTex, 0);
    // far first
    list.sort((a, b) => a.z - b.z);
    for (const it of list) {
      if (it.alpha <= 0.002) continue;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniformMatrix4fv(P.u.uModel, false, M4.model(it.x, it.y, it.z, it.rx || 0, it.ry || 0, it.rz || 0, it.s || 1));
      gl.uniform2f(P.u.uSize, it.w, it.h);
      gl.uniform1f(P.u.uCrumple, it.crumple); gl.uniform1f(P.u.uSeed, it.seed);
      gl.uniform1f(P.u.uBend, it.bend || 0); gl.uniform1f(P.u.uUnit, it.h / 567);
      gl.uniform1f(P.u.uAlpha, it.alpha); gl.uniform1f(P.u.uPaperAmt, it.paper ?? .55); gl.uniform1f(P.u.uLight, it.light ?? 1);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.DEPTH_TEST);
  }
  drawAbout(texA, texB, o) {
    const gl = this.gl, P = this.about;
    gl.useProgram(P.p); gl.bindVertexArray(this.qvao); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA); gl.uniform1i(P.u.uA, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB); gl.uniform1i(P.u.uB, 1);
    gl.uniform2f(P.u.uRes, this.w, this.h); gl.uniform2f(P.u.uMouse, o.mx, o.my); gl.uniform2f(P.u.uOrigin, o.ox, o.oy);
    gl.uniform1f(P.u.uPortal, o.portal); gl.uniform1f(P.u.uProg, o.prog); gl.uniform1f(P.u.uTime, o.time);
    gl.uniform1f(P.u.uLeave, o.leave); gl.uniform1f(P.u.uFade, o.fade); gl.uniform3f(P.u.uBg, 244 / 255, 240 / 255, 237 / 255);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
