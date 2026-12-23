/* The pop-up book's cover, and where the camera stands. A plain script (no three.js), so the page can show the shut book
   at once as a flat picture laid exactly where the 3D cover will be, and book.js can wrap the same picture round the board. */
(function () {
  'use strict';
  var SC = window.Scenes; if (!SC) return;
  /* 1 unit = 100 drawing units. PWP: a page's width. Z0, Z1: its far and near edge. T: half the book's thickness.
     Shut, the camera looks down on the cover; open, it sits low in front of the spread. */
  var VIEW = { PWP: 2.6, Z0: -1.9, Z1: 2.3, T: .2, C0: [-1.3, 12.2, 8.2], T0: [-1.3, .2, .35], C1: [0, 4.32, 12], T1: [0, .95, 0],
    fov: function (aspect) { return Math.max(30, 2 * Math.atan(.3 / aspect) * 180 / Math.PI); } };
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  // where points of the book land on a w x h stage, shut (open 0) or open (open 1): a plain look-at pinhole camera
  function project(pts, w, h, open) {
    var C = open ? VIEW.C1 : VIEW.C0, G = open ? VIEW.T1 : VIEW.T0, t = Math.tan(VIEW.fov(w / h) * Math.PI / 360), asp = w / h;
    var f = norm([G[0] - C[0], G[1] - C[1], G[2] - C[2]]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    return pts.map(function (p) { var d = [p[0] - C[0], p[1] - C[1], p[2] - C[2]], z = dot(d, f);
      return [(dot(d, r) / (z * t * asp) + 1) / 2 * w, (1 - dot(d, u) / (z * t)) / 2 * h]; });
  }
  var SHUT = [[-(VIEW.PWP + .08), VIEW.T * 2, VIEW.Z0 - .07], [0, VIEW.T * 2, VIEW.Z0 - .07], [0, VIEW.T * 2, VIEW.Z1 + .07], [-(VIEW.PWP + .08), VIEW.T * 2, VIEW.Z1 + .07]];
  var FRONT = [[-(VIEW.PWP + .08), 0, VIEW.Z1 + .07], [VIEW.PWP + .08, 0, VIEW.Z1 + .07]];

  // ---------- the cover: a gouache shopfront with the title painted on the wall ----------
  var LT = {
    morning: { sky: ['#94c0e4', '#e2edf4'], cloud: '#ffffff', tint: ['#d3e2f3', .3] },
    midday: { sky: ['#66afe2', '#bfe2f4'], cloud: '#ffffff', tint: null },
    golden: { sky: ['#ea9a56', '#f8d7a0'], cloud: '#ffe2c0', tint: ['#ffc07a', .4] },
    night: { sky: ['#0d1736', '#25356a'], cloud: 'rgba(150,170,220,.3)', tint: ['#44528c', .66], night: true }
  };
  var cache = {};
  function coverArt(light) {
    light = LT[light] ? light : 'midday'; var L = LT[light];
    if (cache[light]) return cache[light];
    var W = 810, H = 1302, SP = 96, AW = W - SP, c = SC.canvas(W, H), x = c.getContext('2d'), R = SC.rng(23), J = function (a) { return (R() - .5) * 2 * a; };
    x.lineCap = 'round'; x.lineJoin = 'round';
    function paint(path, col, o) { o = o || {}; x.save(); path(); x.fillStyle = col; x.fill(); x.clip();
      var b = o.box || [0, 0, AW, H], n = o.n == null ? Math.round(b[2] * b[3] / 1100) : o.n, ang = o.ang || 0;
      for (var i = 0; i < n; i++) { var px = b[0] + R() * b[2], py = b[1] + R() * b[3], len = 30 + R() * 100, a = ang + J(.22);
        x.strokeStyle = R() < (o.lb == null ? .5 : o.lb) ? (o.light || 'rgba(255,255,255,.07)') : (o.dark || 'rgba(6,12,40,.09)'); x.lineWidth = 1 + R() * 5;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); x.stroke(); }
      x.restore(); }
    function rect(a, b, w, h) { return function () { x.beginPath(); x.rect(a, b, w, h); }; }
    var INK = '#2e2318', CREAM = '#fff6e2', TEAL = '#2f6f73', MUST = '#e2a83a', BRICK = '#c4563a', LEAF = '#5e8d5a', LEAF2 = '#3f6e4a', WOOD = '#8a5f3a';
    // sky, with the hour's weather
    var sky = x.createLinearGradient(0, 0, 0, 220); sky.addColorStop(0, L.sky[0]); sky.addColorStop(1, L.sky[1]);
    paint(rect(0, 0, AW, 230), sky, { box: [0, 0, AW, 230], n: 160, light: 'rgba(255,255,255,.14)', dark: 'rgba(40,90,150,.07)' });
    function cloud(cx, cy, w, h, col) { for (var i = 0; i < 8; i++) { x.strokeStyle = col; x.lineWidth = h * (.4 + R() * .6); x.globalAlpha = .55 + R() * .4; x.beginPath(); var y = cy + J(h * .6), a = cx - w / 2 + J(w * .22), b = cx + w / 2 + J(w * .22); x.moveTo(a, y); x.quadraticCurveTo((a + b) / 2, y + J(8), b, y + J(5)); x.stroke(); } x.globalAlpha = 1; }
    if (L.night) { for (var s = 0; s < 80; s++) { x.fillStyle = 'rgba(255,246,226,' + (.35 + R() * .6) + ')'; x.beginPath(); x.arc(R() * AW, R() * 160, .8 + R() * 1.5, 0, 6.283); x.fill(); }
      x.fillStyle = 'rgba(255,243,214,.16)'; x.beginPath(); x.arc(600, 78, 46, 0, 6.283); x.fill(); x.fillStyle = '#f6ecd0'; x.beginPath(); x.arc(600, 78, 27, 0, 6.283); x.fill(); x.fillStyle = L.sky[0]; x.beginPath(); x.arc(612, 70, 24, 0, 6.283); x.fill(); }
    else { x.fillStyle = 'rgba(255,250,230,.5)'; x.beginPath(); x.arc(110, 70, 30, 0, 6.283); x.fill(); }
    cloud(L.night ? 300 : 260, 70, 240, 26, L.cloud); cloud(560, 128, 200, 20, L.cloud);
    // bunting across the top of the wall
    x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(-10, 214); x.quadraticCurveTo(AW / 2, 262, AW + 10, 214); x.stroke();
    for (var f = 0; f < 14; f++) { var fx = 20 + f * 50, fy = 216 + Math.sin(f / 13 * Math.PI) * 22; x.fillStyle = [BRICK, CREAM, TEAL, MUST][f % 4]; x.beginPath(); x.moveTo(fx - 13, fy); x.lineTo(fx + 13, fy + 1); x.lineTo(fx, fy + 26); x.closePath(); x.fill(); }
    // the wall, plaster with a few bricks showing
    paint(rect(-10, 196, AW + 20, 960), '#f2e3c6', { box: [0, 196, AW, 960], n: 760, light: 'rgba(255,255,255,.24)', dark: 'rgba(170,125,70,.08)', lb: .56 });
    x.fillStyle = 'rgba(120,80,40,.16)'; x.fillRect(0, 196, AW, 10);
    for (var b = 0; b < 22; b++) { var bx = R() * AW, by = 300 + R() * 420; if (bx > 90 && bx < 630) continue; x.strokeStyle = 'rgba(190,140,95,.5)'; x.lineWidth = 1.6; x.strokeRect(bx, by, 34 + R() * 8, 13); }
    // a round hanging sign with a kettle on it
    x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(AW + 4, 610); x.lineTo(650, 610); x.lineTo(650, 628); x.stroke();
    paint(function () { x.beginPath(); x.arc(650, 668, 38, 0, 6.283); }, TEAL, { box: [610, 628, 80, 80], n: 22, light: 'rgba(200,240,235,.3)' });
    x.fillStyle = CREAM; x.beginPath(); x.ellipse(650, 676, 18, 14, 0, 0, 6.283); x.fill(); x.fillRect(640, 656, 20, 6); x.lineWidth = 3.4; x.strokeStyle = CREAM; x.beginPath(); x.moveTo(667, 672); x.lineTo(680, 662); x.stroke();
    // ---- the shopfront
    var sx0 = 64, sx1 = 652, st = 800, sb = 1146;
    paint(rect(sx0, st - 6, sx1 - sx0, sb - st + 6), TEAL, { box: [sx0, st, sx1 - sx0, sb - st], n: 300, ang: Math.PI / 2, light: 'rgba(200,240,235,.18)', dark: 'rgba(0,30,30,.16)' });
    paint(rect(94, 830, 300, 224), '#f3d7a0', { box: [94, 830, 300, 224], n: 120, light: 'rgba(255,250,225,.3)', dark: 'rgba(190,130,60,.12)' });
    x.save(); x.beginPath(); x.rect(94, 830, 300, 224); x.clip();
    [[878, 7], [936, 7]].forEach(function (q) { x.fillStyle = WOOD; x.fillRect(220, q[0], 180, 6); for (var i = 0; i < q[1]; i++) { x.fillStyle = [CREAM, BRICK, TEAL, MUST, CREAM, INK][(i + (q[0] > 900 ? 2 : 0)) % 6]; var w = 14 + R() * 6, h = 18 + R() * 14; x.fillRect(228 + i * 24 + J(1.5), q[0] - h, w, h); } });
    [140, 204, 300].forEach(function (lx, i) { x.strokeStyle = INK; x.lineWidth = 1.8; x.beginPath(); x.moveTo(lx, 830); x.lineTo(lx, 852 + i * 5); x.stroke(); x.fillStyle = 'rgba(255,244,200,.55)'; x.beginPath(); x.arc(lx, 868 + i * 5, 17, 0, 6.283); x.fill(); x.fillStyle = INK; x.beginPath(); x.moveTo(lx - 12, 864 + i * 5); x.quadraticCurveTo(lx, 844 + i * 5, lx + 12, 864 + i * 5); x.fill(); });
    paint(rect(94, 990, 300, 70), WOOD, { box: [94, 990, 300, 70], n: 40, light: 'rgba(255,220,170,.16)' });
    x.fillStyle = '#cfd3d6'; x.fillRect(116, 944, 56, 46); x.fillStyle = '#8f979c'; x.fillRect(116, 944, 56, 9); x.fillStyle = CREAM; x.fillRect(124, 982, 12, 7); x.fillRect(152, 982, 12, 7);
    x.strokeStyle = 'rgba(255,255,255,.26)'; x.lineWidth = 26; x.beginPath(); x.moveTo(116, 1066); x.lineTo(210, 820); x.stroke(); x.lineWidth = 10; x.beginPath(); x.moveTo(166, 1066); x.lineTo(258, 820); x.stroke();
    x.restore();
    x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(94, 830, 300, 224); x.lineWidth = 5; x.beginPath(); x.moveTo(244, 830); x.lineTo(245, 1054); x.stroke();
    paint(rect(428, 826, 122, 312), MUST, { box: [428, 826, 122, 312], n: 70, ang: Math.PI / 2 - .3, light: 'rgba(255,240,200,.18)', dark: 'rgba(80,45,0,.14)' });
    x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(428, 826, 122, 312); x.fillStyle = INK; x.fillRect(440, 972, 7, 34);
    paint(rect(446, 846, 86, 90), '#f3d7a0', { box: [446, 846, 86, 90], n: 14 }); x.lineWidth = 5; x.strokeRect(446, 846, 86, 90);
    paint(rect(578, 840, 52, 92), '#f3d7a0', { box: [578, 840, 52, 92], n: 14 }); x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(578, 840, 52, 92);
    // scalloped awning
    x.fillStyle = 'rgba(30,20,10,.24)'; x.fillRect(sx0, st - 6, sx1 - sx0, 44);
    for (var a = 0; a < 12; a++) { var a0 = 46 + a * 52.4, a1 = a0 + 52.4, t0 = 76 + a * 47.6, t1 = t0 + 47.6;
      paint((function (a0, a1, t0, t1) { return function () { x.beginPath(); x.moveTo(t0, 722 + J(1.5)); x.lineTo(t1, 722 + J(1.5)); x.lineTo(a1, 788); x.quadraticCurveTo((a0 + a1) / 2, 812, a0, 788); x.closePath(); }; })(a0, a1, t0, t1), a % 2 ? CREAM : TEAL, { box: [a0, 722, 52, 90], n: 9, ang: Math.PI / 2, light: 'rgba(255,240,220,.22)', dark: 'rgba(0,40,40,.12)' }); }
    x.fillStyle = 'rgba(30,20,10,.18)'; x.fillRect(76, 712, 572, 10);
    // pavement
    paint(rect(-10, sb, AW + 20, H - sb), '#d9cfbe', { box: [0, sb, AW, H - sb], n: 150, light: 'rgba(255,255,255,.25)', dark: 'rgba(110,90,70,.1)' });
    x.fillStyle = 'rgba(90,60,40,.3)'; x.fillRect(0, sb, AW, 5); x.strokeStyle = 'rgba(120,100,80,.34)'; x.lineWidth = 1.8;
    [1190, 1248].forEach(function (y) { x.beginPath(); x.moveTo(0, y + J(2)); x.lineTo(AW, y + J(2)); x.stroke(); }); for (var p = -2; p < 12; p++) { x.beginPath(); x.moveTo(AW / 2 + (p - 4.5) * 74, sb); x.lineTo(AW / 2 + (p - 4.5) * 112, H); x.stroke(); }
    // pots and a chalkboard
    function pot(px, py, w, h, n, r) { x.fillStyle = 'rgba(70,45,25,.2)'; x.beginPath(); x.ellipse(px, py + 2, w * .8, 6, 0, 0, 6.283); x.fill();
      for (var i = 0; i < n; i++) { var an = -Math.PI / 2 + (i / (n - 1) - .5) * 2.2 + J(.12), len = r * (.7 + R() * .5), ex = px + Math.cos(an) * len, ey = py - h + Math.sin(an) * len;
        x.strokeStyle = LEAF2; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py - h + 4); x.quadraticCurveTo(px + (ex - px) * .3, ey + 14, ex, ey); x.stroke();
        (function (ex, ey, an, i) { paint(function () { x.beginPath(); x.ellipse(ex, ey, 9 + R() * 5, 17 + R() * 7, an + Math.PI / 2, 0, 6.283); }, i % 2 ? LEAF : LEAF2, { box: [ex - 26, ey - 26, 52, 52], n: 5, light: 'rgba(220,245,200,.3)' }); })(ex, ey, an, i); }
      paint(function () { x.beginPath(); x.moveTo(px - w / 2, py - h); x.lineTo(px + w / 2, py - h); x.lineTo(px + w * .38, py); x.lineTo(px - w * .38, py); x.closePath(); }, BRICK, { box: [px - w / 2, py - h, w, h], n: 8, light: 'rgba(255,210,180,.3)' }); }
    pot(44, 1166, 50, 48, 9, 96); pot(676, 1172, 46, 44, 8, 84);
    paint(function () { x.beginPath(); x.moveTo(540, 1250); x.lineTo(554, 1102); x.lineTo(636, 1102); x.lineTo(650, 1250); x.closePath(); }, '#2d2b29', { box: [540, 1102, 110, 148], n: 30, light: 'rgba(255,255,255,.08)' });
    x.strokeStyle = WOOD; x.lineWidth = 6; x.beginPath(); x.moveTo(540, 1250); x.lineTo(554, 1102); x.lineTo(636, 1102); x.lineTo(650, 1250); x.stroke();
    // the studio's lead, standing in front
    x.fillStyle = 'rgba(70,45,25,.32)'; x.beginPath(); x.ellipse(AW / 2 - 40, 1238, 74, 11, 0, 0, 6.283); x.fill();
    x.save(); x.translate(AW / 2 - 40, 1238); x.scale(8.4, 8.4);
    SC.person(x, { x: 0, foot: 0, s: 1, walk: null, face: 'front', o: SC.OUT.lead, a: 1 }, { night: false, light: 'midday', figShade: '#2b2420' });
    x.restore();
    // the light of the hour over everything below the sky, then what is lit from inside
    if (L.tint) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = L.tint[1]; x.fillStyle = L.tint[0]; x.fillRect(0, 196, AW, H - 196); x.restore(); }
    if (L.night || light === 'golden') { var kk = L.night ? 1 : .3; x.save(); x.globalCompositeOperation = 'screen';
      x.fillStyle = 'rgba(255,200,110,' + .62 * kk + ')'; x.fillRect(98, 834, 292, 216); x.fillRect(581, 843, 46, 86); x.fillRect(449, 849, 80, 84);
      var spill = x.createRadialGradient(250, 1150, 20, 250, 1150, 330); spill.addColorStop(0, 'rgba(255,196,110,' + .42 * kk + ')'); spill.addColorStop(1, 'rgba(255,196,110,0)'); x.fillStyle = spill; x.fillRect(0, 1060, AW, 242);
      var lamp = x.createRadialGradient(650, 668, 6, 650, 668, 90); lamp.addColorStop(0, 'rgba(160,230,220,' + .4 * kk + ')'); lamp.addColorStop(1, 'rgba(160,230,220,0)'); x.fillStyle = lamp; x.fillRect(540, 570, 190, 190);
      x.restore(); }
    // ---- the title, brushed on its own sheet so the brush can run dry
    var lc = SC.canvas(AW, H), g = lc.getContext('2d');
    g.fillStyle = L.night ? CREAM : INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    function word(t, cx, by, size, ls, arc) { g.font = '700 ' + size + 'px "Amatic SC", "Bradley Hand", cursive'; var total = 0, ws = [];
      for (var i = 0; i < t.length; i++) { var w = g.measureText(t[i]).width; ws.push(w); total += w + (i ? ls : 0); }
      var px = cx - total / 2; for (var j = 0; j < t.length; j++) { var u = (px + ws[j] / 2 - (cx - total / 2)) / total, lift = (arc || 0) * (1 - (2 * u - 1) * (2 * u - 1));
        g.save(); g.translate(px + ws[j] / 2, by - lift + J(size * .02)); g.rotate(J(.04)); g.fillText(t[j], 0, 0); g.restore(); px += ws[j] + ls; } }
    word('LAST', AW / 2 + 8, 448, 210, 10, 10); word('SPOTTED', AW / 2 + 8, 640, 196, 4, -6);
    word('A POP-UP BOOK OF FAVOURITE CORNERS', AW / 2 + 10, 700, 34, 3, -6);
    g.globalCompositeOperation = 'destination-out';
    for (var d = 0; d < 5200; d++) { g.fillStyle = 'rgba(0,0,0,' + (.25 + R() * .5) + ')'; g.fillRect(R() * AW, R() * H, 1 + R() * 2.6, 1 + R() * 1.4); }
    x.drawImage(lc, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, AW, H); g.fillStyle = CREAM;
    word('BY', 595, 1158, 30, 3, 0); word('YOUR', 595, 1192, 30, 3, 0); word('STUDIO', 595, 1226, 30, 3, 0);
    g.globalCompositeOperation = 'destination-out'; for (var e = 0; e < 700; e++) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(550 + R() * 100, 1120 + R() * 120, 1 + R() * 2, 1 + R()); }
    x.drawImage(lc, 0, 0);
    // spatter, then the corners darken a little
    for (var q = 0; q < 900; q++) { x.fillStyle = 'rgba(255,244,220,' + (.05 + R() * .16) + ')'; x.beginPath(); x.arc(R() * AW, R() * H, .5 + R() * 1.5, 0, 6.283); x.fill(); }
    var vg = x.createRadialGradient(AW / 2, H / 2, 420, AW / 2, H / 2, 880); vg.addColorStop(0, 'rgba(60,35,20,0)'); vg.addColorStop(1, 'rgba(60,35,20,.2)'); x.fillStyle = vg; x.fillRect(0, 0, AW, H);
    // the cloth spine, wrapped onto the board
    x.fillStyle = '#27324c'; x.fillRect(AW, 0, SP, H);
    for (var m = 0; m < 5200; m++) { x.fillStyle = R() < .5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.08)'; x.fillRect(AW + R() * SP, R() * H, 2 + R() * 3, 1); }
    var shd = x.createLinearGradient(AW - 14, 0, AW, 0); shd.addColorStop(0, 'rgba(5,10,30,0)'); shd.addColorStop(1, 'rgba(5,10,30,.4)'); x.fillStyle = shd; x.fillRect(AW - 14, 0, 14, H);
    x.fillStyle = '#d8b671'; x.fillRect(AW + 10, 0, 2, H);
    return (cache[light] = c);
  }
  SC.popup = { VIEW: VIEW, project: project, SHUT: SHUT, FRONT: FRONT, cover: function (light) { var src = coverArt(light), c = SC.canvas(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; }, coverArt: coverArt };
})();
