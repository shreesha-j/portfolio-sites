/* Your Studio — "Last spotted": the places, drawn in code.
   Each place is a 400 x 300 front view (pavement top at yg), built from flat pieces of coloured paper with a soft
   airbrushed tone and a small cut-paper shadow. A place is painted as separate sheets so the pop-up book (book.js)
   can stand each one up at its own depth: sky, clouds, things far back, the room seen through the windows, the
   wall with its openings cut out, what hangs on the wall, things standing on the pavement, and the ground print.
   People are drawn live, as a pure function of time, onto clear sheets. Four lights: morning, midday, golden, night. */
(function () {
  'use strict';
  var SC = window.Scenes = { list: [], byId: {} };
  SC.add = function (s) { SC.list.push(s); SC.byId[s.id] = s; };
  SC.all = function () { return SC.list.slice().sort(function (a, b) { return Date.parse(b.seenAt) - Date.parse(a.seenAt); }); };
  SC.newest = function () { return SC.all()[0]; };
  SC.LIGHTS = ['morning', 'midday', 'golden', 'night'];

  // ---------- helpers ----------
  function rng(seed) { var s = (Math.imul((seed | 0) ^ 0x5bd1e995, 0x2c1b3c6d) >>> 1) % 2147483646 + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  SC.rng = rng;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  SC.canvas = cv;
  function rgb(c) {
    if (Array.isArray(c)) return c;
    if (c[0] === '#') { if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
    var m = c.match(/[\d.]+/g); return [+m[0], +m[1], +m[2]];
  }
  function hex(a) { return '#' + a.map(function (v) { v = clamp(Math.round(v), 0, 255); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, t) { var A = rgb(a), B = rgb(b); return hex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); }
  function mul(a, b) { var A = rgb(a), B = rgb(b); return hex([A[0] * B[0] / 255, A[1] * B[1] / 255, A[2] * B[2] / 255]); }
  function rgba(c, a) { var A = rgb(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }
  SC.mix = mix; SC.rgba = rgba;

  // ---------- the light of the hour ----------
  var LT = {
    morning: { sky: ['#8ebde6', '#e2edf3'], mul: '#e4ecf6', mix: ['#d6e4f2', .1], paper: '#edf0ef', paperInk: '#2c3236', sun: [4, 6.2, 5.4] },
    midday: { sky: ['#5fa6e0', '#c2e1f3'], mul: null, mix: null, paper: '#efe8da', paperInk: '#2a2827' },
    golden: { sky: ['#e4925a', '#f8d6a2'], mul: '#ffeedc', mix: ['#ffb27a', .07], paper: '#f3dec4', paperInk: '#3a2a20' },
    night: { sky: ['#0b1331', '#22305f'], mul: null, mix: ['#131a37', .74], paper: '#2e2720', card: '#221a14', paperInk: '#f0e3cb' }
  };
  SC.LT = LT;
  function tone(c, light) {
    var L = LT[light]; if (L.mul) c = mul(c, L.mul); if (L.mix) c = mix(c, L.mix[0], L.mix[1]); return c;
  }
  SC.palette = function (S, light) {
    var out = {}, base = Object.assign({}, BASE, S.pal);
    Object.keys(base).forEach(function (n) {
      var v = base[n];
      if (v && typeof v === 'object') out[n] = light === 'night' ? v.night : light === 'golden' && v.golden ? v.golden : tone(v.day, light);
      else out[n] = tone(v, light);
    });
    out.paper = LT[light].paper; out.card = LT[light].card || LT[light].paper; out.paperInk = LT[light].paperInk; out.night = light === 'night';
    return out;
  };
  // colours every place shares (a place may override any of them)
  var BASE = {
    pave: '#c9c4ba', paveLine: '#b3ada2', paveLite: '#d8d3c9', kerb: '#a9a398', road: '#8e9094', roadLine: '#f1efe8',
    pole: '#8d8a84', poleShade: '#6f6c67', wire: '#4b4f55', cloud: '#f5f7fa', cloudShade: '#cfd9e4',
    leaf: '#5f8a52', leaf2: '#456f45', pot: '#b9694a', wood: '#a87b4f', woodDark: '#7a5433', metal: '#9aa1a8', metalDark: '#5c6268',
    lamp: { day: '#e9e4d6', night: '#ffd88f' }, glow: { day: '#ffffff', night: '#ffc46e' }, post: '#c63b2c', postDark: '#8e2419', win: { day: '#8fa9bd', night: '#f6c879' },
    figShade: '#2b2420'
  };

  // ---------- the paper texture laid over every sheet ----------
  var fibre = null;
  function fibreTile() {
    if (fibre) return fibre;
    var c = cv(256, 256), x = c.getContext('2d'), o = x.createImageData(256, 256), d = o.data, R = rng(9);
    var g = new Float32Array(64 * 64); for (var i = 0; i < g.length; i++) g[i] = R();
    function vn(px, py, s) { var ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      function h(a, b) { return g[((a + s * 7) & 63) + ((b + s * 13) & 63) * 64]; }
      var a = h(ix, iy), b = h(ix + 1, iy), cc = h(ix, iy + 1), dd = h(ix + 1, iy + 1); return a + (b - a) * fx + (cc - a) * fy + (a - b - cc + dd) * fx * fy; }
    for (var y = 0, p = 0; y < 256; y++) for (var q = 0; q < 256; q++, p += 4) {
      var n = vn(q / 1.4, y / 1.4, 1) * .55 + vn(q / 6, y / 22, 2) * .45, v = n > .5 ? 255 : 0;
      d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = Math.abs(n - .5) * 2 * 26;
    }
    x.putImageData(o, 0, 0); return (fibre = c);
  }
  function grain(c, night) {
    var x = c.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = night ? .5 : .8; x.fillStyle = x.createPattern(fibreTile(), 'repeat'); x.fillRect(0, 0, c.width, c.height); x.restore();
  }
  SC.grain = grain;

  // ---------- the painter: flat paper shapes, an airbrushed tone, a cut-paper shadow ----------
  function Painter(ctx, k, pal, seed) {
    var night = !!pal.night, R = rng(seed || 7), P;
    function col(c) { return c && pal[c] !== undefined ? pal[c] : c; }
    function wash(b, s) {   // s: [dir, colour, amount, power]
      var dir = s[0], c = col(s[1]), a = s[2] == null ? .35 : s[2], pw = s[3] || 1.6, X = b[0], Y = b[1], W = b[2], H = b[3], g, i, t;
      if (dir === 'flat') { ctx.fillStyle = rgba(c, a); ctx.fillRect(X, Y, W, H); return; }
      if (dir === 'center') { g = ctx.createRadialGradient(X + W / 2, Y + H / 2, 0, X + W / 2, Y + H / 2, Math.max(W, H) / 2); for (i = 0; i <= 4; i++) { t = i / 4; g.addColorStop(t, rgba(c, a * Math.pow(1 - t, pw))); } }
      else { var L = { down: [X, Y, X, Y + H], up: [X, Y + H, X, Y], left: [X + W, Y, X, Y], right: [X, Y, X + W, Y], br: [X, Y, X + W, Y + H], bl: [X + W, Y, X, Y + H] }[dir];
        g = ctx.createLinearGradient(L[0], L[1], L[2], L[3]); for (i = 0; i <= 5; i++) { t = i / 5; g.addColorStop(t, rgba(c, a * Math.pow(t, pw))); } }
      ctx.fillStyle = g; ctx.fillRect(X, Y, W, H);
    }
    function fill(path, box, c, o) {
      o = o || {}; var al = o.a == null ? 1 : o.a;
      ctx.save();
      if (o.sh !== false && al > .9 && box[2] * box[3] > 4) { var big = clamp(Math.sqrt(box[2] * box[3]) / 26, .35, 1) * (o.shk || 1);
        ctx.shadowColor = night ? 'rgba(0,0,0,.62)' : 'rgba(40,30,20,.42)'; ctx.shadowBlur = (.8 + 1.9 * big) * k; ctx.shadowOffsetY = (.45 + .95 * big) * k; }
      ctx.globalAlpha = al; path(); ctx.fillStyle = o.grad ? o.grad : col(c); ctx.fill(o.rule || 'nonzero'); ctx.restore();
      if (o.shade) { ctx.save(); path(); ctx.clip(); ctx.globalAlpha = al; (Array.isArray(o.shade[0]) ? o.shade : [o.shade]).forEach(function (s) { wash(box, s); }); ctx.restore(); }
    }
    P = {
      ctx: ctx, k: k, pal: pal, R: R, col: col, night: night,
      rect: function (x, y, w, h, c, o) { fill(function () { ctx.beginPath(); if (o && o.r) ctx.roundRect(x, y, w, h, o.r); else ctx.rect(x, y, w, h); }, [x, y, w, h], c, o); },
      poly: function (pts, c, o) { var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (var i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
        fill(function () { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (var j = 2; j < pts.length; j += 2) ctx.lineTo(pts[j], pts[j + 1]); ctx.closePath(); }, [x0, y0, x1 - x0, y1 - y0], c, o); },
      ell: function (x, y, rx, ry, c, o) { fill(function () { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, (o && o.rot) || 0, 0, Math.PI * 2); }, [x - rx, y - ry, rx * 2, ry * 2], c, o); },
      arc: function (x, y, r, a0, a1, c, o) { fill(function () { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a0, a1); ctx.closePath(); }, [x - r, y - r, r * 2, r * 2], c, o); },
      blob: function (cl, c, o) { var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; cl.forEach(function (q) { x0 = Math.min(x0, q[0] - q[2]); x1 = Math.max(x1, q[0] + q[2]); y0 = Math.min(y0, q[1] - q[3]); y1 = Math.max(y1, q[1] + q[3]); });
        fill(function () { ctx.beginPath(); cl.forEach(function (q) { ctx.moveTo(q[0] + q[2], q[1]); ctx.ellipse(q[0], q[1], q[2], q[3], 0, 0, Math.PI * 2); }); }, [x0, y0, x1 - x0, y1 - y0], c, o); },
      path: function (fn, box, c, o) { fill(function () { ctx.beginPath(); fn(ctx); }, box, c, o); },
      line: function (pts, c, w, o) { o = o || {}; ctx.save(); ctx.globalAlpha = o.a == null ? 1 : o.a; ctx.strokeStyle = col(c); ctx.lineWidth = w; ctx.lineCap = o.cap || 'round'; ctx.lineJoin = 'round';
        if (o.dash) ctx.setLineDash(o.dash);
        ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); if (o.curve && pts.length === 6) ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); ctx.restore(); },
      text: function (t, x, y, size, c, o) { o = o || {}; ctx.save(); ctx.globalAlpha = o.a == null ? 1 : o.a; ctx.fillStyle = col(c); ctx.font = (o.w || 700) + ' ' + size + 'px ' + (o.f || '"Plus Jakarta Sans", system-ui, sans-serif');
        ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'alphabetic'; if (o.ls) { try { ctx.letterSpacing = o.ls + 'px'; } catch (e) {} } ctx.fillText(t, x, y); ctx.restore(); },
      glow: function (x, y, r, c, a, sx, sy) { ctx.save(); ctx.translate(x, y); ctx.scale(sx || 1, sy || 1); var g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, rgba(col(c), a)); g.addColorStop(.45, rgba(col(c), a * .4)); g.addColorStop(1, rgba(col(c), 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); },
      wash: wash
    };
    return P;
  }
  SC.Painter = Painter;

  // ---------- kit: the things places are made of ----------
  var K = SC.kit = {
    cloud: function (D, x, y, s) {
      var cl = [[x, y, 16 * s, 6 * s], [x - 12 * s, y + 2 * s, 10 * s, 4.6 * s], [x + 13 * s, y + 1.5 * s, 11 * s, 5 * s], [x + 3 * s, y - 4 * s, 10 * s, 5.4 * s]];
      D.blob(cl.map(function (q) { return [q[0], q[1] + q[3] * .45, q[2] * .95, q[3] * .6]; }), 'cloudShade', { sh: false });
      D.blob(cl, 'cloud', { shade: ['down', 'cloudShade', .45, 1.4] });
      D.blob([[x - 3 * s, y - 3 * s, 9 * s, 3 * s]], '#ffffff', { a: D.night ? .08 : .5, sh: false });
    },
    pole: function (D, x, top, foot, o) {
      o = o || {};
      D.rect(x - 2.2, top, 4.4, foot - top, 'pole', { shade: ['right', 'poleShade', .7, 1] });
      D.rect(x - 12, top + 8, 24, 2.2, 'poleShade'); D.rect(x - 8, top + 18, 16, 1.8, 'poleShade');
      [-10, -4, 4, 10].forEach(function (dx) { D.rect(x + dx - .8, top + 5.6, 1.6, 2.6, 'metalDark', { sh: false }); });
      if (o.box) D.rect(x - 4.6, top + 46, 9.2, 13, 'metal', { r: 1.5, shade: ['right', 'metalDark', .5] });
      if (o.sign) { D.rect(x - 5, top + 70, 10, 13, o.sign, { r: 1 }); D.rect(x - 3, top + 74, 6, 1.2, '#ffffff', { sh: false, a: .8 }); }
    },
    wires: function (D, pts, sag) { for (var i = 0; i < pts.length - 2; i += 2) D.line([pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2 + sag, pts[i + 2], pts[i + 3]], 'wire', .55, { curve: true }); },
    tree: function (D, x, foot, h, s) {
      D.rect(x - 1.6 * s, foot - h * .45, 3.2 * s, h * .45, 'woodDark', { shade: ['right', '#2a1d12', .4] });
      var R = D.R, cl = [];
      for (var i = 0; i < 7; i++) cl.push([x + (R() - .5) * 18 * s, foot - h * .55 - R() * h * .35, (7 + R() * 5) * s, (6 + R() * 4) * s]);
      D.blob(cl, 'leaf2', { shade: ['down', '#1e3322', .5] });
      D.blob(cl.slice(0, 4).map(function (q) { return [q[0] - 2 * s, q[1] - 2 * s, q[2] * .7, q[3] * .6]; }), 'leaf', { sh: false });
    },
    planter: function (D, x, foot, w, kind) {
      D.poly([x - w / 2, foot - w * .55, x + w / 2, foot - w * .55, x + w * .38, foot, x - w * .38, foot], 'pot', { shade: ['right', '#5a2a18', .45] });
      var R = D.R;
      if (kind === 'grass') { for (var i = 0; i < 14; i++) { var bx = x + (R() - .5) * w * .7, tx = bx + (R() - .5) * w * 1.1, ty = foot - w * .55 - w * (.6 + R() * .7); D.line([bx, foot - w * .5, (bx + tx) / 2, (foot + ty) / 2 - 2, tx, ty], i % 3 ? '#c9a868' : '#a98a52', .7, { curve: true }); } }
      else { var cl = []; for (var j = 0; j < 6; j++) cl.push([x + (R() - .5) * w * .9, foot - w * .6 - R() * w * .7, w * (.2 + R() * .14), w * (.24 + R() * .14)]); D.blob(cl, j % 2 ? 'leaf' : 'leaf2', { shade: ['down', '#1e3322', .4] }); }
    },
    bench: function (D, x, foot, w) {
      D.rect(x - w / 2, foot - 9, w, 2.6, 'wood', { shade: ['down', 'woodDark', .5] });
      D.rect(x - w / 2, foot - 15, w, 2.2, 'wood', { shade: ['down', 'woodDark', .5] });
      D.rect(x - w / 2 + 2, foot - 9, 1.6, 9, 'metalDark'); D.rect(x + w / 2 - 3.6, foot - 9, 1.6, 9, 'metalDark');
      D.rect(x - w / 2 + 2, foot - 15, 1.2, 6, 'metalDark', { sh: false }); D.rect(x + w / 2 - 3.2, foot - 15, 1.2, 6, 'metalDark', { sh: false });
    },
    aboard: function (D, x, foot, c, lines) {
      D.poly([x - 7, foot, x - 5, foot - 20, x + 5, foot - 20, x + 7, foot], 'woodDark');
      D.poly([x - 5.6, foot - 2, x - 4.2, foot - 18.6, x + 4.2, foot - 18.6, x + 5.6, foot - 2], c || '#2d2b29');
      for (var i = 0; i < (lines || 4); i++) D.rect(x - 3.4, foot - 16 + i * 3.4, 4 + D.R() * 3, .7, '#f2efe6', { sh: false, a: .8 });
    },
    postbox: function (D, x, foot) {
      D.rect(x - 4.4, foot - 22, 8.8, 22, 'post', { r: [4.4, 4.4, .8, .8], shade: ['right', 'postDark', .6, 1.2] });
      D.ell(x, foot - 22.2, 5.2, 1.8, 'postDark'); D.rect(x - 3, foot - 17, 6, 1.1, '#2a1410', { sh: false });
      D.rect(x - 2.4, foot - 12, 4.8, 3.6, '#f3eee4', { sh: false, a: .85 });
    },
    bike: function (D, x, foot, c) {
      D.line([x - 7, foot - 4, x, foot - 4, x + 6.5, foot - 4], 'metalDark', .9);
      D.ctx.save(); D.ctx.strokeStyle = D.col('metalDark'); D.ctx.lineWidth = .9; [-7, 7].forEach(function (dx) { D.ctx.beginPath(); D.ctx.arc(x + dx, foot - 4, 4, 0, Math.PI * 2); D.ctx.stroke(); }); D.ctx.restore();
      D.line([x - 7, foot - 4, x - 2, foot - 11, x + 4, foot - 11, x + 7, foot - 4], c || '#3b6c8f', 1.2); D.line([x - 2, foot - 11, x, foot - 4, x + 4, foot - 11], c || '#3b6c8f', 1.2);
      D.line([x + 4, foot - 11, x + 5, foot - 14], 'metalDark', .9); D.rect(x - 4, foot - 12.4, 4, 1.4, '#2b2b2b', { sh: false });
    },
    vend: function (D, x, foot, c) {
      D.rect(x - 9, foot - 34, 18, 34, c || '#d8dde3', { r: 1, shade: ['right', 'metalDark', .45] });
      D.rect(x - 7, foot - 31, 14, 13, 'win', { sh: false });
      for (var r = 0; r < 2; r++) for (var i = 0; i < 4; i++) D.rect(x - 6 + i * 3.4, foot - 30 + r * 6.4, 2.2, 4.6, ['#d9493a', '#3f7fc0', '#f2c14a', '#3a9a63'][(i + r) % 4], { sh: false });
      D.rect(x - 7, foot - 15, 14, 2, '#3a3d42', { sh: false }); D.rect(x - 6, foot - 8, 12, 4, '#2e3136', { sh: false });
    },
    awning: function (D, x0, x1, y, h, c1, c2, n) {
      var w = (x1 - x0) / n;
      for (var i = 0; i < n; i++) { var a = x0 + i * w; D.path(function (x) { x.moveTo(a, y); x.lineTo(a + w, y); x.lineTo(a + w + 1.2, y + h); x.quadraticCurveTo(a + w / 2 + .6, y + h + 3, a + 1.2, y + h); x.closePath(); }, [a, y, w, h + 3], i % 2 ? c2 : c1, { shk: .6, shade: ['down', '#3a1a10', .25] }); }
    },
    sign: function (D, t, x, y, size, c, o) { D.text(t, x, y, size, c, Object.assign({ ls: size * .12 }, o || {})); },
    pavement: function (D, S, o) {
      o = o || {}; var yg = S.yg;
      D.rect(-2, yg, 404, 302 - yg, o.base || 'pave', { sh: false, shade: ['down', 'paveLine', .2] });
      if (o.kerb !== false) D.rect(-2, yg, 404, 2.2, 'kerb', { sh: false });
      var R = D.R;
      if (o.slabs !== false) { for (var j = 1; j < 6; j++) D.line([-2, yg + j * j * 1.6 + 2, 402, yg + j * j * 1.6 + 2], 'paveLine', .45, { a: .8 });
        for (var i = -8; i <= 8; i++) D.line([200 + i * 26, yg + 2, 200 + i * 52, 302], 'paveLine', .35, { a: .7 }); }
      if (o.road) { D.rect(-2, o.road, 404, 302 - o.road, 'road', { sh: false, shade: ['down', '#3a3c40', .25] }); D.rect(-2, o.road, 404, 1.6, 'kerb', { sh: false });
        for (var m = 0; m < 6; m++) D.rect(10 + m * 72, o.road + (302 - o.road) * .55, 40, 1.6, 'roadLine', { sh: false, a: .9 }); }
      for (var n = 0; n < 50; n++) D.rect(R() * 400, yg + 3 + R() * (300 - yg), .6 + R() * 1.2, .4, 'paveLite', { sh: false, a: .5 });
    }
  };

  // ---------- people: flat shapes, shaded in two steps, drawn as a pure function of time ----------
  // f: { x, foot, s (scale), walk (distance walked, or null standing), face: 'front'|'left'|'right', o: outfit, a: alpha, wave }
  var SKIN = ['#e9b98f', '#c98e62', '#8d5a3b', '#f1cfa8'];
  function person(ctx, f, pal) {
    var o = f.o, s = f.s, x = f.x, y = f.foot, a = f.a == null ? 1 : f.a, night = pal.night;
    if (a <= 0) return;
    var shadeC = night ? '#05060c' : (pal.figShade || '#2b2420'), shK = night ? .5 : .28;
    function c(n) { var v = o[n] || '#888'; return night ? mix(v, '#1a2040', .46) : LT[pal.light] && LT[pal.light].mul ? mul(v, LT[pal.light].mul) : v; }
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
    var walking = f.walk != null, ph = walking ? f.walk / 13 * Math.PI * 2 : 0, sw = walking ? Math.sin(ph) : 0, bob = walking ? Math.abs(Math.cos(ph)) * .9 : 0;
    var side = f.face === 'left' || f.face === 'right', dir = f.face === 'left' ? -1 : 1;
    function fillP(col, fn) { ctx.fillStyle = col; ctx.beginPath(); fn(); ctx.fill(); }
    function rr(x0, y0, w, h, r) { ctx.roundRect(x0, y0, w, h, r); }
    var hip = -19 - bob, sh = -32 - bob, head = -37.5 - bob;
    if (!side) {
      // legs: front view stepping toward us; the swinging foot lifts and comes forward (lower on the page)
      var lA = sw, lB = -sw;
      [[-2.3, lA], [2.3, lB]].forEach(function (L) {
        var lift = Math.max(0, L[1]) * 2.2, fwd = Math.max(0, -L[1]) * 1.1;
        fillP(c('pants'), function () { rr(L[0] - 1.9, hip, 3.8, -hip - 2 - lift + fwd, 1.2); });
        fillP(c('shoe'), function () { ctx.ellipse(L[0], -1.6 - lift + fwd, 2.4, 1.6, 0, 0, Math.PI * 2); });
      });
      // torso
      fillP(c('top'), function () { ctx.moveTo(-5.6, sh + 1.5); ctx.quadraticCurveTo(-6, sh - .5, -3.5, sh - 1); ctx.lineTo(3.5, sh - 1); ctx.quadraticCurveTo(6, sh - .5, 5.6, sh + 1.5); ctx.lineTo(5.2, hip + 1); ctx.lineTo(-5.2, hip + 1); ctx.closePath(); });
      if (o.inner) fillP(c('inner'), function () { ctx.moveTo(-1.6, sh - 1); ctx.lineTo(1.6, sh - 1); ctx.lineTo(0, sh + 5); ctx.closePath(); });
      if (o.bag) fillP(c('bag'), function () { rr(3.4, hip - 7, 4, 6, 1); });
      // arms swing against the legs
      [[-1, -sw], [1, sw]].forEach(function (A) { var ax = A[0] * 5.6, dy = A[1] * 1.6;
        fillP(c('top'), function () { rr(ax - 1.5, sh, 3, 12 - Math.abs(dy) * .5, 1.4); });
        fillP(c('skin'), function () { ctx.arc(ax, sh + 12.6 - Math.abs(dy) * .5 + dy * .4, 1.4, 0, Math.PI * 2); }); });
      // head
      fillP(c('skin'), function () { rr(-1.2, head + 3, 2.4, 3, .5); });
      fillP(c('skin'), function () { ctx.ellipse(0, head, 3.6, 4.1, 0, 0, Math.PI * 2); });
      fillP(c('hair'), function () { ctx.ellipse(0, head - 1.4, 3.9, 3, 0, Math.PI, 0); if (o.long) rr(-3.9, head - 1.4, 7.8, 7, 2); });
      if (o.hat) { fillP(c('hat'), function () { ctx.ellipse(0, head - 2.4, 4.2, 3.2, 0, Math.PI, 0); }); fillP(c('hat'), function () { rr(-4.6, head - 2.8, 9.2, 1.6, .8); }); }
      if (o.cap) fillP(c('hat'), function () { ctx.ellipse(0, head - 2.6, 4, 2.8, 0, Math.PI, 0); });
      if (o.glasses && !night) { ctx.strokeStyle = '#26262a'; ctx.lineWidth = .45; ctx.beginPath(); ctx.arc(-1.4, head + .2, .9, 0, Math.PI * 2); ctx.moveTo(2.3, head + .2); ctx.arc(1.4, head + .2, .9, 0, Math.PI * 2); ctx.stroke(); }
      // the shadow side, in one step, over everything drawn so far
      ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = rgba(shadeC, shK);
      ctx.fillRect(f.lit === 'left' ? 0.4 : -9, -48, 8.6, 50);
      if (night) { ctx.fillStyle = 'rgba(255,214,150,.18)'; ctx.fillRect(-9, -48, 18, 50); }
      ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.scale(dir, 1);
      var la = sw * .45;
      [[la, c('pants')], [-la, c('pants')]].forEach(function (L, i) {
        ctx.save(); ctx.translate(0, hip); ctx.rotate(L[0]); fillP(i ? mix(L[1], shadeC, .25) : L[1], function () { rr(-1.8, 0, 3.6, -hip - 1.4, 1.2); });
        fillP(c('shoe'), function () { ctx.ellipse(1.2, -hip - 1.4, 2.6, 1.4, 0, 0, Math.PI * 2); }); ctx.restore(); });
      ctx.save(); ctx.translate(0, sh + 1); ctx.rotate(-sw * .4); fillP(mix(c('top'), shadeC, .2), function () { rr(-1.4, 0, 2.8, 11.5, 1.3); }); ctx.restore();
      fillP(c('top'), function () { ctx.moveTo(-3.4, sh); ctx.quadraticCurveTo(0, sh - 2, 3.4, sh); ctx.lineTo(3.6, hip + 1); ctx.lineTo(-3.6, hip + 1); ctx.closePath(); });
      if (o.bag) fillP(c('bag'), function () { rr(-6.4, hip - 8, 3.4, 6.4, 1); });
      ctx.save(); ctx.translate(0, sh + 1); ctx.rotate(sw * .4); fillP(c('top'), function () { rr(-1.4, 0, 2.8, 11.5, 1.3); }); fillP(c('skin'), function () { ctx.arc(0, 12, 1.3, 0, Math.PI * 2); }); ctx.restore();
      fillP(c('skin'), function () { ctx.ellipse(.4, head, 3.4, 4, 0, 0, Math.PI * 2); });
      fillP(c('hair'), function () { ctx.ellipse(-.6, head - 1.2, 3.6, 3, -.2, Math.PI * .9, Math.PI * 2.05); if (o.long) rr(-3.8, head - 1.2, 4.4, 7, 2); });
      if (o.hat) { fillP(c('hat'), function () { ctx.ellipse(0, head - 2.4, 4, 3, 0, Math.PI, 0); }); fillP(c('hat'), function () { rr(-4.6, head - 2.8, 10, 1.6, .8); }); }
      if (o.cap) { fillP(c('hat'), function () { ctx.ellipse(0, head - 2.6, 3.8, 2.8, 0, Math.PI, 0); rr(2, head - 3, 4, 1.2, .6); }); }
      ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = rgba(shadeC, shK * .8); ctx.fillRect(-9, -48, 6.2, 50);
      if (night) { ctx.fillStyle = 'rgba(255,214,150,.16)'; ctx.fillRect(-9, -48, 18, 50); }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
  // one sprite per figure so a fading figure never shows its own overlaps
  var spr = null;
  function drawFig(x, f, pal, k) {
    var w = Math.ceil(26 * f.s * k), h = Math.ceil(52 * f.s * k);
    if (!spr) spr = cv(64, 64);
    if (spr.width < w || spr.height < h) { spr.width = Math.max(spr.width, w); spr.height = Math.max(spr.height, h); }
    var g = spr.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w + 2, h + 2);
    g.setTransform(k, 0, 0, k, w / 2, h - 3 * f.s * k);
    person(g, Object.assign({}, f, { x: 0, foot: 0, a: 1 }), pal);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = f.a == null ? 1 : f.a;
    x.drawImage(spr, 0, 0, w, h, Math.round(f.x * k - w / 2), Math.round(f.foot * k - h + 3 * f.s * k), w, h); x.restore();
  }
  SC.person = person;
  var OUT = {
    lead: { hat: '#f2c230', hair: '#2a1d16', skin: SKIN[0], top: '#3f5d4c', inner: '#efe9dc', pants: '#26272b', shoe: '#efede6', glasses: true },
    ada: { hair: '#3a2418', skin: SKIN[1], top: '#c4563a', pants: '#2c3a52', shoe: '#2a2a2a', long: true, bag: '#d9c7a0' },
    tomas: { cap: true, hat: '#2d3e5c', hair: '#1c1612', skin: SKIN[3], top: '#e0d6c2', pants: '#4a4d52', shoe: '#c9c9c4' },
    noor: { hair: '#14100e', skin: SKIN[2], top: '#7a8fb0', pants: '#e2dccd', shoe: '#7a5433', long: true },
    jun: { hair: '#1d1a19', skin: SKIN[3], top: '#2b2c30', pants: '#8b7a5e', shoe: '#efede6', glasses: true },
    rosa: { hair: '#8a4a2a', skin: SKIN[0], top: '#e7c86a', pants: '#3b3b40', shoe: '#2a2a2a', long: true, bag: '#2f6f73' },
    walker1: { hair: '#3b2a20', skin: SKIN[1], top: '#566b84', pants: '#2b2d31', shoe: '#2a2a2a', bag: '#b98a58' },
    walker2: { cap: true, hat: '#b84a3a', hair: '#1c1612', skin: SKIN[0], top: '#38423a', pants: '#c9bfa8', shoe: '#efede6' },
    walker3: { hair: '#d1b48a', skin: SKIN[3], top: '#9a4f63', pants: '#2b2d31', shoe: '#5a4a3a', long: true },
    barista: { hair: '#2a1d16', skin: SKIN[1], top: '#2f3a44', inner: '#efe9dc', pants: '#2b2d31', shoe: '#222' }
  };
  SC.OUT = OUT;
  // the crew comes out of the door one after another, walks toward us and stops; the loop starts again every 17.5 s
  function crewAt(S, t) {
    var C = S.crew || [], out = [], d = S.door || { x: 200, y: S.yg - 1 };
    C.forEach(function (m, i) {
      var t0 = i * .55, u = t - t0, dur = 2.6;
      if (u < 0) return;
      var a = Math.min(1, u / .35), e = Math.min(1, u / dur), ee = 1 - Math.pow(1 - e, 2);
      var fy = d.y + (m.y - d.y) * ee, fx = d.x + (m.x - d.x) * ee, s = .78 + .26 * (fy - S.yg) / (300 - S.yg);
      if (t > 16.6) a = Math.max(0, 1 - (t - 16.6) / .5);
      out.push({ x: fx, foot: fy, s: s * (m.h || 1), walk: e < 1 ? ee * dur * 9 : null, face: 'front', o: OUT[m.o], a: a, lit: S.lit });
    });
    return out;
  }
  function passersAt(S, t) {
    return (S.passers || []).map(function (p, i) {
      var per = p.period || 26, u = ((t + p.off) % per + per) % per, x = p.dir > 0 ? -20 + u * p.v : 420 - u * p.v;
      if (x < -20 || x > 420) return null;
      var s = .78 + .26 * (p.foot - S.yg) / (300 - S.yg);
      return { x: x, foot: p.foot, s: s, walk: u * p.v, face: p.dir > 0 ? 'right' : 'left', o: OUT[p.o], a: 1 };
    }).filter(Boolean);
  }
  SC.figures = function (S, pass, t) {
    if (pass === 'crew') return crewAt(S, t);
    if (pass === 'passers') return passersAt(S, t);
    if (pass === 'inside') return (S.inside || []).map(function (m) { return { x: m.x + Math.sin(t * .7) * 2, foot: m.y, s: .7, walk: null, face: 'front', o: OUT[m.o], a: 1 }; });
    return [];
  };
  // draw a pass at time t onto canvas c (full 400 x 300 drawing at c.width / 400 px per unit). Returns the figures drawn.
  SC.drawPass = function (c, S, pal, pass, t) {
    var x = c.getContext('2d'), k = c.width / 400; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    var figs = SC.figures(S, pass, t).sort(function (a, b) { return a.foot - b.foot; });
    figs.forEach(function (f) { drawFig(x, f, pal, k); });
    return figs.map(function (f) { return [f.x, f.foot, f.s]; });
  };

  // ---------- paint a place at a light: every sheet the book needs ----------
  SC.paint = function (S, light, px) {
    var pal = SC.palette(S, light); pal.light = light;
    var k = px / 400, W = Math.round(400 * k), H = Math.round(300 * k), yg = S.yg, night = light === 'night', L = LT[light];
    function sheet(r) { var c = cv((r[2] - r[0]) * k, (r[3] - r[1]) * k), x = c.getContext('2d'); x.setTransform(k, 0, 0, k, -r[0] * k, -r[1] * k); return c; }
    var out = { pal: pal, light: light, k: k, yg: yg, pieces: [], S: S };
    // the sky: a backdrop across the spread
    var sky = sheet([0, 0, 400, yg + 1]), sx = sky.getContext('2d'), g = sx.createLinearGradient(0, 0, 0, yg);
    g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]); sx.fillStyle = g; sx.fillRect(0, 0, 400, yg + 1);
    var D = Painter(sx, k, pal, S.seed);
    if (night) { for (var i = 0; i < 60; i++) D.rect(D.R() * 400, D.R() * yg * .6, .7, .7, '#fff6e2', { sh: false, a: .3 + D.R() * .6 });
      D.glow(S.moon ? S.moon[0] : 330, S.moon ? S.moon[1] : 34, 18, '#fff3d6', .18); D.ell(S.moon ? S.moon[0] : 330, S.moon ? S.moon[1] : 34, 6, 6, '#f6ecd0', { sh: false }); }
    else if (light === 'golden') D.glow(380, yg * .55, 140, '#ffd9a0', .45, 1, .6);
    else D.glow(60, 20, 120, '#ffffff', .28, 1.4, .7);
    (S.skyline || []).forEach(function (b) { D.rect(b[0], yg - b[1], b[2], b[1], night ? '#1a2244' : mix(L.sky[1], '#8a96a8', .35), { sh: false, a: .55 }); });
    grain(sky, night);
    out.pieces.push({ kind: 'sky', canvas: sky, r: { x0: 0, y0: 0, x1: 400, y1: yg + 1 }, foot: yg, hitAll: true });
    // clouds float in front of it
    (S.clouds || [[90, 40, 1], [280, 62, .8]]).forEach(function (q, ci) {
      var r = [q[0] - 32 * q[2], q[1] - 14 * q[2], q[0] + 32 * q[2], q[1] + 12 * q[2]], c = sheet(r); K.cloud(Painter(c.getContext('2d'), k, pal, S.seed + ci), q[0], q[1], q[2]); grain(c, night);
      out.pieces.push({ kind: 'cloud', canvas: c, r: { x0: r[0], y0: r[1], x1: r[2], y1: r[3] }, foot: yg, drift: .5 + (ci % 3) * .2, idx: ci });
    });
    // things far back, each its own standing piece
    (S.back || []).forEach(function (b, bi) {
      var c = sheet(b.r); b.draw(Painter(c.getContext('2d'), k, pal, S.seed + 20 + bi), S, pal); grain(c, night);
      out.pieces.push({ kind: 'back', canvas: c, r: { x0: b.r[0], y0: b.r[1], x1: b.r[2], y1: b.r[3] }, foot: yg, big: b.r[2] - b.r[0] > 240, idx: bi, alphaHit: true });
    });
    // the room behind the windows
    if (S.inner) { var ic = sheet(S.inner.r); S.inner.draw(Painter(ic.getContext('2d'), k, pal, S.seed + 40), S, pal); grain(ic, night);
      out.pieces.push({ kind: 'inner', canvas: ic, r: { x0: S.inner.r[0], y0: S.inner.r[1], x1: S.inner.r[2], y1: S.inner.r[3] }, foot: yg }); }
    // the wall, with its openings cut out
    if (S.facade) { var fc = sheet(S.facade.r), fx = fc.getContext('2d'); S.facade.draw(Painter(fx, k, pal, S.seed + 50), S, pal);
      if (S.facade.holes) { fx.save(); fx.globalCompositeOperation = 'destination-out'; fx.fillStyle = '#000'; S.facade.holes(fx); fx.restore(); }
      grain(fc, night);
      out.pieces.push({ kind: 'facade', canvas: fc, r: { x0: S.facade.r[0], y0: S.facade.r[1], x1: S.facade.r[2], y1: S.facade.r[3] }, foot: yg, alphaHit: true }); }
    // what stands proud of the wall, each a beat further forward
    (S.relief || []).forEach(function (b, bi) {
      var c = sheet(b.r); b.draw(Painter(c.getContext('2d'), k, pal, S.seed + 60 + bi), S, pal); grain(c, night);
      out.pieces.push({ kind: 'relief', canvas: c, r: { x0: b.r[0], y0: b.r[1], x1: b.r[2], y1: b.r[3] }, foot: yg, tier: b.tier || 1, toy: b.toy || null, alphaHit: true });
    });
    // what stands on the pavement; every place gets the street's red post box at its edge, for the guest cards
    var props = (S.props || []).slice();
    if (!props.some(function (b) { return b.post; })) { var px = S.postX || 26, pf = Math.min(296, (S.postFoot || yg + 20));
      props.push({ r: [px - 8, pf - 26, px + 8, pf + 1], foot: pf, post: true, slot: { x: px, y: pf - 17 }, draw: function (D) { K.postbox(D, px, pf); } }); }
    props.forEach(function (b, bi) {
      var c = sheet(b.r); b.draw(Painter(c.getContext('2d'), k, pal, S.seed + 80 + bi), S, pal); grain(c, night);
      var glowC = null;
      if (b.toy === 'light') { glowC = cv(c.width, c.height); var gx = glowC.getContext('2d'); gx.drawImage(c, 0, 0); gx.globalCompositeOperation = 'source-in';
        var gg = gx.createLinearGradient(0, 0, 0, glowC.height); gg.addColorStop(0, '#fff3d0'); gg.addColorStop(.6, '#ffd98a'); gg.addColorStop(1, '#4a3a20'); gx.fillStyle = gg; gx.fillRect(0, 0, glowC.width, glowC.height); }
      out.pieces.push({ kind: 'prop', canvas: c, glow: glowC, r: { x0: b.r[0], y0: b.r[1], x1: b.r[2], y1: b.r[3] }, foot: b.foot, toy: b.toy || 'rock', air: !!b.air, post: !!b.post, slot: b.slot, alphaHit: true });
    });
    // the ground, printed flat across both pages
    var gc = cv(W, H), gxx = gc.getContext('2d'); gxx.setTransform(k, 0, 0, k, 0, 0); gxx.fillStyle = pal.pave; gxx.fillRect(0, 0, 400, 300);
    var GD = Painter(gxx, k, pal, S.seed + 90); (S.ground || function (D) { K.pavement(D, S); })(GD, S, pal);
    if (S.spill && (night || light === 'golden')) S.spill(GD, S, pal, night ? 1 : .35);
    grain(gc, night); out.ground = gc;
    // whatever is lit from inside, added over the wall
    if (S.glowOver && (night || light === 'golden')) { var oc = cv(W, H), ox = oc.getContext('2d'); ox.setTransform(k, 0, 0, k, 0, 0); S.glowOver(Painter(ox, k, pal, 3), S, pal, night ? 1 : .3); out.over = oc; }
    return out;
  };
  // the whole place flat, for the stamps and the guest card: everything composited front to back
  SC.flat = function (S, light, px, t) {
    var R = SC.paint(S, light, px), c = cv(400 * R.k, 300 * R.k), x = c.getContext('2d'), k = R.k;
    x.drawImage(R.ground, 0, 0);
    var order = { sky: 0, cloud: 1, back: 2, inner: 3, facade: 5, relief: 6, prop: 8 };
    var people = cv(c.width, c.height), ins = cv(c.width, c.height);
    SC.drawPass(people, S, R.pal, 'crew', t == null ? 8 : t); SC.drawPass(ins, S, R.pal, 'inside', 0);
    R.pieces.slice().sort(function (a, b) { return (order[a.kind] - order[b.kind]) || ((a.foot || 0) - (b.foot || 0)); }).forEach(function (p, i, arr) {
      if (p.kind === 'facade') x.drawImage(ins, 0, 0);
      x.drawImage(p.canvas, p.r.x0 * k, p.r.y0 * k, (p.r.x1 - p.r.x0) * k, (p.r.y1 - p.r.y0) * k);
    });
    if (R.over) { x.globalCompositeOperation = 'lighter'; x.drawImage(R.over, 0, 0); x.globalCompositeOperation = 'source-over'; }
    x.drawImage(people, 0, 0);
    return { canvas: c, pal: R.pal };
  };
  var flatCache = {};
  SC.stamp = function (S, light, w, h) {   // a miniature, cropped round the building at the stamp's shape
    var key = S.id + '|' + light + '|' + w; if (flatCache[key]) return flatCache[key];
    var F = SC.flat(S, light, 360), k = F.canvas.width / 400, r = S.stampBox || [40, 70, 360, 300], ar = w / h, bw = r[2] - r[0], bh = bw / ar, y0 = Math.min(300 - bh, Math.max(0, r[3] - bh));
    var c = cv(w * 2, h * 2); c.getContext('2d').drawImage(F.canvas, r[0] * k, y0 * k, bw * k, bh * k, 0, 0, c.width, c.height);
    return (flatCache[key] = c.toDataURL('image/jpeg', .86));
  };
  SC.period = function (S) { return S.period || 'midday'; };
})();
