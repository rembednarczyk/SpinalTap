"""A stand collar round an open neck (ADR-0132 E8s): a smooth band of even cloth with a turned edge, open in front, level behind, a finger's room from the neck.

Angles go round the neck's axis from the front (0) over her left side (90) to the back (180); metres.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator

import sheets
from kneepads import hit
from sheets import flat, lay

OPEN = 37  # where it ends in front, degrees each side
# angle: how far from the axis the band stands on the cloth, and its upper edge's height and distance
FOOT = {0: .080, 37: .0790, 60: .0765, 90: .0740, 120: .0700, 150: .0660, 180: .0645}
TOP = {0: 1.318, 37: 1.3190, 47: 1.3285, 62: 1.3335, 100: 1.3310, 125: 1.3245, 150: 1.3165, 180: 1.3135}
LEAN = {0: .072, 37: .0725, 60: .0705, 90: .0690, 120: .0660, 150: .0635, 180: .0625}
THICK = .0032
LIP = .0075  # the edge on the cloth stands out so far from the foot
LOWEST = 1.2820  # behind the cloth falls away under the band
CLOTH, INSIDE, EDGE, SEAM = '#2f2a38', '#221e29', '#191620', '#484255'


def at(table, angle):
    a = np.abs((np.asarray(angle, float) + 180) % 360 - 180)
    return PchipInterpolator(list(table), list(table.values()))(a)


def way(angle):
    a = np.radians(angle)
    return np.stack([-np.sin(a), 0 * a, -np.cos(a)], -1)


def paint(a, b, s, t):
    im = flat(a, CLOTH)
    lay(im, t > .56, INSIDE)
    lay(im, np.abs(t - .50) < .055, EDGE)
    lay(im, np.abs(t - .385) < .012, SEAM)
    lay(im, (t < .56) & (np.minimum(s, 1 - s) < .010), EDGE)
    return im


def ground(axis, turn, r, p, t):
    """The cloth's height at angles and distances from the axis; the highest of several distances, a gap filled from its neighbours."""
    w = way(turn)
    down = np.array([[1.45 - hit(np.array([axis[0], 1.45, axis[1]]) + v * k, np.array([0, -1., 0]), p, t) for v, k in zip(w, row)] for row in np.atleast_2d(r)])
    y = np.where(np.isfinite(down) & (down > 1.2), down, 0).max(0)
    good = y > 0
    return np.interp(np.arange(len(y)), np.nonzero(good)[0], y[good])


def collar(axis, *cloths):
    """The band's sheet on a jacket's cloth, each (points, triangles): as it is drawn and as it was before its triangles were made fewer; `axis`: (x, z) of the neck.

    Its edge lies on the cloth, over the highest of it: run into it, it was cut in teeth along the cloth's triangles."""
    turn = np.concatenate([[OPEN, OPEN + 1.5], np.linspace(OPEN + 10, 152, 9), [163, 169, 174, 180]])
    turn = np.concatenate([turn, 360 - turn[-2::-1]])
    out, foot, top, lean = way(turn), at(FOOT, turn), at(TOP, turn), at(LEAN, turn)
    base = np.max([ground(axis, turn, np.stack([foot + k for k in (.001, .003, .005, LIP)]), p, t) for p, t in cloths], 0)
    base = np.pad(base, 1, 'edge')
    base = np.maximum(np.convolve(base, (.25, .5, .25), 'valid'), base[1:-1]) + .0015
    base = np.minimum(np.maximum(base, LOWEST), top - .010)
    rows = []
    for r, y in ((foot + LIP, base), (foot + LIP - .0015, base + .0040), (foot * .4 + lean * .6, (base + top) / 2), (lean + .0004, top - .0016), (lean - THICK * .5, top), (lean - THICK, top - .0016), (lean - THICK, (base + top) / 2 - .002),
                 (foot - THICK - .002, base - .010)):
        rows.append(np.stack([axis[0] + out[:, 0] * r, y, axis[1] + out[:, 2] * r], 1))
    return sheets.Sheet(np.array(rows), paint, 'stojka', .62)


def inside(angle, y):
    """How far from the axis the band's inner face is: skin stays nearer."""
    return at(LEAN, angle) - THICK - .0015
