"""Image-to-3D shape of the clothed figure with Tencent Hunyuan3D-2mini (shape model only), on MPS or CPU.

  _work/hy3d/venv/bin/python tools/cloth_shape_hy3d.py PHOTO.png MASK.jpg OUT.obj [seed]
PHOTO is a cloth photograph from tools/cloth_photo.py (front view); MASK is any figure mask (non-white = figure)
used to cut him out. Code from github.com/Tencent/Hunyuan3D-2 (in _work/hy3d/src), weights tencent/Hunyuan3D-2mini,
both under the Tencent Hunyuan 3D 2.0 Community License (see README). Run through heavy.py.
"""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), '_work', 'hy3d', 'src'))
import numpy as np
import torch
from PIL import Image


def main(photo, guide, out, seed='1'):
    from hy3dgen.shapegen import Hunyuan3DDiTFlowMatchingPipeline
    img = Image.open(photo).convert('RGB')
    g = np.asarray(Image.open(guide).convert('RGB').resize(img.size)).astype(int)
    alpha = (g.min(2) < 236).astype(np.uint8) * 255                   # (the guide's white background is the cut)
    rgba = np.dstack([np.asarray(img), alpha]); im = Image.fromarray(rgba, 'RGBA')
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    t = time.time()
    pipe = Hunyuan3DDiTFlowMatchingPipeline.from_pretrained('tencent/Hunyuan3D-2mini', subfolder='hunyuan3d-dit-v2-mini',
                                                            use_safetensors=True, device=dev, dtype=torch.float32)
    print('loaded', '%.0fs' % (time.time() - t), dev, flush=True)
    t = time.time()
    mesh = pipe(image=im, num_inference_steps=40, octree_resolution=320, num_chunks=20000,
                generator=torch.Generator('cpu').manual_seed(int(seed)), output_type='trimesh')[0]
    mesh.export(out)
    print('shape', len(mesh.vertices), 'verts', len(mesh.faces), 'faces', '%.0fs' % (time.time() - t), flush=True)


if __name__ == '__main__':
    main(*sys.argv[1:])
