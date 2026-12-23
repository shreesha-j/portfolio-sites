# #555 sixg — "Your Studio", a ditto of 6g-studio.com

A white world with a faint curved grid. A figure falls in the middle, and a spiral of project cards turns round him. Scrolling turns the spiral like a screw. About, Clients and Contact are panels over the same world, and a project opens in a lightbox.
Open `index.html` (served at `/sites/sixg/`). Routes are hashes: `#about`, `#clients`, `#contact`, `#work/<slug>`.

Files: `index.html`, `css/style.css`, `js/app.js` (boot, routes, panels, input, frame loop), `js/world.js` (both WebGL canvases, grid, cards, lens pass, glass marks), `js/figure.js` (the procedural figure and its shader looks), `js/cards.js` (invented projects + canvas card art), `js/ui.js` (tweens, clocks, cursor tags, sound, brand swaps).

## Interactions

| Trigger | Effect | Timing |
|---|---|---|
| Load | Pink `#ff295e` loader. The mark flies in from the camera (3D tilt), holds, then flies through the camera. The pink lifts. | in ≈0.85 s, out 0.32 s, fade 0.7 s |
| After the loader | The figure appears head to feet behind a blocky front that burns pink. Cards fade in and pull in from a wide burst. UI rises (mask-rise, `--home-left` 1.9 s, `--home-right` 2.14 s). | sweep 0.8 s; cards 0.45 s fade + 1.5 s burst |
| Wheel / touch drag (Works) | The card helix screws: it turns 0.35 rad and rises 1.6 units per scroll unit, with inertia. The grid drifts at 0.06/0.2 of that. It also falls slowly on its own. | smoothing k = 3.2/s |
| Hover a card | No more depth fade. "View work" tag with icon. Cursor pointer. | tag 0.42 s, clip-path reveal |
| Press / click a card | The card swells (press), then the lightbox opens: blur backdrop, squash-and-blur drop-in, shots sharpen from a blur. Left half / right half show the "Previous work" / "Next work" tags and step projects. Clicking outside shows "Close". Esc and arrow keys work. Wheel scrolls the reel. | 0.55 s in, 0.3 s out |
| Drag the figure (Works) | He spins and tips (0.011 rad/px yaw, 0.004 pitch, tip ±0.5). Friction 2.2/s, then he levels and turns back to face you. | — |
| Cursor across him | A pixel-blocky red→pink trail that follows speed | per frame |
| Filters (right, desktop) | The arrow moves to the chosen filter. The cards melt into the ground, then the new set bursts in. Phone: a glass "Featured work +" pill opens a glass panel (drop-in) with a Close button. | 0.35 s melt |
| Clients logos | 3 invented marks. One slot at a time pixelates out and the next pixelates in. | every 2.6 s, 0.64 s swap |
| About | Cards melt. He sweeps into **glass** that bends the page behind him, with an RGB split. "YOURSTUDIO®" letters rise one by one. Wheel scrolls the bio, whose lines flow round his live silhouette. Hovering him shows "Break glass"; a click cracks the glass at that point (Voronoi shards). Taller edge blur with RGB split. | letters 1.1 s + 55 ms each |
| Clients | The ground turns pink. He sweeps back to cloth. Two columns of names on a cosine wave (amplitude ≈ 9vw, period 0.67 vh). The line nearest the centre turns black. They drift and scroll with the wheel. A "Wave / Index" switch shows the index of small columns. | ground 0.6 s; lines rise 1.1 s staggered |
| Contact | Mail and phone rise in. Three glass copies of the studio mark (extruded) float round him and bend the words behind. "Send email" / "Call the studio" tags. | `--in-2` |
| Zero gravity switch | Squash-and-stretch knob. The whole page flips through a difference layer (black world). Cards tumble and the figure tumbles. | knob 0.42 s |
| Sound | Off by default. The cursor says "Click to enable sound", and the first click turns it on. Live WebAudio wind and hum, plus a rush that follows scroll speed. The nav chip's wave follows the audio. | — |
| Nav | Live clocks for Lisbon and Tokyo. A dotted mark slides under the active link. The nav and foot sit in a difference blend against the ground colour. | 0.5 s |
| Lens | The top and bottom 12% of the WebGL frame are stretched and colour-split (post pass). There are CSS backdrop-blur bands at both edges. | — |

## Assets and licences
- **Figure**: procedural (lathed tubes and spheres in three.js). There is no scan, model, photo or face; it is a faceless mannequin with a visor, beanie, puffer suit and glossy pink sneakers.
- **Card art**: drawn at runtime on canvas (`js/cards.js`, ~45 visuals across 22 invented projects and clients). 8 photo backgrounds in `assets/art/p1–p8.jpg` were generated locally with Z-Image Turbo (`x/z-image-turbo` via Ollama; own output, no people).
- **Logo / favicon / brand marks / glass marks**: our own "Your Studio" mark (`index.html` SVG, `assets/favicon.svg`), extruded at runtime.
- **Libraries**: three.js r170 (MIT, `vendor/three.module.min.js`, `vendor/RoomEnvironment.js`, `vendor/BufferGeometryUtils.js`). No original images, video, audio, 3D, logos or code are used.

## Fonts
- The reference uses Eurostile Bold, which is commercial. Our stand-in is **Saira** (wght 500, SIL OFL, Google Fonts), the closest free match in width and squared rounds.
- The About wordmark uses **Saira Extra Condensed** 400 (SIL OFL), which matches the condensed outline letters.

## Deliberate differences
- **Identity**: the brand is Your Studio, the cities are Lisbon/Tokyo, and all copy, projects, clients, mail (`hi@yourstudio.test`) and phone (`+00 …`) are invented.
- **Figure**: a stylised mannequin instead of a 3D-scanned person. Its pose, size, placement, looks (cloth / glass / pink burn) and motion follow the reference. Cards are not reflected in his sneakers or visor.
- **Not built**: the 404 arcade mini-game and the coin easter egg in the About ® (neither is linked from the home page). The About scroll clamps at the end instead of cycling back to the hero.
- **Routing**: hash routes instead of server paths, because the folder is served statically.
- **Timing**: the loader timing is matched to the reference's typical load (logo ≈1.6 s → reveal ≈3.5 s), not to real asset progress.

## Verification
- Same 38-step list (load, scroll, card hover/press, trail, filters, lightbox open/step/close, zero gravity, About scroll/crack, Clients wave/index, Contact tags, back to Works, sound) run on both sites. Paired in 5 rounds; `ERRORS: []` every round.
- Main fixes along the way: the lens pass was missing its sRGB output, which made everything too dark. The figure's proportions, pose and scale were corrected. The nav difference colour on pink was fixed. Also fixed: card density (sets repeated to fill the helix), About wordmark sizing and flow gaps, the clients line entrance and index fill, the glass staying white on pink, the drift of the idle yaw, contact mark placement on phones, and the phone camera distance.
- Phone 390×844 and a DPR=2 crop check are in `check/`: `pair.jpg` (desktop), `phone.jpg`, `pair_2x.jpg`. Lightbox photos come from 768 px art, so at 2x they are slightly soft. Canvas text and UI are crisp.

Review pass (main session): the loader mark now arrives within 0.4 s, holds, and flies out at about 2 s so the figure burns in at about 2.4 s, matching the original (it used to wait 1.5 s and leave at 2.8 s). Main open gap: the original's figure is a photographic 3D scan of a real person; ours is a stylised mannequin (a realistic replacement needs a freely licensed human model).
