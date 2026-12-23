#!/usr/bin/env python3
"""Your Studio work-grid assets: invented project data + the composed campaign key visuals.

Writes (relative to sites/phantom/):
  js/data.js                      projects (page colour bg/fg, kind, nearest-colour list), clients, zones (window.YS)
  assets/media-rgb-{0,1,2}.jpg    2040x2040 atlases, 6x6 cells of 340 (colour); atlas 2 = the "video" cells
  assets/media-alpha-{0,1,2}.jpg  matching alpha masks (white = media)
  assets/art/tNN.webp             each project's key visual (case-study pages)
  assets/hero/tNN.webp            16:9 case-study hero in the project's colour world
  assets/gallery-NN.jpg           About-page pool
Renders come from tools/make_ai_jobs.py + tools/gen_art.py (_work/art/*.png); type and mock-ups from tools/compose.py.
"""
import json, os, random, re
from PIL import Image, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'assets'); os.makedirs(A, exist_ok=True)
SF = '/System/Library/Fonts/'; SUP = SF + 'Supplemental/'
FONTS = [(SF + 'Helvetica.ttc', 1), (SUP + 'Futura.ttc', 2), (SUP + 'Impact.ttf', 0), (SUP + 'Georgia Bold.ttf', 0),
         (SUP + 'DIN Condensed Bold.ttf', 0), (SUP + 'Arial Black.ttf', 0), (SF + 'Avenir Next.ttc', 2), (SUP + 'Didot.ttc', 1)]

def font(i, size):
    p, idx = FONTS[i % len(FONTS)]
    try: return ImageFont.truetype(p, size, index=idx)
    except Exception: return ImageFont.truetype(SF + 'Helvetica.ttc', size)

# ---------------------------------------------------------------- data
TITLES = """Night Bloom|Paper Planets|Signal Garden|Field Notes Live|Glass House Tour|Weather Machine|Echo Chamber|The Quiet Lab|Orbit Club|Salt & Static|Late Train Home|Soft Machines|Neon Harvest|Low Tide Radio|The Long Table|Small Giants|Copper Sky|Open Studio|Lucky Numbers|Second Nature|Pocket Worlds|Fold & Form|Night Shift|Sound Garden|Tiny Rituals|The Map Room: Lost Cities|Fresh Ground|Island Time|Kite Season|Bright Corners|Common Ground|Moon Market|Shape Shifters|Velvet Hour|Window Seat|Mirror Maze|Golden Hour Club|Hidden Rooms|Room To Grow|The Big Melt|Wild Cards|Parallel Lines|Daydream Engine|Cloud Run|First Light|Loud Library|Slow Fashion Week|Free Fall|Home Turf|Pixel Picnic|After Hours|Moving Pictures|Inner Circle|Spare Parts|Blue Hour|The Lost Sock|Paper Trail|Sugar Rush|Grand Tour|Night Swim|Open Water|Odd Jobs|Plant Power|Back Stage|Rain Check|New Horizons|The Daily Loop|Fast Forward|Starter Kit|House Rules|Rough Cut|Field Day|Glow Up|Deep End|Hot Pursuit|Mood Board|Cold Brew Club|Brave New Desk|Long Weekend|Snow Globe|Paper Moon|Side Quest|Rocket Science|True North|Silver Lining|Kitchen Table|Joy Ride|Open Season|Still Life Live""".split('|')
assert len(TITLES) == 89, len(TITLES)

# logo styles are drawn at runtime on canvas (labels.js): font, weight, italic, case, mark
CLIENTS = [
    ('Northwind', 'Inter Tight', 700, 0, 'none', 'circle'), ('Halden', 'Georgia', 700, 0, 'upper', 'none'),
    ('Kiln & Co.', 'Inter Tight', 500, 0, 'none', 'none'), ('Moro Audio', 'DM Mono', 500, 0, 'upper', 'bars'),
    ('Larkspur', 'Georgia', 400, 1, 'none', 'none'), ('Atlas Rail', 'Inter Tight', 800, 0, 'upper', 'square'),
    ('Cobalt', 'Inter Tight', 800, 1, 'lower', 'none'), ('Brightwell', 'Inter Tight', 400, 0, 'none', 'star'),
    ('Odeon Labs', 'DM Mono', 400, 0, 'none', 'dot'), ('Fable Foods', 'Georgia', 700, 1, 'none', 'none'),
    ('Tandem', 'Inter Tight', 700, 0, 'upper', 'tri'), ('Marrow', 'Inter Tight', 500, 0, 'lower', 'grid'),
    ('Solace', 'Georgia', 400, 0, 'upper', 'none'), ('Vantage', 'Inter Tight', 800, 0, 'none', 'none'),
    ('Pallas', 'DM Mono', 500, 0, 'upper', 'none'), ('Quarry', 'Inter Tight', 700, 1, 'none', 'circle')]
FEATURES = ['3d', 'ad', 'ai', 'application', 'brand', 'campaign', 'cms', 'content', 'event', 'experiential', 'film',
            'game', 'illustration', 'motion', 'photography', 'physical', 'positioning', 'social', 'tool', 'website']
PALETTES = [((242, 196, 74), (198, 78, 46), (30, 24, 28)), ((90, 170, 230), (236, 240, 245), (20, 40, 80)),
            ((250, 120, 160), (255, 220, 230), (60, 20, 50)), ((60, 200, 140), (230, 250, 210), (10, 50, 40)),
            ((130, 100, 230), (240, 200, 255), (30, 20, 70)), ((240, 90, 50), (255, 210, 150), (50, 20, 10)),
            ((40, 60, 70), (200, 220, 225), (240, 120, 70)), ((250, 230, 90), (40, 40, 40), (240, 90, 120)),
            ((120, 200, 230), (20, 60, 120), (255, 255, 255)), ((210, 170, 120), (250, 240, 225), (90, 60, 40)),
            ((230, 60, 70), (250, 240, 240), (30, 30, 60)), ((80, 110, 60), (220, 230, 190), (250, 180, 60)),
            ((30, 30, 34), (240, 240, 240), (255, 70, 30)), ((255, 160, 40), (40, 120, 200), (250, 250, 250)),
            ((170, 220, 200), (250, 120, 90), (30, 60, 60)), ((200, 210, 230), (60, 80, 140), (250, 200, 120))]

rng = random.Random(557)
zones = ['experience'] * 49 + ['communication'] * 31 + ['product'] * 9
rng.shuffle(zones)
years = [2026] * 10 + [2025] * 18 + [2024] * 16 + [2023] * 14 + [2022] * 10 + [2021] * 9 + [2020] * 5 + [2019] * 4 + [2017] * 3
KSEQ = ['product'] * 14 + ['cutout'] * 11 + ['poster'] * 10 + ['ui'] * 7 + ['character'] * 6 + ['abstract'] * 8 + ['landscape'] * 8 + ['pattern'] * 8
rng.shuffle(KSEQ)
for _ in range(400):  # avoid equal kinds next to each other in the 6-wide atlas order
    for i in range(1, 72):
        if KSEQ[i] == KSEQ[i - 1] or (i >= 6 and KSEQ[i] == KSEQ[i - 6]):
            j = rng.randrange(72); KSEQ[i], KSEQ[j] = KSEQ[j], KSEQ[i]
projects = []
for i, t in enumerate(TITLES):
    c = CLIENTS[rng.randrange(len(CLIENTS))]
    n = rng.choice([1, 2, 2, 3, 3])
    feats = sorted(rng.sample(FEATURES, n), key=FEATURES.index)
    atlas = 0 if i < 36 else (1 if i < 72 else 2)
    cell = i % 36
    projects.append(dict(id=i, slug=re.sub(r'[^a-z0-9]+', '-', t.lower().replace('&', 'and')).strip('-'), title=t, client=c[0], zone=zones[i],
                         features=feats, year=years[i], atlas=atlas, cx=cell % 6, cy=cell // 6, pal=i % len(PALETTES),
                         kind=KSEQ[i] if atlas < 2 else 'video', seed=1000 + i * 37))

# ---------------------------------------------------------------- key visuals (tools/art_concepts.py + compose.py)
import sys, colorsys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from art_concepts import CONCEPTS
import compose as K

S = 340  # atlas cell (2040 atlas, 6x6), like the reference
ART = os.path.join(ROOT, '_work', 'art')
for d in ('art', 'hero'): os.makedirs(os.path.join(A, d), exist_ok=True)


def load(name, size=1024):
    f = os.path.join(ART, name + '.png')
    if os.path.exists(f): return Image.open(f).convert('RGB').resize((size, size), Image.LANCZOS)
    return None


def compose_art(i):
    """the finished key visual at its own aspect (web mock-ups landscape, a few portrait), plus its media aspect"""
    c = CONCEPTS[i]; look = c['look']; n = f't{i:02d}'
    base = load(n) or K.canvas(c['cv'], 1024, 1024, i)
    if look == 'poster':
        cut = None
        if c['type']['st'] == 'behind' and os.path.exists(os.path.join(ART, n + '_cut.png')):
            cut = Image.open(os.path.join(ART, n + '_cut.png')).convert('RGBA').resize((1024, 1024), Image.LANCZOS)
        out = K.poster(base, c['type'], cut)
    elif look == 'pack' and c.get('doodle'):
        out = K.doodle(base, c['doodle'], i)
    elif look == 'social1':
        out = K.social1(base, load(c['ui']['img'], 832) or base, c['ui'], 1024)
    elif look == 'social3':
        out = K.social3([load(x, 832) or base for x in c['ui']['imgs']], c['ui'], 1024)
    elif look == 'app':
        out = K.app(base, load(f'c{i:02d}', 832) or base, c['ui'], 1024)
    elif look == 'web':
        H = int(1024 / c.get('asp', 1.36))
        return K.web(c['ui'], [load(x, 832) or base for x in c['ui']['imgs']], 1024, H)
    elif look == 'device':  # stage-2 scene; the code-drawn screen goes back on crisp
        sp = os.path.join(ART, 'cv', n + '_screen.png')
        if os.path.exists(sp):
            sc = K.warp(Image.open(sp), K.LAPTOP_SCREEN, 1024, 1024)
            out = base.convert('RGBA'); out.alpha_composite(sc); out = out.convert('RGB')
            for x0, y0, x1, y1 in c['ui'].get('scrub', []):  # wipe stray lettering: each row takes the colour just left of the box
                for y in range(y0, y1): out.paste(out.getpixel((x0 - 4, y)), (x0, y, x1, y + 1))
        else: out = base
    else:
        out = base
    a = c.get('asp', 1)
    if a < 1: out = out.crop((int(1024 * (1 - a) / 2), 0, int(1024 * (1 + a) / 2), 1024))
    return out


def tile(img):
    """centre the media in a square cell: (rgb, alpha) at 1024"""
    W, H = img.size; s = 1024 / max(W, H)
    im = img.resize((round(W * s), round(H * s)), Image.LANCZOS)
    rgb = Image.new('RGB', (1024, 1024)); al = Image.new('L', (1024, 1024), 0)
    x, y = (1024 - im.width) // 2, (1024 - im.height) // 2
    rgb.paste(im, (x, y)); al.paste(255, (x, y, x + im.width, y + im.height))
    return rgb, al


arts = {}
for at in (0, 1, 2):
    rgbA = Image.new('RGB', (S * 6, S * 6)); alA = Image.new('L', (S * 6, S * 6))
    for p in projects:
        if p['atlas'] != at: continue
        i = p['id']; art = compose_art(i); arts[i] = art
        c, m = tile(art)
        c = ImageEnhance.Brightness(ImageEnhance.Color(c).enhance(.82)).enhance(.96)  # grid tiles: the reference grid's saturation / value (measured on d03/d06/d07)
        rgbA.paste(c.resize((S, S), Image.LANCZOS), (p['cx'] * S, p['cy'] * S)); alA.paste(m.resize((S, S), Image.LANCZOS), (p['cx'] * S, p['cy'] * S))
        cc = CONCEPTS[i]
        h = colorsys.rgb_to_hsv(*[v / 255 for v in K.rgb(cc['hue'])])[0] if cc.get('hue') else K.dominant_hue(art)[0]
        p['hue'] = h; p['bg'], p['fg'] = K.page_colours(h); p['kind'] = cc['look']
        ty = cc.get('type', {}); p['focus'] = 0 if ty.get('pos') == 'top' else 1 if (ty.get('pos') == 'bottom' or ty.get('st') == 'corner') else .5
        art.save(f'{A}/art/t{i:02d}.webp', quality=84, method=5)
    rgbA.save(f'{A}/media-rgb-{at}.jpg', quality=90); alA.save(f'{A}/media-alpha-{at}.jpg', quality=92)

# case-study media: the project's own hero + the art of the projects nearest in colour
for p in projects:
    hd = lambda q: min(abs(q['hue'] - p['hue']), 1 - abs(q['hue'] - p['hue']))
    p['near'] = [q['id'] for q in sorted((q for q in projects if q['id'] != p['id']), key=hd)[:10]]
    c = CONCEPTS[p['id']]
    K.hero(arts[p['id']], p, c['look'], web_img=arts[p['id']] if c['look'] == 'web' else None).save(f"{A}/hero/t{p['id']:02d}.webp", quality=80, method=5)

# gallery pool (About page): a spread of the new key visuals
GAL = [3, 2, 0, 9, 1, 26, 8, 10, 12, 19, 25, 27, 21, 31, 36, 44, 39, 49, 57, 60, 63, 71, 78, 83]
for g, i in enumerate(GAL):
    K.cover(arts[i], 1024, 1024).save(f'{A}/gallery-{g:02d}.jpg', quality=86)

data = dict(clients=[dict(name=c[0], font=c[1], weight=c[2], italic=c[3], case=c[4], mark=c[5]) for c in CLIENTS],
            zones=['experience', 'product', 'communication'], features=FEATURES,
            projects=[{k: p[k] for k in ('id', 'slug', 'title', 'client', 'zone', 'features', 'year', 'atlas', 'cx', 'cy', 'kind', 'bg', 'fg', 'near', 'focus')} for p in projects])
open(os.path.join(ROOT, 'js', 'data.js'), 'w').write('window.YS=' + json.dumps(data, separators=(',', ':')) + ';\n')
print('projects', len(projects), 'atlases, art, heroes, gallery written')
