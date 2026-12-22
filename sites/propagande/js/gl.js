/* Your Studio — one fixed WebGL2 canvas behind the page: grainy woven gradient field, eroding title (hero + footer),
   duotone CRT showreel, and a mouse trail that eats the title and smudges the field. Written from scratch. */
(function () {
  const COMMON = `
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
  float fbm2(vec2 p){ float v=0., a=.62; for(int i=0;i<2;i++){ v+=a*noise(p); p=p*2.1+vec2(4.7,1.2); a*=.38; } return v/.856; }
  vec3 pal(float g){
    vec3 c0=vec3(4.,20.,21.)/255., c1=vec3(22.,52.,59.)/255., c2=vec3(90.,118.,120.)/255., c3=vec3(172.,181.,177.)/255., c4=vec3(206.,211.,204.)/255.;
    g=clamp(g,0.,1.);
    if(g<.3) return mix(c0,c1,g/.3);
    if(g<.55) return mix(c1,c2,(g-.3)/.25);
    if(g<.8) return mix(c2,c3,(g-.55)/.25);
    return mix(c3,c4,(g-.8)/.2);
  }`;
  const VS = `#version 300 es
  in vec2 p; uniform vec4 uRect; uniform vec2 uRes; out vec2 vUv;
  void main(){ vUv=p; vec2 px=uRect.xy+p*uRect.zw; vec2 c=px/uRes*2.-1.; gl_Position=vec4(c.x,-c.y,0.,1.); }`;

  const BG = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o;
  uniform vec2 uRes; uniform float uFade, uDpr, uT, uScroll, uDimTop, uDimBot, uServTop, uServBot, uFootTop, uDim2Top;
  uniform sampler2D uTrail;
  ${COMMON}
  float field(vec2 p, float t, float s){
    vec2 q=vec2(fbm2(p*1.0+vec2(s,0.)+t*.55), fbm2(p*1.0+vec2(3.1,s*1.7)-t*.45));
    return fbm2(p*1.15+(q-.5)*1.1+vec2(t*.18,-t*.12)+s);
  }
  void main(){
    vec2 fr=vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr;
    float y=fr.y;
    if(y>uFootTop){ o=vec4(0.,0.,0.,1.); return; }
    float t=uT*.045;
    bool serv = y>=uServTop && y<uServBot;
    vec2 p=fr/uRes.y*1.0;
    float f, g;
    if(serv){
      vec2 c=(fr-vec2(uRes.x*.5,uServTop+uRes.y*.55))/uRes.y;
      float cross=exp(-pow(abs(c.x+.18*sin(c.y*3.+t*4.)),1.3)*7.)*smoothstep(-.6,.25,c.y) + exp(-pow(abs(abs(c.x)-(-c.y*1.4)),1.2)*6.)*smoothstep(.05,-.5,c.y);
      f=field(p+vec2(0.,uServTop/uRes.y*.1), t, 7.3)*.55+cross*.55;
      g=smoothstep(.5,.78,f);
    } else {
      p+=vec2(0.,uScroll/uRes.y*.35);
      f=field(p,t,1.9);
      g=smoothstep(.46,.68,f);
    }
    float tr=texture(uTrail, vec2(fr.x/uRes.x,1.-fr.y/uRes.y)).r;
    g=clamp(g-tr*.75,0.,1.);
    vec3 col;
    bool dim = (y>=uDimTop && y<uDimBot) || y>=uDim2Top;
    if(dim){ col=mix(vec3(1.,10.,7.)/255., vec3(14.,46.,54.)/255., smoothstep(.35,1.,g)*.85); }
    else col=pal(g);
    float gr=hash(floor(fr)+floor(uT*24.)*13.1)-.5;
    float lum=dot(col,vec3(.33));
    col+=gr*(dim? .05 : (.1+.5*lum));
    float wv=sin(fr.x*1.5708*1.0)*sin(fr.y*1.5708*1.0);
    col*=1.+wv*.022*smoothstep(.1,.6,lum);
    vec3 dimc=mix(vec3(1.,10.,7.)/255., vec3(14.,46.,54.)/255., smoothstep(.15,1.,g))+gr*.05;
    o=vec4(mix(dim? col : dimc*.75, col, uFade),1.);
  }`;

  const TITLE = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o;
  uniform sampler2D uSharp, uSoft, uTrail; uniform vec2 uRes; uniform float uDpr, uT, uReveal, uSeed, uClipTop;
  ${COMMON}
  void main(){
    vec2 fr=vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr;
    if(fr.y<uClipTop) discard;
    float s=texture(uSharp,vUv).r, soft=texture(uSoft,vUv).r;
    float big=fbm(fr/130.+uSeed)*.75+fbm(fr/22.+uSeed*2.)*.25;
    float gr=hash(floor(fr)+floor(uT*20.)*7.7);
    float tr=texture(uTrail, vec2(fr.x/uRes.x,1.-fr.y/uRes.y)).r;
    float thr=1.-1.6*uReveal+tr*1.8;
    float keep=soft*.4+(big-.5)*2.5+(gr-.5)*.08-thr;
    float edge=s+(gr-.5)*.55;
    if(edge<.5 || keep<0.) discard;
    o=vec4(vec3(.985),1.);
  }`;

  const REEL = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o;
  uniform sampler2D uTex; uniform vec2 uRes; uniform float uDpr, uT, uHover, uClipTop; uniform vec2 uTilt;
  ${COMMON}
  void main(){
    vec2 fr=vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr;
    if(fr.y<uClipTop) discard;
    vec2 uv=vUv*2.-1.;
    uv/=1.-uHover*.07;
    uv+=uTilt*uv.yx*.05;
    float k=.045+uHover*.05;
    vec2 d=uv*(1.+k*uv.yx*uv.yx);
    vec2 q=abs(d)-vec2(1.-.05); float sd=length(max(q,0.))-.05;
    if(sd>0.) discard;
    vec2 tuv=d*.5+.5;
    vec3 c=texture(uTex,tuv).rgb;
    float l=dot(c,vec3(.299,.587,.114));
    l=pow(smoothstep(.02,.95,l),1.35);
    vec3 col=pal(.18+l*.72);
    float gr=hash(floor(fr)+floor(uT*24.)*5.3)-.5;
    col+=gr*(.08+.35*dot(col,vec3(.33)));
    float wv=sin(fr.x*1.5708)*sin(fr.y*1.5708);
    col*=1.+wv*.08;
    col*=smoothstep(.0,-.06,sd)*.25+.75;
    o=vec4(col,1.);
  }`;

  const TRAIL = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o;
  uniform sampler2D uPrev; uniform vec2 uA, uB; uniform float uS, uAsp, uDecay;
  void main(){
    float prev=texture(uPrev,vUv).r*uDecay;
    vec2 p=vUv*vec2(uAsp,1.), a=uA*vec2(uAsp,1.), b=uB*vec2(uAsp,1.);
    vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.); float d=length(pa-ba*h);
    float s=exp(-d*d/.0022)*uS;
    o=vec4(min(1.,prev+s),0.,0.,1.);
  }`;

  let gl, cv, W = 0, H = 0, dpr = 1, quad, P = {}, trail = [], ti = 0, tex = {}, ok = false;

  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function prog(fs) {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function mkTex(src, linear = true) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return t;
  }
  function mkTarget(w, h) {
    const t = mkTex(null); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f, w, h };
  }

  // text masks: sharp (1px soften) + soft (blurred, for erosion) — sized to the given css width
  function makeTitle(text, cssW) {
    const s = Math.min(2, window.devicePixelRatio || 1), font = 'YS-Bold';
    const m = document.createElement('canvas').getContext('2d');
    m.font = `800 200px ${font}`; m.letterSpacing = '3px';
    const mt = m.measureText(text), tw = mt.width, asc = mt.actualBoundingBoxAscent, desc = Math.max(0, mt.actualBoundingBoxDescent);
    const lx = mt.actualBoundingBoxLeft, rx = mt.actualBoundingBoxRight, inkW = lx + rx;
    const k = cssW / inkW, pad = 24;
    const cw = Math.ceil((cssW + pad * 2) * s), ch = Math.ceil(((asc + desc) * k + pad * 2) * s);
    const draw = (blur) => {
      const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); x.filter = blur ? `blur(${blur * s}px)` : 'none';
      x.fillStyle = '#fff'; x.font = `800 ${200 * k * s}px ${font}`; x.letterSpacing = `${3 * k * s}px`;
      x.fillText(text, (pad + lx * k) * s, (pad + asc * k) * s); return c;
    };
    return { sharp: draw(0.8), soft: draw(9), w: cssW + pad * 2, h: (asc + desc) * k + pad * 2, pad, cap: asc * k };
  }

  const G = {
    init(canvas) {
      cv = canvas; gl = cv.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
      if (!gl) return false;
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      P.bg = prog(BG); P.title = prog(TITLE); P.reel = prog(REEL); P.trail = prog(TRAIL);
      trail = [mkTarget(192, 120), mkTarget(192, 120)];
      tex.reel = mkTex(null);
      ok = true; this.resize(); return true;
    },
    resize() {
      if (!ok) return; dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = cv.clientHeight || innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    },
    setTitle(text, cssW) {
      if (!ok) return null; const T = makeTitle(text, cssW);
      if (tex.sharp) { gl.deleteTexture(tex.sharp); gl.deleteTexture(tex.soft); }
      tex.sharp = mkTex(T.sharp); tex.soft = mkTex(T.soft); tex.T = T; return T;
    },
    frame(S) {
      if (!ok) return;
      const u = (p, n, ...v) => { const l = p.u[n]; if (l == null) return; if (v.length === 1) gl.uniform1f(l, v[0]); else if (v.length === 2) gl.uniform2f(l, v[0], v[1]); else gl.uniform4f(l, v[0], v[1], v[2], v[3]); };
      // trail
      const a = trail[ti], b = trail[1 - ti]; ti = 1 - ti;
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); gl.useProgram(P.trail.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(P.trail.u.uPrev, 0);
      u(P.trail, 'uRect', 0, 0, 1, 1); u(P.trail, 'uRes', 1, 1);
      u(P.trail, 'uA', S.mouse.px / W, S.mouse.py / H); u(P.trail, 'uB', S.mouse.x / W, S.mouse.y / H);
      u(P.trail, 'uS', S.mouse.s); u(P.trail, 'uAsp', W / H); u(P.trail, 'uDecay', S.decay);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
      const common = (p) => { u(p, 'uRes', W, H); u(p, 'uDpr', dpr); u(p, 'uT', S.t); };
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, b.t);
      // background
      gl.useProgram(P.bg.p); common(P.bg); u(P.bg, 'uRect', 0, 0, W, H); gl.uniform1i(P.bg.u.uTrail, 2);
      const z = S.zones; u(P.bg, 'uScroll', S.scroll); u(P.bg, 'uFade', S.fade); u(P.bg, 'uDimTop', z.dimTop); u(P.bg, 'uDimBot', z.dimBot);
      u(P.bg, 'uServTop', z.servTop); u(P.bg, 'uServBot', z.servBot); u(P.bg, 'uFootTop', z.footTop); u(P.bg, 'uDim2Top', z.dim2Top);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      // showreel
      if (S.reel && S.reel.r[1] < H && S.reel.r[1] + S.reel.r[3] > 0) {
        gl.useProgram(P.reel.p); common(P.reel);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.reel);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.reel.canvas);
        gl.uniform1i(P.reel.u.uTex, 1); u(P.reel, 'uRect', ...S.reel.r); u(P.reel, 'uHover', S.reel.hover); u(P.reel, 'uTilt', S.reel.tx, S.reel.ty);
        u(P.reel, 'uClipTop', S.reel.clip || -1e5);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      // titles
      if (tex.T) {
        gl.useProgram(P.title.p); common(P.title);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.sharp); gl.uniform1i(P.title.u.uSharp, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.soft); gl.uniform1i(P.title.u.uSoft, 1);
        gl.uniform1i(P.title.u.uTrail, 2);
        for (const ti of S.titles) {
          if (ti.reveal <= 0 || ti.r[1] > H || ti.r[1] + ti.r[3] < 0) continue;
          u(P.title, 'uRect', ...ti.r); u(P.title, 'uReveal', ti.reveal); u(P.title, 'uSeed', ti.seed); u(P.title, 'uClipTop', ti.clip || -1e5);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }
    },
    get T() { return tex.T; },
  };
  window.GLR = G;
})();
