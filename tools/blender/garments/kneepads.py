"""Hard knee pads on two straps (ADR-0132 E8s): a soft frame, a plate over it, and the straps lying on the trouser leg.

`Leg` asks the trousers themselves how far their cloth lies from the leg's bone, so the pads fit whatever trousers are under them.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator

import sheets
from sheets import flat, lay, rounded

TOP, LOW = .574, .400               # the frame's ends over the floor
SPREAD = 66                         # degrees the frame goes round the knee on each side
STRAP = .026
LOW_STRAP = ((SPREAD - 8, LOW + .030), (120, .432), (180, .426), (240, .432), (360 - SPREAD + 8, LOW + .030))  # (angle, height) behind the calf
FRAME, FRAME_DARK, PLATE, PLATE_LIGHT, PLATE_DARK, LINE, METAL, SCRATCH = '#34333a', '#26252b', '#7a797f', '#8c8c94', '#5f5e65', '#1c1b20', '#8b898d', '#8e8c91'
HIGH = TOP - LOW
WIDE = .150
ROUND = .032, .024                 # the frame's corners, below and above


class Leg:
    def __init__(self, axis, sign, p, t):
        self.axis, self.sign, self.p, self.t = axis, sign, p, t

    def on(self, angle, y):
        """(points on the cloth, way out from the bone) at angles from the front towards the outside, in degrees."""
        angle, y = np.broadcast_arrays(np.asarray(angle, float), np.asarray(y, float))
        shape, a, y = angle.shape, np.radians(angle.ravel()), y.ravel()
        cx, cz = self.axis(y)
        way = np.stack([self.sign * np.sin(a), np.zeros(len(a)), -np.cos(a)], 1)
        start = np.stack([self.sign * cx, y, cz], 1) + way * .3
        far = np.full(len(a), np.inf)
        for k in range(len(a)):
            far[k] = hit(start[k], -way[k], self.p, self.t)
        far[~np.isfinite(far)] = .24
        return (start - way * far[:, None]).reshape(*shape, 3), way.reshape(*shape, 3)


def hit(o, d, p, t):
    """How far along `d` from `o` the first triangle is."""
    a, b, c = p[t[:, 0]], p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    q = np.cross(d, c)
    det = (b * q).sum(1)
    det = np.where(np.abs(det) < 1e-14, 1e-14, det)
    s = o - a
    u = (s * q).sum(1) / det
    r = np.cross(s, b)
    v = (r @ d) / det
    far = (c * r).sum(1) / det
    good = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (far > 0) & (far < .3)
    return far[good].min() if good.any() else np.inf


def frame(a, b, s, t):
    im = flat(a, FRAME)
    x, y = (s - .5) * WIDE, t * HIGH
    d = rounded(x, y, (-WIDE / 2, 0, WIDE / 2, HIGH), .022)
    lay(im, d < .004, FRAME_DARK)
    lay(im, np.abs(d - .0055) < .0007, LINE)
    lay(im, (np.abs(y - .012) < .0008) | (np.abs(y - HIGH + .012) < .0008), LINE)
    return im


def plate(a, b, s, t):
    """The hard plate: a raised panel at the top, a rib across the middle, four rivets."""
    x, y = (s - .5) * .100, t * .140
    im = flat(a, PLATE)
    edge = np.minimum(np.minimum(s, 1 - s) * .100, np.minimum(t, 1 - t) * .140)
    lay(im, edge < .0075, PLATE_DARK)
    lay(im, np.abs(edge - .0080) < .0007, LINE)
    top = rounded(x, y, (-.032, .014, .032, .043), .008)
    lay(im, top > 0, PLATE_LIGHT)
    lay(im, np.abs(top) < .0007, LINE)
    lay(im, (y > .086) & (edge > .0085), PLATE_DARK)
    lay(im, (np.abs(y - .086 - 1.2 * x * x) < .0009) & (edge > .008), LINE)
    lay(im, (np.abs(y - .058 + .10 * x) < .0016) & (x > -.028) & (x < .010), PLATE_LIGHT)
    lay(im, (np.abs(y - .066 + .10 * x) < .0010) & (x > -.010) & (x < .026), SCRATCH)
    for rx, ry in ((-.034, .078), (.034, .078), (-.024, .108), (.024, .108)):
        r = np.hypot(x - rx, y - ry)
        lay(im, r < .0036, LINE)
        lay(im, r < .0024, METAL)
    return im


def webbing(a, b, s, t):
    im = flat(a, FRAME)
    lay(im, (t < .10) | (t > .90), FRAME_DARK)
    lay(im, (np.abs(t - .2) < .035) | (np.abs(t - .8) < .035), '#47464e')
    return im


def buckle(a, b, s, t):
    im = flat(a, '#55555d')
    lay(im, (np.abs(s - .5) < .16) & (np.abs(t - .5) < .27), LINE)
    lay(im, (np.abs(s - .5) < .06) & (np.abs(t - .5) < .30), METAL)
    return im


def rounding(y):
    """The frame's half width at a height as a share of its widest."""
    low, high = ((r - np.minimum(np.abs(y - end), r)) / r for r, end in zip(ROUND, (LOW, TOP)))
    return 1 - (ROUND[0] * (1 - np.sqrt(1 - low ** 2)) + ROUND[1] * (1 - np.sqrt(1 - high ** 2))) / (WIDE / 2)


def shell(leg, angles, heights, rise):
    """`angles`: one for each column, or a row of them for each height."""
    angles = np.broadcast_to(angles, (len(heights), np.shape(angles)[-1]))
    q, way = leg.on(angles, np.repeat(np.asarray(heights, float)[:, None], angles.shape[1], 1))
    # The frame is stiff: it does not follow the folds under it, only the roundness of the knee.
    far = ((q - leg_middle(leg, heights)[:, None]) * way).sum(2)
    far = np.maximum(far, np.median(far, 0)[None] * .97)
    for _ in range(3):
        far[1:-1] = (far[:-2] + far[1:-1] + far[2:]) / 3
    return leg_middle(leg, heights)[:, None] + way * (far + rise)[..., None]


def leg_middle(leg, y):
    cx, cz = leg.axis(np.asarray(y, float))
    return np.stack([leg.sign * cx, np.asarray(y, float), cz], 1)


def strap(leg, points, lift=.0045):
    """A band along (angle, height) points round the leg, over the cloth, `STRAP` wide."""
    q = np.array(points, float)
    a = np.linspace(q[0, 0], q[-1, 0], 17)
    y = PchipInterpolator(q[:, 0], q[:, 1])(a)
    rows = []
    for off in (-STRAP / 2, -STRAP / 2 + .001, STRAP / 2 - .001, STRAP / 2):
        p, way = leg.on(a, y - off)
        rows.append((p, way, lift if abs(off) < STRAP / 2 - 1e-9 else -.003))
    return np.array([p + way * r for p, way, r in rows])


def pad(leg, other=None):
    """The sheets of one leg's pad; angles grow towards the outside of the leg."""
    y = np.array([TOP, TOP - .004, TOP - .02, TOP - .05, TOP - .09, LOW + .035, LOW + .016, LOW + .005, LOW])
    a = np.linspace(-SPREAD, SPREAD, 11) * rounding(y)[:, None]
    rise = np.full((9, 11), .011)
    rise[[0, -1]] = -.004
    rise[:, [0, -1]] = -.008
    p = [sheets.Sheet(shell(leg, a, y, rise), frame, 'ramka')]
    # The plate: rounder below, its own stiff curve across; drawn on the front of the frame.
    v = np.array([0, .06, .18, .38, .60, .76, .88, .96, 1])
    ys = TOP - .018 - v * .140
    half = np.interp(v, [0, .06, .18, .38, .60, .76, .88, .96, 1], [.0205, .0310, .0415, .0445, .0440, .0410, .0350, .0260, .0140])
    mid = shell(leg, np.array([0.]), ys, np.zeros((9, 1)))[:, 0]
    dome = np.interp(v, [0, .06, .18, .38, .60, .76, .88, .96, 1], [.009, .0225, .0350, .0450, .0440, .0370, .0275, .0170, .008])
    u = np.linspace(-1, 1, 9)
    lift = np.interp(np.abs(u), [0, .5, .86, 1], [0, .0055, .0165, .0290])
    lift = lift + (dome[:, None] - .009) / .036 * np.interp(np.abs(u), [0, .5, .86, 1], [0, .0020, .0055, .0110])  # its sides stay on the frame
    lift = lift * (half / np.interp(v, [0, .06, .18, .38, .60, .76, .88, .96, 1], [.0330, .0430, .0480, .0490, .0485, .0455, .0390, .0285, .0150]))[:, None] ** 2  # a narrower row goes less far round the knee
    face = np.stack([mid[:, 0][:, None] + leg.sign * u * half[:, None], np.repeat(ys[:, None], 9, 1), mid[:, 2][:, None] - dome[:, None] + lift], 2)
    p.append(sheets.Sheet(face, plate, 'plyta'))
    # Round the back: up behind the thigh from the pad's upper corners, level behind the calf from the lower ones.
    p.append(sheets.Sheet(strap(leg, [(SPREAD - 8, TOP - .022), (100, .618), (132, .640), (180, .645), (228, .640), (260, .618), (360 - SPREAD + 8, TOP - .022)]), webbing, 'pasek gorny', .7))
    p.append(sheets.Sheet(strap(leg, LOW_STRAP), webbing, 'pasek dolny', .7))
    for at, y0 in ((84, .597), (100, .431)):
        q, way = leg.on(np.linspace(at - 9, at + 9, 4), np.full(4, y0))
        high = [-.017, -.016, .016, .017]
        lifts = [.002, .0125, .0125, .002]
        p.append(sheets.Sheet(np.array([q + way * r - np.array([0, h, 0]) for h, r in zip(high, lifts)]), buckle, 'klamra'))
    for k, s in enumerate(p):
        s.same = None if other is None else other[k]
    return p
