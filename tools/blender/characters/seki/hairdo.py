"""The bob of the drawing's sheet 2 as locks over a cap (ADR-0132 E8s).

A lock is a strip that leaves the crown, follows the skull and hangs from its widest line; it ends in a point. Angles run round the
head from the middle of the face (0) over her left side (90) to the nape (180); every number is metres or degrees at rest.
"""
import numpy as np

import sheets
from model import Part, unit
from sheets import flat, lay

SIZE = 1024
MID, CROWN = np.array([0, 1.474, .016]), 1.602
WIDE, AHEAD, BEHIND = .1035, .1155, .1190    # the skull with hair on it: to the side, to the face, to the nape
BASE, DARK, DEEP, SHINE, SHINE_LOW = '#2a3247', '#1f2639', '#151a29', '#6c8aa6', '#46597a'
ROWS, COLS = 9, 4


def noise(k, seed=0):
    x = np.sin((np.asarray(k, float) + 1) * 127.1 + seed * 311.7) * 43758.5453
    return x - np.floor(x)


def out(angle):
    """How far the hair's widest line lies from the middle, and the way there (x, z)."""
    a = np.radians(angle)
    x, z = -np.sin(a), -np.cos(a)
    deep = np.where(z < 0, AHEAD, BEHIND)
    return 1 / np.sqrt((x / WIDE) ** 2 + (z / deep) ** 2), x, z


def path(angle, end, lift=0., flick=0., rows=ROWS, start=.03, tuck=0., full=0.):
    """A strip's middle line: from the crown over the skull, then down to the height `end`. (points, way out)"""
    r, x, z = out(angle)
    high = CROWN - MID[1]
    down = max(MID[1] - end, -.03)
    arc = 1.45 * high
    s = np.linspace(start * arc, arc + down, rows)
    y, far = np.empty(rows), np.empty(rows)
    for i, v in enumerate(s):
        if v < arc:
            k = v / arc * np.pi / 2
            y[i], far[i] = MID[1] + high * np.cos(k) ** .92, r * np.sin(k) ** .86
        else:
            y[i], far[i] = MID[1] - (v - arc), r
    low = np.clip((MID[1] - y) / max(MID[1] - end, .02), 0, 1)
    far = far + full * low - tuck * low ** 1.6 + flick * low ** 5 + lift * np.sin(np.pi / 2 * np.clip(s / arc, 0, 1))
    p = np.stack([MID[0] + x * far, y, MID[2] + z * far], 1)
    way = unit(np.stack([x * far / r ** 2, np.maximum(y - MID[1], 0) / high ** 2 * 1.0, z * far / r ** 2], 1))
    return p, way


def lock(angle, wide, end, lift, flick=0., point=.35, lean=0., tuck=0., start=.03, bulge=.0035, full=0., seed=0):
    """`wide`: metres across at its widest; `point`: the share of its length that narrows to the tip; `lean`: degrees the tip drifts;
    `bulge`: how thick the tip is, so that it is no line seen from its edge."""
    mid, way = path(angle, end, lift, flick, start=start, tuck=tuck, full=full)
    t = np.linspace(0, 1, ROWS)
    if lean:
        for i in range(ROWS):
            q, w = path(angle + lean * t[i] ** 2, end, lift, flick, start=start, tuck=tuck, full=full)
            mid[i], way[i] = q[i], w[i]
    along = unit(np.gradient(mid, axis=0))
    side = unit(np.cross(way, along))
    half = wide / 2 * np.minimum(np.interp(t, [0, .25, 1], [.35, 1, 1]), np.clip((1 - t) / point, 0, 1) ** .75)
    half[-1] = .0004
    u = np.linspace(-1, 1, COLS)
    p = mid[:, None] + side[:, None] * (half[:, None] * u)[..., None] + way[:, None] * (np.interp(t, [.6, .85], [.0035, bulge])[:, None] * (1 - u ** 2) * np.minimum(1, half / wide * 3)[:, None] - .10 * half[:, None] * u ** 2)[..., None]
    n = unit(way[:, None] + side[:, None] * (.35 * u)[None, :, None])
    return p, n


def paint(angle, y, dark, seed, shine=True):
    """A lock's colours: a band of light broken into teeth across the crown, a dark edge, a few hairs drawn on it."""
    def colours(a, b, s, t):
        h = np.interp(t, np.linspace(0, 1, len(y)), y)
        im = flat(a, DARK if dark else BASE)
        u = 2 * s - 1
        lay(im, (np.abs(u - (.5 * noise(seed, 3) - .1)) < .10) & (t > .35 + .3 * noise(seed, 4)), DARK if not dark else DEEP)
        lay(im, (np.abs(u + .55) < .07) & (t > .5 + .3 * noise(seed, 5)), DEEP)
        if shine and not dark:
            teeth = lambda q: np.abs(((u + 1) * (1.6 + noise(seed, q))) % 1 - .5) * 2
            level = 1.5445 + .004 * np.sin(np.radians(angle) * 2)
            high, low = level + .003 + .007 * teeth(6), level - .003 - .013 * teeth(7) * (noise(seed, 8) > .25)
            some = noise(seed, 9) > .40
            lay(im, some & (h < high + .004) & (h > low - .007) & (np.abs(u) < .88), SHINE_LOW)
            lay(im, some & (h < high) & (h > low) & (np.abs(u) < .74), SHINE)
        lay(im, np.abs(u) > .90, DEEP)
        lay(im, t > .97, DARK)
        return im
    return colours


def locks():
    """(points, normals, painter, angle) of every lock, the lower layer first."""
    out_, n = [], 0

    def add(angle, wide, end, lift, dark=False, **more):
        nonlocal n
        n += 1
        p, normal = lock(angle, wide, end, lift, seed=n, **more)
        out_.append((p, normal, paint(angle, p[:, COLS // 2, 1], dark, n), angle, dark))

    # Under: the back's inside and the temples' depth.
    for a in range(105, 256, 15):
        add(a, .042, 1.392 + .006 * noise(a), -.006, True, point=.12, tuck=.030)
    for a in (58, 70, 290, 302):
        add(a, .030, 1.372, -.004, True, point=.4, tuck=.012)
    # The back: a level edge over the ports, its corners a little longer.
    for i, a in enumerate(np.linspace(104, 256, 17)):
        side = abs(a - 180) / 76
        add(a, .038, 1.4015 - .022 * side ** 2 + .006 * (noise(i, 1) - .5), .0015 + .002 * (i % 2), tuck=.024 - .018 * side, flick=.004 + .012 * side ** 3, point=.07 + .06 * noise(i, 2), full=.007 * side, lean=(4 if a < 180 else -4) * side)
    # Behind the ear and over it.
    for sign in (1, -1):
        for a, end, wide, flick, lean in ((96, 1.388, .036, .020, 7), (104, 1.374, .034, .014, 4)):
            add(sign * a, wide, end, .003, flick=flick * 1.25, lean=sign * lean, point=.30, full=.006, bulge=.015)
        for a, lean in ((79, 17), (86, 13)):
            add(sign * a, .030, 1.440, .0015, lean=sign * lean, point=.30, tuck=-.004)
        # The long locks before the ear, to the neck.
        for a, end, wide, lean, lift in ((59, 1.348, .034, -4, .001), (66, 1.333, .040, -10, .004), (53, 1.372, .026, 0, .0055), (74, 1.385, .034, -5, .003)):
            add(sign * a, wide, end, lift, lean=sign * lean, point=.25, tuck=.004, flick=-.004, full=.004)
        # A wisp that stands out at the jaw.
        add(sign * 90, .024, 1.402, .004, flick=.022, lean=sign * 14, point=.34, full=.006, bulge=.012)
    # The fringe: teeth of uneven length over the brows, open where the clip holds it.
    fringe = ((-46, 1.440, .024, 3), (-38, 1.452, .023, 2), (-30, 1.462, .022, -2), (-22, 1.457, .021, 2), (-14, 1.468, .021, -2), (-7, 1.455, .020, 2), (1, 1.461, .020, -2), (8, 1.453, .021, 1), (15, 1.467, .021, 3), (23, 1.456, .022, -2),
              (31, 1.466, .022, 3), (39, 1.452, .024, -3), (47, 1.440, .024, -4))
    for i, (a, end, wide, lean) in enumerate(fringe):
        add(a, wide + .004, end, .001 + .0025 * (i % 2), lean=lean, point=.19, tuck=.004)
    for a, end in ((-34, 1.471), (-18, 1.473), (-3, 1.472), (12, 1.474), (27, 1.473), (43, 1.466)):
        add(a, .030, end, -.003, True, point=.35, tuck=.004)
    return out_


def cap():
    """A closed surface under the locks, so no skin shows between them: the crown and the inside of the back."""
    angles = np.linspace(0, 360, 29)
    end = np.interp(np.abs((angles + 180) % 360 - 180), [0, 40, 62, 78, 100, 115, 180], [1.505, 1.500, 1.480, 1.408, 1.404, 1.410, 1.412])
    p = np.empty((8, len(angles), 3))
    n = np.empty_like(p)
    for k, (a, e) in enumerate(zip(angles, end)):
        back = np.clip((abs((a + 180) % 360 - 180) - 62) / 22, 0, 1)
        p[:, k], n[:, k] = path(a, e, -.007, rows=8, start=.0, tuck=.034 * back)
    return p, n


def springs(figure):
    """The hair's chains: [(angle, [joint numbers], [heights])]."""
    out_ = []
    for g in figure.tree['extensions']['VRM']['secondaryAnimation']['boneGroups']:
        for i in g['bones']:
            if not figure.names[i].startswith('HairJoint'):
                continue
            chain = [i]
            while figure.tree['nodes'][chain[-1]].get('children'):
                chain.append(figure.tree['nodes'][chain[-1]]['children'][0])
            chain = [c for c in chain if c in figure.joints][:3]
            x, _, z = figure.at[chain[0]] - MID
            out_.append((np.degrees(np.arctan2(-x, -z)), [figure.joints.index(c) for c in chain], [figure.at[c][1] for c in chain]))
    return out_


def weights(p, angle, chains, head):
    """The head holds a lock as far as its chain's first joint, then the chain does."""
    turn = lambda a: abs((a - angle + 180) % 360 - 180)
    _, bones, at = min(chains, key=lambda c: turn(c[0]))
    y = p[:, 1]
    down = [np.clip((h + .012 - y) / .034, 0, 1) for h in at]
    w = np.zeros((len(p), 4))
    left = np.ones(len(p))
    for k in reversed(range(len(bones))):
        w[:, k + 1] = left * down[k]
        left = left * (1 - down[k])
    w[:, 0] = left
    return np.tile([head, *bones, *[0] * (3 - len(bones))], (len(p), 1)), w


def grown(figure):
    """Puts the new hair in place of the old; returns its part."""
    chains, head = springs(figure), figure.bone('C_Head')
    made = locks()
    shown = [sheets.Sheet(p, colour, f'pasmo {k}', .62) for k, (p, _, colour, _, _) in enumerate(made)]
    p, n = cap()
    shown.append(sheets.Sheet(p, lambda a, b, s, t: lay(flat(a, DEEP), t < .22, BASE), 'czepiec', .12))
    image, _ = sheets.picture(shown, SIZE)
    points, uv, t, which = sheets.joined(shown, SIZE)
    normal = np.concatenate([q[1].reshape(-1, 3) for q in made] + [n.reshape(-1, 3)])
    # Every triangle looks the way its normals do.
    q = points[t]
    against = (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * normal[t].sum(1)).sum(1) < 0
    t[against] = t[against][:, ::-1]
    j, w = np.zeros((len(points), 4), int), np.zeros((len(points), 4))
    for k in range(len(shown)):
        on = which == k
        if k < len(made):
            j[on], w[on] = weights(points[on], made[k][3], chains, head)
        else:
            j[on], w[on] = [head, 0, 0, 0], [1, 0, 0, 0]
    old = figure.part('HAIR')
    figure.parts[old.name] = Part(points, normal, uv, j, w, t, image, old.name, old.mesh, 'OPAQUE', True)
    return figure.parts[old.name]
