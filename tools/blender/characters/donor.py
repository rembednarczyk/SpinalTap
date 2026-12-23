"""Today's body under the new head (ADR-0132 E3b): `ganger.vrm` without its head, tie and neck, the shirt cut to the ports.

The donor's collar reaches the new jaw and its shoulders start where the ports sit, so the yoke is lowered (never
lifted), the shirt is cut along a cone round the neck and a lying collar closes the cut. The rest of the clothes stays
until E4. Lengths in the head's centimetres (`headmesh`).
"""
import numpy as np

from headmesh import grid, normals, unit
from headmesh import smoothstep as ss

AXIS = np.array([0., 0., -2.2])  # the neck's axis at the collar
CONE = -13.0, .66  # the cut: y = CONE[0] + CONE[1] * (distance from the axis)
YOKE = 9.0, -6.45, .50  # over |x| = 9 the shoulder may reach -6.45, and .5 cm more for every cm outwards
SHIRT_WHITE, VEST = (.215, .20), (.80, .44)  # plain places of the donor's shirt picture
PLACKET = 22.0  # degrees each side of the throat where the shirt shows between the vest's edges
STEPS = 36
OPEN = .20  # radians from the throat to the collar's front edges


class Skinned:
    """A primitive's arrays: points and normals in the head's cm, UVs, weights as a full row over the skin's joints."""

    def __init__(self, p, n, uv, w, t):
        self.p, self.n, self.uv, self.w, self.t = p, n, uv, w, t

    def keep(self, mask):
        t = self.t[mask]
        used, back = np.unique(t, return_inverse=True)
        return Skinned(self.p[used], self.n[used], self.uv[used], self.w[used], back.reshape(-1, 3))


def join(a, b):
    return Skinned(*(np.concatenate([getattr(a, k), getattr(b, k)]) for k in ('p', 'n', 'uv', 'w')), np.concatenate([a.t, b.t + len(a.p)]))


def polar(p):
    """(angle from the front to his right in radians, distance) round the neck's axis."""
    d = p - AXIS
    return np.arctan2(d[..., 0], d[..., 2]), np.hypot(d[..., 0], d[..., 2])


def lower_yoke(m):
    """Shoulders pressed under a line that lets the neck and its ports out."""
    x = np.abs(m.p[:, 0])
    high = np.where(x < YOKE[0], YOKE[1], YOKE[1] + YOKE[2] * (x - YOKE[0]))
    top = m.p[:, 1] > high
    m.p[top & (x < 16), 1] = high[top & (x < 16)]
    fresh = normals(m.p, m.t)
    near = ss(18, 14, x) * ss(-14, -9, m.p[:, 1])
    m.n = unit(m.n * (1 - near[:, None]) + np.where((fresh * m.n).sum(1, keepdims=True) < 0, -fresh, fresh) * near[:, None])


def cut_cone(m):
    """Cuts the mesh along the cone and drops the inside; returns the loop of the cut as [(angle, point, weights)]."""
    _, r = polar(m.p)
    over = m.p[:, 1] - CONE[0] - CONE[1] * r
    over = np.where(np.abs(m.p[:, 0]) > 13, -1, over)  # the sleeves are not the collar
    fields = [np.asarray(m.p), m.n, m.uv, m.w]
    extra, made, tri, loop = [[] for _ in fields], {}, [], []

    def cross(i, j):
        key = (min(i, j), max(i, j))
        if key not in made:
            i, j = key
            k = over[i] / (over[i] - over[j])
            for f, e in zip(fields, extra):
                e.append(f[i] * (1 - k) + f[j] * k)
            made[key] = len(m.p) + len(made)
            loop.append(made[key])
        return made[key]
    for t in m.t:
        out = [over[i] > 0 for i in t]
        if all(out):
            continue
        if not any(out):
            tri.append(list(t))
            continue
        ring = []
        for k in range(3):
            i, j = int(t[k]), int(t[(k + 1) % 3])
            if not out[k]:
                ring.append(i)
            if out[k] != out[(k + 1) % 3]:
                ring.append(cross(i, j))
        tri += [[ring[0], ring[k], ring[k + 1]] for k in range(1, len(ring) - 1)]
    m.p, m.n, m.uv, m.w = (np.concatenate([f, np.array(e)]) if e else f for f, e in zip(fields, extra))
    m.n, m.t = unit(m.n), np.array(tri)
    a, _ = polar(m.p[loop])
    order = np.argsort(a, kind='stable')
    loop = np.array(loop)[order]
    return a[order], m.p[loop], m.w[loop]


def around(a, values, at):
    """Values along the loop at the angles `at`: the outermost of the loop's layers, over the seam at the back."""
    a = np.concatenate([a - 2 * np.pi, a, a + 2 * np.pi])
    return np.stack([np.interp(at, a, np.tile(values[:, k], 3)) for k in range(values.shape[1])], 1)


def outer(loop, bins=48):
    """The outer edge of the cut: its farthest point in every slice of the circle, smoothed round."""
    a, p, w = loop
    r = polar(p)[1]
    slot = np.floor((a + np.pi) / (2 * np.pi) * bins).astype(int) % bins
    best = [np.flatnonzero(slot == k)[np.argmax(r[slot == k])] for k in range(bins) if (slot == k).any()]
    a, p, w = a[best], p[best], w[best]
    order = np.argsort(a)
    return a[order], p[order], w[order]


PIVOT = -24.0  # cm: the chest and the shoulders are seen as distances from this height on the neck's axis
OVER_SHIRT = .45  # cm the collar's leaf lies over the shirt


def drape(m, angles, start, cm):
    """(r, y) on the shirt in every direction of `angles`, `cm` along it from the distance `start` to the axis: over the
    shoulders and down the chest alike."""
    near = m.t[(m.p[m.t][..., 1].max(1) > PIVOT) & (np.abs(m.p[m.t][..., 0]).max(1) < 17)]
    k = np.array([(a, b, 1 - a - b) for a in np.linspace(0, 1, 7) for b in np.linspace(0, 1, 7) if a + b <= 1.001])
    cloud = np.einsum('kb,tbc->tkc', k, m.p[near]).reshape(-1, 3)
    a, r = polar(cloud)
    up, far = np.arctan2(cloud[:, 1] - PIVOT, r), np.hypot(cloud[:, 1] - PIVOT, r)
    steps, out = np.radians(np.arange(80, 5, -2.0)), []
    for b, r0, long in zip(angles, start, cm):
        off = np.abs((a - b + np.pi) % (2 * np.pi) - np.pi) < np.radians(6)
        rho = np.array([far[off & (np.abs(up - s) < np.radians(2.2))].max(initial=0) for s in steps])
        seen = np.flatnonzero(rho > 0)
        rho = np.convolve(np.pad(np.interp(np.arange(seen[0], len(steps)), seen, rho[seen]), 1, mode='edge'), [.25, .5, .25], 'valid')
        q = np.stack([rho * np.cos(steps[seen[0]:]), PIVOT + rho * np.sin(steps[seen[0]:])], 1)
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        first = s[np.argmax(q[:, 0] >= r0)] if (q[:, 0] >= r0).any() else 0
        out.append([np.interp(first + long, s, q[:, k]) for k in (0, 1)])
    return np.array(out)


def collar(m, loop, neck, card, chest):
    """The lining from the neck to the cut and a shirt's collar over it, its two points open at the throat.

    `neck(angle, y)`: the skin's radius. On the sides the collar stays under the ports (the card's `dekolt_y_cm`).
    """
    edge = outer(loop)
    low = card['postac']['ubranie']['dekolt_y_cm'] - .15

    def height(a):
        """The fold's height: level under the ports, a stand at the nape."""
        c = np.cos(a)
        return low + .5 * ss(.30, 1, c) + 2.7 * ss(-.40, -.95, c)

    def loose(a):
        """In front the collar stands off the thin neck, as far as the chest does."""
        return 2.2 * ss(.35, 1, np.cos(a))

    def point(a, r, y):
        return np.column_stack([AXIS[0] + r * np.sin(a), y, AXIS[2] + r * np.cos(a)])

    def surface(angles, rows, shut, colour=SHIRT_WHITE):
        """Rows of (points, share of the shirt's weights) round the neck to a mesh."""
        n = len(angles)
        w1 = around(edge[0], edge[2], angles)
        p = np.concatenate([q for q, _ in rows])
        w = np.concatenate([(1 - k) * chest + k * w1 for _, k in rows])
        t = grid(len(rows), n, shut)
        nor = normals(p, t)
        out = p - (AXIS + [0, -14, 0])
        if (nor * out).sum() < 0:
            nor = -nor
        f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
        flip = (f * nor[t].mean(1)).sum(1) < 0
        t[flip] = t[flip][:, ::-1]
        return Skinned(p, nor, np.tile(np.array(colour), (len(p), 1)), w, t)

    def lining(angles, colour):
        """From the skin to the cut and .6 cm on under the cloth: ending at the cut itself it left slits on the shoulders."""
        at, y = around(edge[0], edge[1], angles), height(angles)
        lie = drape(m, angles, polar(at)[1], np.full(len(angles), .6))
        under = point(angles, lie[:, 0], lie[:, 1])
        return surface(angles, [(point(angles, neck(angles, y - 1.0) - .25, y - 1.0), 0), (point(angles, neck(angles, y - 1.0) + .30, y - .9), 0),
                                (at - unit(at - AXIS - [0, -13, 0]) * .12, 1), (under - [0, .55, 0], 1)], False, colour)
    front = np.radians(PLACKET)
    under = join(lining(np.linspace(-front, front, 7), SHIRT_WHITE), lining(np.linspace(front, 2 * np.pi - front, STEPS - 5), VEST))
    # the leaf: from inside the stand over the fold, then down the shirt; its front edges run out to the points
    a = np.concatenate([np.linspace(OPEN, 1.0, 9)[:-1], np.linspace(1.0, 2 * np.pi - 1.0, STEPS - 16), np.linspace(2 * np.pi - 1.0, 2 * np.pi - OPEN, 9)[1:]])
    c = np.minimum(a, 2 * np.pi - a)  # from the throat round to the nape
    sg = np.where(a < np.pi, 1, -1)
    beside = ss(.95, 1.2, c) * ss(2.5, 2.1, c)  # under the cable the leaf is short and lies close
    long = 2.9 - .7 * beside + 1.7 * ss(1.9, 2.8, c) + 5.5 * ss(1.15, OPEN, c) ** 1.3
    y, over = height(a), OVER_SHIRT * (1 - .5 * beside)
    top, fold = point(a, neck(a, y) + .30 + loose(a), y), point(a, neck(a, y) + .72 + loose(a), y - .06)
    rows = [(point(a, neck(a, y - .9) + .22 + loose(a) * .8, y - .9), 0), (top, 0), (fold, .1)]
    for share in (.34, .67, 1.0):
        turned = c + .34 * share * ss(1.1, OPEN, c)  # the points stand apart, the opening is a V
        lie = drape(join(m, under), sg * turned, polar(fold)[1], long * share)
        q = point(sg * turned, lie[:, 0] + over * .6, lie[:, 1] + over * .9)
        rows.append((q, .3 + .7 * share))
    last = rows[-1][0]
    rows.append((last - unit(last - AXIS - [0, -16, 0]) * (OVER_SHIRT + .08), 1))
    return join(under, surface(a, rows, False))


def neck_radius(sculpt):
    """neck(angle, y): the skin's distance from the axis, from the sculpt."""
    x = sculpt.x[sculpt.x[:, 0, 1] < 0.5][::4, ::6]
    ys = x[..., 1].mean(1)
    grid_a = np.linspace(-np.pi, np.pi, 73)
    rows = []
    for ring in x:
        a, r = polar(ring)
        o = np.argsort(a)
        rows.append(np.interp(grid_a, a[o], r[o], period=2 * np.pi))
    rows = np.array(rows)

    def neck(a, y):
        a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float))
        j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2)
        k = ((y - ys[j]) / (ys[j + 1] - ys[j])).clip(0, 1)
        at = lambda i: np.array([np.interp(b, grid_a, rows[q]) for b, q in zip(a.ravel(), i.ravel())]).reshape(a.shape)
        return at(j) * (1 - k) + at(j + 1) * k
    return neck


def bare(m):
    """The donor's skin without its neck and shoulders, which the lowered yoke uncovers; the rest stays closed."""
    c = m.p[m.t].mean(1)
    return m.keep(~((c[:, 1] > -11) & (np.abs(c[:, 0]) < 15.5)))
