# #558 haoqi — ditto of https://haoqi.design/ as "Your Studio"

Standalone page: `index.html`, `css/style.css`, `js/main.js` (DOM, scramble, header widgets, scroll phases), `js/scene.js` (one fixed WebGL canvas: background, 3D, stickers, DOM-tracked images). Vendored libraries: three.js r170 (MIT; the vendored RoomEnvironment.js is no longer used) and Lenis 1.1.18 (MIT). Served at `http://127.0.0.1:8563/sites/haoqi/`. Scratch work, captures and the art script are in `_work/` (git-ignored).

## Page structure (1440×900; scroll height 12319 px, the same as the original)
Hero (100vh) → about (portrait + signature) → selected work (10 cards, row gap = 1 column) → 800vh sticky warp section → footer (100vh). Lenis smooth scroll runs on the inner `.scroller.lenis`.

## Interactions (trigger → effect → timing)
| Trigger | Effect | Timing |
|---|---|---|
| Load | full-screen rgb(25,27,26) loader, centred 140×6 bar fills 0→50% (fonts) →100% (textures, held until ≥1.75 s after navigation, as the reference is still loading then), then fades; the hello spins in from 240° to 4° and the camera dollies in 8 units over 1.2 s | 520 ms width ease (.22,1,.36,1), 250 ms fade |
| Reveal | every header/hero string scrambles in left→right: random glyphs lime #C0FE04, then #DFFF81, then the final glyph | ≈55 ms per char (spread ≤1 s), 420 ms per char; big lines staggered 0/450/1050 ms |
| Mouse move | coordinates `0720 X 0450 Y`; camera parallax (±1.4 × 0.84 units, lag .18, look-at −12%); the glass highlight light swings to the side opposite the pointer (rate 6/s) | real time |
| Always (hero → footer) | sticker rain: 12 stickers (unique images) fall from 24–48 units up, 1.1–2.5 units/s, wind sway, z-spin, grow in over the first 5% of the 48-unit fall and shrink over the last 10%, then respawn with an unused image; frozen while the dark overlay is opaque | continuous |
| Click / tap (short, no drag, no text selected) | burst of 12 one-shot stickers around the click point, emitted 40–80 ms apart, same fall (max 384) | 40–80 ms stagger |
| Hero | one constant-radius glass tube "hello" (round caps) and a glass 3D cursor: screen-space refraction of the scene behind (IOR 1.15/1.18/1.22, power .72, aberration .14), hard-light tint #64c3ff→#8e9dc4 (light theme: clear glass, #009dff→white), specular shininess 100, side fresnel; six-ray star flares on every highlight; rides up at 0.72× scroll, floats, turns edge-on (4°→90°) as the hero scrolls away | damped 6/s |
| Scroll 0 → 0.75 vh | halftone dark overlay (4 px cells, dot radius 0.9 × amount, #0F1111 / #FBFAF4) covers silk, stickers and glass; camera dollies back 24 → 32 units; clears again before the footer | linear with scroll |
| Nav hover | 2 px dotted box | 200 ms |
| WORK / CONTACT / logo | Lenis scroll to `#selected-work` / `#contact` / top | 1.8 s, ease-out quart |
| THEME[A/L/D] | system → light → dark → system; light = pale sky silk, frosted hello, black text | CSS vars + shader switch |
| SOUND[\|/-\\] | spinner; own WebAudio pad starts on first gesture, click toggles | 160 ms spinner |
| ■■■■■■ | passcode overlay, 4 dots, digits fill, wrong code shakes, Esc closes (2026 reveals the fictional name) | 300 ms fade, 400 ms shake |
| Portrait / cards enter view | image fades from a bleached tint to full colour | 700 ms cubic-out |
| Card hover | blocky pixel dissolve (16/48 px cells, centre first) 01 → 02 image, and back on leave; hit-tested from the real pointer each frame | ≈450 ms |
| Lime 9 px cursor square | follows the mouse on dark sections (desktop) | real time |
| About in view | lime signature draws stroke by stroke | per-path dash animation |
| Warp section (u = vh past its top) | azure cursor (#1d87d5) carrying the tunnel's streaks flies into the camera (u −0.4…0.25); tunnel of short thick dashes (6 layers, cyan/blue/violet/magenta) speeds up with scroll velocity and grows denser and longer with u; text "BUILD WITH INTENT" (u 0–2) → "…WITH A STEADY HAND" (2–4) → per-char fade (.23 s, random delay <.35 s); stage u 4–6: 7 lime rings on a 300 px sphere profile 50 px apart (enter one by one, cycle down, leave; progress (u−4)/2) + 4 labels; black hole (5.45–6.2); "HUMAN-FIRST ALWAYS" (6–8); cursor flies out (6.9–7.3) and rests at the footer edge with a star glint | scroll-linked |
| Footer at 42% in view | inflated "FOCUS / FLAIR" balloon (heightfield shader) scales and fades in; footer lines scramble; clock becomes "YOUR STUDIO (C) 2026" | ~1 s |
| Phone (<1024) | hamburger (bars → X, 1.2 s) opens HOME/WORK/CONTACT menu, scroll-to-top button, phone layout and sizes | — |
| Right rail | 6 px scrollbar thumb tracks progress | per frame |

## Assets (all made for this page)
- `assets/work/w*_01/02.jpg`: 10 project images plus hover images, drawn with PIL in `_work/make_art.py` (moodboard app, type pill, icon tiles, glyph grid, UI panels, phone mock, line icons, logo mark, audio strips, extruded type).
- `assets/work/w1_01`, `w2_02`, `w6_02.jpg` redrawn (2026-12-23) to match the reference's palette roles: card 1 is now a dark moodboard with sparse white panels and a few accents; card 2's hover is a pink type-specimen sheet + lavender "14PX" capsule + mono changelog on black; card 6's hover is a pale page with a small blue ring mark.
- `assets/stickers/s01–s12.png`: 12 glossy die-cut 3D stickers (smiley, heart, star, WOW burst, googly eyes, brass YS coin, pixel hand, chrome globe, "hi!" bubble, bolt, flower, cloud), our own designs, rendered by `_work/make_stickers3d.py` (numpy height-field inflation + key/fill/sky lighting + white vinyl border). Old flat set in `_old/stickers_v1/`.
- `assets/portrait.jpg`: a photo of an original, invented person (no real individual; deliberately unlike the reference's owner), generated locally with the SDXL 1.0 inpainting model (diffusers `stable-diffusion-xl-1.0-inpainting-0.1`, CreativeML Open RAIL++-M) from a painted low-key layout (`_work/gen2/portrait_init.png`, strength 0.9, seed 17, script `_work/gen2/sdxl_init.py`, run through `heavy.py`), cropped to the reference's framing (eyes at 43%, chin at 85%) and graded. Prompt: "photo portrait of a young man with short curly dark hair and light stubble, looking at the camera, dark room, a diagonal band of warm sunlight across the eyes and nose, rest of the face in shadow, soft teal glow behind, low-key, 85mm, sharp focus, film grain". The old ceramic-bust render is in `_old/portrait_v1_bust.jpg`.
- `assets/hello.json`: my own cursive centre-line (hand-drawn control points in `_work/hello_ctrl.json`, fitted over the reference silhouette, then `_work/make_hello.py`: centripetal Catmull-Rom, even resampling, small depth bumps where strokes cross); swept at runtime into one TubeGeometry of constant radius (24 px at 1440 wide) with sphere caps. Glass, flare, overlay, balloon, silk and tunnel shaders are my own code written from the reference's published constants.
- No images, models, audio, logos or text from the original are used. The weather comes from open-meteo (Lisbon, no key); it falls back to time only.

## Fonts (SIL OFL)
TikTok Sans (variable, wdth 120 used) and Geist Mono from Google Fonts, the same families as the original. Departure Mono (fontsource) is the original's "tronica-mono" file, also free.

## Accuracy pass (2026-12-23)
The user found the first build "not exact at all". This pass read the reference's app bundle (`_work/src/_next__static__immutable__chunks__0yli6ww5psk2c.js`) for behaviour and constants and rebuilt, in my own code:
- **Loader**: full-screen rgb(25,27,26) with the bar still filling at 1.8 s (was: page already revealing, glyphs on screen).
- **Hello**: new hand-fitted cursive centre-line, one constant-radius tube (26 px at 1440 wide) with round caps, readable letters, no stray tail; the reference's glass recipe (scene behind rendered to a half-res target and refracted, dispersion, hard-light tint, pointer-steered specular, side fresnel) plus a six-ray star-flare pass on all highlights; spin-in at load, 0.72× scroll ride, float, 4°→90° turn as the hero leaves, camera dolly and pointer parallax. Light theme = clear glass (Beer tint #009dff→white).
- **Hero cursor**: same glass, filleted pointer shape, face-on at rest, two turns about a 45° axis while the hero scrolls away. Warp cursor: flat azure with the tunnel's streaks on it.
- **Stickers**: new glossy die-cut 3D art (12), and the reference's motion: a steady rain of 12 plus click bursts (replaces mouse-travel tossing).
- **Dark transition**: halftone dot overlay driven by scroll (was a colour fade). Silk background darkened to the reference's range (B 73–118).
- **Warp**: lime rings now drawn (7, 344 px SVG, the reference's enter/cycle/exit maths, stage u 4–6); tunnel rebuilt as short thick dashes that densify with scroll, navy at the start.
- **Footer word**: glass (refraction + tint + specular) instead of a matte height field.
- **Portrait**: original invented person, SDXL, same crop and teal/dark side light.
- **Cards**: card 1, card 2 hover and card 6 hover redrawn to the reference's palette roles.

## Verification
- `check/pair.jpg`: the same 34-row desktop step list as before, REF | MINE, `ERRORS: []` on every run. Rounds this pass: (1) first glass/flare/overlay/sticker build; (2) hello 4% too wide → rescaled, silk too bright → darkened, glass verified by pixel samples (tube body (21,29,154) vs reference (21,30,151)); (3) warp cursor material, WOW sticker squarer, light glass lifted, tunnel dashes; (4) tunnel density ramp, glass footer word, cards; (5) depth wave on the tube to break long highlight lines, thicker tube, cursor shape/spin, portrait, navy tunnel start. Earlier sheets: `_old/check_v1/`.
- `check/phone.jpg`: 390×844 list, 14 rows, `ERRORS: []`.
- `check/pair_2x.jpg`: DPR=2 real-pixel crops (no scaling) of the hello (two crops) and a work card; all sharp. Note: the reference's own DPR-2 capture sits ~35 CSS px left of its 1× capture at the same pointer state; ours is identical at both densities.
- Raw final captures: `_work/final_r5/`, `_work/finalm_r5/`, `_work/final2x_r5/`.

## Still differs (known)
- Hello letterforms are my own fit, not the reference model: close in size, placement and stroke paths, but a few highlight streaks remain where the reference shows compact glints; light-theme glass is a little bluer/foggier than the reference's clear glass (constants lifted from .78/.92 to .9/.5 to get closer).
- Sticker positions are random per run (as in the reference), so rows show different stickers; designs are ours.
- Tunnel: dash density, colours and the dark core are tuned by eye; the reference's exact streak generator was not ported.
- Warp cursor fly-in curve is hand-fitted; at u≈0 its wing sits ~15° off the reference.
- The reference's pointer fluid-distortion pass and pixel pointer trail are not reproduced.
- Footer glass word is a height-field (2.5D) word, not a 3D model.

## Deliberate differences
- Identity: Your Studio copy, project names (Loomwell™, Plinth Mono, Pixel utils, Glyphset, Nightshift, Northwind Drive, Tide Icons, Fieldnote, two Meetups), the "Studio" signature, footer "LET'S SHAPE SOMETHING UNFORGETTABLE", and placeholder links (`#`, `hello@yourstudio.example`).
- The clock shows Lisbon (GMT+0) instead of China.
- Sticker, glass, flare, ring and overlay constants come from the reference bundle; the code is my own.
- Phone page is 11275 px tall vs 11301 px on the original (26 px).
