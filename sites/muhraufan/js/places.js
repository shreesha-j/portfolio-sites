/* The places Your Studio was last spotted, newest first. Invented spots, drawn with the kit in scenes.js.
   A shop is described by its wall, its openings (windows and a door), what is inside, and what stands outside. */
(function () {
  'use strict';
  var SC = window.Scenes, K = SC.kit, mix = SC.mix;

  // ---------- a shopfront from a few facts ----------
  function shop(o) {
    var yg = o.yg || 244, x0 = o.x0, x1 = o.x1, top = o.top, ops = o.openings;
    function cut(x, q) { ops.forEach(function (w) { x.beginPath(); if (w.arch) { x.moveTo(w.x, w.y + w.h); x.lineTo(w.x, w.y + w.w / 2); x.arc(w.x + w.w / 2, w.y + w.w / 2, w.w / 2, Math.PI, 0); x.lineTo(w.x + w.w, w.y + w.h); } else x.rect(w.x, w.y, w.w, w.h); x.closePath(); x.fill(); }); }
    var spec = {
      yg: yg,
      inner: { r: [x0 + 2, top + 4, x1 - 2, yg + 1], draw: function (D, S) {
        var ix0 = x0 + 2, ix1 = x1 - 2;
        D.rect(ix0, top + 4, ix1 - ix0, yg - top - 3, 'inWall', { sh: false, shade: ['down', 'inShade', .4] });
        D.rect(ix0, yg - 14, ix1 - ix0, 15, 'inFloor', { sh: false });
        (o.inside || function () {})(D, S, ix0, ix1, top);
        // pendant lamps over every opening
        ops.forEach(function (w) { if (w.door) return; var lx = w.x + w.w / 2; D.line([lx, top + 4, lx, w.y + 8], 'inCord', .4); D.poly([lx - 3.4, w.y + 12, lx - 1.2, w.y + 7.6, lx + 1.2, w.y + 7.6, lx + 3.4, w.y + 12], 'lamp', { shk: .4 }); });
      } },
      facade: { r: [x0 - 2, top - (o.parapet || 0) - 2, x1 + 2, yg + 1], draw: function (D, S) {
        o.wall(D, S, x0, x1, top, yg);
        ops.forEach(function (w) { D.rect(w.x - 1.4, w.y + w.h, w.w + 2.8, 2.2, 'sill', { shk: .5 }); });
      }, holes: cut },
      relief: [{ r: [x0 - 2, top - 2, x1 + 2, yg + 1], tier: 1, draw: function (D, S) {
        ops.forEach(function (w) {
          var fc = o.frame || 'frame';
          if (w.arch) { D.ctx.save(); D.ctx.strokeStyle = D.col(fc); D.ctx.lineWidth = 2.4; D.ctx.beginPath(); D.ctx.moveTo(w.x + 1, w.y + w.h); D.ctx.lineTo(w.x + 1, w.y + w.w / 2); D.ctx.arc(w.x + w.w / 2, w.y + w.w / 2, w.w / 2 - 1, Math.PI, 0); D.ctx.lineTo(w.x + w.w - 1, w.y + w.h); D.ctx.stroke(); D.ctx.restore(); }
          else { D.rect(w.x, w.y, w.w, 2.4, fc, { shk: .5 }); D.rect(w.x, w.y, 2.4, w.h, fc, { shk: .5 }); D.rect(w.x + w.w - 2.4, w.y, 2.4, w.h, fc, { shk: .5 }); D.rect(w.x, w.y + w.h - 2.4, w.w, 2.4, fc, { shk: .5 }); }
          if (w.door) { D.rect(w.x + 2.4, w.y + 2.4, (w.w - 4.8) * .42, w.h - 4.8, o.doorC || 'door', { shade: ['right', '#000000', .25] }); D.rect(w.x + 2.4 + (w.w - 4.8) * .42 - 3, w.y + w.h * .55, 1.2, 6, 'metal', { sh: false }); }
          else if (w.mull !== false) { var n = w.mull || Math.max(1, Math.round(w.w / 26)); for (var i = 1; i < n; i++) D.rect(w.x + i * w.w / n - 1, w.y, 2, w.h, fc, { shk: .4 }); if (w.tr) D.rect(w.x, w.y + w.tr, w.w, 1.8, fc, { shk: .4 }); }
          if (!w.door) { D.ctx.save(); D.ctx.globalAlpha = D.night ? .05 : .22; D.ctx.fillStyle = '#ffffff'; D.ctx.beginPath(); D.ctx.moveTo(w.x + w.w * .15, w.y + w.h); D.ctx.lineTo(w.x + w.w * .45, w.y); D.ctx.lineTo(w.x + w.w * .55, w.y); D.ctx.lineTo(w.x + w.w * .25, w.y + w.h); D.ctx.fill(); D.ctx.restore(); }
        });
      } }].concat(o.relief || []),
      props: o.props || [],
      door: o.door,
      glowOver: function (D, S, pal, kk) {
        ops.forEach(function (w) { D.ctx.save(); D.ctx.globalAlpha = .55 * kk; D.ctx.fillStyle = pal.glow; D.ctx.fillRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4); D.ctx.restore(); D.glow(w.x + w.w / 2, w.y + w.h / 2, Math.max(w.w, w.h) * .9, pal.glow, .32 * kk, 1, .8); });
        (o.lamps || []).forEach(function (l) { D.glow(l[0], l[1], l[2] || 14, pal.glow, .5 * kk); });
      },
      spill: function (D, S, pal, kk) { ops.forEach(function (w) { D.glow(w.x + w.w / 2, yg + 6, w.w * 1.1, pal.glow, .42 * kk, 1, .35); }); },
      stampBox: o.stampBox || [x0 - 20, top - 30, x1 + 20, 296]
    };
    return spec;
  }
  function make(id, base, extra) { SC.add(Object.assign(base, extra)); }

  // ---------- 1. Kiln & Kettle: a low roastery in corrugated green, three arched windows and a timber door ----------
  (function () {
    var yg = 244, x0 = 58, x1 = 346, top = 150;
    var ops = [{ x: 78, y: 170, w: 44, h: 62, arch: true, mull: 2 }, { x: 136, y: 170, w: 44, h: 62, arch: true, mull: 2 }, { x: 194, y: 170, w: 44, h: 62, arch: true, mull: 2 }, { x: 258, y: 176, w: 30, h: 66, door: true }];
    var S = shop({ yg: yg, x0: x0, x1: x1, top: top, openings: ops, parapet: 0, door: { x: 273, y: yg - 2 }, lamps: [[300, 184, 12]],
      wall: function (D) {
        D.poly([x0 - 6, top + 2, (x0 + x1) / 2, top - 22, x1 + 6, top + 2], 'roof', { shade: ['down', '#000000', .3] });
        D.rect(x0, top, x1 - x0, yg - top, 'clad', { shade: [['down', 'cladShade', .5], ['right', 'cladShade', .3]] });
        for (var i = x0 + 3; i < x1; i += 5.5) D.rect(i, top + 1, 1.1, yg - top - 2, 'cladLine', { sh: false, a: .7 });
        D.rect(x0, yg - 9, x1 - x0, 9, 'plinth', { sh: false, shade: ['down', 'plinthShade', .5] });
        D.rect(x0 - 3, top - 2, x1 - x0 + 6, 4, 'eave', { shk: .6 });
      },
      inside: function (D, S, a, b) {
        D.rect(a + 6, 200, 120, 2, 'inShelf', { sh: false }); for (var i = 0; i < 14; i++) D.rect(a + 8 + i * 8.4, 192 + (i % 3), 5, 8 - (i % 3), ['inBag', '#c9693e', '#2f6f73', 'inBag'][i % 4], { sh: false });
        D.rect(a + 20, 218, 150, 12, 'inCounter', { shade: ['down', '#5a3a1e', .4] }); D.rect(a + 18, 216, 154, 2.4, 'inTop', { sh: false });
        D.ell(a + 150, 206, 9, 9, 'inRoaster', { shade: ['right', '#000000', .4] }); D.rect(a + 147, 188, 6, 12, 'inRoaster'); D.rect(a + 144, 214, 12, 4, '#5c5f63');
        D.rect(a + 52, 208, 16, 10, 'inSteel', { r: 1 }); D.rect(a + 90, 222, 18, 10, 'inTable', { sh: false });
      },
      relief: [{ r: [290, 182, 344, 206], tier: 2, toy: 'hop', draw: function (D) { D.text('KILN &', 317, 192, 6.4, 'letter', { ls: 1.2, w: 800 }); D.text('KETTLE', 317, 201, 6.4, 'letter', { ls: 1.2, w: 800 }); } },
               { r: [96, 128, 116, 172], tier: 2, draw: function (D) { D.rect(100, 130, 9, 42, 'metalDark', { shade: ['right', '#000', .4] }); D.ell(104.5, 130, 6, 2.6, 'metalDark'); } }],
      props: [
        { r: [56, 222, 98, 246], foot: 244.5, draw: function (D) { K.planter(D, 76, 244, 22, 'grass'); } },
        { r: [236, 222, 254, 250], foot: 249, draw: function (D) { K.aboard(D, 245, 249, '#2d2b29', 4); } },
        { r: [302, 216, 342, 252], foot: 251, toy: 'light', draw: function (D) { K.vend(D, 322, 251, '#c9d2d9'); } },
        { r: [20, 230, 60, 262], foot: 261, draw: function (D) { K.bike(D, 40, 261, '#c2563a'); } }
      ] });
    make('kiln', S, {
      id: 'kiln-and-kettle', seed: 1129, seenAt: '2026-11-29T15:01:00+09:00', period: 'night',
      place: { en: 'KILN & KETTLE', ja: 'キルン＆ケトル' }, name: { en: 'Kiln & Kettle', ja: 'キルン＆ケトル' }, area: { en: 'Harbour Row', ja: 'ハーバー通り' },
      with: ['Ada'],
      clouds: [[86, 38, 1], [262, 56, .85], [350, 30, .6]], moon: [332, 30],
      skyline: [[0, 64, 60], [370, 52, 30]],
      pal: { roof: '#2c3033', clad: '#4f6b5e', cladShade: '#2f4339', cladLine: '#3d5649', plinth: '#c9c4b8', plinthShade: '#a9a396', eave: '#b98a5a',
        frame: '#d6ab78', sill: '#b98a5a', door: '#2c5a5f', letter: '#f3eee2',
        inWall: { day: '#e2ddd0', night: '#f2d9a6' }, inShade: { day: '#c3bcab', night: '#c99a5a' }, inFloor: { day: '#b9b2a2', night: '#a87e4a' }, inShelf: '#8f7a5f', inBag: '#f1eee6',
        inCounter: '#c79a68', inTop: '#f1eee6', inRoaster: '#2c2f34', inSteel: '#aeb3b8', inTable: '#f4f2ec', inCord: '#4b4f55', lamp: { day: '#f0ead8', night: '#fff2c4' },
        backWall: '#e9e6df', backShade: '#cfcbc2', backWin: '#7d8fa3', pave: '#73767b', paveLine: '#62656a', paveLite: '#a2a4a6', kerb: '#c9c7c0' },
      back: [
        { r: [26, 86, 176, 246], draw: function (D) { D.rect(30, 90, 142, 156, 'backWall', { shade: [['down', 'backShade', .5], ['right', 'backShade', .3]] }); D.rect(26, 86, 150, 6, 'backShade');
          for (var r = 0; r < 2; r++) for (var i = 0; i < 4; i++) D.rect(40 + i * 33, 104 + r * 26, 20, 14, 'backWin', { sh: false, a: .9 }); } },
        { r: [318, 60, 394, 246], draw: function (D) { K.pole(D, 356, 64, 246, { box: true }); } },
        { r: [176, 70, 400, 112], draw: function (D) { K.wires(D, [176, 98, 356, 72, 400, 80], 8); K.wires(D, [190, 106, 356, 82, 400, 92], 6); } }
      ],
      ground: function (D, S2) { var yg2 = S2.yg; D.rect(-2, yg2, 404, 60, 'pave', { sh: false, shade: ['down', '#4a4c50', .25] }); D.rect(-2, yg2, 404, 2.4, 'kerb', { sh: false });
        D.rect(-2, yg2 + 2.4, 404, 5, 'plinth', { sh: false, a: .55 });
        for (var i = 0; i < 6; i++) D.line([70 + i * 60, 262, 96 + i * 60, 300], 'roadLine', 1, { a: .85 });
        D.line([-2, 260, 402, 258], 'roadLine', .9, { a: .85 });
        for (var n = 0; n < 60; n++) D.rect(D.R() * 400, yg2 + 8 + D.R() * 50, .7, .4, 'paveLite', { sh: false, a: .6 }); },
      crew: [{ o: 'lead', x: 214, y: 276 }, { o: 'ada', x: 232, y: 277 }],
      passers: [{ o: 'walker1', dir: 1, v: 16, foot: 288, off: 4, period: 34 }],
      inside: [{ o: 'barista', x: 120, y: 226 }]
    });
  })();

  // ---------- 2. Paper Lantern Books: stone, a deep red band, a big display window, the doors open ----------
  (function () {
    var yg = 244, x0 = 70, x1 = 330, top = 96;
    var ops = [{ x: 92, y: 160, w: 84, h: 58, mull: 3, tr: 14 }, { x: 196, y: 150, w: 52, h: 94, door: true }, { x: 266, y: 160, w: 44, h: 58, mull: 2 }];
    var S = shop({ yg: yg, x0: x0, x1: x1, top: top, openings: ops, door: { x: 222, y: yg - 2 }, frame: 'frame', doorC: 'door', lamps: [[222, 146, 10]],
      wall: function (D) {
        D.rect(x0, top, x1 - x0, yg - top, 'stone', { shade: [['down', 'stoneShade', .4], ['right', 'stoneShade', .25]] });
        for (var r = 0; r < 10; r++) for (var i = 0; i < 9; i++) D.rect(x0 + (i + (r % 2) * .5) * 30 - 6, top + 40 + r * 11, 28, 9.6, 'stoneLite', { sh: false, a: .35 + D.R() * .25 });
        D.rect(x0, top, x1 - x0, 34, 'glassTop', { shade: ['down', '#ffffff', .2] }); for (var j = 0; j < 9; j++) D.rect(x0 + j * 29, top, 1.4, 34, 'metalDark', { sh: false });
        D.rect(x0 - 3, top + 34, x1 - x0 + 6, 9, 'band', { shade: ['down', '#3a0e0e', .4] });
      },
      inside: function (D, S, a, b) {
        for (var r = 0; r < 4; r++) { D.rect(a + 14, 168 + r * 13, 170, 1.8, 'inShelf', { sh: false }); for (var i = 0; i < 26; i++) D.rect(a + 16 + i * 6.4, 160 + r * 13 + (i % 4 ? 1 : 0), 4.6, 8 - (i % 4 ? 1 : 0), ['#c4563a', '#2f6f73', '#e7c86a', '#efe9dc', '#3f5d4c', '#7a8fb0'][(i + r) % 6], { sh: false }); }
        D.rect(a + 20, 222, 70, 10, 'inTable', { shade: ['down', '#5a3a1e', .3] }); for (var s = 0; s < 6; s++) D.rect(a + 24 + s * 11, 216, 8, 6, ['#efe9dc', '#c4563a', '#2f6f73'][s % 3], { sh: false });
      },
      relief: [{ r: [276, 118, 318, 158], tier: 2, toy: 'hop', draw: function (D) { D.line([290, 120, 290, 126], 'metalDark', .8); D.ell(290, 137, 10, 10, 'signRed', { shade: ['right', '#3a0e0e', .4] }); D.ell(290, 137, 4.4, 6, 'lampC', { sh: false }); D.rect(288.4, 129.6, 3.2, 2.4, '#3a2a20', { sh: false }); } },
               { r: [96, 134, 260, 146], tier: 2, toy: 'hop', draw: function (D) { D.text('PAPER LANTERN BOOKS', 178, 144, 8.2, 'letter', { ls: 2.2, w: 600 }); } }],
      props: [
        { r: [96, 224, 156, 252], foot: 251, draw: function (D) { K.bench(D, 126, 251, 56); } },
        { r: [160, 220, 176, 256], foot: 255, post: true, slot: { x: 168, y: 238 }, draw: function (D) { K.postbox(D, 168, 255); } },
        { r: [300, 222, 336, 250], foot: 249, draw: function (D) { K.planter(D, 318, 249, 20, 'bush'); } },
        { r: [52, 222, 82, 250], foot: 249, draw: function (D) { K.planter(D, 66, 249, 18, 'bush'); } },
        { r: [240, 222, 262, 252], foot: 251, draw: function (D) { K.aboard(D, 251, 251, '#2d2b29', 3); } }
      ] });
    make('books', S, {
      id: 'paper-lantern-books', seed: 1125, seenAt: '2026-11-25T16:10:00+00:00', period: 'golden',
      place: { en: 'PAPER LANTERN BOOKS', ja: 'ペーパーランタン書店' }, name: { en: 'Paper Lantern Books', ja: 'ペーパーランタン書店' }, area: { en: 'Old Quay', ja: '旧波止場' },
      with: ['Ada', 'Tomas', 'Noor', 'Jun'],
      clouds: [[70, 30, .9], [300, 44, 1.1]],
      pal: { stone: '#dcd5c8', stoneShade: '#b9b0a0', stoneLite: '#ebe6dc', glassTop: '#9fb2c0', band: '#8a2b26', frame: '#2e3235', sill: '#a9a396', door: '#2e3235', letter: '#f3eee2', signRed: '#c84a3a', lampC: { day: '#f3e6c8', night: '#ffe2a0' },
        inWall: { day: '#e8e0cc', night: '#f2d39a' }, inShade: { day: '#c9bfa8', night: '#c08a4a' }, inFloor: { day: '#a88e6c', night: '#8a6234' }, inShelf: '#7a5433', inTable: '#a87b4f', inCord: '#3a3a3a',
        pave: '#cfcac0', paveLine: '#b5afa4', kerb: '#b0aa9e', farA: '#c4ccd4', farB: '#d9d2c4', pole: '#9a968e' },
      back: [
        { r: [0, 70, 76, 246], draw: function (D) { D.rect(0, 74, 72, 172, 'farB', { shade: ['down', 'stoneShade', .5] }); for (var i = 0; i < 4; i++) D.rect(10 + (i % 2) * 30, 90 + Math.floor(i / 2) * 40, 18, 24, 'glassTop', { sh: false }); } },
        { r: [326, 52, 400, 246], draw: function (D) { D.rect(330, 56, 70, 190, 'farA', { shade: ['down', 'stoneShade', .4] }); for (var i = 0; i < 6; i++) D.rect(340 + (i % 2) * 28, 70 + Math.floor(i / 2) * 36, 16, 22, 'glassTop', { sh: false }); } },
        { r: [334, 40, 380, 246], draw: function (D) { K.pole(D, 357, 44, 246, { box: true, sign: '#3f6ea8' }); } },
        { r: [200, 40, 400, 90], draw: function (D) { K.wires(D, [200, 60, 357, 50, 400, 56], 7); } }
      ],
      crew: [{ o: 'lead', x: 214, y: 272 }, { o: 'ada', x: 192, y: 278 }, { o: 'tomas', x: 236, y: 280 }, { o: 'noor', x: 258, y: 274 }, { o: 'jun', x: 172, y: 270 }],
      passers: [{ o: 'walker3', dir: -1, v: 15, foot: 290, off: 9, period: 36 }],
      inside: [{ o: 'barista', x: 140, y: 230 }]
    });
  })();

  // ---------- 3. Tram stop 9: a glass shelter and a kiosk, rails in the road ----------
  (function () {
    var yg = 238;
    make('tram', {
      id: 'tram-stop-9', seed: 1122, seenAt: '2026-11-22T08:20:00+00:00', period: 'morning', yg: yg,
      place: { en: 'TRAM STOP 9', ja: '9番トラム停留所' }, name: { en: 'Tram Stop 9', ja: '9番トラム停留所' }, area: { en: 'Linden Square', ja: 'リンデン広場' },
      with: ['Jun'], clouds: [[110, 36, .9], [300, 52, .7]],
      pal: { brick: '#b8664a', brickShade: '#7e3f2c', brickLite: '#c97c5e', glassG: '#a9c4d2', shelter: '#3c4a52', kiosk: '#2f6f73', kioskShade: '#1f4a4d', awn1: '#efe6d2', awn2: '#2f6f73',
        letter: '#f3eee2', winB: '#8ea6b8', pave: '#cfc9bd', road: '#8b8d91', rail: '#5d6064', railLite: '#c9cbcd', board: '#1f2428',
        inWall: { day: '#e5dfd0', night: '#f2d6a0' }, inShade: { day: '#c9c0aa', night: '#c08a4a' }, inFloor: '#a88e6c', inCord: '#333', glow: { day: '#ffffff', night: '#ffd08a' } },
      back: [
        { r: [0, 40, 400, 240], draw: function (D) { D.rect(0, 46, 400, 194, 'brick', { shade: [['down', 'brickShade', .45]] });
          for (var r = 0; r < 3; r++) for (var i = 0; i < 8; i++) { D.rect(14 + i * 50, 62 + r * 44, 26, 32, 'winB', { sh: false }); D.rect(14 + i * 50, 62 + r * 44 + 30, 26, 3, 'brickLite', { sh: false }); }
          D.rect(0, 40, 400, 8, 'brickShade'); } },
        { r: [36, 60, 52, 240], draw: function (D) { K.pole(D, 44, 64, 240, { sign: '#2f6f73' }); } },
        { r: [0, 54, 400, 80], draw: function (D) { D.line([0, 70, 400, 66], 'wire', .6); D.line([0, 74, 400, 70], 'wire', .4); } }
      ],
      facade: { r: [230, 150, 342, 239], draw: function (D) {
        D.rect(234, 166, 104, 73, 'kiosk', { shade: [['down', 'kioskShade', .5], ['right', 'kioskShade', .3]] }); D.rect(230, 158, 112, 10, 'kioskShade');
        D.rect(244, 180, 60, 34, 'glassG', { sh: false }); D.rect(312, 182, 18, 57, 'kioskShade', { sh: false }); },
        holes: function (x) { x.fillRect(246, 182, 56, 30); } },
      inner: { r: [240, 168, 312, 230], draw: function (D) { D.rect(240, 168, 72, 62, 'inWall', { sh: false, shade: ['down', 'inShade', .5] }); for (var i = 0; i < 9; i++) D.rect(248 + i * 6, 190, 4, 18, ['#c4563a', '#efe9dc', '#e7c86a'][i % 3], { sh: false }); } },
      relief: [{ r: [226, 140, 346, 186], tier: 1, toy: 'hop', draw: function (D) { K.awning(D, 236, 336, 168, 10, 'awn1', 'awn2', 8); D.text('NEWS · COFFEE · TICKETS', 286, 164, 5.4, 'letter', { ls: 1.4, w: 700 }); } }],
      props: [
        { r: [70, 160, 196, 246], foot: 244, draw: function (D) { D.rect(76, 166, 4, 78, 'shelter'); D.rect(186, 166, 4, 78, 'shelter'); D.rect(72, 160, 122, 7, 'shelter', { shade: ['down', '#000', .3] });
          D.rect(80, 167, 106, 60, 'glassG', { a: .38, sh: false }); D.rect(90, 172, 30, 40, 'board', { sh: false }); for (var i = 0; i < 6; i++) D.rect(94, 177 + i * 5.6, 20 - (i % 2) * 6, 1.6, '#f2c14a', { sh: false });
          D.rect(124, 214, 56, 3, 'wood'); D.text('9', 172, 186, 16, 'letter', { w: 800 }); } },
        { r: [200, 214, 226, 250], foot: 249, draw: function (D) { K.planter(D, 213, 249, 18, 'bush'); } },
        { r: [344, 196, 376, 250], foot: 249, toy: 'light', draw: function (D) { K.vend(D, 360, 249, '#e2c25a'); } }
      ],
      ground: function (D) { D.rect(-2, yg, 404, 14, 'pave', { sh: false }); D.rect(-2, yg, 404, 2, 'kerb', { sh: false }); D.rect(-2, yg + 14, 404, 300 - yg - 14, 'road', { sh: false, shade: ['down', '#3a3c40', .25] });
        [266, 276, 288, 300].forEach(function (y, i) { D.rect(-2, y - .9, 404, 1.8, i % 2 ? 'rail' : 'railLite', { sh: false }); }); D.rect(-2, yg + 13, 404, 1.4, 'kerb', { sh: false }); },
      glowOver: function (D, S, pal, kk) { D.glow(274, 197, 40, pal.glow, .4 * kk); D.glow(105, 190, 30, pal.glow, .3 * kk); },
      spill: function (D, S, pal, kk) { D.glow(274, 246, 60, pal.glow, .35 * kk, 1, .3); },
      door: { x: 300, y: yg - 1 }, stampBox: [40, 120, 380, 300],
      crew: [{ o: 'lead', x: 150, y: 262 }, { o: 'jun', x: 170, y: 264 }],
      passers: [{ o: 'walker2', dir: 1, v: 18, foot: 244, off: 2, period: 30 }],
      inside: []
    });
  })();

  // ---------- 4. Riverside Pitch: a five-a-side pitch under floodlights, a clubhouse, the fence ----------
  (function () {
    var yg = 214;
    make('pitch', {
      id: 'riverside-pitch', seed: 1119, seenAt: '2026-11-19T20:30:00+00:00', period: 'night', yg: yg,
      place: { en: 'RIVERSIDE PITCH', ja: 'リバーサイド・ピッチ' }, name: { en: 'Riverside Pitch', ja: 'リバーサイド・ピッチ' }, area: { en: 'Mill Lane', ja: 'ミル通り' },
      with: ['Tomas', 'Noor'], clouds: [[120, 40, .8]],
      pal: { turf: '#4f8a4a', turf2: '#5c9a55', turfShade: '#2e5a33', line: '#f2f2ea', club: '#d9d2c4', clubShade: '#b3aa98', clubRoof: '#5a3a2a', fence: '#3d4a44', mast: '#7b8187', head: { day: '#e9eef2', night: '#fffbe6' },
        inWall: { day: '#e5dfd0', night: '#f2d6a0' }, glow: { day: '#ffffff', night: '#fff2c8' }, tree: '#3f6e4a' },
      skyline: [[0, 30, 400]],
      back: [
        { r: [0, 150, 400, 216], draw: function (D) { for (var i = 0; i < 9; i++) K.tree(D, 10 + i * 46, 214, 54 + (i % 3) * 8, 1); } },
        { r: [40, 150, 170, 215], draw: function (D) { D.rect(46, 168, 118, 46, 'club', { shade: [['down', 'clubShade', .5]] }); D.poly([40, 170, 104, 150, 170, 170], 'clubRoof'); for (var i = 0; i < 3; i++) D.rect(60 + i * 32, 182, 20, 16, 'win', { sh: false }); D.text('RIVERSIDE FC', 104, 166, 6, 'line', { ls: 1, w: 800 }); } },
        { r: [0, 186, 400, 216], draw: function (D) { for (var i = 0; i < 80; i++) D.rect(i * 5, 188, .8, 26, 'fence', { sh: false }); D.rect(0, 188, 400, 1.6, 'fence'); D.rect(0, 200, 400, 1, 'fence', { sh: false }); } },
        { r: [196, 56, 222, 216], draw: function (D) { D.rect(207, 64, 4, 150, 'mast'); D.rect(198, 56, 22, 10, 'mast'); for (var i = 0; i < 3; i++) D.rect(200 + i * 6.4, 58, 5, 6, 'head', { sh: false }); } },
        { r: [356, 56, 382, 216], draw: function (D) { D.rect(367, 64, 4, 150, 'mast'); D.rect(358, 56, 22, 10, 'mast'); for (var i = 0; i < 3; i++) D.rect(360 + i * 6.4, 58, 5, 6, 'head', { sh: false }); } }
      ],
      props: [
        { r: [168, 226, 236, 262], foot: 261, draw: function (D) { D.line([172, 261, 172, 230, 232, 230, 232, 261], '#f2f2ea', 1.6); for (var i = 0; i < 8; i++) D.line([174 + i * 7.4, 231, 174 + i * 7.4, 260], '#f2f2ea', .3, { a: .5 }); for (var j = 0; j < 4; j++) D.line([173, 236 + j * 6.4, 231, 236 + j * 6.4], '#f2f2ea', .3, { a: .5 }); } },
        { r: [300, 236, 330, 262], foot: 261, draw: function (D) { D.rect(304, 248, 22, 13, '#2d3e5c', { r: 2 }); D.rect(306, 244, 18, 5, '#e7c86a', { r: 1 }); } },
        { r: [120, 268, 132, 280], foot: 279, draw: function (D) { D.ell(126, 274, 4.6, 4.6, '#f5f5ef', { shade: ['br', '#7a7a74', .6] }); D.rect(124, 272, 3, 3, '#2b2b2b', { sh: false }); } }
      ],
      ground: function (D) { D.rect(-2, yg, 404, 302 - yg, 'turf', { sh: false, shade: ['down', 'turfShade', .3] }); for (var i = 0; i < 8; i++) D.rect(-2, yg + i * 12, 404, 6, 'turf2', { sh: false, a: .55 });
        D.line([20, 226, 380, 226], 'line', 1.2); D.line([200, 226, 200, 300], 'line', 1.2); D.ctx.save(); D.ctx.strokeStyle = D.col('line'); D.ctx.lineWidth = 1.2; D.ctx.beginPath(); D.ctx.ellipse(200, 270, 34, 18, 0, 0, Math.PI * 2); D.ctx.stroke(); D.ctx.restore(); },
      glowOver: function (D, S, pal, kk) { [209, 369].forEach(function (x) { D.glow(x, 62, 40, pal.glow, .7 * kk); D.glow(x, 62, 110, pal.glow, .2 * kk); }); },
      spill: function (D, S, pal, kk) { D.glow(200, 262, 220, pal.glow, .25 * kk, 1, .4); },
      door: { x: 104, y: yg + 2 }, stampBox: [30, 120, 370, 300], lit: 'left',
      crew: [{ o: 'lead', x: 200, y: 280 }, { o: 'tomas', x: 222, y: 284 }, { o: 'noor', x: 178, y: 286 }],
      passers: [], inside: []
    });
  })();

  // ---------- 5. Suds & Co. laundry: white tiles, a blue fascia, round machine doors inside ----------
  (function () {
    var yg = 244, x0 = 96, x1 = 304, top = 110;
    var ops = [{ x: 112, y: 160, w: 102, h: 64, mull: 2 }, { x: 226, y: 152, w: 34, h: 92, door: true }, { x: 270, y: 160, w: 24, h: 64, mull: false }];
    var S = shop({ yg: yg, x0: x0, x1: x1, top: top, openings: ops, door: { x: 243, y: yg - 2 }, frame: 'frame', doorC: 'door',
      wall: function (D) { D.rect(x0, top, x1 - x0, yg - top, 'tile', { shade: [['down', 'tileShade', .35]] });
        for (var r = 0; r < 26; r++) D.rect(x0, top + r * 5.2, x1 - x0, .35, 'tileLine', { sh: false }); for (var c = 0; c < 40; c++) D.rect(x0 + c * 5.2, top, .35, yg - top, 'tileLine', { sh: false });
        D.rect(x0 - 4, top + 20, x1 - x0 + 8, 22, 'fascia', { shade: ['down', '#0e2a4a', .45] }); },
      inside: function (D, S, a, b) { for (var i = 0; i < 6; i++) { var cx = a + 30 + i * 22; D.rect(cx - 9, 194, 18, 34, 'inMachine', { r: 1.5, shade: ['right', '#9aa1a8', .5] }); D.ell(cx, 210, 6.4, 6.4, '#5c6268'); D.ell(cx, 210, 4.8, 4.8, 'inDrum', { sh: false }); }
        D.rect(a + 160, 170, 30, 40, 'inBoard', { sh: false }); },
      relief: [{ r: [100, 128, 300, 154], tier: 2, toy: 'hop', draw: function (D) { D.text('SUDS & CO.', 200, 146, 13, 'letter', { ls: 3, w: 800 }); } }],
      props: [
        { r: [70, 210, 98, 250], foot: 249, toy: 'light', draw: function (D) { K.vend(D, 84, 249, '#e8e3d6'); } },
        { r: [310, 228, 350, 264], foot: 263, draw: function (D) { K.bike(D, 330, 263, '#2f6f73'); } },
        { r: [262, 226, 282, 252], foot: 251, draw: function (D) { D.rect(264, 236, 16, 15, '#3f7fc0', { r: 2, shade: ['right', '#123', .4] }); D.rect(266, 233, 12, 3, '#efe9dc'); } }
      ] });
    make('suds', S, {
      id: 'suds-and-co', seed: 1116, seenAt: '2026-11-16T12:30:00+00:00', period: 'midday',
      place: { en: 'SUDS & CO. LAUNDRY', ja: 'サッズ＆コー ランドリー' }, name: { en: 'Suds & Co.', ja: 'サッズ＆コー' }, area: { en: 'Canal Street', ja: '運河通り' },
      with: ['Rosa'], clouds: [[80, 40, .8], [320, 30, 1]],
      pal: { tile: '#eef0ee', tileShade: '#c9cfcc', tileLine: '#cdd3d0', fascia: '#2d5f9a', letter: '#fbfaf5', frame: '#d8dcdf', sill: '#c9cfcc', door: '#c9d2d9',
        inWall: { day: '#dde4e8', night: '#f1e2b8' }, inShade: { day: '#b9c4ca', night: '#c4a26a' }, inFloor: { day: '#9fb0ba', night: '#8a7a5a' }, inMachine: '#f4f5f3', inDrum: { day: '#7aa2c4', night: '#ffe6a6' }, inBoard: '#f2c14a', inCord: '#555',
        sideA: '#c4b6a2', sideB: '#9aa8b4', win: '#6f8aa3' },
      back: [
        { r: [0, 50, 104, 246], draw: function (D) { D.rect(0, 54, 100, 192, 'sideA', { shade: ['down', '#7a6a58', .4] }); for (var i = 0; i < 6; i++) D.rect(12 + (i % 2) * 44, 70 + Math.floor(i / 2) * 50, 26, 34, 'win', { sh: false }); } },
        { r: [296, 80, 400, 246], draw: function (D) { D.rect(300, 84, 100, 162, 'sideB', { shade: ['down', '#5a6878', .4] }); for (var i = 0; i < 4; i++) D.rect(314 + (i % 2) * 44, 100 + Math.floor(i / 2) * 52, 24, 32, 'win', { sh: false }); } }
      ],
      ground: function (D, S2) { K.pavement(D, S2, { road: 272 }); },
      crew: [{ o: 'lead', x: 200, y: 262 }, { o: 'rosa', x: 222, y: 264 }],
      passers: [{ o: 'walker2', dir: -1, v: 17, foot: 286, off: 6, period: 28 }],
      inside: []
    });
  })();

  // ---------- 6. Harbour Hall market: a long hall with an arched roof, striped stalls, crates ----------
  (function () {
    var yg = 240, x0 = 40, x1 = 360, top = 120;
    var ops = [{ x: 62, y: 170, w: 70, h: 70, mull: false }, { x: 165, y: 160, w: 70, h: 80, door: false, mull: false }, { x: 268, y: 170, w: 70, h: 70, mull: false }];
    var S = shop({ yg: yg, x0: x0, x1: x1, top: top, openings: ops, door: { x: 200, y: yg - 2 }, frame: 'frame',
      wall: function (D) { D.path(function (x) { x.moveTo(x0, yg); x.lineTo(x0, top + 20); x.quadraticCurveTo(200, top - 46, x1, top + 20); x.lineTo(x1, yg); x.closePath(); }, [x0, top - 30, x1 - x0, yg - top + 30], 'hall', { shade: [['down', 'hallShade', .45]] });
        for (var i = 0; i < 12; i++) D.rect(x0 + 6 + i * 26.5, top + 16, 1.4, yg - top - 16, 'hallShade', { sh: false, a: .5 });
        D.path(function (x) { x.moveTo(x0 - 4, top + 22); x.quadraticCurveTo(200, top - 50, x1 + 4, top + 22); x.lineTo(x1 + 4, top + 16); x.quadraticCurveTo(200, top - 58, x0 - 4, top + 16); x.closePath(); }, [x0, top - 50, x1 - x0, 70], 'roofG');
        D.text('HARBOUR HALL', 200, top + 24, 12, 'letter', { ls: 3, w: 800 }); },
      inside: function (D, S, a, b) { for (var i = 0; i < 9; i++) D.rect(a + 20 + i * 34, 214, 26, 14, ['#c4563a', '#e7c86a', '#5f8a52', '#d98c3a'][i % 4], { r: 2, sh: false }); },
      relief: [{ r: [50, 150, 350, 196], tier: 2, draw: function (D) { [62, 165, 268].forEach(function (x) { K.awning(D, x - 4, x + 74, 168, 12, 'awnA', 'awnB', 6); }); } }],
      props: [
        { r: [60, 222, 112, 248], foot: 247, draw: function (D) { D.rect(64, 232, 44, 15, 'wood', { shade: ['down', 'woodDark', .5] }); for (var i = 0; i < 10; i++) D.ell(69 + i * 4.2, 230, 2.4, 2.4, ['#d9493a', '#f2a03a'][i % 2], { shk: .3 }); } },
        { r: [286, 222, 340, 248], foot: 247, draw: function (D) { D.rect(290, 232, 46, 15, 'wood', { shade: ['down', 'woodDark', .5] }); for (var i = 0; i < 10; i++) D.ell(295 + i * 4.3, 230, 2.4, 2.4, ['#7aa848', '#e7c86a'][i % 2], { shk: .3 }); } },
        { r: [176, 232, 230, 266], foot: 265, draw: function (D) { D.rect(180, 248, 22, 17, 'wood'); D.rect(204, 252, 22, 13, 'wood'); D.rect(190, 238, 22, 10, 'woodDark'); } }
      ] });
    make('hall', S, {
      id: 'harbour-hall', seed: 1112, seenAt: '2026-11-12T17:05:00+00:00', period: 'golden',
      place: { en: 'HARBOUR HALL MARKET', ja: 'ハーバーホール市場' }, name: { en: 'Harbour Hall', ja: 'ハーバーホール' }, area: { en: 'The Wharf', ja: '埠頭' },
      with: ['Noor', 'Rosa'], clouds: [[90, 30, 1], [320, 40, .8]],
      pal: { hall: '#c9b79a', hallShade: '#9a8466', roofG: '#5d7a6c', letter: '#3a2a20', frame: '#6a5a48', sill: '#8a7a64', awnA: '#c84a3a', awnB: '#f3ece0',
        inWall: { day: '#5a4a3a', night: '#a87a42' }, inShade: { day: '#3a2e24', night: '#6a4a2a' }, inFloor: '#4a3c30', inCord: '#222', lamp: { day: '#f3e6c8', night: '#ffe2a0' },
        sea: '#6f9cb8', pave: '#cbbfa8', paveLine: '#b2a68e' },
      skyline: [[0, 20, 400]],
      back: [{ r: [0, 200, 400, 241], draw: function (D) { D.rect(0, 214, 400, 27, 'sea', { sh: false, shade: ['down', '#2a4a5c', .35] }); for (var i = 0; i < 20; i++) D.rect(D.R() * 400, 218 + D.R() * 20, 10, .6, '#ffffff', { sh: false, a: .4 }); } }],
      crew: [{ o: 'lead', x: 196, y: 274 }, { o: 'noor', x: 176, y: 276 }, { o: 'rosa', x: 218, y: 278 }],
      passers: [{ o: 'walker1', dir: -1, v: 14, foot: 290, off: 12, period: 32 }],
      inside: []
    });
  })();

  // ---------- 7. Luna Park: a ferris wheel, a ticket booth, a string of bulbs ----------
  (function () {
    var yg = 236;
    make('luna', {
      id: 'luna-park', seed: 1108, seenAt: '2026-11-08T21:00:00+00:00', period: 'night', yg: yg,
      place: { en: 'LUNA PARK', ja: 'ルナパーク' }, name: { en: 'Luna Park', ja: 'ルナパーク' }, area: { en: 'Pier End', ja: '桟橋の先' },
      with: ['Ada', 'Jun'], clouds: [[70, 30, .8], [330, 50, .7]],
      pal: { wheel: '#d8dde3', wheelShade: '#9aa1a8', car1: '#c84a3a', car2: '#2f6f73', car3: '#e7c86a', booth: '#c84a3a', boothShade: '#7e2a20', stripe: '#f3ece0', bulb: { day: '#efe6cc', night: '#ffe9a8' },
        letter: '#f3eee2', glow: { day: '#ffffff', night: '#ffdc94' }, pave: '#b8b2a6' },
      back: [
        { r: [110, 24, 290, 238], draw: function (D) {
          var cx = 200, cy = 110, R = 76, ctx = D.ctx; ctx.save(); ctx.strokeStyle = D.col('wheelShade'); ctx.lineWidth = 1.6;
          D.line([cx, cy, cx - 46, 236], 'wheelShade', 3.4); D.line([cx, cy, cx + 46, 236], 'wheelShade', 3.4);
          ctx.strokeStyle = D.col('wheel'); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R - 8, 0, Math.PI * 2); ctx.stroke();
          for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke(); }
          ctx.restore();
          for (var j = 0; j < 12; j++) { var b = j / 12 * Math.PI * 2, x = cx + Math.cos(b) * R, y = cy + Math.sin(b) * R; D.line([x, y, x, y + 5], 'wheelShade', .7); D.rect(x - 5, y + 5, 10, 8, ['car1', 'car2', 'car3'][j % 3], { r: 2 }); }
          D.ell(cx, cy, 6, 6, 'wheelShade'); } }
      ],
      props: [
        { r: [266, 176, 334, 240], foot: 238, draw: function (D) { D.rect(272, 196, 56, 42, 'booth', { shade: [['right', 'boothShade', .5]] }); for (var i = 0; i < 7; i++) D.rect(272 + i * 8, 196, 4, 42, 'stripe', { sh: false, a: .5 });
          D.poly([266, 198, 300, 176, 334, 198], 'boothShade'); D.rect(284, 208, 32, 16, '#2a2422', { sh: false }); D.text('TICKETS', 300, 205, 5.4, 'letter', { ls: 1.2, w: 800 }); } },
        { r: [0, 150, 400, 192], foot: 236, air: true, draw: function (D) { D.line([0, 156, 100, 176, 200, 160, 300, 178, 400, 158], 'wire', .5); for (var i = 0; i < 26; i++) { var x = i * 16, y = i * 16 < 100 ? 156 + (x / 100) * 20 : x < 200 ? 176 - (x - 100) / 100 * 16 : x < 300 ? 160 + (x - 200) / 100 * 18 : 178 - (x - 300) / 100 * 20; D.ell(x, y + 2, 1.6, 2, 'bulb', { shk: .3 }); } } },
        { r: [60, 214, 120, 246], foot: 245, draw: function (D) { K.bench(D, 90, 245, 52); } },
        { r: [130, 206, 150, 250], foot: 249, draw: function (D) { D.rect(138, 210, 3, 39, 'metalDark'); D.ell(139.5, 210, 5, 5, 'bulb'); } }
      ],
      ground: function (D, S2) { K.pavement(D, S2, { slabs: true }); },
      glowOver: function (D, S, pal, kk) { for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; D.glow(200 + Math.cos(a) * 76, 110 + Math.sin(a) * 76, 12, pal.glow, .5 * kk); } D.glow(300, 216, 40, pal.glow, .35 * kk); D.glow(139.5, 210, 22, pal.glow, .6 * kk);
        for (var j = 0; j < 26; j++) { var x = j * 16, y = x < 100 ? 156 + (x / 100) * 20 : x < 200 ? 176 - (x - 100) / 100 * 16 : x < 300 ? 160 + (x - 200) / 100 * 18 : 178 - (x - 300) / 100 * 20; D.glow(x, y + 2, 7, pal.glow, .6 * kk); } },
      spill: function (D, S, pal, kk) { D.glow(300, 240, 60, pal.glow, .3 * kk, 1, .35); D.glow(139, 248, 40, pal.glow, .4 * kk, 1, .35); },
      door: { x: 300, y: yg }, stampBox: [80, 30, 340, 290],
      crew: [{ o: 'lead', x: 200, y: 268 }, { o: 'ada', x: 220, y: 270 }, { o: 'jun', x: 180, y: 272 }],
      passers: [{ o: 'walker3', dir: 1, v: 15, foot: 284, off: 3, period: 30 }],
      inside: []
    });
  })();

  // ---------- 8–10: the pile (noodle bar, records, bakery) ----------
  function smallShop(id, seed, seenAt, period, name, area, wallC, fasciaC, sign, extraPal, who) {
    var yg = 244, x0 = 110, x1 = 290, top = 120;
    var ops = [{ x: 126, y: 168, w: 78, h: 56, mull: 2 }, { x: 218, y: 160, w: 34, h: 84, door: true }, { x: 262, y: 168, w: 18, h: 56, mull: false }];
    var S = shop({ yg: yg, x0: x0, x1: x1, top: top, openings: ops, door: { x: 235, y: yg - 2 },
      wall: function (D) { D.rect(x0, top, x1 - x0, yg - top, 'wallC', { shade: [['down', 'wallShade', .45]] }); D.rect(x0 - 4, top + 18, x1 - x0 + 8, 20, 'fascia', { shade: ['down', '#000', .3] }); },
      inside: function (D, S, a) { for (var i = 0; i < 6; i++) D.rect(a + 24 + i * 12, 206, 8, 20, ['#c4563a', '#efe9dc', '#e7c86a', '#2f6f73'][i % 4], { sh: false }); },
      relief: [{ r: [x0, top + 18, x1, top + 40], tier: 2, toy: 'hop', draw: function (D) { D.text(sign, 200, top + 33, 10, 'letter', { ls: 2.4, w: 800 }); } }, { r: [120, 150, 290, 176], tier: 2, draw: function (D) { K.awning(D, 122, 286, 156, 12, 'awnA', 'awnB', 9); } }],
      props: [{ r: [70, 220, 106, 250], foot: 249, draw: function (D) { K.planter(D, 88, 249, 20, 'bush'); } }, { r: [292, 222, 330, 252], foot: 251, draw: function (D) { K.bench(D, 312, 251, 34); } }] });
    make(id, S, Object.assign({ id: id, seed: seed, seenAt: seenAt, period: period, place: { en: name.toUpperCase(), ja: name }, name: { en: name, ja: name }, area: { en: area, ja: area }, with: who,
      clouds: [[90, 40, .9], [300, 50, .8]],
      pal: Object.assign({ wallC: wallC, wallShade: mix(wallC, '#000000', .3), fascia: fasciaC, letter: '#f6f1e6', frame: '#2e3235', sill: '#a9a396', door: '#2e3235', awnA: fasciaC, awnB: '#f3ece0',
        inWall: { day: '#e2d8c4', night: '#f2d39a' }, inShade: { day: '#c2b6a0', night: '#c08a4a' }, inFloor: '#9a8466', inCord: '#333', side: '#bdb3a4', win: '#7d8fa3' }, extraPal),
      back: [{ r: [0, 70, 112, 246], draw: function (D) { D.rect(0, 74, 110, 172, 'side', { shade: ['down', '#6a5a48', .4] }); for (var i = 0; i < 4; i++) D.rect(14 + (i % 2) * 50, 90 + Math.floor(i / 2) * 52, 26, 32, 'win', { sh: false }); } },
        { r: [288, 60, 400, 246], draw: function (D) { D.rect(290, 64, 110, 182, 'side', { shade: ['down', '#6a5a48', .4] }); for (var i = 0; i < 6; i++) D.rect(302 + (i % 2) * 50, 80 + Math.floor(i / 2) * 50, 26, 32, 'win', { sh: false }); } }],
      ground: function (D, S2) { K.pavement(D, S2, { road: 276 }); },
      crew: [{ o: 'lead', x: 200, y: 266 }].concat(who.map(function (w, i) { return { o: w.toLowerCase(), x: 220 + i * 18, y: 268 + i * 2 }; })),
      passers: [], inside: []
    }));
  }
  smallShop('slurp-noodles', 1104, '2026-11-04T19:50:00+00:00', 'night', 'Slurp Noodle Bar', 'Lantern Lane', '#6a4a3a', '#b8402e', 'SLURP', {}, ['Tomas']);
  smallShop('spin-records', 1101, '2026-11-01T14:00:00+00:00', 'midday', 'Spin Records', 'Market Row', '#d6c9b0', '#2b2c30', 'SPIN RECORDS', {}, ['Rosa']);
  smallShop('crumb-bakery', 1028, '2026-10-28T07:40:00+00:00', 'morning', 'Crumb Bakery', 'Hill Street', '#e9dcc6', '#c9893a', 'CRUMB', {}, ['Ada']);
})();
