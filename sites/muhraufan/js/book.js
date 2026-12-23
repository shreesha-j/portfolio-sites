/* The pop-up book, in three.js. A place stands up out of a side-bound storybook that opens flat, spine toward you.
   Every sheet is a V-fold: creased at the spine, each half glued to its own page along a line a few degrees off square,
   so the sheets lie flat inside the shut book and only rise in the last part of the opening. With the pages lifted by b,
   the crease leans by t where tan t = -tan(phi) * sin(b).
   Play: brush a piece and it flicks like card; click it and it bends back; people hop; the shopfront sends the crew out
   again; a drinks machine lights up; the post box opens the guest card. Clouds drift on their own. */
import * as THREE from './vendor/three.module.min.js';

const SC = window.Scenes, VW = SC.popup.VIEW;
const PWP = VW.PWP, Z0 = VW.Z0, Z1 = VW.Z1, PLN = Z1 - Z0, ZC = (Z0 + Z1) / 2, T = VW.T, CB = .05;
const PHI_BACK = 97 * Math.PI / 180, PHI_FRONT = 83 * Math.PI / 180;
const Z_SKY = -1.6, Z_FLOAT = -1.5, Z_BACK = -1.25, Z_FACADE = -.45, Z_NEAR = 1.65, TIER = .1;
const HALF = Math.PI / 2, PI = Math.PI;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function pageArt(color, gutter) {              // plain paper, darker toward the gutter
  const c = SC.canvas(520, 840), x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 520, 840);
  const g = x.createLinearGradient(gutter === 'right' ? 520 : 0, 0, gutter === 'right' ? 400 : 120, 0);
  g.addColorStop(0, 'rgba(0,0,0,.24)'); g.addColorStop(.35, 'rgba(0,0,0,.06)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 520, 840);
  SC.grain(c, false);
  return c;
}
function alphaMask(c, w, h) {                  // a small alpha map of a piece, for telling a hit from a miss
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
  const m = SC.canvas(w, h), x = m.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 70 ? 1 : 0;
  return (u, v) => a[clamp(Math.floor((1 - v) * h), 0, h - 1) * w + clamp(Math.floor(u * w), 0, w - 1)] === 1;
}

export function createBook(host, cfg) {
  cfg = cfg || {};
  const say = k => (cfg.label && cfg.label(k)) || '';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const el = renderer.domElement;
  el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;outline-offset:4px;cursor:pointer';
  el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', say('shut'));
  host.appendChild(el);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  let dyn = [];
  const track = o => { dyn.push(o); return o; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1.25, .1, 60);
  const amb = new THREE.AmbientLight(0xffffff, .6 * PI), sun = new THREE.DirectionalLight(0xfff6e8, .62 * PI), shop = new THREE.PointLight(0xffc77a, 0, 5, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: .5, far: 26 }); sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(0, .8, 0);
  scene.add(amb, sun, sun.target, shop);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .2 }));
  table.rotation.x = -HALF; table.receiveShadow = true; scene.add(table);

  // ---------- the book: the left half lies on the table, the right half turns on the spine ----------
  const cloth = new THREE.MeshLambertMaterial({ color: 0x27324c }), edges = new THREE.MeshLambertMaterial({ color: 0xe6dfcf });
  function box(w, h, d, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  function flat(w, d, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -HALF; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; }
  box(PWP + .08, CB, PLN + .14, cloth, -PWP / 2 - .04, CB / 2, ZC, scene);
  box(PWP, T - CB, PLN, edges, -PWP / 2, CB + (T - CB) / 2, ZC, scene);
  const leftMat = new THREE.MeshLambertMaterial(), rightMat = new THREE.MeshLambertMaterial(), coverMat = new THREE.MeshLambertMaterial();
  flat(PWP, PLN, leftMat, -PWP / 2, T + .001, ZC, scene);
  const right = new THREE.Group(); right.position.set(0, T, 0); scene.add(right);
  box(PWP, T - CB, PLN, edges, PWP / 2, -(T - CB) / 2, ZC, right);
  box(PWP + .08, CB, PLN + .14, cloth, PWP / 2 + .04, -(T - CB) - CB / 2, ZC, right);
  flat(PWP, PLN, rightMat, PWP / 2, .001, ZC, right);
  const under = new THREE.Group(); under.rotation.z = PI; right.add(under);
  flat(PWP + .08, PLN + .14, coverMat, -(PWP / 2 + .04), T + .002, ZC, under);
  const frameG = new THREE.Group(); frameG.position.set(0, T + .003, 0); scene.add(frameG);

  // ---------- pieces of card ----------
  let pieces = [], arts = [], passes = [], cur = null, yg = 244, zG0 = Z_FACADE, overMat = null;
  const main = { x: 0, v: 0, target: 0 };
  function sheetMat(t, side) {
    const m = track(new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: .03, depthWrite: false, side: side || THREE.FrontSide }));
    m.shadowSide = THREE.DoubleSide; return m;
  }
  const zOf = y => clamp(zG0 + .14 + (y - yg) / Math.max(1, 300 - yg) * (Z_NEAR - zG0 - .14), zG0 + .1, Z_NEAR);
  /* def: { kind, layers: [{ tex, mat?, zoff?, shadow? }], r (where it sits in the drawing), c (the drawing rect its texture covers),
     foot, z, phi, paper (colour of its back), amp, k, drift, live, hit, toy } — a piece across the spine is two halves */
  function addPiece(def) {
    const r = def.r, c = def.c || r;
    const P = { def, z: def.z, phi: def.phi, b: HALF, bv: 0, bend: 0, bendV: 0, hop: 0, hopV: 0, sw: 0, swV: 0, rock: 0, rockV: 0, glow: 0, gustAt: 0, gustPow: 0, meshes: [], seed: pieces.length,
      top: (def.foot - r.y0) / 100, py: (def.foot - r.y1) / 100, cx: ((r.x0 + r.x1) / 2 - 200) / 100, oneSide: !(r.x0 < 200 && r.x1 > 200) };
    const parts = r.x0 < 200 && r.x1 > 200 ? [[r.x0, 200, -1], [200, r.x1, 1]] : [[r.x0, r.x1, (r.x0 + r.x1) / 2 < 200 ? -1 : 1]];
    parts.forEach(([xa, xb, side]) => {
      const geo = track(new THREE.PlaneGeometry((xb - xa) / 100, (r.y1 - r.y0) / 100));
      geo.translate(((xa + xb) / 2 - 200) / 100, (def.foot - (r.y0 + r.y1) / 2) / 100, 0);
      const uv = geo.attributes.uv, u0 = (xa - c.x0) / (c.x1 - c.x0), u1 = (xb - c.x0) / (c.x1 - c.x0), v0 = 1 - (r.y1 - c.y0) / (c.y1 - c.y0), v1 = 1 - (r.y0 - c.y0) / (c.y1 - c.y0);
      uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
      def.layers.forEach(L => {
        const m = new THREE.Mesh(geo, L.mat || sheetMat(L.tex)); m.matrixAutoUpdate = false; m.userData = { piece: P, side, zoff: L.zoff || 0, top: !L.mat, u0, u1 };
        if (L.shadow !== false) { m.castShadow = m.receiveShadow = true; m.customDepthMaterial = track(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: L.tex, alphaTest: .5 })); }
        if (L.mat) m.renderOrder = 80;
        frameG.add(m); P.meshes.push(m);
      });
      if (def.paper) {                           // the back of a sheet is bare paper: you see it while the book opens
        const src = def.layers[0].tex.image, bc = SC.canvas(Math.max(2, src.width >> 1), Math.max(2, src.height >> 1)), bx = bc.getContext('2d');
        bx.drawImage(src, 0, 0, bc.width, bc.height); bx.globalCompositeOperation = 'source-in'; bx.fillStyle = def.paper; bx.fillRect(0, 0, bc.width, bc.height);
        const bm = new THREE.Mesh(geo, sheetMat(track(tex(bc)), THREE.BackSide)); bm.matrixAutoUpdate = false; bm.userData = { piece: P, side, zoff: 0 }; frameG.add(bm); P.meshes.push(bm);
      }
    });
    pieces.push(P); return P;
  }
  function clearScene() {
    pieces.forEach(P => P.meshes.forEach(m => frameG.remove(m))); pieces = [];
    arts.forEach(m => m.parent && m.parent.remove(m)); arts = [];
    dyn.forEach(o => o.dispose && o.dispose()); dyn = []; passes = [];
  }
  const LIGHTS = {
    morning: { amb: [0xeef3ff, .6], sun: [0xfff1dc, .62], at: [4, 6.2, 5.4], shadow: .16, shop: 0 },
    midday: { amb: [0xffffff, .6], sun: [0xfff6e8, .64], at: [-3, 7.4, 5.2], shadow: .2, shop: 0 },
    golden: { amb: [0xffe9d4, .56], sun: [0xffd0a0, .74], at: [-6, 4, 4.4], shadow: .22, shop: .3 },
    night: { amb: [0xd5dcff, .66], sun: [0xbac6ff, .44], at: [-2.4, 7, 5], shadow: .3, shop: 5 }
  };
  // the ground, printed across both pages: one half on each, so it folds with the book; its far edge follows the sheets' chevron
  function groundPrint(t, side) {
    const cot = Math.cos(PHI_BACK) / Math.sin(PHI_BACK), xs = side < 0 ? [-2, 0] : [0, 2], vTop = 1 - yg / 300;
    const rows = [[Z_BACK, vTop, 1], [zG0, vTop, 1], [Z1 - .25, 0, 0]], pos = [], uv = [];
    rows.forEach(([z, v, sweep]) => xs.forEach(x => { pos.push(x, 0, z + Math.abs(x) * cot * sweep); uv.push((x + 2) / 4, v); }));
    const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]); g.computeVertexNormals();
    const m = new THREE.Mesh(g, track(new THREE.MeshLambertMaterial({ map: t }))); m.receiveShadow = true; m.position.y = side < 0 ? T + .004 : .004;
    (side < 0 ? scene : right).add(m); arts.push(m);
  }
  const lit = { from: null, to: null, now: null, t: 1, flick: 9 };
  const lampOn = t => t >= 9 ? 1 : t < .38 ? 0 : t < .44 ? .8 : t < .53 ? .1 : t < .58 ? .9 : t < .7 ? .25 : Math.min(1, .7 + (t - .7) * 1.2);   // the shop lamps catch, stutter, then hold
  function applyLight(dt) {
    if (!lit.to) return false;
    const was = lit.t; lit.t = Math.min(1, lit.t + dt / .9); if (lit.flick < 9) lit.flick += dt; if (lit.flick > 1.2 && lit.flick < 9) lit.flick = 9;
    const e = sstep(0, 1, lit.t), a = lit.from, b = lit.to;
    amb.color.copy(a.amb).lerp(b.amb, e); amb.intensity = a.ambI + (b.ambI - a.ambI) * e;
    sun.color.copy(a.sun).lerp(b.sun, e); sun.intensity = a.sunI + (b.sunI - a.sunI) * e; sun.position.lerpVectors(a.at, b.at, e);
    table.material.opacity = a.shadow + (b.shadow - a.shadow) * e;
    const on = lampOn(lit.flick), shopI = a.shop + (b.shop - a.shop) * e; shop.intensity = shopI * on; if (overMat) overMat.opacity = on;
    lit.now = { amb: amb.color.clone(), ambI: amb.intensity, sun: sun.color.clone(), sunI: sun.intensity, at: sun.position.clone(), shadow: table.material.opacity, shop: shopI };
    return was < 1 || lit.flick < 9;
  }
  // setting a place is a job, one stage per frame, so the page never holds still for it
  let job = null, queued = null, uploads = null, compiled = false, compiling = false, holding = false, onReady = null, turning = false;
  function build(placeId, light, opt, done) { job = { it: buildSteps(placeId, light, opt), done }; holding = true; }
  function liveSheet(S, pal, pass, z, foot, phi, ppx) {
    const c = SC.canvas(ppx, ppx * .75), t = track(tex(c)), m = { pass, canvas: c, tex: t, figs: [], S, pal };
    passes.push(m);
    return addPiece({ kind: 'people', live: true, layers: [{ tex: t }], r: { x0: 0, y0: 0, x1: 400, y1: 300 }, foot, z, phi, amp: .22, k: 46,
      hit: (u, v) => { const X = u * 400, Y = (1 - v) * 300; return m.figs.some(g => Math.abs(X - g[0]) < 9 * g[2] && Y > g[1] - 46 * g[2] && Y < g[1] + 3); } });
  }
  function* buildSteps(placeId, light, opt) {
    clearScene();
    const S = SC.byId[placeId]; cur = { place: placeId, light, S };
    const dpr = Math.min(window.devicePixelRatio || 1, 2), px = clamp(Math.round((host.clientWidth || 800) * dpr * .72), 560, 1280), ppx = clamp(Math.round(px * .8), 440, 1000);
    const R = SC.paint(S, light, px), pal = R.pal, paper = pal.paper;
    yield;
    yg = S.yg; zG0 = Z_FACADE;
    const L = LIGHTS[light] || LIGHTS.midday;
    const litTo = { amb: new THREE.Color(L.amb[0]), ambI: L.amb[1] * PI, sun: new THREE.Color(L.sun[0]), sunI: L.sun[1] * PI, at: new THREE.Vector3(...L.at), shadow: L.shadow, shop: L.shop * PI };
    if (!lit.now) { lit.from = lit.to = litTo; lit.t = 1; lit.flick = 9; applyLight(0); }
    const door = S.door || { x: 200 };
    shop.color.set(pal.glow && pal.glow[0] === '#' ? pal.glow : '#ffc77a'); shop.position.set((door.x - 200) / 100, T + .95, Z_FACADE + .75);
    leftMat.map = track(tex(pageArt(paper, 'right'))); leftMat.needsUpdate = true;
    rightMat.map = track(tex(pageArt(paper, 'left'))); rightMat.needsUpdate = true;
    coverMat.map = track(tex(SC.popup.coverArt(light))); coverMat.needsUpdate = true;
    yield;
    const tG = track(tex(R.ground)); groundPrint(tG, -1); groundPrint(tG, 1);
    yield;
    const byKind = k => R.pieces.filter(p => p.kind === k);
    const mask = p => p.hitAll ? () => true : alphaMask(p.canvas, (p.r.x1 - p.r.x0), (p.r.y1 - p.r.y0));
    byKind('sky').forEach(p => addPiece({ kind: 'sky', layers: [{ tex: track(tex(p.canvas)) }], r: p.r, foot: yg, z: Z_SKY, phi: PHI_BACK, paper, amp: .05, k: 60, hit: () => true }));
    byKind('cloud').forEach((p, i) => addPiece({ kind: 'cloud', layers: [{ tex: track(tex(p.canvas)) }], r: p.r, foot: yg, z: Z_FLOAT + (i % 3) * .07, phi: PHI_BACK, paper, amp: .5, k: 34, drift: p.drift, hit: mask(p) }));
    byKind('back').forEach((p, i) => addPiece({ kind: 'back', layers: [{ tex: track(tex(p.canvas)) }], r: p.r, foot: yg, z: p.big ? Z_BACK : Z_BACK + .06 + (i % 3) * .07, phi: PHI_BACK, paper, amp: p.big ? .07 : .3, k: 58, hit: mask(p) }));
    yield;
    const inner = byKind('inner')[0], facade = byKind('facade')[0];
    if (inner) addPiece({ kind: 'relief', layers: [{ tex: track(tex(inner.canvas)) }], r: inner.r, foot: yg, z: Z_FACADE - .32, phi: PHI_BACK, amp: .05, k: 60, hit: () => false });
    if (facade || inner) liveSheet(S, pal, 'inside', Z_FACADE - .16, yg, PHI_BACK, ppx).inside = true;
    if (facade) {
      const layers = [{ tex: track(tex(facade.canvas)) }];
      if (R.over) layers.push({ tex: null, shadow: false, zoff: .32, mat: (overMat = track(new THREE.MeshBasicMaterial({ map: track(tex(R.over)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))) });
      const fp = addPiece({ kind: 'facade', layers, r: facade.r, foot: yg, z: Z_FACADE, phi: PHI_BACK, paper, amp: .06, k: 62, hit: mask(facade) });
      if (R.over) { fp.overC = { x0: 0, y0: 0, x1: 400, y1: 300 }; fixOver(fp, facade.r); }
    } else if (R.over) {
      overMat = track(new THREE.MeshBasicMaterial({ map: track(tex(R.over)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      addPiece({ kind: 'glow', layers: [{ tex: null, shadow: false, mat: overMat }], r: { x0: 0, y0: 0, x1: 400, y1: yg + 1 }, c: { x0: 0, y0: 0, x1: 400, y1: 300 }, foot: yg, z: Z_BACK + .3, phi: PHI_BACK, amp: .05, k: 58, hit: () => false });
    }
    byKind('relief').forEach((p, i) => addPiece({ kind: 'relief', toy: p.toy, layers: [{ tex: track(tex(p.canvas)) }], r: p.r, foot: yg, z: Z_FACADE + p.tier * TIER, phi: PHI_BACK, amp: p.toy === 'hop' ? .05 : .08, k: 54 - i * 7, hit: mask(p) }));
    yield;
    byKind('prop').forEach((p, i) => {
      const layers = [{ tex: track(tex(p.canvas)) }]; let gm = null;
      if (p.glow) { gm = track(new THREE.MeshBasicMaterial({ map: track(tex(p.glow)), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); layers.push({ tex: null, shadow: false, zoff: .012, mat: gm }); }
      let fm = null;
      if (p.post) { const oc = SC.canvas(p.canvas.width, p.canvas.height), ox = oc.getContext('2d'), k = p.canvas.width / (p.r.x1 - p.r.x0);
        ox.fillStyle = '#1a0e0a'; ox.fillRect((p.slot.x - 3 - p.r.x0) * k, (p.slot.y - 1 - p.r.y0) * k, 6 * k, 3 * k);
        fm = sheetMat(track(tex(oc))); fm.opacity = 0; layers.push({ tex: null, shadow: false, zoff: .012, mat: fm }); }
      const z = p.air ? zG0 + .1 + (i % 4) * .004 : zOf(p.foot) + (i % 4) * .004;
      const P = addPiece({ kind: 'prop', toy: p.glow ? 'light' : p.post ? 'post' : p.air ? null : 'rock', layers, r: p.r, foot: p.air ? yg : p.foot, z, phi: p.air ? PHI_BACK : PHI_FRONT, paper: p.air ? null : paper, amp: p.air ? .2 : .6, k: 40, hit: mask(p) });
      if (gm) P.glowMat = gm; if (fm) { P.flapMat = fm; P.flap = 0; P.slot = [(p.slot.x - 200) / 100, (p.foot - p.slot.y) / 100]; }
    });
    if ((S.crew || []).length) { const f1 = Math.max(...S.crew.map(m => m.y)); liveSheet(S, pal, 'crew', zOf(f1), f1, PHI_FRONT, ppx).crew = true; }
    if ((S.passers || []).length) { const pf = Math.max(...S.passers.map(p => p.foot)); liveSheet(S, pal, 'passers', zOf(pf), pf, PHI_FRONT, ppx); }
    pieces.slice().sort((a, b) => a.z - b.z).forEach((P, i) => { P.order = i; P.meshes.forEach(m => { if (m.renderOrder < 80) m.renderOrder = 10 + i; }); });
    pieces.forEach(P => { P.b = (1 - main.x) * HALF; });
    drawPeople(); yield;
    lit.to = litTo; const sweep = !!(opt && opt.sweep) && !reduce.matches && lit.now;
    if (sweep) { lit.from = lit.now; lit.t = 0; lit.flick = light === 'night' ? 0 : 9; } else { lit.from = lit.to; lit.t = 1; lit.flick = 9; }
    applyLight(0); edges.color.set(light === 'night' ? 0x565a6c : 0xe6dfcf);
    uploads = dyn.filter(o => o.isTexture);
  }
  function fixOver(P, r) {                        // the glow layer covers the whole drawing; map it onto the facade's rect
    P.meshes.forEach(m => { if (!m.material.blending || m.material.blending !== THREE.AdditiveBlending) return;
      const g = m.geometry.clone(); track(g); const uv = g.attributes.uv, side = m.userData.side;
      const xa = side < 0 || P.oneSide ? r.x0 : 200, xb = side > 0 || P.oneSide ? r.x1 : 200, xa2 = P.oneSide ? r.x0 : xa, xb2 = P.oneSide ? r.x1 : xb;
      const u0 = xa2 / 400, u1 = xb2 / 400, v0 = 1 - r.y1 / 300, v1 = 1 - r.y0 / 300;
      uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0); uv.needsUpdate = true; m.geometry = g; });
  }

  // ---------- time, springs, the people ----------
  let clock = 0, sigStart = null, lastPeople = 0, settled = false, peek = 0;
  function drawPeople() {
    if (!cur) return;
    passes.forEach(p => {
      const t = p.pass === 'crew' ? (reduce.matches || sigStart == null ? (reduce.matches ? 14 : -1) : clock - sigStart) : clock;
      p.figs = SC.drawPass(p.canvas, p.S, p.pal, p.pass, t); p.tex.needsUpdate = true;
    });
  }
  const X2 = new THREE.Vector3(), Y2 = new THREE.Vector3(), X = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), Y = new THREE.Vector3(), Zv = new THREE.Vector3(), O = new THREE.Vector3();
  function pose(P, beta) {
    const sp = Math.sin(P.phi), cph = Math.cos(P.phi), tau = Math.atan(-Math.tan(P.phi) * Math.sin(P.b));
    C.set(0, Math.cos(tau), Math.sin(tau));
    const drift = P.def.drift ? Math.sin(clock * .32 * P.def.drift + P.seed) * .07 * main.x : 0;
    P.meshes.forEach(m => {
      const s = m.userData.side;
      X.set(sp * Math.cos(beta), s * sp * Math.sin(beta), s * cph);
      N.crossVectors(X, C).normalize();
      Y.copy(C).multiplyScalar(Math.cos(P.bend)).addScaledVector(N, Math.sin(P.bend));
      Zv.crossVectors(X, Y).normalize();
      O.set(0, 0, P.z).addScaledVector(Zv, m.userData.zoff).addScaledVector(Y, P.hop).addScaledVector(X, drift);
      if (P.sw) { O.addScaledVector(X, -P.sw * P.top); Y.addScaledVector(X, P.sw); }
      if (P.rock && P.oneSide) { const cr = Math.cos(P.rock), sr = Math.sin(P.rock); X2.copy(X).multiplyScalar(cr).addScaledVector(Y, sr); Y2.copy(Y).multiplyScalar(cr).addScaledVector(X, -sr);
        O.addScaledVector(X, P.cx).addScaledVector(Y, P.py).addScaledVector(X2, -P.cx).addScaledVector(Y2, -P.py); X.copy(X2); Y.copy(Y2); }
      m.matrix.makeBasis(X, Y, Zv).setPosition(O); m.matrixWorldNeedsUpdate = true;
      if (P.def.live) { m.visible = P.b < 1.05; m.material.depthTest = main.x < .93; }
    });
  }

  // ---------- the camera: it frames the shut book, travels to the spread as it opens, then holds ----------
  const C0 = new THREE.Vector3(...VW.C0), T0 = new THREE.Vector3(...VW.T0), C1 = new THREE.Vector3(...VW.C1), T1 = new THREE.Vector3(...VW.T1);
  const cpos = new THREE.Vector3(), ctgt = new THREE.Vector3(), lean = { x: 0, y: 0, tx: 0, ty: 0 };
  function placeCamera(open) { const e = sstep(0, 1, open); cpos.lerpVectors(C0, C1, e); ctgt.lerpVectors(T0, T1, e); camera.position.copy(cpos); camera.position.x += lean.x * .55 * e; camera.position.y += lean.y * .22 * e; camera.lookAt(ctgt); }

  // ---------- the frame ----------
  let raf = 0, last = 0, active = true, pending = null, wantOpen = false, lastShadow = 0, hoverAt = null, landed = false, touched = 0, nextIdle = 0, builtFor = null;
  const drag = { id: null, x: 0, x0: 0, cover: false, moved: 0, lastX: 0, lastT: 0, vx: 0 };
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now;
    if (pending && main.x < .03 && !job) { const p = pending; pending = null; build(p.place, p.light); main.target = wantOpen ? 1 : 0; settled = false; }
    if (job) { const r = job.it.next(); if (r.done) { const d = job.done; job = null; builtFor = cur.place; if (d) d(); } }
    else if (uploads) {
      for (let n = 0; n < 4 && uploads.length; n++) renderer.initTexture(uploads.pop());
      if (!uploads.length) { uploads = null;
        if (compiled) holding = false;
        else if (!compiling) { compiling = true; const fin = () => { compiled = true; compiling = false; holding = false; };
          try { renderer.compileAsync(scene, camera).then(fin, fin); } catch (e) { fin(); } } }
    }
    if (!holding && !job && queued) { const q = queued; queued = null; api.setScene(q.place, q.light); }
    if (!holding && builtFor) { const b = builtFor; builtFor = null; if (cfg.onBuilt) cfg.onBuilt(b); }
    if (!holding && onReady) { const f = onReady; onReady = null; renderer.shadowMap.needsUpdate = true; f(); }
    const goal = pending || (holding && main.x < .2) ? 0 : Math.max(main.target, peek);
    if (reduce.matches) { main.x = goal; main.v = 0; }
    else if (!drag.cover) {                      // the first opening takes its time; turning to another place is quick
      const k = pending ? 130 : turning ? 62 : 30, c = pending ? 23 : turning ? 12.6 : 8.6;
      main.v += ((goal - main.x) * k - main.v * c) * dt; main.x += main.v * dt; }
    main.x = clamp(main.x, 0, 1.03);
    const beta = (1 - main.x) * HALF;
    right.rotation.z = 2 * beta; frameG.rotation.z = beta;
    let moving = Math.abs(main.v) > .002 || drag.cover;
    pieces.forEach(P => {
      if (reduce.matches) { P.b = beta; P.bend = 0; P.hop = 0; }
      else {
        const far = clamp((Z_FACADE + .3 - P.z) / (Z_FACADE + .3 - Z_SKY), 0, 1);   // the back of the scene is the last to arrive
        P.bv += ((beta - P.b) * P.def.k * 1.6 * (1.12 - .5 * far) - P.bv * 7.5) * dt; P.b = clamp(P.b + P.bv * dt, -.5, HALF);
        P.bendV += (-P.bend * P.def.k * 2.4 - P.bendV * 5.2) * dt; P.bend = clamp(P.bend + P.bendV * dt, -.9, .9);
        if (P.hop > 0 || P.hopV > 0) { P.hopV -= 9.5 * dt; P.hop = Math.max(0, P.hop + P.hopV * dt); if (!P.hop) P.hopV = 0; }
        if (P.gustAt && clock >= P.gustAt) { P.gustAt = 0; P.bendV += -P.gustPow * P.def.amp * 2.2; }
        if (P.rock || P.rockV) { P.rockV += (-P.rock * 70 - P.rockV * 4.2) * dt; P.rock += P.rockV * dt; if (Math.abs(P.rock) < .0004 && Math.abs(P.rockV) < .004) P.rock = P.rockV = 0; }
      }
      if (P.flapMat) { P.flap = Math.max(0, P.flap - dt / .36); P.flapMat.opacity = P.flap > 0 ? Math.min(1, Math.sin(PI * P.flap) * 1.6) : 0; if (P.flap > 0) moving = true; }
      if (P.glowMat) { P.glow = Math.max(0, P.glow - dt / 2.6); P.glowMat.opacity = P.glow * P.glow; }
      if (Math.abs(P.bv) > .003 || Math.abs(P.bendV) > .003 || Math.abs(P.bend) > .002 || P.hop > 0 || Math.abs(beta - P.b) > .001 || P.rock) moving = true;
      pose(P, beta);
    });
    if (applyLight(dt)) moving = true;
    // the spread lands: every piece shivers once, the way card does when a heavy page comes down
    if (!landed && main.x > .975 && main.v > .25 && main.target > .5) { landed = true; const hit = Math.min(1.4, main.v);
      if (!reduce.matches) pieces.forEach(P => { P.bendV += (Math.random() - .5) * P.def.amp * 5 * hit; }); }
    if (main.x < .5) landed = false;
    // left alone, now and then a small thing happens: a breeze through the clouds, a prop settling, the machine blinking
    if (settled && !reduce.matches && clock - touched > 6 && clock > nextIdle) {
      nextIdle = clock + 8 + Math.random() * 7;
      const kinds = ['breeze']; if (pieces.some(P => P.def.toy === 'rock')) kinds.push('settle'); if (pieces.some(P => P.glowMat)) kinds.push('blink');
      const what = kinds[Math.floor(Math.random() * kinds.length)], dir = Math.random() < .5 ? -1 : 1;
      if (what === 'breeze') pieces.forEach(P => { if (P.def.kind === 'cloud') { P.gustAt = clock + (dir > 0 ? P.cx + 2 : 2 - P.cx) * .22 + .01; P.gustPow = dir * .5; } });
      else if (what === 'settle') { const c = pieces.filter(P => P.def.toy === 'rock'), P = c[Math.floor(Math.random() * c.length)]; P.bendV += -P.def.amp * 1.6; }
      else { const P = pieces.find(q => q.glowMat); P.glow = .85; }
    }
    const isOpen = main.x > .985 && Math.abs(main.v) < .04;
    if (isOpen && !settled) { settled = true; turning = false; nextIdle = clock + 6; sigStart = clock + .35; el.setAttribute('aria-label', say('open')); if (cfg.onOpen) cfg.onOpen(); }
    if (main.x < .6 && settled) { settled = false; if (cfg.onShut) cfg.onShut(); el.setAttribute('aria-label', say('shut')); }
    if (sigStart != null && clock - sigStart > 17.2 && settled) sigStart = clock + .5;
    clock += dt;
    if (main.x > .5 && now - lastPeople > 14 && !reduce.matches) { lastPeople = now; drawPeople(); }
    if (hoverAt && settled) { const e = hoverAt; hoverAt = null; hover(e); }
    if (moving || now - lastShadow > 50) { renderer.shadowMap.needsUpdate = true; lastShadow = now; }
    if (reduce.matches) lean.x = lean.y = 0; else { lean.x += (lean.tx - lean.x) * Math.min(1, dt * 8); lean.y += (lean.ty - lean.y) * Math.min(1, dt * 8); }
    placeCamera(main.x);
    if (compiled) renderer.render(scene, camera);
  }

  // ---------- hands ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e) {
    const rc = el.getBoundingClientRect(); ptr.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height * 2 - 1));
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(frameG.children.filter(m => m.visible && m.userData.top), false);
    for (const h of hits) { const P = h.object.userData.piece, ud = h.object.userData, u = ud.u0 + (ud.u1 - ud.u0) * h.uv.x;
      const r = P.def.r, c = P.def.c || r, uu = ((c.x0 + u * (c.x1 - c.x0)) - r.x0) / (r.x1 - r.x0);
      if (!P.def.hit || P.def.hit(P.def.live ? u : uu, h.uv.y)) return P; }
    return null;
  }
  function flick(P, power) { if (reduce.matches) return; P.bendV += -power * P.def.amp * (4 + Math.random() * 2); }
  let hoverP = null, lastMove = { x: 0, y: 0, t: 0 };
  el.addEventListener('pointerdown', e => {
    if (e.button || settled) return;
    el.setPointerCapture(e.pointerId);
    Object.assign(drag, { id: e.pointerId, x: e.clientX, x0: main.x, cover: false, moved: 0, lastX: e.clientX, lastT: e.timeStamp, vx: 0 });
  });
  el.addEventListener('pointermove', e => {
    const rc = el.getBoundingClientRect();
    if (e.pointerType !== 'touch') { lean.tx = clamp((e.clientX - rc.left) / rc.width * 2 - 1, -1, 1); lean.ty = clamp(1 - (e.clientY - rc.top) / rc.height * 2, -1, 1); }
    if (drag.id != null) {                      // shut, the cover follows the hand: pull it across to open
      const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx));
      if (drag.moved > 6) drag.cover = true;
      if (drag.cover) { main.x = clamp(drag.x0 + dx / (rc.width * .42), 0, 1); main.v = 0;
        const dtm = Math.max(1, e.timeStamp - drag.lastT); drag.vx = (e.clientX - drag.lastX) / dtm; drag.lastX = e.clientX; drag.lastT = e.timeStamp; }
      return;
    }
    if (!settled) { if (e.pointerType !== 'touch') peek = main.target < .1 ? .07 : 0; el.style.cursor = 'pointer'; return; }
    hoverAt = { clientX: e.clientX, clientY: e.clientY, timeStamp: e.timeStamp }; touched = clock;
  });
  function hover(e) {
    const P = pick(e), dtm = Math.max(1, e.timeStamp - lastMove.t), speed = Math.hypot(e.clientX - lastMove.x, e.clientY - lastMove.y) / dtm;
    lastMove = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (P && P !== hoverP) flick(P, clamp(.35 + speed * .5, .35, 1.3));
    const c2 = P && P.def.kind !== 'sky' ? 'pointer' : 'default'; if (el.style.cursor !== c2) el.style.cursor = c2;
    hoverP = P;
  }
  function release(e) {
    if (drag.id == null) {
      if (settled && e.type === 'pointerup') {
        touched = clock; const P = pick(e); if (!P) return;
        if (P.def.toy === 'post') { if (!reduce.matches) { P.hopV = .5; P.rockV += (Math.random() < .5 ? -1 : 1) * .4; } if (cfg.onPost) cfg.onPost(); }
        else if (P.def.kind === 'people' && !P.inside) { if (!reduce.matches && P.hop === 0) P.hopV = 2.3; }
        else if (P.def.kind === 'facade') { api.replay(); flick(P, .8); }
        else if (P.def.toy === 'light') { P.glow = 1; P.hopV = .5; P.rockV += (Math.random() < .5 ? -1 : 1) * .5; }
        else if (P.def.toy === 'rock' && P.oneSide) { P.rockV += (Math.random() < .5 ? -1 : 1) * 1.3; flick(P, .5); }
        else if (P.def.toy === 'hop') { if (P.hop === 0) P.hopV = 1.7; }
        else flick(P, 2);
      }
      return;
    }
    const wasCover = drag.cover; drag.id = null; drag.cover = false;
    if (wasCover) { const fl = Math.abs(drag.vx) > .35; wantOpen = fl ? drag.vx > 0 : main.x > .45; main.target = wantOpen ? 1 : 0; main.v = clamp(drag.vx * 2.2, -4, 4); }
    else api.open();
  }
  el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', () => { peek = 0; hoverP = null; lean.tx = lean.ty = 0; });
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !settled) { e.preventDefault(); api.open(); } else if (e.key === 'Escape') api.close(); });
  const ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = VW.fov(camera.aspect); camera.updateProjectionMatrix(); });
  ro.observe(host);

  // a new time of day: the old picture stays up for a moment and melts into the new one while the sun moves underneath
  let veil = null;
  function relight(place, light) {
    if (main.x < .5) { build(place, light); return; }
    if (!veil) { veil = document.createElement('canvas'); veil.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0'; host.appendChild(veil); }
    veil.width = el.width; veil.height = el.height; renderer.render(scene, camera); veil.getContext('2d').drawImage(el, 0, 0);
    veil.style.transition = 'none'; veil.style.opacity = '1';
    build(place, light, { sweep: true });
    onReady = () => requestAnimationFrame(() => { veil.style.transition = 'opacity ' + (reduce.matches ? 200 : 650) + 'ms cubic-bezier(.2,0,0,1)'; veil.style.opacity = '0'; });
  }
  const api = {
    open() { wantOpen = true; main.target = 1; },
    close() { wantOpen = false; main.target = 0; peek = 0; },
    replay() { sigStart = clock + .2; },
    isOpen() { return main.target > .1; },
    setScene(place, light) {
      if (job || holding) { queued = { place, light }; return; }
      if (!cur) { build(place, light); onReady = () => { if (cfg.onReady) cfg.onReady(); }; return; }
      if (cur.place === place) { if (cur.light !== light) relight(place, light); return; }
      pending = { place, light }; turning = true;
    },
    setActive(on) { if (on === active) return; active = on; if (on) { last = 0; raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); },
    postSlot() {
      const P = pieces.find(p => p.def.toy === 'post'); if (!P || !settled) return null;
      const rc = el.getBoundingClientRect(), w = P.meshes[0].matrixWorld, at = (x, y) => { O.set(x, y, 0).applyMatrix4(w).project(camera); return [rc.left + (O.x + 1) / 2 * rc.width, rc.top + (1 - O.y) / 2 * rc.height]; };
      const a = at(P.slot[0], P.slot[1]), b = at(P.slot[0] + .1, P.slot[1]);
      return { x: a[0], y: a[1], sc: Math.hypot(b[0] - a[0], b[1] - a[1]) / 10 };
    },
    posted() {
      const P = pieces.find(p => p.def.toy === 'post'); touched = clock;
      if (P) { P.flap = 1; if (!reduce.matches) { P.hopV = 1.2; P.rockV += (Math.random() < .5 ? -1 : 1) * .5; } }
      setTimeout(() => { const c = pieces.find(p => p.crew); if (c && c.hop === 0 && settled && !reduce.matches) c.hopV = 2.3; }, 240);
    },
    relabel() { el.setAttribute('aria-label', say(settled ? 'open' : 'shut')); },
    _debug: { main, lit, pieces: () => pieces, state: () => ({ job: !!job, holding, compiled, pending: !!pending, settled, active }), scene, camera }
  };
  placeCamera(0);
  raf = requestAnimationFrame(frame);
  return api;
}
