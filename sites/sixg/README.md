# #555 sixg — "Your Studio", a ditto of 6g-studio.com

A white world with a faint curved grid. A young man in a puffer jacket jumps in the middle, and a spiral of project cards turns round him. Scrolling turns the spiral like a screw. About, Clients and Contact are panels over the same world, and a project opens in a lightbox.
Open `index.html` (served at `/sites/sixg/`). Routes are hashes: `#about`, `#clients`, `#contact`, `#work/<slug>`.

Files: `index.html`, `css/style.css`, `js/app.js` (boot, loader, routes, panels, input, frame loop), `js/world.js` (both WebGL canvases, camera, grid, card helix, his composite pass, lens pass, glass marks), `js/figure.js` (loads the figure, its bones, idle motion and shader looks), `js/trail.js` (the pink trail grid: cursor trail and the burn that builds him), `js/cards.js` (invented projects + canvas card art), `js/ui.js` (tweens, clocks, cursor tags, sound, brand swaps). The figure is built offline by `tools/make_figure.py` (+ `tools/figlib.py`, pose in `tools/figure_pose.json`) into `assets/figure/figure.bin/.json` (desktop, 125k vertices) and `figure-phone.bin/.json` (phones, 39k).

## Interactions

| Trigger | Effect | Timing |
|---|---|---|
| Load | Pink `#ff295e` loader. The mark (380 px wide on a 1600×900 frame) flies in from the camera, rests at the centre turning in perspective, then flies out through the camera. The pink lifts. Times run from navigation, like the original's. | in at 1.8 s, out at ≥3.38 s for 0.32 s, fade 0.5 s ease-out |
| After the loader | He is built head to feet behind a ragged front; a line of trail stamps runs down with the front, so he appears in pink pixel blocks that drip in vertical streaks. Cards fade in and pull in. UI rises (mask-rise, `--home-left` 1.9 s, `--home-right` 2.14 s). | sweep 1.8 s from nothing (1.6 s between looks), ease-out; cards 0.4 s fade + 1.0 s pull-in |
| Works, on its own | The helix (radius 3.9, four strands a quarter turn apart, each next card π/16 on and 0.6 lower, cards bent to the cylinder, area 1.3×1.625) falls at 0.5 cards/s; 0.2× under a hovered card. A few slots per round stay empty. He sways (6 bone chains), bobs and turns toward the cursor; the camera leans with it. | — |
| Wheel / touch drag (Works) | A push on the screw (`boost += clamp(dy,±120)·0.012·0.45`, settling at 1.4/s); pushes also turn the helix. The grid drifts with it. | speed follows at 5/s |
| Hover a card | No more depth fade. "View work" tag with icon. Cursor pointer. | tag 0.42 s, clip-path reveal |
| Press / click a card | The card swells (press), then the lightbox opens: blur backdrop, squash-and-blur drop-in, shots sharpen from a blur. Left half / right half show the "Previous work" / "Next work" tags and step projects. Clicking outside shows "Close". Esc and arrow keys work. Wheel scrolls the reel. | 0.55 s in, 0.3 s out |
| Drag the figure (Works) | He spins and tips (0.011 rad/px yaw, 0.004 pitch, tip ±0.5). Friction 2.2/s, then he levels and turns back to face you. | — |
| Cursor across him | The trail grid (≈240 cells across) stamps a blocky red→pink streak that pushes his picture along the motion | decay 0.83/frame |
| Filters (right, desktop) | The arrow moves to the chosen filter. The cards melt into the ground, then the new set bursts in. Phone: a glass "Featured work +" pill opens a glass panel (drop-in) with a Close button. | 0.35 s melt |
| Clients logos | 3 invented marks. One slot at a time pixelates out and the next pixelates in. | every 2.6 s, 0.64 s swap |
| About | Cards melt. He sweeps into **glass** (pink-block front) that bends the page behind him with an RGB split, so the black letters behind him break into orange/blue fringes. "YOURSTUDIO®" letters rise one by one. Wheel scrolls the bio, whose lines flow round his live silhouette. Hovering him shows "Break glass"; a click cracks the glass at that point (Voronoi shards). Taller edge blur with RGB split. | letters 1.1 s + 55 ms each |
| Clients | The ground turns pink. He sweeps back to cloth. Two columns of names on a cosine wave (amplitude ≈ 9vw, period 0.67 vh). The line nearest the centre turns black. They drift and scroll with the wheel. A "Wave / Index" switch shows the index of small columns. | ground 0.6 s; lines rise 1.1 s staggered |
| Contact | Mail and phone rise in. Three glass copies of the studio mark (extruded) float round him and bend the words behind. "Send email" / "Call the studio" tags. | `--in-2` |
| Zero gravity switch | Squash-and-stretch knob. The whole page flips through a difference layer (black world). Cards tumble and the figure tumbles. | knob 0.42 s |
| Sound | Off by default. The cursor says "Click to enable sound", and the first click turns it on. Live WebAudio wind and hum, plus a rush that follows scroll speed. The nav chip's wave follows the audio. | — |
| Nav | Live clocks for Lisbon and Tokyo. A dotted mark slides under the active link. The nav and foot sit in a difference blend against the ground colour. | 0.5 s |
| Lens | The top and bottom 12% of the WebGL frame are stretched and colour-split (post pass). There are CSS backdrop-blur bands at both edges. | — |

## Assets and licences
- **Figure**: an original young man (not a scan, not any real person) built from the **MakeHuman base mesh, its macro targets, default skeleton and weights** (github.com/makehumancommunity/makehuman, assets released under **CC0 1.0**; downloaded to `_work/mh/`, not shipped). `tools/make_figure.py` mixes the body (male, young; 50 % caucasian / 30 % asian / 20 % african targets, a little more muscle and height, a slightly larger head), poses it mid-jump with the skeleton (aim directions in `tools/figure_pose.json`, open hands), then dresses it in clothing made here: a padded jacket (offset shell that hangs over the body, oriented Gabor-noise folds, zip, hem, funnel collar), very baggy trousers with stacked ankles, a knit beret, wrap sunglasses (swept tubes + oval lenses), chunky glossy sneakers with a thick sole, a short beard and brows (vertex colours + fine hair noise in the shader). Ambient occlusion is baked per vertex. It ships as one skinned mesh with 19 bones; the bones sway with the original's chain timings. No other model, texture or scan is used.
- **Card art**: drawn at runtime on canvas (`js/cards.js`, ~45 visuals across 22 invented projects and clients). 8 photo backgrounds in `assets/art/p1–p8.jpg` were generated locally with Z-Image Turbo (`x/z-image-turbo` via Ollama; own output, no people).
- **Logo / favicon / brand marks / glass marks**: our own "Your Studio" mark (`index.html` SVG, `assets/favicon.svg`), extruded at runtime. Its strokes were thinned so the loader mark has the same black area as the original's (≈20k px at rest on 1440×900).
- **Libraries**: three.js r170 (MIT, `vendor/three.module.min.js`, `vendor/RoomEnvironment.js`, `vendor/BufferGeometryUtils.js`). No original images, video, audio, 3D, logos or code are used.

## Rebuilding the figure
1. Download the MakeHuman data into `_work/mh/` (same paths as in the repo's `makehuman/data/`): `3dobjs/base.obj`, `rigs/default.mhskel`, `rigs/default_weights.mhw`, and from `targets/macrodetails/`: `caucasian-male-young`, `asian-male-young`, `african-male-young`, `universal-male-young-maxmuscle-averageweight`, `height/male-young-averagemuscle-averageweight-maxheight`, `proportions/male-young-averagemuscle-averageweight-idealproportions` (`.target`).
2. `python3 -m venv _work/venv && _work/venv/bin/pip install numpy scipy pillow`
3. `_work/venv/bin/python -I tools/make_figure.py` (desktop) and `... tools/make_figure.py --phone` (phone LOD). A few seconds each; no model or GPU needed. Pose edits go in `tools/figure_pose.json`.

## Fonts
- The reference uses Eurostile Bold, which is commercial. Our stand-in is **Saira** (wght 500, SIL OFL, Google Fonts), the closest free match in width and squared rounds.
- The About wordmark uses **Saira Extra Condensed** 400 (SIL OFL), which matches the condensed outline letters.

## Deliberate differences
- **Identity**: the brand is Your Studio, the cities are Lisbon/Tokyo, and all copy, projects, clients, mail (`hi@yourstudio.test`) and phone (`+00 …`) are invented.
- **Figure**: a CG person built from CC0 parts instead of a photographic 3D scan. Pose, size (5.2 units, camera fov 30 at the original's distance), placement, outfit type and every look (cloth, glass, pink burn, white in zero gravity, drag to spin) follow the reference. Up close (DPR 2) he still reads as CG: the face is smooth and simple, the fabric folds are procedural and there are no pockets or seams beyond the zip; the original's photo texture and scan detail are not matched. Cards are not reflected in his sneakers or lenses.
- **Not built**: the 404 arcade mini-game and the coin easter egg in the About ® (neither is linked from the home page). The About scroll clamps at the end instead of cycling back to the hero.
- **Routing**: hash routes instead of server paths, because the folder is served statically.
- **Timing**: the loader runs on fixed times from navigation (mark in at 1.8 s, out at 3.38 s, or as soon as the page is ready if later), matched to the reference capture, not to real asset progress.

## Verification
- Same 38-step list (load, scroll, card hover/press, trail, filters, lightbox open/step/close, zero gravity, About scroll/crack, Clients wave/index, Contact tags, back to Works, sound) run on both sites; `ERRORS: []` every round.
- 2026-12-23 rework (figure, loader, burn, cards, glass), about ten capture rounds plus figure-only views: the mannequin was replaced; the camera, helix and card sizes were ported from the original's constants; the burn now runs through a trail grid in a composite pass (his picture is drawn first, then laid into the scene at his depth, so cards still pass in front of and behind him); the glass now uses the original's bend/frost/parting/reflect values and shows the coloured fringes; the loader mark keeps a constant size and turns, timed from navigation; his shaders compile in the background and everything is drawn once under the pink, so the reveal does not stall.
- Checks in `check/`: `pair.jpg` (all 38 rows, reference | ours), `pair_2x.jpg` (DPR 2 frames and 1:1 real-pixel crops of him: sharp), `phone.jpg` (390×844: loader, Works, filters panel, About glass, Clients, Contact, back). The old mannequin sheets are in `_old/check-mannequin/`.
- Timing caveat: the loader and burn rows (s01–s05, s21, s28) depend on how long each headless screenshot takes; under heavy machine load a run can be ±0.4 s off, so one of those rows may show the frame before or after.
- Speed: ≈58 fps at 1440×900 and ≈46 fps at DPR 2 in headless Chrome (his pass is scissored to his box).
