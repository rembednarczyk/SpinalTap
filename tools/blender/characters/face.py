"""The face's sparse mesh over the sculpt (ADR-0132 E3b): feature points in (u, v), Delaunay, the shapes of a blink and
the vowels, the eyeballs, the inside of the mouth and the left ear."""
import numpy as np
from scipy.spatial import Delaunay

from headmesh import Piece, curve, grid, spread, unit
from headmesh import smoothstep as ss

# The face's share of the skin's picture: the front gets more room than the back of the head.
ACROSS = ([0, .27, .73, 1.], [0, .11, .77, .88])
UPWARD = ([0, .20, .40, .84, 1.], [1, .94, .80, .07, 0])
LID = 11  # points of a lid
LIP = 15  # points of a lip
# (jaw's turn in degrees, corners out, lips ahead, lower lip down) of the visemes
VOWELS = {'a': (9.5, -.07, 0, 0), 'i': (2.2, .07, 0, .10), 'u': (2.6, -.24, .30, 0), 'e': (4.6, .03, 0, .06), 'o': (6.0, -.18, .22, 0)}
SHAPES = ('blink', *VOWELS)


def lids(c, sg):
    """Heights of the upper and lower lid over the eye's middle; c from -1 at the nose to 1 at the temple.

    An old lid (the card's `wiek_60`): the outer half hangs, 0.40 -> 0.32, and the left eye is narrower as on the trial.
    """
    q = np.clip(1 - c ** 2, 0, 1)
    high = (.40 if sg > 0 else .36) - .08 * ss(0, .7, c)
    return high * q ** .55 * (1 - .10 * c) - .07 * c, -.34 * q ** .7 * (1 + .18 * c) - .07 * c


def lip_line(c, smirk):
    """The line between the lips over the mouth's height; c from his left corner to his right one, which is higher."""
    return -.036 * np.cos(np.pi * c) - .03 + smirk * ss(.35, 1., c) - .08 * ss(-.5, -1, c)


class Face:
    def __init__(self, sculpt, atlas):
        self.s, self.g, self.atlas = sculpt, sculpt.g, atlas
        (self.ex, self.ey), self.ew = self.g['oko']['srodek'], self.g['oko']['pol_szerokosci']
        self.my, self.mw = self.g['usta']['y'], self.g['usta']['pol_szerokosci']
        self.uv = self._points()
        self.t = self._triangles()
        self.p = sculpt.at(self.uv)
        # under the collar the neck narrows, so nothing comes through the shirt's back
        self.p[:, [0, 2]] += (np.array([0, -2.0]) - self.p[:, [0, 2]]) * .5 * ss(-7.8, -10.5, self.p[:, 1])[:, None]
        self.n = unit(sculpt.at(self.uv, sculpt.n))

    # --- points
    def _add(self, p, apart):
        """Points farther than `apart` cm from every one already there."""
        for q in np.atleast_2d(p):
            if self._pts and apart:
                d = (np.array(self._pts) - q) * self.s.scale
                if np.hypot(d[:, 0], d[:, 1]).min() < apart:
                    continue
            self._pts.append(tuple(q))

    def _ring(self, points):
        start = len(self._pts)
        self._add(points, 0)
        return np.arange(start, len(self._pts))

    def _eye(self, sg):
        c = np.cos(np.linspace(np.pi, 0, LID))
        up, low = lids(c, sg)
        rings = []
        for above, below, wide in ((0, 0, 1), (.20, .16, 1.09), (.52, .42, 1.28)):
            x = self.ex + self.ew * wide * c
            top = np.stack([x, self.ey + up + above * np.clip(1.15 - c ** 2 * .6, 0, 1)], 1)
            under = np.stack([x[1:-1], self.ey + low[1:-1] - below], 1)
            rings.append(self._ring(self.s.front(np.concatenate([top, under]) * [sg, 1])))
        return rings

    def _mouth(self):
        c = np.linspace(-1, 1, LIP)
        x, y = self.mw * c, self.my + lip_line(c, .34)
        w = .002 + .004 * np.sqrt(np.clip(1 - c ** 2, 0, 1))
        ring = self._ring(self.s.front(np.concatenate([np.stack([x, y + w], 1), np.stack([x, y - w], 1)[1:-1]])))
        round_ = np.sqrt(np.clip(1.12 - c ** 2, 0, 1))
        for g in (.33, .72, 1.15):
            self._add(self.s.front(np.concatenate([np.stack([x, y + g * round_], 1), np.stack([x, y - g * round_], 1)])), .20)
        return ring[:LIP], np.concatenate([ring[:1], ring[LIP:], ring[LIP - 1:LIP]])

    def _points(self):
        self._pts = []
        self.eyes = {sg: self._eye(sg) for sg in (1, -1)}
        self.lips = self._mouth()
        # the picture's scale changes along these lines (paint.ACROSS, UPWARD): with points on them no triangle bends it
        for v in np.linspace(.06, .98, 42):
            self._add([[ACROSS[0][1], v], [ACROSS[0][2], v]], .9)
        for u in np.linspace(0, 1, 47):
            self._add([[u, v] for v in UPWARD[0][1:-1]], .9)
        both = lambda xs, y, apart: self._add(self.s.front(np.array([(sg * x, y) for x in xs for sg in (1, -1)])), apart)
        for y in np.arange(6.7, 13.4, .36):
            both((0, .42, .78, 1.12, 1.45, 1.78, 2.1), y, .26)
        for y in np.arange(12.6, 15.2, .45):
            both(np.arange(0, 6, .62), y, .40)
        for y in np.arange(.2, 12.6, .62):
            both(np.arange(0, 6.2, .66), y, .45)
        for y in np.arange(15, 20, .95):
            both(np.arange(0, 6.2, 1.0), y, .75)
        # the jaw's edge, the sides, the neck and the skull: straight in (u, v)
        high = self.s.x[:, len(self.s.us) // 2, 1]
        v = lambda y: float(np.interp(y, high, self.s.vs))
        for a in np.linspace(.0, .5, 17):
            for y in (-.45, .1, .6):
                self._add([[.5 - a, v(y)], [.5 + a, v(y)]], .45)
        rows = np.concatenate([np.linspace(0, v(-.4), 12), np.linspace(v(.6), v(20), 22), np.linspace(v(20.5), 1, 6)])
        for r in rows:
            for a in np.linspace(0, .5, 20):
                self._add([[.5 - a, r], [.5 + a, r]], .95 if r < v(14) else 2.0)
        for r in rows:
            self._add([[0, r], [1, r]], .05)
        return np.array(self._pts)

    def _triangles(self):
        t = Delaunay(self.uv * self.s.scale).simplices
        a = self.uv[t]
        area = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 2, 0] - a[:, 0, 0]) * (a[:, 1, 1] - a[:, 0, 1])
        t = t[np.abs(area) > 1e-9]
        holes = [self.eyes[1][0], self.eyes[-1][0], np.unique(np.concatenate(self.lips))]
        return t[~np.any([np.isin(t, h).all(1) for h in holes], axis=0)]

    # --- shapes
    def shape(self, name):
        return self._blink() if name == 'blink' else self._vowel(*VOWELS[name])

    def _blink(self):
        out, ball = self.p.copy(), self.g['oko']['kula_powiek']
        c = np.cos(np.linspace(np.pi, 0, LID))
        for sg in (1, -1):
            up, low = lids(c, sg)
            # the edge comes down to the lower lid; the band above it, which carries the lash line, folds to half its
            # height, so the closed eye is a thin line; the fold under the brow gives a little and the brow stays
            for ring, down in ((0, lambda y: low - up + .015), (1, lambda y: self.ey + low + .11 - y), (2, lambda y: (low - up) * .18)):
                i = self.eyes[sg][ring][:LID]
                q = self.p[i].copy()
                q[:, 1] += down(q[:, 1])
                if ring < 2:
                    r2 = (np.abs(q[:, 0]) - self.ex) ** 2 + (q[:, 1] - self.ey) ** 2
                    q[:, 2] = np.maximum(q[:, 2], ball['srodek_z'] + np.sqrt(np.maximum((ball['promien'] + .02) ** 2 - r2, .6)))
                out[i] = q
        return out

    def _vowel(self, turn, wide, ahead, lower):
        """The jaw turned about its joint, the lips narrowed and pushed; the upper lip and the corners stay whole."""
        x, y, z = self.p.T
        c = np.clip(x / self.mw, -1, 1)
        under = y - self.my - lip_line(c, .34)
        round_ = np.sqrt(np.clip(1 - (x / self.mw) ** 2, 0, 1))
        w = ss(.10, -.9, under) * ss(-1., 4.5, z)
        w = np.where((np.abs(x) < self.mw * .98) & (under < 0) & (z > 5), np.maximum(w, .25 + .75 * round_), w)
        upper, low = self.lips
        w[low[1:-1]] = .15 + .85 * round_[low[1:-1]]
        w[upper] = 0
        w *= ss(-3.5, -1.0, y)
        t = np.radians(turn)
        dy, dz = y - 9.0, z
        out = self.p.copy()
        out[:, 1] += w * (dy * np.cos(t) - dz * np.sin(t) - dy - lower * round_)
        out[:, 2] += w * (dy * np.sin(t) * .6 + dz * np.cos(t) - dz)
        near = np.exp(-((y - self.my) / 1.6) ** 2) * (z > 4) * ss(4.6, 2.2, np.abs(x))
        out[:, 0] *= 1 + wide * near
        out[:, 2] += ahead * near * ss(2.6, .6, np.abs(x))
        return out

    # --- pieces
    def skin(self):
        piece = Piece('twarz', 'skora', self.p, self.t, self.atlas.face(self.uv), self.n, 'skin')
        piece.morphs = {k: self.shape(k) for k in SHAPES}
        return piece

    def eyeballs(self):
        """Two shells behind the lids; a blink draws them back, or the sparse lid would cut them."""
        o, out = self.g['oko']['galka'], []
        r, back = o['promien'], o['cofniecie_przy_mrugnieciu_cm']
        x, y = np.meshgrid(np.linspace(-1.72, 1.36, 11), np.linspace(-.8, .8, 7))
        z = np.sqrt(np.maximum(r * r - x ** 2 - y ** 2, .05))
        for sg in (-1, 1):
            p = np.stack([sg * self.ex + x.ravel(), self.ey + y.ravel(), o['srodek_z'] + z.ravel()], 1)
            n = unit(p - [sg * self.ex, self.ey, o['srodek_z']])
            piece = Piece('oko', 'detal', p, grid(7, 11), self.atlas.eye(x.ravel(), y.ravel()), n)
            piece.morphs['blink'] = p - [0, 0, back]
            out.append(piece)
        return out

    def inside(self):
        """The dark of the mouth, which opens with the jaw, and the upper teeth."""
        x = np.linspace(-2.2, 2.2, 9)
        y = self.my + lip_line(x / self.mw, .34)
        flat = np.tile([0., 0., 1.], (36, 1))

        def rows(open_, wide, ahead):
            hang = ((.5, 0), (-.1, -.2), (-1.3 * open_ - .3, -.8), (-2.4 * open_ - .5, -1.))
            return np.concatenate([np.stack([x * (1 + wide), y + dy, 8.72 - .20 * x ** 2 + dz + ahead * .5], 1) for dy, dz in hang])
        dark = Piece('jama', 'detal', rows(0, 0, 0), grid(4, 9), self.atlas.flat('jama'), flat)
        for k, (turn, wide, ahead, _) in VOWELS.items():
            dark.morphs[k] = rows(turn / 9.5, min(wide, 0), ahead)
        teeth = np.concatenate([np.stack([x * .80, self.my + dy + 0 * x, 8.86 - .20 * x ** 2], 1) for dy in (.5, -.52)])
        return [dark, Piece('zeby', 'detal', teeth, grid(2, 9), self.atlas.flat('zeby'), flat[:18])]


def ear(g, atlas):
    """The left ear: a rim over a hollow, so its two plates of shadow show from the front too; 13 points round.

    Rings go from the skull behind the ear over the rim into the bowl; the front third of the rim sinks in the cheek,
    where the tragus covers the bowl's edge.
    """
    e = g['malzowina']
    k, turn, (x0, y0, z0) = e['skala'], np.radians(e['odchylenie_deg']), e['srodek']
    o = curve(e['obrys_zy'], 3, True)
    o = o[np.linspace(0, len(o), 16, endpoint=False).astype(int)]
    lobe = o[:, 1] < -2.0
    o[lobe, 1] -= .4 * (-2.0 - o[lobe, 1]) / 1.2
    mid = np.array([-.25, .1])
    #  (size, height off the head): the back, the rim's edge, its top, the groove, the inner ridge, the bowl's wall and floor
    rings = ((.62, -.55), (.98, -.05), (1.0, .40), (.90, .55), (.76, .16), (.62, .30), (.44, -.18), (.0, -.34))
    pts = []
    for size, h in rings[:-1]:
        zy = mid + (o - mid) * size
        front = ss(.25, .75, zy[:, 0]) * ss(-2.1, -1.4, zy[:, 1])
        height = h * (1 - front) + min(h, .10) * front
        height = np.where(o[:, 1] < -1.9, np.minimum(height, .22 if h > 0 else h), height)  # the lobe is flat
        pts.append(np.column_stack([height, zy[:, 1], zy[:, 0]]))
    pts.append(np.array([[rings[-1][1], mid[1] - .1, mid[0] + .25]]))
    p = np.concatenate(pts)
    uv = atlas.ear(p[:, 2], p[:, 1])
    m, n = len(rings) - 1, len(o)
    t = np.concatenate([grid(m, n, True), [[(m - 1) * n + i, (m - 1) * n + (i + 1) % n, m * n] for i in range(n)]])
    # the tragus: a small flap from the cheek over the bowl's front
    trag = np.array([[.05, .55, 1.15], [.42, .30, .62], [.40, -.25, .55], [.05, -.65, 1.05]])
    base = len(p)
    p, uv = np.concatenate([p, trag]), np.concatenate([uv, atlas.ear(trag[:, 2] * 0 + 1.6, trag[:, 1])])
    t = np.concatenate([t, [[base, base + 1, base + 2], [base, base + 2, base + 3]]])
    q = p * k
    back = q[:, 2] - 1.15 * k
    place = np.stack([q[:, 0] * np.cos(turn) - back * np.sin(turn), q[:, 1] + y0, q[:, 0] * np.sin(turn) + back * np.cos(turn) + 1.15 * k + z0 - .16 * q[:, 1]], 1)
    place[:, 0] = x0 - place[:, 0]
    piece = Piece('ucho', 'skora', place, t, uv, out=(0, y0, z0 - 1))
    piece.n[-4:] = unit([-.8, 0, .6])
    piece.face_out()
    return piece


def stubble(count):
    """(x, y, length, lean, grey?) of the beard's strokes, the same in every build."""
    for i in range(count * 3):
        yield 5.6 * spread(i, 1), 3.05 + 3.25 * spread(i, 2), .185 + .055 * spread(i, 3), .05 * spread(i, 4), spread(i, 5) < .2
