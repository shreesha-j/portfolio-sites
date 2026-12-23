// Code-drawn art for Your Studio: client marks, case thumbnails (+ their hover "videos"), CD discs, avatars, blog covers.
(function () {
  const TAU = Math.PI * 2;
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---------- client marks (86x36 svg) ----------
  const marks = [
    (n) => `<svg viewBox="0 0 86 36" width="86" height="36"><text x="0" y="25" font-family="Georgia,serif" font-weight="700" font-size="17" letter-spacing="-.5" fill="#05010e">${n}</text></svg>`,
    (n) => `<svg viewBox="0 0 86 36" width="86" height="36"><path d="M2 12h10l-4 12H0z" fill="#05010e"/><text x="15" y="23" font-family="Inter,Arial" font-weight="800" font-size="12" fill="#05010e">${n}</text></svg>`,
    (n) => `<svg viewBox="0 0 86 36" width="86" height="36"><text x="0" y="24" font-family="Wide Sub,Arial" font-stretch="125%" font-weight="800" font-size="15" letter-spacing="1" fill="#05010e">${n}</text><circle cx="80" cy="18" r="4" fill="none" stroke="#05010e" stroke-width="2.4"/></svg>`,
    (n) => `<svg viewBox="0 0 86 36" width="86" height="36"><circle cx="8" cy="18" r="7" fill="#05010e"/><path d="M5 18h6" stroke="#fff" stroke-width="2"/><text x="19" y="22.5" font-family="Inter,Arial" font-weight="800" font-size="11" fill="#05010e">${n}</text></svg>`,
    (n) => `<svg viewBox="0 0 86 36" width="86" height="36"><text x="2" y="24" font-family="Georgia,serif" font-style="italic" font-size="17" fill="#05010e">${n}</text><path d="M2 28c20-4 50-4 70 0" stroke="#05010e" fill="none"/></svg>`,
    (n) => `<svg viewBox="0 0 86 36" width="86" height="36"><path d="M9 9l8 9-8 9-8-9z" fill="none" stroke="#05010e" stroke-width="2.6"/><text x="21" y="24.5" font-family="Wide Sub,Arial" font-stretch="125%" font-weight="900" font-size="15" fill="#05010e">${n.toUpperCase()}</text></svg>`,
    (n) => `<svg viewBox="0 0 86 36" width="86" height="36"><text x="0" y="25" font-family="Wide Sub,Arial" font-stretch="125%" font-weight="900" font-size="16" letter-spacing="-.5" fill="#05010e">${n}</text></svg>`,
    (n) => `<svg viewBox="0 0 86 36" width="86" height="36"><rect x="1" y="11" width="14" height="14" rx="2" transform="rotate(45 8 18)" fill="none" stroke="#05010e" stroke-width="2"/><text x="20" y="22.5" font-family="Inter,Arial" font-weight="600" font-size="11.5" fill="#05010e">${n}</text></svg>`
  ];

  // ---------- case thumbnails: each draws a frame at time t (seconds) ----------
  function phone(c, x, y, w, h, rot, screen, t) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = w * .25; c.shadowOffsetY = w * .08;
    rr(c, -w / 2, -h / 2, w, h, w * .16); c.fillStyle = '#111'; c.fill(); c.shadowColor = 'transparent';
    rr(c, -w / 2 + w * .05, -h / 2 + w * .05, w * .9, h - w * .1, w * .12); c.save(); c.clip();
    c.fillStyle = screen.bg; c.fillRect(-w / 2, -h / 2, w, h);
    screen.draw(c, -w / 2 + w * .05, -h / 2 + w * .05, w * .9, h - w * .1, t);
    c.restore(); c.restore();
  }
  function appRows(accent) {
    return { bg: '#fff', draw(c, x, y, w, h, t) {
      c.fillStyle = accent; c.fillRect(x, y, w, h * .3);
      c.fillStyle = '#fff'; c.font = `700 ${w * .11}px Inter,Arial`; c.fillText('Balance', x + w * .1, y + h * .12);
      c.font = `800 ${w * .16}px Inter,Arial`; c.fillText('$ ' + (2480 + Math.round(t * 37) % 900).toLocaleString('en-US'), x + w * .1, y + h * .23);
      for (let i = 0; i < 6; i++) {
        const yy = y + h * .36 + i * h * .1;
        c.fillStyle = '#f1eef6'; rr(c, x + w * .08, yy, w * .84, h * .075, w * .04); c.fill();
        c.fillStyle = i % 2 ? accent : '#05010e'; c.beginPath(); c.arc(x + w * .18, yy + h * .037, w * .045, 0, TAU); c.fill();
        c.fillStyle = '#a8a2b4'; c.fillRect(x + w * .3, yy + h * .025, w * (.25 + ((i * 37) % 30) / 100), h * .012);
      }
    } };
  }
  const caseArt = {
    coral: [
      (c, w, h, t) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ff8a8f'); g.addColorStop(1, '#e8304f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,255,255,${.06 + i * .02})`; rr(c, w * (.05 + i * .17) + Math.sin(t + i) * 6, h * (.55 - i * .06), w * .22, h * .9, 18); c.fill(); }
        phone(c, w * .5, h * .58 + Math.sin(t * 1.3) * 4, w * .26, h * .98, -.05 + Math.sin(t * .8) * .03, appRows('#e8304f'), t); },
      (c, w, h, t) => { c.fillStyle = '#0d0a0d'; c.fillRect(0, 0, w, h);
        const g = c.createRadialGradient(w * .5, h * .5, 10, w * .5, h * .5, w * .5); g.addColorStop(0, 'rgba(232,48,79,.35)'); g.addColorStop(1, 'rgba(232,48,79,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        phone(c, w * .52, h * .52, w * .2, h * .8, .45 + Math.sin(t * .9) * .08, appRows('#ff3d63'), t); },
      (c, w, h, t) => { c.fillStyle = '#e02447'; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 4; k++) { const x = w * (.2 + k * .2), y = h * (.45 + (k % 2) * .18) + Math.sin(t * 1.1 + k) * 5; phone(c, x, y, w * .17, h * .72, 0, k === 1 ? { bg: '#e02447', draw(c2, x2, y2, w2, h2) { c2.fillStyle = '#fff'; c2.font = `800 ${w2 * .2}px Wide Sub,Arial`; c2.fillText('tw.', x2 + w2 * .25, y2 + h2 * .55); } } : appRows('#e02447'), t); } }
    ],
    pop: [
      (c, w, h, t) => { c.fillStyle = '#0b0b0f'; c.fillRect(0, 0, w, h);
        const cols = ['#1f4bff', '#0b0b0f', '#fff', '#1f4bff']; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.fillStyle = cols[(i + j) % 4]; c.fillRect(w * .3 + i * w * .18, j * h * .34, w * .17, h * .33); }
        c.strokeStyle = '#fff'; c.lineWidth = 10; c.beginPath(); c.arc(w * .55 + Math.sin(t) * 8, h * .5, h * .32, -1 + t * .4, 1.6 + t * .4); c.stroke();
        c.fillStyle = '#fff'; rr(c, w * .04, h * .55, w * .3, h * .38, 8); c.fill(); c.fillStyle = '#0b0b0f'; c.font = `800 ${h * .09}px Inter,Arial`; c.fillText('Build', w * .07, h * .72); c.fillText('in motion', w * .07, h * .83); },
      (c, w, h, t) => { const s = h / 4; const pal = ['#ff7a1a', '#22c55e', '#ff4fd8', '#0b0b0f'];
        for (let i = 0; i < Math.ceil(w / s) + 1; i++) for (let j = 0; j < 4; j++) { const k = (i * 3 + j * 5) % 4, x = i * s, y = j * s; c.fillStyle = pal[k]; c.fillRect(x, y, s, s); c.fillStyle = pal[(k + 2) % 4];
          const p = (t * .6 + i * .3 + j * .2) % 2; c.beginPath(); if ((i + j) % 2) { c.moveTo(x, y); c.lineTo(x + s, y); c.lineTo(x, y + s * Math.min(1, p)); } else { c.arc(x + s / 2, y + s / 2, s * .32 * (0.6 + .4 * Math.abs(Math.sin(t + i))), 0, TAU); } c.fill(); } },
      (c, w, h, t) => { c.fillStyle = '#05050a'; c.fillRect(0, 0, w, h);
        c.save(); c.translate(w * .55, h * .7); c.rotate(t * .25); c.strokeStyle = '#3d6bff'; c.shadowColor = '#3d6bff'; c.shadowBlur = 24; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-h * .5, h * .2); c.lineTo(0, -h * .45); c.lineTo(h * .5, h * .2); c.stroke(); c.restore();
        const g = c.createLinearGradient(0, h, 0, h * .4); g.addColorStop(0, 'rgba(61,107,255,.35)'); g.addColorStop(1, 'rgba(61,107,255,0)'); c.fillStyle = g; c.fillRect(0, h * .4, w, h * .6); }
    ],
    night: [
      (c, w, h, t) => { c.fillStyle = '#121214'; c.fillRect(0, 0, w, h); const s = w / 9;
        for (let i = -1; i < 10; i++) for (let j = -1; j < 6; j++) { const x = i * s + ((t * 10) % s), y = j * s * .8 + (i % 2) * s * .4; const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, '#2b2b30'); g.addColorStop(1, '#0c0c0e'); c.fillStyle = g; rr(c, x + 4, y + 4, s - 8, s * .8 - 8, 6); c.fill(); }
        c.fillStyle = 'rgba(0,0,0,.6)'; rr(c, w * .3, h * .36, w * .4, h * .28, 6); c.fill(); c.fillStyle = '#e8e8ef'; c.font = `700 ${h * .05}px Inter,Arial`; c.fillText('NETWORKS THAT', w * .34, h * .47); c.fillText('JUST CONNECT', w * .34, h * .55); },
      (c, w, h, t) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c9622a'); g.addColorStop(.6, '#f29a54'); g.addColorStop(1, '#3a1d10'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = '#1b0f0a'; c.fillRect(0, h * .72, w, h * .28);
        for (let k = 0; k < 3; k++) { const x = w * (.18 + k * .3), y = h * .44; c.fillStyle = '#14141a'; rr(c, x, y, w * .26, h * .3, 5); c.fill(); c.fillStyle = '#26262f'; rr(c, x + 5, y + 5, w * .26 - 10, h * .3 - 10, 3); c.fill();
          c.fillStyle = '#f29a54'; c.fillRect(x + 12, y + 14, (w * .26 - 24) * (.4 + .3 * Math.sin(t + k)), 4); c.fillStyle = '#8a8aa0'; for (let r = 0; r < 4; r++) c.fillRect(x + 12, y + 26 + r * 9, w * .14, 3); } },
      (c, w, h, t) => { c.fillStyle = '#0d0d10'; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w * .5, h * .5, 0, w * .5, h * .5, w * .4); g.addColorStop(0, '#2a2a33'); g.addColorStop(1, '#0d0d10'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        phone(c, w * .5, h * .55 + Math.sin(t) * 3, w * .17, h * .75, -.08, { bg: '#ff7a2a', draw(c2, x, y, ww, hh, tt) { c2.fillStyle = '#fff'; c2.font = `800 ${ww * .14}px Inter,Arial`; c2.fillText('halvex', x + ww * .14, y + hh * .2); for (let r = 0; r < 5; r++) { c2.fillStyle = 'rgba(255,255,255,.75)'; rr(c2, x + ww * .1, y + hh * (.32 + r * .12), ww * .8 * (.5 + .5 * Math.abs(Math.sin(tt + r))), hh * .06, 4); c2.fill(); } } }, t); }
    ]
  };

  // ---------- holographic CD ----------
  function disc(size) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'); const R = size / 2;
    c.translate(R, R);
    const cg = c.createConicGradient(0, 0, 0);
    const st = ['#e9eef2', '#b8ffd9', '#7de0ff', '#d0c8ff', '#ffb8f0', '#fff6c4', '#e9eef2', '#a8ffc8', '#8fd8ff', '#f0b8ff', '#ffe4a8', '#e9eef2'];
    st.forEach((s, i) => cg.addColorStop(i / (st.length - 1), s));
    c.beginPath(); c.arc(0, 0, R * .995, 0, TAU); c.fillStyle = cg; c.fill();
    const rg = c.createRadialGradient(0, 0, R * .2, 0, 0, R); rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(.35, 'rgba(255,255,255,0)'); rg.addColorStop(.9, 'rgba(120,120,140,.12)'); rg.addColorStop(1, 'rgba(90,90,110,.4)');
    c.fillStyle = rg; c.fill();
    for (let k = 0; k < 2; k++) { c.save(); c.rotate(k * Math.PI + .6); const lg = c.createLinearGradient(0, -R, 0, R); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.55)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = lg; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -.18, .18); c.fill(); c.restore(); }
    c.strokeStyle = 'rgba(80,80,90,.18)'; for (let r = .36; r < .99; r += .012) { c.lineWidth = .6; c.beginPath(); c.arc(0, 0, R * r, 0, TAU); c.stroke(); }
    c.beginPath(); c.arc(0, 0, R * .31, 0, TAU); c.fillStyle = 'rgba(220,226,232,.95)'; c.fill();
    c.beginPath(); c.arc(0, 0, R * .22, 0, TAU); c.fillStyle = '#c9ced6'; c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.arc(0, 0, R * .1, 0, TAU); c.fillStyle = '#05010e'; c.fill();
    c.beginPath(); c.arc(0, 0, R * .995, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.stroke();
    return cv.toDataURL('image/png');
  }

  // ---------- illustrated portraits (no real people) ----------
  function avatar(i, size) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'); const r = rnd(1000 + i * 77), S = size;
    const bgs = [['#ffd36e', '#ff7aa8'], ['#7af0c8', '#3d6bff'], ['#ff9a5a', '#7a27f8'], ['#c6ff6e', '#22a0ff'], ['#ff6e8a', '#ffd36e']];
    c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, TAU); c.clip();
    const [b1, b2] = bgs[i % bgs.length]; const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, b1); g.addColorStop(1, b2); c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(255,255,255,${.08 + r() * .15})`; c.beginPath(); c.arc(r() * S, r() * S, S * (.03 + r() * .1), 0, TAU); c.fill(); }
    const skin = ['#f1c7a3', '#c98d65', '#8d5a3b', '#e7b48f', '#5e3a26', '#f6d7bd'][i % 6], hair = ['#1c1410', '#5a3a22', '#d9a441', '#2a2a2a', '#7a2f1a', '#e8e1d5'][(i * 5) % 6];
    const cx = S * (.5 + (r() - .5) * .08), cy = S * .46;
    c.fillStyle = '#2a1f3d'; c.beginPath(); c.ellipse(cx, S * 1.02, S * .36, S * .3, 0, 0, TAU); c.fill();
    c.fillStyle = skin; c.fillRect(cx - S * .07, cy + S * .1, S * .14, S * .2);
    c.fillStyle = hair; c.beginPath(); c.ellipse(cx, cy - S * .02, S * .2, S * .22, 0, 0, TAU); c.fill();
    c.fillStyle = skin; c.beginPath(); c.ellipse(cx, cy + S * .02, S * .16, S * .19, 0, 0, TAU); c.fill();
    c.fillStyle = hair; c.beginPath(); c.ellipse(cx + S * (r() - .5) * .08, cy - S * .14, S * .17, S * .08, (r() - .5) * .6, 0, TAU); c.fill();
    c.fillStyle = '#1b1320'; c.beginPath(); c.arc(cx - S * .06, cy, S * .016, 0, TAU); c.arc(cx + S * .06, cy, S * .016, 0, TAU); c.fill();
    c.strokeStyle = '#1b1320'; c.lineWidth = S * .01; c.beginPath(); c.arc(cx, cy + S * .07, S * .045, .2, Math.PI - .2); c.stroke();
    return cv.toDataURL('image/png');
  }

  // ---------- blog covers ----------
  function blogCover(i, w, h) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); const r = rnd(500 + i * 31);
    if (i === 0) { // rows of identical figures, all the same
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9ccff'); g.addColorStop(1, '#8e6ee8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let row = 0; row < 7; row++) { const sc = .35 + row * .13, y = h * .08 + row * row * h * .022 + row * h * .05; for (let k = -1; k < 14; k++) { const x = (k + (row % 2) * .5) * w / (9 - row * .7);
        c.fillStyle = `rgba(59,24,142,${.35 + row * .08})`; c.beginPath(); c.ellipse(x, y + 26 * sc, 16 * sc, 22 * sc, 0, 0, TAU); c.fill();
        c.fillStyle = '#f6efff'; c.beginPath(); c.arc(x, y, 14 * sc, 0, TAU); c.fill(); c.fillStyle = '#3b188e'; c.fillRect(x - 9 * sc, y - 3 * sc, 18 * sc, 5 * sc); } }
    } else if (i === 1) { // head made of circuits
      c.fillStyle = '#b79cff'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a27f8'; c.font = `900 ${h * .5}px Wide Sub,Arial`; c.globalAlpha = .35; c.fillText('YS', w * .52, h * .82); c.globalAlpha = 1;
      c.fillStyle = '#15102a'; c.beginPath(); c.ellipse(w * .4, h * .55, h * .3, h * .36, 0, 0, TAU); c.fill(); c.fillRect(w * .32, h * .8, h * .2, h * .25);
      c.strokeStyle = '#3d6bff'; c.lineWidth = 3; for (let k = 0; k < 9; k++) { c.beginPath(); const a = r() * TAU, rr2 = h * (.08 + r() * .2); c.moveTo(w * .4, h * .52); c.lineTo(w * .4 + Math.cos(a) * rr2, h * .52 + Math.sin(a) * rr2); c.stroke(); c.fillStyle = '#c6d4ff'; c.beginPath(); c.arc(w * .4 + Math.cos(a) * rr2, h * .52 + Math.sin(a) * rr2, 4, 0, TAU); c.fill(); }
      c.fillStyle = '#e8e4ff'; c.beginPath(); c.arc(w * .4, h * .52, h * .07, 0, TAU); c.fill();
    } else { // calm planner
      c.fillStyle = '#efe6ff'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; rr(c, w * .12, h * .14, w * .76, h * .72, 14); c.fill();
      for (let k = 0; k < 5; k++) { c.fillStyle = ['#7a27f8', '#39c539', '#3b188e', '#ff8a5a', '#7a27f8'][k]; rr(c, w * (.18 + (k % 3) * .08), h * (.26 + k * .11), w * (.25 + r() * .3), h * .07, 8); c.fill(); }
      c.strokeStyle = '#e4dcf5'; for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(w * (.18 + k * .1), h * .2); c.lineTo(w * (.18 + k * .1), h * .82); c.stroke(); }
    }
    return cv.toDataURL('image/jpeg', .9);
  }

  window.YSArt = { marks, caseArt, disc, avatar, blogCover };
})();
