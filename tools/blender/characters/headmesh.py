"""Shared pieces of the head's code (ADR-0132 E3b): vectors, grids, tubes and turned parts, numpy only.

Everything is in the card's centimetres: x to the character's right, y up from the chin, z ahead. `world` lays it on
the body: metres, the VRM's axes (the face towards -z).
"""
import numpy as np


def hashf(*xs):
    """A number in [0, 1) from numbers: the same FNV-1a as `tools/blender/shapes.py`, which needs Blender to import."""
    h = 2166136261
    for x in xs:
        for b in repr(round(float(x), 4)).encode():
            h = ((h ^ b) * 16777619) & 0xFFFFFFFF
    return h / 4294967296.0


def pick(*xs):
    """hashf for rows of neighbours: its last number barely moves the result, so two more follow (0..1)."""
    return hashf(*xs, 31.7, 5.3)


def spread(*xs):
    """pick over -1..1."""
    return 2 * pick(*xs) - 1


def smoothstep(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rgb(text):
    return tuple(int(text[i:i + 2], 16) for i in (1, 3, 5))


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def curve(pts, n=8, closed=False):
    """Catmull-Rom through the points, `n` steps between neighbours; the last point only when open."""
    p = np.asarray(pts, float)
    if len(p) < 3 and not closed:
        return np.linspace(p[0], p[-1], n)
    q = np.vstack([p[-1:], p, p[:2]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(out if closed else out + [p[-1:]])


def resample(pts, n):
    """`n` points at equal steps along a broken line."""
    p = np.asarray(pts, float)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, p[:, k]) for k in range(p.shape[1])], 1)


def grid(rows, cols, wrap=False):
    """Triangles of a rows x cols net of points; `wrap` joins the last column to the first."""
    i = np.arange(rows * cols).reshape(rows, cols)
    if wrap:
        i = np.concatenate([i, i[:, :1]], 1)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()
    return np.stack([np.stack([a, b, c], 1), np.stack([b, d, c], 1)], 1).reshape(-1, 3)


def normals(p, t):
    """Smooth normals: the sum of the triangles' own, weighted by area."""
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    n = np.zeros_like(p, dtype=float)
    for k in range(3):
        np.add.at(n, t[:, k], f)
    return unit(n)


class Piece:
    """A part of the head: points, normals, UVs in its atlas, triangles, the slot (material) and its weights.

    `bone` is 'head', 'skin' (by height along the neck, the card's `szew_szyi`) or an array: the head's share of every
    point, the rest going where the skin at the ports goes. `morphs` holds {shape: moved points}.
    """

    def __init__(self, name, slot, p, t, uv, n=None, bone='head', out=None):
        self.name, self.slot, self.bone, self.morphs = name, slot, bone, {}
        self.p, self.t = np.asarray(p, float), np.asarray(t, int)
        self.uv = np.broadcast_to(np.asarray(uv, float), (len(self.p), 2)).copy()
        self.n = normals(self.p, self.t) if n is None else np.asarray(n, float)
        if out is not None and ((self.p - np.asarray(out)) * self.n).sum() < 0:
            self.n = -self.n
        self.face_out()

    def face_out(self, p=None, to=None):
        """Every triangle turned the way its normals look, or with its points at `p` towards the point `to`."""
        p, t = self.p if p is None else p, self.t
        f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
        flip = (f * (self.n[t].mean(1) if to is None else to - p[t].mean(1))).sum(1) < 0
        self.t = np.where(flip[:, None], t[:, ::-1], t)


def across(d, up=(0., 1., 0.)):
    d = unit(d)
    a = np.cross(up, d)
    if np.linalg.norm(a) < 1e-6:
        a = np.cross((0., 0., 1.), d)
    a = unit(a)
    return a, np.cross(d, a), d


def tube(path, r, sides):
    """(points, normals, triangles) of a tube; its frame is carried along the path, so it does not twist."""
    p = np.asarray(path, float)
    g = unit(np.gradient(p, axis=0))
    r = np.broadcast_to(r, (len(p),))
    a, _, _ = across(g[0], (.2, .4, 1.))
    pts, nor = [], []
    ang = 2 * np.pi * np.arange(sides) / sides
    for i in range(len(p)):
        a = unit(a - g[i] * (a @ g[i]))
        b = np.cross(g[i], a)
        v = np.cos(ang)[:, None] * a + np.sin(ang)[:, None] * b
        pts.append(p[i] + v * r[i])
        nor.append(v)
    return np.concatenate(pts), np.concatenate(nor), grid(len(p), sides, True)


def turned(centre, axis, profile, sides, squash=1.0, phase=0.0):
    """A part turned on a lathe: `profile` is [(radius, height along the axis)]; hard edges between its bands.

    Returns (points, normals, triangles, (a, b) of every point across the axis in cm). A radius of 0 closes the end.
    """
    a, b, d = across(axis)
    ang = 2 * np.pi * (np.arange(sides) + phase) / sides
    ring = lambda r, h: np.asarray(centre, float) + r * (squash * np.cos(ang)[:, None] * a + np.sin(ang)[:, None] * b) + h * d
    flat = lambda r: np.stack([r * np.cos(ang), r * np.sin(ang)], 1)
    pts, nor, tri, ab, at = [], [], [], [], 0
    for (r0, h0), (r1, h1) in zip(profile, profile[1:]):
        slope = unit([h1 - h0, r0 - r1])  # out from the axis, along it
        side = unit(slope[0] * (np.cos(ang)[:, None] * a + np.sin(ang)[:, None] * b) + slope[1] * d)
        if r1 == 0:
            pts += [ring(r0, h0), np.asarray(centre, float)[None] + h1 * d]
            nor += [side, d[None]]
            ab += [flat(r0), np.zeros((1, 2))]
            tri += [[at + i, at + (i + 1) % sides, at + sides] for i in range(sides)]
            at += sides + 1
        else:
            pts += [ring(r0, h0), ring(r1, h1)]
            nor += [side, side]
            ab += [flat(r0), flat(r1)]
            tri += (grid(2, sides, True) + at).tolist()
            at += 2 * sides
    return np.concatenate(pts), np.concatenate(nor), np.array(tri), np.concatenate(ab)
