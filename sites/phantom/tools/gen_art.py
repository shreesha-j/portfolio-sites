"""Render image jobs with the local SDXL 1.0 inpainting model (diffusers/stable-diffusion-xl-1.0-inpainting-0.1).

  <inpaint-venv>/bin/python tools/gen_art.py JOBS.json OUTDIR [name ...]
  (always run through .claude/skills/ditto-real-art/tools/heavy.py so only one heavy job runs at a time)

JOBS: {"name": {"prompt", "neg", "w", "h", "seed", "strength", "init": "canvas.png", "mask": "mask.png", "steps", "cfg"}}
  init  colour-layout canvas (written by make_ai_jobs.py); with strength < 1 its colours survive as the palette
  mask  white = paint, black = keep (stage-2 device shots keep the code-drawn screen); default: whole frame
Skips names already rendered. One image at a time.
"""
import json, os, sys, time
import torch
from PIL import Image
from diffusers import StableDiffusionXLInpaintPipeline


def main(jobs_file, outdir, *names):
    jobs = json.load(open(jobs_file)); os.makedirs(outdir, exist_ok=True)
    base = os.path.dirname(os.path.abspath(jobs_file))
    todo = [n for n in (names or list(jobs)) if not os.path.exists(os.path.join(outdir, n + '.png'))]
    if not todo:
        return
    pipe = StableDiffusionXLInpaintPipeline.from_pretrained(
        'diffusers/stable-diffusion-xl-1.0-inpainting-0.1', torch_dtype=torch.float16, variant='fp16').to('mps')
    pipe.set_progress_bar_config(disable=True)
    for n in todo:
        j, t = jobs[n], time.time()
        W, H = j.get('w', 1024), j.get('h', 1024)
        img = Image.open(os.path.join(base, j['init'])).convert('RGB').resize((W, H)) if j.get('init') else Image.new('RGB', (W, H), (128, 128, 128))
        mask = Image.open(os.path.join(base, j['mask'])).convert('L').resize((W, H)) if j.get('mask') else Image.new('L', (W, H), 255)
        g = torch.Generator('cpu').manual_seed(int(j.get('seed', 1)))
        out = pipe(prompt=j['prompt'], negative_prompt=j.get('neg', ''), image=img, mask_image=mask, width=W, height=H,
                   strength=float(j.get('strength', 0.93)), num_inference_steps=int(j.get('steps', 30)),
                   guidance_scale=float(j.get('cfg', 7.0)), generator=g).images[0]
        out.save(os.path.join(outdir, n + '.png'))
        print(n, 'ok', '%.0fs' % (time.time() - t), flush=True)


if __name__ == '__main__':
    main(*sys.argv[1:])
