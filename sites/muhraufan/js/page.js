/* Everything around the hero: the light menu, the language switch, the two sides (design / photography), the sticker
   pack's way in, the shipyard sticker, the notes rack, sounds, the scroll moment ("peek & land"), the marker selection,
   confetti and the film drawer. */
(function () {
  'use strict';
  var html = document.documentElement, body = document.body, reduce = window.matchMedia('(prefers-reduced-motion: reduce)'), SC = window.Scenes;
  function lang() { return html.getAttribute('data-lang') === 'ja' ? 'ja' : 'en'; }

  // ---------- sound: soft synthesized cues, never before the first touch, quieter the more often they happen ----------
  var Sound = (function () {
    var KEY = 'ys-sound', on = true, ctx = null, armed = false;
    try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
    function arm() { armed = true; }
    ['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, arm, { once: true, capture: true }); });
    function tone(f, d, g, type, f2) { if (!on || !armed) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); var t0 = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d); a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(g, t0 + .008); a.gain.exponentialRampToValueAtTime(.0001, t0 + d);
      o.connect(a).connect(ctx.destination); o.start(t0); o.stop(t0 + d + .02); } catch (e) {} }
    var CUES = { tap: [880, .06, .03, 'triangle'], hover: [1320, .04, .012, 'sine'], open: [520, .16, .05, 'sine', 780], close: [700, .14, .04, 'sine', 460], type: [1900, .02, .008, 'square'], success: [660, .4, .07, 'sine', 1320], toggle: [990, .08, .035, 'triangle'] };
    var btn = document.querySelector('.m-sound');
    function paint() { if (!btn) return; var ja = lang() === 'ja'; btn.setAttribute('aria-pressed', String(on)); btn.title = ja ? (on ? '音をオフにする' : '音をオンにする') : (on ? 'Turn sound off' : 'Turn sound on');
      btn.querySelector('.m-sound-name').textContent = ja ? '音' : 'Sound'; btn.querySelector('.m-sound-state').textContent = ja ? (on ? 'オン' : 'オフ') : (on ? 'on' : 'off'); }
    if (btn) btn.addEventListener('click', function () { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} paint(); if (on) tone.apply(null, CUES.toggle); });
    paint();
    var fine = matchMedia('(hover: hover) and (pointer: fine)');
    document.addEventListener('pointerover', function (e) { if (fine.matches && e.target.closest && e.target.closest('.pc-st, .m-logo, .vn-card, .pke')) tone.apply(null, CUES.hover); });
    document.addEventListener('input', function (e) { if (e.target.matches && e.target.matches('textarea, input')) tone.apply(null, CUES.type); });
    return { cue: function (n) { var c = CUES[n] || CUES.tap; tone.apply(null, c); }, paint: paint };
  })();
  window.SiteSound = Sound;

  // ---------- "Change the light" ----------
  (function () {
    var L = window.PCLight, btn = document.getElementById('pc-light-btn'), menu = document.getElementById('pc-light-menu'); if (!L || !btn) return;
    var LT = { en: { label: 'Change the light', greet: { morning: 'Good morning', midday: 'Good afternoon', golden: 'Golden hour', night: 'Good night' }, name: { auto: 'Auto', morning: 'Morning', midday: 'Midday', golden: 'Golden', night: 'Night' } },
      ja: { label: 'あかりを変える', greet: { morning: 'おはよう', midday: 'こんにちは', golden: '夕暮れどき', night: 'こんばんは' }, name: { auto: '自動', morning: '朝', midday: '昼', golden: '夕暮れ', night: '夜' } } };
    var STARTS = { morning: '5:00', midday: '11:00', golden: '15:30', night: '18:00' };
    function clockText(d) { return lang() === 'ja' ? d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', hour12: false }) : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
    function paintLight() { var d = new Date(), s = LT[lang()], c = L.choice();
      btn.querySelector('.pc-light-time').textContent = clockText(d); btn.querySelector('.pc-light-greet').textContent = s.greet[L.clock(d)];
      menu.querySelector('.pc-light-label').textContent = s.label;
      menu.querySelectorAll('[role="menuitemradio"]').forEach(function (it) { var k = it.dataset.light; it.querySelector('.pc-li-name').textContent = s.name[k];
        it.querySelector('.pc-li-note').textContent = k === 'auto' ? s.name[L.override() || (L.dark.matches ? 'night' : L.clock())] : STARTS[k]; it.setAttribute('aria-checked', String(k === c)); }); }
    function relight(c) { var go = function () { if (c === undefined) L.apply(); else L.set(c); paintLight(); };
      var before = html.getAttribute('data-tod'), after = L.resolve(c), warm = (before === 'golden' && after === 'night') || (before === 'night' && after === 'golden');
      if (before === after || reduce.matches || !document.startViewTransition) { go(); return; }
      html.classList.add('pc-vt'); if (warm) html.classList.add('pc-vt-warm');
      var vt = document.startViewTransition(go); vt.finished.finally(function () { html.classList.remove('pc-vt', 'pc-vt-warm'); }); }
    var items = [].slice.call(menu.querySelectorAll('[role="menuitemradio"]')), menuOpen = false, hideT = 0;
    function openMenu() { if (menuOpen) return; menuOpen = true; clearTimeout(hideT); paintLight(); menu.hidden = false; menu.getBoundingClientRect(); menu.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true');
      var i = Math.max(0, items.findIndex(function (it) { return it.getAttribute('aria-checked') === 'true'; })); items[i].focus({ preventScroll: true }); document.addEventListener('pointerdown', outside, true); Sound.cue('tap'); }
    function closeMenu(refocus) { if (!menuOpen) return; menuOpen = false; menu.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); hideT = setTimeout(function () { menu.hidden = true; }, 100);
      document.removeEventListener('pointerdown', outside, true); if (refocus) btn.focus({ preventScroll: true }); }
    function outside(e) { if (!e.target.closest('.pc-light')) closeMenu(false); }
    btn.addEventListener('click', function () { menuOpen ? closeMenu(true) : openMenu(); });
    menu.addEventListener('keydown', function (e) { var i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(true); } });
    items.forEach(function (it) { it.addEventListener('click', function () { var c = it.dataset.light; closeMenu(true); Sound.cue('toggle'); setTimeout(function () { relight(c); }, reduce.matches ? 0 : 90); }); });
    paintLight();
    (function tick() { setTimeout(function () { paintLight(); if (L.choice() === 'auto' && !L.override()) relight(); tick(); }, 60000 - Date.now() % 60000 + 30); })();
    window.addEventListener('langchange', paintLight);
  })();

  // ---------- language ----------
  (function () {
    var b = document.querySelector('.m-lang-toggle'); if (!b) return;
    function paint() { b.textContent = lang() === 'ja' ? 'EN' : 'JA'; }
    b.addEventListener('click', function () { html.setAttribute('data-lang', lang() === 'ja' ? 'en' : 'ja'); try { localStorage.setItem('ys-lang', lang()); } catch (e) {} paint(); Sound.paint(); Sound.cue('toggle');
      var tw = document.querySelector('.twp-name'); if (tw) { tw.placeholder = tw.getAttribute(lang() === 'ja' ? 'data-ph-ja' : 'data-ph-en'); }
      window.dispatchEvent(new Event('langchange')); });
    paint();
  })();

  // ---------- the two sides: the avatar cards ----------
  (function () {
    var picker = document.querySelector('.m-avatar-picker'); if (!picker) return;
    var cards = [].slice.call(picker.querySelectorAll('.m-avatar-card')), panels = [].slice.call(document.querySelectorAll('[data-profile-panel]')), touch = matchMedia('(hover: none), (pointer: coarse)'), token = 0;
    function showProfile(mode, animate) {
      var next = panels.find(function (p) { return p.dataset.profilePanel === mode; }), vis = panels.find(function (p) { return !p.hidden; }), my = ++token;
      body.dataset.profile = mode; document.title = mode === 'photography' ? 'Photography — Your Studio' : 'Your Studio';
      cards.forEach(function (c) { var a = c.dataset.profile === mode; c.classList.toggle('is-active', a); c.setAttribute('aria-pressed', String(a)); });
      if (vis === next) return;
      function reveal() { if (my !== token) return; panels.forEach(function (p) { p.hidden = p !== next; p.classList.remove('is-active', 'is-leaving'); }); next.hidden = false;
        window.dispatchEvent(new CustomEvent('profilechange', { detail: { mode: mode } })); if (!animate || reduce.matches) next.classList.add('is-active'); else requestAnimationFrame(function () { if (my === token) next.classList.add('is-active'); }); }
      if (!vis || !animate || reduce.matches) { reveal(); return; }
      vis.classList.remove('is-active'); vis.classList.add('is-leaving'); setTimeout(reveal, 150);
    }
    cards.forEach(function (c) { c.addEventListener('click', function () {
      if (touch.matches && !picker.classList.contains('is-open')) { picker.classList.add('is-open'); return; }
      var mode = c.classList.contains('is-active') ? cards.find(function (o) { return o !== c; }).dataset.profile : c.dataset.profile;
      picker.classList.remove('is-open'); Sound.cue('toggle'); showProfile(mode, true); }); });
    if (new URLSearchParams(location.search).get('view') === 'photography') showProfile('photography', false); else body.dataset.profile = 'design';
  })();

  // ---------- the sticker pack: the mat floods the window and the pack flies to its place on the apps page ----------
  (function () {
    var el = document.querySelector('[data-pke]'); if (!el) return;
    var EASE = 'cubic-bezier(0.3, 0, 0.1, 1)', MS = 560, going = null;
    window.addEventListener('pageshow', function (e) { if (e.persisted && going) { going.forEach(function (n) { n.remove(); }); going = null; el.classList.remove('is-going'); } });
    el.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduce.matches || !el.animate) return;
      e.preventDefault(); if (going) return;
      var mat = el.querySelector('.pke-mat').getBoundingClientRect(), pack = el.querySelector('.pke-pack'), img = pack.querySelector('img'), W = html.clientWidth, H = innerHeight;
      var cs = getComputedStyle(pack), er = el.getBoundingClientRect(), w0 = pack.offsetWidth, x0 = er.left + pack.offsetLeft, y0 = er.top + pack.offsetTop, k0 = parseFloat(cs.scale) || 1, r0 = cs.rotate && cs.rotate !== 'none' ? cs.rotate : '-5deg';
      var pw = Math.min(400, W * .72, H * .68 / 1.46), w1 = pw * 1.4, x1 = W / 2, y1 = H * .48;
      var flood = document.createElement('div'); flood.className = 'pke-flood';
      var fly = document.createElement('div'); fly.className = 'pke-fly'; fly.style.cssText = 'left:' + x1 + 'px;top:' + y1 + 'px;width:' + w1 + 'px';
      var turn = document.createElement('div'); turn.className = 'pke-fly-turn'; var shade = document.createElement('i'); shade.className = 'pke-fly-shade';
      turn.appendChild(shade); turn.appendChild(img.cloneNode(false)); fly.appendChild(turn); body.appendChild(flood); body.appendChild(fly); going = [flood, fly]; el.classList.add('is-going');
      var px = function (n) { return n.toFixed(1) + 'px'; };
      flood.animate([{ clipPath: 'inset(' + px(mat.top) + ' ' + px(W - mat.right) + ' ' + px(H - mat.bottom) + ' ' + px(mat.left) + ' round 22px)' }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: MS, easing: EASE, fill: 'forwards' });
      turn.animate([{ rotate: r0 }, { rotate: '-5deg' }], { duration: MS, easing: EASE, fill: 'forwards' });
      shade.animate([{ opacity: .35 }, { opacity: 1 }], { duration: MS, easing: EASE, fill: 'forwards' });
      var a = fly.animate([{ transform: 'translate(' + px(x0 - x1) + ',' + px(y0 - y1) + ') scale(' + (w0 * k0 / w1).toFixed(4) + ')' }, { transform: 'none' }], { duration: MS, easing: EASE, fill: 'forwards' });
      var leave = function () { location.href = el.getAttribute('href') + '#open'; }; a.finished.then(leave, leave);
    });
  })();

  // ---------- the shipyard: the marker stroke on arrival, and the sticker you name ----------
  (function () {
    var s = document.querySelector('[data-twp]'); if (!s) return;
    if (!reduce.matches) { s.classList.add('is-armed'); var io = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) return; s.classList.add('is-seen'); io.disconnect(); }, { rootMargin: '0px 0px -25% 0px' }); io.observe(s); }
    var input = s.querySelector('.twp-name'), cta = s.querySelector('.twp-cta'), names = s.querySelectorAll('.twp-cta-name'), timer = 0, settle = 0, leftAt = 0;
    function named(on) { if (on === s.classList.contains('is-named')) return; clearTimeout(settle); s.classList.remove('is-settled');
      if (on) { if (Date.now() - leftAt > 200) { s.classList.add('is-arriving'); void cta.offsetWidth; } s.classList.add('is-named'); s.classList.remove('is-arriving'); settle = setTimeout(function () { s.classList.add('is-settled'); }, 560); }
      else { s.classList.remove('is-named'); leftAt = Date.now(); } cta.inert = !on; }
    input.addEventListener('input', function () { var t = input.value.trim(); s.classList.toggle('has-name', !!t); clearTimeout(timer); if (!t) { named(false); return; }
      names.forEach(function (b) { b.textContent = t; }); timer = setTimeout(function () { named(true); }, s.classList.contains('is-named') ? 0 : 420); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && input.value.trim()) { clearTimeout(timer); named(true); input.blur(); } });
  })();

  // ---------- notes left behind: three postcard backs and a pile ----------
  (function () {
    var root = document.querySelector('[data-notes]'); if (!root || !SC) return;
    var fan = root.querySelector('.vn-fan'), stage = root.querySelector('.vn-stage'), more = root.querySelector('.vn-more'), countEl = root.querySelector('.vn-n');
    var SIGS = ['M4 30c6-14 12-20 16-12s-6 16 2 10 10-18 16-8 2 12 10 4 8-10 14-2', 'M6 26c10 0 8-16 18-16s-4 22 6 18 8-14 14-10M30 8c2 6 8 8 14 6', 'M4 24c4-10 10-14 12-6 1 6-8 8-2 10s12-16 18-12-2 14 6 10c5-2 7-8 12-6'];
    var NOTES = [{ m: 'love the little book, I opened it four times', n: 'Ines', p: 'kiln-and-kettle', s: 0, r: '24% 62%' }, { m: 'hello from a rainy morning!', n: '', p: 'paper-lantern-books', s: 1, r: '68% 30%' }, { m: 'the post box hopped :)', n: 'Kofi', p: 'tram-stop-9', s: 2, r: '40% 80%' }];
    function paperTex() { var c = SC.canvas(220, 170), x = c.getContext('2d'), R = SC.rng(3), night = html.getAttribute('data-theme') === 'dark';
      x.fillStyle = 'rgba(0,0,0,0)'; for (var i = 0; i < 2200; i++) { x.fillStyle = R() < .5 ? (night ? 'rgba(255,230,190,.07)' : 'rgba(255,255,255,.4)') : (night ? 'rgba(0,0,0,.3)' : 'rgba(110,80,40,.08)'); x.fillRect(R() * 220, R() * 170, 1 + R(), 1 + R()); }
      return 'url(' + c.toDataURL() + ')'; }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
    function cardHTML(n, i) { var L = html.getAttribute('data-tod') || 'midday', st = SC.stamp(SC.byId[n.p] || SC.newest(), L, 96, 80);
      return '<a class="gc vn-card" href="cards/" style="--bp:' + n.r + '"><span class="gc-fit"><span class="gc-body" aria-hidden="true"><span class="gc-left"><span class="gc-msg">' + esc(n.m) + '</span>' +
        '<span class="gc-sig"><svg viewBox="0 0 60 36"><path d="' + SIGS[n.s] + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<span class="gc-from"><span class="g-lab">From</span><span class="gc-name">' + esc(n.n || 'Anonymous') + '</span></span></span><span class="gc-rule"></span><span class="gc-right"><span class="gc-mark has-stamp"><span class="g-stamp"><img src="' + st + '" alt=""></span>' +
        '<svg class="g-pm" viewBox="0 0 80 80"><circle cx="40" cy="40" r="30" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="40" cy="40" r="22" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></span>' +
        '<span class="gc-to"><span class="gc-toname">Your Studio</span></span></span></span></span></a>'; }
    function render() { var extra = []; try { extra = JSON.parse(localStorage.getItem('ys-notes') || '[]').filter(function (e) { return e.message || e.sig; }).map(function (e) { return { m: e.message, n: e.name, p: e.place, s: 0, r: '50% 50%' }; }); } catch (e) {}
      var list = extra.concat(NOTES).slice(0, 3);
      if (!root.style.getPropertyValue('--paper-sm')) { var P0 = SC.palette(SC.newest(), html.getAttribute('data-tod') || 'midday'); root.style.setProperty('--pc-paper', P0.card); root.style.setProperty('--pc-ink', P0.paperInk); root.style.setProperty('--paper-sm', paperTex()); }
      fan.querySelectorAll('.gc').forEach(function (g) { g.remove(); });
      more.insertAdjacentHTML('beforebegin', list.map(cardHTML).join(''));
      countEl.classList.remove('is-wait'); countEl.textContent = (84 + extra.length) + ' more'; stage.removeAttribute('aria-busy'); }
    // like the original, the rack arrives a beat after the page (it is fetched there); here it is painted once the page is idle
    setTimeout(function () { render(); fan.classList.add('is-in'); }, 1200);
    document.addEventListener('ys:posted', function () { setTimeout(render, 1000); });
  })();

  // ---------- confetti: a small burst where a note lands ----------
  window.Confetti = (function () {
    var c = document.getElementById('confetti-canvas'), x = c && c.getContext('2d'), parts = [], raf = 0;
    function size() { if (!c) return; var d = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * d; c.height = innerHeight * d; c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px'; x.setTransform(d, 0, 0, d, 0, 0); }
    function step() { x.clearRect(0, 0, innerWidth, innerHeight); parts = parts.filter(function (p) { return p.life > 0; });
      parts.forEach(function (p) { p.vy += .25; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 1; x.save(); x.globalAlpha = Math.min(1, p.life / 30); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-3, -1.5, 6, 3); x.restore(); });
      raf = parts.length ? requestAnimationFrame(step) : 0; }
    return { burst: function (bx, by) { if (!c || reduce.matches) return; size(); for (var i = 0; i < 36; i++) { var a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 3 + Math.random() * 5;
      parts.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 60 + Math.random() * 40, c: ['#FFC629', '#E2503A', '#2f6f73', '#2F6BFF', '#f3ece0'][i % 5] }); }
      if (!raf) raf = requestAnimationFrame(step); } };
  })();

  // ---------- peek & land: scrolling lays the card down on the desk while the intro rises and lands on a soft detent ----------
  (function () {
    var hero = document.querySelector('.pc-hero'); if (!hero) return;
    var card = hero.querySelector('.pc-card'), cap = hero.querySelector('.ls-caption'), stamps = hero.querySelector('.pc-stamps');
    var Tn = { tilt: 10, scale: .955, lift: 8, k: 520, zeta: .84, stay: .28, done: .68, ck: 900, cz: .78, cat: .62 };
    var panel = null, land = null, soft = [], snapY = 0, enabled = false, marginFor = null, FADE_PX = 200, BLUR_PX = 110, BAND = 150, FLOOR = .04, bandBottom = 0, bandH = BAND, lastMask = -1;
    var s = 0, v = 0, last = 0, raf = 0, lastBlur = -1, lastCap = -1, lastGhost = -1, cy = 0, cvel = 0, settleProg = -1, settleLift0 = 0;
    function docTop(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function clearStyles() { [card, cap, panel, stamps].forEach(function (el) { if (el) { el.style.transform = ''; el.style.opacity = ''; } }); if (stamps) { stamps.style.pointerEvents = ''; stamps.classList.remove('is-leaving'); }
      card.style.pointerEvents = ''; card.style.visibility = ''; soft.forEach(function (el) { el.style.filter = ''; el.classList.remove('peek-soft'); }); if (panel) setMask(null); }
    function measure() {
      clearStyles(); panel = document.querySelector('.m-profile-panel.is-active:not([hidden])'); land = panel && panel.firstElementChild; soft = [];
      if (!panel || !land || hero.classList.contains('is-photo')) { enabled = false; html.classList.remove('peek-on'); setMask(null); return; }
      var vh = innerHeight; if (!marginFor || marginFor.w !== innerWidth) marginFor = { w: innerWidth, m: Math.round(Math.max(64, Math.min(112, vh * .11))) };
      html.style.setProperty('--peek-land', marginFor.m + 'px'); snapY = docTop(land) - marginFor.m; enabled = snapY > 120;
      if (!enabled) { html.classList.remove('peek-on'); return; }
      bandH = innerWidth <= 600 ? 128 : BAND; bandBottom = vh - docTop(panel);
      for (var el = land; el; el = el.nextElementSibling) { var tp = docTop(el); if (tp >= vh) break; if (tp > vh - bandH - 8) { soft.push(el); el.classList.add('peek-soft'); } }
      html.classList.add('peek-on'); s = target(); v = 0; cy = liftTarget(); cvel = 0; lastBlur = lastCap = lastGhost = lastMask = -1; render();
    }
    function target() { return card.classList.contains('is-flipped') ? 0 : clamp(scrollY / snapY); }
    function liftTarget() { var p = target(); if (settleProg >= 0 && settleTo > settleFrom) return settleProg < Tn.cat ? settleLift0 : 0; return Tn.lift * (1 - clamp((p - .7) / .3)); }
    var IDLE = 110, INTENT = 48, INTENT_UP = 120, dir = 0, lastY = scrollY, idleT = 0, lastInput = 0, lastKey = 0, settleRaf = 0, settleTo = 0, settleFrom = 0, settleT0 = 0, settleDur = 0, settleY = -1;
    function cancelSettle() { settleProg = -1; if (settleRaf) { cancelAnimationFrame(settleRaf); settleRaf = 0; settleY = -1; } }
    function userInput(e) { lastInput = performance.now(); cancelSettle(); if (e && e.type === 'keydown') lastKey = lastInput; }
    function easeOut(t) { return 1 - Math.pow(1 - t, 3.2); }
    function settleStep(now) { if (!settleT0) settleT0 = now; if (settleY >= 0 && Math.abs(scrollY - settleY) > 2) { settleRaf = 0; settleY = -1; settleProg = -1; return; }
      var t = Math.min(1, (now - settleT0) / settleDur); settleProg = t; var y = Math.round(settleFrom + (settleTo - settleFrom) * easeOut(t)); settleY = y; scrollTo(0, y);
      if (t < 1) settleRaf = requestAnimationFrame(settleStep); else { settleRaf = 0; settleY = -1; settleProg = -1; } }
    function maybeSettle() { idleT = 0; if (!enabled || reduce.matches || settleRaf) return; var now = performance.now();
      if (now - lastInput < IDLE) { idleT = setTimeout(maybeSettle, IDLE); return; }
      if (card.classList.contains('is-flipped')) return; var y = scrollY; if (y <= 0 || y >= snapY - 1) return;
      var keyed = now - lastKey < 1200, to = dir > 0 ? (y >= (keyed ? 1 : INTENT) ? snapY : 0) : ((snapY - y) >= (keyed ? 1 : INTENT_UP) ? 0 : snapY);
      settleFrom = y; settleTo = to; settleT0 = 0; settleY = -1; settleDur = Math.max(240, Math.min(460, 200 + Math.abs(to - y) * .45)); settleLift0 = Tn.lift * (1 - clamp((y / snapY - .7) / .3)); settleProg = 0;
      settleRaf = requestAnimationFrame(settleStep); kick(); }
    function onScroll() { var y = scrollY; if (!settleRaf && y !== lastY) dir = y > lastY ? 1 : -1; lastY = y; if (settleRaf) return; clearTimeout(idleT); idleT = setTimeout(maybeSettle, IDLE); }
    function setMask(k) { if (!panel) return;
      if (k === null || k >= 1 || bandBottom <= 0) { if (lastMask !== 1) { panel.style.webkitMaskImage = panel.style.maskImage = ''; lastMask = 1; } return; }
      if (k === lastMask) return; lastMask = k; var top = bandBottom - bandH, stops = ['#000 0px', '#000 ' + Math.max(0, top).toFixed(1) + 'px'];
      for (var i = 1; i <= 12; i++) { var t = i / 12, e = .5 - .5 * Math.cos(Math.PI * t), a = 1 - (1 - FLOOR) * e; a = a + (1 - a) * k; stops.push('rgba(0,0,0,' + a.toFixed(3) + ') ' + (top + bandH * t).toFixed(1) + 'px'); }
      stops.push('rgba(0,0,0,' + (FLOOR + (1 - FLOOR) * k).toFixed(3) + ') 100%'); var g = 'linear-gradient(to bottom,' + stops.join(',') + ')'; panel.style.webkitMaskImage = g; panel.style.maskImage = g; }
    function render() {
      var p = target(), still = reduce.matches, e = still ? p : s, y = scrollY;
      setMask(Math.round(clamp(y / FADE_PX) * 24) / 24);
      var b = Math.round((html.getAttribute('data-theme') === 'dark' ? 0 : .75) * (1 - clamp(y / BLUR_PX)) * 4) / 4;
      if (b !== lastBlur) { lastBlur = b; soft.forEach(function (el) { el.style.filter = b > 0 ? 'blur(' + b + 'px)' : ''; }); }
      var h = clamp(e / Tn.done), o = 1 - Math.pow(clamp((h - .08) / .92), 1.35); card.style.opacity = o.toFixed(3);
      var ghost = o < .4 ? (o <= .001 ? 2 : 1) : 0; if (ghost !== lastGhost) { lastGhost = ghost; card.style.pointerEvents = ghost ? 'none' : ''; card.style.visibility = ghost === 2 ? 'hidden' : ''; }
      var co = Math.round((1 - clamp(h / .45)) * 10) / 10;
      if (co !== lastCap) { lastCap = co; cap.style.opacity = co === 1 ? '' : String(co); if (stamps) { stamps.style.opacity = co === 1 ? '' : String(co); stamps.style.pointerEvents = co < .5 ? 'none' : ''; stamps.classList.toggle('is-leaving', co < 1); } }
      if (still) { card.style.transform = ''; panel.style.transform = ''; return; }
      var hold = Tn.stay * snapY * p, hk = 1 - Math.pow(1 - h, 2), tilt = Tn.tilt * hk, sc = 1 - (1 - Tn.scale) * hk;
      card.style.transform = 'translate3d(0,' + hold.toFixed(1) + 'px,0) perspective(1100px) rotateX(' + tilt.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      panel.style.transform = Math.abs(cy) < .01 ? '' : 'translate3d(0,' + cy.toFixed(2) + 'px,0)';
    }
    function tick(now) { raf = 0; if (!enabled) return; var dt = Math.min(.032, Math.max(.001, (now - (last || now)) / 1000 || .016)); last = now; var p = target();
      if (reduce.matches) { s = p; v = 0; cy = 0; cvel = 0; }
      else { var c = 2 * Tn.zeta * Math.sqrt(Tn.k), lt = liftTarget(), cc = 2 * Tn.cz * Math.sqrt(Tn.ck); for (var i = 0; i < 2; i++) { var hh = dt / 2; v += (Tn.k * (p - s) - c * v) * hh; s += v * hh; cvel += (Tn.ck * (lt - cy) - cc * cvel) * hh; cy += cvel * hh; } }
      render(); var lt2 = liftTarget();
      if (Math.abs(p - s) < .0005 && Math.abs(v) < .002 && Math.abs(lt2 - cy) < .02 && Math.abs(cvel) < .05 && settleProg < 0) { s = p; v = 0; cy = lt2; cvel = 0; render(); last = 0; return; }
      raf = requestAnimationFrame(tick); }
    function kick() { if (enabled && !raf) { last = 0; raf = requestAnimationFrame(tick); } }
    addEventListener('scroll', function () { kick(); if (enabled) onScroll(); }, { passive: true });
    addEventListener('wheel', userInput, { passive: true }); addEventListener('keydown', userInput); addEventListener('pointerdown', userInput, { passive: true });
    addEventListener('touchstart', userInput, { passive: true });
    var rt = 0; function re() { clearTimeout(rt); rt = setTimeout(function () { measure(); kick(); }, 60); }
    addEventListener('resize', re); new MutationObserver(re).observe(html, { attributes: true, attributeFilter: ['data-tod', 'data-lang'] });
    new MutationObserver(re).observe(hero, { attributes: true, attributeFilter: ['class'] }); new MutationObserver(kick).observe(card, { attributes: true, attributeFilter: ['class'] });
    document.querySelectorAll('.m-profile-panel').forEach(function (pn) { new MutationObserver(re).observe(pn, { attributes: true, attributeFilter: ['class', 'hidden'] }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); kick(); });
    addEventListener('load', function () { measure(); kick(); }); measure();
  })();

  // ---------- Stabilo: selecting text paints a wobbly yellow marker under each line ----------
  (function () {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.id = 'stabilo-overlay'; svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<defs><filter id="stb-grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter></defs><g filter="url(#stb-grain)"></g>';
    body.appendChild(svg); html.classList.add('stabilo-ready'); var g = svg.lastChild, raf = 0;
    function paint() { raf = 0; g.textContent = ''; var sel = getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      var rects = [].slice.call(sel.getRangeAt(0).getClientRects()).filter(function (r) { return r.width > 2 && r.height > 4; }), R = SC ? SC.rng(rects.length + 7) : Math.random;
      rects.forEach(function (r) { var h = r.height * .78, y = r.top + (r.height - h) / 2 + 1, rot = (R() - .5) * .9, el = document.createElementNS(NS, 'rect');
        el.setAttribute('x', (r.left - 2).toFixed(1)); el.setAttribute('y', y.toFixed(1)); el.setAttribute('width', (r.width + 4).toFixed(1)); el.setAttribute('height', h.toFixed(1)); el.setAttribute('rx', (h * .32).toFixed(1));
        el.setAttribute('fill', '#ffe14a'); el.setAttribute('opacity', '.62'); el.setAttribute('style', 'mix-blend-mode:multiply'); el.setAttribute('transform', 'rotate(' + rot.toFixed(2) + ' ' + (r.left + r.width / 2).toFixed(1) + ' ' + (y + h / 2).toFixed(1) + ')'); g.appendChild(el); }); }
    document.addEventListener('selectionchange', function () { if (!raf) raf = requestAnimationFrame(paint); });
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  })();

  // ---------- the film drawer: a justified grid, filters, and a quiet viewer ----------
  (function () {
    var grid = document.querySelector('.m-photo-grid'); if (!grid || !window.Photos) return;
    var built = false, viewer = document.querySelector('.m-photo-viewer'), vImg = viewer.querySelector('.m-photo-viewer-image'), vCount = viewer.querySelector('.m-photo-viewer-count'), list = Photos.list(), at = 0;
    function build() { if (built) return; built = true;
      list.forEach(function (p, i) { var f = document.createElement('figure'); f.className = 'm-photo-item'; f.dataset.photoCategory = p.cat; f.style.setProperty('--photo-ratio', p.w / p.h); f.style.setProperty('--photo-basis', Math.round(p.w / p.h * 90) + 'px');
        var b = document.createElement('button'); b.type = 'button'; b.className = 'm-photo-open'; b.setAttribute('aria-label', 'Enlarge ' + p.title);
        var im = document.createElement('img'); im.alt = p.title; im.width = p.w * 100; im.height = p.h * 100; im.decoding = 'async'; b.appendChild(im); f.appendChild(b);
        var fc = document.createElement('figcaption'); fc.textContent = p.title; f.appendChild(fc); grid.appendChild(f);
        b.addEventListener('click', function () { openViewer(i); });
        (window.requestIdleCallback || setTimeout)(function () { im.src = p.thumb; }); }); }
    function openViewer(i) { at = i; vImg.src = list[i].full(); vCount.textContent = (i + 1) + ' / ' + list.length; viewer.hidden = false; requestAnimationFrame(function () { viewer.setAttribute('data-open', ''); }); document.addEventListener('keydown', key); }
    function closeViewer() { viewer.removeAttribute('data-open'); setTimeout(function () { viewer.hidden = true; }, 260); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') openViewer((at + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length); }
    viewer.querySelector('.m-photo-viewer-close').addEventListener('click', closeViewer); viewer.querySelector('.m-photo-viewer-backdrop').addEventListener('click', closeViewer); vImg.addEventListener('click', closeViewer);
    document.querySelectorAll('.m-photo-filter').forEach(function (b) { b.addEventListener('click', function () {
      document.querySelectorAll('.m-photo-filter').forEach(function (o) { o.classList.toggle('is-active', o === b); o.setAttribute('aria-pressed', String(o === b)); });
      var f = b.dataset.photoFilter, items = grid.querySelectorAll('.m-photo-item');
      items.forEach(function (it) { it.classList.add('is-filter-leaving'); });
      setTimeout(function () { items.forEach(function (it) { it.hidden = !(f === 'all' || it.dataset.photoCategory === f); }); requestAnimationFrame(function () { items.forEach(function (it) { it.classList.remove('is-filter-leaving'); }); }); }, 150); }); });
    addEventListener('profilechange', function (e) { if (e.detail.mode === 'photography') build(); });
    if (body.dataset.profile === 'photography') build();
  })();
})();
