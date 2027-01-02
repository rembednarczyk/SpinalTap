"""Work on the cloth of Seki's garments (ADR-0132 E14b): cut a net by a line, turn its edges in, lay a seam on it.

A garment is a `Part`; a net is its points with one number a place, so a seam of the picture is no edge of the cloth. `wardrobe.py` makes the four garments with these.
"""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter1d
from scipy.spatial import cKDTree

import wholebody
from legs import lent
from model import Part, normals
from shape import soft

THICK, TURNED = .0030, .034        # a garment's edge, and how deep the turned-in cloth goes
BACK = .0008                       # how far behind the edge the inside ends: nearer, slivers of it showed past a slanted edge
SEAM, EDGE, LIFT = .0018, .0024, .0008  # a drawn seam's width, a drawn edge's, and how far they lie over the cloth


def welded(p, grain=2e-5):
    """(one number a place, a point of each place)."""
    _, at, own = np.unique(np.round(p / grain).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    return own.ravel(), at


def nearest(x, p, t, many=20):
    """For places `x` the nearest place of a net: (signed distance, + outside; its triangle; the triangle's own way out)."""
    a, b, c = (p[t[:, k]] for k in range(3))
    n = np.cross(b - a, c - a)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    _, near = cKDTree((a + b + c) / 3).query(x, min(many, len(t)))
    best, which, sign = np.full(len(x), np.inf), np.zeros(len(x), int), np.ones(len(x))
    for k in near.T:
        q = closest(x, a[k], b[k], c[k])
        d = np.linalg.norm(x - q, axis=1)
        # On a common edge the triangle that faces the place more decides the side.
        s = ((x - q) * n[k]).sum(1)
        better = (d < best - 1e-7) | ((d < best + 1e-7) & (np.abs(s) > np.abs(sign)))
        best, which, sign = np.where(better, d, best), np.where(better, k, which), np.where(better, s, sign)
    return best * np.where(sign < 0, -1, 1), which, n[which]


def closest(x, a, b, c):
    """The place of each triangle nearest to each x."""
    ab, ac, ap = b - a, c - a, x - a
    dot = lambda u, v: (u * v).sum(1)
    d, e, f, g, h = dot(ab, ab), dot(ab, ac), dot(ac, ac), dot(ap, ab), dot(ap, ac)
    den = d * f - e * e + 1e-18
    v, w = (f * g - e * h) / den, (d * h - e * g) / den
    best = a + ab * v[:, None] + ac * w[:, None]
    far = np.where((v < 0) | (w < 0) | (v + w > 1), np.inf, np.linalg.norm(x - best, axis=1))
    for o, along in ((a, ab), (a, ac), (b, c - b)):
        q = o + along * (dot(x - o, along) / (dot(along, along) + 1e-18)).clip(0, 1)[:, None]
        r = np.linalg.norm(x - q, axis=1)
        best, far = np.where((r < far)[:, None], q, best), np.minimum(r, far)
    return best


def plain(part, colour):
    """A place in the part's picture in the middle of the largest even patch nearest to a colour."""
    a = np.asarray(part.image.convert('RGB')).astype(float)
    far = np.linalg.norm(a - colour, axis=2)
    for most in (6, 10, 16, 24, 40, 60, 90):
        room = distance_transform_edt(np.pad(far < most, 1))[1:-1, 1:-1]
        if room.max() >= 7:
            y, x = np.unravel_index(room.argmax(), room.shape)
            return np.array([(x + .5) / a.shape[1], (y + .5) / a.shape[0]])
    raise ValueError(f'{part.name}: no even place of {colour}')


def colour_of(part):
    """The colour most of a part has."""
    a = np.asarray(part.image.convert('RGB'))
    uv = part.uv[part.t].mean(1) % 1
    size = np.linalg.norm(np.cross(part.p[part.t[:, 1]] - part.p[part.t[:, 0]], part.p[part.t[:, 2]] - part.p[part.t[:, 0]]), axis=1)
    c = a[(uv[:, 1] * a.shape[0]).astype(int), (uv[:, 0] * a.shape[1]).astype(int)].astype(float)
    order = np.argsort(c.sum(1))
    return c[order[np.searchsorted(size[order].cumsum(), size.sum() / 2)]]


def piece(part, which):
    """Some triangles of a part as a part of their own, with the same picture."""
    return Part(part.p, part.n, part.uv, part.j, part.w, part.t[which], part.image, part.name).compact()


def rims(t):
    """The open edges of a net, each as its triangle goes along it."""
    d = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    _, own, n = np.unique(np.sort(d, 1), axis=0, return_inverse=True, return_counts=True)
    return d[n[own.ravel()] == 1]


def loops(edge):
    """The closed rows of points open edges make, each in its order."""
    after, out = dict(edge.tolist()), []
    while after:
        a, b = after.popitem()
        row = [a]
        while b in after:
            row.append(b)
            b = after.pop(b)
        out.append(np.array(row))
    return out


def level(p, n, t, edge):
    """At the points of a flat edge the way through the cloth within the plane of that edge, and a step back into the garment: ({point}: way), ({point}: step)."""
    way, back, near = n.copy(), np.zeros_like(p), wholebody.spread(t, len(p))
    for row in loops(edge):
        q = p[row] - p[row].mean(0)
        _, size, axes = np.linalg.svd(q, full_matrices=False)
        if len(row) < 8 or size[2] > .2 * size[1]:
            continue
        axis = axes[2] * np.sign(((near[row] @ p - p[row]) @ axes[2]).mean())
        flat = n[row] - (n[row] @ axis)[:, None] * axis
        long = np.linalg.norm(flat, axis=1)
        good = long > .5
        way[row[good]] = flat[good] / long[good, None]
        back[row] = axis * BACK
    return way, back


def along_edge(part, row, far, many=64):
    """The open edge `row` as evenly spaced places `far` metres into the cloth: for a line by the edge, or the seam of its binding."""
    own, at = welded(part.p)
    p, n = part.p[at][row], normals(part.p[at], own[part.t])[row]
    step = np.append(0, np.linalg.norm(np.roll(p, -1, 0) - p, axis=1).cumsum())
    even = lambda v: np.stack([np.interp(np.arange(many) * step[-1] / many, step, np.append(c, c[0])) for c in v.T], 1)
    p, n = even(p), gaussian_filter1d(even(n), 2, axis=0, mode='wrap')
    smooth = gaussian_filter1d(p, 1.5, axis=0, mode='wrap')
    into = np.cross(n, np.roll(smooth, -1, 0) - np.roll(smooth, 1, 0))  # an open edge runs with the cloth on its left
    return p + into / np.linalg.norm(into, axis=1, keepdims=True) * far


def ribbon(part, mid, wide, spot, closed=True, lift=LIFT):
    """A narrow band of one colour on the cloth along a row of places: a seam, a fold or the line of an edge. `wide`: metres, one or a place."""
    _, which, n = nearest(mid, part.p, part.t, 40)
    mid = closest(mid, *(part.p[part.t[which, k]] for k in range(3)))
    if closed:
        n = gaussian_filter1d(n, 1, axis=0, mode='wrap')
        along = np.roll(mid, -1, 0) - np.roll(mid, 1, 0)
    else:
        n = gaussian_filter1d(n, 1, axis=0, mode='nearest')
        along = np.gradient(mid, axis=0)
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    side = np.cross(n, along)
    side *= np.broadcast_to(wide, len(mid))[:, None] / 2 / (np.linalg.norm(side, axis=1, keepdims=True) + 1e-12)
    p = np.concatenate([mid + side, mid - side]) + np.tile(n, (2, 1)) * lift
    m = len(mid)
    i = np.arange(m if closed else m - 1)
    k = (i + 1) % m
    face = np.concatenate([np.stack([i, i + m, k + m], 1), np.stack([i, k + m, k], 1)])
    if (np.cross(p[face[:, 1]] - p[face[:, 0]], p[face[:, 2]] - p[face[:, 0]]) * n[face[:, 0] % m]).sum() < 0:
        face = face[:, ::-1]
    j, w = lent(part, p, 4)
    return Part(p, np.tile(n, (2, 1)), np.tile(spot, (2 * m, 1)), j, w, face, part.image, part.name)


def round_at(part, at, axis=1, many=72, keep=None):
    """The garment's section by a level plane (`axis` 0: an upright one across the arm) as a row of places round its outside."""
    order = [0, 1, 2] if axis == 1 else [1, 0, 2]
    c = wholebody.slice_at(part.p[:, order], part.t, at)
    c = c if keep is None else c[keep(c)]
    middle = (c.min(0) + c.max(0)) / 2
    turn, far = np.arctan2(*(c - middle).T), np.linalg.norm(c - middle, axis=1)
    near = np.abs((turn[:, None] - turn + np.pi) % (2 * np.pi) - np.pi) < np.radians(6)
    o = np.flatnonzero(far > np.where(near, far, 0).max(1) - .0025)  # of cloth that is turned in only its outside
    o = o[np.argsort(turn[o])]
    a = np.linspace(-np.pi, np.pi, many, endpoint=False)
    r = np.interp(a, turn[o], far[o], period=2 * np.pi)
    q = np.stack([middle[0] + np.sin(a) * r, np.full(many, at), middle[1] + np.cos(a) * r], 1)
    return q[:, order]


def refined(part, longest):
    """The part with more points where `longest(p)` asks for them: the seams of its picture stay."""
    own, at = welded(part.p)
    return cornered(part, wholebody.finer((part.p[at], part.j[at], part.w[at], own[part.t], part.uv[part.t], part.n[at]), longest))


def cornered(part, net):
    """A net with a place in the picture a corner, as a part again."""
    p, j, w, t, uv, n = net
    corner = np.concatenate([t.reshape(-1, 1), uv.reshape(-1, 2).round(7)], 1)
    u, back = np.unique(corner, axis=0, return_inverse=True)
    at = u[:, 0].astype(int)
    return Part(p[at], n[at] / np.linalg.norm(n[at], axis=1, keepdims=True), u[:, 1:], j[at], w[at], back.reshape(-1, 3), part.image, part.name)


def lined(part, spot, thick=THICK, deep=TURNED, where=None, room=None):
    """The garment with an inside: the cloth goes round every open edge and back `deep` metres, or everywhere for None.

    `spot`: the inside's place in the picture; `where(p)`: which open edges turn; `room(p, n)`: how far in there is place for it.
    """
    own, at = welded(part.p)
    p, t = part.p[at], own[part.t]
    n = normals(p, t)
    edge = rims(t)
    if where is not None:
        edge = edge[where(p[edge].mean(1))]
    far = cKDTree(p[np.unique(edge)]).query(p)[0]
    less = thick * (1 - .6 * soft(far, .004, .020)) if deep is None else np.full(len(p), thick)
    if room is not None:
        less = np.minimum(less, room(p, n)).clip(.0004)
    keep = np.ones(len(t), bool) if deep is None else (far[t] < deep).any(1)
    way, back = level(p, n, t, edge)
    inner = Part(p - way * less[:, None] + back, -n, np.tile(spot, (len(p), 1)), part.j[at], part.w[at], t[keep][:, ::-1], part.image, part.name)
    a, b = edge.T
    first = np.full(len(p), -1)
    first[own] = np.arange(len(own))
    turn = np.stack([p[b], p[a], inner.p[a], inner.p[b]], 1).reshape(-1, 3)
    i = np.arange(len(edge))[:, None] * 4
    face = np.concatenate([i + [0, 1, 2], i + [0, 2, 3]])
    k = np.stack([b, a, a, b], 1).ravel()
    return together([part, inner.compact(), Part(turn, normals(turn, face, 1e-7), part.uv[first[k]], part.j[at][k], part.w[at][k], face, part.image, part.name)])


def together(parts):
    """Parts with one picture as one."""
    first = np.cumsum([0] + [len(q.p) for q in parts])
    join = lambda key: np.concatenate([getattr(q, key) for q in parts])
    return Part(join('p'), join('n'), join('uv'), join('j'), join('w'), np.concatenate([q.t + o for q, o in zip(parts, first)]), parts[0].image, parts[0].name)


def cut(net, line):
    """A net (p, j, w, t, uv, anything a point) clipped where `line(p)` is under 0, its new edge on the line."""
    p, t = net[0], net[3]
    v = line(p)
    e, _ = wholebody.edges_of(t)
    e = e[v[e[:, 0]] * v[e[:, 1]] < 0]
    a, b = np.abs(v[e[:, 0]]), np.abs(v[e[:, 1]])
    net = wholebody.split(*net, {tuple(q): float(s) for q, s in zip(e.tolist(), (a / (a + b)).clip(.02, .98))})
    v = line(net[0])
    v[len(p):] = 0
    keep = (v[net[3]] >= -1e-9).all(1)
    return *net[:3], net[3][keep], net[4][keep], net[5]


def clipped(part, line):
    """The same for a part: its seams stay."""
    return cornered(part, cut((part.p, part.j, part.w, part.t, part.uv[part.t], part.n), line))
