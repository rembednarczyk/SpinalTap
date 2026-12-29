"""Panels of cloth (ADR-0132 E3e): a mesh split along the seams into elements that keep the same points on both sides of a seam.

An `Element` has its own points; where it meets another they lie in one place with one normal and one set of weights (`sewn`), so a
seam cannot open whatever the bones do. Metres in the file's axes: y up, the front at -z, the left hand at -x.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'characters'))
from wearcut import nearest, normals, rims  # noqa: E402

SAME = 1e-6  # metres: two points this near are one place
SLIDE = .3  # a point nearer than this share of an edge to a seam slides onto it, or the seam would leave slivers


class Element:
    """A piece of a garment: points, normals, weights over the skeleton, its triangles, the metres of each point from the nearest edge."""

    def __init__(self, name, role, p, n, w, t, edge=None):
        self.name, self.role, self.p, self.n, self.w, self.t = name, role, np.asarray(p, float), np.asarray(n, float), np.asarray(w, float), np.asarray(t, int)
        self.edge = np.full(len(self.p), 1.0) if edge is None else np.asarray(edge, float)
        self.shade = np.zeros(len(self.p))  # 1 right under the edge of a higher piece of cloth, 0 in the open
        self.ahead = 0  # how many of its last triangles lie before the apron's sheet: the squares its waist strap is sewn down with

    def turned_out(self):
        """The same piece with fresh normals, one a place."""
        self.n = placed(self.p, self.t)
        return self


def places(p):
    """The number of each point's place: points in one place share it."""
    return np.unique(np.round(p / SAME / 10).astype(np.int64), axis=0, return_inverse=True)[1].ravel()


def placed(p, t):
    """The normals of the mesh, points in one place counted as one."""
    at = places(p)
    one = np.zeros((at.max() + 1, 3))
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for i in range(3):
        np.add.at(one, at[t[:, i]], face)
    return (one / (np.linalg.norm(one, axis=1, keepdims=True) + 1e-12))[at]


def split(p, t, rows, f):
    """The mesh with every edge that crosses f = 0 cut there: (points, triangles, rows); points near the line slide onto it, those of an
    open edge only along that edge."""
    p, rows, v = p.copy(), rows.copy(), f(p)
    rim = {i: {a, b} for i, a, b in rims(t).tolist()}
    a = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    for i, j in np.unique(np.concatenate([a, a[:, ::-1]]), axis=0):
        if v[i] * v[j] < 0 and abs(v[i]) < SLIDE * abs(v[i] - v[j]) and (i not in rim or j in rim[i]):
            k = v[i] / (v[i] - v[j])
            p[i], rows[i], v[i] = p[i] + k * (p[j] - p[i]), rows[i] + k * (rows[j] - rows[i]), 0.0
    v[np.abs(v) < 1e-9] = 0
    new, extra_p, extra_r, out = {}, [], [], []

    def between(i, j):
        i, j = min(i, j), max(i, j)
        if (i, j) not in new:
            k = v[i] / (v[i] - v[j])
            new[i, j] = len(p) + len(new)
            extra_p.append(p[i] * (1 - k) + p[j] * k)
            extra_r.append(rows[i] * (1 - k) + rows[j] * k)
        return new[i, j]
    for tri in t.tolist():
        sides = {1: [], -1: []}
        for i, j in zip(tri, tri[1:] + tri[:1]):
            for s in (1, -1):
                if v[i] * s >= 0:
                    sides[s].append(i)
            if v[i] * v[j] < 0:
                k = between(i, j)
                sides[1].append(k)
                sides[-1].append(k)
        whole = min(v[i] for i in tri) >= 0 or max(v[i] for i in tri) <= 0
        for ring in ([tri] if whole else [r for r in sides.values() if len(r) > 2]):
            out += [[ring[0], ring[k], ring[k + 1]] for k in range(1, len(ring) - 1)]
    if extra_p:
        p, rows = np.concatenate([p, extra_p]), np.concatenate([rows, extra_r])
    return p, np.array(out), rows


def loops(t):
    """The open edges as closed walks of points, each round once; the longest first."""
    after, out = {i: b for i, _, b in rims(t).tolist()}, []
    while after:
        walk = [min(after)]
        while walk[-1] in after:
            follow = after.pop(walk[-1])
            if follow == walk[0]:
                break
            walk.append(follow)
        out.append(walk)
    return sorted(out, key=lambda q: (-len(q), q[0]))


def from_edges(p, t, seams):
    """Metres of every point from the nearest of the segments `seams` (pairs of points): what the drawing of a seam is laid by."""
    a, b = p[seams[:, 0]], p[seams[:, 1]]
    d = b - a
    k = np.clip(np.einsum('nsc,sc->ns', p[:, None] - a, d) / ((d * d).sum(1) + 1e-18), 0, 1)
    far = np.linalg.norm(p[:, None] - a - k[..., None] * d, axis=-1).min(1)
    far[np.unique(seams)] = 0
    return far


def cut_out(name, role, p, n, w, t, own):
    """The triangles `own` of a mesh as an element with its own points, its edges being all that ends there."""
    used, tri = np.unique(t[own], return_inverse=True)
    tri = tri.reshape(-1, 3)
    around = rims(tri)
    seams = np.concatenate([around[:, [0, 2]], around[:, [1, 0]]])
    e = Element(name, role, p[used], n[used], w[used], tri)
    if len(seams):
        opened(e, seams)
        e.edge = creased(e)
    return e


TURN, NEAR = .7, .03  # the cosine of the turn of an edge that makes a corner, and metres from a corner at which the fold line of the distances is followed


def creased(e):
    """`from_edges` of the element's open edges, with points added where one edge is as near as the other in its corners: in the big triangles there the
    lines of stitches would meet in steps. Only where they are drawn, so the sleeve and the side keep their net."""
    lines, corners = [], []
    for walk in loops(e.t):
        q = e.p[walk]
        d = np.roll(q, -1, 0) - q
        d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12
        bends = np.flatnonzero((d * np.roll(d, 1, 0)).sum(1) < TURN)
        ring = np.column_stack([walk, np.roll(walk, -1)])
        corners += q[bends].tolist()
        lines += [np.roll(ring, -bends[0], 0)[i - bends[0]:j - bends[0]] for i, j in zip(bends, [*bends[1:], bends[0] + len(walk)])] if len(bends) else [ring]
    far = np.array([from_edges(e.p, e.t, line) for line in lines])
    near, rim = far.argmin(0), {tuple(x) for x in np.sort(np.concatenate(lines), axis=1).tolist()}
    if not corners:
        return far.min(0)
    a = np.unique(np.sort(np.concatenate([e.t[:, [0, 1]], e.t[:, [1, 2]], e.t[:, [2, 0]]]), axis=1), axis=0)
    a = a[near[a[:, 0]] != near[a[:, 1]]]
    new, p, n, w, edge = {}, list(e.p), list(e.n), list(e.w), list(far.min(0))
    for i, j in (x for x in a.tolist() if tuple(x) not in rim):
        one, other = far[near[i]], far[near[j]]
        gap = (other[i] - one[i]) + (one[j] - other[j])
        k = (other[i] - one[i]) / gap if gap > 1e-9 else 0
        q = e.p[i] * (1 - k) + e.p[j] * k
        if .1 < k < .9 and np.linalg.norm(np.array(corners) - q, axis=1).min() < NEAR:
            new[i, j] = new[j, i] = len(p)
            p, w = p + [q], w + [e.w[i] * (1 - k) + e.w[j] * k]
            way = e.n[i] * (1 - k) + e.n[j] * k
            n, edge = n + [way / np.linalg.norm(way)], edge + [one[i] * (1 - k) + one[j] * k]
    out = []
    for tri in e.t.tolist():
        ring = [x for i, j in zip(tri, tri[1:] + tri[:1]) for x in (i, new.get((i, j))) if x is not None]
        first = next((k for k, x in enumerate(ring) if x >= len(e.p)), 0)  # from a new point: the fan runs along the fold line
        ring = ring[first:] + ring[:first]
        out += [[ring[0], ring[k], ring[k + 1]] for k in range(1, len(ring) - 1)]
    e.p, e.n, e.w, e.t, e.shade = np.array(p), np.array(n), np.array(w), np.array(out), np.zeros(len(p))
    return np.array(edge)


def opened(e, seams):
    """Points added in the middle of the triangles whose three corners all lie on a seam: without one the whole triangle would be drawn as the seam's dark line."""
    far, on = from_edges(e.p, e.t, seams), {tuple(sorted(x)) for x in seams.tolist()}
    p, n, w, t = list(e.p), list(e.n), list(e.w), e.t.tolist()
    for i in np.flatnonzero((far[e.t] < 1e-6).all(1)):
        a, b, c = e.t[i].tolist()
        inner = [x for x in ((a, b, c), (b, c, a), (c, a, b)) if tuple(sorted(x[:2])) not in on]
        if tuple(t[i]) != (a, b, c) or not inner:
            continue
        a, b, c = max(inner, key=lambda x: np.linalg.norm(e.p[x[0]] - e.p[x[1]]))
        other = next((j for j, x in enumerate(t) if j != i and a in x and b in x), None)
        if other is None:
            continue
        new, x = len(p), t[other]
        p, n, w = p + [(e.p[a] + e.p[b]) / 2], n + [(e.n[a] + e.n[b]) / np.linalg.norm(e.n[a] + e.n[b])], w + [(e.w[a] + e.w[b]) / 2]
        t[i] = [a, new, c]
        t += [[new, b, c], [new if v == a else v for v in x]]
        t[other] = [new if v == b else v for v in x]
    e.p, e.n, e.w, e.t = np.array(p), np.array(n), np.array(w), np.array(t)
    e.shade = np.zeros(len(p))


def four(w):
    """The weights with the four heaviest bones a point kept, their sum one: as the file has them."""
    order = np.argsort(-w, axis=1, kind='stable')[:, 4:]
    w = w.copy()
    np.put_along_axis(w, order, 0, 1)
    return w / w.sum(1, keepdims=True)


def sewn(elements, least=3):
    """Every place several elements share given one point, one normal and one set of weights; `elements` in place."""
    from scipy.spatial import cKDTree
    p = np.concatenate([e.p for e in elements])
    owner = np.repeat(np.arange(len(elements)), [len(e.p) for e in elements])
    group = np.arange(len(p))
    for i, j in cKDTree(p).query_pairs(1e-4, output_type='ndarray'):
        if owner[i] != owner[j]:
            a, b = group[i], group[j]
            group[group == max(a, b)] = min(a, b)
    many = np.bincount(group, minlength=len(p))[group] > 1
    n, w = np.concatenate([e.n for e in elements]), np.concatenate([e.w for e in elements])
    for x in (p, n, w):
        total = np.zeros_like(x)
        np.add.at(total, group, x)
        x[many] = (total / np.bincount(group, minlength=len(p))[:, None].clip(1))[group][many]
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    w = four(w)
    at = 0
    for e in elements:
        k = slice(at, at + len(e.p))
        e.p, e.n, e.w, at = p[k], n[k], w[k], at + len(e.p)
    return elements


def cast(origin, way, p, t):
    """How far from the points `origin` along the ways `way` the last crossing of the mesh lies, nan with none."""
    a, e1, e2 = p[t[:, 0]], p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    out = np.full(len(way), np.nan)
    for i, (o, d) in enumerate(zip(np.broadcast_to(origin, way.shape), way)):
        h = np.cross(d, e2)
        det = (e1 * h).sum(1)
        f = 1 / np.where(np.abs(det) < 1e-14, np.inf, det)
        s = o - a
        q = np.cross(s, e1)
        u, v, far = (s * h).sum(1) * f, (q @ d) * f, (q * e2).sum(1) * f
        on = (f != 0) & (u >= -1e-9) & (v >= -1e-9) & (u + v <= 1 + 1e-9) & (far > 0)
        if on.any():
            out[i] = far[on].max()
    return out


def lent(q, p, t, w):
    """(place on the mesh nearest to each point q, its normal, its weights)."""
    k, share = nearest(q, p, t)
    n = normals(p, t)
    pick = lambda x: np.einsum('nk,nkc->nc', share, x[t[k]])
    way = pick(n)
    return pick(p), way / (np.linalg.norm(way, axis=1, keepdims=True) + 1e-12), pick(w)
