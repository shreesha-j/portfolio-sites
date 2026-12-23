// Home: loader timeline, grid/list toggle, list view, filter panel.
(() => {
  const YS = window.YS, $ = (s) => document.querySelector(s);
  const t0 = performance.now(), el = () => (performance.now() - t0) / 1000;
  const ld = $('#ld'), ldText = $('#ldText'), bar = $('#ldBar');
  const seen = sessionStorage.getItem('ys-intro');
  const REGIONS = ['Global', 'EMEA', 'APAC', 'AMER'];
  YS.projects.forEach((p) => (p.region = REGIONS[(p.id * 7) % 4]));

  // ---------------- loader ----------------
  let actual = 0, loadedAt = 0, fonts = false, shown = -1, started = false;
  YS.onProgress = (f) => (actual = f);
  YS.onLoaded = () => (loadedAt = el());
  YS.fontsReady.then(() => (fonts = true));
  const sched = (t) => (t < 0.74 ? 0 : t < 1.4 ? 3 / 26 * (t - 0.74) / 0.66 : t < 2.8 ? 3 / 26 : t < 4.0 ? 3 / 26 + (17 / 26) * (t - 2.8) / 1.2 : 20 / 26);
  const tick = () => {
    const t = el();
    if (seen) { ld.remove(); YS.startIntro(true); return; }
    if (t > 0.7) ld.classList.add('show');
    if (fonts && t > 0.74) ldText.classList.add('loaded');
    const q = Math.floor(Math.min(actual, sched(t)) * 26) / 26;
    if (q !== shown) { shown = q; bar.style.transform = `scaleX(${q})`; }
    const T0 = Math.max(4.4, loadedAt ? loadedAt + 0.2 : 99);
    if (loadedAt && t >= T0 && !started) {
      started = true; bar.style.transform = 'scaleX(1)'; ld.classList.add('out');
      setTimeout(() => ld.remove(), 600);
      YS.startIntro(false); return;
    }
    requestAnimationFrame(tick);
  };
  YS.onIntroDone = () => { YS.showChrome(); sessionStorage.setItem('ys-intro', '1'); };
  if (seen) { const wait = () => (YS.grid && loadedAt ? tick() : requestAnimationFrame(wait)); wait(); } else requestAnimationFrame(tick);

  // ---------------- list view ----------------
  const lv = $('#lv'), wrap = $('#lvWrap'), listEl = $('#lvList'), tog = $('#tog');
  let current = YS.projects.slice();
  const pills = (p) => `<span class="pill z mono">${p.zone}</span>` + p.features.map((f) => `<span class="pill mono">${f}</span>`).join('');
  const buildList = () => {
    $('#lvCount').textContent = `${current.length} projects`;
    const years = [...new Set(current.map((p) => p.year))].sort((a, b) => b - a);
    listEl.innerHTML = years.map((y) => `<div class="lv-group"><p class="lv-year">${y}</p><ul class="lv-items">${current.filter((p) => p.year === y)
      .map((p) => `<li class="lv-item" data-slug="${p.slug}"><a href="project.html?p=${p.slug}"><div class="lv-info"><h3>${p.title}</h3></div><div class="lv-meta"><div class="lv-pills">${pills(p)}</div><div class="lv-client">${p.client}</div></div></a></li>`).join('')}</ul></div>`).join('');
  };
  buildList();
  listEl.addEventListener('click', (e) => {
    const li = e.target.closest('.lv-item'); if (!li) return; e.preventDefault();
    const p = YS.projects.find((x) => x.slug === li.dataset.slug); YS.go('project.html?p=' + p.slug, p.bg);
  });
  const setView = (v) => {
    const list = v === 'list';
    tog.classList.toggle('list', list);
    tog.querySelectorAll('li').forEach((li, i) => li.classList.toggle('on', (i === 1) === list));
    YS.blip(list ? 740 : 620, 0.05);
    if (list) {
      lv.scrollTop = 0; lv.classList.add('open');
      wrap.getAnimations().forEach((a) => a.cancel());
      wrap.animate([{ transform: 'translateY(0)', opacity: 0 }, { transform: 'translateY(-100px)', opacity: 1 }], { duration: 520, delay: 300, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
      [...listEl.querySelectorAll('.lv-item')].forEach((li, i) => li.animate([{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 420, delay: 250 + Math.min(i, 30) * 32, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    } else lv.classList.remove('open');
  };
  tog.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.v)));

  // ---------------- filter ----------------
  const fbtn = $('#fbtn'), fp = $('#fpanel');
  let sel = { zone: 'all', feature: null, region: null, client: null };
  const zoneNames = [['all', 'All'], ['experience', 'Experience'], ['product', 'Product'], ['communication', 'Communication']];
  $('#fzones').innerHTML = zoneNames.map(([k, t]) => `<button data-z="${k}">${t}</button>`).join('');
  $('#ffeat').innerHTML = YS.features.map((f) => `<button class="mono" data-f="${f}">${f}</button>`).join('');
  $('#freg').innerHTML = REGIONS.map((r) => `<button class="mono" data-r="${r}">${r}</button>`).join('');
  $('#fpart').innerHTML = YS.clients.map((c) => `<button class="mono" data-c="${c.name}">${c.name}</button>`).join('');
  const apply = () => {
    fp.querySelectorAll('[data-z]').forEach((b) => b.classList.toggle('cur', b.dataset.z === sel.zone));
    fp.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('cur', b.dataset.f === sel.feature));
    fp.querySelectorAll('[data-r]').forEach((b) => b.classList.toggle('cur', b.dataset.r === sel.region));
    fp.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('cur', b.dataset.c === sel.client));
    current = YS.projects.filter((p) => (sel.zone === 'all' || p.zone === sel.zone) && (!sel.feature || p.features.includes(sel.feature)) && (!sel.region || p.region === sel.region) && (!sel.client || p.client === sel.client));
    buildList(); YS.grid.setProjects(current);
  };
  fp.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.z) sel = { zone: b.dataset.z, feature: null, region: null, client: null };
    else if (b.dataset.f) sel.feature = sel.feature === b.dataset.f ? null : b.dataset.f;
    else if (b.dataset.r) sel.region = sel.region === b.dataset.r ? null : b.dataset.r;
    else if (b.dataset.c) sel.client = sel.client === b.dataset.c ? null : b.dataset.c;
    YS.blip(980, 0.04); apply();
  });
  fp.querySelector('[data-z="all"]').classList.add('cur');
  fbtn.addEventListener('click', () => {
    const open = !fp.classList.contains('open');
    fp.classList.toggle('open', open); fbtn.classList.toggle('open', open);
    fbtn.querySelector('span').textContent = open ? 'Close' : 'Filter';
    YS.blip(open ? 500 : 420, 0.06);
  });
})();
