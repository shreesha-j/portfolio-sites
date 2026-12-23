#!/usr/bin/env python3
"""Image jobs for the work-grid key visuals (tools/art_concepts.py), rendered locally with SDXL inpainting.

  python3 tools/make_ai_jobs.py          -> _work/art/jobs.json + canvases (stage 1: every tile + mock-up content)
  python3 tools/make_ai_jobs.py 2        -> _work/art/jobs2.json (stage 2: device shots around the code-drawn screen)
  python3 .claude/skills/ditto-real-art/tools/heavy.py -- <inpaint-venv>/bin/python tools/gen_art.py _work/art/jobs.json _work/art
  python3 tools/make_assets.py           -> composes type / mock-ups, atlases, art, heroes, data.js

RESEED / OVERRIDE below record renders that were redone after the contact-sheet review.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from art_concepts import CONCEPTS, CONTENT, NEG
import compose as K

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '_work', 'art'); CV = os.path.join(OUT, 'cv'); os.makedirs(CV, exist_ok=True)
RESEED = {'t00': 1, 't11': 1, 't24': 1, 't37': 1, 'c33': 1}  # name -> seed offset, after review (stray lettering, mangled hands, empty frames)
OVERRIDE = {'t07': {'strength': .97}}  # name -> dict merged into the job after review


def job(name, prompt, cv, seed, neg='', s=.93, size=1024):
    p = os.path.join(CV, name + '.png')
    K.canvas(cv, size, size, seed).save(p)
    j = {'prompt': prompt, 'neg': NEG + neg, 'w': size, 'h': size, 'seed': seed + RESEED.get(name, 0), 'strength': s, 'init': 'cv/' + name + '.png'}
    j.update(OVERRIDE.get(name, {}))
    return j


stage = sys.argv[1] if len(sys.argv) > 1 else '1'
if stage == '1':
    jobs = {}
    for i, c in enumerate(CONCEPTS):
        if c['look'] == 'device':
            continue
        jobs[f't{i:02d}'] = job(f't{i:02d}', c['prompt'], c['cv'], 7100 + i, c.get('neg', ''), c.get('s', .93))
    for k, (pr, cv) in sorted(CONTENT.items()):
        jobs[k] = job(k, pr, cv, 8100 + sum(map(ord, k)), '', .93, 832)
    json.dump(jobs, open(os.path.join(OUT, 'jobs.json'), 'w'), indent=1)
    print(len(jobs), 'stage-1 jobs')
else:
    jobs = {}
    for i, c in enumerate(CONCEPTS):
        if c['look'] != 'device':
            continue
        site = dict(c['ui']['site']); imgs = [Image.open(os.path.join(OUT, site['img'] + '.png'))]
        scr = K.web(dict(site, acc='#ffffff'), imgs, 1200, 760)
        scr.save(os.path.join(CV, f't{i:02d}_screen.png'))
        base, mask, _ = K.device_canvas(c['cv'], scr, 1024, 1024, 7100 + i)
        base.save(os.path.join(CV, f't{i:02d}.png')); mask.save(os.path.join(CV, f't{i:02d}_mask.png'))
        n = f't{i:02d}'
        jobs[n] = {'prompt': c['prompt'], 'neg': NEG + c.get('neg', ''), 'w': 1024, 'h': 1024, 'seed': 7100 + i + RESEED.get(n, 0),
                   'strength': .92, 'init': f'cv/{n}.png', 'mask': f'cv/{n}_mask.png'}
        jobs[n].update(OVERRIDE.get(n, {}))
    json.dump(jobs, open(os.path.join(OUT, 'jobs2.json'), 'w'), indent=1)
    print(len(jobs), 'stage-2 jobs')
