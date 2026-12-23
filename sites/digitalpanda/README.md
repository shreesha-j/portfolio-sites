# #560 digitalpanda → "Your Studio" (ditto of https://www.digitalpanda.com/)

Served at `http://127.0.0.1:8563/sites/digitalpanda/`. Standalone: `index.html` + `css/site.css` + `js/*` + `fonts/`.
Inner pages on the same template: `project/?p=tidewell|brightloop|halvex`, `work/`, `about/`, `blog/`.

## What the page does

| Trigger | Effect | Timing (same as the reference) |
|---|---|---|
| Load | Voxel stand-in of the 3D scene (tinted 80 % to the page colour) sweeps in bottom→top, refines in 3 levels (children grow out of parents), then dissolves top→bottom into the real scene | intro 1.5 s + 1 s, levels at 2.3 / 2.95 s (700 ms split), dissolve at 3.7 s |
| Load | Tagline letters fade in one by one; wordmark + nav fade in; client marks fade in; mascot head pops into the purple disc | 1.6 s (9.5 ms stagger) / 2.95 s / 3.3 s / 4.9 s |
| Scroll 0→72 px | Header lockup scales 1→0.3 around its centre and drops 1.3 px/px; wordmark letters rise out, outermost first (1.72 px stagger); client strip fades | scrubbed; header sticky at −9.5vw |
| Scroll through hero (2700 px) | Fixed WebGL camera follows the reference's four presets `[eyeX, eyeY, truck, boom, dolly, fov]`, s = progress·5−1, eased 1/10 per frame: cubicle → CRT → inside the screen → dark | scrubbed |
| s crosses 1.56 going down | Page eases to s = 2 (showreel) | 1.2 s (Lenis) |
| Click the CRT, type | YS-DOS terminal: `help`, `dir /work`, `whoami`, `credits`, `play game` (playable mini platformer, arrows/space, Esc), `watch showreel`, `contact us` (opens the contact panel), `cls`, project names open the case page | instant; 25 s idle → pixel screensaver |
| s ≥ 1.62 | Showreel plays on the CRT (3 titled clips), mute icon toggles a soft synth pad | 2 s per clip |
| s 2.5→3 | Screen dives to dark with a dim logo; statement section fades in | scrubbed |
| Statement (3150 px, sticky) | Pixel-font stats then text type in with scroll; a 30-frame pixel wipe (one sprite sheet, mask-position only) reveals the light serif version | wipe: ScrollTrigger 20% top → bottom top, scrub 1 |
| Case thumbnails | Rise in with a per-row stagger when in view; hover plays the thumbnail "video" (live canvas) | .8 s, 0.12 s × index |
| Case title / view project / footer links | Turn purple; nav links roll their letters up | .35 s / .45 s |
| Buttons | Purple fill wipes in from the left, arrow slides out and a second arrow slides in | .45 s cubic-bezier(.76,0,.24,1) |
| Services cards | Pills drop in (90 ms apart) onto a physics pile when the card is first seen; drag and throw them; scroll nudges them | Matter.js, gravity ≈ 2000 px/s² |
| Team | CD carousel (Swiper loop, drag or arrows): each disc rotates −30.9° × its slide progress; the active disc shows the portrait + label; the hobby paragraph highlights the active member's hobby | 700 ms |
| Blog rows | Hover lifts a tilted preview card out of the row | .45 s, translateY(91%) rotate(5°) → rotate(−10°) |
| Footer | Sticky "Love your audience?" block; purple wordmark letters rise in from the outside in | scrubbed |
| Let's talk / contact links | Contact panel slides in from the right over a dark scrim; Esc / scrim / Close closes | .7 s / .45 s |
| Internal links | Pale panel rises from the bottom, holds, navigates; the next page dissolves the cover in pixel blocks | .6 s + .35 s, arrival .6 s |
| Phone (≤ 767 px) | Stacked wordmark + MENU (full-screen dark menu), marquee client strip, stacked cases/services, single-disc carousel, blog becomes a slider with arrows | — |

## Assets and sources
All art is made in code, nothing is taken from the reference site:
- 3D cubicle, mascot "Bit" (round white robot head, visor, purple hoodie, santa hat), coworker, CRT, props, posters, garlands: procedural three.js geometry and canvas textures (`js/hero3d.js`).
- Voxel stand-in: voxelised from that same scene at runtime.
- Client marks, case thumbnails and their hover animations, holographic CDs, illustrated portraits, blog covers: canvas/SVG in `js/art.js`.
- Pixel wipe and page-arrival dissolve: generated at runtime.
- Copy, names, clients, projects, hobbies: invented for "Your Studio". Email/phone are placeholders (`.example`, 555).

Libraries (vendored, MIT): three.js r170 (+ RoundedBoxGeometry, RoomEnvironment), GSAP 3.12.5 + ScrollTrigger, Lenis 1.3.25, Swiper 11.1.14, Matter.js 0.20.0.

## Fonts
| Reference | Used | Licence |
|---|---|---|
| PP Mori (paid) | Inter 400/600/800 (closest free) | OFL |
| PP Editorial New Ultralight (paid) | Newsreader 200, opsz 72 (closest free) | OFL |
| Kuniforma (paid) | Archivo Expanded (wdth 125) 600–900 (closest free) | OFL |
| Pixel Operator 8 | Pixel Operator 8 (same family; file fetched from the reference's font CDN) | CC0 |
| CRT terminal font (in their 3D texture) | VT323 | OFL |

## Deliberate differences
- Identity: wordmark "YOUR ◉ STUDIO" (word widths follow the letter count, so the head disc sits a little left of where theirs does); the mascot is a robot, not a panda.
- The reference's baked, photoreal holiday scene is replaced by a lighter procedural cubicle; layout, camera path and framing follow theirs but the scene is sparser and brighter.
- Showreel, game and screensaver are my own (procedural); their camera presets are kept, but the close-up field of view at s = 2–3 is widened (9.47° → 12°, 10° → 12.6°) so the CRT fills the frame like the reference does.
- Their soft-body (Rapier) pills deform when squeezed; mine are rigid rounded rectangles (Matter.js).
- "contact us" in the terminal opens the contact panel (the reference jumps to `#`).
- The reference alternates two holiday scenes per session; this build has one.

## Verification
Same step lists against the original and this page (`_work/ref_hero.json`, `ref_low.json`, `ref_term2.json`, `ref_phone.json`), all with `ERRORS: []`.
- Round 1: voxel shaders did not compile (fixed); cubicle re-proportioned and re-yawed from projected reference points; CRT/CPU sized from the s=1 frame; mascot moved out of the close-up path.
- Round 2: intro/voxel/dissolve timings, showreel trigger (s 1.56), screensaver only while the CRT is in view, reel title cadence, end-of-tape darkening, typing rate, pixel-wipe curve; footer margin collapse fixed so every section top matches the reference within 1 px (13145 vs 13146).
- Round 3: phone — statement no longer overlaps the hero, blog becomes a slider, services/footer heights fitted, sticky footer CTA made static on phones; tagline shortened to two lines; portraits masked to a circle.
- DPR 2: hero head + wordmark, CRT, a case thumbnail and a team disc cropped 1:1 — all sharp (`check/pair_2x.jpg`).
Sheets: `check/pair.jpg` (30 desktop rows incl. terminal), `check/phone.jpg` (390×844), `check/pair_2x.jpg`.

Still different: the scene art itself (my procedural cubicle is sparser and lighter than their baked render), the pixel wipe runs a little ahead mid-way, and the phone footer is taller.

Review pass (main session): the wide view (desktop preset 0) was re-framed by eye to the reference render, as [0.6, 2.2, 3.0, -2.1, -41, 25] in place of their raw numbers. Their model sits rotated and tilted inside the cables patch, so the raw numbers gave a low front-left view that hid the tree, plants and gifts behind the chair. The hemisphere and environment light were also lowered (0.85 to 0.55, 0.75 to 0.6) for the reference's mid-grey partitions. Close-up presets 1 to 3 are unchanged.
