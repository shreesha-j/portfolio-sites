// About scene: one painted landscape in four weathers (day, night, rainbow, rain), drawn with canvas 2D.
// Original character (a made-up studio mascot), clouds, trees and lettering; reference frame 1440x900.
import { blob, cloud, sparkle, rnd, TAU } from './art.js';

export const MODES = ['day', 'night', 'rainbow', 'rain'];
const PAL = {
  day: { sky: ['#ece9a6', '#f3f1d9', '#bfe4dc', '#86c9c9'], cloud: '#f4f4f1', cloudS: 'rgba(0,0,0,0)', tree: ['#2f9a4a', '#4fbf5a', '#7bd36a'], bush: '#3a8a6a', bush2: '#479a78', letter: '#f6a524', shadow: '#d07a12', trunk: '#6b3b1f' },
  night: { sky: ['#5a5aa0', '#3c3d7f', '#272a63', '#1c1f4f'], cloud: '#4f5294', cloudS: 'rgba(0,0,0,0)', tree: ['#2c2d5e', '#3b3d74', '#4a4c86'], bush: '#3d3f78', bush2: '#4b4e8c', letter: '#b89be4', shadow: '#7a5db0', trunk: '#2a2350' },
  rainbow: { sky: ['#f6e6e9', '#f6cbd3', '#f2b3be', '#eea3b0'], cloud: '#f7c5cf', cloudS: 'rgba(0,0,0,0)', tree: ['#f39cb0', '#f7b6c4', '#fbd0da'], bush: '#f4a9b9', bush2: '#f9c4cf', letter: '#ec3d55', shadow: '#b8213a', trunk: '#c06a80' },
  rain: { sky: ['#56708a', '#4a627c', '#3f566e', '#34495f'], cloud: '#5c7590', cloudS: 'rgba(0,0,0,0)', tree: ['#2f4253', '#3a5063', '#4a6276'], bush: '#3b5266', bush2: '#4a6378', letter: '#b8cca0', shadow: '#7f9a6c', trunk: '#283544' },
};
const OUTFIT = { day: '#fbf4ee', night: '#1b1b22', rainbow: '#fbf4ee', rain: '#5f8a4e' };

function tree(c, x, y, s, p, flip, t) {
  c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
  c.fillStyle = p.trunk; c.beginPath(); c.moveTo(-14, 260); c.lineTo(-8, 40); c.lineTo(10, 40); c.lineTo(24, 260); c.fill();
  c.beginPath(); c.moveTo(0, 120); c.quadraticCurveTo(60, 90, 90, 40); c.lineTo(96, 48); c.quadraticCurveTo(70, 110, 6, 150); c.fill();
  const sway = Math.sin(t * .7) * 4;
  [[0, -40, 150, 0], [-90, 20, 110, 1], [90, 10, 120, 2], [-20, 80, 120, 1], [60, -110, 100, 2], [-70, -100, 95, 0]].forEach(([bx, by, r, k], i) => {
    c.fillStyle = p.tree[0]; blob(c, bx + sway * (1 + i * .2), by + 10, r, 11, i * 3.7 + 11, .1, t * .5); c.fill();
    c.fillStyle = p.tree[k]; blob(c, bx + sway * (1 + i * .2) - r * .08, by - r * .06, r * .9, 11, i * 3.7 + 12, .12, t * .5); c.fill();
    c.fillStyle = p.tree[2]; c.globalAlpha = .55; blob(c, bx + sway * (1 + i * .2) - r * .25, by - r * .3, r * .45, 9, i * 5.1, .18, t * .5); c.fill(); c.globalAlpha = 1;
  });
  c.restore();
}

function character(c, x, y, s, mode, t) {
  c.save(); c.translate(x, y + Math.sin(t * 1.6) * 2 * s); c.scale(s, s);
  const skin = '#f0b48e', hair = '#2b1d1a', shirt = OUTFIT[mode];
  // torso
  c.fillStyle = shirt; c.beginPath(); c.moveTo(-120, 230); c.bezierCurveTo(-118, 120, -70, 95, 0, 95); c.bezierCurveTo(70, 95, 118, 120, 120, 230); c.closePath(); c.fill();
  if (mode === 'rainbow') { c.save(); c.clip(); ['#ff6b6b', '#ffd23f', '#6bd17a', '#5aa9e6', '#b68cf0'].forEach((col, i) => { c.fillStyle = col; c.fillRect(-130, 120 + i * 24, 260, 12); }); c.restore(); }
  if (mode === 'rain') { c.strokeStyle = '#47703a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 100); c.lineTo(0, 230); c.stroke(); c.fillStyle = '#2b2b2b'; c.beginPath(); c.moveTo(-26, 96); c.lineTo(0, 140); c.lineTo(26, 96); c.fill(); }
  c.fillStyle = skin; c.beginPath(); c.moveTo(-22, 70); c.lineTo(-22, 104); c.quadraticCurveTo(0, 116, 22, 104); c.lineTo(22, 70); c.fill();
  // back hair
  c.fillStyle = hair; c.beginPath(); c.ellipse(0, -10, 92, 96, 0, 0, TAU); c.fill();
  c.beginPath(); c.roundRect(-92, -10, 184, 90, 30); c.fill();
  // head
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, 0, 70, 78, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(-70, 6, 12, 18, 0, 0, TAU); c.ellipse(70, 6, 12, 18, 0, 0, TAU); c.fill();
  // fringe
  c.fillStyle = hair; c.beginPath(); c.moveTo(-76, -6); c.bezierCurveTo(-80, -90, 80, -100, 76, -6); c.bezierCurveTo(40, -40, 10, -56, -12, -30); c.bezierCurveTo(-30, -50, -60, -40, -76, -6); c.fill();
  // face
  c.strokeStyle = '#2b1d1a'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.arc(-28, 4, 13, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.arc(28, 4, 13, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  c.fillStyle = 'rgba(240,110,110,.55)'; c.beginPath(); c.ellipse(-44, 26, 15, 9, 0, 0, TAU); c.ellipse(44, 26, 15, 9, 0, 0, TAU); c.fill();
  c.fillStyle = '#5b1a1a'; c.beginPath(); c.moveTo(-32, 28); c.quadraticCurveTo(0, 82, 32, 28); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-28, 30); c.quadraticCurveTo(0, 40, 28, 30); c.lineTo(26, 38); c.quadraticCurveTo(0, 46, -26, 38); c.fill();
  if (mode === 'night') {
    c.fillStyle = '#121216'; c.beginPath(); c.moveTo(-78, -6); c.quadraticCurveTo(0, -24, 78, -6); c.lineTo(70, 22); c.quadraticCurveTo(30, 8, 0, 18); c.quadraticCurveTo(-30, 8, -70, 22); c.fill();
    c.beginPath(); c.moveTo(-70, -60); c.lineTo(-62, -120); c.lineTo(-26, -82); c.fill(); c.beginPath(); c.moveTo(70, -60); c.lineTo(62, -120); c.lineTo(26, -82); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(-28, 6, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.arc(28, 6, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  }
  if (mode === 'rain') { c.fillStyle = '#6e9a58'; c.beginPath(); c.ellipse(-6, -74, 92, 34, -.12, 0, TAU); c.fill(); c.beginPath(); c.arc(-6, -96, 10, 0, TAU); c.fill(); }
  // hand doing a little wave (left) and phone (right)
  const wv = Math.sin(t * 2.4) * .12;
  c.save(); c.translate(-150, 120); c.rotate(-.3 + wv);
  c.fillStyle = shirt === '#1b1b22' ? '#1b1b22' : skin; c.beginPath(); c.moveTo(40, 110); c.lineTo(10, 10); c.lineTo(34, 2); c.lineTo(66, 104); c.fill();
  c.fillStyle = skin; c.beginPath(); c.ellipse(16, -8, 26, 30, 0, 0, TAU); c.fill();
  for (let k = 0; k < 4; k++) { c.beginPath(); c.roundRect(-6 + k * 12, -56, 11, 36, 6); c.fill(); }
  c.beginPath(); c.roundRect(-22, -20, 30, 12, 6); c.fill();
  c.restore();
  c.save(); c.translate(98, 150); c.rotate(.18);
  c.fillStyle = '#7fae7e'; c.beginPath(); c.roundRect(-26, -56, 52, 96, 10); c.fill(); c.strokeStyle = '#3d5e3e'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#e9f2e6'; c.fillRect(-18, -44, 36, 54);
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, 30, 30, 24, 0, 0, TAU); c.fill();
  c.restore();
  c.restore();
}

function letters(c, s, cx, y, size, col, shadow, text, rot) {
  c.save(); c.translate(cx, y); c.rotate(rot);
  c.font = `${size * s}px Modak`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const tw = c.measureText(text).width, lim = c.canvas.width / (c.getTransform().a || 1) * .84;
  if (tw > lim) c.scale(lim / tw, lim / tw);
  c.fillStyle = shadow; c.fillText(text, 3 * s, 4 * s);
  c.fillStyle = col; c.fillText(text, 0, 0);
  c.restore();
}

export function drawAboutScene(c, W, H, mode, t, mx, my) {
  const p = PAL[mode];
  const s = H / 900 * (W / H < .8 ? 1.12 : 1), cx = W / 2;
  const g = c.createLinearGradient(0, 0, 0, H);
  p.sky.forEach((col, i) => g.addColorStop(i / (p.sky.length - 1), col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const px = mx * 14 * s, py = my * 8 * s;
  if (mode === 'night') {
    c.fillStyle = '#fff';
    for (let k = 0; k < 90; k++) { const a = .35 + .65 * Math.abs(Math.sin(t * 1.5 + k)); c.globalAlpha = a; c.beginPath(); c.arc(rnd(k) * W, rnd(k + 300) * H * .75, (rnd(k + 7) * 1.4 + .5) * s, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
  if (mode === 'rainbow') {
    const cols = ['#ff4a4a', '#ff9a3c', '#ffe14d', '#6ad36a', '#58b4f0', '#9a7cf0'];
    c.lineWidth = 38 * s;
    cols.forEach((col, i) => { c.strokeStyle = col; c.globalAlpha = .9; c.beginPath(); c.arc(cx, 560 * s, (470 - i * 34) * s, Math.PI * 1.04, Math.PI * 1.96); c.stroke(); });
    c.globalAlpha = 1;
  }
  // clouds
  const cl = [[-470, 40, 2.4], [330, 150, 2.6], [560, 330, 3.0], [-640, 250, 2.2], [-260, 560, 1.9], [620, 120, 1.6], [-120, 20, 1.4]];
  cl.forEach(([x, y, sc], i) => {
    const drift = ((t * (6 + i * 1.5) + i * 300) % (W / s + 600)) - 300;
    const X = ((cx + x * s + drift * s + px * (.3 + i * .05)) % (W + 600 * s)) - 100 * s;
    cloud(c, X, y * s + py * .3, sc * s, p.cloud, null);
  });
  // far bush behind character
  c.fillStyle = p.bush; blob(c, cx - 190 * s + px * .5, H + 20 * s, 230 * s, 12, 4.4, .12, t * .3); c.fill();
  c.fillStyle = p.bush2; blob(c, cx + 210 * s + px * .5, H + 30 * s, 220 * s, 12, 8.8, .12, t * .3); c.fill();
  c.fillStyle = p.bush; blob(c, cx + px * .6, H - 110 * s, 200 * s, 12, 2.2, .1, t * .3); c.fill();
  // trees
  tree(c, 30 * s - px * .2 + (W / 2 - 720 * s), 720 * s + py * .2, 1.12 * s, p, false, t);
  tree(c, W - 70 * s - px * .2 - (W / 2 - 720 * s), 640 * s + py * .2, 1.25 * s, p, true, t);
  if (mode === 'rainbow') {
    // pink candy clouds bottom corners instead of leaves
    c.fillStyle = '#f8b9c6'; blob(c, (W / 2 - 720 * s) + 60 * s, H - 80 * s, 260 * s, 10, 1.1, .15, t * .4); c.fill();
    blob(c, W - (W / 2 - 720 * s) - 60 * s, H - 60 * s, 280 * s, 10, 3.3, .15, t * .4); c.fill();
  }
  // lettering + character
  letters(c, s, cx + px * .8, 196 * s + py * .5, 112, p.letter, p.shadow, 'YOUR', -.06);
  letters(c, s, cx + px * .8, 278 * s + py * .5, 112, p.letter, p.shadow, 'STUDIO', -.03);
  character(c, cx + px, 392 * s + py, s * 1.06, mode, t);
  c.fillStyle = p.bush2; blob(c, cx + px * .9, H - 70 * s, 175 * s, 12, 5.5, .1, t * .4); c.fill();
  const port = W / H < .8;
  letters(c, s, cx + px * 1.1, (port ? H * .7 : 716 * s) + py, 118, p.letter, p.shadow, 'ART', .02);
  letters(c, s, cx + px * 1.1, (port ? H * .785 : 790 * s) + py, 80, p.letter, p.shadow, 'DIRECTION', -.02);
  sparkle(c, cx + 160 * s + px, 405 * s + py + Math.sin(t * 2) * 4 * s, 30 * s * (.85 + .15 * Math.sin(t * 3)), '#fffdf5');
  if (mode === 'night') { for (let k = 0; k < 14; k++) { c.fillStyle = '#e9e36a'; c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2 + k)); c.beginPath(); c.arc((rnd(k + 70) * W + Math.sin(t * .5 + k) * 30 * s), H * (.55 + rnd(k + 90) * .4) + Math.cos(t * .7 + k) * 20 * s, 3 * s, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  if (mode === 'rain') {
    c.strokeStyle = 'rgba(220,235,255,.55)'; c.lineWidth = 1.6 * s; c.beginPath();
    for (let k = 0; k < 120; k++) { const x = rnd(k + 500) * W, y = ((rnd(k + 900) * H + t * 520 * s * (.8 + rnd(k) * .4)) % (H + 60)) - 30; c.moveTo(x, y); c.lineTo(x - 4 * s, y + 18 * s); }
    c.stroke();
  }
}
