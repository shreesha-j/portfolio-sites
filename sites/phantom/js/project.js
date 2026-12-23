// Project (case study) page: one template, filled from js/data.js by ?p=slug. Copy is written from project facts.
(() => {
  const YS = window.YS, $ = (s) => document.querySelector(s);
  const slug = new URLSearchParams(location.search).get('p');
  const p = YS.projects.find((x) => x.slug === slug) || YS.projects[0];
  const REGIONS = ['Global', 'EMEA', 'APAC', 'AMER'];
  const region = REGIONS[(p.id * 7) % 4];
  document.title = `${p.title} — Your Studio`;
  document.body.style.background = p.bg; $('#pj').style.background = p.bg; $('#pj').style.color = p.fg; // deep project colour, cream title

  // header: mascot × client wordmark
  const logo = YS.header.querySelector('.hd-logo'); logo.classList.add('with-client'); logo.querySelector('.client').textContent = p.client;

  const T = (s) => YS.split(Object.assign($(s), {}));
  $('#pjTitle').textContent = p.title; T('#pjTitle'); YS.lineStagger($('#pjTitle'), 0.1, 0.35);
  $('#pjRegion').textContent = region; $('#pjZone').textContent = p.zone;
  const f0 = p.features[0] || 'digital', verbs = { experience: 'step inside', product: 'pick up and use', communication: 'stop, look and share' };
  $('#pjStatement').textContent = `A ${f0}-first ${p.zone} that lets people ${verbs[p.zone]} the world of ${p.client}.`;
  T('#pjStatement');

  const para = [
    `${p.client} asked us for a way to make ${p.title} feel less like an announcement and more like an invitation. We started with the audience rather than the brief: who they are, where they spend their evenings, and what would make them lean in instead of scroll past.`,
    `The answer was a ${p.zone} built around play. Early prototypes were rough and fast — paper models, throwaway code, a lot of testing with real people — so the team could keep what worked and drop what didn't within days, not weeks.`,
    `Every interaction was tuned by hand. Motion, sound and timing were treated as one material, so each tap and gesture lands with weight, and nothing waits on a loading spinner longer than it has to.`,
    `Under the hood, a small custom toolset let ${p.client}'s team update content themselves. ${p.features.map((f) => f.toUpperCase() === f ? f : f).join(', ')} work shipped from one shared system, which kept every touchpoint consistent from launch day onward.`,
    `The result launched in ${p.year} across ${region === 'Global' ? 'every region at once' : region}, and became the reference point for how ${p.client} shows up when it wants to surprise people.`,
  ];
  $('#pjAbout').innerHTML = para.map((t) => `<p>${t}</p>`).join('');
  $('#pjFeats').innerHTML = [p.zone, ...p.features].map((f) => `<li><span class="pill mono">${f}</span></li>`).join('');
  $('#pjCapLab').textContent = `Chapter 2: ${p.title.split(' ').slice(-1)[0]} at night`;
  $('#pjCap').innerHTML = `<p>The second chapter moves the story indoors. Lighting shifts with the time of day, and the soundtrack thins out as people explore further, so every visit feels a little different.</p><p>We kept the controls to a single gesture, letting first-time visitors find their footing in seconds while regulars discover the shortcuts hidden around the edges.</p>`;

  // media: the project's own hero, then key visuals of the projects nearest in colour (same colour world)
  const pad = (i) => String(i).padStart(2, '0');
  const art = (i) => `assets/art/t${pad(i)}.webp`, hero = (i) => `assets/hero/t${pad(i)}.webp`;
  $('#pjHero').src = hero(p.id);
  const pool = [p.id, ...p.near];
  document.querySelectorAll('img[data-g]').forEach((im) => {
    const k = +im.dataset.g;
    const q = YS.projects[pool[k % pool.length]];
    if (im.parentNode.classList.contains('wide')) im.src = hero(p.near[k === 1 ? 0 : 1]);
    else { im.src = art(q.id); im.style.objectPosition = `50% ${q.focus * 100}%`; }
  });

  // related work: three projects from the same zone
  const rel = YS.projects.filter((x) => x.zone === p.zone && x.id !== p.id && x.atlas < 2).slice((p.id % 5), (p.id % 5) + 3);
  $('#rel').innerHTML = rel.map((r) => `<a class="rel-card" href="project.html?p=${r.slug}" data-bg="${r.bg}"><div class="media rv"><img src="${r.kind === 'poster' && r.focus === .5 ? hero(r.id) : art(r.id)}" style="object-position:50% ${r.focus * 100}%" alt=""></div><div class="cap mono"><span>${r.title}</span><span>${r.client}</span></div></a>`).join('');
  $('#rel').addEventListener('click', (e) => { const a = e.target.closest('.rel-card'); if (!a) return; e.preventDefault(); YS.go(a.getAttribute('href'), a.dataset.bg); });

  requestAnimationFrame(() => { YS.observe(); $('#pjTitle').classList.add('in'); });
})();
