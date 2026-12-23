# #559 siddhant — "Your Studio" hand scroll (ditto of siddhantbaghel.com)

A Japanese hand scroll (makimono) that unrolls sideways: vertical scrolling (Lenis smooth scroll) drives one
16,444 px track across 11 panels in a 1440×900 frame, scaled to the window height. Only the identity changed:
the brand is **Your Studio**, and all copy, project names, clients, quotes, tool names and art are new.

Served at `http://127.0.0.1:8563/sites/siddhant/`. Inner pages: `about/` (opened by the circle gate and "Know us")
and `work/lantern/` (one case study, opened by "Work", "Read it" and the case rows).

## Files
- `index.html`, `css/site.css`, `js/data.js` (copy, icons, relations), `js/main.js` (scroll, loader, menu, nav,
  cursor ink, profile viewer), `js/sections.js` (per-panel behaviour), `js/inner.js` (inner pages).
- `vendor/lenis.min.js` (Lenis 1.1.20, MIT), `vendor/matter.min.js` (matter-js 0.20.0, MIT).
- `tools/make_assets.py` (paper, mounting bands, wood, lacquer), `tools/make_art.py` (prepares the generated art),
  `tools/mock.html` (code-drawn UI mockups, captured at DPR 2 into `assets/ui/`).
- `check/pair.jpg` (37 rows: loader + every scroll stop), `check/pair_interactions.jpg` (29 rows), `check/phone.jpg`,
  `check/pair_2x.jpg`. Scratch, captures and the reference are in `_work/` (git-ignored).

## Interactions (trigger → effect → timing)
| Trigger | Effect | Timing |
|---|---|---|
| Load | Two zoomed red lacquer rods, counter 0→100 with two taglines (blur swap at 50), ensō menu open | 0.5–2.85 s |
| Load | Counter fades, menu closes, "Scroll down to Explore" + mouse | 3.0 / 3.15 s |
| Load | Rods zoom out (×2.73→1) showing gold ornaments; two waves rise beside them | 3.9 s, .65 s; waves .7 s |
| Load | Rods split to the edges while the blank paper unrolls between them (clip-path) | 5.05 s, .5 s |
| Load | Paper fades to the hero, right rod blurs out, top nav fades in, loader removed | 5.95–7.0 s |
| Scroll / wheel | Lenis smooth scroll (lerp .1) → track translateX, 1:1 with scroll | continuous |
| Scroll | Ensō ring = page progress; icon stamps (blur+scale .55 s) when the current panel changes | per threshold |
| Scroll | Bottom-right hint "Scroll down →" / "Next: <panel> →" (fade-in .4 s); click glides there | 1.4 s ease-out |
| Ensō click | Section list toggles (.25 s, items staggered 28 ms); hover = brush underline sweep .45 s; click glides | — |
| Top nav hover | Text to full opacity, hand-drawn loop draws around it | .55 s |
| "Profile" (nav / hero) | Profile viewer: scrim, toolbar, page thumbnails, studio profile page; Esc / ✕ / scrim close | .3 s in |
| Hero | Word after "and" dissolves letter by letter and the next writes in with a mask sweep | every 4 s (2.2 s / 1.9 s) |
| Hero | "Profile" loop draws, holds, erases; hover holds it; "Case studies" hover bleeds red ink below | 5.2 s loop / .5 s |
| Pointer move | Grey brush streak trails the cursor; gold vertical text shimmers with pointer position | 420 ms life |
| Tech stack | 12 wooden tiles on a 318 px ring turn continuously, clipped to an arc | 7.2°/s |
| Case studies | Ink-spill reveal of the main image on entry; hover: image scale, arrow nudge, underline; rows: title red + underline, thumbnail greyscale→colour | 1.8 s / .5 s |
| Wood cards | Hover lift + scale, image swaps to an alternate, sheen follows pointer; "Read more" expands | .45 s |
| Skills wall | 22 skill pills fall and pile up (Matter.js); drag any pill; hover a tile → tooltip + its pills float up to a line; hover a pill → its tiles light up | physics 60 fps |
| Testimonials | Panel pins for 1,296 px; fake quotes get struck through, "just kidding", real quotes write word by word, client fades in | scroll-linked |
| Results | Panel pins for 1,960 px; a brush paints one mottled ink stroke with splatter; seven lines fade/blur in and out | scroll-linked |
| Ask AI | Hover a spirit → it re-inks in colour and "Ask Claude" / "Ask ChatGPT" appears; click opens the assistant with a neutral question | .5 s |
| Explore gate | Draw a circle with the mouse (ink stroke); a good circle stamps the 入 seal and opens `about/`; a bad one nudges and clears | stamp .45 s, go 1.5 s |
| Footer | Form (no prices in the budget options); rotating lines write word by word, arrows step back/forward | auto 4.5 s |
| Phone (<810 px) | The short version: plain vertical page with case list, experience, skills and links (as the reference) | — |

## Art (all new; nothing of the original reused)
- **Generated locally** with Z-Image Turbo (Ollama, Apache 2.0), white-balanced and cropped by `tools/make_art.py`:
  hero child with a sparrow (`kid`), willow + swallows strip (`willow`), two snow monkeys (`monkeys`), two ink
  spirits with moon / star (`spirit_a`, `spirit_b`, plus colour-ink variants), bamboo (`bamboo`), fox (`fox`).
  Prompts are in `_work/jobs.json` (e.g. "Traditional sumi-e ink wash painting of two fluffy snow monkeys sitting
  side by side … grayscale black ink only … isolated on a plain white paper background, no text, no seal").
- **Code-drawn**: paper grain, mounting bands with cloud scrolls, wood, lacquer (PIL, `tools/make_assets.py`, 2x);
  rod brocade, cranes, gold clouds, waves, sun, brush, ensō, icons, shogi tiles, loops, underlines (SVG);
  case / card screenshots are HTML mockups of invented products (`tools/mock.html`, captured at DPR 2);
  the brush stroke, cursor ink and gate ink are drawn live on canvas.
- Tool tiles use generic glyphs and invented names (Inkwell, Gridline, …) instead of real tool logos.

## Fonts
- **Osake** (reference display brush face) is not free → **Protest Revolution** (Google Fonts, OFL) with extra
  letter-spacing and a light text stroke to match width and weight.
- Poppins (OFL), Inter (OFL), Allison (OFL, signature). Vertical Japanese uses the system Mincho stack, as the
  reference does (its Noto Serif has no Japanese glyphs either).

## Deliberate differences
- Identity, copy, art, client and tool names are new; statistics in the brush panel became non-numeric claims.
- Budget options carry no prices; social links became Letters / Journal / Archive / Email.
- Ask AI links keep the behaviour (open Claude / ChatGPT) but ask a neutral question instead of one about a person.
- Display font is the closest free face, so letter shapes differ (the "O" with a box, "W" as "Ш" are Osake-only).
- Inner pages are a lighter version of the same template (the reference /about and /case-studies were not fully
  captured); the profile viewer shows one HTML page rather than a real PDF.
- Ensō "current section" thresholds were measured from the reference; loader timings are matched to its
  captures (±0.2 s, the reference varies with network load).
