"""Code-side composition for the work-grid art: colour canvases, poster type, website / social / app mock-ups,
ink doodles, the laptop canvas for the two-stage device shot, and the wide case-study hero.

All type is set here with macOS system fonts used only as pixels (Helvetica Neue, Futura, Impact, Snell Roundhand,
Menlo); invented brands and copy only. Used by make_ai_jobs.py and make_assets.py.
"""
import colorsys, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageEnhance

SF = '/System/Library/Fonts/'; SUP = SF + 'Supplemental/'
FONTS = {'helvcb': (SF + 'HelveticaNeue.ttc', 9), 'helvb': (SF + 'HelveticaNeue.ttc', 1), 'helvm': (SF + 'HelveticaNeue.ttc', 10),
         'helvr': (SF + 'HelveticaNeue.ttc', 0), 'futcx': (SUP + 'Futura.ttc', 4), 'impact': (SUP + 'Impact.ttf', 0),
         'script': (SUP + 'SnellRoundhand.ttc', 2), 'mono': (SF + 'Menlo.ttc', 1), 'monor': (SF + 'Menlo.ttc', 0)}


def font(key, size):
    p, i = FONTS[key]
    return ImageFont.truetype(p, max(6, int(size)), index=i)


def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# ------------------------------------------------------------------ colour-layout canvas (render start image)
def canvas(cv, W, H, seed=0):
    top, bot, blobs = cv
    t = np.linspace(0, 1, H)[:, None, None]
    a = np.array(rgb(top), float) * (1 - t) + np.array(rgb(bot), float) * t
    a = np.broadcast_to(a, (H, W, 3)).copy()
    im = Image.fromarray(a.astype(np.uint8))
    for x, y, r, c in blobs:
        m = Image.new('L', (W, H), 0)
        ImageDraw.Draw(m).ellipse([(x - r) * W, (y - r) * H, (x + r) * W, (y + r) * H], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(r * W * .35))
        im = Image.composite(Image.new('RGB', (W, H), rgb(c)), im, m)
    im = im.filter(ImageFilter.GaussianBlur(W * .02))
    n = np.random.default_rng(seed).normal(0, 6, (H, W, 1))
    return Image.fromarray(np.clip(np.array(im, float) + n, 0, 255).astype(np.uint8))


# ------------------------------------------------------------------ text helpers
def tsize(d, s, f):
    b = d.textbbox((0, 0), s, font=f); return b[2] - b[0], b[3] - b[1], b


def fit(d, lines, key, maxw, maxh=None, start=400):
    s = start
    while s > 8:
        f = font(key, s)
        ws = [tsize(d, l, f)[0] for l in lines]
        hs = sum(tsize(d, l, f)[1] for l in lines) * 1.08
        if max(ws) <= maxw and (maxh is None or hs <= maxh):
            return f
        s = int(s * .95)
    return font(key, 8)


def spaced(d, xy, s, f, fill, sp=.12, anchor='l'):
    """letter-spaced text (mono kickers); anchor l / r / c on x"""
    w = sum(d.textlength(ch, font=f) for ch in s) + sp * f.size * (len(s) - 1)
    x, y = xy
    if anchor == 'r': x -= w
    elif anchor == 'c': x -= w / 2
    for ch in s:
        d.text((x, y), ch, font=f, fill=fill); x += d.textlength(ch, font=f) + sp * f.size
    return w


def shade_band(im, where, k=.45, frac=.5):
    """darken the top or bottom of an image so set type reads"""
    W, H = im.size
    t = np.linspace(0, 1, H)[:, None, None]
    g = np.clip((frac - t) / frac, 0, 1) if where == 'top' else np.clip((t - (1 - frac)) / frac, 0, 1)
    a = np.array(im, float) * (1 - k * g ** 1.3)
    return Image.fromarray(a.astype(np.uint8))


# ------------------------------------------------------------------ posters (type over the key visual)
def poster(im, ty, cut=None):
    im = im.convert('RGB'); W, H = im.size; st = ty['st']; col = rgb(ty.get('c', '#ffffff'))
    lines = ty['t'].split('\n')
    if st == 'stack':
        pos = ty.get('pos', 'top')
        im = shade_band(im, pos, .5 if sum(col) > 400 else 0, .55)
        d = ImageDraw.Draw(im)
        f = fit(d, lines, ty.get('f', 'helvcb'), W * .88, H * .42)
        hs = [tsize(d, l, f) for l in lines]; lh = f.size * .9
        y = H * .07 if pos == 'top' else H * .93 - lh * len(lines)
        if ty.get('kick') and pos == 'top':
            spaced(d, (W * .06, y), ty['kick'], font('mono', W * .03), col); y += W * .055
        for l, (w, h, b) in zip(lines, hs):
            d.text((W * .06 - b[0], y - b[1]), l, font=f, fill=col); y += lh
        if ty.get('kick') and pos == 'bottom':
            spaced(d, (W * .06, H * .045), ty['kick'], font('mono', W * .03), col)
        return im
    if st == 'corner':
        im = shade_band(im, 'bottom', .45, .5); d = ImageDraw.Draw(im)
        f = fit(d, lines, ty.get('f', 'futcx'), W * .78, H * .4); lh = f.size * .92
        y = H * .94 - lh * len(lines)
        for l in lines:
            b = tsize(d, l, f)[2]; d.text((W * .06 - b[0], y - b[1]), l, font=f, fill=col); y += lh
        if ty.get('kick'):
            spaced(d, (W * .94, H * .06), ty['kick'], font('mono', W * .03), col, anchor='r')
            d.ellipse([W * .06, H * .06, W * .06 + W * .03, H * .06 + W * .03], fill=col)
        return im
    if st == 'behind':
        d = ImageDraw.Draw(im)
        f = fit(d, lines, ty.get('f', 'helvcb'), W * .94, H * .8); lh = f.size * .86
        y = H / 2 - lh * len(lines) / 2
        for l in lines:
            w, h, b = tsize(d, l, f); d.text(((W - w) / 2 - b[0], y - b[1]), l, font=f, fill=col); y += lh
        if cut is not None:  # the subject sits in front of the type
            im.paste(cut.convert('RGB'), (0, 0), cut.split()[3])
        return im
    if st == 'script':
        im = Image.fromarray((np.array(shade_band(im, 'bottom', .35, .6), float) * .82).astype(np.uint8))
        lay = Image.new('RGBA', (W * 2, H * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        f = fit(d, [ty['t']], 'script', W * .9, start=600)
        w, h, b = tsize(d, ty['t'], f)
        d.text((W - w / 2 - b[0], H - h / 2 - b[1]), ty['t'], font=f, fill=col + (255,))
        lay = lay.rotate(9, resample=Image.BICUBIC, center=(W, H)).crop((W // 2, H // 2, W // 2 + W, H // 2 + H))
        sh = Image.new('RGBA', lay.size, (0, 0, 0, 0)); sh.putalpha(lay.split()[3].point(lambda v: v * .85).filter(ImageFilter.GaussianBlur(W * .008)))
        im = im.convert('RGBA'); im.alpha_composite(sh, (int(W * .008), int(W * .014))); im.alpha_composite(lay, (0, int(H * .05)))
        im = im.convert('RGB'); d = ImageDraw.Draw(im)
        if ty.get('kick'):
            spaced(d, (W * .5, H * .86), ty['kick'], font('mono', W * .032), col, anchor='c')
        return im
    if st == 'outline':  # first line outlined, second solid
        d = ImageDraw.Draw(im)
        f = fit(d, lines, ty.get('f', 'helvcb'), W * .9, H * .5); lh = f.size * .9
        y = H / 2 - lh * len(lines) / 2
        for k, l in enumerate(lines):
            w, h, b = tsize(d, l, f)
            if k % 2 == 0: d.text(((W - w) / 2 - b[0], y - b[1]), l, font=f, fill=None, stroke_width=max(3, int(W * .006)), stroke_fill=col)
            else: d.text(((W - w) / 2 - b[0], y - b[1]), l, font=f, fill=col)
            y += lh
        return im
    if st == 'band':
        lay = Image.new('RGBA', (W * 2, H * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        bh = H * .36
        d.rectangle([0, H - bh / 2, W * 2, H + bh / 2], fill=rgb(ty.get('band', '#111111')) + (255,))
        f = fit(d, [' '.join(lines)], ty.get('f', 'futcx'), W * 1.05, bh * .62)
        w, h, b = tsize(d, ' '.join(lines), f)
        d.text((W - w / 2 - b[0], H - h / 2 - b[1]), ' '.join(lines), font=f, fill=col + (255,))
        lay = lay.rotate(12, resample=Image.BICUBIC, center=(W, H)).crop((W // 2, H // 2, W // 2 + W, H // 2 + H))
        im = im.convert('RGBA'); im.alpha_composite(lay); return im.convert('RGB')
    if st == 'extrude':
        return extrude(im, lines, ty)
    return im


def extrude(im, lines, ty):
    """3D extruded chrome type: stacked offset layers for depth, a chrome gradient face per line, bevel highlight, glow"""
    W, H = im.size
    d0 = ImageDraw.Draw(Image.new('L', (W, H)))
    f = fit(d0, lines, ty.get('f', 'helvcb'), W * .86, H * .6); lh = f.size * .92
    y = H / 2 - lh * len(lines) / 2 - H * .03
    masks = []
    for l in lines:
        m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
        w, h, b = tsize(d, l, f); d.text(((W - w) / 2 - b[0], y - b[1]), l, font=f, fill=255)
        masks.append((m, y, y + h)); y += lh
    m = masks[0][0]
    for mk, _, _ in masks[1:]: m = ImageChops.lighter(m, mk)
    out = im.convert('RGB')
    glow = m.filter(ImageFilter.GaussianBlur(W * .05)).point(lambda v: v * .9)
    out = Image.composite(Image.new('RGB', (W, H), (255, 80, 20)), out, glow)
    depth = int(W * .06)
    mm = np.array(m, float) / 255; o = np.array(out, float); sa = np.zeros((H, W))
    for k in range(depth, 0, -1):  # extrusion down-right, darker further back
        sh = np.roll(np.roll(mm, int(k * .5), 1), k, 0)
        c = np.array([150, 24, 14]) * (1 - k / depth * .8) + np.array([30, 2, 2]) * (k / depth * .8)
        o = o * (1 - sh[..., None]) + c * sh[..., None]
    face = np.zeros((H, W, 3))
    for mk, y0, y1 in masks:
        tt = np.clip((np.arange(H) - y0) / max(1, y1 - y0), 0, 1)
        v = np.interp(tt, [0, .28, .46, .52, .62, .86, 1], [255, 250, 150, 55, 110, 235, 200])
        fc = v[:, None, None] * np.array([1, .95, .9])[None, None]
        a = np.array(mk, float)[..., None] / 255; face = face * (1 - a) + fc * a
    er = np.array(m.filter(ImageFilter.MinFilter(5)), float) / 255
    edge = np.clip(mm - er, 0, 1)
    face = np.clip(face + 80 * edge[..., None], 0, 255)
    o = o * (1 - mm[..., None]) + face * mm[..., None]
    return Image.fromarray(np.clip(o, 0, 255).astype(np.uint8))


# ------------------------------------------------------------------ ink doodles over a packshot
def doodle(im, spec, seed=0):
    W, H = im.size; r = np.random.default_rng(seed)
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); c1 = rgb(spec['c1']) + (230,); c2 = rgb(spec['c2']) + (230,)
    lw = max(3, int(W * .006))

    def stamp(cx, cy, rad, word, c, ang):
        s = Image.new('RGBA', (int(rad * 2.6), int(rad * 2.6)), (0, 0, 0, 0)); d = ImageDraw.Draw(s); o = rad * .3
        d.ellipse([o, o, o + rad * 2, o + rad * 2], outline=c, width=lw)
        d.ellipse([o + rad * .16, o + rad * .16, o + rad * 1.84, o + rad * 1.84], outline=c, width=max(2, lw // 2))
        f = fit(d, [word], 'helvcb', rad * 1.3, rad * .7)
        w, h, b = tsize(d, word, f); d.text((o + rad - w / 2 - b[0], o + rad - h / 2 - b[1]), word, font=f, fill=c)
        for k in range(8):  # small stars round the ring
            a = k / 8 * math.tau; x = o + rad + math.cos(a) * rad * 1.0; y = o + rad + math.sin(a) * rad * 1.0
        s = s.rotate(ang, resample=Image.BICUBIC)
        lay.alpha_composite(s, (int(cx - s.width / 2), int(cy - s.height / 2)))

    w = spec['words']
    stamp(W * .2, H * .2, W * .11, w[0], c1, 14)
    stamp(W * .78, H * .78, W * .09, w[-1], c1, -10)
    d = ImageDraw.Draw(lay)
    # ticket outline with the middle word
    t = Image.new('RGBA', (int(W * .3), int(W * .14)), (0, 0, 0, 0)); td = ImageDraw.Draw(t)
    td.rounded_rectangle([lw, lw, t.width - lw, t.height - lw], radius=W * .02, outline=c2, width=lw)
    f = fit(td, [w[1]], 'helvcb', t.width * .7, t.height * .55); ww, hh, b = tsize(td, w[1], f)
    td.text(((t.width - ww) / 2 - b[0], (t.height - hh) / 2 - b[1]), w[1], font=f, fill=c2)
    t = t.rotate(-9, expand=True, resample=Image.BICUBIC); lay.alpha_composite(t, (int(W * .64), int(H * .08)))
    # scribbles: spiral, star, arrow
    pts = [(W * .14 + math.cos(a) * a * W * .006, H * .72 + math.sin(a) * a * W * .006) for a in np.linspace(0, 16, 120)]
    d.line(pts, fill=c2, width=lw, joint='curve')
    cx, cy, R = W * .86, H * .42, W * .045
    star = [(cx + math.cos(a - math.pi / 2) * (R if k % 2 == 0 else R * .45), cy + math.sin(a - math.pi / 2) * (R if k % 2 == 0 else R * .45)) for k, a in enumerate(np.linspace(0, math.tau, 11))]
    d.line(star, fill=c1, width=lw, joint='curve')
    arr = [(W * .36, H * .9), (W * .4, H * .84), (W * .45, H * .8)]
    d.line(arr, fill=c2, width=lw, joint='curve'); d.line([(W * .45, H * .8), (W * .42, H * .8)], fill=c2, width=lw); d.line([(W * .45, H * .8), (W * .445, H * .83)], fill=c2, width=lw)
    out = im.convert('RGBA'); out.alpha_composite(lay); return out.convert('RGB')


# ------------------------------------------------------------------ UI pieces
def rr_paste(base, img, box, rad, shadow=0):
    """paste img resized-to-cover into box with rounded corners (+ soft shadow)"""
    x0, y0, x1, y1 = [int(v) for v in box]; w, h = x1 - x0, y1 - y0
    img = cover(img, w, h)
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], radius=rad, fill=255)
    if shadow:
        sh = Image.new('L', base.size, 0); ImageDraw.Draw(sh).rounded_rectangle([x0, y0 + shadow * .4, x1, y1 + shadow * .6], radius=rad, fill=110)
        sh = sh.filter(ImageFilter.GaussianBlur(shadow))
        base.paste(Image.new('RGB', base.size, (0, 0, 0)), (0, 0), sh)
    base.paste(img.convert('RGB'), (x0, y0), m)


def cover(img, w, h, cx=.5, cy=.5, zoom=1.0):
    iw, ih = img.size; s = max(w / iw, h / ih) * zoom
    im = img.resize((max(1, int(iw * s + .5)), max(1, int(ih * s + .5))), Image.LANCZOS)
    x = int((im.width - w) * cx); y = int((im.height - h) * cy)
    return im.crop((x, y, x + w, y + h))


def bars(d, x, y, w, n, h, col, gap=1.9):
    for k in range(n):
        d.rounded_rectangle([x, y + k * h * gap, x + w * (1 if k < n - 1 else .6), y + k * h * gap + h], radius=h / 2, fill=col)


def browser(W, H, bg):
    im = Image.new('RGB', (W, H), rgb(bg)); d = ImageDraw.Draw(im); th = int(H * .055)
    d.rectangle([0, 0, W, th], fill=(232, 232, 234))
    for k, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
        d.ellipse([th * .45 + k * th * .55, th * .33, th * .45 + k * th * .55 + th * .34, th * .67], fill=c)
    d.rounded_rectangle([W * .3, th * .2, W * .7, th * .8], radius=th * .3, fill=(250, 250, 250))
    return im, d, th


def web(spec, imgs, W, H):
    """website screenshot (landscape)"""
    im, d, th = browser(W, H, spec['bg']); fg = rgb(spec['fg']); acc = rgb(spec.get('acc', '#ffffff'))
    pad = W * .045; nav = th + H * .035
    fb = font('helvb', H * .034)
    d.text((pad, nav), spec['brand'], font=fb, fill=fg)
    for k, s in enumerate(['Story', 'Play', 'Join']):
        d.text((W * .52 + k * W * .1, nav + H * .004), s, font=font('helvm', H * .028), fill=fg)
    d.rounded_rectangle([W - pad - W * .12, nav - H * .01, W - pad, nav + H * .045], radius=H * .03, fill=acc)
    f2 = font('helvb', H * .024); s = 'Get started'; w, h, b = tsize(d, s, f2)
    d.text((W - pad - W * .06 - w / 2 - b[0], nav + H * .0175 - h / 2 - b[1]), s, font=f2, fill=(20, 20, 20))
    top = nav + H * .09; lines = spec['head'].split('\n'); lay = spec['lay']
    if lay == 'strip':
        f = fit(d, [' '.join(lines)], 'helvcb', W * .9, H * .26)
        w, h, b = tsize(d, ' '.join(lines), f); d.text(((W - w) / 2 - b[0], top - b[1]), ' '.join(lines), font=f, fill=fg)
        y = top + h + H * .04
        bars(d, W * .33, y, W * .34, 2, H * .012, tuple(int(v * .7 + c * .3) for v, c in zip(fg, rgb(spec['bg']))))
        y += H * .06
        d.rounded_rectangle([W * .42, y, W * .58, y + H * .055], radius=H * .03, fill=fg)
        s = 'Meet them'; f3 = font('helvb', H * .026); w2, h2, b2 = tsize(d, s, f3)
        d.text((W / 2 - w2 / 2 - b2[0], y + H * .0275 - h2 / 2 - b2[1]), s, font=f3, fill=rgb(spec['bg']))
        y += H * .09; n = len(imgs); cw = (W - pad * 2 - (n - 1) * W * .02) / n
        for k, img in enumerate(imgs):
            x = pad + k * (cw + W * .02)
            rr_paste(im, img, (x, y + (k % 2) * H * .03, x + cw, H * .97 + (k % 2) * H * .03), W * .012)
    elif lay == 'split':
        f = fit(d, lines, 'helvcb', W * .42, H * .4); lh = f.size * .9; y = top + H * .02
        for l in lines:
            b = tsize(d, l, f)[2]; d.text((pad - b[0], y - b[1]), l, font=f, fill=fg); y += lh
        y += H * .04; bars(d, pad, y, W * .32, 3, H * .013, tuple(int(v * .6 + c * .4) for v, c in zip(fg, rgb(spec['bg']))))
        y += H * .1
        d.rounded_rectangle([pad, y, pad + W * .15, y + H * .06], radius=H * .03, fill=acc)
        s = 'Explore'; f3 = font('helvb', H * .027); w2, h2, b2 = tsize(d, s, f3)
        d.text((pad + W * .075 - w2 / 2 - b2[0], y + H * .03 - h2 / 2 - b2[1]), s, font=f3, fill=(20, 20, 20))
        rr_paste(im, imgs[0], (W * .52, top - H * .02, W - pad, H * .93), W * .015)
        if len(imgs) > 1:
            rr_paste(im, imgs[1], (W * .44, H * .62, W * .6, H * .95), W * .012, shadow=int(W * .01))
    else:  # full-bleed image, headline bottom-left
        rr_paste(im, imgs[0], (0, th, W, H), 0)
        im = Image.fromarray(np.array(im)); g = shade_band(im.crop((0, th, W, H)), 'bottom', .7, .6); im.paste(g, (0, th)); d = ImageDraw.Draw(im)
        d.text((pad, nav), spec['brand'], font=fb, fill=fg)
        for k, s in enumerate(['Films', 'Studio', 'Contact']):
            d.text((W * .55 + k * W * .11, nav + H * .004), s, font=font('helvm', H * .028), fill=fg)
        f = fit(d, lines, 'helvcb', W * .6, H * .3); w, h, b = tsize(d, lines[0], f)
        d.text((pad - b[0], H * .9 - h - b[1]), lines[0], font=f, fill=fg)
        spaced(d, (pad, H * .9 - h - H * .07), 'NOW SCREENING', font('mono', H * .026), acc)
        if len(imgs) > 1:
            rr_paste(im, imgs[1], (W * .7, H * .56, W - pad, H * .9), W * .01, shadow=int(W * .01))
            d.ellipse([W * .8, H * .68, W * .85, H * .68 + W * .05], fill=(255, 255, 255))
            d.polygon([(W * .818, H * .695), (W * .818, H * .745), (W * .837, H * .72)], fill=(20, 20, 20))
    return im


def social_card(img, W, H, cap, acc, head=None, kick=None):
    """one post (portrait), white chrome"""
    c = Image.new('RGB', (W, H), (255, 255, 255)); d = ImageDraw.Draw(c); hh = H * .1
    d.ellipse([W * .05, hh * .2, W * .05 + hh * .6, hh * .8], fill=rgb(acc))
    d.text((W * .05 + hh * .8, hh * .32), kick or 'yourstudio', font=font('helvb', hh * .3), fill=(20, 20, 20))
    for k in range(3):
        d.ellipse([W * .86 + k * W * .03, hh * .47, W * .86 + k * W * .03 + W * .015, hh * .47 + W * .015], fill=(40, 40, 40))
    ih = W
    c.paste(cover(img, W, int(ih)), (0, int(hh)))
    y = hh + ih + H * .025; s = H * .035; lw = max(2, int(W * .008))
    x = W * .05  # heart, bubble, plane outlines
    d.ellipse([x, y, x + s * .6, y + s * .6], outline=(20, 20, 20), width=lw); d.ellipse([x + s * .4, y, x + s, y + s * .6], outline=(20, 20, 20), width=lw)
    d.polygon([(x, y + s * .35), (x + s, y + s * .35), (x + s * .5, y + s)], outline=(20, 20, 20), width=lw)
    x += s * 1.6; d.ellipse([x, y, x + s, y + s * .9], outline=(20, 20, 20), width=lw)
    x += s * 1.6; d.polygon([(x, y + s * .4), (x + s, y), (x + s * .6, y + s)], outline=(20, 20, 20), width=lw)
    y += s * 1.5
    if head:
        d.text((W * .05, y), head, font=font('helvb', H * .036), fill=(20, 20, 20)); y += H * .055
    bars(d, W * .05, y, W * .8, 2, H * .014, (205, 205, 205))
    return c


def rotpaste(base, card, cx, cy, ang, shadow=True):
    c = card.convert('RGBA'); r = c.rotate(ang, expand=True, resample=Image.BICUBIC)
    x, y = int(cx - r.width / 2), int(cy - r.height / 2)
    if shadow:
        a = r.split()[3].filter(ImageFilter.GaussianBlur(base.width * .02)).point(lambda v: v * .45)
        sh = Image.new('RGBA', r.size, (0, 0, 0, 0)); sh.putalpha(a); base.alpha_composite(sh, (x + int(base.width * .01), y + int(base.width * .02)))
    base.alpha_composite(r, (x, y))


def social1(bgimg, img, spec, S):
    base = bgimg.convert('RGBA').resize((S, S), Image.LANCZOS)
    card = social_card(img, int(S * .5), int(S * .5 * 1.42), None, spec['acc'], spec['head'], spec['kick'])
    m = Image.new('L', card.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, card.width - 1, card.height - 1], radius=S * .025, fill=255)
    card = card.convert('RGBA'); card.putalpha(m)
    rotpaste(base, card, S * .5, S * .53, 5)
    return base.convert('RGB')


def story_card(img, W, H, cap, acc):
    c = cover(img, W, H).convert('RGB'); c = shade_band(c, 'bottom', .55, .5); d = ImageDraw.Draw(c)
    for k in range(3):
        d.rounded_rectangle([W * .05 + k * W * .31, H * .025, W * .05 + k * W * .31 + W * .28, H * .025 + max(3, H * .008)], radius=3, fill=(255, 255, 255) if k == 0 else (255, 255, 255, 120))
    d.ellipse([W * .05, H * .05, W * .05 + W * .1, H * .05 + W * .1], fill=rgb(acc), outline=(255, 255, 255), width=max(2, int(W * .01)))
    f = fit(d, [cap], 'helvcb', W * .78, H * .1); w, h, b = tsize(d, cap, f)
    d.rectangle([W * .05, H * .8 - h * .25, W * .05 + w + W * .06, H * .8 + h * 1.3], fill=rgb(acc))
    d.text((W * .08 - b[0], H * .8 - b[1] + h * .05), cap, font=f, fill=(255, 255, 255))
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, W - 1, H - 1], radius=W * .06, fill=255)
    c = c.convert('RGBA'); c.putalpha(m); return c


def social3(imgs, spec, S):
    t = np.linspace(0, 1, S)
    g = np.array(rgb(spec['g1']), float)[None, None] * (1 - (t[None, :, None] + t[:, None, None]) / 2) + np.array(rgb(spec['g2']), float)[None, None] * ((t[None, :, None] + t[:, None, None]) / 2)
    base = Image.fromarray(g.astype(np.uint8)).convert('RGBA')
    W = int(S * .3); H = int(W * 1.78)
    rotpaste(base, story_card(imgs[1], W, H, spec['caps'][1], spec['acc']), S * .2, S * .52, 6)
    rotpaste(base, story_card(imgs[2], W, H, spec['caps'][2], spec['acc']), S * .8, S * .5, -6)
    rotpaste(base, story_card(imgs[0], int(W * 1.12), int(H * 1.12), spec['caps'][0], spec['acc']), S * .5, S * .5, -2)
    return base.convert('RGB')


def phone(img, W, spec, front=True):
    H = int(W * 2.05); c = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle([0, 0, W - 1, H - 1], radius=W * .16, fill=(18, 18, 20))
    b = int(W * .04); sw, sh = W - 2 * b, H - 2 * b
    scr = Image.new('RGB', (sw, sh), (250, 250, 250)); sd = ImageDraw.Draw(scr)
    scr.paste(cover(img, sw, int(sh * .62)), (0, 0))
    sd.rounded_rectangle([sw * .36, sh * .015, sw * .64, sh * .045], radius=sh * .02, fill=(10, 10, 10))
    if front:
        y = sh * .66
        sd.text((sw * .08, y), spec['head'], font=fit(sd, [spec['head']], 'helvb', sw * .84, sh * .06), fill=(20, 20, 20)); y += sh * .085
        bars(sd, sw * .08, y, sw * .8, 2, sh * .013, (200, 200, 200)); y += sh * .07
        sd.rounded_rectangle([sw * .08, y, sw * .92, y + sh * .07], radius=sh * .035, fill=rgb(spec['bg1']))
        s = 'Book a table' if 'Velvet' in spec['head'] else 'Start today'; f = font('helvb', sh * .03); w, h, bb = tsize(sd, s, f)
        sd.text((sw / 2 - w / 2 - bb[0], y + sh * .035 - h / 2 - bb[1]), s, font=f, fill=(255, 255, 255))
        for k in range(4):
            sd.ellipse([sw * (.14 + k * .22), sh * .93, sw * (.14 + k * .22) + sh * .03, sh * .96], fill=(170, 170, 170) if k else rgb(spec['bg1']))
    else:
        bars(sd, sw * .08, sh * .68, sw * .8, 4, sh * .016, (205, 205, 205))
    m = Image.new('L', (sw, sh), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, sw - 1, sh - 1], radius=W * .12, fill=255)
    c.paste(scr, (b, b), m); return c


def app(img, img2, spec, S):
    t = np.linspace(0, 1, S)[:, None, None]
    g = np.array(rgb(spec['bg1']), float) * (1 - t) + np.array(rgb(spec['bg2']), float) * t
    base = Image.fromarray(np.broadcast_to(g, (S, S, 3)).astype(np.uint8)).convert('RGBA')
    d = ImageDraw.Draw(base)
    for k in range(5):  # soft rings behind the phones
        r = S * (.18 + k * .1); d.ellipse([S * .5 - r, S * .5 - r, S * .5 + r, S * .5 + r], outline=rgb(spec['acc']) + (60,), width=max(2, S // 300))
    rotpaste(base, phone(img2, int(S * .3), spec, False), S * .66, S * .5, -8)
    rotpaste(base, phone(img, int(S * .33), spec, True), S * .38, S * .52, 6)
    return base.convert('RGB')


# ------------------------------------------------------------------ device shot (stage 2): laptop canvas + keep-mask
LAPTOP_SCREEN = [(.2, .12), (.79, .17), (.77, .56), (.19, .55)]  # TL TR BR BL (0..1), slightly turned like a hand-held shot
LAPTOP_DECK = [(.19, .55), (.77, .56), (.95, .8), (.05, .79)]


def persp_coeffs(src, dst):
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()


def warp(screen, quad, W, H):
    q = [(x * W, y * H) for x, y in quad]
    sw, sh = screen.size
    co = persp_coeffs([(0, 0), (sw, 0), (sw, sh), (0, sh)], q)
    out = screen.convert('RGBA').transform((W, H), Image.PERSPECTIVE, co, Image.BICUBIC)
    return out


def device_canvas(cv, screen, W, H, seed=0):
    """canvas with the warped screen, a dark bezel and a silver deck; mask keeps the screen"""
    base = canvas(cv, W, H, seed)
    d = ImageDraw.Draw(base)
    S = LAPTOP_SCREEN; cx = sum(p[0] for p in S) / 4; cy = sum(p[1] for p in S) / 4
    bez = [(cx + (x - cx) * 1.05, cy + (y - cy) * 1.07) for x, y in S]
    d.polygon([(x * W, y * H) for x, y in LAPTOP_DECK], fill=(196, 198, 204))
    d.polygon([(x * W, y * H) for x, y in bez], fill=(22, 22, 24))
    sc = warp(screen, S, W, H); base = base.convert('RGBA'); base.alpha_composite(sc); base = base.convert('RGB')
    keep = sc.split()[3].filter(ImageFilter.MaxFilter(3))
    mask = ImageChops.invert(keep)
    return base, mask, sc


# ------------------------------------------------------------------ project colour
def dominant_hue(img):
    a = np.array(img.convert('RGB').resize((96, 96)), float) / 255
    mx, mn = a.max(2), a.min(2); s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in a.reshape(-1, 3)])
    wgt = (hsv[:, 1] ** 2) * np.clip(hsv[:, 2] * 1.6, 0, 1)
    hist, _ = np.histogram(hsv[:, 0], bins=36, range=(0, 1), weights=wgt)
    hist = np.convolve(np.r_[hist[-2:], hist, hist[:2]], [1, 2, 3, 2, 1], 'valid')
    return (np.argmax(hist) + .5) / 36, hist.max() / max(1e-6, wgt.sum())


def page_colours(h):
    """deep, fully saturated page colour (the reference's #450003 for a red project) + a cream title tint"""
    hd = h * 360
    if 40 <= hd < 75: h = 38 / 360; hd = 38  # yellows go amber: a deep yellow reads olive
    v = .27 if (hd < 20 or hd >= 300) else .32 if hd < 40 else .3 if hd < 75 else .24 if hd < 170 else .26 if hd < 200 else .3
    bg = colorsys.hsv_to_rgb(h, 1.0, v); fg = colorsys.hsv_to_rgb(h, .05, .96)
    hx = lambda c: '#%02x%02x%02x' % tuple(int(round(x * 255)) for x in c)
    return hx(bg), hx(fg)


# ------------------------------------------------------------------ case-study hero (16:9, same colour world)
def hero(art, p, look, W=2400, H=1350, web_img=None):
    h = p['hue']
    bgc = colorsys.hsv_to_rgb(h, 1, .55)
    back = cover(art, W, H, zoom=1.15).filter(ImageFilter.GaussianBlur(W * .0375))
    back = ImageEnhance.Color(back).enhance(1.4)
    a = np.array(back, float) * .55 + np.array(bgc)[None, None] * 255 * .45
    base = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')
    v = p['id'] % 3
    if web_img is not None:
        w = int(W * .7); hh = int(w / web_img.width * web_img.height)
        rr = web_img.resize((w, hh), Image.LANCZOS).convert('RGBA')
        m = Image.new('L', rr.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, hh - 1], radius=W * .01, fill=255); rr.putalpha(m)
        rotpaste(base, rr, W / 2, H / 2 + H * .03, 0)
    elif v == 1:  # three phone-sized screens, like a microsite walkthrough (art shown whole, so set type is never cropped)
        sw, sh = int(W * .235), int(W * .235 * 1.62); scol = tuple(int(x * 255) for x in colorsys.hsv_to_rgb(h, .9, .32))
        for k, cx in enumerate((.2, .5, .8)):
            sc = Image.new('RGB', (sw, sh), scol); d = ImageDraw.Draw(sc)
            d.text((sw * .07, sh * .035), p['client'], font=font('helvb', sw * .065), fill=(255, 255, 255))
            for j in range(3):
                d.ellipse([sw * (.66 + j * .09), sh * .042, sw * (.66 + j * .09) + sw * .045, sh * .042 + sw * .045], fill=(255, 255, 255))
            a1 = cover(art, sw, sw, zoom=(1, 1.6, 1.25)[k], cy=(.5, .45, .6)[k]); sc.paste(a1, (0, int(sh * .12)))
            y = sh * .12 + sw + sh * .03
            if k == 1:  # key grid, like a "make your own" step
                kw = sw * .84 / 6
                for r_ in range(2):
                    for c_ in range(6):
                        d.rounded_rectangle([sw * .08 + c_ * kw, y + r_ * kw * 1.05, sw * .08 + c_ * kw + kw * .86, y + r_ * kw * 1.05 + kw * .9], radius=kw * .2, fill=(235, 235, 235))
                y += kw * 2.3
            else:
                bars(d, sw * .08, y, sw * .8, 2, sh * .012, (255, 255, 255)); y += sh * .07
            lbl = ['START', 'MAKE YOURS', 'SHARE'][k]; f = font('helvb', sw * .055); w, hh, b = tsize(d, lbl, f)
            by = min(y + sh * .02, sh * .9)
            d.rounded_rectangle([sw / 2 - w / 2 - sw * .08, by, sw / 2 + w / 2 + sw * .08, by + hh + sw * .08], radius=sw * .05, fill=(235, 235, 235))
            d.text((sw / 2 - w / 2 - b[0], by + sw * .04 - b[1]), lbl, font=f, fill=(20, 20, 20))
            m = Image.new('L', (sw, sh), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, sw - 1, sh - 1], radius=sw * .04, fill=255)
            sc = sc.convert('RGBA'); sc.putalpha(m); rotpaste(base, sc, W * cx, H * .6, 0)
    elif v == 2:  # the key visual large, with a detail crop beside it
        s = int(H * .78); a1 = cover(art, s, s).convert('RGBA')
        m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, s - 1, s - 1], radius=s * .02, fill=255); a1.putalpha(m)
        rotpaste(base, a1, W * .36, H * .5, 0)
        dw, dh = int(W * .26), int(H * .56); a2 = cover(art, dw, dh, cx=.65, cy=.4, zoom=1.8).convert('RGBA')
        m = Image.new('L', (dw, dh), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, dw - 1, dh - 1], radius=dw * .03, fill=255); a2.putalpha(m)
        rotpaste(base, a2, W * .78, H * .55, 0)
    else:  # centred card on the blurred backdrop
        s = int(H * .82); a1 = cover(art, s, s).convert('RGBA')
        m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, s - 1, s - 1], radius=s * .02, fill=255); a1.putalpha(m)
        rotpaste(base, a1, W * .5, H * .5, 0)
    return base.convert('RGB')
