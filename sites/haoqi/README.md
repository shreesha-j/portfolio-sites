# #558 haoqi — ditto of https://haoqi.design/ as "Your Studio"

Standalone page: `index.html`, `css/style.css`, `js/main.js` (DOM, scramble, header widgets, scroll phases), `js/scene.js` (one fixed WebGL canvas: background, 3D, stickers, DOM-tracked images). Vendored libraries: three.js r170 + RoomEnvironment (MIT) and Lenis 1.1.18 (MIT). Served at `http://127.0.0.1:8563/sites/haoqi/`. Scratch work, captures and the art script are in `_work/` (git-ignored).

## Page structure (1440×900; scroll height 12319 px, the same as the original)
Hero (100vh) → about (portrait + signature) → selected work (10 cards, row gap = 1 column) → 800vh sticky warp section → footer (100vh). Lenis smooth scroll runs on the inner `.scroller.lenis`.

## Interactions (trigger → effect → timing)
| Trigger | Effect | Timing |
|---|---|---|
| Load | centred 140×6 bar fills 0→50% (fonts) →100% (textures), then fades | 520 ms width ease (.22,1,.36,1), 250 ms fade |
| Reveal | every header/hero string scrambles in left→right: random glyphs lime #C0FE04, then #DFFF81, then the final glyph | ≈55 ms per char (spread ≤1 s), 420 ms per char; big lines staggered 0/450/1050 ms |
| Mouse move | coordinates `0720 X 0450 Y`; stickers spawn every 150 px of travel, tossed up, then float in 3D (tumble, damping, soft walls, repulsion), dimmed on dark/tunnel backgrounds | real time |
| Mouse (hero) | glossy tube "hello" + 3D cursor tilt toward the pointer, bob, sparkles; parallax at 0.7× scroll; hidden once the background turns dark | lerp .05–.08 |
| Scroll past 0.62 vh | blue silk shader → dark (15,17,17) | exp ease ~5/s |
| Nav hover | 2 px dotted box | 200 ms |
| WORK / CONTACT / logo | Lenis scroll to `#selected-work` / `#contact` / top | 1.8 s, ease-out quart |
| THEME[A/L/D] | system → light → dark → system; light = pale sky silk, frosted hello, black text | CSS vars + shader switch |
| SOUND[\|/-\\] | spinner; own WebAudio pad starts on first gesture, click toggles | 160 ms spinner |
| ■■■■■■ | passcode overlay, 4 dots, digits fill, wrong code shakes, Esc closes (2026 reveals the fictional name) | 300 ms fade, 400 ms shake |
| Portrait / cards enter view | image fades from a bleached tint to full colour | 700 ms cubic-out |
| Card hover | blocky pixel dissolve (16/48 px cells, centre first) 01 → 02 image, and back on leave; hit-tested from the real pointer each frame | ≈450 ms |
| Lime 9 px cursor square | follows the mouse on dark sections (desktop) | real time |
| About in view | lime signature draws stroke by stroke | per-path dash animation |
| Warp section (u = vh past its top) | cursor flies into the camera (u −0.4…0.25); streak tunnel (4 layers, cyan/blue/violet/magenta) speeds up with scroll velocity; text "BUILD WITH INTENT" → scramble to "…WITH A STEADY HAND" (u 2.2) → per-char fade (.23 s, random delay <.35 s) at 4.05; lime rings + 4 scrambling labels (4.15–6.05); black hole (5.45–6.2); "HUMAN-FIRST ALWAYS" (6.1); denser warp; cursor flies out (6.9–7.3) and rests at the footer edge with a sparkle | scroll-linked |
| Footer at 42% in view | inflated "FOCUS / FLAIR" balloon (heightfield shader) scales and fades in; footer lines scramble; clock becomes "YOUR STUDIO (C) 2026" | ~1 s |
| Phone (<1024) | hamburger (bars → X, 1.2 s) opens HOME/WORK/CONTACT menu, scroll-to-top button, phone layout and sizes | — |
| Right rail | 6 px scrollbar thumb tracks progress | per frame |

## Assets (all made for this page)
- `assets/work/w*_01/02.jpg`: 10 project images plus hover images, drawn with PIL in `_work/make_art.py` (moodboard app, type pill, icon tiles, glyph grid, UI panels, phone mock, line icons, logo mark, audio strips, extruded type).
- `assets/stickers/s01–s12.png`: die-cut stickers drawn in the same script.
- `assets/portrait.jpg`: a ceramic head sculpture (no real person), generated locally with Z-Image Turbo via Ollama (`_work/zimg/jobs.json`).
- `assets/hello.json`: my own cursive control points, swept into a TubeGeometry at runtime; the 3D cursor, sparkles, balloon text, silk and tunnel shaders are procedural.
- No images, models, audio, logos or text from the original are used. The weather comes from open-meteo (Lisbon, no key); it falls back to time only.

## Fonts (SIL OFL)
TikTok Sans (variable, wdth 120 used) and Geist Mono from Google Fonts, the same families as the original. Departure Mono (fontsource) is the original's "tronica-mono" file, also free.

## Verification
- `check/pair.jpg`: 34-row desktop step list (load, hero, sticker toss, nav hover, scroll every section, card hover enter/leave, every warp phase, footer, light theme, passcode), REF | MINE, `ERRORS: []`. Five fix rounds: canvas hidden behind body bg; pixelation at hover 0; materials too pale (ACES → linear); tunnel density and width; labels not fading; balloon flipped and faceted (now blurred heightfield, uppercase); cursor zoom paths; hero parallax 0.7× and dark-hide; hover via rect hit-test (headless DPR-2 sent phantom hovers); larger pill art.
- `check/phone.jpg`: 390×844 list, 14 rows.
- `check/pair_2x.jpg`: DPR=2 real-pixel crops of the hero and a work card; both are sharp.

## Deliberate differences
- Identity: Your Studio copy, project names (Loomwell™, Plinth Mono, Pixel utils, Glyphset, Nightshift, Northwind Drive, Tide Icons, Fieldnote, two Meetups), the "Studio" signature, footer "LET'S SHAPE SOMETHING UNFORGETTABLE", and placeholder links (`#`, `hello@yourstudio.example`).
- The clock shows Lisbon (GMT+0) instead of China.
- The streaks on the exiting crystal cursor are approximated with a lighter, softer material.
- Sticker physics and the exact cursor zoom curves are fitted by eye from the captures (the original bundles were not read).
- Phone page is 11275 px tall vs 11301 px on the original (26 px).
