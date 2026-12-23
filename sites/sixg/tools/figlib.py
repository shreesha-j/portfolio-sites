"""Small helpers to read the MakeHuman CC0 base mesh, its targets, skeleton and weights, and to pose it
(linear blend skinning). Data files come from github.com/makehumancommunity/makehuman (assets: CC0 1.0)."""
import json, os
import numpy as np


def load_obj(path):
    V, VT, F, FT, G = [], [], [], [], []
    group = None
    with open(path) as fh:
        for line in fh:
            if line.startswith('v '):
                V.append([float(x) for x in line.split()[1:4]])
            elif line.startswith('vt '):
                VT.append([float(x) for x in line.split()[1:3]])
            elif line.startswith('g '):
                group = line.split()[1]
            elif line.startswith('f '):
                p = [x.split('/') for x in line.split()[1:]]
                F.append([int(a[0]) - 1 for a in p])
                FT.append([int(a[1]) - 1 if len(a) > 1 and a[1] else -1 for a in p])
                G.append(group)
    return np.array(V), np.array(VT), np.array(F), np.array(FT), np.array(G)


def load_target(path):
    idx, d = [], []
    with open(path) as fh:
        for line in fh:
            if not line.strip() or line.startswith('#'):
                continue
            a = line.split()
            idx.append(int(a[0])); d.append([float(x) for x in a[1:4]])
    return np.array(idx, dtype=np.int64), np.array(d)


def apply_targets(V, root, weights):
    V = V.copy()
    for rel, w in weights.items():
        i, d = load_target(os.path.join(root, rel))
        V[i] += w * d
    return V


class Skeleton:
    def __init__(self, skel_path, weights_path, V):
        s = json.load(open(skel_path))
        self.bones = s['bones']
        jp = {k: V[np.array(v)].mean(0) for k, v in s['joints'].items()}
        self.head = {b: jp[d['head']] for b, d in self.bones.items()}
        self.tail = {b: jp[d['tail']] for b, d in self.bones.items()}
        self.parent = {b: d['parent'] for b, d in self.bones.items()}
        order, seen = [], set()
        def visit(b):
            if b in seen: return
            if self.parent[b]: visit(self.parent[b])
            seen.add(b); order.append(b)
        for b in self.bones: visit(b)
        self.order = order
        w = json.load(open(weights_path))['weights']
        n = len(V)
        self.W = {b: (np.array([a[0] for a in l]), np.array([a[1] for a in l])) for b, l in w.items()}
        self.n = n

    def global_transforms(self, local_rot):
        """local_rot: bone -> 3x3 rotation, applied at the bone's head in its parent's posed frame
        (the rest frames are all world-aligned). Returns bone -> 4x4 skinning matrix (posed * rest^-1)."""
        G, M = {}, {}
        for b in self.order:
            R = local_rot.get(b, np.eye(3))
            p = self.parent[b]
            T = np.eye(4); T[:3, :3] = R
            if p:
                T[:3, 3] = self.head[b] - self.head[p]
                G[b] = G[p] @ T
            else:
                T[:3, 3] = self.head[b]
                G[b] = T
            rinv = np.eye(4); rinv[:3, 3] = -self.head[b]
            M[b] = G[b] @ rinv
        return G, M

    def skin(self, V, M, extra=None):
        """Linear blend skinning of V (n,3) with matrices M; extra = list of (bone, idx, w) for added verts."""
        out = np.zeros_like(V); tot = np.zeros(len(V))
        Vh = np.c_[V, np.ones(len(V))]
        for b, (i, w) in self.W.items():
            if b not in M: continue
            out[i] += w[:, None] * (Vh[i] @ M[b].T)[:, :3]
            tot[i] += w
        miss = tot < 1e-6
        out[~miss] /= tot[~miss, None]
        out[miss] = V[miss]
        return out


def rot(axis, deg):
    a = np.radians(deg); axis = np.asarray(axis, float); axis /= np.linalg.norm(axis)
    x, y, z = axis; c, s, C = np.cos(a), np.sin(a), 1 - np.cos(a)
    return np.array([[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]])


def euler(x=0, y=0, z=0):
    """Rotation about world-aligned axes, applied X then Y then Z (degrees)."""
    return rot([0, 0, 1], z) @ rot([0, 1, 0], y) @ rot([1, 0, 0], x)


def vertex_normals(V, T):
    n = np.zeros_like(V)
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], fn)
    l = np.linalg.norm(n, axis=1); l[l == 0] = 1
    return n / l[:, None]


def quads_to_tris(F):
    return np.r_[F[:, [0, 1, 2]], F[:, [0, 2, 3]]]


def neighbours(F, n):
    """Sparse adjacency (from quad or tri faces) as (rows, cols)."""
    k = F.shape[1]
    e = np.concatenate([F[:, [i, (i + 1) % k]] for i in range(k)])
    e = np.r_[e, e[:, ::-1]]
    e = np.unique(e, axis=0)
    return e[:, 0], e[:, 1]


def smooth(X, F, n_iter=10, lam=0.5, mu=-0.53, mask=None):
    """Taubin smoothing of a per-vertex attribute X over the mesh F (mask: which verts may move)."""
    from scipy.sparse import coo_matrix
    n = len(X)
    r, c = neighbours(F, n)
    A = coo_matrix((np.ones(len(r)), (r, c)), shape=(n, n)).tocsr()
    deg = np.asarray(A.sum(1)).ravel(); deg[deg == 0] = 1
    X = X.astype(float).copy()
    m = np.ones(n, bool) if mask is None else mask
    for _ in range(n_iter):
        for f in (lam, mu):
            L = (A @ X) / (deg[:, None] if X.ndim > 1 else deg) - X
            X[m] += f * L[m]
    return X


def subdivide_quads(V, F, attrs=()):
    """One step of quad subdivision (edge midpoints + face centres, linear). attrs: per-vertex arrays
    interpolated the same way. Returns V2, F2, attrs2."""
    n = len(V)
    E = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)])
    Es = np.sort(E, axis=1)
    U, inv = np.unique(Es, axis=0, return_inverse=True)
    inv = inv.ravel()
    ne = len(U)
    emid = lambda X: 0.5 * (X[U[:, 0]] + X[U[:, 1]])
    fmid = lambda X: X[F].mean(1)
    V2 = np.r_[V, emid(V), fmid(V)]
    A2 = [np.r_[a, emid(a), fmid(a)] for a in attrs]
    nf = len(F)
    e = inv.reshape(4, nf).T + n            # edge i of face f: between F[f,i] and F[f,i+1]
    c = np.arange(nf) + n + ne
    F2 = np.concatenate([
        np.c_[F[:, 0], e[:, 0], c, e[:, 3]],
        np.c_[F[:, 1], e[:, 1], c, e[:, 0]],
        np.c_[F[:, 2], e[:, 2], c, e[:, 1]],
        np.c_[F[:, 3], e[:, 3], c, e[:, 2]],
    ])
    # keep winding: corner, next edge mid, centre, previous edge mid  -> reorder to corner, e_i, c, e_{i-1}
    F2 = F2[:, [0, 1, 2, 3]]
    return V2, F2, A2


def align(a, b):
    """Smallest rotation taking direction a onto direction b."""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    v = np.cross(a, b); c = float(np.dot(a, b))
    if np.linalg.norm(v) < 1e-9:
        if c > 0: return np.eye(3)
        p = np.cross(a, [1, 0, 0] if abs(a[0]) < 0.9 else [0, 1, 0]); return rot(p, 180)
    return rot(v, np.degrees(np.arctan2(np.linalg.norm(v), c)))


def pose_aim(sk, aims, extra=None):
    """aims: bone -> (end_point_name_or_vector, world_dir, twist_deg). The bone is turned (in its parent's
    posed frame) so that the rest vector head->end points along world_dir, then twisted about it.
    extra: bone -> 3x3 local rotation (applied when the bone has no aim). Returns local rotations."""
    local = {}
    Grot = {}
    for b in sk.order:
        p = sk.parent[b]
        Gp = Grot[p] if p else np.eye(3)
        if b in aims:
            end, d, tw = aims[b]
            if isinstance(end, str):
                tgt = sk.tail[end[:-5]] if end.endswith('.tail') else sk.head[end]
            else:
                tgt = sk.head[b] + np.asarray(end, float)
            r = tgt - sk.head[b]
            cur = Gp @ r
            A = rot(d, tw) @ align(cur, np.asarray(d, float))
            R = Gp.T @ A @ Gp
        else:
            R = (extra or {}).get(b, np.eye(3))
        local[b] = R
        Grot[b] = Gp @ R
    return local
