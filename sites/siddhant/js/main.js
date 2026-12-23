// Your Studio — core: smooth vertical scroll driving a sideways track, loader, ensō menu, nav, cursor ink.
(() => {
  const D = window.SITE, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const FW = 1440, FH = 900, TRACK_W = 16444;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const phone = () => innerWidth < 810;
  const APP = (window.APP = { s: 1, F: 0, hooks: [], t0: performance.now(), ready: false });
  const track = $('#track'), scroller = $('#scroller'), topnav = $('#topnav');

  $$('.sec').forEach((x) => { x.style.left = x.dataset.x + 'px'; x.style.width = x.dataset.w + 'px'; });

  // ---------- art drawn in code: rod brocade + ornaments ----------
  const gold = '#c9a24a', gold2 = '#e6c574';
  const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${gold}" stroke-width="2.2" stroke-linecap="round"><path d="M0 10 C0 2 10 -2 16 4 C18 -4 30 -4 32 4 C38 0 46 6 42 12 C46 16 40 22 34 20 L4 20 C-2 20 -4 14 0 10Z"/><path d="M10 12 C10 8 15 7 17 10 M24 8 C26 5 30 6 30 9"/><path d="M-30 24 H 6 M30 24 H70" stroke="${gold2}" stroke-width="1.4"/></g>`;
  const crane = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 30 C20 18 40 14 58 20 C70 6 88 -2 110 -6 C96 6 86 16 80 26 C92 24 104 26 116 32 C98 34 84 36 70 40 C58 46 40 46 26 40 Z" fill="#f4efe4"/><path d="M58 20 C50 14 44 6 46 -4 C47 -10 52 -12 56 -10" fill="none" stroke="#f4efe4" stroke-width="4" stroke-linecap="round"/><circle cx="55" cy="-10" r="3.2" fill="#c0392b"/><path d="M56 -9 L66 -6" stroke="#2a221c" stroke-width="2"/><path d="M80 26 C92 22 104 14 112 2 M70 40 L60 56 M76 38 L72 58" stroke="#2a221c" stroke-width="2" fill="none"/><path d="M98 -2 C104 -6 110 -7 114 -6" stroke="#2a221c" stroke-width="3"/></g>`;
  const brocade = `<svg viewBox="0 0 120 900" preserveAspectRatio="none"><g fill="${gold}"><rect x="0" y="62" width="74" height="7" rx="2"/><rect x="0" y="78" width="54" height="5" rx="2"/><rect x="0" y="92" width="74" height="7" rx="2"/></g><path d="M6 110 V880" stroke="${gold}" stroke-width="1" opacity=".35"/>${cloud(4, 170, .9)}${crane(-6, 380, .78)}${crane(70, 452, .5)}${cloud(-14, 556, 1.1)}${cloud(28, 612, .8)}<g fill="${gold}"><rect x="0" y="790" width="74" height="6" rx="2"/><rect x="0" y="804" width="50" height="4" rx="2"/></g></svg>`;
  const orn = `<svg viewBox="0 0 135 900" preserveAspectRatio="none"><rect x="0" y="0" width="135" height="22" fill="#2b1a10"/><rect x="0" y="878" width="135" height="22" fill="#2b1a10"/><g fill="none" stroke="${gold}" stroke-width="1.6"><path d="M0 112 H135 M0 118 H135 M0 226 H135 M0 232 H135 M0 782 H135 M0 788 H135"/></g>${cloud(12, 140, 1)}${cloud(70, 176, .8)}${cloud(30, 812, .7)}</svg>`;
  $$('.brocade').forEach((b) => (b.innerHTML = brocade));
  $$('.orn').forEach((b) => (b.innerHTML = orn));
  $$('.rod-l .rod-body, .rod-r .rod-body').forEach((b) => b.insertAdjacentHTML('afterend', '<div class="cap" style="top:0"></div><div class="cap" style="bottom:0"></div>'));

  // ---------- ensō menu ----------
  const list = $('#ensoList');
  list.innerHTML = D.sections.map(([id, , , name], i) => `<li style="--i:${i}"><a href="#${id}" data-go="${id}"><span class="dot"></span>${name}<svg class="ul" viewBox="0 0 100 12" preserveAspectRatio="none"><path d="M2 7 C25 4 60 4 98 6 L97 8.5 C60 9 28 9 3 10Z" fill="#822222"/><circle cx="2" cy="6.6" r="2.4" fill="#822222"/></svg></a></li>`).join('');
  const links = $$('a', list), icon = $('#ensoIcon'), ring = $('#ensoRing'), nsh = $('#nsh');
  let cur = -1;
  const setCur = (i) => {
    if (i === cur) return; cur = i;
    links.forEach((a, k) => a.classList.toggle('cur', k === i));
    const id = D.sections[i][0];
    icon.innerHTML = `<svg viewBox="0 0 24 24"><path d="${D.icons[id]}" fill="none" stroke="#822222" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const nx = D.sections[Math.min(i + 1, D.sections.length - 1)];
    nsh.style.display = i === D.sections.length - 1 ? 'none' : '';
    nsh.innerHTML = (i < 2 ? 'Scroll down' : 'Next: ' + nx[3]) + '<span aria-hidden="true">→</span>';
    nsh.setAttribute('href', '#' + nx[0]); nsh.dataset.go = nx[0];
    nsh.style.animation = 'none'; void nsh.offsetWidth; nsh.style.animation = '';
  };
  $('#ensoBtn').addEventListener('click', () => { const o = list.classList.toggle('open'); $('#ensoBtn').setAttribute('aria-expanded', o); });

  // ---------- scroll ----------
  const lenis = (APP.lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 }));
  const go = (id) => {
    const sec = D.sections.find((x) => x[0] === id); if (!sec) return;
    lenis.scrollTo(Math.min(sec[1] * APP.s, maxScroll()), { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 3) });
  };
  APP.go = go;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-go]'); if (!a) return;
    e.preventDefault(); go(a.dataset.go);
  });
  const maxScroll = () => Math.max(1, TRACK_W * APP.s - innerWidth);
  const layout = () => {
    APP.s = innerHeight / FH;
    scroller.style.height = phone() ? '0px' : TRACK_W * APP.s - innerWidth + innerHeight + 'px';
    const s = Math.min(APP.s, innerWidth / FW);
    topnav.style.transform = `translateX(${(innerWidth - FW * s) / 2}px) scale(${s})`;
    $$('#loader .frame').forEach((f) => (f.style.transform = `translateX(${(innerWidth - FW * APP.s) / 2}px) scale(${APP.s})`));
  };
  addEventListener('resize', layout);

  const render = (S) => {
    const s = APP.s; const F = (APP.F = S / s);
    track.style.transform = `translate3d(${-S}px,0,0) scale(${s})`;
    let i = 0; D.current.forEach((t, k) => { if (F >= t) i = k; });
    setCur(i);
    ring.style.strokeDashoffset = (1 - clamp(S / maxScroll(), 0, 1)).toFixed(4);
    APP.hooks.forEach((h) => h(F));
  };
  const raf = (t) => { lenis.raf(t); if (!phone()) render(lenis.animatedScroll); requestAnimationFrame(raf); };

  // ---------- cursor ink ----------
  const tc = $('#trail'), tx = tc.getContext('2d'); let pts = [];
  const sizeTrail = () => { const d = devicePixelRatio || 1; tc.width = innerWidth * d; tc.height = innerHeight * d; tc.style.width = innerWidth + 'px'; tc.style.height = innerHeight + 'px'; tx.setTransform(d, 0, 0, d, 0, 0); };
  sizeTrail(); addEventListener('resize', sizeTrail);
  addEventListener('mousemove', (e) => pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }));
  const drawTrail = () => {
    const now = performance.now(); pts = pts.filter((p) => now - p.t < 420);
    tx.clearRect(0, 0, innerWidth, innerHeight);
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k], age = (now - b.t) / 420, life = 1 - age;
      const sp = Math.hypot(b.x - a.x, b.y - a.y); if (sp < .5) continue;
      tx.strokeStyle = `rgba(60,60,53,${(0.42 * life).toFixed(3)})`; tx.lineCap = 'round';
      tx.lineWidth = Math.max(0.6, Math.min(6, sp * 0.18) * life + 0.8);
      tx.beginPath(); tx.moveTo(a.x, a.y); tx.lineTo(b.x, b.y); tx.stroke();
    }
    requestAnimationFrame(drawTrail);
  };
  requestAnimationFrame(drawTrail);

  // gold text shimmer follows the pointer
  const jp = $('.jp');
  addEventListener('pointermove', (e) => { jp.style.setProperty('--sx', 30 + (e.clientX / innerWidth) * 40 + '%'); jp.style.setProperty('--sy', 30 + (e.clientY / innerHeight) * 40 + '%'); });

  // ---------- hero word rotator ----------
  const cell = $('#heroRot .rot-cell'); let wi = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const showWord = (first) => {
    const old = cell.querySelector('.write');
    if (old) {
      const g = document.createElement('span'); g.className = 'gone';
      g.innerHTML = [...old.textContent].map((c, k) => `<span class="ch" style="--d:${(k * 0.035 + rnd(0, .12)).toFixed(3)}s;--x:${rnd(-9, 9).toFixed(1)}px;--y:${rnd(-12, 4).toFixed(1)}px">${c === ' ' ? ' ' : c}</span>`).join('');
      old.replaceWith(g); setTimeout(() => g.remove(), 2800);
    }
    const w = document.createElement('span'); w.className = 'write' + (first ? ' now' : ''); w.textContent = D.heroWords[wi % D.heroWords.length]; wi++;
    cell.appendChild(w);
  };

  // ---------- profile viewer ----------
  const pdf = $('#pdf'); document.body.appendChild(pdf);
  const openPdf = (e) => { e && e.preventDefault(); pdf.hidden = false; lenis.stop(); };
  const closePdf = () => { pdf.hidden = true; if (APP.ready) lenis.start(); };
  $$('.js-resume').forEach((b) => b.addEventListener('click', openPdf));
  $('.pdf-x').addEventListener('click', closePdf); $('.pdf-scrim').addEventListener('click', closePdf);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pdf.hidden) closePdf(); });

  // ---------- loader: the closed scroll unrolls ----------
  const L = $('#loader');
  const frame = document.createElement('div'); frame.className = 'frame'; [...L.children].forEach((c) => frame.appendChild(c)); L.appendChild(frame);
  layout();
  history.scrollRestoration = 'manual'; scrollTo(0, 0); lenis.stop();
  const num = $('#ldNum'), tag = $('#ldTag'), rods = $('.ld-rods'), ra = $('.ld-a'), rb = $('.ld-b'), paper = $('.ld-paper');
  const at = (ms, f) => setTimeout(f, ms);
  const T0 = performance.now();
  const count = () => {
    const t = (performance.now() - T0 - 500) / 2350, v = Math.round(clamp(t, 0, 1) * 100);
    num.textContent = v;
    const want = v < 50 ? D.loaderTags[0] : D.loaderTags[1];
    if (tag.textContent !== want) { tag.style.transition = 'none'; tag.style.opacity = 0; tag.style.filter = 'blur(4px)'; tag.textContent = want; void tag.offsetWidth; tag.style.transition = ''; tag.style.opacity = 1; tag.style.filter = 'none'; }
    if (t < 1) requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
  at(3000, () => { $('.ld-count').style.opacity = 0; list.classList.remove('open'); $('#ensoBtn').setAttribute('aria-expanded', false); });
  at(3150, () => ($('.ld-explore').style.opacity = 1));
  at(3900, () => {
    $('.ld-explore').style.opacity = 0;
    rods.style.transition = 'transform .65s cubic-bezier(.65,0,.35,1)'; rods.style.transform = 'scale(1)';
  });
  at(4000, () => $$('.ld-wave').forEach((w) => { w.style.opacity = 1; w.style.transform = 'scale(1)'; }));
  at(5050, () => {
    const tr = 'transform .5s cubic-bezier(.65,0,.35,1)'; ra.classList.add('open'); rb.classList.add('open');
    ra.style.transition = rb.style.transition = tr;
    ra.style.transform = 'translateX(-585px)'; rb.style.transform = 'translateX(585px)';
    paper.style.transition = 'clip-path .5s cubic-bezier(.65,0,.35,1)'; paper.style.clipPath = 'inset(0 135px 0 135px)';
    $$('.ld-wave').forEach((w) => { w.style.transition = 'opacity .5s ease .15s'; w.style.opacity = 0; });
  });
  at(5950, () => {
    document.body.classList.remove('is-loading');
    paper.style.transition = 'opacity .6s ease'; paper.style.opacity = 0;
    L.style.transition = 'background-color .6s'; L.style.backgroundColor = 'transparent';
    rb.style.transition = 'opacity .6s ease, filter .6s ease'; rb.style.opacity = 0; rb.style.filter = 'blur(6px)';
    showWord(true);
    setInterval(() => showWord(false), 4000);
  });
  at(6600, () => { ra.style.transition = 'opacity .35s'; ra.style.opacity = 0; });
  at(7000, () => { L.style.display = 'none'; APP.ready = true; if (pdf.hidden) lenis.start(); });

  if (phone()) { L.style.display = 'none'; document.body.classList.remove('is-loading'); }
  requestAnimationFrame(raf);
})();
