# #561 propagande — "Your Studio" ditto

Ditto of https://propagande.studio/ (one long page). Served at `http://127.0.0.1:8563/sites/propagande/`.
Same layout grid (rem = .6667vw on desktop, 1.4286vw tablet, min(15px, 2.49vw) phone), type scale, colours, pins,
parallax, WebGL look, loader and hovers. The identity is "Your Studio": all copy, project names, agencies, people,
awards and art are invented or generated.

Files: `index.html`, `css/style.css`, `js/main.js` (page logic), `js/gl.js` (WebGL2 renderer), `js/art.js` (project
data, mock-up thumbnails, showreel), `js/vendor/lenis.min.js`, `fonts/`, `assets/`. Scratch and reference captures
are in `_work/` (not part of the page).

## What the page does

| Trigger | Effect | Timing |
|---|---|---|
| Load | Counter 0→100 centred over a dim gradient; then the counter fades, the gradient brightens and the big title erodes in from noise blobs | count 1.2 s (power2.out), fade .65 s (sine.inOut), title 2 s (power2.out) |
| Load done | Hero name/info lines slide up from their line masks; logo rises 30% and fades in; (SCROLL) and /01 rise; START A PROJECT slides up | 1.2 s expo.out, .1 s line stagger; logo 1 s power3.out |
| Pointer move (anywhere) | A decaying trail texture (192×120) eats holes in the WebGL titles and darkens/smudges the gradient field | decay .972 per frame, strength from pointer speed |
| Scroll (Lenis smooth scroll on `#site-scroll`) | Hero inner parallax 0→10%; title scrolls with the hero | scrubbed |
| Paragraph enters view | Lines rise from masks | 1.2 s expo.out, .1 s stagger |
| Showreel hover | WebGL CRT card (duotone teal palette, weave + grain, barrel bulge) shrinks/bulges and tilts toward the pointer; white "Play full Showreel" marquee pill unclips at the pointer and follows it | clip .5 s cubic-bezier(.165,.84,.44,1); marquee 6 s linear; follow lerp .18 |
| Showreel click | Full-screen player (black, 90% fit): mute label, Back to site, Fullscreen, seek bar, time, play/pause square; controls hide after 2.2 s idle; Esc closes | fade .5 s |
| About details bottom reaches viewport bottom | Details pin for 100vh while the first case slides over; content moves -40% (power1.out) and scales to .96 (sine.in); black overlay fades in | scrubbed (values sampled from the original) |
| Each case (6 × 100vh) | Image parallax -20%→+20%; asset strip counter-moves 200%→-200% | scrubbed |
| Case top passes 34.5% of viewport | Asset thumbnails fly in from the sides (±200% x, ∓20% y, scale .6, opacity 0) | 1.1 s expo.out, centre-out stagger .04 s |
| Asset thumbnail hover | Strip turns to empty outlined frames; a 4:3 preview (75vw × 90vh fit) appears over an 86% black veil, blurred placeholder first, then sharp | .3–.35 s |
| Services word enters (top past 75%) | Characters flip up from translateY(100%) rotateX(-30deg) | 1.1 s expo.out, .025 s char stagger |
| Services bottom reaches viewport bottom | Services pin for 100vh while the team slides over; content -40% / scale .9, overlay to black with scale 1→1.2 | scrubbed |
| Team section | Photo parallax -20%→+20%; floating labels (YOUR / STUDIO / BUILDERS / email) at fixed spread positions | scrubbed |
| Team portrait hover (3 SVG hit paths) | Labels switch to that person's name, role, expertise (2 lines), email and chase the pointer with per-line lag | lerp .075–.12 |
| Link hover (all `.link`, START A PROJECT) | Paper "scotch tape" strip wipes in left→right with difference blend, wipes out to the right on leave | in .45 s expo.out, out .35 s power3.out |
| Footer title enters | WebGL footer title erodes in | 1.6 s power2.out |
| Footer reached | START A PROJECT hides | instant |
| Sitemap / BACK TO TOP | Lenis smooth scroll to the section / to 0 | 1.6 s / 2 s |
| Phone (<1024px) | Stacked layout, no pins, case assets become a swipeable snap slider of large cards, mobile team list with portraits, START A PROJECT bottom-right | — |

## Assets and licences

| Asset | Source | Licence |
|---|---|---|
| `assets/case1–6.jpg` (balloons, cyclist, freight train, skateboarder, frosted figures, ice moon) | Generated locally with Z-Image Turbo via Ollama (`_work/jobs.json`, seeds 11–16), 1280×768 upscaled ×2 (Lanczos + light unsharp) | own generated art |
| `assets/team.jpg`, `team-a/b/c.jpg` | Generated locally with Z-Image Turbo (team prompt in `_work/jobs.json`), horizontal motion smear + headroom added with numpy/PIL; phone portraits cropped from it | own generated art, fictional people |
| `assets/mark.svg` | Hand-written SVG mark | own |
| `assets/paper-grain.svg`, `paper-edge-top/bottom.svg` | Own SVG (feTurbulence grain, random torn edge) | own |
| Asset thumbnails, previews, showreel frames | Drawn at runtime on canvas (`js/art.js`) from the case photos + type | own |
| Gradient field, weave, grain, eroding titles, CRT showreel, trail | Own GLSL (`js/gl.js`) | own |
| Lenis 1.3.11 | jsdelivr npm build, vendored | MIT |

## Fonts

The original uses Lay Grotesk (commercial). Closest free family: **Inter Tight** (Google Fonts, SIL OFL 1.1) — 800 for
the bold display face, 600 for the semibold text face. Its widths measured within ~1% of the original paragraph runs.

## Deliberate differences

- Identity: brand, copy, project names, agencies, award names, team names/emails (`*.example`), links point inside the page.
- The original renders the titles with an MSDF atlas; here they are canvas text masks (sharp + blurred) eroded in a
  shader — same look (white, grainy edges, blob erosion, pointer holes), different technique.
- The showreel is a procedural 48 s canvas reel (photos + mock-ups) instead of a video; there is no audio, so Mute only toggles its label.
- Services words are DOM characters with the SVG roughness filter, not WebGL text; the GPU portrait effect on the team
  photo is replaced by the plain photo with the same hover labels.
- "YOUR STUDIO" has 11 glyphs vs 10, so the fitted title is a little shorter in cap height (~152 px vs 150 px at 1440).
- The gradient field is an own domain-warped noise, so its blob shapes differ frame to frame from the original's; palette, contrast, grain and dimmed sections match.
- Phone: the original's sticky stacking of the team cards is approximated by a plain stacked list.
