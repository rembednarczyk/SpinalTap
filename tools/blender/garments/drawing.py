"""The drawing on the clothes (ADR-0132 pkt 10, E6): lines of panels, seams, folds and rivets on six views, thrown onto the cloth.

A garment's card says them under `rysunek`: `{"widok", "rodzaj", "punkty": [[across, level], …]}`. Across: 0 the figure's middle, ±1 the shoulder's
joint (over the belt) or the leg's axis (under it), ±2 the elbow, + his left as one looks at him from the front. Level: 0 the ankle, 1 the knee, 2 the hip's
joint, 3 the belt, 4 the armpit, 5 the shoulder's joint, so the drawing fits any card's body. `"oba": true` draws the line on both sides of the middle, `"sila"` (1) is how
strong it is and `"szer"` (1) how wide.

A view holds one number a pixel, the detail: 1 is the role's own colour, less is a line or a fold's shadow, more its lit edge. Every texel of the cloth takes the
views that see it with the weight `max(0, n · d) ** 4`, and only where nothing of the garment stands in front.
"""
import numpy as np
from PIL import Image, ImageDraw

import raster

PX = 2000  # pixels a metre of a view: half a millimetre each
HALF, MIDDLE = 1.0, .95  # metres: half a view's side and the height of its middle (the cube of ADR-0132 pkt 2)
LEAST, MOST = .6, 1.4  # the detail's limits
BEHIND = .008  # metres under the nearest cloth at which a texel still counts as seen
VIEWS = {'przod': (0, 0), 'lewy': (90, 0), 'tyl': (180, 0), 'prawy': (270, 0), 'gora': (0, 90), 'dol': (0, -90)}  # (turn, tilt) of `raster.axes`
# a kind of line: (mm wide, detail) of its core, of the lit edge beside it, and the stitches' (mm aside, mm wide, detail), or None
KINDS = {'szew': ((1.8, .66), (1.4, 1.10), (4.0, 1.3, .80)), 'panel': ((1.8, .70), (1.4, 1.12), None), 'zagniecenie': ((7.0, .80), (4.5, 1.13), None), 'kant': ((2.2, 1.16), (3.0, .92), None)}
RIVET = (3.4, .62), (2.4, 1.35)  # mm: a rivet's rim and its head


def scale_of(who):
    """place(across, level) -> metres (x, y) on the body of `who`."""
    at = who.s.at
    y = [at['Foot'][1], at['LowerLeg'][1], at['UpperLeg'][1], who.belt, at['UpperArm'][1] - .085, at['UpperArm'][1], at['UpperArm'][1] + .10]
    leg = np.abs([at['Foot'][0], at['LowerLeg'][0], at['UpperLeg'][0]])
    shoulder, elbow = abs(at['UpperArm'][0]), abs(at['LowerArm'][0])

    def place(q):
        a, level = np.asarray(q, float).T
        side = np.sign(a)
        low = np.abs(a) * np.interp(level, [0, 1, 2], leg)
        high = np.interp(np.abs(a), [0, 1, 2, 3], [0, shoulder, elbow, 2 * elbow - shoulder])
        return np.column_stack([-side * np.where(level < 3, low, high), np.interp(level, range(len(y)), y)])
    return place


def dense(q, step=.004):
    """The line through the points as a smooth one, a point every `step` metres."""
    q = np.asarray(q, float)
    if len(q) > 2:  # Catmull-Rom
        e = np.concatenate([[2 * q[0] - q[1]], q, [2 * q[-1] - q[-2]]])
        u = np.linspace(0, 1, 16, endpoint=False)[:, None]
        q = np.concatenate([.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3) for a, b, c, d in zip(e, e[1:], e[2:], e[3:])] + [q[-1:]])
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
    at = np.linspace(0, s[-1], max(int(s[-1] / step), 2))
    return np.column_stack([np.interp(at, s, q[:, i]) for i in range(q.shape[1])])


class Views:
    """The six pictures of one garment's drawing on one body, and what the garment itself hides in them."""

    def __init__(self, who, garment, made):
        self.place, self.lines = scale_of(who), garment.get('rysunek', ())
        at = np.cumsum([0] + [len(e.p) for e in made])
        self.p, self.t = np.concatenate([e.p for e in made]), np.concatenate([e.t + o for e, o in zip(made, at)])

    def picture(self, view):
        """(the detail's pixels, metres of depth of the nearest cloth a pixel of 2 mm) of a view, or None where nothing is drawn."""
        lines = [x for x in self.lines if x['widok'] == view]
        if not lines:
            return None
        size = int(2 * HALF * PX)
        im = Image.new('F', (size, size), 1.0)
        for line in lines:
            q = self.place(line['punkty'])
            for flip in ((1, -1) if line.get('oba') else (1,)):
                self.stroke(ImageDraw.Draw(im), view, q * [flip, 1], line, flip)
        turn, tilt = VIEWS[view]
        front, share = raster.shot(self.p, self.t, turn, (0, MIDDLE, 0), HALF, (1000, 1000), tilt)
        toward = raster.axes(turn, tilt)[2]
        depth = np.where(front < 0, -9, ((self.p @ toward)[self.t[front]] * share).sum(-1))
        return np.asarray(im), depth

    def stroke(self, draw, view, q, line, flip):
        right, up, _ = raster.axes(*VIEWS[view])
        flat = np.column_stack([q, np.zeros(len(q))])  # x, y of the figure; from the side `across` is the depth
        if view in ('lewy', 'prawy'):
            flat = flat[:, [2, 1, 0]]
        px = lambda x: np.column_stack([HALF + (x - [0, MIDDLE, 0]) @ right, HALF - (x - [0, MIDDLE, 0]) @ up]) * PX
        if line['rodzaj'] == 'nit':
            for wide, detail in RIVET:
                for x, y in px(flat):
                    r = wide * PX / 1000
                    draw.ellipse([x - r, y - r, x + r, y + r], fill=detail)
            return
        core, lit, stitch = KINDS[line['rodzaj']]
        core, lit = ((wide * line.get('szer', 1), 1 + (detail - 1) * line.get('sila', 1)) for wide, detail in (core, lit))
        way = px(dense(flat))
        along = np.linspace(0, 1, len(way))
        step = np.gradient(way, axis=0)
        aside = np.column_stack([step[:, 1], -step[:, 0]]) / (np.linalg.norm(step, axis=1, keepdims=True) + 1e-9) * flip
        thin = np.sin(np.pi * np.clip(along * .96 + .02, 0, 1)) ** .7 if line['rodzaj'] == 'zagniecenie' else np.ones(len(way))
        mm = PX / 1000

        def drawn(off, wide, detail, keep=None):
            for i in range(len(way) - 1):
                if keep is None or keep[i]:
                    a, b = way[i] + aside[i] * off * thin[i] * mm, way[i + 1] + aside[i + 1] * off * thin[i + 1] * mm
                    r = max(wide * thin[i] * mm, 1)
                    draw.line([*a, *b], fill=detail, width=int(round(r)))
                    draw.ellipse([b[0] - r / 2, b[1] - r / 2, b[0] + r / 2, b[1] + r / 2], fill=detail)
        drawn((core[0] + lit[0]) / 2, *lit)
        drawn(0, *core)
        if stitch:
            drawn(-stitch[0], stitch[1], stitch[2], np.arange(len(way)) % 2 == 0)

    def detail(self, p, n):
        """The detail at the points `p` with the normals `n`."""
        total, out = np.zeros(len(p)), np.zeros(len(p))
        n = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
        for view, (turn, tilt) in VIEWS.items():
            right, up, toward = raster.axes(turn, tilt)
            w = np.maximum(0, n @ toward) ** 4
            made = self.picture(view)
            on = np.flatnonzero(w > 1e-4)
            x, y = HALF + (p[on] - [0, MIDDLE, 0]) @ right, HALF - (p[on] - [0, MIDDLE, 0]) @ up
            if made is None:
                total[on] += w[on]
                out[on] += w[on]
                continue
            im, depth = made
            pick = lambda a, k: a[np.clip(y * k, 0, len(a) - 1).astype(int), np.clip(x * k, 0, len(a) - 1).astype(int)]
            seen = (p[on] @ toward) > pick(depth, 500) - BEHIND
            total[on] += w[on] * seen
            out[on] += w[on] * seen * pick(im, PX)
        return np.where(total > 1e-4, out / np.maximum(total, 1e-4), 1).clip(LEAST, MOST)
