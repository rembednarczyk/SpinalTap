"""The bob of the drawing's sheet 2 as locks over a cap (ADR-0132 E8s).

A lock is a strip that leaves the crown, follows the skull and hangs from its widest line; it ends in a point. Angles run round the
head from the middle of the face (0) over her left side (90) to the nape (180); every number is metres or degrees at rest.
"""
import numpy as np

import sheets
from model import Part, normals, unit
from sheets import flat, lay

SIZE = 1024
MID, CROWN = np.array([0, 1.474, .016]), 1.602
WIDE, AHEAD, BEHIND = .1035, .1155, .1190    # the skull with hair on it: to the side, to the face, to the nape
BASE, DARK, DEEP, SHINE, SHINE_LOW = '#2a3247', '#1f2639', '#151a29', '#526780', '#3b4966'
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


def path(angle, end, lift=0., flick=0., rows=ROWS, start=.03, tuck=0., full=0., cut=None):
    """A strip's middle line: from the crown over the skull, then down to the height `end`. (points, way out)"""
    r, x, z = out(angle)
    high = CROWN - MID[1]
    down = max(MID[1] - end, -.03)
    arc = 1.45 * high
    s = np.linspace(start * arc, arc + down, rows)
    if cut:  # the last row lies this far (metres) from the end, for a level edge
        s = np.append(np.linspace(start * arc, arc + down - cut, rows - 1), arc + down)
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


def lock(angle, wide, end, lift, flick=0., point=.35, lean=0., tuck=0., start=.03, bulge=.0035, full=0., seed=0, blunt=None):
    """`wide`: metres across at its widest; `point`: the share of its length that narrows to the tip; `lean`: degrees the tip drifts;
    `bulge`: how thick the tip is, so that it is no line seen from its edge; `blunt`: (metres, share of the width left at the end) of a cut end."""
    more = dict(start=start, tuck=tuck, full=full, cut=blunt and blunt[0])
    mid, way = path(angle, end, lift, flick, **more)
    t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))])
    t /= t[-1]
    if lean:
        for i in range(ROWS):
            q, w = path(angle + lean * t[i] ** 2, end, lift, flick, **more)
            mid[i], way[i] = q[i], w[i]
    along = unit(np.gradient(mid, axis=0))
    side = unit(np.cross(way, along))
    half = wide / 2 * np.minimum(np.interp(t, [0, .25, 1], [.35, 1, 1]), np.clip((1 - t) / point, 0, 1) ** .75)
    half[-1] = .0004
    if blunt:
        half = wide / 2 * np.interp(t, [0, .25, t[-2], 1], [.35, 1, 1, blunt[1]])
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
        if noise(seed, 10) < .5:
            lay(im, (np.abs(u - (.5 * noise(seed, 3) - .1)) < .10) & (t > .35 + .3 * noise(seed, 4)), DARK if not dark else DEEP)
        if noise(seed, 11) < .3:
            lay(im, (np.abs(u + .55) < .07) & (t > .5 + .3 * noise(seed, 5)), DEEP)
        if seed % 5 == 0:  # a strand parted at the crown
            lay(im, np.abs(u - .3 + .5 * t) < .30 * (1 - t / .46), DARK)
        if shine and not dark:
            teeth = lambda q: np.abs(((u + 1) * (1.6 + noise(seed, q))) % 1 - .5) * 2
            level = 1.5445 + .004 * np.sin(np.radians(angle) * 2)
            high, low = level + .003 + .007 * teeth(6), level - .003 - .013 * teeth(7) * (noise(seed, 8) > .25)
            some = noise(seed, 9) > .22
            lay(im, some & (h < high + .004) & (h > low - .007) & (np.abs(u) < .88), SHINE_LOW)
            lay(im, some & (h < high) & (h > low) & (np.abs(u) < .74), SHINE)
        lay(im, (np.abs(u) > .92) & ((t > .62) | (noise(seed, 13) < .3)), DEEP)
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

    # Under: the back's inside and the depth behind the front locks; the ear and the skin round it stay free.
    for a in range(114, 247, 12):
        add(a, .042, 1.406 - .030 * (abs(a - 180) / 72) ** 2, -.006, True, tuck=.022, blunt=(.004, .95))
    for a in (50, 60, 300, 310):
        add(a, .030, 1.372, -.004, True, point=.4, tuck=.012)
    # The back: a level edge over the ports that falls in an arc to the jaw at the sides; widest at the mouth's height.
    for i, a in enumerate(np.linspace(106, 254, 17)):
        side = abs(a - 180) / 74
        add(a, .040, 1.4005 - .036 * side ** 2.2 + .006 * (noise(i, 1) - .5), .0015 + .002 * (i % 2), tuck=.022 - .012 * side, flick=.004 * side ** 3, full=.015 * side,
            lean=(3 if a < 180 else -3) * side, blunt=(.0035 + .0025 * noise(i, 2), .70 + .22 * noise(i, 4)))
    for sign in (1, -1):
        # Behind the ear, down to the jaw; one end turns out a little.
        add(sign * 97, .042, 1.3600, .003, lean=sign * 8, tuck=.026, full=.032, point=.10)
        add(sign * 102, .028, 1.3580, .0045, lean=sign * 5, tuck=.020, full=.028, point=.16, flick=.013, bulge=.006)
        # Over the ear.
        for a, lean in ((79, 17), (86, 13)):
            add(sign * a, .030, 1.446, .0015, lean=sign * lean, point=.30, tuck=-.004)
        # The long locks before the ear, to the neck.
        for a, end, wide, lean, lift in ((61, 1.346, .046, -5, .001), (67, 1.333, .054, -9, .004), (54, 1.374, .034, 0, .0055), (73, 1.362, .046, -5, .003)):
            add(sign * a, wide, end, lift, lean=sign * lean, point=.17, tuck=.003, flick=-.002, full=.006)
    # The fringe: teeth of uneven length over the brows, open where the clip holds it.
    fringe = ((-46, 1.444, .024, 3), (-38, 1.468, .023, 2), (-30, 1.477, .022, -2), (-22, 1.470, .021, 2), (-14, 1.480, .021, -2), (-7, 1.466, .020, 2), (1, 1.473, .020, -2), (8, 1.464, .021, 1), (15, 1.478, .021, 3), (23, 1.472, .022, -2),
              (31, 1.478, .022, 3), (39, 1.466, .024, -3), (47, 1.444, .024, -4))
    for i, (a, end, wide, lean) in enumerate(fringe):
        add(a, wide + .004, end, .001 + .0025 * (i % 2), lean=lean, point=.19, tuck=.004)
    for a, end in ((-34, 1.483), (-18, 1.484), (-3, 1.482), (12, 1.484), (27, 1.484), (43, 1.476)):
        add(a, .030, end, -.003, True, point=.35, tuck=.004)
    return out_


def cap():
    """A closed surface under the locks, so no skin shows between them: the crown and the inside of the back."""
    angles = np.linspace(0, 360, 29)
    end = np.interp(np.abs((angles + 180) % 360 - 180), [0, 40, 62, 78, 102, 116, 180], [1.505, 1.500, 1.480, 1.474, 1.474, 1.412, 1.412])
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


def grown(figure, held=()):
    """Puts the new hair in place of the old; returns its part. `held`: sheets fixed in the hair (sensors, clip): a helmet takes them off with it."""
    chains, head = springs(figure), figure.bone('C_Head')
    made = locks()
    shown = [sheets.Sheet(p, colour, f'pasmo {k}', .62) for k, (p, _, colour, _, _) in enumerate(made)]
    p, n = cap()
    shown.append(sheets.Sheet(p, lambda a, b, s, t: lay(flat(a, DEEP), t < .22, BASE), 'czepiec', .12))
    shown += held
    image, _ = sheets.picture(shown, SIZE)
    points, uv, t, which = sheets.joined(shown, SIZE)
    normal = np.concatenate([q[1].reshape(-1, 3) for q in made] + [n.reshape(-1, 3)])
    if held:
        hard = which > len(made)
        normal = np.concatenate([normal, normals(points, t)[hard]])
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
