"""The work clothes brought to the body under them (ADR-0132; the user, 2 January: the clothes by the figure on the sheet in underwear).

The body's outline is the tables' (`wholebody.py`); here is how much room the cloth has over it. Only what has more comes nearer, as one smooth move by
height, so folds, pockets and knee plates keep their form and what lies on the cloth goes with it. Nothing gets wider and the body stays as it is.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree

from shape import soft
from wholebody import LEG, TRUNK, pressed, slice_at

# Height: millimetres of room at the outer side, the inner side, the front and the back of a trouser leg.
LEG_ROOM = {.26: (14, 11, 9, 17), .30: (7, 6, 6, 12), .34: (7, 6, 5, 9), .42: (5, 4, 6, 6), .50: (5, 4, 6, 6), .58: (4, 4, 5, 5), .66: (6, 3, 5, 7), .74: (6, 3, 5, 12), .79: (6, 5, 5, 12)}
# Height: the same at the side, the front and the back of the trunk, of the trousers and of the jacket over them.
HIP_ROOM = {.79: (6, 5, 12), .87: (6, 4, 10), .92: (5.5, 4, 6), .98: (6, 3, 5)}
JACKET_ROOM = {.93: (10, 10, 9), .98: (12, 11, 8.5), 1.04: (8, 11, 6.5), 1.10: (5.5, 10, 6), 1.16: (8, 7, 7), 1.20: (40, 7, 7), 1.25: (40, 12, 7)}
# Place along the arm from the middle: the room under, over, before and behind it, from the shoulder on; the shoulder's plate is on one side and stands higher.
ARM_ROOM = {.15: (12, 8, 10, 11), .20: (11, 8, 10, 11), .27: (11, 9, 10, 11), .33: (13, 11, 12, 12), .40: (13, 11, 12, 12), .52: (14, 13, 12, 12)}
PLATE = {.10: 2, .14: 6, .18: 6, .22: 0}
STEP = .01
EVEN = 2.5           # steps over which the cloth's own outline is evened: folds are left over it
CUFF = .245, .30     # under it the hem sits in the boot
CHEST = 1.17, 1.25   # over it the collar and the lapels stay
SHOULDER = .090, .150   # from here out the shoulder's top comes down, its seam is a sleeve from
ARMPIT = .140, .170
OVER = .001          # where the cloth of before lay this near the body or under it, as a deep seam does, it stays as it was
WIDE, TIMES, RISE = .022, 8, .010   # where the cloth would press the body it gives way: over so many metres round the place, so many times over, at most so far


def table(rows):
    f, at = PchipInterpolator(np.array(list(rows)), np.array(list(rows.values()), float) / 1000), list(rows)
    return lambda y: f(np.clip(y, at[0], at[-1]))


def outline(part, at, edges):
    """Of a cloth at every height: its edges, evened up and down."""
    rows = np.array([edges(slice_at(part.p, part.t, y)) for y in at])
    return gaussian_filter1d(rows, EVEN, axis=0, mode='nearest')


def moved(v, own, aim):
    """How far a place goes when the two edges do; past an edge as far as the edge."""
    share = ((v - own[:, 0]) / (own[:, 1] - own[:, 0])).clip(0, 1)
    go = aim - own
    return go[:, 0] * (1 - share) + go[:, 1] * share


def between(y, at, rows):
    return np.stack([np.interp(y, at, c) for c in rows.T], 1)


class Nearer:
    """The move of whatever lies on the trousers or on the jacket."""

    def __init__(self, trousers, jacket, body):
        legs, trunk = table({y: (m - w / 2, m + w / 2, f, b) for y, (m, w, f, b) in LEG.items()}), table(TRUNK)
        mirrored = lambda c: np.abs(c) * [1, 0] + c * [0, 1]
        self.low = np.arange(.24, .791, STEP)
        own = outline(trousers, self.low, lambda c: [*np.sort(mirrored(c)[:, 0])[[0, -1]], c[:, 1].min(), c[:, 1].max()])
        out, in_, ahead, behind = table(LEG_ROOM)(self.low).T
        a, b, f, k = legs(self.low).T
        self.leg = own, np.stack([np.maximum(own[:, 0], a - in_), np.minimum(own[:, 1], b + out), np.maximum(own[:, 2], f - ahead), np.minimum(own[:, 3], k + behind)], 1)
        self.hips, self.coat = (self._trunk(part, top, room, trunk) for part, top, room in ((trousers, (.79, .96), HIP_ROOM), (jacket, (.95, 1.25), JACKET_ROOM)))

        self.arms = [self._arm(jacket, side, body) for side in (-1, 1)]

    @staticmethod
    def _arm(jacket, side, body):
        """Under, over, before and behind an arm, by the place along it: the sleeve's own and where they go."""
        last = np.abs(jacket.p[jacket.p[:, 0] * side > 0, 0]).max() - .012
        at = np.arange(.15, last, STEP)
        turned = lambda p: np.stack([p[:, 1], side * p[:, 0], p[:, 2]], 1)
        rows = []
        for q, t in ((jacket.p, jacket.t), body):
            cuts = (slice_at(turned(q), t, x) for x in at)
            rows.append(np.array([[c[:, 0].min(), c[:, 0].max(), c[:, 1].min(), c[:, 1].max()] for c in (c[c[:, 0] > 1.17] for c in cuts)]))
        own, skin = (gaussian_filter1d(q, EVEN, axis=0, mode='nearest') for q in rows)
        room = table(ARM_ROOM)(at) + (side > 0) * table(PLATE)(at)[:, None]
        return at, own, np.stack([np.maximum(own[:, 0], skin[:, 0] - room[:, 0]), np.minimum(own[:, 1], skin[:, 1] + room[:, 1]), np.maximum(own[:, 2], skin[:, 2] - room[:, 2]), np.minimum(own[:, 3], skin[:, 3] + room[:, 3])], 1)

    def _trunk(self, part, span, room, body):
        at = np.arange(*span, STEP)
        edges = lambda c: [np.abs(c[:, 0]).max(), c[:, 1].min(), c[:, 1].max()]
        own = outline(part, at, lambda c: edges(c[np.abs(c[:, 0]) < .19]))
        side, ahead, behind = table(room)(at).T
        w, f, b = body(at).T
        return at, own, np.stack([np.minimum(own[:, 0], w + side), np.maximum(own[:, 1], f - ahead), np.minimum(own[:, 2], b + behind)], 1)

    def _on_trunk(self, p, rows):
        at, own, aim = rows
        o, a = between(p[:, 1], at, own), between(p[:, 1], at, aim)
        x = np.abs(p[:, 0])
        return np.stack([-(o[:, 0] - a[:, 0]) * (x / o[:, 0]).clip(0, 1), moved(p[:, 2], o[:, 1:], a[:, 1:])], 1)

    def __call__(self, p, over_coat):
        """Points moved; `over_coat`: 1 where the jacket carries them, 0 where the trousers do."""
        side, x, y = np.where(p[:, 0] < 0, -1., 1.), np.abs(p[:, 0]), p[:, 1]
        own, aim = (between(y, self.low, rows) for rows in self.leg)
        leg = np.stack([moved(x, own[:, :2], aim[:, :2]), moved(p[:, 2], own[:, 2:], aim[:, 2:])], 1) * soft(y, *CUFF)[:, None]
        k = soft(y, .745, .825)[:, None]
        go = leg * (1 - k) + self._on_trunk(p, self.hips) * k
        sleeve = soft(x, *ARMPIT) * soft(y, 1.10, 1.17)
        go += (self._on_trunk(p, self.coat) * ((1 - soft(y, *CHEST)) * (1 - sleeve))[:, None] - go) * np.broadcast_to(over_coat, len(p))[:, None]
        p = p + np.stack([side * go[:, 0], 0 * y, go[:, 1]], 1)
        for one, (at, own, aim) in zip((-1, 1), self.arms):
            k = np.flatnonzero((p[:, 0] * one > SHOULDER[0]) & (y > 1.10))
            o, a = between(x[k], at, own), between(x[k], at, aim)
            up, on = moved(p[k, 1], o[:, :2], a[:, :2]), np.broadcast_to(over_coat, len(p))[k]
            p[k, 1] += on * np.where(up < 0, np.maximum(sleeve[k], soft(x[k], *SHOULDER) * soft(y[k], 1.24, 1.29)), sleeve[k]) * up
            p[k, 2] += on * sleeve[k] * moved(p[k, 2], o[:, 2:], a[:, 2:])
        return p


def eased(figure, field, carried, over):
    """The cloth out again where it would press the body, with all that lies on it: a wide shallow rise. Where the body was `over` the cloth of before, nothing rises."""
    body, was = figure.plain[0], [part.p.copy() for part in carried]
    for _ in range(TIMES):
        much, way = pressed(body, figure, field)
        k = np.flatnonzero((much > .0001) & ~over)
        if not len(k):
            return
        for part, old in zip(carried, was):
            near = cKDTree(body[k]).query_ball_point(part.p, 2.5 * WIDE)
            for i in np.flatnonzero([len(q) > 0 for q in near]):
                q = k[near[i]]
                share = np.exp(-(np.linalg.norm(body[q] - part.p[i], axis=1) / WIDE) ** 2)
                most = (much[q] * share).argmax()
                part.p[i] -= way[q[most]] * much[q[most]] * share[most]
            go = part.p - old
            part.p = old + go * np.minimum(1, RISE / (np.linalg.norm(go, axis=1, keepdims=True) + 1e-9))


def closer(figure, field):
    trousers, jacket = figure.part('Bottoms'), figure.part('Tops')
    over = pressed(figure.plain[0], figure, field, np.inf)[0] > OVER
    nearer = Nearer(trousers, jacket, (figure.plain[0], figure.plain[3]))
    for key, coat in (('Bottoms', lambda y: 0 * y), ('Accessory_02', lambda y: 0 * y), ('Tops', lambda y: 0 * y + 1), ('Accessory_01', lambda y: soft(y, .945, .985))):
        part = figure.part(key)
        part.p = nearer(part.p, coat(part.p[:, 1]))
    eased(figure, field, [figure.part(k) for k in ('Bottoms', 'Accessory_02', 'Tops', 'Accessory_01')], over)
