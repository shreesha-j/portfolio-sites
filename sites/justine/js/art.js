// Your Studio poster art: eight animated illustrations drawn with canvas 2D in a 600x800 design space.
// All shapes, characters and lettering are original (code-drawn); fonts are free Google Fonts (OFL).
const TAU = Math.PI * 2;
const rnd = (s) => { let x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function blob(c, cx, cy, r, n, seed, wob, t = 0) {
  c.beginPath();
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, rr = r * (1 + wob * (rnd(seed + i) - .5) * 2 + .03 * Math.sin(t + i * 1.7));
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (i === 0) { const l = pts[n - 1]; c.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); }
    c.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  c.closePath();
}
function cloud(c, x, y, s, fill, stroke, lw = 3) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath();
  c.moveTo(-60, 10); c.bezierCurveTo(-75, 10, -78, -12, -58, -14); c.bezierCurveTo(-56, -34, -30, -38, -20, -24);
  c.bezierCurveTo(-12, -46, 22, -46, 26, -22); c.bezierCurveTo(44, -32, 64, -18, 58, -4); c.bezierCurveTo(74, -2, 76, 12, 62, 10);
  c.closePath();
  c.fillStyle = fill; c.fill();
  if (stroke) { c.lineWidth = lw / s; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
  c.restore();
}
function sparkle(c, x, y, r, col) {
  c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r * .7, y); c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r * .7, y); c.quadraticCurveTo(x, y, x, y - r);
  c.fillStyle = col; c.fill();
}
function txt(c, s, x, y, font, col, align = 'center', ls = 0) {
  c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic';
  if ('letterSpacing' in c) c.letterSpacing = ls + 'px';
  c.fillText(s, x, y);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
}
function spiral(c, x, y, r, turns, col, lw) {
  c.beginPath();
  for (let i = 0; i <= 80; i++) { const k = i / 80, a = k * turns * TAU, rr = r * (1 - k * .92); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke();
}
function eyesFace(c, x, y, s, t, i) {
  const bl = (Math.sin(t * 1.3 + i * 2.1) > .97) ? .15 : 1;
  c.fillStyle = '#fff';
  c.beginPath(); c.ellipse(x - 7 * s, y, 5 * s, 6.5 * s * bl, 0, 0, TAU); c.ellipse(x + 7 * s, y, 5 * s, 6.5 * s * bl, 0, 0, TAU); c.fill();
  c.fillStyle = '#151515';
  c.beginPath(); c.arc(x - 6 * s, y + 1 * s, 2.6 * s * bl, 0, TAU); c.arc(x + 8 * s, y + 1 * s, 2.6 * s * bl, 0, TAU); c.fill();
  c.beginPath(); c.arc(x + 1 * s, y + 9 * s, 4 * s, 0, Math.PI); c.fill();
}

// ---------- 0 · Lumen ----------
function lumen(c, t, mx, my) {
  c.fillStyle = '#ec681b'; c.fillRect(0, 0, 600, 800);
  c.strokeStyle = '#f9b13b'; c.lineWidth = 7; c.strokeRect(14, 14, 572, 772);
  c.strokeStyle = '#fff1d6'; c.lineWidth = 3; c.strokeRect(28, 28, 544, 744);
  // ornaments
  c.save(); c.globalAlpha = .95;
  const orn = (x, y, sx, sy) => {
    c.save(); c.translate(x, y); c.scale(sx, sy);
    spiral(c, 34, 34, 22, 1.6, '#f9b13b', 5); spiral(c, 86, 20, 14, 1.4, '#f9b13b', 4); spiral(c, 22, 90, 14, 1.4, '#f9b13b', 4);
    c.beginPath(); c.moveTo(50, 60); c.bezierCurveTo(90, 50, 120, 70, 140, 40); c.moveTo(60, 50); c.bezierCurveTo(50, 100, 70, 120, 40, 150);
    c.strokeStyle = '#f9b13b'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#fff1d6'; c.beginPath(); c.arc(60, 60, 5, 0, TAU); c.fill();
    c.restore();
  };
  orn(32, 32, 1, 1); orn(568, 32, -1, 1); orn(32, 560, 1, -1); orn(568, 560, -1, -1);
  for (let k = 0; k < 6; k++) {
    const yy = 200 + k * 60;
    for (const xx of [54, 546]) { c.fillStyle = k % 2 ? '#f9b13b' : '#fff1d6'; c.beginPath(); c.ellipse(xx, yy, 7, 13, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(xx, yy + 28, 3.5, 0, TAU); c.fill(); }
  }
  c.restore();
  txt(c, 'YOUR STUDIO', 300, 64, '22px Rye', '#fff1d6', 'center', 3);
  // window
  const cx = 300, cy = 312, rx = 192, ry = 222;
  c.beginPath(); c.ellipse(cx, cy, rx + 16, ry + 16, 0, 0, TAU); c.fillStyle = '#f9b13b'; c.fill();
  c.beginPath(); c.ellipse(cx, cy, rx + 6, ry + 6, 0, 0, TAU); c.fillStyle = '#fff6e6'; c.fill();
  c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.clip();
  const g = c.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, '#6a83c8'); g.addColorStop(1, '#a9c4e8');
  c.fillStyle = g; c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  // wind streaks
  c.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    c.beginPath(); c.moveTo(80, 190 + k * 22); c.bezierCurveTo(170, 200 + k * 22, 230, 260 + k * 14, 300 + mx * 6, 300 + k * 6);
    c.strokeStyle = k === 1 ? '#e8f4fb' : '#bfe0f3'; c.lineWidth = 9; c.stroke();
  }
  const dx = mx * 10, dy = my * 6;
  cloud(c, 200 + ((t * 9) % 520) - 120 + dx * .4, 170, .95, '#fff', '#4f69b0', 3);
  cloud(c, 470 - ((t * 6) % 520) + 160 + dx * .3, 420, .7, '#fff', '#4f69b0', 3);
  // falling snow
  c.fillStyle = '#fff';
  for (let k = 0; k < 22; k++) { const sx = 110 + rnd(k) * 380, sy = ((rnd(k + 9) * 460 + t * (14 + rnd(k + 3) * 10)) % 460) + 90; c.beginPath(); c.arc(sx + Math.sin(t + k) * 4, sy, 2 + rnd(k + 5) * 2.2, 0, TAU); c.fill(); }
  // balloon
  c.save(); c.translate(cx + dx, cy + 8 + Math.sin(t * 1.1) * 9 + dy); c.rotate(Math.sin(t * .8) * .07);
  c.save(); c.beginPath(); c.ellipse(0, -30, 92, 104, 0, 0, TAU); c.clip();
  for (let k = -4; k <= 4; k++) { c.fillStyle = k % 2 ? '#e2501b' : '#fff1d6'; c.beginPath(); c.ellipse(k * 24, -30, 14, 110, 0, 0, TAU); c.fill(); }
  c.restore();
  c.beginPath(); c.ellipse(0, -30, 92, 104, 0, 0, TAU); c.strokeStyle = '#8c2d12'; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.moveTo(-50, 52); c.lineTo(-20, 100); c.moveTo(50, 52); c.lineTo(20, 100); c.moveTo(0, 74); c.lineTo(0, 100); c.strokeStyle = '#8c2d12'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#b5521f'; c.fillRect(-26, 100, 52, 34); c.strokeStyle = '#7a2b0e'; c.strokeRect(-26, 100, 52, 34);
  c.fillStyle = '#d06a2a'; c.fillRect(-26, 100, 52, 8);
  c.restore();
  c.restore();
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.strokeStyle = '#d4521a'; c.lineWidth = 2.5; c.stroke();
  // band + title
  txt(c, 'ATELIER', 300, 578, '17px Rye', '#fff1d6', 'center', 4);
  c.strokeStyle = '#fff1d6'; c.lineWidth = 2; c.beginPath(); c.moveTo(200, 572); c.lineTo(240, 572); c.moveTo(360, 572); c.lineTo(400, 572); c.stroke();
  c.fillStyle = '#f9b13b'; c.fillRect(44, 596, 512, 160);
  c.fillStyle = '#fff3da'; c.fillRect(54, 606, 492, 140);
  c.save(); c.translate(300, 724); c.scale(1, 1.25);
  txt(c, 'LUMEN', 6, 6, '118px Rye', '#d2461a', 'center', 2);
  txt(c, 'LUMEN', 0, 0, '118px Rye', '#ef6b1d', 'center', 2);
  c.restore();
}

// ---------- 1 · Doodle ----------
function doodle(c, t, mx, my) {
  c.fillStyle = '#f4a8c9'; c.fillRect(0, 0, 600, 800);
  c.strokeStyle = '#d9203b'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 54); c.lineTo(570, 54); c.stroke();
  txt(c, 'ISSUE 7', 34, 44, '13px "Bowlby One"', '#d9203b', 'left');
  txt(c, 'ILLUSTRATIONS', 300, 46, '24px Shrikhand', '#d9203b', 'center');
  txt(c, 'DEC 26', 566, 44, '13px "Bowlby One"', '#d9203b', 'right');
  // pink cloud bands
  for (let k = 0; k < 4; k++) {
    const y = 300 + k * 80, off = Math.sin(t * .4 + k) * 20;
    c.fillStyle = k % 2 ? '#ec6fa9' : '#f08bb9';
    c.beginPath(); c.moveTo(-20, y);
    for (let x = -20; x <= 640; x += 40) c.quadraticCurveTo(x + 20 + off, y - 26 - (k % 2) * 8, x + 40, y);
    c.lineTo(640, y + 26); c.lineTo(-20, y + 26); c.closePath(); c.fill();
  }
  // sun
  c.fillStyle = '#fff9f4'; c.beginPath(); c.arc(300 + mx * 8, 486 + my * 5, 58, 0, TAU); c.fill();
  // mountains
  c.fillStyle = '#f26b2b'; c.beginPath(); c.moveTo(-10, 800); c.lineTo(-10, 590); c.lineTo(90, 520); c.lineTo(170, 600); c.lineTo(250, 560); c.lineTo(320, 640); c.lineTo(420, 540); c.lineTo(520, 600); c.lineTo(610, 520); c.lineTo(610, 800); c.fill();
  c.fillStyle = '#d93a2a'; c.beginPath(); c.moveTo(-10, 800); c.lineTo(-10, 660); c.lineTo(120, 610); c.lineTo(220, 680); c.lineTo(360, 620); c.lineTo(470, 690); c.lineTo(610, 630); c.lineTo(610, 800); c.fill();
  c.fillStyle = '#fbe6d8'; c.fillRect(0, 772, 600, 28);
  // title
  c.save(); c.translate(300, 268); c.rotate(-.1);
  txt(c, 'Doodle', 7, 7, '128px Shrikhand', '#9b1026', 'center');
  txt(c, 'Doodle', 0, 0, '128px Shrikhand', '#dc1f3c', 'center');
  c.restore();
  // sparkles
  for (let k = 0; k < 6; k++) { const s = 8 + 6 * (.5 + .5 * Math.sin(t * 3 + k * 2)); sparkle(c, 60 + rnd(k + 40) * 480, 100 + rnd(k + 50) * 220, s, '#fff'); }
  // crowd
  const cols = ['#ffd23f', '#6ec1ff', '#ff7aa8', '#7bd389', '#ff9f43', '#c39bff', '#ffe066', '#5ad1c3'];
  for (let k = 0; k < 15; k++) {
    const x = 50 + (k % 8) * 72 + (k > 7 ? 36 : 0), y = (k > 7 ? 690 : 735) - Math.abs(Math.sin(t * 3 + k * 1.3)) * 14, r = 26 + rnd(k) * 12;
    c.fillStyle = cols[k % cols.length]; blob(c, x, y, r, 9, k * 3.1, .12, t * 2); c.fill();
    c.strokeStyle = '#2a1520'; c.lineWidth = 2.5; c.stroke();
    eyesFace(c, x, y - 4, r / 26, t, k);
  }
  // flying friends
  for (let k = 0; k < 3; k++) {
    const a = t * .7 + k * 2.1, x = 300 + Math.cos(a) * 230, y = 250 + Math.sin(a * 1.3) * 120, r = 22;
    c.fillStyle = cols[(k + 3) % cols.length]; blob(c, x, y, r, 8, k * 7.7, .15, t * 3); c.fill(); c.strokeStyle = '#2a1520'; c.lineWidth = 2.5; c.stroke();
    eyesFace(c, x, y - 3, .8, t, k + 20);
  }
}

// ---------- 2 · Lettering ----------
function lettering(c, t, mx, my) {
  c.fillStyle = '#ebe8e3'; c.fillRect(0, 0, 600, 800);
  c.save(); c.translate(300 + mx * 6, 410 + my * 4); c.rotate(Math.sin(t * .6) * .02);
  c.beginPath();
  c.moveTo(0, -250); c.bezierCurveTo(120, -300, 250, -220, 235, -40); c.bezierCurveTo(225, 140, 150, 260, 30, 240);
  c.bezierCurveTo(-10, 234, -20, 250, -60, 248); c.bezierCurveTo(-190, 240, -250, 100, -240, -60); c.bezierCurveTo(-232, -210, -110, -300, 0, -250); c.closePath();
  c.fillStyle = '#ec2733'; c.fill();
  c.beginPath(); c.moveTo(-6, -248); c.bezierCurveTo(-12, -300, 10, -330, 40, -340); c.strokeStyle = '#1b1b1b'; c.lineWidth = 16; c.lineCap = 'round'; c.stroke();
  c.save(); c.rotate(-.12);
  txt(c, 'LET', 0, -70, '118px Chango', '#ff6b7c', 'center');
  txt(c, 'TER', 8, 50, '118px Chango', '#ff6b7c', 'center');
  txt(c, 'ING', -4, 170, '118px Chango', '#ff6b7c', 'center');
  c.restore(); c.restore();
  // dashes
  c.lineCap = 'round'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 20;
  const dash = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a + Math.sin(t * 4 + x) * .12); c.beginPath(); c.moveTo(0, -24); c.lineTo(0, 24); c.stroke(); c.restore(); };
  dash(420, 110, .5); dash(460, 140, .9); dash(480, 190, 1.3);
  dash(110, 620, .5); dash(140, 660, .9); dash(170, 700, 1.3);
  txt(c, 'IT IS ALL', 560, 60, '15px "Bowlby One"', '#1b1b1b', 'right'); txt(c, 'ABOUT THE', 560, 78, '15px "Bowlby One"', '#1b1b1b', 'right'); txt(c, 'LETTERS', 560, 96, '15px "Bowlby One"', '#1b1b1b', 'right');
  c.fillStyle = '#fff'; c.fillRect(40, 690, 44, 44); txt(c, 'T', 62, 727, '36px Chango', '#1b1b1b', 'center');
  txt(c, 'WE ARE', 40, 756, '12px "Bowlby One"', '#1b1b1b', 'left'); txt(c, 'SURROUNDED', 40, 771, '12px "Bowlby One"', '#1b1b1b', 'left'); txt(c, 'BY LETTERS', 40, 786, '12px "Bowlby One"', '#1b1b1b', 'left');
  c.save(); c.translate(512, 712); c.rotate(Math.sin(t * 1.2) * .15);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 76, 0, TAU); c.fill();
  txt(c, 'TYPE IS', 0, -18, '20px "Bowlby One"', '#1b1b1b'); txt(c, 'EVERY', 0, 6, '24px "Bowlby One"', '#1b1b1b'); txt(c, 'WHERE!', 0, 32, '24px "Bowlby One"', '#1b1b1b');
  c.restore();
}

// ---------- 3 · Bits ----------
function bits(c, t, mx, my) {
  c.fillStyle = '#f9c2d6'; c.fillRect(0, 0, 600, 800);
  const bl = [['#ff4f7b', 40, 120, 120], ['#ff9f1c', 560, 260, 140], ['#ffd23f', 520, 640, 150], ['#5aa9e6', 60, 520, 110], ['#ff4f7b', 300, 800, 120], ['#f48fb1', 580, 40, 110], ['#ff9f1c', 40, 760, 100], ['#7fc8f8', 330, 0, 90]];
  bl.forEach(([col, x, y, r], i) => { c.fillStyle = col; blob(c, x, y, r, 9, i * 5.3, .2, t * .5); c.fill(); });
  c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(68, 68, 470, 672);
  c.fillStyle = '#fbf7ef'; c.fillRect(60, 60, 470, 672);
  c.strokeStyle = '#e8e2d8'; c.lineWidth = 1.5;
  for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(400, 300 + k * 50); c.lineTo(500, 300 + k * 50); c.stroke(); }
  txt(c, 'BITS', 96, 188, '104px "Rubik Mono One"', '#151515', 'left');
  txt(c, 'LOTS OF SMALL THINGS MADE WITH CARE', 98, 224, '13px "Bowlby One"', '#ef3e5c', 'left', .5);
  // star character
  const bob = Math.sin(t * 2.2) * 8, sx = 280 + mx * 8;
  c.save(); c.translate(sx, 410 + bob); c.rotate(Math.sin(t * 1.1) * .08);
  c.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * TAU / 10, r = k % 2 ? 52 : 118; k ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fillStyle = '#ffc93c'; c.fill(); c.lineJoin = 'round'; c.strokeStyle = '#151515'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#151515'; c.beginPath(); c.arc(-18, -4, 6, 0, TAU); c.arc(20, -4, 6, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(2, 22, 11, 14 + Math.sin(t * 4) * 3, 0, 0, TAU); c.fill();
  c.restore();
  c.strokeStyle = '#151515'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(sx - 70, 440 + bob); c.lineTo(sx - 110, 480); c.lineTo(sx - 120, 440); c.moveTo(sx + 70, 440 + bob); c.lineTo(sx + 120, 410); c.stroke();
  c.beginPath(); c.moveTo(sx - 20, 500 + bob); c.lineTo(sx - 26, 640); c.moveTo(sx + 24, 500 + bob); c.lineTo(sx + 30, 640); c.stroke();
  c.fillStyle = '#e83a4d'; c.beginPath(); c.roundRect(sx - 90, 640, 180, 18, 9); c.fill();
  for (const wx of [-56, 56]) { c.save(); c.translate(sx + wx, 666); c.rotate(t * 6); c.fillStyle = '#151515'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill(); c.fillStyle = '#fbf7ef'; c.fillRect(-2, -8, 4, 6); c.restore(); }
  txt(c, 'BITS', 96, 708, '16px "Rubik Mono One"', '#151515', 'left');
}

// ---------- 4 · Endless Line ----------
function loopPath(u) { return [300 + 168 * Math.sin(u) * Math.cos(u) * 2 * .9, 400 + 270 * Math.sin(u)]; }
function loop(c, t, mx, my) {
  c.fillStyle = '#bfd8e0'; c.fillRect(0, 0, 600, 800);
  c.fillStyle = '#fff'; c.fillRect(34, 34, 532, 732);
  const path = () => { c.beginPath(); for (let i = 0; i <= 200; i++) { const p = loopPath(i / 200 * TAU); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.closePath(); };
  c.lineJoin = 'round'; c.lineCap = 'round';
  const widths = [150, 128, 106, 84, 62];
  widths.forEach((w, i) => { path(); c.strokeStyle = i % 2 ? '#fff' : '#111'; c.lineWidth = w; c.stroke(); });
  // moving stripes on the outer band
  path(); c.setLineDash([26, 26]); c.lineDashOffset = -t * 30; c.strokeStyle = '#111'; c.lineWidth = 150; c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .0; c.stroke();
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.setLineDash([]);
  path(); c.strokeStyle = '#fff'; c.lineWidth = 50; c.stroke();
  // letters riding the line
  const word = 'ENDLESS·LINE·ENDLESS·LINE·';
  c.font = '30px "Rubik Mono One"'; c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let k = 0; k < word.length; k++) {
    const u = ((k / word.length) * TAU + t * .12) % TAU, p = loopPath(u), q = loopPath(u + .01);
    c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); c.fillText(word[k], 0, 1); c.restore();
  }
  // badge
  c.save(); c.translate(300 + mx * 4, 400 + my * 4); c.rotate(t * .6);
  c.fillStyle = '#f5d36a'; c.beginPath(); c.arc(0, 0, 38, 0, TAU); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 3; c.stroke();
  c.font = '9px "Bowlby One"'; c.fillStyle = '#111';
  const ring = 'YOUR STUDIO · YOUR STUDIO · ';
  for (let k = 0; k < ring.length; k++) { c.save(); c.rotate(k / ring.length * TAU); c.fillText(ring[k], 0, -27); c.restore(); }
  c.restore();
  c.textBaseline = 'alphabetic';
}

// ---------- 5 · Puffball Club ----------
function puffball(c, t, mx, my) {
  c.fillStyle = '#fdb515'; c.fillRect(0, 0, 600, 800);
  txt(c, 'puffball', 44, 78, '40px Chango', '#151515', 'left'); txt(c, 'club', 44, 118, '40px Chango', '#151515', 'left');
  txt(c, 'picture', 556, 70, '16px "Bowlby One"', '#151515', 'right'); txt(c, 'book', 556, 88, '16px "Bowlby One"', '#151515', 'right'); txt(c, 'online', 556, 106, '16px "Bowlby One"', '#151515', 'right');
  // flower
  c.save(); c.translate(300, 450); c.rotate(t * .05); c.fillStyle = '#f7a3c6';
  for (let k = 0; k < 8; k++) { c.save(); c.rotate(k * TAU / 8); c.beginPath(); c.ellipse(0, -150, 80, 100, 0, 0, TAU); c.fill(); c.restore(); }
  c.beginPath(); c.arc(0, 0, 160, 0, TAU); c.fill(); c.restore();
  // record
  c.save(); c.translate(330 + mx * 6, 214); c.rotate(t * 2.2);
  c.fillStyle = '#151515'; c.beginPath(); c.arc(0, 0, 74, 0, TAU); c.fill();
  c.strokeStyle = '#3a3a3a'; c.lineWidth = 1.5; for (let r = 30; r < 72; r += 7) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  c.fillStyle = '#fbe7c1'; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.fillStyle = '#ef3e3e'; c.fillRect(-3, -18, 6, 12);
  c.fillStyle = '#151515'; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill();
  c.restore();
  // fluffy character
  const by = Math.sin(t * 2) * 6;
  c.save(); c.translate(300 + mx * 10, 476 + by + my * 6); c.rotate(Math.sin(t * .9) * .04);
  c.fillStyle = '#e7c89c'; c.beginPath(); c.ellipse(-118, -70, 34, 52, -.6, 0, TAU); c.ellipse(118, -70, 34, 52, .6, 0, TAU); c.fill();
  c.fillStyle = '#fbeed6';
  c.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; c.moveTo(Math.cos(a) * 128 + 30, Math.sin(a) * 118); c.arc(Math.cos(a) * 128, Math.sin(a) * 118, 30, 0, TAU); } c.fill();
  c.beginPath(); c.ellipse(0, 0, 130, 120, 0, 0, TAU); c.fill();
  c.strokeStyle = '#3a2013'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.arc(-48, -22, 16, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.beginPath(); c.arc(48, -22, 16, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  c.fillStyle = '#3a1b14'; c.beginPath(); c.moveTo(-58, 18); c.quadraticCurveTo(0, 130, 58, 18); c.closePath(); c.fill();
  c.fillStyle = '#ff7f95'; c.beginPath(); c.ellipse(0, 74, 30, 16, 0, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.fillRect(-20, 18, 18, 20); c.fillRect(2, 18, 18, 20);
  c.fillStyle = 'rgba(255,120,140,.55)'; c.beginPath(); c.ellipse(-86, 24, 20, 12, 0, 0, TAU); c.ellipse(86, 24, 20, 12, 0, 0, TAU); c.fill();
  c.restore();
  // badge
  c.save(); c.translate(470, 650); c.rotate(-.12 + Math.sin(t * 1.4) * .05);
  c.fillStyle = '#e8262e'; c.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; c.moveTo(Math.cos(a) * 62 + 14, Math.sin(a) * 62); c.arc(Math.cos(a) * 62, Math.sin(a) * 62, 14, 0, TAU); } c.fill();
  c.beginPath(); c.arc(0, 0, 64, 0, TAU); c.fill();
  txt(c, 'NIGHT', 0, -10, '17px "Bowlby One"', '#fff'); txt(c, 'OWLS', 0, 10, '17px "Bowlby One"', '#fff'); txt(c, 'ONLY', 0, 30, '17px "Bowlby One"', '#fff');
  c.restore();
  c.strokeStyle = '#151515'; c.lineWidth = 3; c.beginPath(); c.arc(64, 748, 18, 0, TAU); c.stroke(); c.beginPath(); c.arc(64, 748, 7, 0, TAU); c.stroke();
  txt(c, 'narrative', 200, 758, '15px "Bowlby One"', '#151515'); txt(c, 'playful', 330, 758, '15px "Bowlby One"', '#151515'); txt(c, 'handmade', 470, 758, '15px "Bowlby One"', '#151515');
}

// ---------- 6 · Pop Van Parade ----------
function van(c, x, y, s, body, roof, t, k) {
  c.save(); c.translate(x, y + Math.sin(t * 3 + k) * 3); c.scale(s, s); c.rotate(Math.sin(t * 1.5 + k) * .02);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(4, 58, 112, 14, 0, 0, TAU); c.fill();
  c.fillStyle = body; c.beginPath(); c.roundRect(-110, -40, 220, 96, 26); c.fill(); c.strokeStyle = '#1b1b1b'; c.lineWidth = 4; c.stroke();
  c.fillStyle = roof; c.beginPath(); c.roundRect(-96, -62, 170, 30, 14); c.fill(); c.stroke();
  c.fillStyle = '#bfe7ff';
  for (const wx of [-86, -36, 14]) { c.beginPath(); c.roundRect(wx, -28, 42, 30, 8); c.fill(); c.stroke(); }
  c.beginPath(); c.roundRect(64, -28, 34, 34, 8); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.fillRect(-110, 14, 220, 10);
  for (const wx of [-64, 64]) { c.fillStyle = '#1b1b1b'; c.beginPath(); c.arc(wx, 56, 20, 0, TAU); c.fill(); c.fillStyle = '#ddd'; c.beginPath(); c.arc(wx, 56, 8, 0, TAU); c.fill(); }
  c.restore();
}
function parade(c, t, mx, my) {
  c.fillStyle = '#a7d8f0'; c.fillRect(0, 0, 600, 800);
  c.fillStyle = '#3d7df2'; c.beginPath(); c.moveTo(0, 360); c.lineTo(600, 250); c.lineTo(600, 800); c.lineTo(0, 800); c.fill();
  // checker strip
  c.save(); c.translate(0, 700); c.rotate(-.18);
  for (let i = -2; i < 22; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#111'; c.fillRect(i * 36, j * 36, 36, 36); }
  c.restore();
  van(c, 150 + mx * 6, 150, .78, '#ff8fb1', '#ffd1df', t, 0);
  van(c, 430 + mx * 8, 120, .7, '#ffd23f', '#fff0a6', t, 1);
  van(c, 300 + mx * 10, 300, .95, '#e9d6b2', '#fff3dc', t, 2);
  // ribbon
  c.save(); c.translate(300, 500); c.rotate(-.16);
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-290, -40);
  for (let x = -290; x <= 290; x += 20) c.lineTo(x, -40 + Math.sin(x / 70 + t * 1.5) * 10);
  for (let x = 290; x >= -290; x -= 20) c.lineTo(x, 40 + Math.sin(x / 70 + t * 1.5) * 10);
  c.closePath(); c.fill(); c.strokeStyle = '#1b1b1b'; c.lineWidth = 3; c.stroke();
  const w = 'POP VAN PARADE';
  c.font = '42px "Bowlby One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2f5fd0';
  const tw = c.measureText(w).width; let xx = -tw / 2;
  for (const ch of w) { const cw = c.measureText(ch).width; c.fillText(ch, xx + cw / 2, Math.sin((xx + cw / 2) / 70 + t * 1.5) * 10 + 2); xx += cw; }
  c.textBaseline = 'alphabetic'; c.restore();
  txt(c, 'YOUR STUDIO', 300, 600, '16px "Bowlby One"', '#fff', 'center', 3);
}

// ---------- 7 · Snail Club ----------
function snail(c, t, mx, my) {
  c.fillStyle = '#10a239'; c.fillRect(0, 0, 600, 800);
  txt(c, 'YOUR STUDIO LIVE SHOW', 300, 74, '22px "Bowlby One"', '#fff', 'center', 6);
  // eyes
  const blink = (Math.sin(t * .9) > .985) ? .1 : 1;
  for (const ex of [150, 450]) {
    c.save(); c.translate(ex, 210);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 100, Math.PI, 0); c.ellipse(0, 0, 100, 60 * blink + 4, 0, 0, Math.PI); c.fill();
    c.save(); c.beginPath(); c.arc(0, 0, 100, Math.PI, 0); c.ellipse(0, 0, 100, 60 * blink + 4, 0, 0, Math.PI); c.clip();
    c.fillStyle = '#221f1f'; c.beginPath(); c.arc(mx * 22, 10 + my * 14, 64, 0, TAU); c.fill(); c.restore();
    c.fillStyle = '#10a239'; c.beginPath(); c.moveTo(-120, -110); c.lineTo(120, -110); c.lineTo(120, ex < 300 ? -20 : -60); c.lineTo(-120, ex < 300 ? -60 : -20); c.fill();
    c.restore();
  }
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(120, 300); c.quadraticCurveTo(300, 250, 480, 300); c.quadraticCurveTo(300, 280, 120, 300); c.fill();
  c.save(); c.translate(300, 470); c.scale(1, 1.45);
  txt(c, 'SNAIL', 0, 0, '124px "Bowlby One"', '#fff', 'center', -4);
  txt(c, 'CLUB', 0, 110, '138px "Bowlby One"', '#fff', 'center', -4);
  c.restore();
  // red snails
  const sn = [[190, 430, 70], [420, 520, 80], [230, 640, 76], [460, 360, 50]];
  sn.forEach(([x, y, r], k) => {
    c.save(); c.translate(x + Math.sin(t * .8 + k) * 6, y); c.rotate(Math.sin(t * .6 + k) * .15);
    c.fillStyle = '#ff3a1c';
    c.beginPath(); c.ellipse(-r * .2, r * .62, r * 1.25, r * .3, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-r * 1.3, r * .5); c.quadraticCurveTo(-r * 1.6, -r * .3, -r * 1.2, -r * .6); c.lineWidth = r * .16; c.strokeStyle = '#ff3a1c'; c.lineCap = 'round'; c.stroke();
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.restore();
    c.save(); c.translate(x + Math.sin(t * .8 + k) * 6, y); spiral(c, 0, 0, r * .85, 2.2 + Math.sin(t + k) * .1, '#c5200e', r * .12); c.restore();
  });
  txt(c, 'EXHIBITION', 300, 752, '22px "Bowlby One"', '#fff', 'center', 8);
}

export const POSTERS = [lumen, doodle, lettering, bits, loop, puffball, parade, snail];
export const FONTS_TO_LOAD = ['22px Rye', '20px Shrikhand', '20px "Rubik Mono One"', '20px Chango', '20px "Bowlby One"', '20px Modak', '700 20px Inter', '500 20px Inter', '400 20px Inter'];
export { blob, cloud, sparkle, txt, spiral, rnd, TAU };
