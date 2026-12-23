/* The hero: the newest place standing up out of a pop-up book, its page tabs (stamps), the caption that speaks,
   the guest card tucked under the book's corner, the footprints that lead down to the intro, and the photography side
   (a small stack of prints you can shuffle). */
(function () {
  'use strict';
  var SC = window.Scenes, html = document.documentElement, body = document.body;
  var fig = document.getElementById('last-seen'); if (!fig || !SC) return;
  var hero = document.querySelector('.pc-hero'), card = fig.querySelector('.pc-card'), stage = fig.querySelector('.pb-stage'), front = fig.querySelector('.pc-front'), back = fig.querySelector('.pc-back');
  var cap = fig.querySelector('.ls-caption'), nav = fig.querySelector('.pc-stamps'), note = cap.querySelector('.pc-note'), noteWrap = cap.querySelector('.pc-note-wrap'), thanks = cap.querySelector('.pc-thanks');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)'), LIGHTS = SC.LIGHTS, ALL = SC.all(), S = ALL[0], showing = S.id;
  function ja() { return html.getAttribute('data-lang') === 'ja'; }
  function light() { var t = html.getAttribute('data-tod'); return LIGHTS.indexOf(t) >= 0 ? t : 'midday'; }
  var T = {
    en: { tpl: '{who} was last spotted at {place}', past: '{who} was at {place}', with: ' with ', and: ' and ', note: 'Write a note', thanks: 'Thanks for the note', wall: 'See all notes', hint: 'Drop us a postcard',
      shut: 'A pop-up book of the place Your Studio was last spotted. Press Enter to open it.', open: 'Pop-up book, open. Move over the pieces to play with them. Press Escape to close it.',
      label: 'Guest card', title: 'Thanks for dropping by! —Your Studio', message: 'Message', messagePh: 'Write us a line', signature: 'Signature', from: 'From', namePh: 'Your name', to: 'To', toName: 'Your Studio', close: 'Close', post: 'Post it', clear: 'Clear', sign: 'Sign here',
      shot: ['Last shot by ', ''], shot2: ['Shot by ', ''], shuffle: 'Shuffle', toPhoto: 'Photography', toDesign: 'Design', tl: 'Earlier sightings', all: function (n) { return 'All ' + n + ' places'; } },
    ja: { tpl: '{who}の最後の目撃情報：{place}', past: '{who}は{place}にいました', with: '（', and: '、', note: 'ひとこと残す', thanks: 'ありがとう、届きました', wall: 'みんなのひとこと', hint: 'ポストカードを送ってね',
      shut: 'ユア・スタジオを最後に見かけた場所の飛び出す絵本。Enterキーで開きます。', open: '飛び出す絵本（開いています）。', label: 'Guest card', title: '来てくれてありがとう！ —Your Studio', message: 'メッセージ', messagePh: 'ひとことどうぞ', signature: 'サイン', from: 'From', namePh: 'お名前（任意）', to: '', toName: 'ユア・スタジオ 様', close: '閉じる', post: '投函する', clear: '消す', sign: 'ここにサイン',
      shot: ['', 'が最後に撮った一枚'], shot2: ['', 'が撮った一枚'], shuffle: 'もう一枚', toPhoto: '写真', toDesign: 'デザイン', tl: 'これまでの足あと', all: function (n) { return '全' + n + 'か所'; } }
  };
  function t() { return T[ja() ? 'ja' : 'en']; }
  function place(P) { return (ja() ? P.place.ja : P.place.en).replace(/ /g, '\u00a0'); }
  function withText(P) { var w = P.with || []; if (!w.length) return ''; var s = t();
    if (ja()) return '（' + w.join('、') + 'と）';
    return s.with + (w.length === 1 ? w[0] : w.slice(0, -1).join(', ') + s.and + w[w.length - 1]); }
  function ago(iso) { var d = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
    if (ja()) { var rtf = new Intl.RelativeTimeFormat('ja', { numeric: 'auto' }); return d < 3600 ? rtf.format(-Math.max(1, Math.floor(d / 60)), 'minute') : d < 86400 ? rtf.format(-Math.floor(d / 3600), 'hour') : rtf.format(-Math.floor(d / 86400), 'day'); }
    return d < 3600 ? Math.max(1, Math.floor(d / 60)) + 'm ago' : d < 86400 ? Math.floor(d / 3600) + 'h ago' : Math.floor(d / 86400) + 'd ago'; }
  function day(iso) { return new Date(iso).toLocaleDateString(ja() ? 'ja-JP' : 'en-US', { month: ja() ? 'numeric' : 'short', day: 'numeric', timeZone: 'UTC' }); }

  // ---------- the caption ----------
  var pre = cap.querySelector('.ls-pre'), post = cap.querySelector('.ls-post'), tm = cap.querySelector('time');
  function caption() {
    var P = SC.byId[showing], s = t(), newest = showing === S.id, parts = (newest ? s.tpl : s.past).replace('{place}', place(P)).split('{who}');
    pre.textContent = parts[0]; post.textContent = (parts[1] || '') + withText(P);
    tm.textContent = newest ? ago(P.seenAt) : day(P.seenAt); tm.dateTime = P.seenAt;
    note.textContent = s.note; thanksTxt.textContent = s.thanks; wall.textContent = s.wall;
    cap.querySelector('.pc-tl').textContent = s.tl;
  }
  var thanksTxt = document.createElement('span'), wall = document.createElement('a');
  wall.className = 'pc-wall'; wall.href = 'cards/'; wall.tabIndex = -1;
  thanks.appendChild(thanksTxt); thanks.appendChild(document.createTextNode(' \u00b7 ')); thanks.appendChild(wall);
  caption();
  setInterval(caption, 60000);

  // ---------- the shut cover, at once: a flat picture mapped onto the corners the 3D cover will have ----------
  var P = SC.popup, PW = 405, PH = 651, poster = null;
  function quad(w, h, q) {                         // the CSS matrix3d that carries a w x h box onto four points (a homography)
    function adj(m) { return [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]]; }
    function mul(a, b) { var c = []; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) { var v = 0; for (var k = 0; k < 3; k++) v += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = v; } return c; }
    function mv(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
    function basis(p) { var m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1], v = mv(adj(m), [p[3][0], p[3][1], 1]); return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); }
    var m = mul(basis(q), adj(basis([[0, 0], [w, 0], [w, h], [0, h]]))); for (var i = 0; i < 9; i++) m[i] /= m[8];
    return 'matrix3d(' + [m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, m[8]].join(',') + ')';
  }
  function layout() {
    var w = stage.clientWidth, h = stage.clientHeight, cw = card.clientWidth, ch = card.clientHeight; if (!w || !h || !cw) return;
    if (poster) poster.style.transform = quad(PW, PH, P.project(P.SHUT, w, h, 0));
    var f = P.project(P.FRONT, w, h, 1), cx = f[1][0] + stage.offsetLeft, cy = f[1][1] + stage.offsetTop;
    fig.style.setProperty('--pb-foot', Math.round(cy - ch) + 'px');
    fig.style.setProperty('--pb-cx', Math.round(cx) + 'px'); fig.style.setProperty('--pb-cy', Math.round(cy) + 'px');
    fig.style.setProperty('--pb-tx', Math.round(cx - cw * .08 - cw / 2) + 'px'); fig.style.setProperty('--pb-ty', Math.round(cy - ch * .31 - ch / 2) + 'px');
  }
  function paintPoster() { try { var c = P.cover(light()); if (!poster) { poster = c; poster.className = 'pb-poster'; poster.setAttribute('aria-hidden', 'true'); poster.style.width = PW + 'px'; poster.style.height = PH + 'px'; stage.appendChild(poster); }
    else poster.getContext('2d').drawImage(c, 0, 0); } catch (e) {} layout(); }
  layout();
  (document.fonts && document.fonts.load ? document.fonts.load('700 40px "Amatic SC"') : Promise.resolve()).then(paintPoster, paintPoster);
  new ResizeObserver(layout).observe(stage);

  // ---------- the guest card, tucked under the book, and a handwritten nudge ----------
  var tuck = document.createElement('button'); tuck.type = 'button'; tuck.className = 'pb-tuck'; tuck.setAttribute('aria-label', t().note);
  tuck.addEventListener('click', function () { note.click(); }); front.appendChild(tuck);
  var hint = document.createElement('div'); hint.className = 'pb-hint'; hint.setAttribute('aria-hidden', 'true');
  hint.innerHTML = '<span></span><svg viewBox="0 0 60 46" width="60" height="46" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M50 5 C 49 21, 35 33, 11 35"/><path d="M19 27 L 10 35 L 20 41"/></svg>';
  hint.firstChild.textContent = t().hint; front.appendChild(hint);

  // ---------- the book ----------
  var book = null, inView = false, opened = false, flipT = 0, boxAt = -1e9, started = false, settledPage = false;
  function off() { fig.classList.remove('pb', 'pb-ready', 'pb-open'); stage.hidden = true; }
  try { var probe = document.createElement('canvas'); if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) off(); } catch (e) { off(); }
  function sync() {
    if (!book || !fig.classList.contains('pb-ready')) return;
    var on = inView && !document.hidden && !card.classList.contains('is-photo') && !card.classList.contains('is-flipped');
    book.setActive(on);
    if (on && !opened) { opened = true; setTimeout(function () { book.open(); }, Math.max(500, 3300 - performance.now())); }
  }
  function start() {
    if (started || !settledPage || !inView || document.hidden || !fig.classList.contains('pb')) return; started = true;
    import('./book.js').then(function (m) {
      book = m.createBook(stage, { label: function (k) { return t()[k]; },
        onPost: function () { if (!card.classList.contains('is-flipped')) { boxAt = performance.now(); note.click(); } },
        onReady: function () { fig.classList.add('pb-ready'); sync(); },
        onOpen: function () { fig.classList.add('pb-open'); setTimeout(function () { showCue(false); }, 2600); },
        onShut: function () { fig.classList.remove('pb-open'); } });
      book.setScene(showing, light()); fig._book = book;
    }, off);
  }
  function idle() { (window.requestIdleCallback || function (f) { setTimeout(f, 250); })(function () { settledPage = true; setTimeout(start, 900); }, { timeout: 1200 }); }
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
  new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; start(); sync(); }, { threshold: .12 }).observe(card);
  document.addEventListener('visibilitychange', function () { start(); sync(); });
  document.addEventListener('click', function (e) {                 // with the card out, a click anywhere else puts it back
    if (!card.classList.contains('is-flipped') || card.classList.contains('is-photo')) return;
    if (back.contains(e.target) || e.target.closest('.pc-note-wrap, .pb-tuck') || performance.now() - boxAt < 400) return;
    setOpen(false);
  });
  new MutationObserver(function (m) {
    if (m.some(function (r) { return r.attributeName === 'data-lang'; })) { tuck.setAttribute('aria-label', t().note); hint.firstChild.textContent = t().hint; caption(); strings(); hintText(); applyShot(); if (book) book.relabel(); }
    if (m.some(function (r) { return r.attributeName === 'data-tod'; })) { paintPoster(); paperStale = true; prepaint(); stampsLight(); if (book) book.setScene(showing, light()); }
  }).observe(html, { attributes: true, attributeFilter: ['data-tod', 'data-lang'] });

  // ---------- the stamps: the book's page tabs ----------
  var shown = ALL.slice(0, 7), pile = ALL.slice(7, 10), curL = light();
  function stampImg(p, L) { return '<img src="' + SC.stamp(p, L, 48, 40) + '" data-place="' + p.id + '" alt="" width="48" height="40" decoding="async">'; }
  nav.innerHTML = shown.map(function (p) { return '<a class="pc-st" href="timeline/#' + p.id + '">' + stampImg(p, curL) + '</a>'; }).join('') +
    '<a class="pc-pile" href="timeline/">' + pile.map(function (p) { return stampImg(p, curL); }).join('') + '</a>';
  var stamps = nav.querySelectorAll('.pc-st'), pileEl = nav.querySelector('.pc-pile');
  function labels() {
    stamps.forEach(function (a, i) { var p = shown[i]; a.dataset.name = ja() ? p.name.ja : p.name.en; a.dataset.date = day(p.seenAt); a.setAttribute('aria-label', a.dataset.name + ', ' + a.dataset.date); });
    pileEl.dataset.name = t().all(ALL.length); pileEl.dataset.date = ''; pileEl.setAttribute('aria-label', pileEl.dataset.name);
  }
  labels();
  function stampsLight() {
    var L = light(); if (L === curL) return; curL = L;
    nav.querySelectorAll('img[data-place]').forEach(function (im) {
      var url = SC.stamp(SC.byId[im.dataset.place], L, 48, 40);
      if (reduce.matches || !im.animate) { im.src = url; return; }
      var ghost = im.cloneNode(false); ghost.removeAttribute('data-place'); ghost.style.cssText = 'position:absolute;inset:' + (im.closest('.pc-pile') ? '0' : '3px') + ';width:calc(100% - ' + (im.closest('.pc-pile') ? 0 : 6) + 'px);height:calc(100% - ' + (im.closest('.pc-pile') ? 0 : 6) + 'px);pointer-events:none;transform:' + getComputedStyle(im).transform;
      im.after(ghost); im.src = url; ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).onfinish = function () { ghost.remove(); };
    });
  }
  // one shared label glides between the stamps
  var tt = document.createElement('div'); tt.className = 'pc-tt'; tt.setAttribute('aria-hidden', 'true'); tt.innerHTML = '<div class="pc-tt-b"></div>'; nav.appendChild(tt);
  var box = tt.firstChild, at = null, on = false, hideT = 0, PAD = 22;
  function layer(a, cls) { var s = document.createElement('span'); s.className = 'pc-tt-l' + (cls ? ' ' + cls : ''); var n = document.createElement('span'); n.textContent = a.dataset.name; s.appendChild(n);
    if (a.dataset.date) { var d = document.createElement('span'); d.className = 'pc-tt-d'; d.textContent = a.dataset.date; s.appendChild(d); } box.appendChild(s); return s; }
  function mid(a) { return a.offsetLeft + a.offsetWidth / 2; }
  function placeTT(a, w) { box.style.width = w + 'px'; tt.style.transform = 'translateX(' + Math.round(mid(a) - w / 2) + 'px)'; }
  function show(a) { box.textContent = ''; var w = layer(a).offsetWidth + PAD; tt.classList.add('no-glide'); box.style.transition = 'none'; placeTT(a, w);
    void tt.offsetWidth; box.style.transition = ''; tt.classList.remove('no-glide'); tt.classList.add('is-on'); on = true; at = a; }
  function swap(a) { var dir = mid(a) > mid(at) ? 'r' : 'l';
    box.querySelectorAll('.pc-tt-l.is-out').forEach(function (x) { x.remove(); });
    box.querySelectorAll('.pc-tt-l').forEach(function (x) { x.classList.add('is-out', dir === 'r' ? 'out-l' : 'out-r'); setTimeout(function () { x.remove(); }, 200); });
    var s = layer(a, 'from-' + dir), w = s.offsetWidth + PAD; placeTT(a, w); requestAnimationFrame(function () { requestAnimationFrame(function () { s.classList.remove('from-' + dir); }); }); at = a; }
  function go(a) { clearTimeout(hideT); if (!on) show(a); else if (a !== at) swap(a); }
  function leave() { clearTimeout(hideT); hideT = setTimeout(function () { tt.classList.remove('is-on'); on = false; at = null; }, 70); }
  var hover = matchMedia('(hover: hover) and (pointer: fine)');
  nav.querySelectorAll('.pc-st, .pc-pile').forEach(function (a) {
    a.addEventListener('mouseenter', function () { if (hover.matches) go(a); }); a.addEventListener('mouseleave', leave);
    a.addEventListener('focus', function () { if (a.matches(':focus-visible')) go(a); }); a.addEventListener('blur', leave);
  });
  function tabsMark() { stamps.forEach(function (a, i) { var onIt = shown[i].id === showing; a.classList.toggle('is-on', onIt); if (onIt) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
  nav.addEventListener('click', function (e) {
    var a = e.target.closest('.pc-st'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (fig.classList.contains('pb') && fig.classList.contains('pb-ready') && book) {
      e.preventDefault(); var p = shown[Array.prototype.indexOf.call(stamps, a)]; if (!p || p.id === showing) return;
      showing = p.id; tabsMark(); book.setScene(showing, light()); caption(); stampCredit();
    }
  });
  tabsMark();

  // ---------- the guest card ----------
  var paper = back.querySelector('.pc-paper'), sig = back.querySelector('.pc-sig canvas'), sctx = sig.getContext('2d'), msg = back.querySelector('textarea'), nameIn = back.querySelector('input'), postBtn = back.querySelector('.pc-post'), closeBtn = back.querySelector('.pc-close');
  var open = false, timers = [], persona = 'design', paperStale = true, paperKey = '';
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function strings() { var s = t(); back.querySelector('.pc-label').textContent = s.label; back.querySelector('.pc-title').textContent = s.title;
    back.querySelector('.pc-msg .pc-flabel').textContent = s.message; msg.placeholder = s.messagePh; back.querySelector('.pc-sig .pc-flabel').textContent = s.signature; back.querySelector('.pc-sig-hint').textContent = s.sign;
    back.querySelector('.pc-from .pc-flabel').textContent = s.from; nameIn.placeholder = s.namePh; back.querySelector('.pc-to').textContent = s.to; back.querySelector('.pc-to-name').textContent = s.toName;
    closeBtn.textContent = s.close; postBtn.textContent = s.post; back.querySelector('.pc-clear').textContent = s.clear; }
  function pal() { return SC.palette(SC.byId[showing], light()); }
  function box2(el) { return { width: el.offsetWidth, height: el.offsetHeight }; }
  function paintPaper() {
    var r = box2(back), dpr = Math.min(2, window.devicePixelRatio || 1); if (!r.width) return;
    paper.width = Math.round(r.width * dpr); paper.height = Math.round(r.height * dpr);
    var x = paper.getContext('2d'), w = paper.width, h = paper.height, p = pal(), R = SC.rng(5), night = light() === 'night';
    x.fillStyle = p.card; x.fillRect(0, 0, w, h);
    var g = x.createRadialGradient(w * .5, h * .45, 0, w * .5, h * .45, w * .7); g.addColorStop(0, night ? 'rgba(255,220,160,.03)' : 'rgba(255,255,255,.18)'); g.addColorStop(1, night ? 'rgba(0,0,0,.25)' : 'rgba(120,90,50,.08)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (var i = 0; i < w * h / 26; i++) { x.fillStyle = R() < .5 ? (night ? 'rgba(255,230,190,.07)' : 'rgba(255,255,255,.35)') : (night ? 'rgba(0,0,0,.28)' : 'rgba(110,80,40,.07)'); x.fillRect(R() * w, R() * h, 1 + R() * 1.6 * dpr, 1 + R() * 1.4 * dpr); }
    back.style.setProperty('--pc-paper', p.card); back.style.setProperty('--pc-ink', p.paperInk);
    sctx.strokeStyle = p.paperInk; redraw();
  }
  function paperSig() { var r = box2(back); return [persona, light(), Math.round(r.width), Math.round(r.height), showing].join('|'); }
  function prepaint() { (window.requestIdleCallback || setTimeout)(function () { var k = paperSig(); if (!paperStale && k === paperKey) return; paintPaper(); paintStamp(); paperStale = false; paperKey = k; }, { timeout: 600 }); }
  function paintStamp() {
    var c = back.querySelector('.pc-stamp canvas'), r = box2(c); if (!r.width) return; var dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    var im = new Image(); im.onload = function () { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); };
    im.src = persona === 'photography' && current ? current.thumb : SC.stamp(SC.byId[showing], light(), 96, 80);
  }
  function stampCredit() { var Pl = SC.byId[showing]; back.querySelector('.pc-credit').textContent = persona === 'photography' ? 'Photograph · Your Studio' : 'Last spotted · ' + Pl.name.en + ' · ' + Pl.area.en; paperStale = true; if (!open) prepaint(); }
  // signature pad
  var strokes = [], drawing = null;
  function sizeSig() { var r = box2(sig), dpr = Math.min(2, window.devicePixelRatio || 1); if (!r.width) return; sig.width = Math.round(r.width * dpr); sig.height = Math.round(r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0); sctx.lineWidth = 1.8; sctx.lineCap = 'round'; sctx.lineJoin = 'round'; sctx.strokeStyle = pal().paperInk; redraw(); }
  function redraw() { sctx.save(); sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, sig.width, sig.height); sctx.restore();
    strokes.forEach(function (s) { sctx.beginPath(); s.forEach(function (q, i) { i ? sctx.lineTo(q[0], q[1]) : sctx.moveTo(q[0], q[1]); }); sctx.stroke(); }); }
  function pt(e) { var r = sig.getBoundingClientRect(), k = sig.offsetWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }
  sig.addEventListener('pointerdown', function (e) { sig.setPointerCapture(e.pointerId); drawing = [pt(e)]; strokes.push(drawing); });
  sig.addEventListener('pointermove', function (e) { if (!drawing) return; drawing.push(pt(e)); redraw(); back.classList.add('has-sig'); ready(); });
  sig.addEventListener('pointerup', function () { drawing = null; });
  back.querySelector('.pc-clear').addEventListener('click', function () { strokes = []; redraw(); back.classList.remove('has-sig'); ready(); });
  function ready() { postBtn.disabled = posting || !(msg.value.trim() || nameIn.value.trim() || back.classList.contains('has-sig')); }
  msg.addEventListener('input', ready); nameIn.addEventListener('input', ready);
  back.inert = true; strings();
  // the card's slide out from under the book and back: one reversible animation
  var slide = null;
  function slideCard(out) {
    if (!back.animate || reduce.matches || card.classList.contains('is-photo') || !fig.classList.contains('pb')) return;
    if (slide && slide.playState === 'running') { slide.playbackRate = out ? 1 : -1; return; }
    var cs = getComputedStyle(card), v = function (n) { return cs.getPropertyValue(n).trim(); }, a = v('--pb-tuck'), b = v('--pb-clear'), c = v('--pb-out');
    slide = back.animate([{ transform: a, zIndex: 0, offset: 0 }, { transform: b, zIndex: 0, offset: .38 }, { transform: b, zIndex: 3, offset: .39 }, { transform: c, zIndex: 3, offset: 1 }],
      { duration: 600, easing: out ? 'cubic-bezier(0.2, 0, 0, 1)' : 'cubic-bezier(0.8, 0, 1, 0.8)' });
    if (!out) { slide.playbackRate = -1; slide.currentTime = 600; }
    slide.onfinish = slide.oncancel = function () { slide = null; };
  }
  function setOpen(v, quiet) {
    if (v === open) return; open = v; timers.forEach(clearTimeout); timers = [];
    if (!quiet && window.SiteSound) SiteSound.cue(v ? 'open' : 'close');
    if (v) back.classList.remove('is-away'); else later(function () { if (!open) back.classList.add('is-away'); }, reduce.matches ? 220 : 560);
    card.classList.toggle('is-flipped', v); note.setAttribute('aria-expanded', String(v)); back.inert = !v;
    if (!sending) slideCard(v);
    clearTimeout(flipT); flipT = setTimeout(sync, v ? 700 : 0);
    if (v) { if (paperStale || paperKey !== paperSig()) { paintPaper(); paintStamp(); paperStale = false; paperKey = paperSig(); } sizeSig(); later(function () { if (open) msg.focus({ preventScroll: true }); }, reduce.matches ? 40 : 230); document.addEventListener('keydown', onKey); }
    else { document.removeEventListener('keydown', onKey); }
  }
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); setOpen(false); } }
  note.addEventListener('pointerdown', function () { note.classList.add('is-press'); if (!reduce.matches && !open) card.animate([{ transform: 'scale(1)' }, { transform: 'scale(.985)' }], { duration: 110, easing: 'cubic-bezier(0.2, 0, 0, 1)' }); });
  note.addEventListener('pointerup', function () { note.classList.remove('is-press'); }); note.addEventListener('pointerleave', function () { note.classList.remove('is-press'); });
  note.addEventListener('click', function () { setOpen(!open); });
  closeBtn.addEventListener('click', function () { setOpen(false); });
  // posting: a postmark, then the card flies into the post box in the book and a fresh one slides out from under it
  var posting = false, sending = false, sendAnim = null;
  function freshCard() {
    var tuckT = getComputedStyle(card).getPropertyValue('--pb-tuck').trim(), under = getComputedStyle(card).getPropertyValue('--pb-under').trim();
    if (sendAnim) { sendAnim.cancel(); sendAnim = null; }
    if (!back.animate || !tuckT) { sending = false; fig.classList.remove('pb-sent'); return; }
    sendAnim = back.animate([{ transform: under, opacity: 0, offset: 0 }, { transform: under, opacity: 1, offset: .12 }, { transform: tuckT, opacity: 1, offset: 1 }], { duration: reduce.matches ? 200 : 460, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
    fig.classList.remove('pb-sent'); sendAnim.onfinish = sendAnim.oncancel = function () { sendAnim = null; sending = false; };
  }
  function sendCard(aim, land) {
    sending = true; fig.classList.add('pb-sent'); if (slide) { slide.cancel(); slide = null; }
    var r = back.getBoundingClientRect(), h = back.offsetHeight, y0 = h * .07, kf = [], N = 20;
    var done = function () { land(); setTimeout(freshCard, 420); };
    var dx = aim.x - (r.left + r.width / 2), dy = aim.y - (r.top + r.height / 2), end = Math.max(.012, 8 * aim.sc / r.width), up = Math.min(-40, dy) - r.height * .16;
    kf.push({ offset: 0, transform: 'translate(0px,' + y0.toFixed(1) + 'px) rotate(0deg) scale(1)', opacity: 1, zIndex: 3 });
    for (var i = 0; i <= N; i++) { var u = i / N, v = 1 - Math.pow(1 - u, 2), w = 1 - v, x = 2 * w * v * dx * .3 + v * v * dx, y = 2 * w * v * up + v * v * dy - 7 * w;
      var sc = end + (1.012 - end) * Math.pow(w, 1.3), rot = -5 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * w;
      kf.push({ offset: .14 + .86 * u, transform: 'translate(' + x.toFixed(1) + 'px,' + (y0 + y).toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')', opacity: u > .9 ? Math.max(0, (1 - u) / .1) : 1, zIndex: 3 }); }
    sendAnim = back.animate(kf, { duration: 640, easing: 'linear', fill: 'forwards' }); sendAnim.onfinish = done;
  }
  back.addEventListener('submit', function (e) {
    e.preventDefault(); if (postBtn.disabled || !open || posting) return; posting = true; postBtn.disabled = true;
    var entry = { name: nameIn.value.trim(), message: msg.value.trim(), sig: strokes.length ? signatureSVG() : null, place: showing, at: new Date().toISOString() };
    try { var list = JSON.parse(localStorage.getItem('ys-notes') || '[]'); list.unshift(entry); localStorage.setItem('ys-notes', JSON.stringify(list.slice(0, 40))); } catch (er) {}
    back.classList.add('is-postmarked');
    if (window.SiteSound) SiteSound.cue('success');
    later(function () {
      var aim = book && fig.classList.contains('pb-open') ? book.postSlot() : null;
      setOpen(false, true);
      if (aim) sendCard(aim, function () { book.posted(); if (window.Confetti) Confetti.burst(aim.x, aim.y); });
      document.dispatchEvent(new CustomEvent('ys:posted', { detail: entry }));
      timers.push(setTimeout(function () { noteWrap.classList.add('is-thanks'); wall.tabIndex = 0; timers.push(setTimeout(function () { noteWrap.classList.remove('is-thanks'); wall.tabIndex = -1; }, 6500)); }, 460));
      setTimeout(function () { back.classList.remove('is-postmarked', 'has-sig'); back.reset(); strokes = []; redraw(); posting = false; ready(); }, 700);
    }, 820);
  });
  function signatureSVG() { var r = box2(sig), d = strokes.map(function (s) { return 'M' + s.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L'); }).join('');
    return { w: r.width, h: r.height, d: d }; }

  // ---------- footprints: from where the crew stood, down to the intro ----------
  var steps = hero.querySelector('.pc-steps'), cueShown = false;
  var SOLE = 'M0 -6.2c1.6 0 2.5 1.4 2.5 3.2 0 1.6-.6 2.6-1 3.4-.2.5-.6.7-1.5.7s-1.3-.2-1.5-.7C-1.8 -.3-2.5-1.3-2.5-3 -2.5-4.8-1.6-6.2 0-6.2zM-1.4 2.3h2.8c.4 0 .7.3.7.7 0 1.5-.8 2.8-2.1 2.8S-2.1 4.5-2.1 3c0-.4.3-.7.7-.7z';
  function trail() {
    var hr = hero.getBoundingClientRect(), sr = card.getBoundingClientRect(), bio = document.querySelector('.m-profile-panel:not([hidden]) .m-bio'), br = bio && bio.getBoundingClientRect(), vw = html.clientWidth;
    var ox = hr.left, oy = hr.top, sx = sr.left + sr.width * (362 / 400) - ox + 6, sy = sr.top + sr.height * .96 - oy, endY = (br ? br.top - oy : hr.height) - 12, wide = vw - sr.right > 60, Pt;
    if (wide) Pt = [[sx, sy], [sx + 70, sy + 28], [sr.right - ox + 40, endY - 70], [sr.right - ox - sr.width * .14, endY]];
    else Pt = [[sx, sy], [vw - ox - 12, sy + 34], [vw - ox - 16, endY - 40], [hr.width * .64, endY]];
    function bz(u) { var v = 1 - u; return [0, 1].map(function (i) { return v * v * v * Pt[0][i] + 3 * v * v * u * Pt[1][i] + 3 * v * u * u * Pt[2][i] + u * u * u * Pt[3][i]; }); }
    var pts = [], L = 0, prev = bz(0); for (var i = 1; i <= 240; i++) { var q = bz(i / 240); L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); pts.push([L, q]); prev = q; }
    var n = Math.min(wide ? 11 : 7, Math.max(4, Math.floor(L / (wide ? 27 : 24)))), out = '', dark = html.getAttribute('data-theme') === 'dark';
    for (var k = 0; k < n; k++) { var want = (k + .6) * L / n, j = 0; while (j < pts.length - 1 && pts[j][0] < want) j++;
      var a = pts[Math.max(0, j - 2)][1], b = pts[Math.min(pts.length - 1, j + 2)][1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), side = k % 2 ? 1 : -1;
      var x = pts[j][1][0] - Math.sin(ang) * side * 5, y = pts[j][1][1] + Math.cos(ang) * side * 5, alpha = ((dark ? .42 : .46) - .12 * k / (n - 1)).toFixed(3), lastK = k === n - 1;
      out += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (ang * 180 / Math.PI + 90 + side * 5).toFixed(1) + ') scale(' + (side < 0 ? -1.3 : 1.3) + ' 1.3)">' + (lastK ? '<circle class="pc-blot" r="7" fill="currentColor"/>' : '') +
        '<path class="pc-step' + (lastK ? ' pc-step-last' : '') + '" style="--a:' + alpha + '" fill="currentColor" d="' + SOLE + '"/></g>'; }
    steps.innerHTML = out;
  }
  function showCue(instant) {
    if (cueShown || persona !== 'design') return; cueShown = true; trail();
    var list = steps.querySelectorAll('.pc-step'), gap = Math.min(125, 1150 / list.length);
    list.forEach(function (s, i) { if (instant || reduce.matches) { s.classList.add('is-in'); return; } setTimeout(function () { s.classList.add('is-in'); if (s.classList.contains('pc-step-last')) steps.classList.add('is-landed'); }, i * gap); });
  }
  window.addEventListener('scroll', function () { var u = Math.min(1, Math.max(0, window.scrollY / 90)); steps.style.opacity = u > 0 && !steps.classList.contains('is-away') ? (1 - u).toFixed(3) : ''; steps.style.transition = u > 0 ? 'none' : ''; }, { passive: true });
  window.addEventListener('resize', function () { if (cueShown) { trail(); steps.querySelectorAll('.pc-step').forEach(function (s) { s.classList.add('is-in'); }); } });

  // ---------- photography: a small stack of prints ----------
  var print = front.querySelector('.pc-print'), topFrame = print.querySelector('.pc-top'), nextFrame = print.querySelector('.pc-next'), unders = print.querySelectorAll('.pc-under');
  var shuffleBtn = cap.querySelector('.pc-shuffle'), shotTitle = cap.querySelector('.pc-shot-title'), current = null, upNext = null, bag = [], shuffled = false, personaHint = document.querySelector('.pc-persona-hint');
  function photos() { return window.Photos ? Photos.list() : []; }
  function drawP() { if (!bag.length) { bag = photos().filter(function (p) { return p !== current; }); for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), q = bag[i]; bag[i] = bag[j]; bag[j] = q; } } return bag.pop(); }
  function setImg(frame, p) { var img = frame.querySelector('img'); img.src = p.full(); img.alt = p.title; }
  function fit(frame, p) { var r = card.getBoundingClientRect(); if (!r.width || !p) return; var ar = p.w / p.h, pad = Math.round(r.width * .028), maxW = r.width * .9, maxH = r.height * .88;
    var w = Math.min(maxW, (maxH - 2 * pad) * ar + 2 * pad), h = (w - 2 * pad) / ar + 2 * pad; frame.style.width = Math.round(w) + 'px'; frame.style.padding = pad + 'px'; frame.style.setProperty('--ar', ar);
    if (frame === topFrame) unders.forEach(function (u) { u.style.setProperty('--fw', Math.round(w) + 'px'); u.style.setProperty('--fh', Math.round(h) + 'px'); }); }
  function queueNext() { upNext = drawP(); setImg(nextFrame, upNext); fit(nextFrame, upNext); }
  function ensurePhotos() { if (current || !photos().length) return; current = photos()[0]; setImg(topFrame, current); fit(topFrame, current); shotTitle.textContent = current.title; queueNext(); }
  new ResizeObserver(function () { if (current) fit(topFrame, current); if (upNext) fit(nextFrame, upNext); }).observe(card);
  var tossing = null;
  function commit() { if (!tossing) return; var tt2 = tossing; tossing = null; tt2.anims.forEach(function (a) { a.cancel(); });
    var was = topFrame; topFrame = nextFrame; nextFrame = was; topFrame.classList.replace('pc-next', 'pc-top'); nextFrame.classList.replace('pc-top', 'pc-next');
    topFrame.style.opacity = ''; nextFrame.style.opacity = ''; print.insertBefore(nextFrame, topFrame); current = tt2.p; fit(topFrame, current); queueNext(); }
  function shuffle() {
    if (persona !== 'photography' || !upNext) return; commit();
    var p = upNext, out = topFrame, inn = nextFrame, anims = [], spring = getComputedStyle(body).getPropertyValue('--spring').trim() || 'ease-out'; tossing = { p: p, anims: anims };
    swapCaption(function () { shuffled = true; shotTitle.textContent = p.title; applyShot(); }, true);
    inn.style.opacity = '1';
    anims.push(out.animate([{ transform: 'rotate(-.6deg) scale(.985)' }, { transform: 'translate(46%, -5%) rotate(13deg) scale(.97)' }], { duration: 460, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' }));
    anims.push(out.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 230, delay: 190, easing: 'ease-in', fill: 'forwards' }));
    anims.push(inn.animate([{ transform: 'translate(1.4%, 1.2%) rotate(2.4deg) scale(.975)', filter: 'brightness(.97)' }, { transform: 'rotate(-.6deg)', filter: 'none' }], { duration: 560, delay: 70, easing: spring, fill: 'backwards' }));
    var mine = tossing; Promise.all(anims.map(function (a) { return a.finished; })).then(function () { if (tossing === mine) commit(); }, function () {});
  }
  print.addEventListener('click', shuffle); shuffleBtn.addEventListener('click', shuffle);
  function applyShot() { var s = t(), sh = shuffled ? s.shot2 : s.shot; cap.querySelector('.pc-shot-pre').textContent = sh[0]; cap.querySelector('.pc-shot-post').textContent = sh[1]; shuffleBtn.textContent = s.shuffle; }
  function swapCaption(apply, animate) { if (!animate || reduce.matches) { apply(); return; } cap.classList.add('is-swapping'); setTimeout(function () { apply(); requestAnimationFrame(function () { cap.classList.remove('is-swapping'); }); }, 140); }
  function hintText() { if (personaHint) personaHint.textContent = persona === 'photography' ? t().toDesign : t().toPhoto; }
  function heroLayout(photo, animate) {
    var h0 = hero.getBoundingClientRect().height; hero.classList.remove('is-photo');
    hero.style.setProperty('--hero-top', Math.round(card.getBoundingClientRect().top - hero.getBoundingClientRect().top) + 'px');
    hero.classList.add('is-photo'); var h1 = photo ? hero.getBoundingClientRect().height : (hero.classList.remove('is-photo'), hero.getBoundingClientRect().height); hero.classList.add('is-photo');
    var done = function () { hero.classList.toggle('is-photo', photo); };
    if (!animate || reduce.matches || Math.abs(h1 - h0) < 2) { done(); return; }
    var an = hero.animate([{ height: h0 + 'px', minHeight: '0px' }, { height: h1 + 'px', minHeight: '0px' }], { duration: 380, easing: 'cubic-bezier(0.2, 0, 0, 1)' }); an.onfinish = an.oncancel = done;
  }
  function setPersona(mode, animate) {
    if (mode === persona && animate) return; persona = mode; var photo = mode === 'photography';
    if (photo) ensurePhotos();
    heroLayout(photo, animate);
    swapCaption(function () { card.classList.toggle('is-photo', photo); cap.classList.toggle('is-photo', photo); steps.classList.toggle('is-away', photo); print.tabIndex = photo ? 0 : -1; hintText(); applyShot(); stampCredit(); sync(); }, animate);
    if (open) setOpen(false);
  }
  new MutationObserver(function () { setPersona(body.dataset.profile === 'photography' ? 'photography' : 'design', true); }).observe(body, { attributes: true, attributeFilter: ['data-profile'] });
  hintText(); applyShot(); stampCredit(); prepaint();
  window.__hero = { open: function () { setOpen(true); }, close: function () { setOpen(false); }, cue: showCue, book: function () { return book; } };
})();
