/* The film drawer: 48 photographs, painted in code (horizons, fields, corners, figures seen from far off), with
   film grain, a little halation and a soft vignette. Each frame is drawn on demand and kept. */
(function () {
  'use strict';
  var SC = window.Scenes;
  function rng(s) { return SC.rng(s); }
  function cv(w, h) { return SC.canvas(w, h); }
  var KINDS = ['sea', 'field', 'hills', 'street', 'window', 'beach', 'pier', 'night', 'snow', 'figure', 'wall', 'bike'];
  var CAT = { sea: 'landscapes', field: 'landscapes', hills: 'landscapes', snow: 'landscapes', pier: 'landscapes', beach: 'people', figure: 'people', street: 'everyday', window: 'everyday', night: 'everyday', wall: 'everyday', bike: 'everyday' };
  var WORDS = ['Low tide', 'Tuesday light', 'Bus shelter', 'Kitchen window', 'Late ferry', 'Wash day', 'Quiet field', 'Corner shop', 'First frost', 'Two of them', 'After rain', 'Long shadow', 'Harbour fog', 'Back lane', 'Noon walk', 'Orchard edge'];
  function grade(x, w, h, R, bw, warm) {
    var d = x.getImageData(0, 0, w, h), a = d.data;
    for (var i = 0; i < a.length; i += 4) { var n = (R() + R() - 1) * 22, r = a[i], g = a[i + 1], b = a[i + 2];
      if (bw) { var l = .3 * r + .59 * g + .11 * b; r = g = b = l; }
      a[i] = r + n + (warm ? 6 : 0); a[i + 1] = g + n + (warm ? 2 : 0); a[i + 2] = b + n - (warm ? 4 : 0); }
    x.putImageData(d, 0, 0);
    var v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.32)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
    if (!bw && R() < .3) { var lk = x.createLinearGradient(0, 0, w * .25, 0); lk.addColorStop(0, 'rgba(255,120,40,.35)'); lk.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = lk; x.fillRect(0, 0, w, h); }
  }
  function sky(x, w, h, top, bot, hy) { var g = x.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, w, hy + 1); }
  function figure(x, fx, fy, s, col) { x.fillStyle = col; x.beginPath(); x.arc(fx, fy - 17 * s, 2.6 * s, 0, 6.283); x.fill(); x.beginPath(); x.moveTo(fx - 3.4 * s, fy - 14 * s); x.lineTo(fx + 3.4 * s, fy - 14 * s); x.lineTo(fx + 2.6 * s, fy - 6 * s); x.lineTo(fx - 2.6 * s, fy - 6 * s); x.fill(); x.fillRect(fx - 2.2 * s, fy - 6.5 * s, 1.8 * s, 6.5 * s); x.fillRect(fx + .4 * s, fy - 6.5 * s, 1.8 * s, 6.5 * s); }
  function paint(p, W) {
    var H = Math.round(W * p.h / p.w), c = cv(W, H), x = c.getContext('2d'), R = rng(p.seed), k = W / 300, hy = H * (.42 + R() * .2);
    var warm = R() < .5, tones = warm ? ['#e9b98a', '#f4dcc0', '#c98a5a'] : ['#8fb3cf', '#d7e4ec', '#5d7f99'];
    switch (p.kind) {
      case 'sea': case 'pier': case 'beach':
        sky(x, W, H, tones[0], tones[1], hy); x.fillStyle = warm ? '#6f8794' : '#4f6f84'; x.fillRect(0, hy, W, H - hy);
        for (var i = 0; i < 60; i++) { x.fillStyle = 'rgba(255,255,255,' + (.05 + R() * .18) + ')'; x.fillRect(R() * W, hy + R() * (H - hy), 6 + R() * 30 * k, 1 + R() * k); }
        if (p.kind === 'beach') { x.fillStyle = '#d9c7a6'; x.beginPath(); x.moveTo(0, H * .78); x.quadraticCurveTo(W * .5, H * .7, W, H * .8); x.lineTo(W, H); x.lineTo(0, H); x.fill(); figure(x, W * (.3 + R() * .4), H * .84, k * (1.2 + R()), '#2a2622'); if (R() < .6) figure(x, W * (.2 + R() * .6), H * .8, k * .9, '#3a332c'); }
        if (p.kind === 'pier') { x.fillStyle = '#2e2b28'; x.fillRect(W * .55, hy - 4 * k, W * .45, 5 * k); for (var j = 0; j < 8; j++) x.fillRect(W * .58 + j * W * .055, hy, 2 * k, 18 * k); }
        break;
      case 'field': case 'hills': case 'snow':
        sky(x, W, H, p.kind === 'snow' ? '#c9d2d8' : tones[0], p.kind === 'snow' ? '#eef1f2' : tones[1], hy);
        var gcol = p.kind === 'snow' ? '#e9ecec' : p.kind === 'field' ? (warm ? '#b99a52' : '#7d9a5a') : '#6f8a62';
        for (var l = 0; l < 3; l++) { x.fillStyle = SC.mix(gcol, '#2a3328', l * .18); x.beginPath(); x.moveTo(0, hy + l * H * .08); for (var q = 0; q <= 8; q++) x.lineTo(q * W / 8, hy + l * H * .08 - (p.kind === 'hills' ? R() * 30 * k : R() * 6 * k)); x.lineTo(W, H); x.lineTo(0, H); x.fill(); }
        if (R() < .7) { x.fillStyle = '#2d2a26'; var tx = W * R(); x.fillRect(tx, hy - 24 * k, 2 * k, 26 * k); x.beginPath(); x.arc(tx + k, hy - 28 * k, 10 * k, 0, 6.283); x.fill(); }
        break;
      case 'street': case 'night':
        var night = p.kind === 'night'; sky(x, W, H, night ? '#141a2e' : tones[1], night ? '#2a3350' : '#f2efe8', H * .5);
        x.fillStyle = night ? '#1c1f26' : '#b8b2a6'; x.fillRect(0, H * .5, W, H * .5);
        for (var b = 0; b < 4; b++) { var bw = W * (.15 + R() * .2), bx = R() * W, bh = H * (.25 + R() * .3); x.fillStyle = night ? '#22252e' : SC.mix('#cfc6b6', '#6a6258', R() * .5); x.fillRect(bx, H * .62 - bh, bw, bh);
          for (var wv = 0; wv < 6; wv++) { x.fillStyle = night ? (R() < .5 ? '#f6c879' : '#30343e') : '#7d8fa3'; x.fillRect(bx + 4 * k + (wv % 3) * bw / 3, H * .62 - bh + 6 * k + Math.floor(wv / 3) * 16 * k, bw / 5, 9 * k); } }
        x.fillStyle = '#2b2a28'; x.fillRect(W * .7, H * .1, 3 * k, H * .55); x.strokeStyle = '#2b2a28'; x.lineWidth = k * .8; x.beginPath(); x.moveTo(0, H * .14); x.quadraticCurveTo(W * .4, H * .24, W * .71, H * .12); x.stroke();
        if (night) { var gl = x.createRadialGradient(W * .4, H * .55, 0, W * .4, H * .55, W * .4); gl.addColorStop(0, 'rgba(255,200,120,.35)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H); }
        if (R() < .6) figure(x, W * (.2 + R() * .6), H * .8, k * 1.6, '#25221f');
        break;
      case 'window': case 'wall': case 'bike': case 'figure':
        x.fillStyle = SC.mix(tones[1], '#d8cfc0', .5); x.fillRect(0, 0, W, H);
        var sh = x.createLinearGradient(0, 0, W, H); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(60,40,20,.35)'); x.fillStyle = sh; x.fillRect(0, 0, W, H);
        if (p.kind === 'window') { x.fillStyle = '#3a3a3a'; x.fillRect(W * .25, H * .2, W * .5, H * .55); x.fillStyle = tones[0]; x.fillRect(W * .27, H * .22, W * .46, H * .51); x.fillStyle = '#4f6f45'; x.beginPath(); x.arc(W * .4, H * .7, 18 * k, Math.PI, 0); x.fill(); x.fillStyle = '#b9694a'; x.fillRect(W * .36, H * .7, 14 * k, 12 * k); }
        if (p.kind === 'wall') { for (var s2 = 0; s2 < 5; s2++) { x.fillStyle = 'rgba(40,30,20,' + (.08 + R() * .1) + ')'; x.fillRect(0, H * (.2 + s2 * .15), W, 2 * k); } x.fillStyle = 'rgba(30,20,10,.45)'; x.beginPath(); x.moveTo(W * .2, H); x.lineTo(W * .55, H * .2); x.lineTo(W * .75, H * .2); x.lineTo(W * .5, H); x.fill(); }
        if (p.kind === 'bike') { x.strokeStyle = '#2a2724'; x.lineWidth = 2.4 * k; [[.35, .78], [.65, .78]].forEach(function (q) { x.beginPath(); x.arc(W * q[0], H * q[1], 30 * k, 0, 6.283); x.stroke(); }); x.beginPath(); x.moveTo(W * .35, H * .78); x.lineTo(W * .45, H * .58); x.lineTo(W * .6, H * .58); x.lineTo(W * .65, H * .78); x.moveTo(W * .45, H * .58); x.lineTo(W * .5, H * .78); x.lineTo(W * .6, H * .58); x.stroke(); }
        if (p.kind === 'figure') { x.fillStyle = 'rgba(30,25,20,.3)'; x.fillRect(0, H * .82, W, H * .18); figure(x, W * (.4 + R() * .2), H * .86, k * 3.2, '#26221e'); }
        break;
    }
    grade(x, W, H, R, p.bw, warm);
    return c;
  }
  var list = [];
  for (var i = 0; i < 48; i++) {
    var R = rng(400 + i * 17), kind = KINDS[Math.floor(R() * KINDS.length)], portrait = R() < .32, sq = !portrait && R() < .12;
    var p = { i: i, seed: 900 + i * 31, kind: kind, cat: CAT[kind], bw: R() < .28, w: portrait ? 2 : sq ? 1 : 3, h: portrait ? 3 : sq ? 1 : 2, title: WORDS[i % WORDS.length] + ' ' + String(i + 1).padStart(3, '0') };
    (function (p) { var big = null, small = null;
      p.full = function () { return big || (big = paint(p, 900).toDataURL('image/jpeg', .86)); };
      Object.defineProperty(p, 'thumb', { get: function () { return small || (small = paint(p, 320).toDataURL('image/jpeg', .82)); } });
    })(p);
    list.push(p);
  }
  window.Photos = { list: function () { return list; } };
})();
