#!/usr/bin/env python3
"""Image jobs for the work grid: photographic / 3D-render media made locally (SDXL, see README "Art").

  python3 tools/make_ai_jobs.py            -> _work/ai/jobs.json  (tiles tNN, gallery gNN)
  <inpaint-venv>/bin/python <ditto-real-art>/tools/sdxl_gen.py _work/ai/jobs.json _work/ai
  <ditto-real-art>/.venv/bin/python <ditto-real-art>/tools/local.py cut _work/ai/tNN.png _work/ai/tNN_cut.png   (cutout tiles)
  python3 tools/make_assets.py             -> uses _work/ai/*.png when present, code-drawn art otherwise

UI screens and patterns stay code-drawn. Posters get a photographic key visual under the code-set title.
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '_work', 'ai'); os.makedirs(OUT, exist_ok=True)
DATA = json.loads(re.sub(r'^window\.YS=|;\s*$', '', open(os.path.join(ROOT, 'js', 'data.js')).read().strip()))

# Same palettes as make_assets.py (c1 main, c2 light, c3 accent).
PALETTES = [((242, 196, 74), (198, 78, 46), (30, 24, 28)), ((90, 170, 230), (236, 240, 245), (20, 40, 80)),
            ((250, 120, 160), (255, 220, 230), (60, 20, 50)), ((60, 200, 140), (230, 250, 210), (10, 50, 40)),
            ((130, 100, 230), (240, 200, 255), (30, 20, 70)), ((240, 90, 50), (255, 210, 150), (50, 20, 10)),
            ((40, 60, 70), (200, 220, 225), (240, 120, 70)), ((250, 230, 90), (40, 40, 40), (240, 90, 120)),
            ((120, 200, 230), (20, 60, 120), (255, 255, 255)), ((210, 170, 120), (250, 240, 225), (90, 60, 40)),
            ((230, 60, 70), (250, 240, 240), (30, 30, 60)), ((80, 110, 60), (220, 230, 190), (250, 180, 60)),
            ((30, 30, 34), (240, 240, 240), (255, 70, 30)), ((255, 160, 40), (40, 120, 200), (250, 250, 250)),
            ((170, 220, 200), (250, 120, 90), (30, 60, 60)), ((200, 210, 230), (60, 80, 140), (250, 200, 120))]
NAMES = [('mustard yellow', (230, 190, 60)), ('burnt orange', (210, 90, 40)), ('near black', (25, 25, 28)), ('sky blue', (100, 170, 230)),
         ('off white', (238, 238, 240)), ('navy', (20, 40, 90)), ('hot pink', (250, 110, 160)), ('blush pink', (255, 215, 225)),
         ('plum', (70, 25, 55)), ('mint green', (70, 200, 140)), ('pale lime', (225, 245, 200)), ('deep green', (15, 55, 40)),
         ('violet', (130, 100, 230)), ('lilac', (235, 200, 255)), ('indigo', (35, 25, 80)), ('tangerine', (240, 100, 50)),
         ('peach', (255, 205, 150)), ('dark brown', (55, 25, 12)), ('slate', (45, 60, 70)), ('pale grey blue', (200, 215, 225)),
         ('coral', (240, 120, 80)), ('lemon yellow', (250, 230, 90)), ('charcoal', (45, 45, 45)), ('cyan', (120, 200, 230)),
         ('cobalt blue', (30, 70, 140)), ('white', (255, 255, 255)), ('sand', (210, 175, 125)), ('cream', (250, 240, 225)),
         ('red', (225, 55, 65)), ('olive', (85, 110, 60)), ('amber', (250, 180, 60)), ('seafoam', (170, 220, 200))]


def cname(c):
    return min(NAMES, key=lambda n: sum((a - b) ** 2 for a, b in zip(n[1], c)))[0]


OBJS = ['perfume bottle', 'sneaker', 'pair of headphones', 'ceramic mug', 'skincare pump bottle', 'soda can', 'wrist watch',
        'retro film camera', 'desk lamp', 'portable speaker', 'sunglasses', 'glass vase', 'game controller', 'electric toothbrush']
CREATURES = ['round fluffy monster', 'tiny robot', 'bean-shaped blob creature', 'cartoon cat astronaut', 'friendly ghost', 'chubby dragon']
SHAPES = ['spheres and torus rings', 'twisted ribbons', 'stacked soft cubes', 'melting blobs', 'inflated balloon letters shapes', 'glass prisms',
          'wavy tubes', 'pill capsules']
SCENES = ['a desert road at golden hour', 'a misty pine forest', 'a neon-lit city street at night in the rain', 'snowy mountains under a pink sky',
          'a calm lake with a wooden pier', 'an empty basketball court at dusk', 'ocean waves crashing on black rocks', 'a rooftop at sunset over a city']
POSTER = ['a sprinter mid-stride on a track, motion blur', 'a skateboarder in the air against the sky', 'a concert crowd with stage lights',
          'a dancer in a flowing dress', 'a footballer kicking a ball, stadium lights', 'a model in an oversized jacket, studio flash',
          'a racing car on a wet track', 'a boxer wrapping hands in a gym', 'a surfer on a big wave', 'a DJ behind decks with lasers']
NEG_PHOTO = 'text, letters, watermark, logo, signature, border, frame, blurry, deformed, lowres, grey background, beige background, dull colours'
NEG_3D = 'text, letters, watermark, logo, signature, border, frame, photo of a person, blurry, lowres, grey background, beige background, dull colours'


def prompt(kind, pal, i):
    c1, c2, c3 = (cname(c) for c in PALETTES[pal])
    if kind == 'product':
        return (f'vivid {c1} background, colour-blocked advertising set, product photograph of a {OBJS[i % len(OBJS)]} in {c3} and {c2}, '
                f'on a seamless {c1} backdrop, bold saturated colours, soft contact shadow, crisp detail, commercial campaign', NEG_PHOTO)
    if kind == 'cutout':
        return (f'product photograph of a single {OBJS[(i * 5 + 3) % len(OBJS)]} in {c1}, centered, whole object in frame, '
                f'isolated on a plain pure white background, studio lighting, crisp detail', NEG_PHOTO)
    if kind == 'character':
        return (f'vivid {c1} background, cute stylized 3D character, a {CREATURES[i % len(CREATURES)]} in {c2} and {c3}, glossy toy figure, '
                f'soft studio light, bold saturated colours, octane render, high detail', NEG_3D)
    if kind == 'abstract':
        return (f'vivid {c1} background, abstract 3D render of glossy {SHAPES[i % len(SHAPES)]} in {c2} and {c3}, bold saturated colours, '
                f'soft global illumination, minimal art direction, high detail', NEG_3D)
    if kind == 'landscape':
        return f'cinematic wide photograph of {SCENES[i % len(SCENES)]}, {c1} tones, film grain, editorial, high detail', NEG_PHOTO
    if kind == 'poster':
        return (f'bold campaign key visual photograph, {POSTER[i % len(POSTER)]}, strong {c1} colour grade, dramatic lighting, '
                f'negative space at the top, editorial advertising', NEG_PHOTO)
    return None


RESEED = {32}  # first render drew stray lettering
jobs = {}
for p in DATA['projects']:
    if p['atlas'] > 1:
        continue
    pr = prompt(p['kind'], p['pal'], p['id'])
    if pr:
        jobs[f"t{p['id']:02d}"] = {'prompt': pr[0], 'neg': pr[1], 'w': 1024, 'h': 1024, 'seed': 7000 + p['id'] + (1 if p['id'] in RESEED else 0)}
        if p['kind'] in ('product', 'character', 'abstract'): jobs[f"t{p['id']:02d}"].update(bg=list(PALETTES[p['pal']][0]), strength=0.9)
GK = ['product', 'abstract', 'landscape', 'character', 'ui', 'cutout', 'pattern', 'product']
for g in range(24):
    pr = prompt(GK[g % len(GK)], (g * 5) % len(PALETTES), 30 + g)
    if pr:
        jobs[f'g{g:02d}'] = {'prompt': pr[0], 'neg': pr[1], 'w': 1024, 'h': 1024, 'seed': 9000 + g}
        if GK[g % len(GK)] in ('product', 'character', 'abstract'): jobs[f'g{g:02d}'].update(bg=list(PALETTES[(g * 5) % len(PALETTES)][0]), strength=0.9)
# These came out as near-empty colour fields at strength 0.9: give the subject more room, new seed.
for n in ('t03', 't16', 't31', 't48', 't61', 't62', 'g11'):
    jobs[n].update(strength=0.96, seed=jobs[n]['seed'] + 100)
jobs['t03'].update(strength=0.99, seed=jobs['t03']['seed'] + 100)  # still empty at 0.96
json.dump(jobs, open(os.path.join(OUT, 'jobs.json'), 'w'), indent=1)
print(len(jobs), 'jobs ->', os.path.join(OUT, 'jobs.json'))
