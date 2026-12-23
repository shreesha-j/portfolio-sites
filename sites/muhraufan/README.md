# #556 muhraufan — ditto rebuild as "Your Studio"

Original: https://muhraufan.com/ · Rebuild: http://127.0.0.1:8563/sites/muhraufan/

A single 720px column (13px / 1px tracking, 11px uppercase kickers) whose hero is a three.js pop-up book of the place the
studio was "last spotted", with page tabs, a guest card tucked under the book, four lights of the day, a scroll "peek & land",
a sticker pack on a cutting mat, a name-your-app sticker, a rack of visitor notes and a photography side.

## Files
- `index.html`, `css/site.css`
- `js/head.js` light/theme/lang before first paint · `js/scenes.js` place engine (paper painter, kit, people, lights) · `js/places.js` ten invented places
- `js/cover.js` cover art + camera constants + projection · `js/book.js` three.js pop-up book (ES module) · `js/hero.js` poster, tabs, caption, guest card, footprints, photo prints
- `js/page.js` light menu, language, persona switch, pack flight, shipyard sticker, notes rack, sound, peek & land, marker selection, confetti, photo grid · `js/photos.js` + `js/photos-list.js` the film drawer (182 frames in `assets/photos/f` 900 px and `t` 320 px)
- Inner pages: `apps/` (the pack lands and tears open), `timeline/` (earlier sightings), `cards/` (all notes)
- `js/vendor/three.module.min.js` three.js r160 (MIT, from npm/jsdelivr)

## Interactions
| Trigger | Effect | Timing |
|---|---|---|
| Load | Shut cover shown at once as a flat picture homography-mapped onto the 3D cover's corners; book builds a stage per frame, fades in (300ms), opens by itself | open ≥3.3s after load; spring k30 c8.6, sheets lag on their own springs, landing shiver |
| Book opening | V-fold sheets (phi 97°/83°) rise late; camera travels C0→C1 (smoothstep); clouds drift | crease lean tan t = −tan φ·sin b |
| Pointer over open book | camera leans; brushing a piece flicks it (speed-scaled) | bend spring k·2.4, damping 5.2 |
| Click piece | people hop, facade replays crew, drinks machine glows, props rock, post box opens guest card | hop g 9.5, glow 2.6s |
| Idle | breeze / settle / blink every 8–15s | — |
| Crew | walk out of the door one by one, stop in front; loop | 0.55s stagger, 2.6s walk, 17.5s loop |
| Stamp hover | one paper label glides between stamps, text slides/blurs in by direction | 220ms glide, 70ms leave grace |
| Stamp click | book snaps shut, new place built, reopens faster; caption becomes "was at … · date" | k130/c23 shut, k62/c12.6 open |
| Light menu | Auto/Morning/Midday/Golden/Night; whole page + book relight (view-transition crossfade, golden↔night warm dip; book veil 650ms, lamps stutter on at night) | 150/200ms menu |
| Write a note / tucked card | card slides from under the book, past it, then in front; Escape/outside click returns it | 600ms reversible WAAPI |
| Post it | postmark stamp, card arcs into the post box in the book, box hops, confetti, fresh card slides out, "Thanks for the note · See all notes" | 820ms, 640ms flight, 6.5s thanks |
| Book opened | ink footprints trail from the scene to the intro; fade on scroll | ~125ms per print |
| Scroll (peek & land) | card tilts 10°, scales .955, fades; intro rises 8px on a spring; detent finishes the move after 110ms idle | k520 ζ.84; settle 240–460ms |
| Avatar hover/click | cards fan out, hint "Photography →"; click swaps panels and hero to a shuffleable print stack | 420ms spring, 150ms panel swap |
| Logo stack hover | icon lifts 3px ×1.1, name pill, neighbours part | 180–200ms |
| Name hover | "Studio" expands to "Your Studio crew" | 0.6s |
| Sticker pack | sways; hover tilts/grows; click floods the mat to the window and flies the pack to the apps page, which tears it open | 5.5s sway, 560ms flight |
| Shipyard sticker | marker stroke + hand-drawn arrow draw in on view; typing names the app, CTA arrives after 420ms pause | 650ms / 520ms |
| Notes rack | cards lift on hover (folder springs), pile fans | 550ms open / 300ms close |
| Text selection | yellow marker rects with a little wobble and grain | per frame |
| JA / Sound | language swap (layered copy), synthesized soft cues after first touch | — |

## Assets (all made for this page)
- Places, people, cover, stamps, guest-card paper, notes: drawn in code (canvas), my own designs and invented places.
- Film drawer: 182 photographs rendered locally with SDXL 1.0 inpainting (whole-frame mask, OpenRAIL++-M; `tools/sdxl_gen.py`).
  - All people in them are invented.
  - Prompts and seeds come from `tools/make_photos.py jobs` (35mm film look; portraits / everyday / landscapes; about a quarter black-and-white).
  - `tools/make_photos.py build` balances the colour frames toward the original's cooler daylight and writes WebP sizes.
  - Frames 010, 069, 125, 138 and 174 are re-rendered with no film-stock names and no signage: the first renders drew a real film brand or invented shop lettering.
- Avatars, favicon, 4 client logos, sticker pack: hand-written SVG (`assets/`). No images, logos, models or audio from the original.

## Fonts
- Plus Jakarta Sans and Gabarito (Google Fonts, OFL) — same families as the original.
- Amatic SC Bold (Google Fonts, OFL) for the cover lettering (the original letters its cover by hand in code; this is the closest free brush-capitals face).
- Handwriting uses the same system stack as the original ("Bradley Hand", "Segoe Print", cursive).

## Deliberate differences
- Identity: "Your Studio", invented places (Kiln & Kettle, Paper Lantern Books, Tram Stop 9 …), invented clients, course and notes; title "LAST SPOTTED".
- Scenes are simpler than the original's hand-tuned ones (fewer props, no crows / rare street events), drawn as explicit sheets instead of auto-cut layers.
- Notes and posts are stored in localStorage (no guestbook server). Language switch has no letter-scramble effect. The photo viewer is simplified.
- Like the original, the notes rack keeps the paper of the light it loaded in.

Review pass (main session): the original's photography archive is 182 real film photographs, while the rebuild had 48 flat painted frames, so the drawer is now 182 locally rendered film frames led by a landscape black-and-white print as in the original. The filter "People" is renamed "Portraits" to match. The colour frames are white-balanced toward neutral and given a little more colour and contrast; they are still a touch hazier than the original's bright daylight film.
