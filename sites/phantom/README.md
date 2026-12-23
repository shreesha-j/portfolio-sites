# #557 phantom — "Your Studio" work grid (ditto of phantom.land)

Rebuild of the phantom.land home (WebGL work grid), plus a case-study template, About and Careers, with the identity
replaced: **Your Studio**, invented projects/clients/copy, code-drawn art. Served at `/sites/phantom/`.

Files: `index.html` (home), `project.html?p=<slug>`, `about.html`, `careers.html`, `css/site.css` (shared chrome),
`css/pages.css`, `js/common.js` (header, sound, clocks, nav pill, cookie card, colour page transitions),
`js/grid.js` (raw WebGL2 grid + intro), `js/labels.js` (label atlases), `js/home.js` (loader, list view, filter),
`js/pages.js` (smooth wheel, reveals, particle figure, footer), `js/project.js`, `js/data.js` (generated),
`tools/make_assets.py` (generates data.js, media atlases, gallery). `_work/` = scratch (reference captures, notes).

## How the grid works (constants measured from the live page)
Perspective camera fov 85° at z 3.43; plane at z 1.45; 11×11 instanced 0.998 cells over a #888 plane (the gaps are the
grid lines), wrapped as a torus; label atlas 4096² (6×6), media atlas 2040² (6×6, shown at 70 % of the cell) + alpha
atlas; render target → barrel distortion `uv·(0.88 + d·r²)`, `d = −0.07·aspect`, plus vignette (offset/darkness 0.6).
Atlas 2 ("video" cells) are animated procedural shaders.

## Interactions
| Trigger | Effect | Timing |
|---|---|---|
| Load | loader fades in; "YOUR STUDIO® / CREATIVE TECHNOLOGY" split ±10vw with ∓20° skew (phone: ±30vh + stretch); green bar steps (26 steps) | fade .45s @0.7s; split 1s cubic-bezier(.81,-.01,0,1) +.2s; bar .6s cubic-bezier(1,.01,.22,1) |
| Loaded (≈4.4s) | loader fades; ray-marched "Y" figure depixelates 80→1 px, then fast cross-fades through 8 materials | 0.7s; 165 ms per material (ease-in-cubic) |
| Intro end | particle "Y" (4612 pts, curl noise) appears, bursts (offsets, 240° spin, flies at camera); grid fades + zooms in; header, nav, toggle, Filter ease up | .35s, .45s/.75s, grid .6s/1.1s, UI 1s cubic-bezier(.16,1,.3,1) |
| Pointer move | parallax 0.035·NDC; hovered cell gets blurred media colour ×0.7 background, label .8→1 | lerp .08 / exp τ≈196 ms, 4 fading slots |
| Drag | grid follows 1:1 (4.05/innerHeight units per px); camera pulls back 3.43→3.83 | inertia ×0.928/frame; camera lerp .18 |
| Click cell / list row | full-screen project colour fill, then case-study page | .3s, navigate at 380 ms |
| Grid/List toggle | highlight slides; black list overlay; header/rows slide up with stagger; row hover fills from bottom | .7s cubic-bezier(.93,-.24,.4,1.17); .3s; .52s/.42s +32 ms; .28s |
| Filter | right panel (blur 30, rgba(0,0,0,.75)); zones/feature/region/partner re-deal the grid; button → Close | .6s; grid fade .25+.25s |
| Nav pill / Let's talk / cookie | pill hover scale, CTA → #ffffff88, Accept/Decline hover #50baa3, hides card | .3s / .2s |
| Sound [OFF/ON] | dot matrix animates; synthesised WebAudio blips on hover/click (no audio files) | — |
| Clocks | Lisbon / Sydney, live dot 08–22h else moon + 30 % | every 15 s |
| Case study | title word-mask rise, meta fade, statement line reveal, media reveal on scroll, smooth wheel (lerp .1), related work, "See all work" | 1–1.2s cubic-bezier(.16,1,.3,1) |

## Assets and licences
All art is generated here: `tools/make_assets.py` (numpy/PIL: inflated shaded objects, posters with macOS system fonts
used only as pixels, UI mockups, landscapes, patterns, abstract fields), procedural GLSL (video cells, ray-marched intro
figure), canvas-drawn label atlases and invented client wordmarks, points sampled from the figure SDF. No reference
images, video, 3D model (their dude.glb), audio, logo or icons are used. Copy is original.

### Rendered media (main-session review pass)
- `tools/make_ai_jobs.py` writes the jobs: prompts, seeds and the palette colour for each tile and gallery image.
- The ditto-real-art skill's `tools/sdxl_gen.py` renders them locally with SDXL 1.0 inpainting (OpenRAIL++-M). Products, characters and abstract scenes start from the palette colour at strength 0.9 so the backdrops stay vivid.
- Cut-out tiles are matted with BiRefNet (`local.py cut`).
- `make_assets.py` uses `_work/ai/*.png` when present and falls back to its code-drawn art otherwise.
- Posters keep their code-set title over a photographic key visual.
- All people in the images are invented. No brands or logos.

## Fonts
Helvetica Now Display (commercial) → **Inter Tight** 400/500/700/800 (Google Fonts, OFL).
ballinger-mono (Adobe, commercial) → **DM Mono** 400/500 (Google Fonts, OFL).

## Verification
`_work/steps_ref.json` / `steps_mine.json` (23 desktop shots) and `phone_*.json` (8 shots at 390×844); sheets in
`check/pair.jpg`, `check/phone.jpg`; `check/pair_2x.jpg` = DPR 2 real-pixel crops (grid, case-study header). 3 desktop
rounds, 1 phone round. ERRORS: [] on all pages.

## Deliberate differences
- Three.js/R3F replaced by hand-written WebGL2 (same maths); mascot is a "Y" figure, not their ghost.
- Intro timing is fixed (≈4.4 s to reveal); the original's varies with network.
- 89 projects in 3 atlases like theirs. Products, characters, abstract scenes, landscapes, posters and cut-outs are photographic or 3D-looking renders made locally. UI screens and patterns stay code-drawn, and "video" cells are shaders.
- About keeps hero, image marquee, intro, zones, image pair, partner wordmarks, studios, team statement with particle
  figure and footer; the awards physics drop and founder point-cloud portrait are omitted. Careers is complete.
- Lenis is replaced by a small lerp wheel scroller; returning to Work in the same session skips the intro (SPA-like).
- 1 px grid-line visibility (horizontal vs vertical) is sub-pixel aliasing and can differ from the reference.

Review pass (main session): the original's grid is photographic campaign imagery, and the rebuild's code-drawn tiles looked plain next to it (with faceted shading at 2x). The grid and gallery now use locally rendered media; side-by-side and 2x checks redone.
