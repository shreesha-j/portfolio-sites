"""Photographic fabric for the figure's clothes: SDXL inpainting img2img over guide renders of our own figure.

The guide renders (orthographic, bind pose, see _work/guide.html) keep his pose and silhouette; only the
jacket and trouser pixels (the cloth mask) are repainted at partial strength, so the fabric becomes photographic
while every fold stays where our shapes put it. Face, hands, glasses, beret and shoes are not touched.

  <inpaint-venv>/bin/python tools/cloth_photo.py GUIDE_DIR OUT_DIR [view:seed ...]
Model: diffusers/stable-diffusion-xl-1.0-inpainting-0.1 (CreativeML OpenRAIL++-M), local, on MPS.
Run it through .claude/skills/ditto-real-art/tools/heavy.py (one heavy job at a time).
"""
import os, sys, time
import numpy as np
import torch
from PIL import Image, ImageFilter
from diffusers import StableDiffusionXLInpaintPipeline

BASE = ("photograph of a man wearing an oversized black matte nylon bomber jacket with a ribbed knit collar, ribbed knit cuffs "
        "and a ribbed hem band, closed with a black zipper, soft natural fabric folds and creases, loose black cotton cargo trousers with "
        "side cargo pockets and seams, natural drape, soft even studio light, white background, sharp detailed fabric texture")
VIEW = {'front': 'front view, ', 'back': 'back view, seen from behind, ', 'left': 'side view, ', 'right': 'side view, '}
NEG = ("logo, text, letters, brand, emblem, patch, white zipper, silver zipper, hands, fingers, fist, quilted, puffer, padded channels, shiny, glossy, leather, latex, wetsuit, "
       "muscles, cartoon, illustration, 3d render, cgi, plastic, blurry, deformed, extra limbs")


def main(guide, out, *jobs):
    os.makedirs(out, exist_ok=True)
    jobs = jobs or ('front:21', 'front:22', 'back:31', 'back:32', 'left:41', 'right:51')
    todo = [j for j in jobs if not os.path.exists(os.path.join(out, j.replace(':', '_') + '.png'))]
    if not todo: return
    pipe = StableDiffusionXLInpaintPipeline.from_pretrained('diffusers/stable-diffusion-xl-1.0-inpainting-0.1',
                                                            torch_dtype=torch.float16, variant='fp16').to('mps')
    pipe.set_progress_bar_config(disable=True)
    for j in todo:
        view, seed = j.split(':'); t = time.time()
        img = Image.open(os.path.join(guide, f'{view}_color.jpg')).convert('RGB').resize((1024, 1024))
        m = np.asarray(Image.open(os.path.join(guide, f'{view}_mask.jpg')).convert('L').resize((1024, 1024))) > 128
        mask = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))
        g = torch.Generator('cpu').manual_seed(int(seed))
        res = pipe(prompt=VIEW[view] + BASE, negative_prompt=NEG, image=img, mask_image=mask, width=1024, height=1024,
                   strength=float(os.environ.get('STRENGTH', 0.6)), num_inference_steps=34, guidance_scale=6.0, generator=g).images[0]
        res.save(os.path.join(out, j.replace(':', '_') + '.png'))
        print(j, 'ok', '%.0fs' % (time.time() - t), flush=True)


if __name__ == '__main__':
    main(*sys.argv[1:])
