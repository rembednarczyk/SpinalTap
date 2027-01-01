"""Laced work boots (ADR-0132 E8s): a cleated sole with a heel, a toe cap, a laced shaft and a ribbed cuff over it.

Metres. `foot`: (x, z) of the ankle; every height is over the floor. The nets go round from the heel, over the outside, the toe
and the inside back to the heel.
"""
import numpy as np

import sheets
from sheets import flat, lay, line

AROUND = 21
BACK, FRONT = .058, -.176          # the sole's ends against the ankle
SOLE = .031
# height, half width, back, front (against the ankle): the leather from the welt to the cuff
UPPER = ((.029, .0500, .053, -.169), (.040, .0515, .054, -.171), (.054, .0505, .053, -.168), (.068, .0480, .052, -.155), (.081, .0445, .051, -.126),
         (.093, .0415, .050, -.092), (.106, .0395, .049, -.069), (.124, .0385, .049, -.057), (.148, .0395, .049, -.052), (.178, .0410, .050, -.052))
CUFF = ((.170, .0430, .052, -.054), (.176, .0445, .0535, -.056), (.196, .0445, .0535, -.056), (.222, .0435, .0525, -.053), (.238, .037, .045, -.043))
BROWN, DARK, CAP, SEAM, LACE, SOLE_TOP, SOLE_LOW, RIB, RIB_DARK, TAB = '#50443f', '#3e3432', '#5f514c', '#1c1718', '#c4bfb0', '#8a8274', '#6f685c', '#4a4344', '#2f2a2c', '#e8702a'


def outline(half, back, front, long):
    """One loop: `long` 1 for a foot's outline (a narrow heel and waist, a wide ball), 0 for a shaft's oval."""
    a = np.linspace(0, 2 * np.pi, AROUND)
    mid, deep = (back + front) / 2, (back - front) / 2
    z = mid + deep * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (.86 + .1 * (1 - long))
    foot = np.interp(z, [-.180, -.150, -.105, -.055, -.005, .035, .060], [.90, .97, 1.0, .93, .84, .82, .80])
    side = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** (.80 + .2 * (1 - long))
    lean = np.interp(z, [-.17, -.08, .06], [.010, .002, 0]) * long  # the toe turns out a little, the inside stays straight
    return np.stack([half * side * (long * foot + 1 - long) + lean, z], 1)


def net(rows, foot, sign, longs):
    out = []
    for (y, half, back, front), long in zip(rows, longs):
        q = outline(half, back, front, long)
        out.append(np.stack([foot[0] + sign * q[:, 0], np.full(len(q), y), foot[1] + q[:, 1]], 1))
    return np.array(out)


def leather(a, b, s, t):
    """`s`: 0 heel, .5 toe; `t` from the welt up. Painted by height so that the laces and the cap stay where the net has them."""
    y = np.interp(t, SHARE, [r[0] for r in UPPER])
    im = flat(a, BROWN)
    d = np.abs(s - .5)                                  # 0 over the toe and the tongue, .5 at the heel
    lay(im, (d > .33) & (y < .075 + .02 * np.cos((d - .5) * 9)), DARK)                       # the counter round the heel
    im[np.abs(y - (.075 + .02 * np.cos((d - .5) * 9))) * (d > .33) + (d <= .33) < .0011] = sheets.rgb(SEAM)
    lay(im, (d > .463) & (y > .07), DARK)                # the strap up the back
    lay(im, (np.abs(d - .463) < .0035) & (y > .07), SEAM)
    lay(im, (d > .474) & (y > .118) & (y < .164), TAB)
    cap = np.maximum(d - CAP_END - .10 * (y - .05).clip(0), (y - .079) * 1.2)                                    # the toe cap, its seam seen from the side
    lay(im, cap < 0, CAP)
    lay(im, np.abs(cap) < .0036, SEAM)
    lay(im, (np.abs(y - .0335) < .0012), SEAM)
    wide = np.interp(y, [.06, .085, .12, .18], [.075, .090, .108, .112])
    lay(im, (d < wide) & (y > .076), DARK)                                                    # the tongue
    lay(im, (np.abs(d - wide - .004) < .004) & (y > .074), SEAM)
    lay(im, (np.abs(d - wide - .052) < .0032) & (y > .080), '#302827')
    vamp = np.interp(d, [.13, .17, .24, .30, .335], [.098, .086, .066, .050, .034])            # one line from the laces down to the waist of the sole
    lay(im, (np.abs(y - vamp) < .0016) & (d > .13) & (d < .335) & (cap > 0), SEAM)
    lay(im, np.hypot((d - .118) / .050, (y - .0555 - .06 * (d - .118)) / .0042) < 1, '#6b5c56')  # a dull shine on the cap
    lay(im, (np.abs(y - .1655) < .001), SEAM)
    rows = np.linspace(.082, .163, 7)
    for lo, hi in zip(rows[:-1], rows[1:]):
        k = (y - lo) / (hi - lo)
        for way in (1, -1):
            where = way * (2 * k - 1) * (wide + .004)
            lay(im, (k >= 0) & (k < 1) & (np.abs((s - .5) - where) < .0095), '#6b665c')
            lay(im, (k >= 0) & (k < 1) & (np.abs((s - .5) - where) < .0070), LACE)
        lay(im, (np.abs(y - lo - .25 * (d - wide)) < .0030) & (d > wide - .004) & (d < wide + .038), SEAM)
        lay(im, (np.abs(y - lo - .25 * (d - wide)) < .0019) & (d > wide - .004) & (d < wide + .034), LACE)  # the lace round the hooks, for a look from the side
    return im


def ribs(a, b, s, t):
    im = flat(a, RIB)
    lay(im, (s * 52) % 1 < .42, RIB_DARK)
    lay(im, t > .93, RIB_DARK)
    return im


def rim(a, b, s, t):
    """The sole's side: a light band over the cleats, the heel apart from the front."""
    im = flat(a, SOLE_TOP)
    d = np.abs(s - .5)
    lay(im, t > .52, SOLE_LOW)
    lay(im, (t > .60) & ((s * 46) % 1 < .30), SEAM)
    lay(im, (np.abs(d - .335) < .030) & (t > .55), SEAM)
    lay(im, t < .10, SEAM)
    return im


def tread(a, b, s, t):
    """The sole from below, along it from the heel (0) to the toe (1)."""
    im = flat(a, '#4d4844')
    z = t
    edge = np.abs(s - .5) * 2
    lay(im, (edge > .52) & ((z * 15) % 1 < .30), '#26221f')
    lay(im, (np.abs(edge - .52) < .05), '#26221f')
    lay(im, (edge < .46) & (((z * 11 + np.abs(s - .5) * 5) % 1) < .34), '#26221f')
    lay(im, (z > .33) & (z < .43), '#322d2a')
    lay(im, (np.abs(z - .33) < .012) | (np.abs(z - .43) < .012), '#1d1a18')
    return im


SHARE = None
CAP_END = .185  # the cap's seam: share of the way round from the toe


def boot(foot, sign, other=None):
    """The sheets of one boot; `sign` -1 for the left one (at -x); `other`: the pair whose pictures it shares."""
    global SHARE
    longs = np.interp([r[0] for r in UPPER], [.05, .11], [1, 0])
    upper = net(UPPER, foot, sign, longs)
    length = np.linalg.norm(np.diff(upper, axis=0), axis=2).mean(1)
    SHARE = np.concatenate([[0], np.cumsum(length)]) / length.sum()
    cuff = net(CUFF, foot, sign, [0] * len(CUFF))
    welt, floor = (SOLE, .0530, BACK, FRONT), (.0, .0515, BACK - .001, FRONT + .008)
    side = net(((SOLE + .001, .0500, BACK - .004, FRONT + .006), welt, (.017, .0540, BACK + .001, FRONT - .001), floor), foot, sign, [1] * 4)
    lift = np.interp(side[-1, :, 2] - foot[1], [-.180, -.150, -.08, -.045, -.040, -.012, -.008, .06], [.007, .001, 0, 0, .009, .009, 0, 0])
    side[-1, :, 1] = lift
    half = (AROUND + 1) // 2
    sole = np.stack([side[-1, :half], (side[-1, :half] + side[-1, ::-1][:half]) / 2, side[-1, ::-1][:half]], 1)
    out = []
    for name, p, paint, dense in (('cholewka', upper, leather, 1.0), ('sciagacz', cuff, ribs, .6), ('podeszwa', side, rim, .8), ('bieznik', sole, tread, .7)):
        out.append(sheets.Sheet(p, paint, name, dense, same=None if other is None else other[len(out)]))
    return out
