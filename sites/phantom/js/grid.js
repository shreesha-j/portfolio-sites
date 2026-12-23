// Your Studio work grid — raw WebGL2.
// Scene: 11x11 instanced cells on a plane (perspective fov 85, camera z 3.43, plane z 1.45) over a #888 plane that shows
// through 0.002 gaps as grid lines; render target → barrel distortion (0.88 + d·r², d = -0.07·aspect) + vignette.
// Intro: loader text → pixelated figure renders (80→1) → fast cross-fades → particle figure burst → grid zooms in.
(() => {
  const YS = window.YS;
  const cv = document.getElementById('scene');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio || 1, 2);
  const T0 = performance.now();
  const now = () => (performance.now() - T0) / 1000;

  // ------------------------------------------------------------------ GL helpers
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s), src.slice(0, 200)); return s; };
  const prog = (vs, fs) => {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  };
  const tex = (src, mips = true) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const target = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f, w, h };
  };
  const quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);

  // ------------------------------------------------------------------ shaders
  const NOISE = `
  vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;} vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
  vec4 perm(vec4 x){return mod289(((x*34.)+1.)*x);} vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
  float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
    i=mod289(i);vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
    float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
    vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
    vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
    vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;
    vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;

  const cellVS = `#version 300 es
  in vec2 aPos; in vec2 aBase; in vec2 aCell; in float aAtlas; in float aIndex;
  uniform mat4 uProj; uniform vec3 uCam; uniform vec2 uOff; uniform float uZ;
  out vec2 vQ; flat out vec2 vCell; flat out float vAtlas; flat out float vIndex;
  void main(){ vec2 c = mod(aBase + uOff + 5.5, 11.) - 5.5; vec3 w = vec3(c + aPos * .998, uZ);
    gl_Position = uProj * vec4(w - uCam, 1.); vQ = aPos + .5; vCell = aCell; vAtlas = aAtlas; vIndex = aIndex; }`;
  const cellFS = `#version 300 es
  precision highp float;
  in vec2 vQ; flat in vec2 vCell; flat in float vAtlas; flat in float vIndex; out vec4 o;
  uniform sampler2D uC0, uA0, uL0, uC1, uA1, uL1, uL2;
  uniform float uActive[4]; uniform float uInt[4]; uniform float uOpacity; uniform float uTime;
  const float MEDIA_ZOOM = .7, BLUR_ZOOM = 20., INACTIVE = .8, BLUR_OP = .7;
  vec3 pal(float h){ return .5 + .5 * cos(6.2832 * (h + vec3(0., .33, .67))); }
  // procedural "video" cells (atlas 2): small animated studies, one per cell
  vec3 proc(float id, vec2 uv, float t){
    float k = mod(id, 6.); vec3 a = pal(fract(id * .137)), b = pal(fract(id * .137 + .42)); vec2 p = uv - .5;
    if (k < 1.) { float r = length(p), an = atan(p.y, p.x); float s = sin(an * 3. + t * 1.4 + r * 14. - t * 3.); return mix(a * .25, b, smoothstep(-.2, .9, s)) * smoothstep(.62, .2, r) + a * .08; }
    if (k < 2.) { float w = sin((uv.y + .08 * sin(uv.x * 9. + t * 1.7)) * 26. - t * 2.); return mix(a, b, smoothstep(-.4, .4, w)); }
    if (k < 3.) { vec2 c = vec2(.5 + .26 * sin(t * 1.1), .55 - .3 * abs(sin(t * 2.2))); float d = length(uv - c); vec3 bg = mix(b * .9, a * .5, uv.y);
      float sp = smoothstep(.2, .19, d); vec3 n = normalize(vec3((uv - c) / .2, .6)); float l = clamp(dot(n, normalize(vec3(-.5, .6, .7))), 0., 1.);
      float shd = smoothstep(.2, .0, length((uv - vec2(c.x, .12)) * vec2(1., 4.))) * .5; return mix(bg * (1. - shd), a * (.3 + .8 * l) + pow(l, 30.), sp); }
    if (k < 4.) { vec2 q = abs(p); float an = atan(q.y, q.x); float r = length(q); float s = sin(r * 30. - t * 2.5 + sin(an * 6. + t) * 2.); return mix(b * .2, mix(a, b, .5 + .5 * sin(t + r * 6.)), smoothstep(0., .6, s)); }
    if (k < 5.) { float d = max(abs(p.x), abs(p.y)); float s = fract(d * 8. - t * .6); return mix(a, b, step(.5, s)) * (.6 + .4 * smoothstep(.5, 0., d)); }
    float v = sin(p.x * 10. + t) + sin(p.y * 12. - t * 1.3) + sin((p.x + p.y) * 9. + t * .7) + sin(length(p) * 14. - t * 2.);
    return mix(a, b, .5 + .5 * sin(v * 1.4));
  }
  void main(){
    vec2 q = vec2(vQ.x, 1. - vQ.y);
    vec2 org = vCell / 6.;
    vec2 lab = org + q / 6.;
    vec2 mq = .5 + (q - .5) / MEDIA_ZOOM;
    bool inb = all(greaterThanEqual(mq, vec2(.006))) && all(lessThanEqual(mq, vec2(.994)));
    vec2 med = org + mq / 6.;
    vec2 bq = .5 + (q - .5) / BLUR_ZOOM; vec2 bl = org + bq / 6.;
    vec4 video = vec4(0.); vec4 label;
    if (vAtlas < .5) { label = texture(uL0, lab); if (inb) video = vec4(texture(uC0, med).rgb, texture(uA0, med).r); }
    else if (vAtlas < 1.5) { label = texture(uL1, lab); if (inb) video = vec4(texture(uC1, med).rgb, texture(uA1, med).r); }
    else { label = texture(uL2, lab); if (inb) video = vec4(proc(vCell.y * 6. + vCell.x + 72., mq, uTime), 1.); }
    float la = INACTIVE; vec3 bg = vec3(0.);
    for (int i = 0; i < 4; i++) {
      if (int(uActive[i]) == int(vIndex) && uActive[i] >= 0.) {
        vec3 c = vec3(0.);
        if (vAtlas < 1.5) { vec2 ts = vec2(1. / 2040.);
          for (float x = -2.; x <= 2.; x++) for (float y = -2.; y <= 2.; y++) c += vAtlas < .5 ? texture(uC0, bl + vec2(x, y) * ts).rgb : texture(uC1, bl + vec2(x, y) * ts).rgb;
          c /= 25.; }
        else c = proc(vCell.y * 6. + vCell.x + 72., bq, uTime);
        bg = c * BLUR_OP * uInt[i]; la = mix(INACTIVE, 1., uInt[i]);
      }
    }
    label *= la;
    vec3 col = mix(bg, video.rgb, video.a);
    col = mix(col, label.rgb, label.a);
    o = vec4(col * uOpacity, 1.);
  }`;
  const flatVS = `#version 300 es
  in vec2 aPos; uniform mat4 uProj; uniform vec3 uCam; uniform float uZ; uniform float uS;
  void main(){ gl_Position = uProj * vec4(vec3(aPos * uS, uZ) - uCam, 1.); }`;
  const flatFS = `#version 300 es
  precision highp float; uniform vec3 uColor; out vec4 o; void main(){ o = vec4(uColor, 1.); }`;
  const fsqVS = `#version 300 es
  in vec2 aPos; out vec2 vUv; void main(){ vUv = aPos + .5; gl_Position = vec4(aPos * 2., 0., 1.); }`;
  const postFS = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uScene; uniform float uDist;
  void main(){ vec2 m = 2. * (vUv - .5); vec2 uv = (.88 + uDist * dot(m, m)) * m * .5 + .5; vec3 c = vec3(0.);
    if (uv.x >= 0. && uv.x <= 1. && uv.y >= 0. && uv.y <= 1.) c = texture(uScene, uv).rgb;
    float d = distance(vUv, vec2(.5)); c *= 1. - smoothstep(.6 * .799, .8, 1.2 * d); o = vec4(c, 1.); }`;
  const morphFS = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT1, uT2; uniform float uMorph, uPix, uFade, uAspect;
  void main(){ vec2 uv = vUv; float ia = 16. / 9.;
    if (uAspect > ia) uv.y = (uv.y - .5) * ia / uAspect + .5; else uv.x = (uv.x - .5) * uAspect / ia + .5;
    if (uPix > 1.) { vec2 d = vec2(uPix / 1024.); uv = d * (floor(uv / d) + .5); }
    float e = uMorph * uMorph * uMorph; o = vec4(mix(texture(uT1, uv).rgb, texture(uT2, uv).rgb, e) * uFade, 1.); }`;
  // the Your Studio "Y" figure, ray-marched into an offscreen frame in one of eight materials
  const figFS = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o; uniform int uMat; uniform float uRot;
  ${NOISE}
  float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
  float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
  float sdf(vec3 p){ float c = cos(uRot), s = sin(uRot); p.xz = mat2(c, -s, s, c) * p.xz;
    float d = cap(p, vec3(0., -1.05, 0.), vec3(0., -.05, 0.), .3);
    d = smin(d, cap(p, vec3(0., -.1, 0.), vec3(-.62, .78, 0.), .25), .28);
    d = smin(d, cap(p, vec3(0., -.1, 0.), vec3(.62, .78, 0.), .25), .28);
    d = smin(d, length((p - vec3(0., -1.1, 0.)) / vec3(1.6, .7, 1.4)) * .26 - .14, .18);
    d = min(d, length(p - vec3(0., 1.08, 0.)) - .24);
    if (uMat == 2 || uMat == 6) d += snoise(p * 9.) * .008;
    if (uMat == 1) d += sin(p.y * 90.) * .0015;
    return d; }
  vec3 nrm(vec3 p){ vec2 e = vec2(.002, 0.); return normalize(vec3(sdf(p + e.xyy) - sdf(p - e.xyy), sdf(p + e.yxy) - sdf(p - e.yxy), sdf(p + e.yyx) - sdf(p - e.yyx))); }
  void main(){
    vec2 p = (vUv - .5) * vec2(16. / 9., 1.);
    vec3 ro = vec3(0., -.02, 6.4), rd = normalize(vec3(p * .72, -1.));
    float r0 = length(p);
    vec3 bg = vec3(0.);
    if (uMat == 0) bg = mix(vec3(.16, .55, .12), vec3(.02, .09, .02), smoothstep(0., .75, r0));
    else if (uMat == 2) bg = mix(vec3(.22), vec3(.06), smoothstep(0., .8, r0));
    else if (uMat == 4) bg = mix(vec3(.04, .08, .2), vec3(.01, .02, .05), smoothstep(0., .8, r0));
    else if (uMat == 6) bg = mix(vec3(.82, .76, .66), vec3(.3, .27, .22), smoothstep(.1, .95, r0));
    float t = 0.; bool hit = false;
    for (int i = 0; i < 90; i++) { float d = sdf(ro + rd * t); if (d < .001) { hit = true; break; } t += d; if (t > 9.) break; }
    vec3 col = bg;
    if (hit) {
      vec3 pos = ro + rd * t, n = nrm(pos), v = -rd, l = normalize(vec3(-.6, .7, .8));
      float dif = clamp(dot(n, l), 0., 1.), fr = pow(1. - clamp(dot(n, v), 0., 1.), 3.), sp = pow(clamp(dot(reflect(-l, n), v), 0., 1.), 40.);
      float nz = snoise(pos * 6.);
      if (uMat == 0) col = mix(vec3(.55, 1., .45), vec3(.2, .85, .2), fr) * (.6 + .5 * dif) + sp * .8 + vec3(.6, 1., .5) * .2;
      else if (uMat == 1) { float weave = .5 + .5 * sin(pos.y * 260.) * sin(pos.x * 260. + pos.z * 260.); col = vec3(.16, .3, .5) * (.45 + .7 * dif) * (.8 + .25 * weave) + vec3(.6, .7, .8) * fr * .3; }
      else if (uMat == 2) { col = vec3(.93, .5, .62) * (.35 + .75 * dif) + sp * .3; float spr = step(.72, snoise(pos * 22.)); col = mix(col, vec3(1., .95, .85), spr); }
      else if (uMat == 3) { col = mix(vec3(.35, .75, .72), vec3(1., .45, .15), fr) * (.4 + .7 * dif) + sp; col += vec3(.2, .5, .5) * (.5 + .5 * nz) * .2; }
      else if (uMat == 4) col = vec3(.1, .45, 1.) * (fr * 1.6 + .15) + vec3(.3, .7, 1.) * pow(fr, 4.) + vec3(.05, .2, .5) * (.5 + .5 * nz);
      else if (uMat == 5) col = vec3(.98, .66, .74) * (.55 + .5 * dif) + vec3(.1) * fr;
      else if (uMat == 6) col = vec3(.62, .62, .6) * (.3 + .8 * dif) * (.85 + .2 * nz) + sp * .15;
      else { vec3 r = reflect(-v, n); float env = .5 + .5 * r.y; col = mix(vec3(.35, .22, .05), vec3(1., .86, .5), env) * (.5 + .7 * dif) + sp * 1.2 + vec3(1., .8, .4) * fr * .4; }
    }
    o = vec4(col, 1.);
  }`;
  const ptsVS = `#version 300 es
  in vec3 aP; in vec4 aR; uniform mat4 uProj; uniform vec3 uCam; uniform float uTime, uRotY, uGZ, uScale, uViewY;
  uniform vec3 uOffs; out float vR;
  ${NOISE}
  vec3 s3(vec3 x){ return vec3(snoise(x), snoise(vec3(x.y - 19.1, x.z + 33.4, x.x + 47.2)), snoise(vec3(x.z + 74.2, x.x - 124.5, x.y + 99.4))); }
  vec3 curl(vec3 p){ const float e = .1; vec3 dx = vec3(e, 0., 0.), dy = vec3(0., e, 0.), dz = vec3(0., 0., e);
    vec3 x0 = s3(p - dx), x1 = s3(p + dx), y0 = s3(p - dy), y1 = s3(p + dy), z0 = s3(p - dz), z1 = s3(p + dz);
    return normalize(vec3(y1.z - y0.z - z1.y + z0.y, z1.x - z0.x - x1.z + x0.z, x1.y - x0.y - y1.x + y0.x) / (2. * e)); }
  void main(){ vec3 p = aP; float u = .0001;
    p.x += mix(-u * uOffs.x, u * uOffs.x, aR.w); p.y += mix(-u * uOffs.y, u * uOffs.y, aR.y); p.z += mix(-u * uOffs.z, u * uOffs.z, aR.z);
    p += curl(p * 10. + uTime * .015) * .14 * .1;
    p *= 1.15; float c = cos(uRotY), s = sin(uRotY); p.xz = mat2(c, -s, s, c) * p.xz; p.z += 2.;
    vec3 w = p * uScale + vec3(0., 0., uGZ);
    gl_Position = uProj * vec4(w - uCam, 1.);
    gl_PointSize = max(1.6 * uViewY / (6.2832), 2.2 * uViewY * uProj[1][1] * mix(.4, 1.5, aR.x) * .4 / gl_Position.w); vR = aR.x; }`;
  const ptsFS = `#version 300 es
  precision highp float; in float vR; out vec4 o; uniform float uOp;
  void main(){ vec2 c = 2. * gl_PointCoord - 1.; float r = dot(c, c); if (r > 1.) discard; float b = clamp((1. - r) * 5., 0., 1.); o = vec4(vec3(b), uOp); }`;

  const P = { cell: prog(cellVS, cellFS), flat: prog(flatVS, flatFS), post: prog(fsqVS, postFS), morph: prog(fsqVS, morphFS), fig: prog(fsqVS, figFS), pts: prog(ptsVS, ptsFS) };

  // ------------------------------------------------------------------ geometry
  const N = 121;
  const bases = [];
  for (let i = 0; i < N; i++) bases.push([(i % 11) - 5.5, ((i / 11) | 0) - 5.5]);
  // spiral order (ring by ring from the centre) so the first projects sit in the middle
  const order = bases.map((b, i) => i).sort((a, b) => {
    const A = bases[a], B = bases[b];
    return Math.max(Math.abs(A[0]), Math.abs(A[1])) - Math.max(Math.abs(B[0]), Math.abs(B[1])) || Math.atan2(A[1], A[0]) - Math.atan2(B[1], B[0]);
  });
  const baseArr = new Float32Array(N * 2), cellArr = new Float32Array(N * 2), atlasArr = new Float32Array(N), idxArr = new Float32Array(N);
  const slotProject = new Array(N);
  order.forEach((bi, k) => { baseArr[k * 2] = bases[bi][0]; baseArr[k * 2 + 1] = bases[bi][1]; });
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const attr = (name, buf, size, div, pr = P.cell.p) => { const l = gl.getAttribLocation(pr, name); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(l, div); };
  const mk = (arr, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, usage); return b; };
  attr('aPos', quadBuf, 2, 0);
  attr('aBase', mk(baseArr), 2, 1);
  const cellBuf = mk(cellArr, gl.DYNAMIC_DRAW), atlasBuf = mk(atlasArr, gl.DYNAMIC_DRAW), idxBuf = mk(idxArr, gl.DYNAMIC_DRAW);
  attr('aCell', cellBuf, 2, 1); attr('aAtlas', atlasBuf, 1, 1); attr('aIndex', idxBuf, 1, 1);
  gl.bindVertexArray(null);
  const fvao = gl.createVertexArray(); gl.bindVertexArray(fvao); attr('aPos', quadBuf, 2, 0, P.flat.p); gl.bindVertexArray(null);
  const qvao = gl.createVertexArray(); gl.bindVertexArray(qvao); attr('aPos', quadBuf, 2, 0, P.post.p); gl.bindVertexArray(null);

  let list = YS.projects.slice();
  const assign = (projs) => {
    list = projs.length ? projs : YS.projects.slice();
    for (let k = 0; k < N; k++) {
      const p = list[k % list.length];
      slotProject[k] = p;
      cellArr[k * 2] = p.cx; cellArr[k * 2 + 1] = p.cy; atlasArr[k] = p.atlas; idxArr[k] = k;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, cellBuf); gl.bufferData(gl.ARRAY_BUFFER, cellArr, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, atlasBuf); gl.bufferData(gl.ARRAY_BUFFER, atlasArr, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, idxBuf); gl.bufferData(gl.ARRAY_BUFFER, idxArr, gl.DYNAMIC_DRAW);
  };
  assign(list);

  // ------------------------------------------------------------------ particle figure: points on the Y figure surface
  const figSDF = (x, y, z) => {
    const capd = (ax, ay, bx, by, r) => { const pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay; const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay))); return Math.hypot(pax - bax * h, pay - bay * h, z) - r; };
    const smin = (a, b, k) => { const h = Math.max(0, Math.min(1, .5 + .5 * (b - a) / k)); return b * (1 - h) + a * h - k * h * (1 - h); };
    let d = capd(0, -1.05, 0, -.05, .3);
    d = smin(d, capd(0, -.1, -.62, .78, .25), .28); d = smin(d, capd(0, -.1, .62, .78, .25), .28);
    d = smin(d, Math.hypot(x / 1.6, (y + 1.1) / .7, z / 1.4) * .26 - .14, .18);
    return Math.min(d, Math.hypot(x, y - 1.08, z) - .24);
  };
  const NP = 4612, pArr = new Float32Array(NP * 3), rArr = new Float32Array(NP * 4);
  { let n = 0, seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    while (n < NP) { const x = rnd() * 2 - 1, y = rnd() * 2.7 - 1.45, z = rnd() * 1.2 - .6; if (Math.abs(figSDF(x, y, z)) < .02) { const s = 1.55; pArr[n * 3] = x * s; pArr[n * 3 + 1] = (y + .12) * s; pArr[n * 3 + 2] = z * s; for (let k = 0; k < 4; k++) rArr[n * 4 + k] = rnd(); n++; } } }
  const pvao = gl.createVertexArray(); gl.bindVertexArray(pvao);
  { const l1 = gl.getAttribLocation(P.pts.p, 'aP'); gl.bindBuffer(gl.ARRAY_BUFFER, mk(pArr)); gl.enableVertexAttribArray(l1); gl.vertexAttribPointer(l1, 3, gl.FLOAT, false, 0, 0);
    const l2 = gl.getAttribLocation(P.pts.p, 'aR'); gl.bindBuffer(gl.ARRAY_BUFFER, mk(rArr)); gl.enableVertexAttribArray(l2); gl.vertexAttribPointer(l2, 4, gl.FLOAT, false, 0, 0); }
  gl.bindVertexArray(null);

  // ------------------------------------------------------------------ sizing
  let W = 1, H = 1, rt = null;
  const figA = target(960, 540), figB = target(960, 540);
  const resize = () => {
    W = Math.round(innerWidth * DPR); H = Math.round(innerHeight * DPR);
    cv.width = W; cv.height = H;
    if (rt) { gl.deleteTexture(rt.t); gl.deleteFramebuffer(rt.f); }
    rt = target(W, H);
  };
  resize(); addEventListener('resize', resize);
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); };
  const FOV = 85 * Math.PI / 180;

  // ------------------------------------------------------------------ state
  const S = {
    camZ: 3.43, camZT: 3.43, gz: 1.45, opacity: 0, base: [-0.035, -0.035], scroll: [0, 0], vel: [0, 0], par: [-0.035, 0.035], ndc: [-1, 1],
    down: false, drag: false, start: [0, 0], startScroll: [0, 0], last: [0, 0, 0], active: [-1, -1, -1, -1], ints: [0, 0, 0, 0], hover: -1,
    intro: { on: true, t0: 1e9, fade: 0, morph: 0, pix: 80, po: 0, offs: [0, 164, 60], rot: 0, pgz: 0, cyc: -1 }, ready: false, interactive: false,
  };
  const off = () => [S.scroll[0] + S.base[0] + S.par[0], S.scroll[1] + S.base[1] + S.par[1]];

  // screen → cell index (inverse of post distortion + projection)
  const pick = (cx, cy) => {
    const asp = innerWidth / innerHeight, dist = -0.07 * asp;
    const u = cx / innerWidth, v = 1 - cy / innerHeight;
    const m = [2 * (u - .5), 2 * (v - .5)], k = .88 + dist * (m[0] * m[0] + m[1] * m[1]);
    const su = k * m[0], sv = k * m[1];
    if (Math.abs(su) > 1 || Math.abs(sv) > 1) return -1;
    const th = Math.tan(FOV / 2), D = S.camZ - S.gz;
    const wx = su * th * asp * D, wy = sv * th * D;
    const o = off();
    // find slot whose wrapped centre contains (wx,wy)
    for (let k2 = 0; k2 < N; k2++) {
      let bx = baseArr[k2 * 2] + o[0], by = baseArr[k2 * 2 + 1] + o[1];
      bx = ((bx + 5.5) % 11 + 11) % 11 - 5.5; by = ((by + 5.5) % 11 + 11) % 11 - 5.5;
      if (Math.abs(wx - bx) <= .5 && Math.abs(wy - by) <= .5) return k2;
    }
    return -1;
  };
  const setHover = (k) => {
    if (k === S.hover || k < 0) return;
    S.hover = k;
    const i = S.active.indexOf(k);
    let cur = i >= 0 ? S.ints[i] : 0;
    if (i >= 0) { S.active.splice(i, 1); S.ints.splice(i, 1); } else { S.active.pop(); S.ints.pop(); }
    S.active.unshift(k); S.ints.unshift(cur);
    YS.blip && YS.blip(1200 + (k % 5) * 90, 0.03, 0.02);
  };
  S.active[0] = 24; S.ints[0] = 1;

  const k = () => 4.05 / innerHeight;
  cv.addEventListener('pointermove', (e) => {
    S.ndc = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2];
    if (S.down) {
      const dx = e.clientX - S.start[0], dy = e.clientY - S.start[1];
      if (!S.drag && Math.hypot(dx, dy) > 4) S.drag = true;
      if (S.drag) {
        const nx = S.startScroll[0] + dx * k(), ny = S.startScroll[1] - dy * k();
        const t = performance.now(), dt = Math.max(8, t - S.last[2]);
        S.vel = [(nx - S.scroll[0]) / dt * 16.67, (ny - S.scroll[1]) / dt * 16.67]; S.last[2] = t;
        S.scroll = [nx, ny];
      }
    }
    if (S.interactive && !S.drag) setHover(pick(e.clientX, e.clientY));
  });
  cv.addEventListener('pointerdown', (e) => {
    if (!S.interactive) return;
    S.down = true; S.drag = false; S.start = [e.clientX, e.clientY]; S.startScroll = S.scroll.slice(); S.vel = [0, 0]; S.last[2] = performance.now();
    S.camZT = 3.83; cv.setPointerCapture(e.pointerId);
  });
  const up = (e) => {
    if (!S.down) return;
    S.down = false; S.camZT = 3.43;
    if (performance.now() - S.last[2] > 80) S.vel = [0, 0];
    if (!S.drag) {
      const kk = pick(e.clientX, e.clientY);
      if (kk >= 0) { const p = slotProject[kk]; YS.go('project.html?p=' + p.slug, p.bg); }
    }
    S.drag = false;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // ------------------------------------------------------------------ textures (loaded with progress)
  const textures = {};
  let loaded = 0; const TOTAL = 13;
  const bump = () => { loaded++; YS.onProgress && YS.onProgress(loaded / TOTAL); };
  const img = (src) => new Promise((res) => { const i = new Image(); i.onload = () => { bump(); res(i); }; i.onerror = () => { bump(); res(null); }; i.src = src; });
  const fontsReady = Promise.all(['500 24px "YS Mono"', '400 12px "YS Mono"', '700 30px "YS Sans"', '500 16px "YS Sans"', '400 16px "YS Sans"', '800 30px "YS Sans"'].map((f) => document.fonts.load(f).then(bump)));
  Promise.all([img('assets/media-rgb-0.jpg'), img('assets/media-alpha-0.jpg'), img('assets/media-rgb-1.jpg'), img('assets/media-alpha-1.jpg'), fontsReady]).then(([c0, a0, c1, a1]) => {
    textures.c0 = tex(c0, false); textures.a0 = tex(a0, false); textures.c1 = tex(c1, false); textures.a1 = tex(a1, false);
    const L = YS.makeLabels(); textures.l = L.map((c) => { bump(); return tex(c, false); });
    S.ready = true; YS.onLoaded && YS.onLoaded();
  });
  YS.fontsReady = fontsReady;

  // ------------------------------------------------------------------ intro control
  const renderFig = (fb, mat) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.f); gl.viewport(0, 0, fb.w, fb.h);
    gl.useProgram(P.fig.p); gl.uniform1i(P.fig.u.uMat, mat); gl.uniform1f(P.fig.u.uRot, [0.15, -0.35, 0.5, 0.1, -0.2, 0.65, -0.55, 0.3][mat]);
    gl.bindVertexArray(qvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  let figCur = figA, figPrev = figB;
  YS.startIntro = (skip) => {
    S.intro.t0 = now();
    if (skip) { S.intro.on = false; S.opacity = 1; S.gz = 1.45; S.interactive = true; YS.onIntroDone && YS.onIntroDone(); return; }
    renderFig(figA, 0); renderFig(figB, 0);
  };
  const easeIn = (x) => x * x * x, easeOut = (x) => 1 - Math.pow(1 - x, 3), cl = (x) => Math.max(0, Math.min(1, x));
  const updateIntro = () => {
    const I = S.intro, t = now() - I.t0;
    if (!I.on || t < 0) return;
    I.fade = t < 2.6 ? 1 : 0;
    I.pix = t < 0.72 ? Math.max(1, 80 - Math.floor(t / 0.06) * 10 + (t < 0.06 ? 0 : 0)) : 1;
    if (I.pix < 10) I.pix = 1;
    if (t >= 0.75 && t < 2.6) {
      const c = Math.floor((t - 0.75) / 0.165);
      if (c !== I.cyc) { I.cyc = c; const tmp = figPrev; figPrev = figCur; figCur = tmp; renderFig(figCur, (c + 1) % 8); }
      I.morph = 1 - ((t - 0.75) / 0.165 - c);
    } else I.morph = 0;
    I.po = cl((t - 2.45) / 0.35);
    const b = cl((t - 2.7) / 0.45), bz = cl((t - 2.7) / 0.75);
    I.offs = [400 * easeIn(b), 164 + (400 - 164) * easeIn(b), 60 + (1586 - 60) * easeIn(b)];
    I.rot = 4.189 * easeIn(b); I.pgz = 4.2 * bz * bz;
    const g = cl((t - 3.1) / 0.6), gzT = cl((t - 3.1) / 1.1);
    S.opacity = g; S.gz = -2.6 + (1.45 + 2.6) * easeOut(gzT);
    if (t > 3.5 && !S.interactive) { S.interactive = true; }
    if (t > 3.7 && !I.chrome) { I.chrome = true; YS.onIntroDone && YS.onIntroDone(); }
    if (t > 4.3) { I.on = false; S.opacity = 1; S.gz = 1.45; }
  };

  // ------------------------------------------------------------------ loop
  let lastT = performance.now();
  const lerp = (a, b, f, dt) => a + (b - a) * (1 - Math.pow(1 - f, dt * 60));
  const frame = () => {
    const tn = performance.now(), dt = Math.min(0.05, (tn - lastT) / 1000); lastT = tn;
    updateIntro();
    // dynamics
    S.camZ = lerp(S.camZ, S.camZT, 0.18, dt);
    if (!S.down) { S.scroll[0] += S.vel[0] * dt * 60; S.scroll[1] += S.vel[1] * dt * 60; const fr = Math.pow(0.928, dt * 60); S.vel[0] *= fr; S.vel[1] *= fr; }
    S.par[0] = lerp(S.par[0], 0.035 * S.ndc[0], 0.08, dt); S.par[1] = lerp(S.par[1], 0.035 * S.ndc[1], 0.08, dt);
    for (let i = 0; i < 4; i++) S.ints[i] = lerp(S.ints[i], i === 0 && S.active[0] >= 0 ? 1 : 0, 0.082, dt);

    const asp = W / H, proj = persp(FOV, asp, 0.001, 1000), cam = [0, 0, S.camZ];
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.f); gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const I = S.intro;
    if (I.on && I.fade > 0) {
      gl.useProgram(P.morph.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, figCur.t); gl.uniform1i(P.morph.u.uT1, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, figPrev.t); gl.uniform1i(P.morph.u.uT2, 1);
      gl.uniform1f(P.morph.u.uMorph, I.morph); gl.uniform1f(P.morph.u.uPix, I.pix); gl.uniform1f(P.morph.u.uFade, I.fade); gl.uniform1f(P.morph.u.uAspect, asp);
      gl.bindVertexArray(qvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (S.ready && S.opacity > 0) {
      const o = off();
      gl.useProgram(P.flat.p);
      gl.uniformMatrix4fv(P.flat.u.uProj, false, proj); gl.uniform3fv(P.flat.u.uCam, cam); gl.uniform1f(P.flat.u.uZ, S.gz - 0.0005); gl.uniform1f(P.flat.u.uS, 11);
      gl.uniform3f(P.flat.u.uColor, .533 * S.opacity, .533 * S.opacity, .533 * S.opacity);
      gl.bindVertexArray(fvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const U = P.cell.u; gl.useProgram(P.cell.p);
      gl.uniformMatrix4fv(U.uProj, false, proj); gl.uniform3fv(U.uCam, cam); gl.uniform2f(U.uOff, o[0], o[1]); gl.uniform1f(U.uZ, S.gz);
      gl.uniform1fv(U.uActive, S.active); gl.uniform1fv(U.uInt, S.ints); gl.uniform1f(U.uOpacity, S.opacity); gl.uniform1f(U.uTime, tn / 1000);
      const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };
      bind(0, textures.c0, U.uC0); bind(1, textures.a0, U.uA0); bind(2, textures.l[0], U.uL0); bind(3, textures.c1, U.uC1); bind(4, textures.a1, U.uA1); bind(5, textures.l[1], U.uL1); bind(6, textures.l[2], U.uL2);
      gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    }
    if (I.on && I.po > 0) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(P.pts.p); const U = P.pts.u;
      gl.uniformMatrix4fv(U.uProj, false, proj); gl.uniform3fv(U.uCam, [0, 0, 3.43]); gl.uniform1f(U.uTime, tn / 1000 * 60); gl.uniform1f(U.uRotY, I.rot);
      gl.uniform1f(U.uGZ, I.pgz); gl.uniform1f(U.uScale, 0.5); gl.uniform1f(U.uViewY, H / 143.2); gl.uniform3fv(U.uOffs, I.offs); gl.uniform1f(U.uOp, I.po);
      gl.bindVertexArray(pvao); gl.drawArrays(gl.POINTS, 0, NP); gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(P.post.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt.t); gl.uniform1i(P.post.u.uScene, 0); gl.uniform1f(P.post.u.uDist, -0.07 * asp);
    gl.bindVertexArray(qvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  YS.grid = {
    state: S,
    setProjects(projs) { const o = S.opacity; const t0 = performance.now(); const step = () => { const t = (performance.now() - t0) / 1000; if (t < 0.25) { S.opacity = o * (1 - t / 0.25); requestAnimationFrame(step); } else if (t < 0.5) { if (!step.done) { step.done = 1; assign(projs); } S.opacity = (t - 0.25) / 0.25; requestAnimationFrame(step); } else S.opacity = 1; }; step(); },
    pause(p) { S.interactive = !p; },
  };
})();
