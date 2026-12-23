#!/usr/bin/env python3
"""Code-drawn textures for the Your Studio scroll page (all procedural, no external images).

usage: python3 tools/make_assets.py            (writes into ../assets/)
  paper.jpg     tileable washi-paper grain, multiplied over every panel at .57
  band_top.png  top mounting band (tan silk with white cloud scrolls)
  band_bot.png  bottom mounting band (same silk, clouds + brown brush feathers)
  wood.jpg      walnut grain for the cards and tiles
  lacquer.jpg   red lacquer for the scroll rods (speckled)
"""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def blur_noise(w, h, sigma, seed):
    r = np.random.default_rng(seed).random((h, w)).astype(np.float32)
    im = Image.fromarray((r * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sigma))
    a = np.asarray(im).astype(np.float32) / 255
    return (a - a.mean()) / (a.std() + 1e-6)


def tile(a, pad):
    """make a periodic tile by cross-fading opposite edges"""
    h, w = a.shape[:2]
    out = a[:h - pad, :w - pad].copy()
    for i in range(pad):
        t = i / pad
        out[:, i] = out[:, i] * t + a[:h - pad, w - pad + i] * (1 - t)
    for i in range(pad):
        t = i / pad
        out[i, :] = out[i, :] * t + a[h - pad + i, :w - pad] * (1 - t)
    return out


# paper ------------------------------------------------------------------
W = 1280  # 2x tile, shown at 640 CSS px
g = 0.55 * blur_noise(W, W, 0.7, 1) + 0.35 * blur_noise(W, W, 4.4, 2) + 0.45 * blur_noise(W, W, 18, 3)
fib = np.zeros((W, W), np.float32)
im = Image.new('L', (W, W), 0); d = ImageDraw.Draw(im)
R = random.Random(4)
for _ in range(3600):
    x, y = R.random() * W, R.random() * W; a = R.random() * math.pi; L = R.uniform(12, 52)
    d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=R.randint(40, 120), width=2)
fib = np.asarray(im.filter(ImageFilter.GaussianBlur(1.1))).astype(np.float32) / 255
v = 229 + g * 6 - fib * 10
v = tile(v, 128)
rgb = np.stack([v + 6, v + 5, v - 2], -1).clip(0, 255).astype(np.uint8)
Image.fromarray(rgb).save(os.path.join(OUT, 'paper.jpg'), quality=88)

# bands ------------------------------------------------------------------
def band(h, seed, feathers):
    S = 6; Wb = 1440
    base = Image.new('RGB', (Wb * S, h * S))
    n = blur_noise(Wb, h, 6, seed) * 0.6 + blur_noise(Wb, h, 1.2, seed + 1) * 0.25
    col = np.zeros((h, Wb, 3), np.float32)
    yy = np.linspace(0, 1, h)[:, None]
    for c, (a, b) in enumerate(((226, 238), (206, 222), (170, 190))):
        col[..., c] = a + (b - a) * yy + n * 7
    base = Image.fromarray(col.clip(0, 255).astype(np.uint8)).resize((Wb * S, h * S), Image.BICUBIC)
    over = Image.new('RGBA', base.size, (0, 0, 0, 0)); d = ImageDraw.Draw(over)
    R = random.Random(seed)
    # long flowing wind lines
    for k in range(5):
        y0 = h * R.uniform(.15, .9); amp = R.uniform(3, 8); ph = R.uniform(0, 6); fr = R.uniform(.004, .009)
        pts = [((xx) * S, (y0 + amp * math.sin(xx * fr + ph)) * S) for xx in range(-10, Wb + 10, 6)]
        d.line(pts, fill=(255, 251, 240, 150), width=int(1.6 * S))
    x = -60
    while x < Wb + 60:
        cy = h * R.uniform(.3, .85); r = R.uniform(16, 26)
        for dx, dy, dr in ((-1.25, .15, .78), (0, -.1, 1.0), (1.2, .2, .7)):
            cx = x + dx * r; cyy = cy + dy * r; rr = r * dr
            d.ellipse([(cx - rr) * S, (cyy - rr) * S, (cx + rr) * S, (cyy + rr) * S], fill=(246, 236, 212, 150))
        for dx, dy, dr in ((-1.25, .15, .78), (0, -.1, 1.0), (1.2, .2, .7)):
            cx = x + dx * r; cyy = cy + dy * r; rr = r * dr
            d.arc([(cx - rr) * S, (cyy - rr) * S, (cx + rr) * S, (cyy + rr) * S], 150, 390, fill=(255, 252, 244, 235), width=int(2.4 * S))
            d.arc([(cx - rr * .55) * S, (cyy - rr * .55) * S, (cx + rr * .55) * S, (cyy + rr * .55) * S], 200, 470, fill=(255, 252, 244, 200), width=int(1.8 * S))
        tl = R.uniform(60, 150)
        d.line([((x + 1.9 * r) * S, (cy + r * .55) * S), ((x + 1.9 * r + tl) * S, (cy + r * .55) * S)], fill=(255, 252, 244, 210), width=int(2 * S))
        d.line([((x - 1.9 * r - tl * .6) * S, (cy + r * .75) * S), ((x - 1.6 * r) * S, (cy + r * .75) * S)], fill=(255, 252, 244, 190), width=int(1.6 * S))
        x += R.uniform(170, 260)
    if feathers:
        for i in range(7):
            fx = 90 + i * 210 + R.uniform(-30, 30); fy = h * R.uniform(.25, .6)
            for k in range(14):
                t = k / 13; L = 60 * (1 - abs(t - .5))
                a = -0.35 + t * 0.25
                d.line([((fx + t * 70) * S, fy * S), ((fx + t * 70 + math.cos(a) * L) * S, (fy + math.sin(a) * L * .5 + 4) * S)],
                       fill=(120, 82, 50, 110), width=int(2.5 * S))
    base = Image.alpha_composite(base.convert('RGBA'), over.filter(ImageFilter.GaussianBlur(S * .5)))
    return base.resize((Wb * 2, h * 2), Image.LANCZOS).convert('RGB')  # 2x, shown at 1440 CSS px

band(42, 11, False).save(os.path.join(OUT, 'band_top.jpg'), quality=88)
band(43, 12, True).save(os.path.join(OUT, 'band_bot.jpg'), quality=88)

# wood -------------------------------------------------------------------
Wd, Hd = 512, 512
yy, xx = np.mgrid[0:Hd, 0:Wd].astype(np.float32)
warp = blur_noise(Wd, Hd, 30, 21) * 9 + blur_noise(Wd, Hd, 8, 22) * 1.5
u = xx + warp
lines = np.asarray(Image.fromarray((np.random.default_rng(24).random((8, Wd)) * 255).astype(np.uint8)).resize((Wd, Hd), Image.BICUBIC)).astype(np.float32) / 255
fine = np.interp(u.ravel() % Wd, np.arange(Wd), lines[0]).reshape(Hd, Wd)
fine2 = np.interp((u.ravel() * 0.37 + 91) % Wd, np.arange(Wd), lines[3]).reshape(Hd, Wd)
band_ = np.sin(u / 23.0 + blur_noise(Wd, Hd, 40, 26) * 0.8) * 0.5 + 0.5
t = fine * 0.35 + fine2 * 0.3 + band_ * 0.25 + blur_noise(Wd, Hd, 60, 25) * 0.06
t = (t - t.min()) / np.ptp(t)
dark, light = np.array([92, 55, 30], np.float32), np.array([168, 112, 66], np.float32)
wood = dark + (light - dark) * t[..., None]
wood = tile(wood, 48)
Image.fromarray(wood.clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, 'wood.jpg'), quality=90)

# lacquer ----------------------------------------------------------------
Wl, Hl = 256, 1024
n = blur_noise(Wl, Hl, 14, 31) * 0.5 + blur_noise(Wl, Hl, 2, 32) * 0.25
lac = np.stack([140 + n * 9, 30 + n * 4, 24 + n * 3], -1)
im = Image.fromarray(lac.clip(0, 255).astype(np.uint8)).convert('RGBA'); d = ImageDraw.Draw(im)
R = random.Random(33)
for _ in range(70):
    x, y, r = R.random() * Wl, R.random() * Hl, R.uniform(0.6, 2.2)
    d.ellipse([x - r, y - r, x + r, y + r], fill=(40, 8, 6, R.randint(90, 200)))
im.convert('RGB').filter(ImageFilter.GaussianBlur(0.4)).save(os.path.join(OUT, 'lacquer.jpg'), quality=88)
print('wrote', sorted(os.listdir(OUT)))
