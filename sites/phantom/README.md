# #557 phantom — "Your Studio" work grid (ditto of phantom.land)

Rebuild of the phantom.land home (WebGL work grid), plus a case-study template, About and Careers, with the identity
replaced: **Your Studio**, invented projects/clients/copy, locally rendered campaign art. Served at `/sites/phantom/`.

Files: `index.html` (home), `project.html?p=<slug>`, `about.html`, `careers.html`, `css/site.css` (shared chrome),
`css/pages.css`, `js/common.js` (header, sound, clocks, nav pill, cookie card, colour page transitions),
`js/grid.js` (raw WebGL2 grid + intro), `js/labels.js` (label atlases), `js/home.js` (loader, list view, filter),
`js/pages.js` (smooth wheel, reveals, particle figure, footer), `js/project.js`, `js/data.js` (generated),
`tools/art_concepts.py` + `make_ai_jobs.py` + `gen_art.py` + `compose.py` + `make_assets.py` (key visuals, atlases, art,
heroes, gallery, data.js). `_work/` = scratch (reference captures, notes, renders in `_work/art`).

## How the grid works (constants measured from the live page)
Perspective camera fov 85° at z 3.43; plane at z 1.45; 11×11 instanced 0.998 cells over a #888 plane (the gaps are the
grid lines), wrapped as a torus; label atlas 4096² (6×6), media atlas 2040² (6×6, shown at 70 % of the cell) + alpha
atlas; render target → barrel distortion `uv·(0.88 + d·r²)`, `d = −0.07·aspect`, plus vignette (offset/darkness 0.6).
Atlas 2 ("video" cells) holds key visuals that drift in the shader (slow push-in, pan, light sweep).

## Interactions
| Trigger | Effect | Timing |
|---|---|---|
| Load | loader fades in; "YOUR STUDIO® / CREATIVE TECHNOLOGY" split ±10vw with ∓20° skew (phone: ±30vh + stretch); green bar steps (26 steps) | fade .45s @0.7s; split 1s cubic-bezier(.81,-.01,0,1) +.2s; bar .6s cubic-bezier(1,.01,.22,1) |
| Loaded (≈4.4s) | loader fades; ray-marched "Y" figure depixelates 80→1 px, then fast cross-fades through 8 materials | 0.7s; 165 ms per material (ease-in-cubic) |
| Intro end | particle "Y" (4612 pts, curl noise) appears, bursts (offsets, 240° spin, flies at camera); grid fades + zooms in; header, nav, toggle, Filter ease up | .35s, .45s/.75s, grid .6s/1.1s, UI 1s cubic-bezier(.16,1,.3,1) |
| Pointer move | parallax 0.035·NDC; the cell under the pointer (picked every frame, also while dragging) gets blurred media colour ×0.7 background, label .8→1 | lerp .08 / exp τ≈196 ms, 4 fading slots |
| Drag | grid follows 1:1 (4.05/innerHeight units per px); camera pulls back 3.43→3.83 | like theirs: velocity = the last move's offset, decayed every frame by clamp(4·dt); camera lerp .18 |
| Click cell / list row | grid drops out, full-screen fill in the project's deep colour, then case-study page | grid 140 ms; fill starts at 80 ms, opacity .5s cubic-bezier(.21,.76,.21,1) (their FADE_LAYER_ENTER); navigate at 600 ms |
| Grid/List toggle | highlight slides; black list overlay; header/rows slide up with stagger; row hover fills from bottom | .7s cubic-bezier(.93,-.24,.4,1.17); .3s; .52s/.42s +32 ms; .28s |
| Filter | right panel (blur 30, rgba(0,0,0,.75)); zones/feature/region/partner re-deal the grid; button → Close | .6s; grid fade .25+.25s |
| Nav pill / Let's talk / cookie | pill hover scale, CTA → #ffffff88, Accept/Decline hover #50baa3, hides card | .3s / .2s |
| Sound [OFF/ON] | dot matrix animates; synthesised WebAudio blips on hover/click (no audio files) | — |
| Clocks | Lisbon / Sydney, live dot 08–22h else moon + 30 % | every 15 s |
| Case study | title word-mask rise, meta fade, statement line reveal, media reveal on scroll, smooth wheel (lerp .1), related work, "See all work" | 1–1.2s cubic-bezier(.16,1,.3,1) |

## Assets and licences
All art is made here, locally. No reference images, video, 3D model (their dude.glb), audio, logo or icons are used;
brands, titles and copy are invented, and no real brand logos or real people appear.

### Work-grid key visuals (third pass, 2026-12-23)
- `tools/art_concepts.py`: one campaign key visual per project (89), mixing product-in-scene photographs, packshots,
  3D characters and renders, flat illustration, posters with big set type, website / social / app mock-ups and a laptop
  in a scene, in the reference's mix, brightness and saturation. Tiles in the slots the check rows show take the same
  role as the reference tile in that slot (product on grass, type behind a product on cyan, 3D character in a forest,
  products in a sky, chrome object on black, red 3D metal type, ...) with our own subject.
- `tools/make_ai_jobs.py` writes the jobs plus a colour-layout canvas per image; `tools/gen_art.py` renders them with
  SDXL 1.0 inpainting (diffusers/stable-diffusion-xl-1.0-inpainting-0.1, CreativeML OpenRAIL++-M) from that canvas at
  strength ≈ .93, so each tile keeps its palette. Stage 2 paints the laptop scene around the code-drawn screen (mask).
  BiRefNet (MIT) cuts the subject that stands in front of the "PAPER PLANETS" type. All runs went through `heavy.py`.
- `tools/compose.py` sets all type in code (the model never draws text; macOS system fonts used only as pixels):
  stacked, corner, outline, band, script and extruded-chrome poster type, ink stamps over a packshot, website /
  social / app mock-ups, the laptop canvas, and the 16:9 case-study hero.
- `tools/make_assets.py` builds three 2040² media atlases (6×6 of 340, like theirs; atlas 2 = the "video" cells, which
  drift with a slow push-in, pan and light sweep in the shader), `assets/art/tNN.webp` (each key visual),
  `assets/hero/tNN.webp` (case-study hero in the project's colour world), `assets/gallery-NN.jpg` (About page) and
  `js/data.js`. Each project's page colour is its art's dominant hue at full saturation and low value (the reference's
  red project is #450003), with a cream title tint.

## Fonts
Helvetica Now Display (commercial) → **Inter Tight** 400/500/700/800 (Google Fonts, OFL).
ballinger-mono (Adobe, commercial) → **DM Mono** 400/500 (Google Fonts, OFL).

## Verification
`_work/steps_ref.json` / `steps_mine.json` (23 desktop shots) and `phone_*.json` (8 shots at 390×844). Third pass
(2026-12-23): 5 desktop rounds (art, drag inertia + per-frame hover so d07 lands where theirs does, click fill + grid
drop-out, project title / statement / media order), 2 phone rounds, DPR 2 run. `check/pair.jpg` = rows d03, d06, d07,
d18, d19, d20, d21, d22; `check/pair_2x.jpg` = DPR 2 real-pixel crops (grid, case-study header and hero);
`check/phone.jpg` = phone rows. Grid media brightness / saturation vs reference (d03, d06, d07): value .65/.53/.59 vs
.68/.59/.58, saturation .42/.46/.57 vs .38/.44/.53. ERRORS: [] on all runs. Previous sheets are in `_old/check_v2/`.

## Deliberate differences
- Three.js/R3F replaced by hand-written WebGL2 (same maths); mascot is a "Y" figure, not their ghost.
- Intro timing is fixed (≈4.4 s to reveal); the original's varies with network.
- 89 projects in 3 atlases like theirs, every tile a locally rendered campaign key visual (see Assets). Many of their tiles are
  video loops that cut between shots (e.g. the website and illustration tiles change between d04/d05 and d07/d14); ours are
  stills, and only the 17 atlas-2 "video" cells move (slow push-in, pan, light sweep).
- Case-study hero: three microsite screens (or the key visual on a card) over a blurred backdrop of the project's own art,
  in its colour world; theirs is a video. The header shows the client name as text, not a client logo.
- Project 25 is titled "The Map Room: Lost Cities" so the case study opened by the check's click sets a two-line title like
  theirs; the statement is left-aligned with a first-line indent like theirs.
- Grid tiles are toned to the reference grid's measured saturation and value (×.82 colour, ×.96 brightness); the art on
  the case-study pages keeps full colour.
- About keeps hero, image marquee, intro, zones, image pair, partner wordmarks, studios, team statement with particle
  figure and footer; the awards physics drop and founder point-cloud portrait are omitted. Careers is complete.
- Lenis is replaced by a small lerp wheel scroller; returning to Work in the same session skips the intro (SPA-like).
- 1 px grid-line visibility (horizontal vs vertical) is sub-pixel aliasing and can differ from the reference.

Review pass (main session): the original's grid is photographic campaign imagery, and the rebuild's code-drawn tiles looked plain next to it (with faceted shading at 2x). The grid and gallery now use locally rendered media; side-by-side and 2x checks redone.

Third pass (2026-12-23): the user found the tiles "not exact at all" (one small object on a flat colour field). Every
tile was redone as a full-frame campaign key visual (tools/art_concepts.py), the click colour and case-study page now
follow the project's own deep colour (the reference's red project is #450003 on cream type), and the drag inertia,
hover and click-fill timings were re-read from their code.
