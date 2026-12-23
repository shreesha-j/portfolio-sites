// Inner pages (project / work / about / blog) on the home template: compact header, page body, dark footer.
(function () {
  'use strict';
  const D = window.YS, A = window.YSArt, page = document.getElementById('page'), kind = document.body.dataset.page;
  const q = new URLSearchParams(location.search);
  const roll = (t) => `<span class="roll">${[...t].map((c, i) => `<span class="ch" data-c="${c === ' ' ? '&nbsp;' : c}" style="--i:${i}">${c}</span>`).join('')}</span>`;
  const header = `<header class="header inner-header"><nav class="header__bar" style="opacity:1">
    <div class="navbar__cell"><div class="navbar-alt__links"><a class="text-navlink" href="../work/">${roll('Work')}</a><a class="text-navlink" href="../about/">${roll('About')}</a><a class="text-navlink" href="../#services">${roll('Services')}</a><a class="text-navlink" href="../blog/">${roll('Blog')}</a></div>
      <a class="header__menu text-navlink" href="../">${roll('Home')}</a></div>
    <div class="navbar__cell is-brand"><a class="inner-head" href="../" aria-label="Your Studio home"><img id="inner-head" alt=""></a></div>
    <div class="navbar__cell is-mail"><a class="text-navlink" href="../#contact">${roll('Let’s talk')}</a></div></nav></header>`;
  const footer = `<footer class="footer inner-footer"><div class="footer__cta-box" style="margin:0 auto"><div class="footer__cta-title"><div class="text-serif-p">Love your audience?</div><div class="text-serif-p">Get in touch</div></div>
    <div class="footer__cta-list"><a class="text-navlink is-light is-footer" href="mailto:hello@yourstudio.example">hello@yourstudio.example</a></div></div>
    <div class="inner-mark">YOUR STUDIO</div></footer>`;
  const thumbs = (c) => `<div class="case-thumb__previews">${A.caseArt[c.art].map((_, k) => `<a class="case-item__thumb start" href="../project/?p=${c.slug}"><div class="case-thumb--wrapper"><canvas data-art="${c.art}" data-k="${k}"></canvas></div></a>`).join('')}</div>`;
  let body = '';
  if (kind === 'project') {
    const i = Math.max(0, D.cases.findIndex((c) => c.slug === q.get('p'))); const c = D.cases[i], nx = D.cases[(i + 1) % D.cases.length];
    document.title = c.title + ' | Your Studio';
    body = `<section class="inner-hero"><div class="text-subtitle">Case study</div><h1 class="text-serif-l inner-title">${c.title}</h1>
      <div class="case-thumb__tags">${c.tags.map((t) => `<div class="text-subtitle">${t}</div>`).join('')}</div></section>
      <div class="inner-cover"><canvas data-art="${c.art}" data-k="0" data-live="1"></canvas></div>
      <section class="inner-cols"><p class="text-serif-p">${c.body}</p><div class="text-body-r"><p>We started with a week of listening: workshops, interviews and a careful audit of what already worked. From there we sketched, tested and rebuilt in short loops, keeping the team close at every step.</p><p>The result is a system that feels calm to use and easy to grow, with motion that explains rather than decorates.</p></div></section>
      <section class="inner-gallery">${thumbs(c)}</section>
      <a class="inner-next" href="../project/?p=${nx.slug}"><span class="text-subtitle">Next project</span><span class="text-serif-l">${nx.title}</span></a>`;
  } else if (kind === 'work') {
    document.title = 'Work | Your Studio';
    body = `<section class="inner-hero"><h1 class="text-serif-l inner-title">Selected work</h1></section>` + D.cases.map((c) => `<div class="case-thumb"><div class="case-thumb__info"><a class="text-serif-l case-thumb__title" href="../project/?p=${c.slug}">${c.title}</a><div class="case-thumb__meta"><div class="case-thumb__tags">${c.tags.map((t) => `<div class="text-subtitle">${t}</div>`).join('')}</div><p class="text-body-r">${c.body}</p></div></div>${thumbs(c)}</div>`).join('');
  } else if (kind === 'about') {
    document.title = 'About | Your Studio';
    body = `<section class="inner-hero"><div class="text-subtitle">About</div><h1 class="text-serif-l inner-title">A small studio with a soft spot for people.</h1></section>
      <section class="inner-cols"><p class="text-serif-p">We are designers, developers and animators who like making things that feel alive. We work in small teams, talk often and ship with care.</p><div class="text-body-r"><p>${D.team.map((t) => t[0] + ' (' + t[1] + ')').join(', ')}.</p></div></section>`;
  } else {
    document.title = 'Blog | Your Studio';
    body = `<section class="inner-hero"><h1 class="text-serif-l inner-title">Latest thoughts</h1></section><div class="blog__track">` + D.blog.map((b) => `<div class="article-row"><div class="article-row__content"><div class="text-subtitle article-row__date">${b.date}</div><div class="article-row__main"><h3 class="text-subtitle article-row__title">${b.title}</h3><p class="text-body-s article-row__blurb">${b.blurb}</p></div><div class="article-row__tags">${b.tags.map((g) => `<div class="tag-pill"><div class="text-subtitle is-light">${g}</div></div>`).join('')}</div></div><img class="article-row__preview" alt="" src="${A.blogCover(b.art, 994, 616)}"></div>`).join('') + `</div>`;
  }
  page.innerHTML = header + `<main class="inner-main">${body}</main>` + footer;
  document.querySelectorAll('canvas[data-art]').forEach((cv) => {
    const draw = A.caseArt[cv.dataset.art][+cv.dataset.k]; const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); const g = cv.getContext('2d');
    if (cv.dataset.live) { const t0 = performance.now(); (function loop(now) { draw(g, cv.width, cv.height, (now - t0) / 1000); requestAnimationFrame(loop); })(t0); } else draw(g, cv.width, cv.height, 0);
  });
  // header head: a still of the mascot from the home page if this visit came from there, else a drawn disc
  const hd = document.getElementById('inner-head'); const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d');
  g.fillStyle = '#7a27f8'; g.beginPath(); g.arc(60, 60, 60, 0, 7); g.fill(); g.fillStyle = '#f4f3f6'; g.beginPath(); g.ellipse(60, 62, 40, 37, 0, 0, 7); g.fill(); g.fillStyle = '#101018'; g.beginPath(); g.ellipse(60, 64, 33, 20, 0, 0, 7); g.fill(); g.fillStyle = '#5fe8ff'; g.fillRect(44, 58, 9, 12); g.fillRect(67, 58, 9, 12); hd.src = c.toDataURL();
})();
