"""Text-to-image with the local SDXL inpainting model (whole-frame mask), for when Ollama's Z-Image is unavailable.

  inpaint-venv/bin/python sdxl_gen.py JOBS.json OUTDIR [name ...]
JOBS: {"name": {"prompt": "...", "w": 768, "h": 512, "seed": 1}} -- sizes are rendered at ~1 MP then saved at the job size.
Skips names already rendered. One image at a time (memory: ~8 GB on MPS).
"""
import json, os, sys, time
import torch
from PIL import Image
from diffusers import StableDiffusionXLInpaintPipeline

NEG = ('text, letters, watermark, logo, signature, border, frame, illustration, painting, cartoon, 3d render, cgi, '
       'deformed, extra fingers, blurry, oversaturated, plastic skin')


def main(jobs_file, outdir, *names):
    jobs = json.load(open(jobs_file)); os.makedirs(outdir, exist_ok=True)
    todo = [n for n in (names or list(jobs)) if not os.path.exists(os.path.join(outdir, n + '.png'))]
    if not todo:
        return
    pipe = StableDiffusionXLInpaintPipeline.from_pretrained(
        'diffusers/stable-diffusion-xl-1.0-inpainting-0.1', torch_dtype=torch.float16, variant='fp16').to('mps')
    pipe.set_progress_bar_config(disable=True)
    for n in todo:
        j, t = jobs[n], time.time()
        ar = j.get('w', 768) / j.get('h', 512)
        # ~1 MP, multiples of 64 (SDXL's native budget)
        H = int(round((1024 * 1024 / ar) ** .5 / 64) * 64); W = int(round(H * ar / 64) * 64)
        img = Image.new('RGB', (W, H), (128, 128, 128)); mask = Image.new('L', (W, H), 255)
        g = torch.Generator('cpu').manual_seed(int(j.get('seed', 1)))
        out = pipe(prompt=j['prompt'], negative_prompt=NEG, image=img, mask_image=mask, width=W, height=H,
                   strength=1.0, num_inference_steps=28, guidance_scale=6.5, generator=g).images[0]
        out.save(os.path.join(outdir, n + '.png'))
        print(n, 'ok', '%.0fs' % (time.time() - t), flush=True)


if __name__ == '__main__':
    main(*sys.argv[1:])
