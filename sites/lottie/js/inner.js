/* inner pages: star cursor + sparkle trail, hover menu (same behaviour as the home page) */
(() => {
  const cur = document.getElementById('cursor'), tr = document.getElementById('trail'), g = tr.getContext('2d'), parts = [];
  let lx = null, ly = null, acc = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); tr.width = innerWidth * d; tr.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  addEventListener('pointermove', (e) => {
    const x = e.clientX, y = e.clientY; cur.style.transform = `translate(${x}px, ${y}px)`;
    if (lx !== null) { acc += Math.hypot(x - lx, y - ly); while (acc > 11) { acc -= 11; parts.push({ x, y, t: performance.now() }); } }
    lx = x; ly = y;
  }, { passive: true });
  const loop = (now) => {
    g.clearRect(0, 0, innerWidth, innerHeight); g.fillStyle = '#f2edc7';
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i], a = (now - p.t) / 600; if (a >= 1) { parts.splice(i, 1); continue; } g.globalAlpha = (1 - a) * .8; g.beginPath(); g.arc(p.x, p.y + a * 4, 1.6 * (1 - a * .4), 0, 7); g.fill(); }
    g.globalAlpha = 1; requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const m = document.getElementById('menu'); let t = 0;
  m.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); m.classList.add('open'); } });
  m.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') t = setTimeout(() => m.classList.remove('open'), 120); });
  m.querySelector('.mt').addEventListener('click', () => m.classList.toggle('open'));
})();
