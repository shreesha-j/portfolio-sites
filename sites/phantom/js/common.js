// Your Studio — shared chrome: header (sound, clocks, CTA), bottom nav pill, cookie card, page transitions.
(() => {
  const YS = (window.YS = window.YS || {});
  const page = document.body.dataset.page || 'work';
  const MARK = `<svg class="mark" viewBox="0 0 44 75" aria-label="Your Studio"><g fill="#fff">
    <path d="M16.6 70.5c-2.6 0-4.4-1.9-4.4-4.6V43.6L2.4 21.9C.9 18.6 2.3 15.4 5.1 14.2c2.7-1.2 5.6 0 6.9 2.9l8.6 18.9 8.4-18.9c1.3-2.9 4.2-4.1 6.9-2.9 2.8 1.2 4.2 4.4 2.7 7.7L28.9 43.6v22.3c0 2.7-1.9 4.6-4.5 4.6z"/>
    <circle cx="20.6" cy="7.6" r="5.2"/></g>
    <text x="34.5" y="73" font-size="7.2" font-family="Arial" font-weight="700" fill="#fff">®</text></svg>`;
  const dots = () => { let s = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) s += `<circle cx="${c * 3 + 1}" cy="${r * 3 + 1}" r="1"/>`; return s; };
  const CITIES = [['Lisbon, PT', 'Europe/Lisbon'], ['Sydney, AU', 'Australia/Sydney']];

  // ---------- header ----------
  const hd = document.createElement('header');
  hd.className = 'hd';
  hd.innerHTML = `<div class="hd-blur"></div>
    <div class="hd-logo"><a href="index.html" data-tr>${MARK}</a><svg class="x" viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="#fff" stroke-width="1.4"/></svg><span class="client"></span></div>
    <div class="snd" role="button" tabindex="0"><svg viewBox="0 0 23 8">${dots()}</svg><div class="mono">Sound [OFF]</div></div>
    <p class="hd-desc mono">Your Studio is a design-led technology agency building experiences for curious brands.</p>
    <div class="tz">${CITIES.map(() => `<div class="tz-row mono"><div class="tz-l"><svg viewBox="0 0 8 8"></svg><span></span></div><div class="tz-t"></div></div>`).join('')}</div>
    <div class="cta"><a href="careers.html#contact" data-tr>Let's talk</a></div>`;
  document.body.prepend(hd);
  YS.header = hd;

  const clock = () => {
    hd.querySelectorAll('.tz-row').forEach((row, i) => {
      const [label, tz] = CITIES[i];
      const now = new Date();
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset' }).formatToParts(now);
      const h = +parts.find((p) => p.type === 'hour').value, m = parts.find((p) => p.type === 'minute').value;
      const off = (parts.find((p) => p.type === 'timeZoneName') || { value: 'GMT' }).value.replace('GMT', 'GMT') || 'GMT';
      const live = h >= 8 && h < 22;
      row.className = 'tz-row mono ' + (live ? 'live' : 'off');
      row.querySelector('span').textContent = label;
      row.querySelector('svg').innerHTML = live ? '<circle cx="4" cy="4" r="4" fill="#fff"/>' : '<path d="M5.6 6.6A3.4 3.4 0 0 1 3.3.6a3.4 3.4 0 1 0 4.1 4.4 3.4 3.4 0 0 1-1.8 1.6z" fill="#fff"/>';
      row.querySelector('.tz-t').textContent = `${String(h).padStart(2, '0')}:${m} ${off === 'GMT' ? 'GMT+0' : off}`;
    });
  };
  clock(); setInterval(clock, 15000);

  // ---------- sound (synthesised, never their audio) ----------
  let ac = null, soundOn = false, dotT = 0;
  const snd = hd.querySelector('.snd'), circles = [...snd.querySelectorAll('circle')];
  YS.blip = (f = 660, d = 0.06, v = 0.05) => {
    if (!soundOn || !ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f; g.gain.value = v; g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
  };
  snd.addEventListener('click', () => {
    soundOn = !soundOn;
    if (soundOn && !ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    snd.querySelector('.mono').textContent = soundOn ? 'Sound [ON]' : 'Sound [OFF]';
    YS.blip(880, 0.08);
  });
  const animDots = (t) => {
    dotT = t / 1000;
    circles.forEach((c, i) => {
      const col = i % 8, row = (i / 8) | 0;
      if (!soundOn) { c.style.opacity = 0.2; return; }
      const hgt = 1.5 + 1.5 * Math.sin(dotT * 6 + col * 0.9) * Math.sin(dotT * 2.3 + col * 0.4);
      c.style.opacity = 2 - row <= hgt ? 1 : 0.2;
    });
    requestAnimationFrame(animDots);
  };
  requestAnimationFrame(animDots);

  // ---------- nav pill ----------
  const nav = document.createElement('ul');
  nav.className = 'nav';
  const items = [['Work', 'index.html', 'work'], ['About', 'about.html', 'about'], ['Careers', 'careers.html', 'careers']];
  nav.innerHTML = `<div class="hl"></div>` + items.map(([t, h, k]) => `<li><a href="${h}" data-k="${k}" data-tr>${t}</a></li>`).join('');
  document.body.appendChild(nav);
  YS.nav = nav;
  const hl = nav.querySelector('.hl');
  const setHL = (k) => {
    const i = items.findIndex((x) => x[2] === k);
    hl.style.opacity = i < 0 ? 0 : 1;
    if (i >= 0) { const w = (nav.clientWidth - 10) / 3; hl.style.translate = `${i * w}px 0`; }
  };
  setHL(page); addEventListener('resize', () => setHL(page));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => { setHL(a.dataset.k); YS.blip(520, 0.05); }));

  // ---------- cookie card ----------
  const ck = document.createElement('div');
  ck.className = 'ck' + (localStorage.getItem('ys-ck') ? ' hide' : '');
  ck.innerHTML = `<p class="mono">We use cookies to understand how our pages are used. For more info, read our <a href="#">privacy policy</a></p><button>Accept</button><button>Decline</button>`;
  ck.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { ck.classList.add('hide'); localStorage.setItem('ys-ck', '1'); }));
  document.body.appendChild(ck);

  // ---------- page transitions (colour fill, then navigate) ----------
  const tr = document.createElement('div');
  tr.className = 'tr'; document.body.appendChild(tr);
  YS.go = (href, color = '#000') => {
    tr.style.background = color; setTimeout(() => tr.classList.add('on'), 80); YS.blip(330, 0.12); // theirs starts ~80 ms after the click
    sessionStorage.setItem('ys-tr', color);
    setTimeout(() => (location.href = href), 600); // theirs: FADE_LAYER_ENTER opacity 0→1 .5s ease (.21,.76,.21,1), then the route changes
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-tr]');
    if (!a || e.metaKey || e.ctrlKey) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    e.preventDefault(); YS.go(href, '#000');
  });
  // arriving: fade the cover out
  const inc = sessionStorage.getItem('ys-tr');
  if (inc && page !== 'work') {
    sessionStorage.removeItem('ys-tr');
    tr.style.transition = 'none'; tr.style.background = inc; tr.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => { tr.style.transition = ''; tr.classList.remove('on'); }));
  }
  YS.showChrome = () => {
    hd.classList.add('on');
    [nav, ...document.querySelectorAll('.tog,.fbtn')].forEach((el) => el.classList.add('ui-in'));
    document.body.classList.remove('pre');
    setHL(page);
  };
  if (page !== 'work') YS.showChrome();
})();
