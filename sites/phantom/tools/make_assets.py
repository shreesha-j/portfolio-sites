#!/usr/bin/env python3
"""Your Studio work-grid assets: invented project data + code-drawn media atlases.

Writes (relative to sites/phantom/):
  js/data.js                      projects, clients, zones (window.YS)
  assets/media-rgb-{0,1}.jpg      2040x2040 atlases, 6x6 cells of 340 (colour)
  assets/media-alpha-{0,1}.jpg    matching alpha masks (white = media)
  assets/gallery-NN.jpg           pool of larger images for project pages
All art is drawn here with numpy/PIL (no third-party images).
"""
import json, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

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
TITLES = """Night Bloom|Paper Planets|Signal Garden|Field Notes Live|Glass House Tour|Weather Machine|Echo Chamber|The Quiet Lab|Orbit Club|Salt & Static|Late Train Home|Soft Machines|Neon Harvest|Low Tide Radio|The Long Table|Small Giants|Copper Sky|Open Studio|Lucky Numbers|Second Nature|Pocket Worlds|Fold & Form|Night Shift|Sound Garden|Tiny Rituals|The Map Room|Fresh Ground|Island Time|Kite Season|Bright Corners|Common Ground|Moon Market|Shape Shifters|Velvet Hour|Window Seat|Mirror Maze|Golden Hour Club|Hidden Rooms|Room To Grow|The Big Melt|Wild Cards|Parallel Lines|Daydream Engine|Cloud Run|First Light|Loud Library|Slow Fashion Week|Free Fall|Home Turf|Pixel Picnic|After Hours|Moving Pictures|Inner Circle|Spare Parts|Blue Hour|The Lost Sock|Paper Trail|Sugar Rush|Grand Tour|Night Swim|Open Water|Odd Jobs|Plant Power|Back Stage|Rain Check|New Horizons|The Daily Loop|Fast Forward|Starter Kit|House Rules|Rough Cut|Field Day|Glow Up|Deep End|Hot Pursuit|Mood Board|Cold Brew Club|Brave New Desk|Long Weekend|Snow Globe|Paper Moon|Side Quest|Rocket Science|True North|Silver Lining|Kitchen Table|Joy Ride|Open Season|Still Life Live""".split('|')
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
    projects.append(dict(id=i, slug=t.lower().replace('&', 'and').replace(' ', '-'), title=t, client=c[0], zone=zones[i],
                         features=feats, year=years[i], atlas=atlas, cx=cell % 6, cy=cell // 6, pal=i % len(PALETTES),
                         kind=KSEQ[i] if atlas < 2 else 'video', seed=1000 + i * 37))

# ---------------------------------------------------------------- drawing helpers
S = 340; SS = 2; W = S * SS

def grad(h, w, c1, c2, vertical=True):
    t = np.linspace(0, 1, h if vertical else w)[:, None] if vertical else np.linspace(0, 1, w)[None, :]
    t = np.broadcast_to(t, (h, w))[..., None]
    return np.array(c1, float) * (1 - t) + np.array(c2, float) * t

def inflate(mask, radius):
    """pillow-shade a boolean mask: returns height map and normals."""
    d = ndimage.distance_transform_edt(mask)
    h = np.sqrt(np.clip(1 - (1 - np.clip(d / radius, 0, 1)) ** 2, 0, 1)) * radius
    h = ndimage.gaussian_filter(h, 1.5)
    gy, gx = np.gradient(h)
    n = np.dstack([-gx, -gy, np.ones_like(h) * 0.9]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return h, n

def shade(mask, base, radius, light=(-0.5, -0.6, 0.62), spec=0.7, rim=0.25, tint=None):
    h, n = inflate(mask, radius)
    L = np.array(light); L /= np.linalg.norm(L)
    lam = np.clip((n * L).sum(2), 0, 1)
    H = L + np.array([0, 0, 1.0]); H /= np.linalg.norm(H)
    sp = np.clip((n * H).sum(2), 0, 1) ** 40 * spec
    rimv = (1 - n[..., 2]) ** 2 * rim
    col = np.array(base, float)[None, None] * (0.32 + 0.78 * lam[..., None]) + 255 * sp[..., None] + np.array(tint or (255, 255, 255)) * rimv[..., None]
    return np.clip(col, 0, 255)

def silhouette(kind, r, w):
    im = Image.new('L', (w, w), 0); d = ImageDraw.Draw(im); c = w / 2
    if kind == 'bottle':
        bw = w * 0.26; d.rounded_rectangle([c - bw / 2, w * 0.36, c + bw / 2, w * 0.9], radius=bw * 0.3, fill=255)
        d.rounded_rectangle([c - bw * 0.16, w * 0.12, c + bw * 0.16, w * 0.42], radius=bw * 0.1, fill=255)
        d.polygon([(c - bw / 2, w * 0.45), (c - bw * 0.16, w * 0.3), (c + bw * 0.16, w * 0.3), (c + bw / 2, w * 0.45)], fill=255)
    elif kind == 'can':
        d.rounded_rectangle([c - w * 0.15, w * 0.2, c + w * 0.15, w * 0.84], radius=w * 0.05, fill=255)
    elif kind == 'sphere':
        d.ellipse([c - w * 0.27, c - w * 0.27, c + w * 0.27, c + w * 0.27], fill=255)
    elif kind == 'pebble':
        d.ellipse([c - w * 0.33, c - w * 0.2, c + w * 0.33, c + w * 0.24], fill=255)
    elif kind == 'ring':
        d.ellipse([c - w * 0.3, c - w * 0.3, c + w * 0.3, c + w * 0.3], fill=255); d.ellipse([c - w * 0.14, c - w * 0.14, c + w * 0.14, c + w * 0.14], fill=0)
    elif kind == 'capsule':
        d.rounded_rectangle([c - w * 0.34, c - w * 0.12, c + w * 0.34, c + w * 0.12], radius=w * 0.12, fill=255)
        im = im.rotate(r.uniform(-40, 40), resample=Image.BICUBIC)
    elif kind == 'arch':
        d.rounded_rectangle([c - w * 0.22, w * 0.18, c + w * 0.22, w * 0.86], radius=w * 0.22, fill=255)
    elif kind == 'star':
        pts = [(c + math.cos(a) * (w * 0.32 if k % 2 == 0 else w * 0.15), c + math.sin(a) * (w * 0.32 if k % 2 == 0 else w * 0.15))
               for k, a in enumerate(np.linspace(-math.pi / 2, 1.5 * math.pi, 11)[:-1])]
        d.polygon(pts, fill=255)
    elif kind == 'creature':
        d.ellipse([c - w * 0.25, w * 0.3, c + w * 0.25, w * 0.86], fill=255)
        d.ellipse([c - w * 0.2, w * 0.14, c + w * 0.2, w * 0.5], fill=255)
        d.ellipse([c - w * 0.24, w * 0.1, c - w * 0.12, w * 0.26], fill=255); d.ellipse([c + w * 0.12, w * 0.1, c + w * 0.24, w * 0.26], fill=255)
    elif kind == 'mark':  # Your Studio "Y" mascot
        for ang, ln in ((0, 0.0), (-28, 1), (28, 1)):
            pass
        d.rounded_rectangle([c - w * 0.07, w * 0.45, c + w * 0.07, w * 0.86], radius=w * 0.07, fill=255)
        for s in (-1, 1):
            arm = Image.new('L', (w, w), 0); ad = ImageDraw.Draw(arm)
            ad.rounded_rectangle([c - w * 0.07, w * 0.12, c + w * 0.07, w * 0.56], radius=w * 0.07, fill=255)
            arm = arm.rotate(-s * 30, center=(c, w * 0.5), resample=Image.BICUBIC)
            im = Image.fromarray(np.maximum(np.array(im), np.array(arm)))
        im = im.filter(ImageFilter.GaussianBlur(w * 0.02)).point(lambda v: 255 if v > 110 else 0)
    elif kind == 'cube':
        s = w * 0.26
        d.polygon([(c, c - s), (c + s * 0.87, c - s / 2), (c + s * 0.87, c + s / 2), (c, c + s), (c - s * 0.87, c + s / 2), (c - s * 0.87, c - s / 2)], fill=255)
    return np.array(im) > 127

OBJS = ['bottle', 'can', 'sphere', 'pebble', 'ring', 'capsule', 'arch', 'star', 'creature', 'mark', 'cube']

def art_product(p, r, w, cut=False):
    c1, c2, c3 = PALETTES[p['pal']]
    bg = grad(w, w, tuple(min(255, v + 40) for v in c2), c1)
    floor = int(w * r.uniform(0.66, 0.76))
    bg[floor:] = bg[floor:] * 0.86 + np.array(c1) * 0.14
    kind = r.choice(OBJS)
    m = silhouette(kind, r, w)
    if kind == 'cube':
        img = bg.copy(); yy, xx = np.mgrid[0:w, 0:w]; cc = w / 2
        top = m & (yy < cc - (np.abs(xx - cc) * 0.577)); left = m & ~top & (xx < cc); right = m & ~top & (xx >= cc)
        for msk, k in ((top, 1.15), (left, 0.8), (right, 0.55)): img[msk] = np.clip(np.array(c3 if sum(c3) > 150 else c1) * k, 0, 255)
        col = img
    else:
        col = shade(m, c3 if sum(c3) > 120 and r.random() < 0.5 else c1, w * 0.16, spec=r.uniform(0.3, 0.9))
    # contact shadow
    ys, xs = np.nonzero(m)
    sh = Image.new('L', (w, w), 0); ImageDraw.Draw(sh).ellipse([xs.min(), ys.max() - w * 0.03, xs.max(), ys.max() + w * 0.04], fill=150)
    sh = np.array(sh.filter(ImageFilter.GaussianBlur(w * 0.03))) / 255.0
    out = bg * (1 - sh[..., None] * 0.6)
    out[m] = col[m]
    if cut:
        out[~m] = 0
        return out, m
    return out, None

def art_poster(p, r, w, bg=None):
    c1, c2, c3 = PALETTES[p['pal']]
    if bg is not None:  # photographic key visual (rendered locally), darkened at the top so the title reads
        g = np.linspace(0.55, 1.0, w)[:, None, None].clip(0, 1); g = np.where(np.arange(w)[:, None, None] < w * 0.6, g, 1.0)
        im = Image.fromarray(np.clip(bg * g, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); c1 = (30, 30, 30); c3 = (255, 255, 255)
    else:
        im = Image.new('RGB', (w, w), c1); d = ImageDraw.Draw(im)
        for k in range(r.randint(2, 5)):
            x, y, s = r.uniform(0, w), r.uniform(0, w), r.uniform(w * 0.1, w * 0.5)
            (d.ellipse if r.random() < 0.6 else d.rectangle)([x - s, y - s, x + s, y + s], fill=c2 if k % 2 else c3)
    words = p['title'].upper().split()
    f = font(r.randrange(len(FONTS)), int(w * r.uniform(0.13, 0.2)))
    y = w * r.uniform(0.12, 0.3)
    for wd in words:
        bb = d.textbbox((0, 0), wd, font=f); tw = bb[2] - bb[0]
        sc = min(1.0, w * 0.86 / max(tw, 1))
        if sc < 1: f2 = font(FONTS.index(FONTS[0]), int(f.size * sc)); bb = d.textbbox((0, 0), wd, font=f2)
        else: f2 = f
        d.text(((w - (bb[2] - bb[0])) / 2, y), wd, font=f2, fill=c3 if sum(c3) > 200 or sum(c1) < 300 else (20, 20, 20))
        y += (bb[3] - bb[1]) * 1.15
    return np.array(im, float), None

def art_ui(p, r, w):
    c1, c2, c3 = PALETTES[p['pal']]
    bg = grad(w, w, c2, tuple(int(v * 0.8) for v in c2))
    im = Image.fromarray(bg.astype(np.uint8)); d = ImageDraw.Draw(im)
    phone = r.random() < 0.5
    if phone:
        x0, y0, x1, y1 = w * 0.3, w * 0.08, w * 0.7, w * 0.92
    else:
        x0, y0, x1, y1 = w * 0.1, w * 0.18, w * 0.9, w * 0.7
        d.rounded_rectangle([w * 0.02, y1, w * 0.98, y1 + w * 0.05], radius=w * 0.02, fill=(200, 200, 205))
    d.rounded_rectangle([x0 - 6, y0 - 6, x1 + 6, y1 + 6], radius=w * 0.04, fill=(25, 25, 28))
    d.rounded_rectangle([x0, y0, x1, y1], radius=w * 0.03, fill=c1)
    sw = x1 - x0; sh = y1 - y0
    d.rectangle([x0, y0, x1, y0 + sh * 0.1], fill=tuple(int(v * 0.8) for v in c1))
    for k in range(3):
        d.rounded_rectangle([x0 + sw * 0.08, y0 + sh * (0.16 + k * 0.27), x1 - sw * 0.08, y0 + sh * (0.37 + k * 0.27)], radius=8, fill=c3 if k == 0 else (250, 250, 250))
        d.rectangle([x0 + sw * 0.14, y0 + sh * (0.22 + k * 0.27), x0 + sw * (0.3 + 0.2 * r.random()), y0 + sh * (0.24 + k * 0.27)], fill=(60, 60, 60))
    return np.array(im, float), None

def art_character(p, r, w):
    c1, c2, c3 = PALETTES[p['pal']]
    bg = grad(w, w, c2, c1)
    yy, xx = np.mgrid[0:w, 0:w]
    for k in range(4):  # trunks / stripes
        x = w * (0.08 + k * 0.28 + r.uniform(-0.04, 0.04))
        bg[(np.abs(xx - x) < w * 0.05)] = np.array(c3) * 0.6 + np.array(c1) * 0.4
    m = silhouette('creature', r, w)
    body = shade(m, tuple(min(255, int(v * 1.1)) for v in (c3 if sum(c3) > 150 else c1)), w * 0.2, spec=0.4)
    out = bg.copy(); out[m] = body[m]
    im = Image.fromarray(out.astype(np.uint8)); d = ImageDraw.Draw(im); c = w / 2
    for s in (-1, 1):
        d.ellipse([c + s * w * 0.09 - w * 0.06, w * 0.27, c + s * w * 0.09 + w * 0.06, w * 0.39], fill=(255, 255, 255))
        d.ellipse([c + s * w * 0.09 - w * 0.025, w * 0.31, c + s * w * 0.09 + w * 0.025, w * 0.36], fill=(15, 15, 20))
    d.arc([c - w * 0.07, w * 0.36, c + w * 0.07, w * 0.45], 20, 160, fill=(40, 20, 20), width=int(w * 0.012))
    return np.array(im, float), None

def art_abstract(p, r, w):
    c1, c2, c3 = PALETTES[p['pal']]
    yy, xx = np.mgrid[0:w, 0:w] / w
    a, b, ph = r.uniform(2, 6), r.uniform(2, 6), r.uniform(0, 6)
    u = xx + 0.15 * np.sin(yy * a * 3 + ph); v = yy + 0.15 * np.cos(xx * b * 3 - ph)
    t = 0.5 + 0.5 * np.sin(u * a * 2 + np.sin(v * b * 2 + ph) * 2.2)
    s = 0.5 + 0.5 * np.cos(v * b * 2.4 - t * 2.5)
    col = np.array(c1) * (1 - t[..., None]) + np.array(c2) * t[..., None]
    col = col * (1 - 0.6 * s[..., None] ** 3) + np.array(c3) * 0.6 * s[..., None] ** 3
    hl = np.clip(np.sin((u + v) * 14 + t * 6), 0, 1) ** 24
    return np.clip(col + 255 * hl[..., None] * 0.35, 0, 255), None

def art_landscape(p, r, w):
    c1, c2, c3 = PALETTES[p['pal']]
    out = grad(w, w, c2, tuple(min(255, v + 30) for v in c1))
    im = Image.fromarray(out.astype(np.uint8)); d = ImageDraw.Draw(im)
    sx, sy, sr = r.uniform(0.2, 0.8) * w, r.uniform(0.2, 0.4) * w, w * r.uniform(0.07, 0.13)
    d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=c3)
    for k in range(4):
        base = w * (0.5 + k * 0.12); amp = w * (0.12 - k * 0.02); ph = r.uniform(0, 6)
        pts = [(x, base - amp * (0.5 + 0.5 * math.sin(x / w * (3 + k) + ph))) for x in range(0, w + 8, 8)]
        k2 = (k + 1) / 5
        col = tuple(int(c1[j] * (1 - k2) * 0.7 + 20 * k2) for j in range(3))
        d.polygon(pts + [(w, w), (0, w)], fill=col)
    return np.array(im, float), None

def art_pattern(p, r, w):
    c1, c2, c3 = PALETTES[p['pal']]
    im = Image.new('RGB', (w, w), c2); d = ImageDraw.Draw(im)
    n = r.choice([4, 5, 6]); s = w / n
    shape = r.randrange(3)
    for i in range(n):
        for j in range(n):
            x, y = i * s, j * s; col = c1 if (i + j) % 2 else c3
            if shape == 0: d.ellipse([x + s * .12, y + s * .12, x + s * .88, y + s * .88], fill=col)
            elif shape == 1: d.pieslice([x, y, x + 2 * s, y + 2 * s], 180 + 90 * ((i * j) % 4), 270 + 90 * ((i * j) % 4), fill=col)
            else: d.rounded_rectangle([x + s * .1, y + s * .1, x + s * .9, y + s * .9], radius=s * .3, fill=col)
    return np.array(im, float), None

AI = os.path.join(ROOT, '_work', 'ai')  # locally rendered media (tools/make_ai_jobs.py); code-drawn art when missing

def ai_img(name, w):
    f = os.path.join(AI, name + '.png')
    return np.array(Image.open(f).convert('RGB').resize((w, w), Image.LANCZOS), float) if name and os.path.exists(f) else None

def ai_cut(name, w):
    f = os.path.join(AI, name + '_cut.png')
    if not name or not os.path.exists(f): return None
    a = np.array(Image.open(f).convert('RGBA').resize((w, w), Image.LANCZOS)); m = a[..., 3] > 127; rgb = a[..., :3].astype(float); rgb[~m] = 0
    return rgb, m

def render(p, w=W, kind=None, seed=None, ai=None):
    r = random.Random(seed if seed is not None else p['seed'])
    k = kind or p['kind']
    img = ai_img(ai, w) if k in ('product', 'character', 'abstract', 'landscape', 'poster') else None
    cut = ai_cut(ai, w) if k == 'cutout' else None
    if cut is not None: rgb, m = cut
    elif img is not None and k == 'poster': rgb, m = art_poster(p, r, w, bg=img)
    elif img is not None: rgb, m = img, None
    elif k == 'product': rgb, m = art_product(p, r, w)
    elif k == 'cutout': rgb, m = art_product(p, r, w, cut=True)
    elif k == 'poster': rgb, m = art_poster(p, r, w)
    elif k == 'ui': rgb, m = art_ui(p, r, w)
    elif k == 'character': rgb, m = art_character(p, r, w)
    elif k == 'abstract': rgb, m = art_abstract(p, r, w)
    elif k == 'landscape': rgb, m = art_landscape(p, r, w)
    else: rgb, m = art_pattern(p, r, w)
    if m is None:  # rectangle media: some portrait / landscape like the original's mixed aspect ratios
        m = np.zeros((w, w), bool); asp = r.choice([1, 1, 1, 0.72, 1.36])
        if asp == 1: m[:] = True
        elif asp < 1: x0 = int(w * (1 - asp) / 2); m[:, x0:w - x0] = True
        else: y0 = int(w * (1 - 1 / asp) / 2); m[y0:w - y0] = True
    return np.clip(rgb, 0, 255).astype(np.uint8), (m * 255).astype(np.uint8)

for at in (0, 1):
    rgb = Image.new('RGB', (S * 6, S * 6)); al = Image.new('L', (S * 6, S * 6))
    for p in projects:
        if p['atlas'] != at: continue
        c, m = render(p, ai=f"t{p['id']:02d}")
        ci = Image.fromarray(c).resize((S, S), Image.LANCZOS); mi = Image.fromarray(m).resize((S, S), Image.LANCZOS)
        rgb.paste(ci, (p['cx'] * S, p['cy'] * S)); al.paste(mi, (p['cx'] * S, p['cy'] * S))
        a = np.array(ci, float); mm = np.array(mi) > 127
        cen = a[S // 2 - 20:S // 2 + 20, S // 2 - 20:S // 2 + 20].reshape(-1, 3).mean(0) if mm[S // 2, S // 2] else a[mm].mean(0)
        p['tone'] = [int(v) for v in cen]
    rgb.save(f'{A}/media-rgb-{at}.jpg', quality=88); al.save(f'{A}/media-alpha-{at}.jpg', quality=92)
for p in projects:
    if p['atlas'] == 2: p['tone'] = list(PALETTES[p['pal']][0])
    import colorsys
    h, sat, val = colorsys.rgb_to_hsv(*[v / 255 for v in p['tone']])
    r_, g_, b_ = colorsys.hsv_to_rgb(h, min(1, sat * 1.35 + 0.1), 0.12 + 0.25 * val)  # deep, saturated page colour
    p['bg'] = '#%02x%02x%02x' % (int(r_ * 255), int(g_ * 255), int(b_ * 255))

# gallery pool for project pages (portrait 3:4 crops of larger renders)
GK = ['product', 'abstract', 'landscape', 'character', 'ui', 'cutout', 'pattern', 'product']
for g in range(24):
    p = dict(projects[(g * 11) % 72]); p['pal'] = (g * 5) % len(PALETTES)
    c, _ = render(p, w=2800, kind=GK[g % len(GK)], seed=9000 + g, ai=f'g{g:02d}')  # 2x supersampled, then downsampled (no jaggies)
    Image.fromarray(c).resize((1400, 1400), Image.LANCZOS).save(f'{A}/gallery-{g:02d}.jpg', quality=86)

data = dict(clients=[dict(name=c[0], font=c[1], weight=c[2], italic=c[3], case=c[4], mark=c[5]) for c in CLIENTS],
            zones=['experience', 'product', 'communication'], features=FEATURES,
            projects=[{k: p[k] for k in ('id', 'slug', 'title', 'client', 'zone', 'features', 'year', 'atlas', 'cx', 'cy', 'pal', 'kind', 'tone', 'bg')} for p in projects],
            palettes=PALETTES)
open(os.path.join(ROOT, 'js', 'data.js'), 'w').write('window.YS=' + json.dumps(data, separators=(',', ':')) + ';\n')
print('projects', len(projects), 'atlases + gallery written')
