# Portfolio dittos: brief for every builder (projects #553–561)

Nine portfolio sites are rebuilt "ditto", one builder per site, at the same time. A visitor using the original and
the rebuild side by side must get the same experience: same layout, grid, type scale, colours, spacing, motion,
timing, easing, scroll behaviour, hover/cursor effects, page transitions, WebGL/shader look, loaders and phone layout.
Only the identity changes.

Root: `agents/implementation/output/portfolio-dittos/` (under `/Users/sreeshaj/Documents/Work/temp/Local_project/`).
Your site lives ONLY in `sites/<slug>/`. It is served at `http://127.0.0.1:8563/sites/<slug>/` by a server that is
already running: never start a server.

| # | slug | original |
|---|---|---|
| 553 | lottie | https://lottie-portfolio.framer.website/ |
| 554 | justine | https://justinesoulie.fr/ |
| 555 | sixg | https://www.6g-studio.com/ |
| 556 | muhraufan | https://muhraufan.com/ |
| 557 | phantom | https://www.phantom.land/ |
| 558 | haoqi | https://haoqi.design/ |
| 559 | siddhant | https://siddhantbaghel.com/ |
| 560 | digitalpanda | https://www.digitalpanda.com/ |
| 561 | propagande | https://propagande.studio/ |

## Method

Follow the ditto-site skill (`.claude/skills/ditto-site/SKILL.md`) with these overrides:
- Tools: `python3 -I .claude/skills/ditto-site/tools/X.py` and `node .claude/skills/ditto-site/tools/cdp.mjs`, run from
  `/Users/sreeshaj/Documents/Work/temp/Local_project`. `DPR=2 node .../cdp.mjs ...` captures at 2x.
- Scratch work (fetched source, reference captures, notes) goes in `sites/<slug>/_work/` (git-ignored).
- The skill's studio-dots-site layout and shell (`work/shell.*`, port 8535) do NOT apply: your page is standalone
  (`sites/<slug>/index.html` + its own js/css/assets). Multi-page sites: build the home page fully, plus the inner
  pages the home links to (e.g. one project page and about/contact) using the same template, as far as you can.
- Framer/Webflow/Next bundles: never read minified bundles. Learn layout and motion from the live DOM and computed
  styles via `cdp.mjs` `eval` steps (getComputedStyle, getBoundingClientRect, element.getAnimations(), transform
  values while scrolling), plus reference captures over time.
- Reference capture must hit every interaction: load/loader moments, hover targets (links, project cards, cursor),
  each section while scrolling (JS-smooth-scroll: `eval` scrollTo + wait), menus, page transitions, end states.

## Rules (never skip)

- Identity: the brand/person becomes **Your Studio** (a fictional studio). Write all copy yourself in the same tone
  and length. Project names, clients, awards and testimonials become invented ones. No real brand or client logos,
  no real people's names or faces, no invented real-world statistics, no prices.
- Art: never reuse their images, videos, 3D models, Lottie files, audio, logos or icons. Use code-drawn art (canvas,
  SVG, CSS, PIL), procedural shaders, public-domain works (`tools/assets.py pd`; Wikimedia/Met pre-1900, generic
  User-Agent, back off politely on 429), or local images from Z-Image Turbo via Ollama
  (`ollama run x/z-image-turbo` or the ditto-real-art skill's `local.py gen`). Z-Image runs one image at a time and is
  shared by nine builders: keep it to a few images, small batches. Keep each image's role, size and crop.
- Fonts: the same family if it is free (`tools/assets.py font`: Google Fonts, then Fontshare). Otherwise the closest
  free family, named in the README.
- Code: read their code only to learn behaviour and constants; write your own. Open-source libraries they use (GSAP,
  Lenis, three.js, etc.) may be vendored from npm/CDN into your folder.
- Files: never `rm` (move to `~/.Trash/`); never `git commit` or push (the lead reviews and commits each site);
  never touch another site's folder; stop only processes you started; never publish anything (no claude.ai
  Artifacts). Do not use subagents.
- Privacy: no personal details in any request; generic User-Agent.

## Verify (the lead reviews side by side before accepting)

1. Same step list against the original and `http://127.0.0.1:8563/sites/<slug>/`, then `pair.py REF_DIR MINE_DIR
   OUT.jpg` (directories), read the pair, fix every visible difference, repeat (expect 2–4 rounds). `ERRORS: []`.
2. Phone 390×844 step list, same pairing.
3. A 2x check (`DPR=2`) of the hero and one image-heavy section: crop real pixels, no softness.
4. Save into `sites/<slug>/check/`: `pair.jpg`, `phone.jpg`, `pair_2x.jpg`.
5. `sites/<slug>/README.md`: what the page does (interaction table: trigger → effect → timing), assets and their
   sources/licences, fonts and licences, deliberate differences.

Final report to the lead: under 150 words: files, interactions covered, verification rounds and what was fixed,
anything that still differs.
