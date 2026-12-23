# #554 · justine → "Your Studio" (ditto of justinesoulie.fr)

Standalone single-page app at `sites/justine/` (`index.html`, `css/app.css`, `js/*.js`, `assets/`, `fonts/`).
Served at http://127.0.0.1:8563/sites/justine/. Routes are hash-based: `#/` (home), `#/work/<slug>` (8 project pages), `#/about`.
No libraries: raw WebGL2 (`js/gl.js`) + canvas 2D art (`js/art.js`, `js/aboutScene.js`).

## What it does (interaction table)

| Trigger | Effect | Timing (measured on the original, copied) |
|---|---|---|
| Load | Zigzag "thunder" preloader (#f2f2f2 track, #ffcc8e progress, dashoffset 400→0), then fade | ≈3.7 s total, fade 350 ms |
| After preloader | 8 crumpled-paper posters fly in from the right as thin folded strips and unfold (WebGL planes, perspective) | slide 1.5 s outCubic, unfold 1.25 s outQuart |
| Settled | Work name appears letter by letter: scaleY spring (measured 50 ms curve), stagger 50 ms from the centre out; type rises + fades | 900 ms per letter, type 200–500 ms |
| Idle | Posters wave and their art animates (balloon, snow, crowd, spinning record, eyes…) | continuous, texture redraw ~30 fps |
| Mouse move | Art parallax inside the posters; snail eyes follow the cursor | smoothed |
| Hover centre poster / name | cursor pointer, thunder bar under the name scales .8→1, type +4 px, ghost title −4 px | 280 ms outQuart (230 ms out) |
| Drag (anywhere) | Carousel follows at 62 px per poster, names hide, crumple + bend grow with speed; release snaps to nearest | lerp .12/frame, names back ≈1 s later |
| Wheel | clamp(deltaY, ±120)/480 posters per event, snaps on idle (single small wheel springs back, fast wheels advance) | snap after 160 ms idle |
| Click centre poster | Side posters fold into strips and lift away; centre poster flies to the project page intro column and flattens; page fades in | fold 450 ms, flight 900 ms, page opacity .5 s |
| Project page | Horizontal smooth scroll (wheel 1:1), progress bar scaleX .05→1 in project colour, info panel parallax (translateX up to .8·w, scale .9, opacity .8), media reveal (colour block off, scale 1.2→1), image parallax, two-item parallax, "scroll to see more" chevrons | lerp .1/frame, reveal 1.4 s outExpo |
| Play button on the film slice | Rotated Modak "PLAY PLAY PLAY" badge disappears, the "film" (animated canvas) plays | 300–400 ms |
| "next" slice | Next project's poster (WebGL) + name/type + looping thunder bar; hover underline; click → that poster flies into the new page's intro slot | 900 ms |
| Logo from a project page | Intro poster visible → it flies back to the carousel centre while the others unfold; otherwise 4 peach (#ffdeb4) transition blocks wipe up and away | 900–1100 ms / 520 ms per block, 60 ms stagger |
| ABOUT | Home fades, preloader line replays, about scene fades in; Modak info lines spring in letter by letter | 0.35 + 0.5 s, letters 35 ms stagger |
| About: mouse | A 112 px (at 900 px tall) portal circle follows the cursor and shows the next weather | lerp .18/frame |
| About: click | Next weather (day → night → rainbow → rain) grows from the click point as a twisted swirl | 700 ms outCubic |
| Leave about | Scene collapses into a swirling blob over the page colour, then the home entry plays | 850 ms |
| Phone (≤700 px / portrait) | One poster per screen, bar always shown, project pages stack vertically with native scroll, about scene zoomed, links centred | CSS breakpoints copied |

## Assets and sources (all made for this page)

- Poster art (8 projects: Lumen, Doodle, Lettering, Bits, L – Endless Line, Puffball Club, Pop Van Parade, Snail Club): drawn at runtime with canvas 2D in `js/art.js` (own shapes and characters). Project-page media are live crops, a "poster on a wall" mock and a comic-panel grid of the same art.
- About scene (sky, clouds, trees, mascot character, weathers, lettering): canvas 2D in `js/aboutScene.js`; grain, portal and swirl in the WebGL shader.
- `assets/paper-normals.jpg`: procedural crumpled-paper normal map made with numpy/PIL (`_work/tools/make_paper.py`).
- No images, videos, logos, Lottie or audio from the original are used. All names, clients, studios and copy are invented.

## Fonts (all SIL Open Font License, Google Fonts)

- Inter 400/500/700: same family as the original UI.
- Modak 400: same family as the original's info texts and play badge.
- Rye, Shrikhand, Rubik Mono One, Chango, Bowlby One: lettering inside the poster art only.

## Deliberate differences

- Identity: "Your Studio", invented projects and copy; the about character is an invented mascot (the original shows the author's portrait).
- Every project page uses one template (intro, infos, film, image parallax, 2-stack, description, wide comic-grid parallax, two-parallax, two portrait comic grids, tall image, sticker sheet, second description with credits, large image, 2-stack, wide image, next). The original varies the slice list per project; the template is as long as the original's pages (about 13,300 px of horizontal scroll at 1440×900).
- Project-page "videos" are animated canvases of the poster art.
- The preloader has a fixed minimum time (≈3.7 s) instead of real network progress.
- When leaving a poster click, the side posters fold with some crumple instead of perfectly flat strips.
- Test hooks: `window.__ys()` (state) and `window.__scrollTo(x)` (project-page scroll), used by the capture scripts.

## Verification

`check/pair.jpg` (30-step desktop list, ref | mine), `check/phone.jpg` (390×844 list), `check/pair_2x.jpg` (DPR 2 real-pixel crops of the hero poster and project media). 5 desktop rounds; fixed: canvas under the project page, dark folded posters, crease strength, drag ratio, preloader timing, fold speed, poster size/spacing, media zoom, transition blocks, about scale/trees/lettering/portal size/swirl speed, phone lettering. `ERRORS: []` on every run.

Review pass (main session): the project page was half the original's length (the progress bar reached the end at 6,566 px against about 13,600). Added the second half of slices seen in the original (comic grids, sticker sheet, second description, more frames), with phone layouts; re-checked desktop and 390×844.
