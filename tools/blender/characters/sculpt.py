"""The sculpted head of a card (ADR-0132 pkt 11, E3b): 17 sections splined into a dense net, then the features.

`Sculpt(card['glowa'])` holds the points `x`, the smoothed normals `n` (what gives clean plates of shadow on a sparse
mesh) and the way back from a drawing in centimetres, seen from the front or from a side, to the net's (u, v).
"""
import numpy as np
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline, LinearNDInterpolator, NearestNDInterpolator

from headmesh import smoothstep as ss
from headmesh import unit

COLS, ROWS = 720, 900
SMOOTH = 3.0  # cells of the net the normals are smoothed over
# The card's `wiek_60` gives these two in words: the hollow of the cheek and the jowl at the jaw's edge, cm.
HOLLOW, JOWL = .50, .34
APART = .45  # cm of height between two sections


def bump(x, y, cx, cy, rx, ry):
    return np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)


def smax(a, b, k):
    """The larger of two heights with a rounded seam `k` wide."""
    h = (.5 + .5 * (a - b) / k).clip(0, 1)
    return b + (a - b) * h + k * h * (1 - h)


def eyes(a, y, z, g):
    f, o = g['pola_wysokosci'], g['oko']
    brow, socket = f['luk_brwiowy'], f['oczodol']
    ridge = brow['y'] + .30 * ss(.6, 3, a) - .55 * ss(3.6, 5.6, a)
    z = z + brow['wysokosc'] * np.exp(-((y - ridge) / .62) ** 2) * ss(.2, 1.2, a) * ss(6.1, 4.4, a)
    z = z - socket['glebokosc'] * bump(a, y, *socket['srodek'], 1.25, .62) - .25 * bump(a, y, 1.55, 12.0, .55, .9)
    (ex, ey), r, cz = o['srodek'], o['kula_powiek']['promien'], o['kula_powiek']['srodek_z']
    d2 = (a - ex) ** 2 + (y - ey) ** 2
    d = np.sqrt(d2)
    ball = np.where(d < r * .95, cz + np.sqrt(np.maximum(r * r - d2, 1e-6)), cz + r * .312 - (d - r * .95) * 6)
    z = smax(z, ball, .20)
    # the bag under the eye and its lower edge
    return z + .13 * bump(a, y, 3.1, 10.45, 1.3, .32) - .13 * bump(a, y, 3.2, 9.95, 1.4, .22)


def cheeks(a, y, z, g):
    f = g['pola_wysokosci']
    bone, hollow, jowl = f['kosc_policzkowa'], f['zapadniety_policzek'], f['obwisly_kat_ust']
    z = z + bone['wysokosc'] * bump(a, y, *bone['srodek'], 1.3, .75) - HOLLOW * bump(a, y, *hollow['srodek'], 1.1, 1.5)
    # the jowl hangs before the jaw's edge and breaks its line, with a dent in front of it
    z = z + JOWL * bump(a, y, jowl['srodek'][0], jowl['srodek'][1] - .5, .9, 1.1) - .16 * bump(a, y, 2.75, 1.7, .5, 1.0)
    fold = np.array(f['bruzda_nosowo_wargowa_yx'])
    xf = np.interp(y, fold[:, 0], fold[:, 1])
    w = ss(3.2, 4.6, y) * ss(8.6, 7.4, y)
    return z + w * (.26 * ss(-.15, .55, a - xf) * ss(2.4, .6, a - xf)) - w * .10 * np.exp(-((a - xf + .12) / .22) ** 2)


def mouth(a, y, z, g):
    m = g['usta']['y']
    z = z + .34 * bump(a, y, 0, 5.75, 2.0, 1.0) + .40 * bump(a, y, .35, 5.15, 1.55, .42) + .46 * bump(a, y, 0, 4.05, 1.35, .46)
    z = z - .34 * bump(a, y, 0, 2.95, 1.7, .42) + .48 * bump(a, y, .35, 1.35, 1.35, .85)
    return z - .22 * np.exp(-((y - m) / .16) ** 2) * ss(2.6, 1.9, a) - .25 * bump(a, y, 2.45, 4.65, .35, .4) - .08 * bump(a, y, 0, 6.2, .28, .7)


def nose(a, y, z, g):
    f = g['pola_wysokosci']
    ridge = np.array(f['grzbiet_nosa_yz'])[::-1]
    width = np.array(f['nos_pol_szerokosci_yx'])
    zr = nd.gaussian_filter1d(np.interp(y, ridge[:, 0], ridge[:, 1]), 1.0, axis=0)
    flat = np.interp(y, [6.9, 7.5, 8.2, 9.2, 10.5, 12.5], [.55, .62, .52, .33, .36, .42])
    wide = np.interp(y, width[:, 0], width[:, 1])
    on = ss(6.8, 7.0, y) * ss(13.6, 12.6, y)
    p = 1 - ss(0, 1, ((a - flat) / (wide - flat)).clip(0, 1))
    z = z + (np.maximum(np.where(on > 0, z * (1 - p) + zr * p, z), z) - z) * on
    d = ((a - 1.28) / .62) ** 2 + ((y - 7.75) / .66) ** 2  # the wing
    return smax(z, np.where(d < 1, 9.05 + 1.35 * np.sqrt(np.maximum(1 - d, 1e-6)), 0), .14)


def neck(a, y, z, g):
    f = g['pola_wysokosci']
    line = np.array(f['miesien_szyi']['yx'])
    xs, k = np.interp(y, line[:, 0], line[:, 1]), ss(-1.6, -3.5, y)
    muscle = f['miesien_szyi']['wysokosc'] * np.exp(-((a - xs) / .75) ** 2) - .35 * np.exp(-((a - xs + 1.35) / .7) ** 2)
    z = z + k * muscle * ss(-3, -.5, z) + f['jablko_adama']['wysokosc'] * bump(a, y, 0, f['jablko_adama']['y'], .75, 1.0) * ss(-3, 0, z)
    # the two folds of an old throat, from the chin to the Adam's apple
    return z + .16 * bump(a, y, .9, -2.6, .28, 1.7) * ss(0, 2, z)


class View:
    """Points of a drawing (cm, two axes) to (u, v): linear inside the seen part, the nearest outside it."""

    def __init__(self, at, uv):
        self.linear, self.near = LinearNDInterpolator(at, uv), NearestNDInterpolator(at, uv)

    def __call__(self, p):
        p = np.asarray(p, float)
        out = self.linear(p)
        lost = np.isnan(out[:, 0])
        if lost.any():
            out[lost] = self.near(p[lost])
        return out


def blurred(x, cells):
    # the first and the last column are one line, so the last is left out and put back
    soft = [nd.gaussian_filter(x[:, :-1, k], cells, mode=('nearest', 'wrap')) for k in range(3)]
    return np.stack([np.concatenate([s, s[:, :1]], 1) for s in soft], -1)


class Sculpt:
    def __init__(self, g):
        self.g = g
        self.x, self.us, self.vs = self._net(np.array(g['przekroje']['punkty'], float))
        self.x = self._ease_jaw(self.x)
        soft = blurred(self.x, SMOOTH)
        turn = np.roll(soft[:, :-1], -1, 1) - np.roll(soft[:, :-1], 1, 1)  # the first and the last column are one line
        n = unit(np.cross(np.concatenate([turn, turn[:, :1]], 1), np.gradient(soft, axis=0)))
        self.n = n if n[ROWS // 2, COLS // 2, 2] > 0 else -n
        across = np.linalg.norm(np.diff(self.x, axis=1), axis=2)[ROWS // 3:ROWS * 2 // 3].sum(1).mean()
        self.scale = (across, np.linalg.norm(np.diff(self.x, axis=0), axis=2).sum(0).mean())
        uv = np.stack(np.meshgrid(self.us, self.vs), -1)[::3, ::3]
        x, n = self.x[::3, ::3], self.n[::3, ::3]
        ahead = (n[..., 2] > .12) & (x[..., 2] > 1.5) & (x[..., 1] < 21)
        self.front = View(x[ahead][:, :2], uv[ahead])
        self.side = {}
        for sg in (-1, 1):
            m = (n[..., 0] * sg > .25) & (x[..., 0] * sg > 2.6) & (x[..., 1] < 22)
            self.side[sg] = View(x[m][:, [2, 1]], uv[m])

    def _net(self, half):
        # behind the jaw's corner two of the card's sections pass each other, which folds the net: the lower gives way
        for i in range(len(half) - 2, 3, -1):
            half[i, :, 1] = np.minimum(half[i, :, 1], half[i + 1, :, 1] - APART)
        left = half[:, :0:-1] * [-1, 1, 1]
        left[:, 0, 0] = 0
        rows = np.concatenate([left, half], 1)
        step = np.linalg.norm(np.diff(rows, axis=1), axis=2)[3:14].mean(0)
        u = np.concatenate([[0], np.cumsum(step)])
        step = np.linalg.norm(np.diff(rows, axis=0), axis=2)[:, 2:-2].mean(1) + .25
        v = np.concatenate([[0], np.cumsum(step)])
        us, vs = np.linspace(0, 1, COLS), np.linspace(0, 1, ROWS)
        ring = np.concatenate([rows[:, :-1], rows[:, :1]], 1)
        x = CubicSpline(v / v[-1], CubicSpline(u / u[-1], ring, axis=1, bc_type='periodic')(us), axis=0)(vs)
        a, y, z = np.abs(x[..., 0]), x[..., 1], x[..., 2]
        ahead = ss(1.0, 3.0, z) * ss(-.3, .5, y) * ss(18, 16, y)
        shaped = z
        for op in (eyes, cheeks, mouth, nose):
            shaped = op(a, y, shaped, self.g)
        x[..., 2] = neck(a, y, z + (shaped - z) * ahead, self.g)
        return x, us, vs

    @staticmethod
    def _ease_jaw(x):
        """Behind the jaw's corner the sections lie almost on one another and the net folds: a black tick of ink there."""
        a, y, z = np.abs(x[..., 0]), x[..., 1], x[..., 2]
        k = ss(3.6, 4.8, a) * ss(-1.5, .8, y) * ss(6.0, 4.4, y) * ss(3.4, 1.2, z)
        return x + (blurred(x, (22, 14)) - x) * nd.gaussian_filter(k, 6)[..., None]

    def at(self, uv, field=None):
        """The point (or the normal, with `field=self.n`) at (u, v)."""
        f = self.x if field is None else field
        c = [np.asarray(uv)[:, 1] * (ROWS - 1), np.asarray(uv)[:, 0] * (COLS - 1)]
        return np.stack([nd.map_coordinates(f[..., k], c, order=1, mode='nearest') for k in range(3)], -1)
