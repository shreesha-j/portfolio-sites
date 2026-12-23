// Inner pages (about, case study): same hand-scroll template, shorter track, no loader.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const track = $('#track'), scroller = $('#scroller'), topnav = $('#topnav');
  const W = +track.dataset.w, ROOT = document.body.dataset.root || '../';
  $$('.sec').forEach((x) => { x.style.left = x.dataset.x + 'px'; x.style.width = x.dataset.w + 'px'; });
  $('.rod-r').style.left = W - 120 + 'px'; track.style.width = W + 'px';
  const gold = '#c9a24a';
  const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${gold}" stroke-width="2.2" stroke-linecap="round"><path d="M0 10 C0 2 10 -2 16 4 C18 -4 30 -4 32 4 C38 0 46 6 42 12 C46 16 40 22 34 20 L4 20 C-2 20 -4 14 0 10Z"/><path d="M-30 24 H 6 M30 24 H70" stroke-width="1.4"/></g>`;
  const crane = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 30 C20 18 40 14 58 20 C70 6 88 -2 110 -6 C96 6 86 16 80 26 C92 24 104 26 116 32 C98 34 84 36 70 40 C58 46 40 46 26 40 Z" fill="#f4efe4"/><path d="M58 20 C50 14 44 6 46 -4 C47 -10 52 -12 56 -10" fill="none" stroke="#f4efe4" stroke-width="4" stroke-linecap="round"/><circle cx="55" cy="-10" r="3.2" fill="#c0392b"/></g>`;
  const brocade = `<svg viewBox="0 0 120 900" preserveAspectRatio="none"><g fill="${gold}"><rect x="0" y="62" width="74" height="7" rx="2"/><rect x="0" y="78" width="54" height="5" rx="2"/><rect x="0" y="92" width="74" height="7" rx="2"/></g>${cloud(4, 170, .9)}${crane(-6, 380, .78)}${cloud(-14, 556, 1.1)}${cloud(28, 612, .8)}<g fill="${gold}"><rect x="0" y="790" width="74" height="6" rx="2"/></g></svg>`;
  $$('.brocade').forEach((b) => (b.innerHTML = brocade));
  $$('.rod-body').forEach((b) => b.insertAdjacentHTML('afterend', '<div class="cap" style="top:0"></div><div class="cap" style="bottom:0"></div>'));
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  let s = 1;
  const layout = () => { s = innerHeight / 900; scroller.style.height = W * s - innerWidth + innerHeight + 'px'; const k = Math.min(s, innerWidth / 1440); if (topnav) topnav.style.transform = `translateX(${(innerWidth - 1440 * k) / 2}px) scale(${k})`; };
  layout(); addEventListener('resize', layout);
  const ring = $('#ensoRing');
  const raf = (t) => { lenis.raf(t); const S = lenis.animatedScroll; track.style.transform = `translate3d(${-S}px,0,0) scale(${s})`; if (ring) ring.style.strokeDashoffset = (1 - Math.min(1, S / Math.max(1, W * s - innerWidth))).toFixed(4); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  // footer rotator
  const fr = $('#frot');
  if (fr) {
    const lines = JSON.parse(fr.dataset.lines), out = $('.fr-cell', fr); let i = 0;
    const show = (dir) => { const o = $('.fr-out:not(.fr-gone)', out); if (o) { o.classList.add('fr-gone'); o.style.setProperty('--dir', dir); setTimeout(() => o.remove(), 500); }
      const p = document.createElement('p'); p.className = 'fr-out'; p.innerHTML = lines[i].split(' ').map((w, k) => `<span class="fr-word" style="--i:${k}">${w}</span>`).join(' '); out.appendChild(p); };
    show(1);
    $('.next', fr).addEventListener('click', () => { i = (i + 1) % lines.length; show(1); });
    $('.prev', fr).addEventListener('click', () => { i = (i - 1 + lines.length) % lines.length; show(-1); });
    setInterval(() => { i = (i + 1) % lines.length; show(1); }, 4500);
  }
  scrollTo(0, 0);
})();
