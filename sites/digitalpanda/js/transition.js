// Page transitions: a pale panel rises from the bottom (0.6 s, cubic-bezier(.76,0,.24,1)), holds 0.35 s, then the
// browser navigates; the arriving page starts covered and dissolves the cover away in pixel blocks, top to bottom.
(function () {
  'use strict';
  const KEY = 'ys:vt', COVER = 600, HOLD = 350;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const overlay = document.createElement('div'); overlay.className = 'vt-overlay'; overlay.setAttribute('aria-hidden', 'true');
  const add = () => document.body.appendChild(overlay);
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);

  function linkFrom(e) {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return null;
    if (a.hostname !== location.hostname || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-vt-ignore')) return null;
    const h = a.getAttribute('href') || ''; if (h.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(h)) return null;
    if (a.pathname === location.pathname && a.search === location.search) return null;
    return a;
  }
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = linkFrom(e); if (!a || reduced()) return;
    e.preventDefault();
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (er) {}
    overlay.classList.add('is-active');
    setTimeout(() => { location.href = a.href; }, COVER + HOLD);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) overlay.classList.remove('is-active'); });

  // arrival: cover dissolves in 15 px blocks with a ragged front, top to bottom, over 0.6 s
  let flag = null; try { flag = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (er) {}
  if (flag && Date.now() - +flag < 15000 && !reduced()) {
    const cv = document.createElement('canvas'); cv.className = 'vt-arrive';
    const put = () => { document.body.appendChild(cv); run(); };
    if (document.body) put(); else document.addEventListener('DOMContentLoaded', put);
    function run() {
      const B = 15, W = Math.ceil(innerWidth / B), H = Math.ceil(innerHeight / B); cv.width = W; cv.height = H;
      cv.style.cssText = 'image-rendering:pixelated;width:100vw;height:100vh;background:none';
      const c = cv.getContext('2d'); const noise = new Float32Array(W * H).map(() => Math.random());
      const t0 = performance.now(), ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      (function frame(now) {
        const k = ease(Math.min(1, (now - t0) / COVER)); c.clearRect(0, 0, W, H); c.fillStyle = '#f6efff';
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const front = k * 1.35 * H - noise[y * W + x] * H * .35; if (y > front) c.fillRect(x, y, 1, 1); }
        if (k < 1) requestAnimationFrame(frame); else cv.remove();
      })(t0);
    }
  }
})();
