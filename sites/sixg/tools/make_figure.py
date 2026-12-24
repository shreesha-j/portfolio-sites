"""Build the falling figure for #555 sixg: an original young man made from the MakeHuman CC0 base mesh
(body shape mixed from its targets), posed mid-jump with its skeleton, dressed in clothing built here
(puffer jacket, baggy trousers, knit cap, sunglasses, chunky sneakers), exported for three.js as one
skinned mesh with 19 bones (assets/figure/figure.bin + figure.json).

run:  _work/venv/bin/python -I tools/make_figure.py [--phone]     (--phone: one subdivision less, figure-phone.*)
      debug: NODETAIL=1 (no cloth folds), NOAO=1 (no baked occlusion), NOCLOTHMAP=1 (no photo map)
      optional: NOSHAPE=0 adds the Hunyuan3D-2mini shape from _work/cloth/shape.npz (off by default, see README)
data: _work/mh/ (base.obj, rigs/default.mhskel, rigs/default_weights.mhw, targets/...) from
      github.com/makehumancommunity/makehuman, assets released under CC0 1.0.
"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import figlib as fl

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
MH = os.path.join(SITE, '_work', 'mh')
OUT = os.path.join(SITE, 'assets', 'figure')

# ---------------- body ----------------
V0, VT, F, FT, G = fl.load_obj(os.path.join(MH, '3dobjs', 'base.obj'))
V = fl.apply_targets(V0, os.path.join(MH, 'targets', 'macrodetails'), {
    'caucasian-male-young.target': 0.5, 'asian-male-young.target': 0.3, 'african-male-young.target': 0.2,
    'universal-male-young-maxmuscle-averageweight.target': 0.25,
    'height/male-young-averagemuscle-averageweight-maxheight.target': 0.2,
    'proportions/male-young-averagemuscle-averageweight-idealproportions.target': 0.6,
})
sk = fl.Skeleton(os.path.join(MH, 'rigs', 'default.mhskel'), os.path.join(MH, 'rigs', 'default_weights.mhw'), V)
H = sk.head

REDUCED = ['hips', 'spine', 'chest', 'neck', 'head', 'clavicleL', 'upperarmL', 'forearmL', 'handL', 'clavicleR', 'upperarmR', 'forearmR', 'handR',
           'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']
RPARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
RPIVOT = {'hips': 'spine05', 'spine': 'spine03', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head'}
for s in 'LR':
    RPARENT.update({f'clavicle{s}': 'chest', f'upperarm{s}': f'clavicle{s}', f'forearm{s}': f'upperarm{s}', f'hand{s}': f'forearm{s}',
                    f'thigh{s}': 'hips', f'shin{s}': f'thigh{s}', f'foot{s}': f'shin{s}'})
    RPIVOT.update({f'clavicle{s}': f'clavicle.{s}', f'upperarm{s}': f'upperarm01.{s}', f'forearm{s}': f'lowerarm01.{s}', f'hand{s}': f'wrist.{s}',
                   f'thigh{s}': f'upperleg01.{s}', f'shin{s}': f'lowerleg01.{s}', f'foot{s}': f'foot.{s}'})


def reduce(name):
    side = name[-1] if name[-2:] in ('.L', '.R') else ''
    base = name.split('.')[0]
    if base in ('root', 'pelvis'): return 'hips'
    if base in ('spine05', 'spine04', 'spine03'): return 'spine'
    if base in ('spine02', 'spine01', 'breast'): return 'chest'
    if base.startswith('neck'): return 'neck'
    if base == 'clavicle': return 'clavicle' + side
    if base in ('shoulder01', 'upperarm01', 'upperarm02'): return 'upperarm' + side
    if base.startswith('lowerarm'): return 'forearm' + side
    if base == 'wrist' or base.startswith(('metacarpal', 'finger')): return 'hand' + side
    if base.startswith('upperleg'): return 'thigh' + side
    if base.startswith('lowerleg'): return 'shin' + side
    if base == 'foot' or base.startswith('toe'): return 'foot' + side
    return 'head'


# per-vertex weights over the reduced bones (dense, n x 19)
RW = np.zeros((len(V), len(REDUCED)))
for b, (i, w) in sk.W.items():
    np.add.at(RW, (i, REDUCED.index(reduce(b))), w)
s = RW.sum(1); RW[s > 0] /= s[s > 0, None]

# a little more head for the body (as the reference's reads in its bulky clothes); the skeleton follows
_hw = RW[:, REDUCED.index('head')] + 0.5 * RW[:, REDUCED.index('neck')]
_piv = sk.head['neck03']
V = _piv + (V - _piv) * (1 + 0.21 * _hw)[:, None]
# and a longer neck: the head and the top of the neck rise, so his jaw and neck clear the collar
_n0, _n3 = sk.head['neck01'][1], sk.head['neck03'][1]
_up = np.clip(RW[:, REDUCED.index('head')] + RW[:, REDUCED.index('neck')] * np.clip((V[:, 1] - _n0) / max(_n3 - _n0, 1e-3), 0, 1), 0, 1)
V[:, 1] += 0.32 * _up
sk = fl.Skeleton(os.path.join(MH, 'rigs', 'default.mhskel'), os.path.join(MH, 'rigs', 'default_weights.mhw'), V)
H = sk.head


# ---------------- pose: mid-jump, arms up, one knee up ----------------
def n(*v):
    v = np.array(v, float); return v / np.linalg.norm(v)

def finger_curls(side, deg1, deg2, deg3, spread):
    """open hand: fingers a little curled, spread apart (rest frame axes)."""
    out = {}
    sg = 1 if side == 'L' else -1
    w = H[f'wrist.{side}']
    for f in range(1, 6):
        b1 = f'finger{f}-1.{side}'
        d = sk.tail[b1] - H[b1]; d /= np.linalg.norm(d)
        palm = np.cross(H[f'finger5-1.{side}'] - H[f'finger2-1.{side}'], H[f'finger3-1.{side}'] - w) * sg
        palm /= np.linalg.norm(palm)
        axis = np.cross(d, palm)
        k = 0.45 if f == 1 else 1.0
        sp = (f - 3) * spread * sg
        out[b1] = fl.rot(palm, sp) @ fl.rot(axis, deg1 * k)
        out[f'finger{f}-2.{side}'] = fl.rot(axis, deg2 * k)
        out[f'finger{f}-3.{side}'] = fl.rot(axis, deg3 * k)
    return out

POSE = json.load(open(os.path.join(HERE, 'figure_pose.json')))
aims = {}
for b, (end, d, tw) in POSE['aims'].items():
    aims[b] = (end, n(*d), tw)
extra = {}
extra.update(finger_curls('L', *POSE['fingers'])); extra.update(finger_curls('R', *POSE['fingers']))
for b, e in POSE.get('local', {}).items():
    extra[b] = fl.euler(*e)
local = fl.pose_aim(sk, aims, extra)
Gm, M = sk.global_transforms(local)

body_f = F[G == 'body']
eye_f = F[(G == 'helper-l-eye') | (G == 'helper-r-eye')]


def posed(X):
    return sk.skin(X, M)

VP = posed(V)
JP = {b: Gm[RPIVOT[b]][:3, 3] for b in REDUCED}

# ---------------- export ----------------
def export(parts, path_bin, path_json, pick=None):
    """parts: list of dicts {name, V (posed), F (tris), W (n x 19), C (n x 4 uint8)}"""
    allV, allN, allW, allC, allI, allUV, info = [], [], [], [], [], [], []
    off = 0; ioff = 0
    for p in parts:
        Vp, T = p['V'], p['F']
        N = p['N'] if 'N' in p else fl.vertex_normals(Vp, T)
        allV.append(Vp); allN.append(N); allW.append(p['W']); allC.append(np.round(p['C'])); allI.append(T + off)
        allUV.append(p['UV'] if 'UV' in p else np.zeros((len(Vp), 2)))
        info.append({'name': p['name'], 'start': ioff, 'count': int(T.size)})
        off += len(Vp); ioff += T.size
    Vv = np.concatenate(allV); Nn = np.concatenate(allN); Ww = np.concatenate(allW); Cc = np.concatenate(allC); Ii = np.concatenate(allI).ravel()
    # top 4 bones per vertex
    order = np.argsort(-Ww, axis=1)[:, :4]
    wv = np.take_along_axis(Ww, order, 1); wv /= np.maximum(wv.sum(1, keepdims=True), 1e-9)
    wq = np.round(wv * 255).astype(int); wq[:, 0] += 255 - wq.sum(1)
    lo, hi = Vv.min(0), Vv.max(0)
    q = np.round((Vv - lo) / (hi - lo) * 65535 - 32768).astype(np.int16)
    nq = np.round(Nn * 127).astype(np.int8); nq = np.c_[nq, np.zeros(len(nq), np.int8)]
    blob, lay = bytearray(), {}
    def put(key, arr):
        while len(blob) % 4: blob.append(0)
        lay[key] = [len(blob), int(arr.size)]
        blob.extend(arr.tobytes())
    put('position', q.ravel()); put('normal', nq.ravel())
    put('skinIndex', order.astype(np.uint8).ravel()); put('skinWeight', wq.astype(np.uint8).ravel())
    put('color', Cc.astype(np.uint8).ravel())
    put('uv', np.round(np.clip(np.concatenate(allUV), 0, 1) * 65535).astype(np.uint16).ravel())
    put('index', Ii.astype(np.uint32 if len(Vv) > 65535 else np.uint16))
    if pick is not None:
        put('pickPosition', pick[0].astype(np.float32).ravel()); put('pickIndex', pick[1].astype(np.uint16 if len(pick[0]) < 65536 else np.uint32).ravel())
    ys = Vv[::6, 1]
    meta = {
        'about': 'Original figure built from the MakeHuman CC0 base mesh; see tools/make_figure.py',
        'count': int(len(Vv)), 'bmin': lo.tolist(), 'bmax': hi.tolist(), 'layout': lay,
        'index32': bool(len(Vv) > 65535), 'pick32': bool(pick is not None and len(pick[0]) >= 65536),
        'parts': info, 'minY': float(ys.min()), 'maxY': float(ys.max()),
        'bones': [{'name': b, 'parent': (REDUCED.index(RPARENT[b]) if RPARENT[b] else -1), 'pos': JP[b].tolist()} for b in REDUCED],
    }
    os.makedirs(os.path.dirname(path_bin), exist_ok=True)
    open(path_bin, 'wb').write(bytes(blob))
    json.dump(meta, open(path_json, 'w'))
    print(os.path.basename(path_bin), len(Vv), 'verts', Ii.size // 3, 'tris', round(len(blob) / 1e6, 2), 'MB')


# ---------------- helpers on the posed body ----------------
RNG = np.random.default_rng(555)
BF = body_f                                   # body quads (indices into V)
BFT = FT[G == 'body']                         # their UV corners
BT = fl.quads_to_tris(BF)
BN = fl.vertex_normals(VP, BT)                # posed normals
dom = RW.argmax(1)
D = lambda name: REDUCED.index(name)


def smooth_normals(N, F, it=12):
    N2 = fl.smooth(N, F, n_iter=it, lam=0.6, mu=-0.0)
    return N2 / np.maximum(np.linalg.norm(N2, axis=1, keepdims=True), 1e-9)


class Field:
    """smooth random field: sum of random plane waves (a cheap 3D noise)."""
    def __init__(self, freq, n=24, seed=0):
        r = np.random.default_rng(seed)
        k = r.normal(size=(n, 3)); k /= np.linalg.norm(k, axis=1, keepdims=True)
        self.k = k * freq * r.uniform(0.7, 1.3, (n, 1)); self.ph = r.uniform(0, 2 * np.pi, n); self.n = n
    def __call__(self, P):
        return np.sin(P @ self.k.T + self.ph).sum(1) / np.sqrt(self.n / 2)


def seg_param(P, a, b):
    """position along a->b (0..1, unclamped) and the angle round it."""
    ax = b - a; L = np.linalg.norm(ax); ax = ax / L
    t = (P - a) @ ax / L
    ref = np.cross(ax, [0, 0, 1.0]);
    if np.linalg.norm(ref) < 0.2: ref = np.cross(ax, [1.0, 0, 0])
    ref /= np.linalg.norm(ref); ref2 = np.cross(ax, ref)
    d = P - a - np.outer((P - a) @ ax, ax)
    th = np.arctan2(d @ ref2, d @ ref)
    return t, th, L


def submesh(Fq, keep_v):
    """faces (quads) whose 4 verts are kept -> (verts used, local quads)"""
    f = Fq[keep_v[Fq].all(1)]
    used = np.unique(f)
    remap = -np.ones(len(keep_v), int); remap[used] = np.arange(len(used))
    return used, remap[f]


def boundary_loops_edges(F):
    E = np.concatenate([F[:, [i, (i + 1) % F.shape[1]]] for i in range(F.shape[1])])
    Es = np.sort(E, 1)
    u, c = np.unique(Es, axis=0, return_counts=True)
    bset = {tuple(x) for x in u[c == 1]}
    return np.array([e for e in E if tuple(sorted(e)) in bset])  # directed boundary edges


FQ = [None]


def envelope(S, wgt, A, B, nth=56, nh=28, sig=(2.2, 1.6), lift=0.04):
    """push points (weighted by wgt) out to a smooth envelope round the segment A->B: the largest radius per
    (angle, height) cell, blurred, so hollows between bulges fill as cloth would and the outline stays round"""
    from scipy.ndimage import gaussian_filter
    ax = (B - A) / np.linalg.norm(B - A); L = np.linalg.norm(B - A)
    ref = np.cross(ax, [0, 0, 1.0]); ref = ref if np.linalg.norm(ref) > 0.2 else np.cross(ax, [1.0, 0, 0]); ref /= np.linalg.norm(ref); ref2 = np.cross(ax, ref)
    q = S - A; h = q @ ax; rv = q - np.outer(h, ax); r = np.linalg.norm(rv, axis=1)
    th = np.arctan2(rv @ ref2, rv @ ref)
    m = wgt > 0.05
    if m.sum() < 20: return S
    h0, h1 = h[m].min(), h[m].max()
    ih = np.clip(((h - h0) / max(h1 - h0, 1e-3) * (nh - 1)).round().astype(int), 0, nh - 1)
    it = (((th + np.pi) / (2 * np.pi)) * nth).astype(int) % nth
    grid = np.zeros((nh, nth)); has = np.zeros((nh, nth))
    np.maximum.at(grid, (ih[m], it[m]), r[m]); has[ih[m], it[m]] = 1
    # fill empty cells from their neighbours, then blur (periodic round the axis)
    g2 = gaussian_filter(grid * has, sig, mode=('nearest', 'wrap')); h2 = gaussian_filter(has, sig, mode=('nearest', 'wrap'))
    filled = np.where(has > 0, grid, g2 / np.maximum(h2, 1e-6))
    env = gaussian_filter(filled, sig, mode=('nearest', 'wrap'))
    env = np.maximum(env, gaussian_filter(np.maximum(env, filled), sig, mode=('nearest', 'wrap')))
    target = env[ih, it] + lift
    newr = np.where(m, r + np.clip(target - r, 0, None) * np.clip(wgt, 0, 1), r)
    dirv = rv / np.maximum(r, 1e-9)[:, None]
    return A + np.outer(h, ax) + dirv * newr[:, None]


def smooth_boundary(P, be, it=20):
    """relax points along their open boundary loops (1D Laplacian on the loop)"""
    P = P.copy(); n = len(P)
    nb = [[] for _ in range(n)]
    for a, b in be: nb[a].append(b); nb[b].append(a)
    vs = np.unique(be)
    pairs = np.array([(v, nb[v][0], nb[v][1]) for v in vs if len(nb[v]) == 2])
    if not len(pairs): return P
    for _ in range(it):
        P[pairs[:, 0]] = 0.5 * P[pairs[:, 0]] + 0.25 * (P[pairs[:, 1]] + P[pairs[:, 2]])
    return P


def shell(used, Fl, thick, extra_fn=None, levels=2, lip=True, drape=24, keep=0.7, pre=0, envelopes=(), clear=0.1):
    """offset a body patch (posed) outward by thick (per used vert) and let it hang over the body like cloth:
    smooth it, push it back out wherever it came closer than keep*thick, repeat. Then subdivide, smooth and
    add detail along the normals. Returns V, quads, weights, base (pre-detail) positions and body points."""
    P = VP[used].copy(); Nn = smooth_normals(BN[used], Fl, 14)
    be = boundary_loops_edges(Fl)
    if len(be):
        P = smooth_boundary(P, be, 25)
    if pre:
        # the cloth does not follow the muscles: start from a much smoother body
        pin = np.zeros(len(P), bool); pin[np.unique(boundary_loops_edges(Fl))] = True
        Ps = fl.smooth(P, Fl, n_iter=pre, lam=0.5, mu=0, mask=~pin if pre > 100 else None)
        Nn = smooth_normals(fl.vertex_normals(Ps, fl.quads_to_tris(Fl)), Fl, 6)
        S = Ps + Nn * thick[:, None]
    else:
        S = P + Nn * thick[:, None]
    for _ in range(drape):
        S = fl.smooth(S, Fl, n_iter=3, lam=0.6, mu=-0.64)
        h = ((S - P) * Nn).sum(1)
        S = S + Nn * np.maximum(0, keep * thick - h)[:, None]
    # cloth does not dip between the muscles: round a body part, push the shell out to a blurred envelope of itself
    for env_ in envelopes:
        wfn, A_, B_ = env_[:3]; kw = env_[3] if len(env_) > 3 else {}
        S = envelope(S, wfn(used), A_, B_, **kw)
        S = fl.smooth(S, Fl, n_iter=4, lam=0.6, mu=-0.62)
    W = RW[used]; src = P.copy(); T = thick.copy()
    Fq = Fl
    for _ in range(levels):
        S, Fq, (W, src, T) = fl.subdivide_quads(S, Fq, (W, src, T))
        S = fl.smooth(S, Fq, n_iter=4)
    Nf = fl.vertex_normals(S, fl.quads_to_tris(Fq))
    base = S.copy()
    if extra_fn is not None and not os.environ.get('NODETAIL'):
        FQ[0] = Fq
        S = S + Nf * extra_fn(S, src, Nf, T)[:, None]
        h = ((S - src) * Nf).sum(1)                               # (the body stays inside the cloth)
        S = S + Nf * np.maximum(0, clear - h)[:, None]
    if lip:
        # close the cuffs: a ring back toward the body along every open edge
        be = boundary_loops_edges(Fq)
        if len(be):
            vs = np.unique(be)
            inner = len(S) + np.arange(len(vs)); m = -np.ones(len(S), int); m[vs] = inner
            Pin = src[vs] + (S[vs] - src[vs]) * 0.15
            S = np.r_[S, Pin]; W = np.r_[W, W[vs]]; src = np.r_[src, src[vs]]; base = np.r_[base, Pin]
            lipq = np.c_[be[:, 1], be[:, 0], m[be[:, 0]], m[be[:, 1]]]
            Fq = np.r_[Fq, lipq]
    return S, Fq, W, base, src


def ridge(x):
    s = 0.5 + 0.5 * np.cos(x)
    return np.sqrt(np.clip(s, 0, 1))


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


bodyset = np.zeros(len(V), bool); bodyset[np.unique(BF)] = True
Y = V[:, 1]                                    # rest height (for region cuts)
hipY = sk.head['upperleg01.L'][1]
J = {k: Gm[k][:3, 3] for k in sk.order}        # posed joint heads


def wsum(*names):
    return RW[:, [D(n) for n in names]].sum(1)

# ---------------- regions (on the body, by rest weights and heights) ----------------
armw = wsum('clavicleL', 'upperarmL', 'forearmL', 'clavicleR', 'upperarmR', 'forearmR')
handw = wsum('handL', 'handR')
legw = wsum('thighL', 'shinL', 'thighR', 'shinR')
footw = wsum('footL', 'footR')
headw = wsum('head')
neckw = wsum('neck')
torso = bodyset & (headw < 0.5) & (handw < 0.35) & (footw < 0.5)
# forearm param to cut the sleeve at the wrist; shin param for the trouser hem
def side_param(prefix_a, prefix_b, side):
    a, b = sk.head[f'{prefix_a}.{side}'], sk.head[f'{prefix_b}.{side}']
    t, _, _ = seg_param(V, a, b); return t
fa = np.where(V[:, 0] > 0, side_param('lowerarm01', 'wrist', 'L'), side_param('lowerarm01', 'wrist', 'R'))
sh = np.where(V[:, 0] > 0, side_param('lowerleg01', 'foot', 'L'), side_param('lowerleg01', 'foot', 'R'))
isForearm = wsum('forearmL', 'forearmR') > 0.5
isShin = wsum('shinL', 'shinR') > 0.5
jacket_m = torso & (Y > hipY + 0.55) & ~(isForearm & (fa > 1.02)) & (legw < 0.5) & ~((neckw > 0.5) & (Y > sk.head['neck01'][1] + 0.15))
pants_m = torso & (Y < hipY + 1.9) & (armw < 0.3) & ~(isShin & (sh > 0.93)) & (neckw < 0.1)
shoe_m = bodyset & ((footw > 0.4) | (isShin & (sh > 0.86)))

LEVELS = 1 if '--phone' in sys.argv else 2
NOISE_A, NOISE_B, NOISE_C = Field(1.6, seed=1), Field(3.3, seed=2), Field(7.0, seed=3)


def limb_frame(P, side_of_x):
    """for points on arms/legs: which posed segment, its param and angle (by nearest segment)."""
    segs = []
    for s in 'LR':
        segs += [(f'upperarm01.{s}', f'lowerarm01.{s}', 'arm_up'), (f'lowerarm01.{s}', f'wrist.{s}', 'arm_lo'),
                 (f'upperleg01.{s}', f'lowerleg01.{s}', 'leg_up'), (f'lowerleg01.{s}', f'foot.{s}', 'leg_lo')]
    best = np.full(len(P), 1e9); out_t = np.zeros(len(P)); out_th = np.zeros(len(P)); out_k = np.zeros(len(P), int); out_L = np.zeros(len(P))
    for k, (a, b, _) in enumerate(segs):
        A, B = J[a], J[b]
        t, th, L = seg_param(P, A, B)
        tc = np.clip(t, 0, 1)
        d = np.linalg.norm(P - (A + np.outer(tc, B - A)), axis=1)
        m = d < best
        best[m] = d[m]; out_t[m] = t[m]; out_th[m] = th[m]; out_k[m] = k; out_L[m] = L
    kinds = np.array([s[2] for s in segs])[out_k]
    return out_t, out_th, kinds, out_L


# ---------------- jacket: an oversized puffer, quilted, zip to the chin ----------------
def limb_axis(P):
    """the direction of the nearest posed limb segment (arms, legs) or of the spine, per point"""
    segs = [('spine05', 'neck01')]
    for sd in 'LR':
        segs += [(f'upperarm01.{sd}', f'lowerarm01.{sd}'), (f'lowerarm01.{sd}', f'wrist.{sd}'),
                 (f'upperleg01.{sd}', f'lowerleg01.{sd}'), (f'lowerleg01.{sd}', f'foot.{sd}')]
    best = np.full(len(P), 1e9); ax = np.zeros((len(P), 3))
    for a_, b_ in segs:
        A, B = J[a_], J[b_]; d = B - A; L = np.linalg.norm(d); d = d / L
        t = np.clip((P - A) @ d / L, 0, 1)
        dist = np.linalg.norm(P - (A + np.outer(t, B - A)), axis=1)
        if a_ == 'spine05': dist = dist * 1.6          # the body: only when no limb is near
        m = dist < best; best[m] = dist[m]; ax[m] = d
    return ax


def gabor(S, Nf, axis, wavelength, radius, spread_deg, coverage, seed, stretch=2.6, cycles=1.0, F=None):
    """oriented fabric wrinkles: Gabor kernels scattered over the surface, each a few ridges across `axis`
    (turned a little at random about the normal) in a window long along the ridges and short across them.
    Sparse on purpose: smooth cloth between the folds."""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed)
    T_ = fl.quads_to_tris(F)
    area = 0.5 * np.linalg.norm(np.cross(S[T_[:, 1]] - S[T_[:, 0]], S[T_[:, 2]] - S[T_[:, 0]]), axis=1)
    rx0 = wavelength * cycles; count = int(coverage * area.sum() / (np.pi * rx0 * rx0 * stretch))
    # centres spread by area (vertex density is not even)
    pa = np.zeros(len(S)); np.add.at(pa, T_.ravel(), np.repeat(area / 3, 3)); pa /= pa.sum()
    ci = r.choice(len(S), size=max(1, min(count, len(S))), replace=False, p=pa)
    C, Nc, A = S[ci], Nf[ci], axis[ci]
    A = A - Nc * (A * Nc).sum(1, keepdims=True); A /= np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-9)
    out = np.zeros(len(S))
    tree = cKDTree(S)
    for k in range(len(ci)):
        ang = np.radians(r.normal(0, spread_deg))
        d = A[k] * np.cos(ang) + np.cross(Nc[k], A[k]) * np.sin(ang)
        e = np.cross(Nc[k], d)
        lam = wavelength * r.uniform(0.8, 1.25)
        rx = lam * cycles * r.uniform(0.8, 1.2); ry = rx * stretch * r.uniform(0.7, 1.4)
        idx = tree.query_ball_point(C[k], ry * 2.0)
        if not idx: continue
        idx = np.asarray(idx); q = S[idx] - C[k]
        qa, qe = q @ d, q @ e
        w = np.exp(-(qa / rx) ** 2 - (qe / ry) ** 2) * r.uniform(0.5, 1.2) * (np.abs((q * Nc[k]).sum(1)) < rx)
        out[idx] += w * np.cos(2 * np.pi * qa / lam + r.uniform(0, 2 * np.pi))
    g = np.clip(out, -1.6, 1.6)
    return g - 0.25 * g * g        # rounder tops, deeper creases


SHAPE = None


def shape_points():
    """optional (NOSHAPE=0): the image-to-3D shape (_work/cloth/shape.npz, Hunyuan3D-2mini, not shipped) in model space,
    as a dense point cloud"""
    global SHAPE
    if SHAPE is None:
        import make_cloth3d
        cam = json.load(open(os.path.join(HERE, 'cloth', 'camera.json')))
        torso_ = bodyset & (wsum('spine', 'chest') > 0.5)
        P, Fh = make_cloth3d.load_shape(os.path.join(SITE, '_work', 'cloth', 'shape.npz'), cam, os.path.join(SITE, '_work', 'cloth', 'guide', 'front_color.jpg') if os.path.exists(os.path.join(SITE, '_work', 'cloth', 'guide', 'front_color.jpg')) else os.path.join(HERE, 'cloth', 'front_alpha.jpg'), VP, torso_)
        # densify: the triangles' centres and midpoints too
        T = Fh
        pts = [P, P[T].mean(1), 0.5 * (P[T[:, 0]] + P[T[:, 1]]), 0.5 * (P[T[:, 1]] + P[T[:, 2]]), 0.5 * (P[T[:, 2]] + P[T[:, 0]])]
        SHAPE = np.concatenate(pts)
    return SHAPE


def shape_detail(S, Nf, d_old):
    """the cloth's relief: our crumpled folds, plus the large soft forms of the generated shape where it agrees
    with ours (its offset from our shell, smoothed; the photographs carry the fine creases)"""
    import make_cloth3d
    off, trust = make_cloth3d.shape_offsets(S, Nf, shape_points())
    off = np.clip(off, -0.3, 0.3) * trust
    off = fl.smooth(off, FQ[0], n_iter=12, lam=0.5, mu=0)
    return 0.75 * d_old + 0.5 * off


def build_jacket():
    used, Fl = submesh(BF, jacket_m)
    R = V[used]
    onArm = armw[used] > 0.5
    t_fore = fa[used]
    th = np.where(onArm, 0.56 + 0.1 * smoothstep(0.2, 0.9, t_fore), 0.72)
    th = np.where(neckw[used] > 0.25, 0.42 + 0.2 * smoothstep(sk.head['neck01'][1], sk.head['neck03'][1] + 0.3, R[:, 1]), th)   # the funnel collar
    th += 0.06 * smoothstep(hipY + 3.0, hipY + 5.0, R[:, 1]) * (armw[used] < 0.5)  # boxy shoulders and chest
    # (but no bulge over the shoulder joints themselves: the raised arms would push it up round his ears)
    dsh = np.minimum(np.linalg.norm(R - sk.head['upperarm01.L'], axis=1), np.linalg.norm(R - sk.head['upperarm01.R'], axis=1))
    th -= 0.16 * (1 - smoothstep(0.5, 1.4, dsh))
    th -= 0.2 * (1 - smoothstep(hipY + 0.55, hipY + 1.25, R[:, 1]))               # the hem draws in
    th = fl.smooth(th, Fl, n_iter=10, lam=0.5, mu=0)

    def detail(S, src, Nf, T):
        t, a, kind, L = limb_frame(S, None)
        arm = np.isin(kind, ['arm_up', 'arm_lo'])
        u = np.where(kind == 'arm_up', t, 1 + t)            # 0 at the shoulder, 2 at the wrist
        ax = limb_axis(S)
        # on the body the folds hang down from the raised arms (ridges along the spine, not across it)
        spine = (J['neck01'] - J['spine05']) / np.linalg.norm(J['neck01'] - J['spine05'])
        side = np.cross(Nf, spine); side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-9)
        ax = np.where(arm[:, None], ax, side)
        g1 = gabor(S, Nf, ax, 0.8, 0, 22, 1.3, 11, stretch=2.4, F=FQ[0])
        g2 = gabor(S, Nf, ax, 0.5, 0, 28, 0.7, 12, stretch=2.0, F=FQ[0])
        elbow = np.exp(-((u - 1.0) / 0.3) ** 2) * arm
        cuff = smoothstep(1.7, 2.0, u) * arm
        amp1 = np.where(arm, 0.075 + 0.05 * elbow + 0.03 * cuff, 0.01)
        d = amp1 * g1 + np.where(arm, 0.015 + 0.02 * elbow + 0.03 * cuff, 0.0) * g2
        # a hint of puffer baffles on the body, and the zip
        y = S[:, 1]
        chan = np.zeros(len(S))
        zip_ = -0.015 * np.exp(-(S[:, 0] / 0.025) ** 2) * (S[:, 2] > 0.5) * (~arm)
        hem = 0.04 * ridge(2 * np.pi * (y - hipY) / 0.2) * (1 - smoothstep(hipY + 0.75, hipY + 1.05, src[:, 1]))
        # deep folds where the raised arms meet the body, fanning out from each armpit (creases, no added bulk)
        for sd in 'LR':
            A = 0.55 * J[f'upperarm01.{sd}'] + 0.45 * J['spine01'] - np.array([0, 0.9, 0])
            q = S - A; r = np.linalg.norm(q, axis=1)
            e1 = np.array([0, -1.0, 0]) - Nf * (-Nf[:, 1:2]); e1 /= np.maximum(np.linalg.norm(e1, axis=1, keepdims=True), 1e-9)
            e2 = np.cross(Nf, e1)
            phi = np.arctan2((q * e2).sum(1), (q * e1).sum(1))
            wgt = np.exp(-(r / 1.1) ** 2) * smoothstep(0.15, 0.5, r)
            chan += 0.035 * wgt * (1 - smoothstep(0.2, 0.7, Nf[:, 2])) * (ridge(phi * 2.0 + 0.4 * NOISE_A(S)) - 0.85)   # (on the sides only: on the chest they read as muscles)
        d += chan + zip_ + hem
        if os.environ.get('NOSHAPE', '1') == '1':
            return d
        return shape_detail(S, Nf, d)
    torso_w = lambda u_: np.clip((0.8 - armw[u_]) / 0.3, 0, 1) * (1 - np.clip(neckw[u_] * 2, 0, 1))
    S, Fq, W, base, src = shell(used, Fl, th, detail, LEVELS, drape=70, keep=0.12, pre=0,
                                envelopes=[(torso_w, J['spine05'] - np.array([0, 0.6, 0]), J['neck01'], dict(sig=(3.4, 2.6), lift=0.06))], clear=0.03)
    return S, Fq, W


def build_pants():
    used, Fl = submesh(BF, pants_m)
    R = V[used]
    t_sh = sh[used]
    isS = isShin[used]
    th = np.where(isS, 0.46 + 0.34 * smoothstep(0.0, 0.9, t_sh), 0.44)
    th = np.where(legw[used] < 0.5, 0.22, th)                         # under the jacket at the waist
    th = fl.smooth(th, Fl, n_iter=10, lam=0.5, mu=0)

    def detail(S, src, Nf, T):
        t, a, kind, L = limb_frame(S, None)
        u = np.where(kind == 'leg_up', t, 1 + t)               # 0 hip, 1 knee, 2 ankle
        ax = limb_axis(S)
        knee = np.exp(-((u - 1.0) / 0.32) ** 2)
        ankle = smoothstep(1.5, 1.95, u)
        # a few big, long folds down the leg, a soft break at the knee and gathers at the ankle over the sneaker
        g_long = gabor(S, Nf, np.cross(ax, Nf), 1.2, 0, 14, 0.8, 33, stretch=6.0, F=FQ[0])
        g_knee = gabor(S, Nf, ax, 1.2, 0, 24, 0.6, 31, stretch=2.6, F=FQ[0])
        g_ank = gabor(S, Nf, ax, 0.7, 0, 20, 0.9, 32, stretch=2.4, F=FQ[0])
        d = 0.12 * g_long + 0.05 * knee * g_knee + 0.13 * ankle * g_ank
        d -= 0.2 * smoothstep(1.9, 2.05, u)                    # the elastic cuff draws in
        if os.environ.get('NOSHAPE', '1') == '1':
            return d
        return shape_detail(S, Nf, d)
    envs = []
    for sd in 'LR':
        envs.append((lambda u_, sd=sd: np.clip(RW[u_, D(f'thigh{sd}')] * 1.6 - 0.3, 0, 1), J[f'upperleg01.{sd}'], J[f'lowerleg01.{sd}']))
        envs.append((lambda u_, sd=sd: np.clip(RW[u_, D(f'shin{sd}')] * 1.6 - 0.3, 0, 1), J[f'lowerleg01.{sd}'], J[f'foot.{sd}']))
    S, Fq, W, base, src = shell(used, Fl, th, detail, LEVELS, drape=60, keep=0.12, pre=0, envelopes=envs)
    return S, Fq, W


# ---------------- sneakers: chunky, glossy ----------------
MR = {r: M[{'hips': 'root', 'chest': 'spine01'}.get(r, RPIVOT[r])] for r in REDUCED}


def lbs_reduced(P, W):
    out = np.zeros_like(P); Ph = np.c_[P, np.ones(len(P))]
    for k, r in enumerate(REDUCED):
        w = W[:, k]
        if not w.any(): continue
        out += w[:, None] * (Ph @ MR[r].T)[:, :3]
    return out / np.maximum(W.sum(1, keepdims=True), 1e-9)


def build_shoes():
    """chunky glossy sneakers, shaped in rest space round each foot (a smooth envelope, a thick flat sole),
    then carried by the leg and foot bones."""
    used, Fl = submesh(BF, shoe_m)
    P = V[used]; Nn = smooth_normals(fl.vertex_normals(V, BT)[used], Fl, 10)
    floorY = V[bodyset][:, 1].min()
    clear = 0.34
    S = P + Nn * 0.4
    for _ in range(60):
        S = fl.smooth(S, Fl, n_iter=3, lam=0.6, mu=-0.62)
        h = ((S - P) * Nn).sum(1)
        S = S + Nn * np.maximum(0, clear - h)[:, None]
    S = fl.smooth(S, Fl, n_iter=12, lam=0.6, mu=-0.62)
    W = RW[used]; Fq = Fl
    for _ in range(LEVELS):
        S, Fq, (W,) = fl.subdivide_quads(S, Fq, (W,))
        S = fl.smooth(S, Fq, n_iter=4)
    # the sole: flat and thick under the foot, a little wider than the upper
    low = 1 - smoothstep(floorY + 0.05, floorY + 0.55, S[:, 1])
    for side in (1, -1):
        m = (S[:, 0] * side > 0)
        c = S[m][:, [0, 2]].mean(0)
        S[m, 0] = c[0] + (S[m, 0] - c[0]) * (1 + 0.08 * low[m])
        S[m, 2] = c[1] + (S[m, 2] - c[1]) * (1 + 0.05 * low[m])
    S[:, 1] = np.where(S[:, 1] < floorY + 0.25, floorY - 0.22 + (S[:, 1] - floorY + 0.22) * 0.55, S[:, 1])
    S = fl.smooth(S, Fq, n_iter=3)
    Nf = fl.vertex_normals(S, fl.quads_to_tris(Fq))
    # a few moulded ridges along the sides of the upper
    ridges = 0.025 * np.sin(S[:, 1] * 22 + 3 * np.sin(S[:, 2] * 2.5)) * smoothstep(floorY + 0.3, floorY + 0.6, S[:, 1]) * (1 - smoothstep(floorY + 0.9, floorY + 1.3, S[:, 1]))
    S = S + Nf * ridges[:, None]
    sole = S[:, 1] < floorY + 0.12
    # close the opening at the ankle
    be = boundary_loops_edges(Fq); vs = np.unique(be)
    m2 = -np.ones(len(S), int); m2[vs] = len(S) + np.arange(len(vs))
    cen = S[vs].mean(0)
    S = np.r_[S, S[vs] + (cen - S[vs]) * 0.35 - np.array([0, 0.25, 0])]; W = np.r_[W, W[vs]]; sole = np.r_[sole, np.zeros(len(vs), bool)]
    Fq = np.r_[Fq, np.c_[be[:, 1], be[:, 0], m2[be[:, 0]], m2[be[:, 1]]]]
    return lbs_reduced(S, W), Fq, W, sole


# ---------------- collar: a tall funnel neck, zipped up to the chin ----------------
def build_collar():
    A, B = J['neck01'], J['head']
    d = (B - A) / np.linalg.norm(B - A)
    fwd = Gm['neck01'][:3, :3] @ np.array([0, 0, 1.0])
    u = np.cross(d, fwd); u /= np.linalg.norm(u); v = np.cross(u, d)
    neckv = np.where(bodyset & (neckw > 0.5))[0]
    q = VP[neckv] - A
    ru = np.percentile(np.abs(q @ u), 95); rv = np.percentile(np.abs(q @ v), 95)
    L = np.linalg.norm(B - A)
    nth, prof = 72, []
    # profile (radial offset, height): inner wall up, a rolled top, the outer wall down
    top = 0.34 * L
    for t in np.linspace(-0.25, 1, 8): prof.append((0.05, -0.35 + (top + 0.35) * t))
    for a_ in np.linspace(np.pi, 0, 10)[1:]: prof.append((0.05 + 0.1 + 0.1 * np.cos(a_), top + 0.09 * np.sin(a_)))
    for t in np.linspace(0, 1, 12)[1:]: prof.append((0.25 + 0.36 * t ** 2, top - (top + 0.55) * t))
    prof = np.array(prof)
    th = np.linspace(0, 2 * np.pi, nth, endpoint=False)
    front = np.cos(th)                                    # +v is his front
    P = []
    for i, (ro, h) in enumerate(prof):
        lowf = 0.75 * np.clip(front, 0, 1) ** 1.5 * (h > 0)       # lower at the front, under the chin
        hh = np.minimum(h, h - lowf * (h / max(top, 1e-3)))
        rr_u = ru + ro + 0.03 * np.sin(th * 7 + 1.3) * (ro > 0.2)
        rr_v = rv + ro + 0.03 * np.sin(th * 7 + 1.3) * (ro > 0.2)
        pts = A + np.outer(np.sin(th) * rr_u, u) + np.outer(np.cos(th) * rr_v, v) + np.outer(hh, d)
        P.append(pts)
    P = np.concatenate(P)
    n = len(prof); Q = []
    for i in range(n - 1):
        for k in range(nth):
            k2 = (k + 1) % nth
            Q.append([i * nth + k, i * nth + k2, (i + 1) * nth + k2, (i + 1) * nth + k])
    Q = np.array(Q)
    for _ in range(LEVELS - 1):
        P, Q, _ = fl.subdivide_quads(P, Q, ())
        P = fl.smooth(P, Q, n_iter=3)
    hrel = (P - A) @ d / L
    W = np.zeros((len(P), len(REDUCED)))
    W[:, D('neck')] = np.clip(0.3 + 0.7 * hrel, 0, 1); W[:, D('chest')] = 1 - W[:, D('neck')]
    Nf = fl.vertex_normals(P, fl.quads_to_tris(Q))
    P = P + Nf * (0.02 * NOISE_B(P) + 0.012 * NOISE_C(P))[:, None]
    return P, Q, W


# ---------------- cap: a slouchy knit beret ----------------
EYE_Y = sk.head['eye.L'][1]


def cap_cut(P):
    # high over the left brow, down toward the ear on his right side, low at the back
    return EYE_Y + 0.30 + 0.30 * (P[:, 2] - 1.3) - 0.22 * np.clip(-P[:, 0] / 0.9, 0, 1)


def build_cap():
    m = bodyset & (headw > 0.5) & (V[:, 1] > cap_cut(V))
    used, Fl = submesh(BF, m)
    R = V[used]
    cut = cap_cut(R)
    up = smoothstep(cut + 0.15, cut + 1.0, R[:, 1])
    th = 0.1 + 0.5 * up
    th = fl.smooth(th, Fl, n_iter=8, lam=0.5, mu=0)
    # build in rest space (head bone only), posed at the end
    P0 = R; Nn = smooth_normals(fl.vertex_normals(V, BT)[used], Fl, 14)
    be0 = np.unique(boundary_loops_edges(Fl))
    P0 = P0.copy(); P0[be0, 1] = cap_cut(P0[be0]) + 0.02           # the edge follows the cut, not the stair steps
    band = P0 + Nn * 0.07
    # a beret: an oblate cushion above, tipped back and to his right
    hc = sk.head['head']; top = V[bodyset & (headw > 0.5)][:, 1].max()
    hb = V[bodyset & (headw > 0.5)]; hsz = (hb[:, 0].max() - hb[:, 0].min()) / 1.82     # (the beret grows with the head)
    # a soft beret: a full, rounded crown (not a disc), tipped and sagging over his right side, a little volume at the back
    C = np.array([-0.22 * hsz, top - 0.34 * hsz, hc[2] - 0.2 * hsz])
    rad = np.array([1.3, 0.58, 1.38]) * hsz
    dvec = P0 - C; dn = dvec / np.linalg.norm(dvec, axis=1, keepdims=True)
    k = 1 / np.sqrt(((dn / rad) ** 2).sum(1))
    beret = C + dn * k[:, None]
    hh = (P0[:, 1] - cap_cut(P0)) / np.maximum(1e-3, (top - cap_cut(P0)))
    wgt = smoothstep(0.04, 0.6, hh)
    tip = fl.rot([0, 0, 1], 24) @ fl.rot([1, 0, 0], -6)
    beret = (beret - C) @ tip.T + C
    side_ = np.clip(-(beret[:, 0] - C[0]) / rad[0], 0, 1)
    back_ = np.clip(-(beret[:, 2] - C[2]) / rad[2], 0, 1)
    beret[:, 1] -= side_ ** 1.5 * 0.5 * hsz                       # sags down over that side toward the ear
    beret[:, 0] -= side_ ** 2 * 0.12 * hsz
    beret[:, 2] -= back_ ** 2 * 0.14 * hsz                        # and the cloth gathers behind
    beret[:, 1] += back_ ** 2 * (1 - side_) * 0.06 * hsz
    S = band * (1 - wgt[:, None]) + beret * wgt[:, None]
    for _ in range(6):
        S = fl.smooth(S, Fl, n_iter=8)
        h = ((S - P0) * Nn).sum(1)                                 # never into the head
        S = S + Nn * np.maximum(0, 0.08 - h)[:, None]
    W = RW[used]; T = th; src = P0
    Fq = Fl
    for _ in range(LEVELS):
        S, Fq, (W, src, T) = fl.subdivide_quads(S, Fq, (W, src, T))
        S = fl.smooth(S, Fq, n_iter=4)
    Nf = fl.vertex_normals(S, fl.quads_to_tris(Fq))
    rel = S - sk.head['head']
    ang = np.arctan2(rel[:, 0], rel[:, 2])
    band = 1 - smoothstep(0.18, 0.32, S[:, 1] - cap_cut(S) + 0.1)
    d = 0.015 * band + 0.012 * NOISE_B(S) * (1 - band) * smoothstep(0.1, 0.5, 1 - band)
    S = S + Nf * d[:, None]
    be = boundary_loops_edges(Fq)
    vs = np.unique(be); m2 = -np.ones(len(S), int); m2[vs] = len(S) + np.arange(len(vs))
    Pin = src[vs] + (S[vs] - src[vs]) * 0.1
    S = np.r_[S, Pin]; W = np.r_[W, W[vs]]
    Fq = np.r_[Fq, np.c_[be[:, 1], be[:, 0], m2[be[:, 0]], m2[be[:, 1]]]]
    Wh = np.zeros_like(W); Wh[:, D('head')] = 1
    return pose_rigid(S, 'head'), Fq, Wh


def pose_rigid(P, bone_mh):
    """rest-space points carried by one MakeHuman bone"""
    Mb = M[bone_mh]
    return (np.c_[P, np.ones(len(P))] @ Mb.T)[:, :3]


# ---------------- sunglasses: narrow ovals on a wrap ----------------
def tube(points, radius, seg=10, closed=False):
    P = np.asarray(points, float); n = len(P)
    T = np.gradient(P, axis=0) if not closed else (np.roll(P, -1, 0) - np.roll(P, 1, 0))
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    up = np.array([0, 1.0, 0]); verts = []
    for i in range(n):
        a = np.cross(T[i], up)
        if np.linalg.norm(a) < 1e-3: a = np.cross(T[i], [1.0, 0, 0])
        a /= np.linalg.norm(a); b = np.cross(T[i], a)
        r = radius[i] if np.ndim(radius) else radius
        for k in range(seg):
            th = 2 * np.pi * k / seg
            verts.append(P[i] + r * (np.cos(th) * a + np.sin(th) * b))
    verts = np.array(verts); quads = []
    m = n if closed else n - 1
    for i in range(m):
        j = (i + 1) % n
        for k in range(seg):
            k2 = (k + 1) % seg
            quads.append([i * seg + k, j * seg + k, j * seg + k2, i * seg + k2])
    return verts, np.array(quads)


def build_glasses():
    eye = sk.head['eye.L']
    # the wrap sits just clear of the brow and the bridge of the nose
    hv_ = V[bodyset & (headw > 0.5)]
    near = hv_[(np.abs(hv_[:, 0]) < 0.6) & (np.abs(hv_[:, 1] - eye[1]) < 0.22)]
    R = 1.5; zc = near[:, 2].max() + 0.1 - R
    def on_wrap(s, y, out=0.0):
        a = s / R
        return np.c_[np.sin(a) * (R + out), y, zc + np.cos(a) * (R + out)]
    lensV, lensF, frameV, frameF = [], [], [], []
    def add(lst, fl_, v, f):
        off = sum(len(x) for x in lst); lst.append(v); fl_.append(f + off)
    for sg in (1, -1):
        sc, yc, a, b, tilt = sg * 0.43, eye[1] + 0.0, 0.46, 0.18, np.radians(9) * sg
        rings, segs = 6, 40
        pts = []
        for r in range(rings + 1):
            for k in range(segs):
                th = 2 * np.pi * k / segs
                ex, ey = np.cos(th) * a * r / rings, np.sin(th) * b * r / rings
                pts.append([sc + ex * np.cos(tilt) - ey * np.sin(tilt), yc + ex * np.sin(tilt) + ey * np.cos(tilt)])
        pts = np.array(pts)
        v = on_wrap(pts[:, 0], pts[:, 1], 0.0)
        q = []
        for r in range(rings):
            for k in range(segs):
                k2 = (k + 1) % segs
                q.append([r * segs + k, r * segs + k2, (r + 1) * segs + k2, (r + 1) * segs + k])
        add(lensV, lensF, v, np.array(q))
        rim = pts[rings * segs:]
        fv, ff = tube(on_wrap(rim[:, 0], rim[:, 1], 0.025), 0.06, 12, closed=True)
        add(frameV, frameF, fv, ff)
        # temple arm: from the outer edge back over the ear
        s_out = sc + sg * a * 0.98
        p0 = on_wrap(np.array([s_out]), np.array([yc + 0.06]), 0.02)[0]
        arm = [p0, p0 + [sg * 0.04, -0.01, -0.25], [sg * 0.9, yc - 0.02, 0.6], [sg * 0.88, yc - 0.06, 0.15], [sg * 0.8, yc - 0.28, -0.1]]
        arm = np.array([np.array(x, float) for x in arm])
        tt = np.linspace(0, 1, 24); A = np.array([np.interp(tt * (len(arm) - 1), np.arange(len(arm)), arm[:, k]) for k in range(3)]).T
        A = fl.smooth(A, np.c_[np.arange(len(A) - 1), np.arange(1, len(A))], n_iter=6, mask=np.r_[False, np.ones(len(A) - 2, bool), False])
        fv, ff = tube(A, np.linspace(0.08, 0.05, len(A)), 8)
        add(frameV, frameF, fv, ff)
    # bridge
    br = on_wrap(np.linspace(-0.07, 0.07, 9), eye[1] + 0.09 + 0.03 * np.cos(np.linspace(-1.5, 1.5, 9)), 0.02)
    fv, ff = tube(br, 0.07, 8); add(frameV, frameF, fv, ff)
    LV, LF = np.concatenate(lensV), np.concatenate(lensF)
    FV, FF = np.concatenate(frameV), np.concatenate(frameF)
    return pose_rigid(LV, 'head'), LF, pose_rigid(FV, 'head'), FF


# ---------------- skin: tone variation, short beard, brows ----------------
def skin_colors(idx):
    R = V[idx]; c = np.ones((len(idx), 3))
    x, y, z = R[:, 0], R[:, 1], R[:, 2]
    head = headw[idx] > 0.5
    nose_y = 8.94
    mouth = np.array([0, 8.74, 1.66])
    lips = ((x / 0.19) ** 2 + ((y - mouth[1]) / 0.07) ** 2 < 1) & (z > 1.45)
    hairy = Field(18.0, n=40, seed=9)(R) * 0.5 + Field(40.0, n=40, seed=10)(R) * 0.5
    # a short full beard: jaw, chin, cheeks below the cheekbone, and the moustache
    cheek_line = nose_y + 0.02 - 0.32 * np.clip((np.abs(x) - 0.25) / 0.5, 0, 1) + 0.25 * np.clip((np.abs(x) - 0.62) / 0.25, 0, 1)
    beard = head & (y < cheek_line) & (z > 0.5 - 0.25 * (y < 8.6)) & ~lips
    beard |= (headw[idx] + neckw[idx] > 0.5) & (y < 8.55) & (y > 7.95) & (z > 0.65)      # under the jaw
    stache = head & (np.abs(x) < 0.28) & (y > mouth[1] + 0.05) & (y < nose_y - 0.08) & (z > 1.45)
    ear = (np.abs(x) > 0.78) & (z > -0.35) & (z < 0.75) & (y > EYE_Y - 0.75) & (y < EYE_Y + 0.25)
    side = head & (np.abs(x) > 0.66) & (y > np.maximum(cap_cut(R) - 0.4, EYE_Y + 0.08)) & (y < cap_cut(R) + 0.1) & (z > -0.6) & (z < 0.8) & ~ear  # short hair
    back = head & (z < 0.1) & (y < cap_cut(R) + 0.1) & (y > cap_cut(R) - 0.9)
    edge = smoothstep(0.0, 0.16, cheek_line - y)
    k = np.maximum.reduce([side * 1.0, back * 1.0])      # (beard, brows and lips come from the face photograph)
    brow_only = False
    brow_k = np.zeros(len(idx))
    for sg in (1, -1):
        e = ((x - sg * 0.34) / 0.27) ** 2 + ((y - (EYE_Y + 0.2 + 0.04 * (1 - np.abs(x - sg * 0.34) / 0.27))) / 0.05) ** 2
        brow_k = np.maximum(brow_k, (e < 1) * (z > 1.2) * 0.95)
    hair_col = np.array([0.018, 0.014, 0.012])
    c = c * (1 - k[:, None]) + hair_col * k[:, None]
    # (brows, lips and cheeks are in the photograph)
    return c


# ---------------- face: a photograph of an original man (made locally with SDXL) projected onto the head ----------------
def face_landmarks():
    hv = np.where(bodyset & (headw > 0.5))[0]
    P = V[hv]
    c = P[np.abs(P[:, 0]) < 0.06]
    nose = c[c[:, 2].argmax()]
    mouth = 0.5 * (sk.head['oris03.L'] + sk.head['oris03.R'])
    m = P[(np.abs(P[:, 0]) < 0.05) & (np.abs(P[:, 1] - mouth[1]) < 0.06)]
    if len(m): mouth = np.array([0, mouth[1], m[:, 2].max()])
    ear = P[P[:, 0] < -(np.abs(P[:, 0]).max() - 0.12)].mean(0)
    return {'eyeL': sk.head['eye.L'], 'eyeR': sk.head['eye.R'], 'nose': nose, 'mouth': mouth, 'earR': ear}


def _load(path):
    from PIL import Image
    return np.asarray(Image.open(os.path.join(HERE, path)).convert('RGB')).astype(np.float32) / 255


def _sample(img, pu, pv):
    H, Wd = img.shape[:2]
    x0 = np.clip(pu, 0, Wd - 1.001); y0 = np.clip(pv, 0, H - 1.001); ix, iy = x0.astype(int), y0.astype(int); fx, fy = (x0 - ix)[:, None], (y0 - iy)[:, None]
    col = img[iy, ix] * (1 - fx) * (1 - fy) + img[iy, ix + 1] * fx * (1 - fy) + img[iy + 1, ix] * (1 - fx) * fy + img[iy + 1, ix + 1] * fx * fy
    inside = (pu > 4) & (pu < Wd - 5) & (pv > 4) & (pv < H - 5)
    return col, inside


def _patch_mean(img, boxes):
    return np.mean([img[y0:y1, x0:x1].reshape(-1, 3).mean(0) for x0, y0, x1, y1 in boxes], 0)


def face_views(LM):
    """camera models for the face photographs: the front one (scale per axis from eyes and mouth) and a three-quarter
    one (turned about the head's vertical axis; the turn, scale and offset fitted to eyes, nose, mouth and ear)"""
    fit = json.load(open(os.path.join(HERE, 'face_fit.json')))
    fr = fit['front']
    ax = (fr['eyeL'][0] - fr['eyeR'][0]) / (LM['eyeL'][0] - LM['eyeR'][0]); cu = fr['eyeR'][0] - ax * LM['eyeR'][0]
    eye_v = 0.5 * (fr['eyeL'][1] + fr['eyeR'][1]); eye_y = 0.5 * (LM['eyeL'][1] + LM['eyeR'][1])
    ay = (fr['mouth'][1] - eye_v) / (eye_y - LM['mouth'][1]); cv = eye_v + ay * eye_y
    views = [{'img': _load(fr['img']), 'proj': (lambda P, cu=cu, ax=ax, cv=cv, ay=ay: (cu + ax * P[:, 0], cv - ay * P[:, 1])), 'dir': np.array([0, 0, 1.0]), 'cheek': fr['cheek'], 'mirror': False}]
    sd = fit['side']; zc = sk.head['head'][2]
    keys = ['eyeR', 'eyeL', 'nose', 'mouth', 'earR']
    best = None
    for th in np.radians(np.arange(25, 66, 1.0)):
        xs = np.array([LM[k][0] * np.cos(th) + (LM[k][2] - zc) * np.sin(th) for k in keys])
        us = np.array([sd[k][0] for k in keys])
        A = np.c_[np.ones(len(xs)), xs]; sol, res, *_ = np.linalg.lstsq(A, us, rcond=None)
        err = np.abs(A @ sol - us).max()
        if best is None or err < best[0]: best = (err, th, sol)
    err, th, (su, sa) = best
    sv_eye = 0.5 * (sd['eyeR'][1] + sd['eyeL'][1]); say = (sd['mouth'][1] - sv_eye) / (eye_y - LM['mouth'][1]); scv = sv_eye + say * eye_y
    print('three-quarter view: turn %.0f deg, worst landmark %.0f px' % (np.degrees(th), err))
    img = _load(sd['img'])
    def proj_side(P, th=th, su=su, sa=sa, scv=scv, say=say, zc=zc, flip=1):
        x = flip * P[:, 0]
        return su + sa * (x * np.cos(th) + (P[:, 2] - zc) * np.sin(th)), scv - say * P[:, 1]
    d = np.array([-np.sin(th), 0, np.cos(th)])
    views.append({'img': img, 'proj': proj_side, 'dir': d, 'cheek': sd['cheek']})
    # his other cheek from the same photograph, turned back
    views.append({'img': img[:, ::-1].copy(), 'proj': (lambda P, f=proj_side, W=img.shape[1]: (lambda u, v: (W - 1 - u, v))(*f(P, flip=-1))), 'dir': d * [-1, 1, 1], 'cheek': [[img.shape[1] - x1, y0, img.shape[1] - x0, y1] for x0, y0, x1, y1 in sd['cheek']]})
    return views


def bake_skin_texture(Fq, FTq, size=2048):
    """skin colour map in MakeHuman's UV layout: an even tone, and the face photographs projected over the face"""
    from PIL import Image
    LM = face_landmarks()
    views = face_views(LM)
    tone = _patch_mean(views[0]['img'], views[0]['cheek'])
    for vw in views: vw['gain'] = tone / np.maximum(_patch_mean(vw['img'], vw['cheek']), 1e-3)
    tex = np.ones((size, size, 3), np.float32) * tone
    T = np.r_[Fq[:, [0, 1, 2]], Fq[:, [0, 2, 3]]]; TT = np.r_[FTq[:, [0, 1, 2]], FTq[:, [0, 2, 3]]]
    hw = headw[T].mean(1) + neckw[T].mean(1) * 0.6
    T, TT = T[hw > 0.45], TT[hw > 0.45]
    Nr = fl.vertex_normals(V, BT)
    us, vs, Ps, Ns = [], [], [], []
    for t, tt in zip(T, TT):
        uv = VT[tt] * (size - 1); uv[:, 1] = (size - 1) - uv[:, 1]
        x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int)
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        q = np.c_[gx.ravel(), gy.ravel()].astype(float)
        a, b, c = uv; v0, v1 = b - a, c - a; den = v0[0] * v1[1] - v1[0] * v0[1]
        if abs(den) < 1e-9: continue
        w1 = ((q[:, 0] - a[0]) * v1[1] - v1[0] * (q[:, 1] - a[1])) / den; w2 = (v0[0] * (q[:, 1] - a[1]) - (q[:, 0] - a[0]) * v0[1]) / den; w0 = 1 - w1 - w2
        k = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not k.any(): continue
        W3 = np.c_[w0[k], w1[k], w2[k]]
        us.append(q[k, 0].astype(int)); vs.append(q[k, 1].astype(int)); Ps.append(W3 @ V[t]); Ns.append(W3 @ Nr[t])
    us, vs, Ps, Ns = map(np.concatenate, (us, vs, Ps, Ns))
    Ns /= np.maximum(np.linalg.norm(Ns, axis=1, keepdims=True), 1e-9)
    # where the photographs hold his face: inside the face, not the ears, not under the beret, not down the neck
    eye_y = 0.5 * (LM['eyeL'][1] + LM['eyeR'][1])
    ear = smoothstep(0.72, 0.86, np.abs(Ps[:, 0])) * (1 - smoothstep(0.75, 1.05, Ps[:, 2]))
    region = (1 - smoothstep(cap_cut(Ps) - 0.35, cap_cut(Ps) - 0.05, Ps[:, 1])) * (1 - ear)
    region *= smoothstep(LM['mouth'][1] - 1.35, LM['mouth'][1] - 1.0, Ps[:, 1])          # down to under the chin
    region *= smoothstep(-0.2, 0.25, Ps[:, 2])                                          # the front of the head only
    acc = np.zeros((len(Ps), 3)); wsum_ = np.zeros(len(Ps))
    for i, vw in enumerate(views):
        pu, pv = vw['proj'](Ps)
        col, inside = _sample(vw['img'], pu, pv)
        f = (Ns @ vw['dir'])
        w = smoothstep(0.15, 0.6, f) ** 2 * inside * (1.0 if i == 0 else 0.8)
        acc += w[:, None] * np.clip(col * vw['gain'], 0, 1); wsum_ += w
    have = wsum_ > 1e-4
    photo = np.where(have[:, None], acc / np.maximum(wsum_, 1e-6)[:, None], tone)
    a = region * smoothstep(0.0, 0.25, wsum_)
    tex[vs, us] = tex[vs, us] * (1 - a[:, None]) + photo * a[:, None]
    # grow the painted islands a few texels past their edges (no seams where the map is read at the borders)
    done = np.zeros((size, size), bool); done[vs, us] = True
    for _ in range(8):
        acc2 = np.zeros_like(tex); cnt = np.zeros((size, size))
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sh = np.roll(done, (dy, dx), (0, 1)); acc2 += np.roll(tex * done[..., None], (dy, dx), (0, 1)); cnt += sh
        grow = ~done & (cnt > 0)
        tex[grow] = acc2[grow] / cnt[grow][:, None]; done |= grow
    Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'skin.jpg'), quality=90)
    if '--debug-face' in sys.argv:
        from PIL import ImageDraw
        hv = np.where(bodyset & (headw > 0.5))[0][::2]
        for i, vw in enumerate(views[:2]):
            dbg = Image.fromarray((vw['img'] * 255).astype(np.uint8)); d = ImageDraw.Draw(dbg)
            uu, vv = vw['proj'](V[hv]); vis = (Nr[hv] @ vw['dir']) > 0.2
            for x, y in zip(uu[vis], vv[vis]): d.point((x, y), fill=(0, 255, 0))
            for k_, p_ in LM.items():
                x, y = [z[0] for z in vw['proj'](p_[None])]; d.ellipse((x - 6, y - 6, x + 6, y + 6), outline=(255, 0, 0), width=2)
            dbg.save(os.path.join(SITE, '_work', 'face', f'fit_{i}.jpg'), quality=85)
    return tone


# ---------------- ambient occlusion: depth splats from many directions ----------------
def bake_ao(P, Nn, res=420, ndir=96, bias=0.1):
    g = np.random.default_rng(7)
    dirs = g.normal(size=(ndir, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
    lo, hi = P.min(0), P.max(0); ext = np.linalg.norm(hi - lo)
    acc = np.zeros(len(P)); wsum_ = np.zeros(len(P))
    from scipy.ndimage import maximum_filter
    for d in dirs:
        a = np.cross(d, [0, 1, 0]);
        if np.linalg.norm(a) < 0.1: a = np.cross(d, [1, 0, 0])
        a /= np.linalg.norm(a); b = np.cross(d, a)
        u = ((P @ a) / ext + 0.5) * (res - 1); v = ((P @ b) / ext + 0.5) * (res - 1)
        iu = np.clip(np.round(u).astype(int), 0, res - 1); iv = np.clip(np.round(v).astype(int), 0, res - 1)
        dep = P @ d
        zb = np.full((res, res), -1e9)
        np.maximum.at(zb, (iu, iv), dep)
        zb = maximum_filter(zb, size=3)
        vis = dep >= zb[iu, iv] - bias
        cs = np.clip(Nn @ d, 0, 1)
        acc += vis * cs; wsum_ += cs
    return acc / np.maximum(wsum_, 1e-6)


def cavity(S, F, k=6):
    Sm = fl.smooth(S, F, n_iter=k, lam=0.6, mu=0)
    Nn = fl.vertex_normals(S, fl.quads_to_tris(F) if F.shape[1] == 4 else F)
    return ((Sm - S) * Nn).sum(1)


def pick_mesh(P, T, cell=0.22):
    key = np.floor(P / cell).astype(np.int64)
    k, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    rep = np.zeros((len(k), 3)); cnt = np.zeros(len(k))
    np.add.at(rep, inv, P); np.add.at(cnt, inv, 1); rep /= cnt[:, None]
    t = inv[T]
    ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
    t = np.unique(np.sort(t[ok], 1), axis=0)
    return rep, t


# ---------------- run ----------------
if __name__ == '__main__':
    jV, jF, jW = build_jacket()
    pV, pF, pW = build_pants()
    sV, sF, sW, sSole = build_shoes()
    cV, cF, cW = build_cap()
    kV, kF, kW = build_collar()
    lV, lF, gV, gF = build_glasses()
    # body: drop what the clothes hide (with a margin)
    covered = jacket_m | pants_m | shoe_m
    deep = covered.copy()
    for _ in range(2):
        bad = ~deep[BF].all(1)
        deep[np.unique(BF[bad])] = False
    bf = BF[~deep[BF].all(1)]
    used = np.unique(bf)
    remap = -np.ones(len(V), int); remap[used] = np.arange(len(used))
    eu = np.unique(eye_f); er = -np.ones(len(V), int); er[eu] = np.arange(len(eu))
    Wh = lambda n: np.tile(np.eye(len(REDUCED))[D('head')], (n, 1))
    km = ~deep[BF].all(1)
    bft = BFT[km]
    tone = bake_skin_texture(bf, bft)
    parts = [
        {'name': 'skin', 'V': VP[used], 'Q': remap[bf], 'QT': bft, 'W': RW[used], 'C': skin_colors(used)},
        {'name': 'eyes', 'V': VP[eu], 'Q': er[eye_f], 'W': Wh(len(eu)), 'C': np.ones((len(eu), 3))},
        {'name': 'jacket', 'V': jV, 'Q': jF, 'W': jW},
        {'name': 'pants', 'V': pV, 'Q': pF, 'W': pW},
        {'name': 'jacket', 'V': kV, 'Q': kF, 'W': kW},
        {'name': 'shoe', 'V': sV, 'Q': sF[~sSole[sF].all(1)], 'W': sW},
        {'name': 'sole', 'V': sV, 'Q': sF[sSole[sF].all(1)], 'W': sW},
        {'name': 'cap', 'V': cV, 'Q': cF, 'W': cW},
        {'name': 'frame', 'V': gV, 'Q': gF, 'W': Wh(len(gV))},
        {'name': 'lens', 'V': lV, 'Q': lF, 'W': Wh(len(lV))},
    ]
    for p in parts:
        u_ = np.unique(p['Q']); m_ = -np.ones(len(p['V']), int); m_[u_] = np.arange(len(u_))
        p['V'] = p['V'][u_]; p['W'] = p['W'][u_]; p['Q'] = m_[p['Q']]
        if 'C' in p: p['C'] = p['C'][u_]
    # ambient occlusion over everything at once, plus cavities in the cloth
    allP = np.concatenate([p['V'] for p in parts])
    allN = np.concatenate([fl.vertex_normals(p['V'], fl.quads_to_tris(p['Q'])) for p in parts])
    ao = bake_ao(allP, allN)
    o = 0
    for p in parts:
        n_ = len(p['V']); a = ao[o:o + n_]; o += n_
        a = fl.smooth(a, p['Q'], n_iter=8, lam=0.5, mu=0)
        base = p.get('C', np.ones((n_, 3)))
        # (only the big folds darken: a fine cavity term drew every small dent, and on the chest it read as muscles)
        cav = cavity(p['V'], p['Q'], k=16) * 0.6 if p['name'] in ('jacket', 'pants') else cavity(p['V'], p['Q']) if p['name'] == 'cap' else np.zeros(n_)
        lo_ = 0.62 if p['name'] in ('skin', 'eyes') else 0.2
        shade = np.clip(lo_ + (1 - lo_) * a, 0, 1) ** 1.1 * np.clip(1 - 6.0 * np.maximum(cav, 0), 0.45, 1) * np.clip(1 + 2.0 * np.maximum(-cav, 0), 1, 1.12)
        if os.environ.get('NOAO'): shade = np.ones(n_)
        p['C'] = np.clip(base * np.clip(shade, 0, 1)[:, None], 0, 1) * 255
        if 'QT' in p:
            # the skin is cut along its UV seams (normals taken before the cut: no seams in the light)
            Nn_ = fl.vertex_normals(p['V'], fl.quads_to_tris(p['Q']))
            pairs = np.c_[p['Q'].ravel(), p['QT'].ravel()]
            uq, inv = np.unique(pairs, axis=0, return_inverse=True)
            p['Q'] = inv.ravel().reshape(-1, 4); src_ = uq[:, 0]
            p['V'], p['W'], p['C'], p['N'], p['UV'] = p['V'][src_], p['W'][src_], p['C'][src_], Nn_[src_], VT[uq[:, 1]]
        p['F'] = fl.quads_to_tris(p['Q'])
    # the jacket and trousers: a UV atlas and a colour map baked from the cloth photographs (tools/make_cloth3d.py)
    if not os.environ.get('NOCLOTHMAP'):
        import make_cloth3d
        occ = np.concatenate([p['V'] for p in parts])
        name_ = 'cloth-phone.jpg' if LEVELS == 1 else 'cloth.jpg'
        info_ = make_cloth3d.bake_cloth(parts, {'jacket', 'pants'}, 1024 if LEVELS == 1 else 2048, os.path.join(OUT, name_), fl.vertex_normals, occ)
        print('cloth map', name_, info_)
    # a light copy for rays and outlines
    allT, off = [], 0
    for p in parts:
        allT.append(p['F'] + off); off += len(p['V'])
    pk = pick_mesh(np.concatenate([p["V"] for p in parts]), np.concatenate(allT), 0.22 if LEVELS > 1 else 0.3)
    name = 'figure-phone' if LEVELS == 1 else 'figure'
    export(parts, os.path.join(OUT, name + '.bin'), os.path.join(OUT, name + '.json'), pick=pk)
    print('pick', len(pk[0]), 'verts', len(pk[1]), 'tris')
