// Inner pages: smooth wheel scroll, reveal-on-view, word-mask text reveals, particle figure renderer (footer / careers).
(() => {
  const YS = window.YS;

  // word masks for big type
  YS.split = (el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
    return el;
  };
  YS.lineStagger = (el, step = 0.08, base = 0) => {
    const ws = [...el.querySelectorAll('.w')]; let top = null, line = -1;
    ws.forEach((w) => { if (w.offsetTop !== top) { top = w.offsetTop; line++; } w.firstChild.style.transitionDelay = `${base + line * step}s`; });
  };

  // reveal on view
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  YS.observe = () => document.querySelectorAll('.rv,.split,.pj-meta').forEach((el) => { if (!el.dataset.obs) { el.dataset.obs = 1; io.observe(el); } });

  // smooth wheel scroll (lerp 0.1), plain scrollTo/keyboard still work
  let target = scrollY, cur = scrollY, ours = false, active = false;
  addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    target = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, target + e.deltaY));
    if (!active) { active = true; cur = scrollY; requestAnimationFrame(step); }
  }, { passive: false });
  const step = () => {
    cur += (target - cur) * 0.1;
    if (Math.abs(target - cur) < 0.5) { cur = target; active = false; }
    ours = true; scrollTo(0, cur);
    if (active) requestAnimationFrame(step);
  };
  addEventListener('scroll', () => { if (!ours && !active) { target = cur = scrollY; } ours = false; });

  // particle figure: the Your Studio "Y" as lit points, slowly turning
  YS.particleFigure = (canvas, { count = 22000, spin = 0.25, scale = 1, tilt = 0 } = {}) => {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, alpha: true });
    if (!gl) return;
    const sdf = (x, y, z) => {
      const cap = (ax, ay, bx, by, r) => { const pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay; const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay))); return Math.hypot(pax - bax * h, pay - bay * h, z) - r; };
      const smin = (a, b, k) => { const h = Math.max(0, Math.min(1, .5 + .5 * (b - a) / k)); return b * (1 - h) + a * h - k * h * (1 - h); };
      let d = cap(0, -1.05, 0, -.05, .3);
      d = smin(d, cap(0, -.1, -.62, .78, .25), .28); d = smin(d, cap(0, -.1, .62, .78, .25), .28);
      d = smin(d, Math.hypot(x / 1.6, (y + 1.1) / .7, z / 1.4) * .26 - .14, .18);
      return Math.min(d, Math.hypot(x, y - 1.08, z) - .24);
    };
    const P = new Float32Array(count * 3), Nn = new Float32Array(count * 3);
    let n = 0, s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    while (n < count) {
      const x = rnd() * 2 - 1, y = rnd() * 2.7 - 1.45, z = rnd() * 1.2 - .6;
      if (Math.abs(sdf(x, y, z)) < .012) {
        const e = .01, nx = sdf(x + e, y, z) - sdf(x - e, y, z), ny = sdf(x, y + e, z) - sdf(x, y - e, z), nz = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1;
        P.set([x, y, z], n * 3); Nn.set([nx / l, ny / l, nz / l], n * 3); n++;
      }
    }
    const vs = `#version 300 es
    in vec3 aP; in vec3 aN; uniform float uT, uS, uA, uTilt; uniform float uPx; out float vL;
    void main(){ float c = cos(uT), s = sin(uT); vec3 p = aP, n = aN; p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz;
      float ct = cos(uTilt), st = sin(uTilt); p.yz = mat2(ct, -st, st, ct) * p.yz; n.yz = mat2(ct, -st, st, ct) * n.yz;
      vL = clamp(dot(n, normalize(vec3(-.4, .6, .7))), 0., 1.) * .85 + .15 * pow(1. - abs(n.z), 2.);
      vL *= step(-0.2, n.z * .5 + .5);
      vec3 q = p * uS; float z = 4. - q.z; gl_Position = vec4(q.x / z * 3.2 / uA, q.y / z * 3.2, 0., 1.); gl_PointSize = uPx; }`;
    const fs = `#version 300 es
    precision highp float; in float vL; out vec4 o; void main(){ vec2 c = 2. * gl_PointCoord - 1.; if (dot(c, c) > 1.) discard; o = vec4(vec3(min(1., vL * 1.35 + .08)), 1.); }`;
    const mkS = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, mkS(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mkS(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    const buf = (arr, name) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); };
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(P, 'aP'); buf(Nn, 'aN');
    const U = (k) => gl.getUniformLocation(pr, k);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let vis = false; new IntersectionObserver((e) => (vis = e[0].isIntersecting)).observe(canvas);
    const t0 = performance.now();
    const loop = () => {
      if (vis) {
        const w = canvas.clientWidth * dpr, h = canvas.clientHeight * dpr;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(pr); gl.bindVertexArray(vao);
        gl.uniform1f(U('uT'), (performance.now() - t0) / 1000 * spin); gl.uniform1f(U('uS'), scale); gl.uniform1f(U('uA'), w / h); gl.uniform1f(U('uTilt'), tilt); gl.uniform1f(U('uPx'), 1.8 * dpr);
        gl.drawArrays(gl.POINTS, 0, count);
      }
      requestAnimationFrame(loop);
    };
    loop();
  };

  YS.footer = (host) => {
    host.insertAdjacentHTML('beforeend', `<footer class="ft"><p class="a">Your Studio®<br>2nd floor<br>The Long Shed<br>14 Harbour Lane<br>Lisbon, 1200-000<br>Portugal</p>
      <canvas class="ft-fig"></canvas><p class="a">YS South®<br>Level 3<br>8 Wattle Street<br>Sydney, 2000<br>NSW<br>Australia</p>
      <div class="ft-bot"><div class="links mono"><a href="#">Privacy policy</a><a href="#">Accessibility</a><a href="#">AI policy</a></div><div class="soc"><span></span><span></span><span></span></div></div></footer>`);
    YS.particleFigure(host.querySelector('.ft-fig'), { count: 30000, spin: 0.3, scale: 0.82 });
  };
})();
