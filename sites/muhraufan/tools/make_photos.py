"""The film drawer: 182 frames made locally (SDXL inpainting 1.0, whole-frame mask; OpenRAIL++-M).

  python3 make_photos.py jobs  OUT.json        # write the job list (prompts, sizes, seeds)
  python3 make_photos.py build RAW_DIR SITE [META.json] [rebate 0|1]   # write assets/photos/{f,t}/NNN.webp + js/photos-list.js

Render the jobs with tools/sdxl_gen.py OUT.json RAW_DIR (local SDXL; Ollama 0.40.25 dropped Z-Image), or local.py gen when Z-Image works.
"""
import json, os, random, sys

N = 182
PEOPLE = [
    'a young woman in a white shirt sitting by a train window, looking out',
    'an old man resting on a park bench, hands folded',
    'two friends laughing on a seaside promenade',
    'a child in a yellow raincoat jumping in a puddle',
    'a woman holding a paper cup on a ferry deck, wind in her hair',
    'a man in a knitted cap fishing off a concrete pier',
    'a grandmother hanging laundry on a balcony',
    'a teenager on a bicycle waiting at a level crossing',
    'a couple walking away along a snowy path',
    'a portrait of a young man with a film camera, soft window light',
    'a girl blowing out a match in a dim kitchen',
    'a street vendor turning skewers over charcoal, smoke rising',
    'a boy and his dog on a grassy embankment',
    'a woman reading on a bus, late afternoon sun on her face',
    'kids building a snowman in a schoolyard',
    'a man in a long coat crossing an empty street at dusk',
    'an elderly couple sharing an umbrella in light rain',
    'a barber resting in a chair in his empty shop',
    'a portrait of a woman in a wool coat against a pale wall',
    'swimmers in the sea seen from far away, tiny figures',
    'a family picnic under a tree, seen from a distance',
    'a cook leaning in a back doorway on a break',
    'a portrait of a smiling old fisherman, weathered face',
    'a young woman standing in a field of tall grass',
]
EVERYDAY = [
    'a small harbour full of white fishing boats',
    'a quiet convenience store glowing at night on an empty corner',
    'laundry drying between two old apartment buildings',
    'a row of bicycles parked by a canal',
    'a train interior with afternoon light across empty seats',
    'a crowded morning market with fruit crates',
    'a narrow back alley with potted plants and pipes',
    'a bus stop shelter in the rain',
    'a cat sleeping on a sunlit wall',
    'a kitchen table with a teapot and oranges, window light',
    'rooftops and water tanks seen from a high window',
    'a level crossing with the barrier down, evening light',
    'an empty playground in fog',
    'a ferry terminal waiting room with plastic chairs',
    'a vending machine glowing beside a dark road',
    'a shop window with mannequins at dusk',
    'power lines over a quiet residential street',
    'a ramen counter seen from the doorway, steam in the air',
    'an old wooden house with a sliding door, plants outside',
    'a station platform at night, one train waiting',
    'a parking lot with long evening shadows',
    'a hallway in an apartment block, sunlight on the floor',
    'a cafe table by a window, two empty cups',
    'a bridge over a river with joggers, early morning',
]
LAND = [
    'a calm grey sea with a distant island',
    'a beach with a few figures far away, low clouds',
    'a snowy field with a single tree',
    'rice fields after harvest, mountains behind',
    'a lake with mist and a wooden boat',
    'a long empty road through farmland',
    'a volcano on the horizon across a bay',
    'pine trees on a rocky coast',
    'a river valley in autumn',
    'sand dunes with footprints',
    'a lighthouse on a breakwater at sunset',
    'a hillside of tea bushes in rows',
    'a frozen lake with people walking on it, far away',
    'a meadow at dusk with a power pylon',
    'the sea seen through a gap between two buildings',
    'a quiet country train line through tall grass',
    'clouds over flat marshland',
    'a mountain road with a guardrail and fog',
]
LIGHT = ['soft morning light', 'overcast daylight', 'late afternoon golden light', 'blue hour', 'bright midday sun', 'hazy winter light', 'just after rain']
STOCK = ['Kodak Portra 400', 'Fujifilm Superia 400', 'Kodak Gold 200', 'Fujifilm Pro 400H', 'Kodak Ektar 100']
BW = ['Ilford HP5', 'Kodak Tri-X 400']
TITLE = ['Low tide', 'Tuesday light', 'Bus shelter', 'Kitchen window', 'Late ferry', 'Wash day', 'Quiet field', 'Corner shop',
         'First frost', 'Two of them', 'After rain', 'Long shadow', 'Harbour fog', 'Back lane', 'Noon walk', 'Orchard edge']


NO_SIGNS = {10, 69, 125, 138, 174}
# Shopfront subjects kept inventing lettering even with 'no signs': these frames get subjects without any signage.
NEW_SUBJ = {69: 'an empty street corner at night under one warm streetlight, wet pavement',
            125: 'a quiet harbour at night, one lamp on the pier, boats on still water',
            138: 'a row of flower pots on a sunny windowsill, lace curtain'}


def jobs(out):
    R = random.Random(556)
    J, meta = {}, []
    pools = {'portraits': PEOPLE, 'everyday': EVERYDAY, 'landscapes': LAND}
    cats = ['portraits'] * 56 + ['everyday'] * 66 + ['landscapes'] * 60
    R.shuffle(cats)
    used = {k: 0 for k in pools}
    for i in range(N):
        cat = cats[i]
        pool = pools[cat]
        subj = pool[(used[cat] * 7 + i) % len(pool)]
        used[cat] += 1
        subj = NEW_SUBJ.get(i, subj)
        bw = R.random() < .27
        o = R.random()
        if cat == 'portraits' and o < .45 or o < .22:
            w, h, ar = 512, 768, (2, 3)
        elif o > .93:
            w, h, ar = 640, 640, (1, 1)
        else:
            w, h, ar = 768, 512, (3, 2)
        light = R.choice(LIGHT)
        if bw:
            p = f'black and white 35mm film photograph, {R.choice(BW)}, {subj}, {light}, deep blacks, visible grain, candid, full frame image with no border, no text'
        else:
            p = f'35mm film photograph, {R.choice(STOCK)}, {subj}, {light}, natural faded colors, fine film grain, candid everyday moment, full frame image with no border, no text'
        seed = 5000 + i * 13
        if i in NO_SIGNS:  # these drew a real film brand or invented lettering on signs: no stock names, no signage
            p = p.replace(f'{p.split(", ")[1]}, ', '', 1) + ', plain storefronts and machines with no signs, no lettering, no logos'
            seed += 1
        name = f'{i:03d}'
        J[name] = {'prompt': p, 'w': w, 'h': h, 'seed': seed, 'steps': 8}
        meta.append({'i': i, 'cat': cat, 'bw': bw, 'w': ar[0], 'h': ar[1], 'title': f'{TITLE[i % len(TITLE)]} {i + 1:03d}'})
    json.dump(J, open(out, 'w'), indent=1)
    json.dump(meta, open(out.replace('.json', '_meta.json'), 'w'), indent=1)
    print(len(J), 'jobs ->', out)


def trim(im):
    """Cut a dark film rebate if the model drew one (rows/cols whose mean is near black)."""
    import numpy as np
    a = np.asarray(im.convert('L'), dtype=float)
    H, W = a.shape
    def edge(vals, lim):
        n = 0
        while n < lim and vals[n] < 28:
            n += 1
        return n
    t, b = edge(a.mean(1), H // 8), edge(a.mean(1)[::-1], H // 8)
    l, r = edge(a.mean(0), W // 8), edge(a.mean(0)[::-1], W // 8)
    if t + b + l + r:
        pad = 3
        im = im.crop((l + pad if l else 0, t + pad if t else 0, W - (r + pad if r else 0), H - (b + pad if b else 0)))
    return im


def build(raw, site, meta=None, rebate='0'):
    """rebate='1' trims a dark film rebate (Z-Image drew one now and then; SDXL frames have none)."""
    from PIL import Image, ImageEnhance
    meta = json.load(open(meta or os.path.join(raw, 'jobs_meta.json')))
    # The hero's 'last shot' print shows frame 0: lead with a landscape black-and-white frame, like the original.
    lead = next((k for k, m in enumerate(meta) if m['bw'] and m['w'] > m['h'] and os.path.exists(os.path.join(raw, f"{m['i']:03d}.png"))), 0)
    meta = [meta[lead]] + meta[:lead] + meta[lead + 1:]
    fd, td = os.path.join(site, 'assets/photos/f'), os.path.join(site, 'assets/photos/t')
    os.makedirs(fd, exist_ok=True); os.makedirs(td, exist_ok=True)
    out = []
    for m in meta:
        src = os.path.join(raw, f"{m['i']:03d}.png")
        if not os.path.exists(src):
            continue
        im = Image.open(src).convert('RGB')
        if rebate == '1': im = trim(im)
        # Crop back to the frame's ratio after trimming.
        W, H = im.size; ar = m['w'] / m['h']
        if W / H > ar: nw = round(H * ar); im = im.crop(((W - nw) // 2, 0, (W - nw) // 2 + nw, H))
        else: nh = round(W / ar); im = im.crop((0, (H - nh) // 2, W, (H - nh) // 2 + nh))
        if m['bw']: im = im.convert('L').convert('RGB')
        else:  # the original's colour frames are cooler and livelier: partial grey-world balance, then a little colour
            import numpy as np
            a = np.asarray(im, float); mean = a.reshape(-1, 3).mean(0); gain = (mean.mean() / mean) ** 0.75
            im = Image.fromarray(np.clip(a * gain, 0, 255).astype('uint8'))
            im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.5)).enhance(1.08)
        name = f"{m['i']:03d}.webp"
        im.resize((900, round(900 / ar)), Image.LANCZOS).save(os.path.join(fd, name), quality=80, method=6)
        im.resize((320, round(320 / ar)), Image.LANCZOS).save(os.path.join(td, name), quality=78, method=6)
        out.append({k: m[k] for k in ('cat', 'bw', 'w', 'h', 'title')} | {'f': name})
    js = '/* The film drawer, made by tools/make_photos.py. Frames: Z-Image Turbo, rendered locally. */\nwindow.PHOTO_LIST = ' + json.dumps(out, separators=(',', ':')) + ';\n'
    open(os.path.join(site, 'js/photos-list.js'), 'w').write(js)
    print(len(out), 'frames ->', site)


if __name__ == '__main__':
    {'jobs': jobs, 'build': build}[sys.argv[1]](*sys.argv[2:])
