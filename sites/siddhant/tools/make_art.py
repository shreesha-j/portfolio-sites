#!/usr/bin/env python3
"""Turn the local Z-Image Turbo renders (_work/gen/*.png) into page art (assets/art/*).

Each render is white-balanced so its paper goes to pure white (the page multiplies it onto the
scroll paper), then cropped to the role and box of the art it stands in for.
usage: python3 tools/make_art.py
"""
import os
import numpy as np
from PIL import Image, ImageOps

HERE = os.path.dirname(__file__)
GEN = os.path.join(HERE, '..', '_work', 'gen')
OUT = os.path.join(HERE, '..', 'assets', 'art')
os.makedirs(OUT, exist_ok=True)


def white(name, lift=1.0):
    im = Image.open(os.path.join(GEN, name)).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    corners = np.concatenate([a[:24, :24].reshape(-1, 3), a[:24, -24:].reshape(-1, 3), a[-24:, :24].reshape(-1, 3), a[-24:, -24:].reshape(-1, 3)])
    bg = np.percentile(corners, 60, axis=0)
    a = a / bg * 255 * lift
    # push near-white to white so no rectangle shows under multiply
    lum = a.mean(-1, keepdims=True)
    k = np.clip((lum - 228) / 20, 0, 1)
    a = a * (1 - k) + 255 * k
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def save(im, name, size, q=86):
    im = ImageOps.fit(im, size, Image.LANCZOS, centering=(0.5, 0.5)) if size else im
    im.save(os.path.join(OUT, name), quality=q)
    print(name, im.size)


# hero child: 2x of a 435x580 box
kid = white('kid_b.png')
save(kid.crop((0, 40, 768, 1064 - 40)), 'kid.jpg', (870, 1160))
# tech-stack strip: willow + swallows, 2x of 414x770
save(white('birds.png'), 'willow.jpg', (828, 1540))
# testimonials animals: 2x of 490x691, the pair sits at the bottom
mk = white('monkeys.png').crop((60, 120, 990, 940))
c = Image.new('RGB', (980, 1382), (255, 255, 255)); mk = mk.resize((940, int(940 * mk.height / mk.width)), Image.LANCZOS)
c.paste(mk, (20, 1382 - mk.height - 20)); c.save(os.path.join(OUT, 'monkeys.jpg'), quality=86); print('monkeys.jpg', c.size)
# ask-ai spirits: 2x of 333x500
save(white('spirit_a.png'), 'spirit_a.jpg', (666, 1000))
save(white('spirit_b.png'), 'spirit_b.jpg', (666, 1000))
# footer bamboo: 2x of 400x770
save(white('bamboo.png'), 'bamboo.jpg', (800, 1540))
# footer fox: 2x of 233x513 (fox kept whole, bottom aligned)
fx = white('fox.png').crop((150, 120, 700, 700))
c = Image.new('RGB', (466, 1026), (255, 255, 255)); fx = fx.resize((466, int(466 * fx.height / fx.width)), Image.LANCZOS)
c.paste(fx, (0, 150)); c.save(os.path.join(OUT, 'fox.jpg'), quality=86); print('fox.jpg', c.size)

# ask-ai hover: the same spirits in coloured ink (white paper stays white)
for n, col in (('spirit_a', (214, 112, 52)), ('spirit_b', (36, 138, 104))):
    a = np.asarray(Image.open(os.path.join(OUT, n + '.jpg')).convert('L')).astype(np.float32) / 255
    ink = (1 - a)[..., None]; c = np.array(col, np.float32)
    rgb = 255 * (1 - ink) + (c * 0.75 + np.array([40, 40, 36]) * 0.25) * ink
    Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, n + '_tint.jpg'), quality=86); print(n + '_tint.jpg')
