"""Photographic cloth for the figure: the jacket and trousers get a UV atlas (xatlas) and a colour map baked from the
cloth photographs (tools/cloth_photo.py: SDXL img2img over orthographic guide renders of this same figure), each
texel taken from the views that see it most squarely, with a depth test so a raised arm does not print onto the
body behind it. Optionally the folds of an image-to-3D shape (tools/cloth_shape_hy3d.py) are added as geometry.

Used by tools/make_figure.py (bake_cloth). Inputs live in _work/cloth/: guide/camera.json (the guide camera),
guide/*_mask.jpg, photo/*.png; the chosen photos are copied to tools/cloth/ so the build is repeatable.
"""
import json, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CLOTH = os.path.join(HERE, 'cloth')


def _srgb2lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def _lin2srgb(c):
    c = np.clip(c, 0, None)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def load_views():
    from PIL import Image
    cam = json.load(open(os.path.join(CLOTH, 'camera.json')))
    views = []
    for name, spec in cam['photos'].items():
        img = np.asarray(Image.open(os.path.join(CLOTH, spec['img'])).convert('RGB')).astype(np.float32) / 255
        from scipy.ndimage import binary_erosion
        mask = binary_erosion(np.asarray(Image.open(os.path.join(CLOTH, spec['mask'])).convert('L').resize(img.shape[1::-1])) > 128, iterations=4)
        views.append({'name': name, 'yaw': cam['views'][name], 'img': img, 'mask': mask, 'weight': spec.get('weight', 1.0)})
    return cam, views


def to_view(P, yaw, cam):
    """bind-pose model coordinates -> the guide camera's world (x right, y up, z toward the camera) and pixels"""
    s, mid, half, N = cam['scale'], cam['mid'], cam['half'], cam['N']
    x, y, z = P[:, 0] * s, (P[:, 1] - mid) * s, P[:, 2] * s
    c, sn = np.cos(yaw), np.sin(yaw)
    xw, zw = x * c + z * sn, -x * sn + z * c
    u = (xw + half) / (2 * half) * N; v = (half - y) / (2 * half) * N
    return u, v, zw


def zbuffer(P, yaw, cam, res, grow=4):
    from scipy.ndimage import maximum_filter
    u, v, z = to_view(P, yaw, cam)
    k = res / cam['N']
    iu = np.clip((u * k).astype(int), 0, res - 1); iv = np.clip((v * k).astype(int), 0, res - 1)
    zb = np.full((res, res), -1e9); np.maximum.at(zb, (iv, iu), z)
    return maximum_filter(zb, size=grow), k


def _sample(img, u, v):
    H, W = img.shape[:2]
    x0 = np.clip(u - 0.5, 0, W - 1.001); y0 = np.clip(v - 0.5, 0, H - 1.001); ix, iy = x0.astype(int), y0.astype(int)
    fx, fy = (x0 - ix)[:, None], (y0 - iy)[:, None]
    return img[iy, ix] * (1 - fx) * (1 - fy) + img[iy, ix + 1] * fx * (1 - fy) + img[iy + 1, ix] * (1 - fx) * fy + img[iy + 1, ix + 1] * fx * fy


def raster_uv(T, UV, size):
    """every texel covered by the triangles in UV space: texel (row, col), triangle id, barycentrics"""
    rows, cols, tid, bary = [], [], [], []
    uv = UV * (size - 1); uv[:, 1] = (size - 1) - uv[:, 1]
    for t, tri in enumerate(T):
        a, b, c = uv[tri]
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int)
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        q = np.c_[gx.ravel(), gy.ravel()].astype(float)
        v0, v1 = b - a, c - a; den = v0[0] * v1[1] - v1[0] * v0[1]
        if abs(den) < 1e-12: continue
        w1 = ((q[:, 0] - a[0]) * v1[1] - v1[0] * (q[:, 1] - a[1])) / den; w2 = (v0[0] * (q[:, 1] - a[1]) - (q[:, 0] - a[0]) * v0[1]) / den; w0 = 1 - w1 - w2
        k = (w0 >= -0.01) & (w1 >= -0.01) & (w2 >= -0.01)
        if not k.any(): continue
        rows.append(q[k, 1].astype(int)); cols.append(q[k, 0].astype(int)); tid.append(np.full(k.sum(), t)); bary.append(np.c_[w0[k], w1[k], w2[k]])
    return np.concatenate(rows), np.concatenate(cols), np.concatenate(tid), np.concatenate(bary)


def bake_cloth(parts, names, size, out_path, vertex_normals, occluders, reduce=0.25):
    """parts: the figure's part dicts (V posed bind coords, F tris, W, C); names: which parts are cloth.
    Gives those parts an atlas (V/W/C/N/UV/F replaced, cut along the atlas seams) and writes the colour map."""
    import xatlas
    from PIL import Image
    cam, views = load_views()
    idx = [i for i, p in enumerate(parts) if p['name'] in names]
    # a lighter mesh first (the atlas cuts add vertices back along its seams): weights and shading follow the
    # nearest original vertex
    import fast_simplification
    from scipy.spatial import cKDTree
    for i in idx:
        p = parts[i]
        V2, F2 = fast_simplification.simplify(p['V'].astype(np.float32), p['F'].astype(np.int32), target_reduction=reduce)
        _, near = cKDTree(p['V']).query(V2)
        p['V'], p['F'], p['W'], p['C'] = V2.astype(np.float64), F2.astype(np.int64), p['W'][near], p['C'][near]
    atlas = xatlas.Atlas()
    for i in idx:
        atlas.add_mesh(parts[i]['V'].astype(np.float32), parts[i]['F'].astype(np.uint32))
    po = xatlas.PackOptions(); po.resolution = size; po.padding = 6; po.bilinear = True
    atlas.generate(pack_options=po)
    zbs = [zbuffer(occluders, v['yaw'], cam, 2048) for v in views]
    tex_acc = np.zeros((size, size, 3)); tex_w = np.zeros((size, size)); cover = np.zeros((size, size), bool)
    for n, i in enumerate(idx):
        p = parts[i]
        vm, F2, UV = atlas[n]
        N0 = vertex_normals(p['V'], p['F'])
        p['V'], p['W'], p['C'], p['N'], p['UV'], p['F'] = p['V'][vm], p['W'][vm], p['C'][vm], N0[vm], UV.astype(np.float64), F2.astype(np.int64)
        rr, cc, tid, B = raster_uv(p['F'], p['UV'], size)
        tri = p['F'][tid]
        P = (B[:, :, None] * p['V'][tri]).sum(1)
        Nn = (B[:, :, None] * p['N'][tri]).sum(1); Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-9)
        cover[rr, cc] = True
        for v, (zb, k) in zip(views, zbs):
            u, vv, z = to_view(P, v['yaw'], cam)
            # facing this view: the normal turned the same way the model was turned for the photo
            c, sn = np.cos(v['yaw']), np.sin(v['yaw'])
            nz = -Nn[:, 0] * sn + Nn[:, 2] * c
            iu = np.clip((u * k).astype(int), 0, zb.shape[1] - 1); iv = np.clip((vv * k).astype(int), 0, zb.shape[0] - 1)
            seen = z >= zb[iv, iu] - 0.06
            mu = np.clip(u.astype(int), 0, v['mask'].shape[1] - 1); mv = np.clip(vv.astype(int), 0, v['mask'].shape[0] - 1)
            inside = v['mask'][mv, mu]
            w = np.clip(nz, 0, 1) ** 3 * seen * inside * v['weight']
            col = _sample(v['img'], u, vv)
            np.add.at(tex_acc, (rr, cc), w[:, None] * _srgb2lin(col))
            np.add.at(tex_w, (rr, cc), w)
    lin = tex_acc / np.maximum(tex_w, 1e-6)[..., None]
    # the photographs' few bright bits (a pale zip, a glint) pressed down into the dark fabric
    # (the folds' own soft highlights stay; the fabric is a neutral black, so stray hue from a hand or face is dropped)
    lum = lin.mean(2, keepdims=True); knee = float(os.environ.get('CLOTH_KNEE', 0.12))
    lin = np.where(lum > knee, lin * (knee + (lum - knee) * 0.3) / np.maximum(lum, 1e-6), lin)
    lum = lin.mean(2, keepdims=True)
    lin = lum + (lin - lum) * 0.25
    have = tex_w > 0.02
    # the fabric's own black, matched to the old cloth's albedo; texels no view saw take the mean
    med = np.median(lin[have], axis=0) if have.any() else np.array([0.01, 0.01, 0.01])
    gain = float(os.environ.get('CLOTH_MED', 0.012)) / max(float(med.mean()), 1e-4)
    lin = lin * gain
    lin[~have] = med * gain
    # fill out from the seen texels into the unseen and past the islands' edges
    done = have.copy()
    for _ in range(40):
        acc = np.zeros_like(lin); cnt = np.zeros((size, size))
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            acc += np.roll(lin * done[..., None], (dy, dx), (0, 1)); cnt += np.roll(done, (dy, dx), (0, 1))
        grow = ~done & (cnt > 0)
        if not grow.any(): break
        lin[grow] = acc[grow] / cnt[grow][:, None]; done |= grow
    img = (np.clip(_lin2srgb(lin), 0, 1) * 255).astype(np.uint8)
    Image.fromarray(img).save(out_path, quality=90)
    return {'seen': float(have[cover].mean()) if cover.any() else 0.0, 'gain': gain}


def load_shape(path, cam, alpha_path, body_P, body_mask):
    """the image-to-3D shape, placed in our model space: its front outline matched to his outline in the guide
    render (the shape model works on the cut-out photo, so its x/y follow the picture), depth centred on his body"""
    from PIL import Image
    z = np.load(path); H = z['V'].astype(float); Fh = z['F']
    a = np.asarray(Image.open(alpha_path).convert('RGB')).astype(int).min(2) < 236
    ys, xs = np.nonzero(a)
    N, half, s, mid = cam['N'], cam['half'], cam['scale'], cam['mid']
    xw0, xw1 = xs.min() / N * 2 * half - half, xs.max() / N * 2 * half - half
    yw1, yw0 = half - ys.min() / N * 2 * half, half - ys.max() / N * 2 * half
    k = (yw1 - yw0) / (H[:, 1].max() - H[:, 1].min())
    xw = (H[:, 0] - (H[:, 0].max() + H[:, 0].min()) / 2) * k + (xw0 + xw1) / 2
    yw = (H[:, 1] - H[:, 1].min()) * k + yw0
    zw = H[:, 2] * k
    P = np.c_[xw / s, yw / s + mid, zw / s]
    # depth: the middle of his torso
    tor = body_P[body_mask]
    sel = (np.abs(P[:, 0]) < np.abs(tor[:, 0]).max()) & (P[:, 1] > tor[:, 1].min()) & (P[:, 1] < tor[:, 1].max())
    P[:, 2] += np.median(tor[:, 2]) - 0.5 * (np.percentile(P[sel, 2], 95) + np.percentile(P[sel, 2], 5))
    return P, Fh


def shape_offsets(S, Nf, shape_P, reach=0.45):
    """for each shell point: how far along its normal the generated surface lies (nearest point of a dense cloud),
    and how much to trust it (fades out beyond `reach`, where the two shapes do not agree)"""
    from scipy.spatial import cKDTree
    tree = cKDTree(shape_P)
    d, i = tree.query(S, k=6)
    w = 1 / np.maximum(d, 1e-4); w /= w.sum(1, keepdims=True)
    T = (shape_P[i] * w[..., None]).sum(1)
    off = ((T - S) * Nf).sum(1)
    side = np.linalg.norm((T - S) - off[:, None] * Nf, axis=1)
    trust = np.clip(1 - np.abs(off) / reach, 0, 1) * np.clip(1 - side / reach, 0, 1)
    return off, trust
