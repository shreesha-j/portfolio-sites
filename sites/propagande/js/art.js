/* Your Studio — code-drawn art: project data, mini website mock-ups (asset thumbnails + hover previews) and the showreel. */
(function () {
  const CASES = [
    { name: 'Aerolune', img: 'assets/case1.jpg', awards: 'Build of the Day — Craft Award', year: '2025', k: 'AGENCY', v: 'Northfold', n: 7, word: 'aerolune', pal: ['#0b0b0b', '#f3efe7', '#e2742f'] },
    { name: 'Fields', img: 'assets/case2.jpg', awards: 'Build of the Day — Craft Award', year: '2025', k: 'DESIGNER', v: 'Atelier Mora', n: 6, word: 'fields', pal: ['#f4f1ea', '#141414', '#2f45ff'] },
    { name: 'Caravane', img: 'assets/case3.jpg', awards: 'Build of the Month — Craft Award', year: '2025', k: 'Agency', v: 'Northfold', n: 5, word: 'caravane', pal: ['#120c09', '#f1e6d8', '#d9884a'] },
    { name: 'roll', img: 'assets/case4.jpg', awards: 'Build of the Day — Craft Award', year: '2024', k: 'DESIGNER', v: 'Pale Fire Co.', n: 10, word: 'roll', pal: ['#f2f2ef', '#101010', '#9fc2e6'] },
    { name: 'Vitreum', img: 'assets/case5.jpg', awards: 'Build of the Day — Craft Award', year: '2025', k: 'AGENCY', v: 'Savant & Co', n: 7, word: 'vitreum', pal: ['#eef4f7', '#0e1a22', '#7fb4cf'] },
    { name: 'Orbit 9', img: 'assets/case6.jpg', awards: 'Build of the Day — Craft Award', year: '2026', k: 'AGENCY', v: 'Unlit Studio', n: 5, word: 'orbit 9', pal: ['#06121f', '#e8f0f7', '#4f8fd0'] },
  ];
  const WORDS = ['Journal', 'Venture', 'Index', 'Studio', 'Archive', 'Process', 'Field notes', 'Contact', 'Motion', 'Shop'];

  // seeded random
  const rnd = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  // draw a website mock-up in a 400x300 design space
  function drawMock(ctx, w, h, ci, i, img) {
    const c = CASES[ci], [bg, fg, acc] = c.pal, R = rnd(ci * 97 + i * 13 + 5);
    ctx.save(); ctx.scale(w / 400, h / 300);
    const kind = (i + ci) % 7;
    const dark = kind % 2 === 0;
    const B = dark ? bg : fg, F = dark ? fg : bg;
    ctx.fillStyle = kind === 4 ? '#fbfbf9' : (kind === 6 ? '#000' : B); ctx.fillRect(0, 0, 400, 300);
    const T = (txt, x, y, size, col, font = 'YS-Semi', al = 'left') => { ctx.fillStyle = col; ctx.font = `${size}px ${font}, sans-serif`; ctx.textAlign = al; ctx.fillText(txt, x, y); };
    const lines = (x, y, n, wmax, col, gap = 5) => { ctx.fillStyle = col; for (let k = 0; k < n; k++) ctx.fillRect(x, y + k * gap, wmax * (0.55 + R() * 0.45), 1.6); };
    const photo = (x, y, ww, hh, zoom = 1) => {
      if (img && img.complete && img.naturalWidth) {
        const iw = img.naturalWidth, ih = img.naturalHeight, r = ww / hh;
        let sw = iw / zoom, sh = sw / r; if (sh > ih) { sh = ih / zoom; sw = sh * r; }
        const sx = (iw - sw) * R(), sy = (ih - sh) * R();
        ctx.drawImage(img, sx, sy, sw, sh, x, y, ww, hh);
      } else { ctx.fillStyle = acc; ctx.fillRect(x, y, ww, hh); }
    };
    // nav
    const navCol = kind === 4 ? '#111' : F;
    T(c.word, 12, 16, 9, navCol, 'YS-Bold');
    for (let k = 0; k < 4; k++) { ctx.fillStyle = navCol; ctx.globalAlpha = .7; ctx.fillRect(220 + k * 40, 11, 22, 2); }
    ctx.globalAlpha = 1;
    if (kind === 0) { // big wordmark
      T(c.word, 14, 66, 58, F, 'YS-Bold');
      photo(14, 140, 180, 130, 1.4); lines(214, 150, 8, 160, F); T('Selected work', 214, 260, 11, acc);
    } else if (kind === 1) { // split with photo
      photo(200, 0, 200, 300, 1.2); T(WORDS[i % WORDS.length], 14, 120, 36, F, 'YS-Bold');
      lines(14, 150, 6, 150, F); ctx.fillStyle = acc; ctx.fillRect(14, 240, 70, 22);
    } else if (kind === 2) { // white grid of cards
      for (let k = 0; k < 8; k++) { const x = 14 + (k % 4) * 95, y = 50 + Math.floor(k / 4) * 120; photo(x, y, 85, 80, 2 + R()); lines(x, y + 90, 3, 70, F, 6); }
    } else if (kind === 3) { // centered menu list
      for (let k = 0; k < 14; k++) T(WORDS[(k + i) % WORDS.length], 200, 52 + k * 15, 10, k === 6 ? acc : F, 'YS-Semi', 'center');
    } else if (kind === 4) { // headline + strip
      T(WORDS[(i + 3) % WORDS.length], 14, 100, 62, '#111', 'YS-Semi');
      lines(14, 120, 3, 80, '#111'); photo(60, 190, 280, 110, 1.6);
    } else if (kind === 5) { // black, big word
      T(WORDS[(i + 1) % WORDS.length], 200, 120, 60, F, 'YS-Semi', 'center');
      T('Make it last. Ship it well.', 200, 150, 10, F, 'YS-Semi', 'center');
      for (let k = 0; k < 7; k++) { ctx.strokeStyle = F; ctx.globalAlpha = .5; ctx.strokeRect(40 + k * 46, 180, 40, 28); }
      ctx.globalAlpha = 1; lines(40, 240, 3, 320, F, 8);
    } else { // three columns text on black
      T('We build tools for slow, careful growth.', 14, 50, 13, '#eee');
      for (let k = 0; k < 3; k++) lines(14 + k * 130, 80, 10, 110, '#ddd', 7);
      photo(14, 170, 372, 110, 1.3);
    }
    ctx.restore();
  }

  // showreel: 8 segments of 6 s (48 s loop) of mock-ups and photos with slow pushes
  function drawReel(ctx, w, h, t, imgs) {
    const seg = 6, k = Math.floor(t / seg) % 8, f = (t % seg) / seg;
    const ci = k % 6, img = imgs[ci];
    ctx.save();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    if (k % 4 !== 1 && img && img.complete && img.naturalWidth) {
      const s = 1.08 + f * 0.12, iw = img.naturalWidth, ih = img.naturalHeight, r = w / h;
      let sw = iw / s, sh = sw / r; if (sh > ih / s) { sh = ih / s; sw = sh * r; }
      ctx.drawImage(img, (iw - sw) * (0.3 + 0.4 * f), (ih - sh) / 2, sw, sh, 0, 0, w, h);
      ctx.fillStyle = '#fff'; ctx.font = `${Math.round(h * 0.11)}px YS-Semi, sans-serif`; ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, f * 4, (1 - f) * 4);
      ctx.fillText(['We build what moves', 'Slow light, fast code', 'Made to be touched', 'Built with care'][Math.floor(k / 2)], w / 2, h * 0.82);
      ctx.globalAlpha = 1;
    } else {
      // a mock-up page scrolling past, framed like a screen capture
      const mw = w * (0.86 - 0.06 * f), mh = mw * 0.75, x = (w - mw) / 2, y = h * 0.08 - f * mh * 0.35;
      ctx.fillStyle = '#1b1c1c'; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, mw, mh * 1.4, 14); ctx.clip();
      ctx.translate(x, y); drawMock(ctx, mw, mh, ci, k + 2, img); ctx.translate(0, mh); drawMock(ctx, mw, mh * 0.4, ci, k + 5, img);
      ctx.restore();
      ctx.fillStyle = '#d8d8d4'; ctx.font = `${Math.round(h * 0.16)}px YS-Semi, sans-serif`; ctx.textAlign = 'left';
      ctx.fillText(CASES[ci].word, x, h * 0.95);
    }
    ctx.restore();
  }

  window.ART = { CASES, drawMock, drawReel };
})();
