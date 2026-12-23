"""Hair of combed locks (ADR-0132 E3b): a cap close to the scalp and tapering locks that follow the comb.

The cap wears a drawing of long calm strands traced along the comb, and the skin round it the same drawing
(`hairpaint.py`), so neither the cap's edge nor a gap between two locks shows. The locks give the outline and the layers:
one starts as a point sunk in the hair behind the hairline and ends in a point over the next lock's root. Three cuts for
the choice on one sheet, the card's `warianty_na_arkusz`: A combed back, B cropped and thin on top, C parted on his left.
"""
import numpy as np
from scipy.spatial import cKDTree

import hairpaint
from headmesh import Piece, curve, grid, pick, resample, spread, unit
from headmesh import smoothstep as ss

CENTRE = np.array([0, 11.2, -1.2])
EDGE = 66.0  # degrees of `lam` the hair reaches at each side
ACROSS_U = np.array([-1, -.35, .4, 1])  # points across a lock
SHAVED = .6  # cm of bare skin round the module and its plates


def ragged(lam, seed):
    """The hairline is no ruled line: degrees it steps back and forth, another on each side, none in the middle."""
    at = np.arange(-72, 73, 6.0)
    step = np.array([spread(seed, k, 91) for k in range(len(at))])
    return 3.2 * np.interp(lam, at, step) * ss(4, 16, np.abs(lam))


class Scalp:
    """The skull under the hair: its radius in every direction, the hairline and what the hair goes round."""
    centre = CENTRE

    def __init__(self, sculpt, front, back):
        x = sculpt.x[::4, ::4].reshape(-1, 3)
        x = x[x[:, 1] > .5]
        d = x - CENTRE
        self.r = np.linalg.norm(d, axis=1)
        self.tree = cKDTree(d / self.r[:, None])
        self.front, self.back = front, back
        m = sculpt.g['modul']
        plate = np.array(m['plytka_skron_zy']).mean(0)
        self.round = {1: (((m['srodek'][2], m['srodek'][1]), m['promien'] + SHAVED), (tuple(plate), 1.75 + SHAVED)),
                      -1: (((sculpt.g['malzowina']['srodek'][2] + .1, 10.5), 2.45),)}
        side = np.linspace(0, 1, 40)[:, None]
        lam = np.linspace(-EDGE, EDGE, 160)
        f, b = np.column_stack([lam, front(lam)]), np.column_stack([lam, back(lam)])
        ring = np.concatenate([f, f[-1] + (b[-1] - f[-1]) * side, b[::-1], b[0] + (f[0] - b[0]) * side])
        self.line = resample(self.push(self.at(ring[:, 0], ring[:, 1])), 1400)
        self.line_tree = cKDTree(self.line)

    @staticmethod
    def up(p):
        return unit(np.asarray(p, float) - CENTRE)

    def on(self, p, off=0.0):
        """Points laid on the scalp, `off` cm above it."""
        d = unit(np.asarray(p, float) - CENTRE)
        far, i = self.tree.query(d, k=6)
        w = 1 / (far + 1e-4)
        r = (self.r[i] * w).sum(-1) / w.sum(-1)
        return CENTRE + d * (r + off)[..., None]

    def at(self, lam, psi, off=0.0):
        lam, psi = np.radians(lam), np.radians(psi)
        return self.on(CENTRE + np.stack([np.sin(lam), np.cos(lam) * np.sin(psi), np.cos(lam) * np.cos(psi)], -1), off)

    @staticmethod
    def angles(p):
        d = unit(p - CENTRE)
        psi = np.degrees(np.arctan2(d[..., 1], d[..., 2]))
        return np.degrees(np.arcsin(d[..., 0].clip(-1, 1))), np.where(psi < -90, psi + 360, psi)

    def behind(self, p):
        """1 behind the temples and round the ear, where the edge is trimmed: the skin's picture is too coarse there for single hairs."""
        p = np.asarray(p)
        ((z, y), r), = self.round[-1]
        ear = ss(r + .75, r + .25, np.hypot(p[..., 2] - z, p[..., 1] - y)) * (p[..., 0] < -4)
        return np.maximum(ss(1.8, -.4, p[..., 2]), ear)

    def blocked(self, p):
        out = np.zeros(p.shape[:-1], bool)
        for sg, rounds in self.round.items():
            for (z, y), r in rounds:
                out |= (p[..., 0] * sg > 4) & (np.hypot(p[..., 2] - z, p[..., 1] - y) < r)
        return out

    def push(self, p):
        """Points moved aside from the module, its plate and the ear, along the scalp."""
        p = np.array(p, float)
        for _ in range(3):
            for sg, rounds in self.round.items():
                for (z, y), r in rounds:
                    d = np.stack([p[..., 2] - z, p[..., 1] - y], -1)
                    k = np.linalg.norm(d, axis=-1)
                    near = (p[..., 0] * sg > 4) & (k < r)
                    if near.any():
                        p[near, 2] = z + d[near, 0] / k[near] * r
                        p[near, 1] = y + d[near, 1] / k[near] * r
                        p[near] = self.on(p[near])
        return p

    def depth(self, p):
        """(cm from the hairline, positive under the hair; place along it in cm)."""
        far, i = self.line_tree.query(p)
        lam, psi = self.angles(p)
        inside = (np.abs(lam) < EDGE) & (psi > self.front(lam)) & (psi < self.back(lam)) & ~self.blocked(p)
        return np.where(inside, far, -far), i * np.linalg.norm(self.line[1] - self.line[0])


# --- the cuts: the comb's direction, the hair's thickness, rows of locks
def mix(a, b, w):
    return a * (1 - w)[..., None] + b * w[..., None]


def comb_back(d):
    """A: from the brow back and 20 degrees to his left; at the sides back and down behind the ear, at the back down."""
    side = np.stack([0 * d[..., 0], -.42 - 2.2 * ss(.10, -.40, d[..., 2]) * ss(.55, .10, d[..., 1]), 0 * d[..., 0] - 1], -1)
    top = np.broadcast_to([-.36, 0., -1.], d.shape)
    down = np.stack([-.06 * np.sign(d[..., 0]) * ss(.1, .5, np.abs(d[..., 0])), 0 * d[..., 0] - 1, 0 * d[..., 0] - .1], -1)
    return mix(mix(top, side, ss(.42, .80, np.abs(d[..., 0]))), down, ss(-.35, -.9, d[..., 2]))


def comb_short(d):
    """B: cropped; the top lies back, the sides fall steeply."""
    side = np.stack([0 * d[..., 0], 0 * d[..., 0] - .9, 0 * d[..., 0] - .8], -1)
    top = np.broadcast_to([.12, 0., -1.], d.shape)
    down = np.broadcast_to([0., -1., -.1], d.shape)
    return mix(mix(top, side, ss(.40, .72, np.abs(d[..., 0]))), down, ss(-.25, -.8, d[..., 2]))


PART_X = -.42  # C: the parting, as the share of the direction to his left


def comb_parted(d):
    """C: from a parting on his left the long top crosses to his right and lies back; the left side goes down."""
    top = np.broadcast_to([.95, 0., -.62], d.shape)
    right = np.broadcast_to([.10, -.75, -.85], d.shape)
    left = np.broadcast_to([-.35, -.70, -.85], d.shape)
    down = np.broadcast_to([.10, -1., -.15], d.shape)
    f = mix(top, right, ss(.45, .85, d[..., 0]))
    f = np.where((d[..., 0] < PART_X)[..., None], left, f)
    return mix(f, down, ss(-.35, -.88, d[..., 2]))


CUTS = {
    # thickness (top, side), rings of a lock,
    # rows of (degrees behind the hairline, degrees between, length cm, width, lift cm)
    'A': {'comb': comb_back, 'thick': (.45, .36), 'psi': 'cel', 'ridge': .13, 'bare': 0, 'steps': 7,
          'rows': ((7, 1.0, 11.5, 1.0, .18), (24, 1.0, 11.0, 1.15, .18), (54, 1.05, 10.5, 1.15, .15), (90, 1.05, 9.5, 1.1, .12), (124, 1.1, 7.5, 1.05, .09))},
    'B': {'comb': comb_short, 'thick': (.22, .24), 'psi': 'cel', 'ridge': .08, 'bare': 1, 'steps': 5,
          'rows': ((0, .62, 5.6, 1.5, .20), (18, .62, 6.0, 1.6, .18), (42, .62, 6.4, 1.6, .16), (68, .62, 6.4, 1.6, .14), (92, .62, 6.0, 1.6, .12), (116, .62, 5.4, 1.6, .10))},
    'C': {'comb': comb_parted, 'thick': (.95, .40), 'psi': 'proba', 'ridge': .24, 'bare': 0, 'steps': 7,
          'rows': ((0, 1.05, 11.0, 1.1, .34), (26, 1.05, 11.0, 1.2, .26), (58, 1.05, 10.0, 1.2, .18), (92, 1.05, 9.0, 1.1, .13), (124, 1.1, 7.0, 1.05, .09))},
}
# Loose tips over the brow: points [x, y, cm off the skin], width; at most four (the card's `zasady`).
LOOSE = {
    'A': (),
    'B': (),
    'C': (([(-2.3, 20.6, .9), (-.6, 20.2, 1.2), (1.6, 18.9, .8), (3.0, 17.3, .15)], 1.15), ([(-1.6, 20.7, .9), (.6, 20.4, 1.2), (2.8, 19.2, .8), (4.3, 17.6, .12)], .95),
          ([(-2.6, 20.4, .8), (-1.7, 19.8, 1.0), (-.4, 18.8, .6), (.4, 17.8, .1)], .45)),
}


class Hair:
    def __init__(self, sculpt, cut):
        g = sculpt.g
        self.g, self.cut, self.name = g, CUTS[cut], cut
        line, lam = g['linia_wlosow'], g['linia_wlosow']['lam']
        lift = 5.0 if cut == 'B' else 0.0  # B bares the brow up to y = 20.5
        front = lambda a: np.interp(np.abs(a), lam, line['psi_' + self.cut['psi']]) + lift * ss(34, 12, np.abs(a))
        back = lambda a: np.interp(np.abs(a), [0, 20, 40, 55, 64, 70], [232, 232, 226, 216, 196, 176])
        self.seed = ord(cut)
        # on the module's side the line turns back over its plate and the housing
        self.scalp = Scalp(sculpt, lambda a: front(a) + ragged(a, self.seed) + 34 * ss(35, 58, a), lambda a: back(a) + ragged(a, self.seed + 1))

    def thick(self, p):
        """Cm of hair over the scalp: full a few cm behind the hairline."""
        depth, _ = self.scalp.depth(self.scalp.on(p))
        top, side = self.cut['thick']
        d = unit(p - CENTRE)
        full = top + (side - top) * ss(.40, .80, np.abs(d[..., 0]))
        return .05 + full * ss(-.2, 3.6, depth) * (1 - .35 * ss(-.55, -.95, d[..., 2]))

    def comb(self, p, lean):
        """The comb's way along the scalp at a point, turned by `lean` radians."""
        d = unit(p - CENTRE)
        f = self.cut['comb'](d)
        burn = ss(.45, .20, d[..., 1]) * ss(-.02, .22, d[..., 2])  # before the ear the hair hangs down
        f = mix(f, np.broadcast_to([0., -1., -.25], d.shape), burn)
        f = unit(f - d * (f * d).sum(-1, keepdims=True))
        return f * np.cos(lean) + np.cross(d, f) * np.sin(lean)

    def path(self, root, length, lean, bend, end):
        """The line of a lock from its root; it goes round the module and stops just past the nape's hairline."""
        step, p, out = .25, self.scalp.on(root), []
        for i in range(int(length / step) + 1):
            if self.scalp.blocked(p):
                p = self.scalp.push(p[None])[0]
            out.append(p)
            if i > 6 and self.scalp.depth(p[None])[0][0] < -.15 - .75 * end:
                break
            t = i * step / length
            p = self.scalp.on(p + self.comb(p, lean + bend * (t - .4)) * step)
        return np.array(out)

    def lock(self, path, width, lift, ridge, tone, off=None):
        """One lock along `path`: `off` gives its height over the scalp for loose tips."""
        steps = self.cut['steps']
        c = resample(path, steps + 1)
        t = np.linspace(0, 1, steps + 1)
        if off is None:
            base = self.thick(c)
            off = (base + lift) * ss(-.04, .26, t) + lift * .4 * t
            off[0], off[-1] = -.10, off[-1] - lift * .6  # the root starts under the skin: a tip in the air is a dot of ink
        w = width / 2 * (.18 + .82 * ss(-.05, .30, t)) * (1 - ss(.50, 1.04, t) ** 1.2)
        d = unit(c - CENTRE)
        side = unit(np.cross(np.gradient(c, axis=0), d))
        rise = np.array([-.24, 1.0, .75, -.24]) * [1, ridge, ridge, 1]
        p = self.scalp.on(c[:, None] + side[:, None] * (w[:, None] * ACROSS_U)[..., None], 0) if len(c) else c
        up = unit(p - CENTRE)
        p = p + up * (off[:, None] + rise * np.minimum(1, w / .3)[:, None])[..., None]
        tip = p[-1].mean(0)
        p = np.concatenate([p[:-1].reshape(-1, 3), tip[None]])
        n = 4 * steps
        tri = np.concatenate([grid(steps, 4), [[n - 4 + i, n - 3 + i, n] for i in range(3)]])
        uv = hairpaint.lock_uv(tone, np.append(np.tile(ACROSS_U, steps), 0), np.append(np.repeat(t[:-1], 4), 1))
        piece = Piece('pasmo', 'wlosy', p, tri, uv, out=CENTRE)
        # half the skull's own round: the plates of light follow the head and the locks only break their edge
        piece.n = unit(.3 * piece.n + .75 * unit(p - CENTRE))
        return piece

    def tone(self, p, *key):
        """The tile of `hairpaint.locks`: mostly the two middle greys, silver now and then, more at the temples."""
        side, h = ss(.45, .8, abs(unit(p - CENTRE)[0])), pick(self.seed, *key)
        silver, light = .07 + .12 * side, .42 + .20 * side
        return 3 if h < silver else 2 if h < light else 1 if h < .90 else 0

    def locks(self):
        out, w0 = [], np.array(self.g['wlosy']['kosmyki_deg'], float)
        back0 = np.array(self.g['wlosy']['cofniecie_cm'])
        for r, (behind, gap, length, wide, lift) in enumerate(self.cut['rows']):
            w = np.roll(w0 if r % 2 == 0 else w0[::-1], 4 * r)
            if gap < 1:  # more and narrower locks: the pattern goes on
                w = np.concatenate([w, w])[:int(round(len(w) / gap))]
            w = w * 2 * EDGE / w.sum()
            at = np.cumsum(w) - w / 2 - EDGE
            for i, (lam, deg) in enumerate(zip(at, w)):
                h = lambda k: spread(self.seed, r, i, k)
                psi = self.scalp.front(lam) + behind + 5 * h(1) + (2.5 + 6 * back0[i % len(back0)] if r == 0 else 0)
                if psi > self.scalp.back(lam) - 9:
                    continue
                root = self.scalp.at(lam, psi)
                if self.scalp.blocked(root):
                    root = self.scalp.push(root[None])[0]
                d = unit(root - CENTRE)
                if root[1] < 16.2 and root[2] > -3:
                    continue  # the temple and the sideburn are drawn on the skin and the cap
                if self.cut['bare'] and self.crown(root) > .3 and d[2] > -.15:
                    continue  # thin on top: only the pen strokes on the skin
                side = ss(.45, .85, abs(d[0]))
                path = self.path(root, length * (1 - .30 * side) * (1 + .22 * h(2)), .20 * h(3), .50 * h(4), pick(self.seed, r, i, 7))
                if len(path) < 6:
                    continue
                cm = np.radians(deg) * 9.6 * wide * (1 - .25 * side)
                out.append(self.lock(path, max(cm, .55), lift * (1 + .35 * h(5)), self.cut['ridge'] * (.7 + .3 * abs(h(6))) * min(1, cm / 1.4), self.tone(root, r, i)))
        for k, (pts, width) in enumerate(LOOSE[self.name]):
            q = curve(pts, 8)
            c = np.array([self.over_brow(x, y) for x, y, _ in q])
            out.append(self.lock(c, width, 0, .10, 1 + k % 2, resample(q[:, 2:], self.cut['steps'] + 1)[:, 0]))
        return out

    def over_brow(self, x, y):
        """The point of the forehead seen from the front at (x, y)."""
        z = 9.0
        for _ in range(12):
            q = self.scalp.on(np.array([x, y, z]))
            z += q[2] - z if abs(q[1] - y) < .5 else (q[2] - z) * .5
        return self.scalp.on(np.array([x, y, z]))

    def cap(self, rows=14, cols=21):
        """The shell under the locks. Its edge dives under the skin, which wears the same drawing."""
        s = np.linspace(-1, 1, cols)
        lam = EDGE * np.sign(s) * np.abs(s) ** .9
        first, last = self.scalp.front(lam) + 1, self.scalp.back(lam) - 1
        t = np.linspace(0, 1, rows)[:, None]
        p = self.scalp.push(self.scalp.at(np.broadcast_to(lam, (rows, cols)).ravel(), (first + (last - first) * t).ravel()))
        depth = self.scalp.depth(p)[0] + .5 * self.scalp.behind(p)
        low = (.10 + self.thick(p) * (.3 if self.cut['bare'] else .72)) * ss(.7, 2.2, depth) - .10 * ss(1.4, .8, depth)
        tri = grid(rows, cols)
        if self.cut['bare']:  # short hair is a shell too, but only round the bare crown
            tri = tri[~((self.crown(p) > .25) | (p[:, 2] > -2.5))[tri].any(1)]
        return Piece('czepiec', 'wlosy', p + unit(p - CENTRE) * low[:, None], tri, hairpaint.cap_uv(*self.scalp.angles(p)), unit(p - CENTRE))

    @staticmethod
    def crown(p):
        """1 on the thin top of the cropped cut, 0 at the sides and the back."""
        d = unit(p - CENTRE)
        return ss(.42, .70, d[..., 1]) * ss(-.80, -.45, d[..., 2])

    def pieces(self):
        return [self.cap()] + self.locks()
