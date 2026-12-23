// Invented projects and their visuals, drawn on canvas at runtime (no images of the original are used).
// Each visual keeps the original's role: an aspect ratio (16:9 thumbnails, 4:5 posts, 1:1 covers, 9:16 stories),
// a category, a "featured" flag and four tint colours for the loading placeholder.

export const CATEGORIES = ['Featured work', 'Social Media', 'Thumbnails', 'Music', 'Corporate', 'Logos'];

const W169 = 16 / 9, W45 = 4 / 5, W11 = 1, W916 = 9 / 16, WIDE = 2.47;

// [kind, aspect, featured, style]
export const PROJECTS = [
  { client: 'Halvane', title: '24h in the dunes', cat: 'Social Media', year: '2026', text: 'A full day of content shot across the coast, cut into a launch film, posts and stories for the channel\u2019s summer season.',
    v: [['thumb', W169, 1, { photo: 'p5', head: '24H', sub: 'IN THE DUNES', ink: '#ffe23a', pill: '#ff295e' }], ['story', W916, 0, { photo: 'p5', head: 'DAY 01', ink: '#fff' }], ['post', W45, 0, { bg: '#f3c86a', head: 'SUN\nRUN', ink: '#1b1b1b' }]] },
  { client: 'Quorra', title: 'Night league', cat: 'Social Media', year: '2026', text: 'A weekly social format for a five-a-side night league: match cards, line-ups and highlight covers.',
    v: [['thumb', W169, 1, { photo: 'p3', head: 'NIGHT\nLEAGUE', ink: '#fff', pill: '#16c784' }], ['post', W45, 0, { bg: '#0f3d2a', head: 'MATCH\nDAY', ink: '#b8ff5a' }]] },
  { client: 'Vantalo', title: 'Chrome drop', cat: 'Social Media', year: '2025', text: 'Teaser campaign for a limited sneaker drop, from countdown posts to the reveal film.',
    v: [['thumb', W169, 1, { photo: 'p1', head: 'DROP 03', sub: 'CHROME EDITION', ink: '#fff', pill: '#1d4bff' }], ['post', W45, 1, { photo: 'p1', head: '03', ink: '#fff' }], ['story', W916, 0, { bg: '#1d4bff', head: 'SOON', ink: '#fff' }]] },
  { client: 'Nimbo', title: 'Rain city', cat: 'Thumbnails', year: '2025', text: 'Thumbnails for a travel series filmed in the rain, built around neon colour and big, simple words.',
    v: [['thumb', W169, 1, { photo: 'p2', head: 'RAIN\nCITY', ink: '#7dfcff', pill: '#ff2bd6' }], ['thumb', W169, 0, { photo: 'p2', head: 'EP.2', sub: 'AFTER DARK', ink: '#fff', pill: '#7a2bff' }]] },
  { client: 'Morrow FM', title: 'Slow orbit', cat: 'Music', year: '2026', text: 'Single cover and release visuals for an ambient record, made of one dark planet and a lot of silence.',
    v: [['album', W11, 1, { bg: '#060606', glow: '#9fb8ff', head: 'SLOW ORBIT' }], ['post', W45, 0, { bg: '#0b0b0b', head: 'OUT\nNOW', ink: '#e8e8e8' }]] },
  { client: 'Paloma Arena', title: 'Finals week', cat: 'Thumbnails', year: '2026', text: 'A set of thumbnails for an esports final, made to read at the size of a stamp.',
    v: [['thumb', W169, 1, { photo: 'p7', head: 'FINALS', sub: 'WEEK 26', ink: '#ffe23a', pill: '#ff6a00' }], ['thumb', W169, 0, { photo: 'p7', head: 'TOP 8', ink: '#fff', pill: '#ff295e' }]] },
  { client: 'Kessly', title: 'Liquid metal', cat: 'Music', year: '2025', text: 'Artwork for an EP: a melted chrome form shot on black, with a hand-cut title.',
    v: [['post', W45, 1, { photo: 'p4', head: 'LIQUID\nMETAL', ink: '#fff' }], ['album', W11, 0, { photo: 'p4', head: 'KESSLY' }]] },
  { client: 'Ottavio', title: 'Velvet sessions', cat: 'Music', year: '2024', text: 'Cover series for a live sessions playlist, warm and tactile, one colour per season.',
    v: [['album', W11, 1, { photo: 'p6', head: 'VELVET\nSESSIONS', ink: '#fff3e0' }], ['album', W11, 0, { bg: '#c2410c', glow: '#ffd2a1', head: 'VOL. 2' }]] },
  { client: 'Zephyra', title: 'Paper riot', cat: 'Social Media', year: '2025', text: 'A collage system for a streetwear account: torn paper, halftone and loud green.',
    v: [['post', W45, 1, { photo: 'p8', head: 'PAPER\nRIOT', ink: '#0b0b0b', band: '#c6ff3d' }], ['post', W45, 0, { bg: '#c6ff3d', head: 'RIOT\n02', ink: '#0b0b0b' }], ['story', W916, 0, { photo: 'p8', head: 'NEW', ink: '#c6ff3d' }]] },
  { client: 'Tidewell', title: 'Annual report', cat: 'Corporate', year: '2025', text: 'A light, readable deck for a sustainable shipping start-up and its first annual report.',
    v: [['deck', W169, 1, { bg: '#f1f0ec', ink: '#0e2a47', accent: '#2f80ff', head: 'ANNUAL\nREPORT 25' }], ['deck', W169, 0, { bg: '#0e2a47', ink: '#f1f0ec', accent: '#8fd3ff', head: 'ROAD MAP' }]] },
  { client: 'Bramblo', title: 'Identity', cat: 'Logos', year: '2024', text: 'A logo and small identity for a plant-based bakery: one round mark, one warm colour.',
    v: [['logo', W11, 1, { bg: '#ff8a3d', ink: '#2a1205', mark: 'round', name: 'bramblo' }]] },
  { client: 'Lunary', title: 'Moon talks', cat: 'Thumbnails', year: '2026', text: 'Thumbnails and channel art for a science podcast about the night sky.',
    v: [['thumb', W169, 1, { bg2: ['#1b1060', '#6d2bd9'], head: 'MOON\nTALKS', ink: '#fff', pill: '#ffcf3a', moon: 1 }], ['thumb', W169, 0, { bg2: ['#08122e', '#1a64c9'], head: 'EP. 14', ink: '#fff', pill: '#ff295e', moon: 1 }]] },
  { client: 'Halvane', title: 'Road trip', cat: 'Social Media', year: '2025', text: 'Carousel posts for a road trip across the south, one frame per stop.',
    v: [['post', W45, 1, { bg: '#ff5b3a', head: 'ROAD\nTRIP', ink: '#fff6e8' }], ['post', W45, 0, { photo: 'p5', head: 'STOP 4', ink: '#fff' }]] },
  { client: 'Quorra', title: 'Logo', cat: 'Logos', year: '2025', text: 'A sharp wordmark for a sports media brand, built to sit on top of fast footage.',
    v: [['logo', W11, 0, { bg: '#0c0c0c', ink: '#16c784', mark: 'bolt', name: 'QUORRA' }]] },
  { client: 'Vantalo', title: 'Logo', cat: 'Logos', year: '2024', text: 'Wordmark and monogram for a footwear label.',
    v: [['logo', W11, 0, { bg: '#1d4bff', ink: '#fff', mark: 'v', name: 'VANTALO' }]] },
  { client: 'Nimbo', title: 'City guide', cat: 'Social Media', year: '2026', text: 'Story templates for a city guide, made to be filled in on a phone in five minutes.',
    v: [['story', W916, 1, { photo: 'p2', head: 'GUIDE', ink: '#7dfcff' }], ['banner', WIDE, 0, { bg2: ['#ff2bd6', '#1b0f3a'], head: 'NIMBO CITY GUIDE', ink: '#fff' }]] },
  { client: 'Morrow FM', title: 'Logo', cat: 'Logos', year: '2025', text: 'A radio wordmark drawn from a single sine wave.',
    v: [['logo', W11, 0, { bg: '#e9e4da', ink: '#111', mark: 'wave', name: 'morrow fm' }]] },
  { client: 'Kessly', title: 'Tour poster', cat: 'Music', year: '2026', text: 'Print and digital posters for a five-city tour, one typeface and a lot of red.',
    v: [['post', W45, 1, { bg: '#d7191c', head: 'KESSLY\nTOUR', ink: '#fff', dates: 1 }]] },
  { client: 'Tidewell', title: 'Launch deck', cat: 'Corporate', year: '2026', text: 'An introduction deck for investors, from the first slide to the last chart.',
    v: [['deck', W169, 0, { bg: '#ffffff', ink: '#111', accent: '#16c784', head: 'INTRO\nDECK' }]] },
  { client: 'Paloma Arena', title: 'Matchday', cat: 'Social Media', year: '2025', text: 'Matchday covers for a basketball arena, printed and posted the same night.',
    v: [['post', W45, 1, { bg: '#ff6a00', head: 'GAME\nNIGHT', ink: '#111' }], ['thumb', W169, 0, { photo: 'p3', head: 'MATCH\nDAY', ink: '#fff', pill: '#ff6a00' }]] },
  { client: 'Ottavio', title: 'Pop quiz', cat: 'Thumbnails', year: '2024', text: 'A bright thumbnail system for a weekly quiz show.',
    v: [['thumb', W169, 1, { bg2: ['#ffcf3a', '#ff295e'], head: 'POP\nQUIZ', ink: '#fff', pill: '#1d4bff' }]] },
  { client: 'Zephyra', title: 'Season card', cat: 'Social Media', year: '2026', text: 'A season-opening card for a skate crew, one per rider.',
    v: [['thumb', W169, 1, { photo: 'p8', head: 'SEASON\n04', ink: '#c6ff3d', pill: '#000' }]] },
];

// flatten into visuals (each a card in the gallery)
export const VISUALS = [];
PROJECTS.forEach((p, pi) => {
  p.slug = (p.client + '-' + p.title).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  p.v.forEach(([kind, aspect, featured, style], vi) => VISUALS.push({ kind, aspect, featured: !!featured, style, project: pi, index: vi, cat: p.cat }));
});

export function visualsFor(filter) {
  return VISUALS.filter((v) => (filter === 'Featured work' ? v.featured : v.cat === filter));
}

// ---------- drawing ----------
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const HEAVY = '"Avenir Next Condensed", "Arial Narrow", Impact, sans-serif';
const IMPACT = 'Impact, "Avenir Next Condensed", sans-serif';

function grain(g, w, h, amt, seed) {
  const r = rnd(seed * 97 + 13);
  const d = g.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (r() - 0.5) * amt; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  g.putImageData(d, 0, 0);
}
function cover(g, img, w, h, zoom = 1, ox = 0.5, oy = 0.5) {
  const s = Math.max(w / img.width, h / img.height) * zoom, iw = img.width * s, ih = img.height * s;
  g.drawImage(img, (w - iw) * ox, (h - ih) * oy, iw, ih);
}
function blobs(g, w, h, cols, seed) {
  const r = rnd(seed);
  const lg = g.createLinearGradient(0, 0, w, h); lg.addColorStop(0, cols[0]); lg.addColorStop(1, cols[1]);
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    const x = r() * w, y = r() * h, rad = (0.2 + r() * 0.5) * Math.max(w, h);
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, i % 2 ? cols[0] + 'aa' : '#ffffff55'); rg.addColorStop(1, '#0000');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
  }
}
function fitText(g, lines, prefix, family, maxW, maxH, lh = 0.9) {
  let size = maxH / (lines.length * lh);
  g.font = `${prefix} ${size}px ${family}`;
  const wide = Math.max(...lines.map((l) => g.measureText(l).width));
  if (wide > maxW) size *= maxW / wide;
  return size;
}
function headline(g, text, x, y, maxW, maxH, { font = HEAVY, weight = '900', fill = '#fff', stroke = null, align = 'left', italic = false, lh = 0.88, skew = 0 } = {}) {
  const lines = text.split('\n');
  const size = fitText(g, lines, `${italic ? 'italic ' : ''}${weight}`, font, maxW, maxH, lh);
  g.save();
  g.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`;
  g.textAlign = align; g.textBaseline = 'top';
  g.translate(x, y); if (skew) g.transform(1, 0, skew, 1, 0, 0);
  lines.forEach((l, i) => {
    if (stroke) { g.lineJoin = 'round'; g.lineWidth = size * 0.12; g.strokeStyle = stroke; g.strokeText(l, 0, i * size * lh); }
    g.fillStyle = fill; g.fillText(l, 0, i * size * lh);
  });
  g.restore();
  return size * lh * lines.length;
}
function pill(g, text, x, y, size, bg, ink = '#fff') {
  g.font = `700 ${size}px ${HEAVY}`; const tw = g.measureText(text).width;
  g.fillStyle = bg; const ph = size * 1.5, pw = tw + size * 1.2;
  g.beginPath(); g.roundRect(x, y, pw, ph, ph / 2); g.fill();
  g.fillStyle = ink; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, x + size * 0.6, y + ph / 2 + 1);
}
function smallRows(g, x, y, w, size, ink, n, seed) {
  const r = rnd(seed);
  g.fillStyle = ink;
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.85; g.fillRect(x, y + i * size * 1.7, w * (0.4 + r() * 0.6), size * 0.55); }
  g.globalAlpha = 1;
}

export function drawVisual(vis, photos, longSide = 768) {
  const { kind, aspect, style: s } = vis;
  const w = Math.round(aspect >= 1 ? longSide : longSide * aspect), h = Math.round(aspect >= 1 ? longSide / aspect : longSide);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  const seed = vis.project * 31 + vis.index * 7 + 3;
  const r = rnd(seed);
  const img = s.photo && photos[s.photo];
  const P = (k) => k * Math.min(w, h);

  if (kind === 'thumb') {
    if (img) cover(g, img, w, h, 1.05, 0.5, 0.5); else blobs(g, w, h, s.bg2 || ['#222', '#555'], seed);
    if (s.moon) { const R = h * 0.42, cx = w * 0.74, cy = h * 0.52; const rg = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R); rg.addColorStop(0, '#fff8e0'); rg.addColorStop(0.7, '#d8d0c0'); rg.addColorStop(1, '#8a8478'); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.fillStyle = '#0002'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(cx + (r() - 0.5) * R * 1.3, cy + (r() - 0.5) * R * 1.3, R * (0.05 + r() * 0.1), 0, 7); g.fill(); } }
    const vg = g.createLinearGradient(0, 0, w * 0.75, 0); vg.addColorStop(0, '#000a'); vg.addColorStop(1, '#0000');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    const hh = headline(g, s.head, w * 0.06, h * 0.16, w * 0.55, h * (s.sub ? 0.5 : 0.62), { fill: s.ink, stroke: '#000', italic: true, skew: -0.08 });
    if (s.sub) pill(g, s.sub, w * 0.06, h * 0.16 + hh + h * 0.04, h * 0.065, s.pill || '#ff295e');
    else if (s.pill) { g.fillStyle = s.pill; g.fillRect(w * 0.06, h * 0.84, w * 0.18, h * 0.035); }
    grain(g, w, h, 14, seed);
  } else if (kind === 'post' || kind === 'story') {
    if (img) cover(g, img, w, h, 1.1, 0.5, 0.45); else { g.fillStyle = s.bg; g.fillRect(0, 0, w, h); }
    if (s.band) { g.fillStyle = s.band; g.fillRect(0, h * 0.62, w, h * 0.38); }
    if (!img && !s.band) { g.strokeStyle = s.ink; g.globalAlpha = 0.25; g.lineWidth = P(0.004); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(w * i / 4, 0); g.lineTo(w * i / 4, h); g.stroke(); } g.globalAlpha = 1; }
    const top = kind === 'story' ? h * 0.58 : h * 0.1;
    headline(g, s.head, w * 0.07, top, w * 0.86, kind === 'story' ? h * 0.22 : h * 0.52, { font: IMPACT, weight: '400', fill: s.ink, lh: 0.86 });
    if (s.dates) { g.font = `600 ${P(0.035)}px ${HEAVY}`; g.fillStyle = s.ink; ['04.03  LISBON', '07.03  PORTO', '12.03  MADRID', '15.03  LYON', '19.03  BERLIN'].forEach((t, i) => g.fillText(t, w * 0.07, h * 0.7 + i * P(0.055))); }
    else smallRows(g, w * 0.07, h * 0.88, w * 0.35, P(0.022), s.ink, 3, seed);
    g.font = `700 ${P(0.03)}px ${HEAVY}`; g.fillStyle = s.ink; g.textAlign = 'right'; g.fillText('YS\u00ae', w * 0.93, h * 0.06);
    grain(g, w, h, 16, seed);
  } else if (kind === 'album') {
    if (img) cover(g, img, w, h, 1.0); else {
      g.fillStyle = s.bg; g.fillRect(0, 0, w, h);
      const R = w * 0.3, cx = w / 2, cy = h * 0.46;
      const rg = g.createRadialGradient(cx, cy - R * 0.5, R * 0.1, cx, cy, R * 1.05); rg.addColorStop(0, s.glow); rg.addColorStop(0.55, '#1a1d2a'); rg.addColorStop(1, '#000');
      g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      g.strokeStyle = s.glow + '88'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, R * 1.6, R * 0.25, -0.2, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, w * 0.012, 0, 7); g.fill();
    }
    g.font = `700 ${w * 0.045}px ${HEAVY}`; g.fillStyle = s.ink || '#fff'; g.textAlign = 'center'; g.textBaseline = 'top';
    s.head.split('\n').forEach((l, i) => g.fillText(l, w / 2, h * 0.8 + i * w * 0.05));
    grain(g, w, h, 12, seed);
  } else if (kind === 'logo') {
    g.fillStyle = s.bg; g.fillRect(0, 0, w, h);
    g.fillStyle = s.ink; g.strokeStyle = s.ink;
    const cx = w / 2, cy = h * 0.42, R = w * 0.16;
    if (s.mark === 'round') { g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.fillStyle = s.bg; g.beginPath(); g.arc(cx + R * 0.35, cy - R * 0.2, R * 0.45, 0, 7); g.fill(); }
    if (s.mark === 'bolt') { g.beginPath(); g.moveTo(cx - R * 0.3, cy - R); g.lineTo(cx + R * 0.7, cy - R); g.lineTo(cx + R * 0.1, cy - R * 0.1); g.lineTo(cx + R * 0.6, cy - R * 0.1); g.lineTo(cx - R * 0.5, cy + R); g.lineTo(cx - R * 0.05, cy + R * 0.05); g.lineTo(cx - R * 0.6, cy + R * 0.05); g.closePath(); g.fill(); }
    if (s.mark === 'v') { g.lineWidth = R * 0.35; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(cx - R, cy - R * 0.8); g.lineTo(cx, cy + R * 0.8); g.lineTo(cx + R, cy - R * 0.8); g.stroke(); }
    if (s.mark === 'wave') { g.lineWidth = R * 0.16; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60; g.lineTo(cx - R * 1.4 + t * R * 2.8, cy + Math.sin(t * Math.PI * 3) * R * 0.5 * Math.sin(t * Math.PI)); } g.stroke(); }
    g.font = `700 ${w * 0.075}px ${HEAVY}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = s.ink; g.fillText(s.name, cx, h * 0.68);
    grain(g, w, h, 6, seed);
  } else if (kind === 'deck') {
    g.fillStyle = s.bg; g.fillRect(0, 0, w, h);
    headline(g, s.head, w * 0.06, h * 0.12, w * 0.45, h * 0.42, { fill: s.ink, weight: '800', lh: 0.92 });
    smallRows(g, w * 0.06, h * 0.66, w * 0.3, h * 0.022, s.ink, 4, seed);
    const bx = w * 0.58, by = h * 0.2, bw = w * 0.34, bh = h * 0.6;
    g.fillStyle = s.accent; for (let i = 0; i < 6; i++) { const t = 0.25 + r() * 0.75; g.fillRect(bx + i * bw / 6 + 4, by + bh * (1 - t), bw / 6 - 10, bh * t); }
    g.fillStyle = s.ink; g.fillRect(bx, by + bh + 6, bw, 2);
    g.font = `600 ${h * 0.03}px ${HEAVY}`; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('TIDEWELL \u2014 2026', w * 0.94, h * 0.06);
  } else if (kind === 'banner') {
    blobs(g, w, h, s.bg2, seed);
    headline(g, s.head, w * 0.05, h * 0.3, w * 0.7, h * 0.4, { fill: s.ink, italic: true, stroke: '#0006' });
    grain(g, w, h, 12, seed);
  }
  return c;
}

// the four tints of a visual (top left, top right, bottom left, bottom right), for its placeholder
export function tintsOf(c) {
  const t = document.createElement('canvas'); t.width = 2; t.height = 2;
  const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, 2, 2);
  const d = g.getImageData(0, 0, 2, 2).data;
  return [0, 1, 2, 3].map((i) => [d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255]);
}

// invented client names (Clients page) and brand marks (the home's "clients include")
export const CLIENTS = ['Halvane', 'Quorra', 'Vantalo', 'Nimbo', 'Morrow FM', 'Paloma Arena', 'Kessly', 'Ottavio', 'Zephyra', 'Tidewell', 'Bramblo', 'Lunary',
  'Orvessa', 'Kilnmark', 'Daybreak Mag', 'Pellucid', 'Sorrel & Co', 'Tamsin Club', 'Brightwell', 'Ondine', 'Yarrow Games', 'Cobalt Kids', 'Marigold TV', 'Fennick',
  'Halcyon Run', 'Juniper Lab', 'Quillon', 'Novakka', 'Ferrowave', 'Glasshouse FM', 'Wrenfield', 'Opaline', 'Ashgrove', 'Tessaline'];

export const BRANDS = [
  { name: 'VANTALO', font: '800 54px', mark: 'v' }, { name: 'quorra', font: '800 60px', mark: 'bolt' }, { name: 'NIMBO', font: '900 58px', mark: 'dot' },
  { name: 'morrow', font: '700 60px', mark: 'wave' }, { name: 'KESSLY', font: '800 56px', mark: 'box' }, { name: 'tidewell', font: '700 54px', mark: 'ring' },
  { name: 'ZEPHYRA', font: '800 50px', mark: 'tri' }, { name: 'ottavio', font: '700 58px', mark: 'dot' }, { name: 'LUNARY', font: '800 54px', mark: 'moon' },
];

export function drawBrand(b, c) {
  // drawn white-on-transparent; the CSS shows it through a difference blend like the reference
  const w = (c.width = 392), h = (c.height = 150);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  const cy = h / 2, mx = 70;
  if (b.mark === 'v') { g.lineWidth = 10; g.beginPath(); g.moveTo(mx - 26, cy - 22); g.lineTo(mx, cy + 22); g.lineTo(mx + 26, cy - 22); g.stroke(); }
  if (b.mark === 'bolt') { g.beginPath(); g.moveTo(mx - 6, cy - 30); g.lineTo(mx + 18, cy - 30); g.lineTo(mx + 4, cy - 4); g.lineTo(mx + 16, cy - 4); g.lineTo(mx - 14, cy + 30); g.lineTo(mx - 2, cy + 2); g.lineTo(mx - 14, cy + 2); g.closePath(); g.fill(); }
  if (b.mark === 'dot') { g.beginPath(); g.arc(mx, cy, 26, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(mx + 8, cy - 6, 9, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
  if (b.mark === 'wave') { g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30; g.lineTo(mx - 30 + t * 60, cy + Math.sin(t * 9.4) * 14); } g.stroke(); }
  if (b.mark === 'box') { g.fillRect(mx - 24, cy - 24, 48, 48); g.globalCompositeOperation = 'destination-out'; g.fillRect(mx - 8, cy - 8, 16, 16); g.globalCompositeOperation = 'source-over'; }
  if (b.mark === 'ring') { g.lineWidth = 9; g.beginPath(); g.arc(mx, cy, 22, 0, 7); g.stroke(); }
  if (b.mark === 'tri') { g.beginPath(); g.moveTo(mx, cy - 28); g.lineTo(mx + 28, cy + 24); g.lineTo(mx - 28, cy + 24); g.closePath(); g.fill(); }
  if (b.mark === 'moon') { g.beginPath(); g.arc(mx, cy, 26, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(mx + 12, cy - 8, 22, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
  g.font = `${b.font} ${HEAVY}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  const tw = g.measureText(b.name).width, room = w - mx - 44;
  if (tw > room) g.font = `${b.font.split(' ')[0]} ${parseFloat(b.font.split(' ')[1]) * room / tw}px ${HEAVY}`;
  g.fillText(b.name, mx + 40, cy + 2);
}
