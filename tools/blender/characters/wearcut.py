"""Cutting plain clothes round a skin (ADR-0132 E3c): the outline of a level as cloth lies on it, a mesh cut along an edge, a tube.

`Obrys` is a table of radii round an axis: the convex outline of each level, let out by the ease, and hung from the level above, so
cloth runs over a hollow of the body and does not repeat it. `bodybuild.py`'s field then moves the clothes with the skin.
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree

STEP = .01  # metres between the levels of a table
TURNS = 72


def crossing(p, t, y):
    """The points (x, z) where the level cuts the triangles' edges."""
    d = p[:, 1] - y
    ends = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    ends = ends[(d[ends[:, 0]] < 0) != (d[ends[:, 1]] < 0)]
    k = (d[ends[:, 0]] / (d[ends[:, 0]] - d[ends[:, 1]]))[:, None]
    return (p[ends[:, 0]] * (1 - k) + p[ends[:, 1]] * k)[:, [0, 2]]


def spanned(rows):
    """Each column over the rows as a taut line runs over it: the least hollow-free curve from the first row to the last."""
    out, n = rows.copy(), len(rows)
    for i in range(n):
        for k in range(i + 2, n):
            part = np.arange(1, k - i)[:, None] / (k - i)
            out[i + 1:k] = np.maximum(out[i + 1:k], rows[i] * (1 - part) + rows[k] * part)
    return out


class Obrys:
    def __init__(self, p, t, low, high, axis, ease, slack, over=None):
        """Levels `low` to `high` round `axis(y)` = (x, z), by default the levels' own middles; `ease(y, way)` metres of room;
        `slack(way)`: how fast cloth hung from above may come in; `over(way)`: how much of a hollow
        between two levels it spans, 1 as a taut line would. A level is kept as how far it reaches in each direction."""
        self.low = low
        self.ys = np.arange(low, high + STEP / 2, STEP)
        ways = 2 * np.pi * np.arange(TURNS) / TURNS
        d = np.column_stack([np.sin(ways), np.cos(ways)])
        far = np.array([(crossing(p, t, y) @ d.T).max(0) + ease(y, ways) for y in self.ys])
        middle = lambda far: gaussian_filter1d((far[:, 0] - far[:, TURNS // 2]) / 2, 4, mode='nearest')
        core = middle(far)
        for i in range(len(far) - 2, -1, -1):
            far[i] = np.maximum(far[i], far[i + 1] - slack(ways) * STEP)
        if over:
            far += over(ways) * (spanned(far) - far)
        far = np.maximum(gaussian_filter1d(gaussian_filter1d(far, 1.5, axis=1, mode='wrap'), 2, axis=0, mode='nearest'), far - .003)
        mid = middle(far)
        self.axis = axis or (lambda y: (0 * y, np.interp(y, self.ys, mid)))
        self.core = axis or (lambda y: (0 * y, np.interp(y, self.ys, core)))
        near = np.cos(ways[:, None] - ways)
        self.r = np.array([np.where(near > .05, (reach - d @ np.array(self.axis(y))) / np.maximum(near, .05), np.inf).min(1) for y, reach in zip(self.ys, far)])

    def radius(self, way, y):
        at = [(np.asarray(y) - self.low) / STEP, np.asarray(way) % (2 * np.pi) / (2 * np.pi) * TURNS]
        return map_coordinates(np.column_stack([self.r, self.r[:, :1]]), np.broadcast_arrays(*at), order=1, mode='nearest')

    def way(self, q):
        """The turn of points (x, y, z) round the body's own middle: 0 behind, half a turn in front. The cloth's axis will not do:
        hung from a big bust it runs ahead of the waist, and the waist's front would turn up behind."""
        x, z = self.core(q[:, 1])
        return np.arctan2(q[:, 0] - x, q[:, 2] - z)

    def on(self, way, y):
        r = self.radius(way, y)
        x, z = self.axis(y)
        return np.column_stack([x + r * np.sin(way), y, z + r * np.cos(way)])


def merged(p, t, *rows):
    """The mesh with one point where the seams of the texture have several: (p, t, the new number of each old point or -1, rows)."""
    _, first, back = np.unique(p.round(5), axis=0, return_index=True, return_inverse=True)
    t = back.ravel()[t]
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])]
    used, t = np.unique(t, return_inverse=True)
    number = np.full(len(first), -1)
    number[used] = np.arange(len(used))
    return (p[first][used], t.reshape(-1, 3), number[back.ravel()], *(r[first][used] for r in rows))


def trimmed(p, t, w, f):
    """The mesh where f(p) > 0, its edge cut clean: points already near the edge slide onto it, the other triangles are cut."""
    p, w = p.copy(), w.copy()
    a = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    v = f(p)
    for i, j in np.unique(np.concatenate([a, a[:, ::-1]]), axis=0):  # i just past the edge or just short of it, j across
        k = v[i] / (v[i] - v[j]) if v[i] * v[j] < 0 else 1
        if 0 < k < .35:
            p[i], w[i], v[i] = p[i] + k * (p[j] - p[i]), w[i] + k * (w[j] - w[i]), 0.0
    v[np.abs(v) < 1e-9] = 0
    new, rows, extra_p, extra_w = {}, [], [], []

    def between(i, j):
        key = (min(i, j), max(i, j))
        if key not in new:
            k = v[key[0]] / (v[key[0]] - v[key[1]])
            new[key] = len(p) + len(new)
            extra_p.append(p[key[0]] * (1 - k) + p[key[1]] * k)
            extra_w.append(w[key[0]] * (1 - k) + w[key[1]] * k)
        return new[key]
    for tri in t.tolist():
        ring = []
        for i, j in zip(tri, tri[1:] + tri[:1]):
            if v[i] >= 0:
                ring.append(i)
            if v[i] * v[j] < 0:
                ring.append(between(i, j))
        if len(ring) > 2 and (max(v[i] for i in tri) > 0 or f(p[tri].mean(0)[None])[0] > 1e-5):
            rows += [[ring[0], ring[k], ring[k + 1]] for k in range(1, len(ring) - 1)]
    p, w, t = np.concatenate([p, extra_p]) if extra_p else p, np.concatenate([w, extra_w]) if extra_w else w, np.array(rows)
    used, t = np.unique(t, return_inverse=True)
    return p[used], t.reshape(-1, 3), w[used]


def normals(p, t):
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    n = np.zeros_like(p)
    for i in range(3):
        np.add.at(n, t[:, i], face)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def evened(p, t, x, rounds, held=()):
    """The values x of the points, each moved towards the mean of its neighbours, `rounds` times; the `held` stay."""
    a = np.unique(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]], t[:, [1, 0]], t[:, [2, 1]], t[:, [0, 2]]]), axis=0)
    count = np.bincount(a[:, 0], minlength=len(p))[:, None]
    x = x.copy()
    for _ in range(rounds):
        total = np.zeros_like(x)
        np.add.at(total, a[:, 0], x[a[:, 1]])
        step = (total / count - x) * .5
        step[list(held)] = 0
        x += step
    return x


def rims(t):
    """The edges only one triangle has: each point's two neighbours along the cloth's open edge, (point, before, after)."""
    a = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    alone = {tuple(e) for e in a.tolist()} - {(j, i) for i, j in a.tolist()}
    after = dict(alone)
    return np.array([(j, i, after[j]) for i, j in sorted(alone) if j in after])


def ironed(x, rim, rounds):
    """The points of the open edges in an even line: the ripple goes and the edge keeps its length (each round a step in and a step out)."""
    x = x.copy()
    for _ in range(rounds):
        for step in (.5, -.52):
            x[rim[:, 0]] += step * ((x[rim[:, 1]] + x[rim[:, 2]]) / 2 - x[rim[:, 0]])
    return x


def lent(p, skin, w, near=6):
    """The weights the skin's nearest points lend to the points p."""
    far, k = cKDTree(skin).query(p, k=near)
    share = 1 / (far + 5e-3) ** 2
    return np.einsum('nk,nkc->nc', share / share.sum(1, keepdims=True), w[k])


def nearest(q, p, t, near=24):
    """(triangle, the shares of its corners) of the mesh's place nearest to each of the points q."""
    x = p[t]
    tri = cKDTree(x.mean(1)).query(q, k=near)[1]
    a, e0, e1 = x[tri, 0], x[tri, 1] - x[tri, 0], x[tri, 2] - x[tri, 0]
    v = q[:, None] - a
    dot = lambda m, n: (m * n).sum(-1)
    den = dot(e0, e0) * dot(e1, e1) - dot(e0, e1) ** 2 + 1e-18
    s = ((dot(e1, e1) * dot(v, e0) - dot(e0, e1) * dot(v, e1)) / den).clip(0, 1)
    r = ((dot(e0, e0) * dot(v, e1) - dot(e0, e1) * dot(v, e0)) / den).clip(0, 1)
    over = np.maximum(s + r, 1)
    s, r = s / over, r / over
    k = np.linalg.norm(v - s[..., None] * e0 - r[..., None] * e1, axis=-1).argmin(1)
    i = np.arange(len(q))
    return tri[i, k], np.column_stack([1 - s[i, k] - r[i, k], s[i, k], r[i, k]])


def carried(q, p, t, w):
    """The weights of the mesh (p, t, w) at the places of it nearest to the points q."""
    k, share = nearest(q, p, t)
    return np.einsum('nk,nkc->nc', share, w[t[k]])


def cleared(p, t, skin, st, least, halves=False, rounds=6):
    """The cloth (p, t) pushed out where the skin's points or the middles of its triangles `st` come nearer to its inner side than `least`;
    with `halves` a leg is held against its own side's cloth alone, not against the other leg's beside it."""
    q = np.concatenate([skin[np.unique(st)], skin[st].mean(1)])
    p, mid = p.copy(), p[t].mean(1)[:, 0]
    sides = [(q[side * q[:, 0] >= 0], t[side * mid >= -1e-9]) for side in (-1, 1)] if halves else [(q, t)]
    for _ in range(rounds):
        n, push = normals(p, t), np.zeros(len(p))
        for own, over in sides:
            k, share = nearest(own, p, over)
            at, out = (np.einsum('nk,nkc->nc', share, x[over[k]]) for x in (p, n))
            out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-12
            short = least - ((at - own) * out).sum(1)
            short[np.linalg.norm(at - own, axis=1) > .05] = 0
            np.maximum.at(push, over[k].ravel(), (np.maximum(short, 0)[:, None] * (share > .1)).ravel())
        p += n * push[:, None]
    return p


def bands(rings):
    """The triangles of a tube: the rings (lists of point numbers, from the top) closed round."""
    out = []
    for a, b in zip(rings, rings[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            out += [[a[i], b[i], b[j]], [a[i], b[j], a[j]]]
    return out
