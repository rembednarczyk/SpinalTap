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
    y -= .0035 * np.exp(-(x * far / .010) ** 2) * (y > CROWN - .022)  # the parting sinks a little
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


# Where the light lies on the crown: the middle and half the width of each patch, degrees; bare hair at least 2 cm between them.
PATCHES = ((-52, 9), (-10, 11), (22, 6), (54, 9), (90, 10), (126, 10), (156, 6), (184, 7), (212, 6), (240, 9), (273, 8))
# Arcs at the parting, seen from above: (x, z) of three places each, metres.
PARTING = (((.002, .040), (.004, .012), (.013, -.012)), ((-.002, .040), (-.005, .010), (-.016, -.008)), ((.006, .034), (.016, .012), (.032, .006)),
           ((-.006, .036), (-.019, .018), (-.036, .016)), ((.004, .050), (.018, .040), (.030, .042)), ((-.004, .052), (-.016, .046), (-.030, .052)),
           ((.003, -.022), (.016, -.030), (.034, -.026)), ((-.004, -.026), (-.018, -.036), (-.036, -.036)), ((.002, -.034), (.010, -.046), (.024, -.050)))


def places(p, s, t):
    """The place on the head under every texel of a net's picture."""
    d = np.linalg.norm(np.diff(p, axis=1), axis=2).mean(0)
    e = np.linalg.norm(np.diff(p, axis=0), axis=2).mean(1)
    at = []
    for v, k in ((e, t), (d, s)):
        share = np.concatenate([[0], np.cumsum(v)]) / v.sum()
        at.append(np.interp(k, share, np.arange(len(share))))
    (r, c), size = at, p.shape
    i, j = np.minimum(r.astype(int), size[0] - 2), np.minimum(c.astype(int), size[1] - 2)
    r, c = (r - i)[..., None], (c - j)[..., None]
    return (p[i, j] * (1 - c) + p[i, j + 1] * c) * (1 - r) + (p[i + 1, j] * (1 - c) + p[i + 1, j + 1] * c) * r


def lit(im, q, shine=True):
    """The light on the crown in patches with ragged ends, and the short arcs at the parting."""
    x, z = q[..., 0] - MID[0], q[..., 2] - MID[2]
    angle = np.degrees(np.arctan2(-x, -z))
    if shine:
        for k, (middle, half) in enumerate(PATCHES):
            u = ((angle - middle + 180) % 360 - 180) / half
            tooth = lambda many, seed: np.abs((u * many + noise(k, seed)) % 1 - .5) * 2
            level = 1.5435 + .003 * np.sin(k * 2.1) - .004 * u * (1 if k % 2 else -1)
            high = level + .005 + .007 * tooth(1.1 + .5 * (k % 3), 1) ** 2 * (1 - u ** 2).clip(0) ** .5
            low = level - .004 - .017 * tooth(.8 + .45 * (k % 4), 2) ** 1.5 * (1 - u ** 2).clip(0) ** .5
            y = q[..., 1]
            lay(im, (np.abs(u) < 1) & (y < high + .003) & (y > low - .006), SHINE_LOW)
            lay(im, (np.abs(u) < .86) & (y < high) & (y > low), SHINE)
    top = q[..., 1] > 1.565
    for k, points in enumerate(PARTING):
        (ax, az), (bx, bz), (cx, cz) = points
        v = np.linspace(0, 1, 9)
        px, pz = ((1 - v) ** 2 * m + 2 * v * (1 - v) * (2 * n - (m + o) / 2) + v ** 2 * o for m, n, o in ((ax, bx, cx), (az, bz, cz)))
        for i in range(8):
            wide = .0034 * np.sin(np.pi * (.12 + .80 * (i + .5) / 8))
            lay(im, top & sheets.line(x, z, ((px[i], pz[i]), (px[i + 1], pz[i + 1])), wide), DEEP)
    return im


def paint(p, dark, seed):
    """A lock's colours: a dark edge, a few hairs drawn on it, the light of the crown."""
    def colours(a, b, s, t):
        im = flat(a, DARK if dark else BASE)
        u = 2 * s - 1
        if noise(seed, 10) < .5:
            lay(im, (np.abs(u - (.5 * noise(seed, 3) - .1)) < .09 * ((t - .4) / .3).clip(0, 1)) & (t > .4), DARK if not dark else DEEP)
        if noise(seed, 11) < .3:
            lay(im, (np.abs(u + .55) < .07) & (t > .5 + .3 * noise(seed, 5)), DEEP)
        lay(im, (np.abs(u) > .92) & (t > .66), DEEP)
        lit(im, places(p, s, t), not dark)
        return im
    return colours


def hem(angle):
    """The height of the mane's end: over the ports behind, falling in an arc to the jaw at the sides."""
    return np.interp(np.abs(angle - 180), [0, 20, 40, 60, 80, 92], [1.4040, 1.4025, 1.3970, 1.3870, 1.3775, 1.3740])


STRANDS = 17


def mane():
    """The hair behind the ears as one cloth from the crown to a hem of pointed strands: (points, normals, painter, angle of each column).

    It widens to the height of the mouth, rounds in under it, and the ends of a few strands turn out."""
    wide = .55 + .9 * noise(np.arange(STRANDS), 21)
    at = np.concatenate([[0], np.cumsum(wide)]) / wide.sum()
    columns = []
    for k in range(STRANDS):
        w, middle = at[k + 1] - at[k], (at[k] + at[k + 1]) / 2
        long = .004 + .008 * noise(k, 23) + .005 * min(1, abs(middle - .5) * 2.4)
        slant = np.sign(middle - .5) * (.25 + .5 * noise(k, 22))  # a strand's end is cut askew, its point nearer the face
        columns += [(at[k], .0060 + .005 * noise(k, 24), 0.), (at[k] + w * .10, -long * (.55 - .45 * slant), .4), (at[k] + w * (.5 + .55 * slant), -long, 1.), (at[k] + w * .94, -long * (.55 + .45 * slant), .4)]
    columns.append((1., .008, 0.))
    rows = 10
    p, n, turn = np.empty((rows, len(columns), 3)), np.empty((rows, len(columns), 3)), np.empty(len(columns))
    for c, (share, drop, sharp) in enumerate(columns):
        base = 180 + (2 * share - 1) * 90
        end = hem(base) + drop
        side = np.clip(abs(base - 180) / 90, 0, 1)
        strand = min(c // 4, STRANDS - 1)
        turned = sharp * (.004 + .010 * (noise(strand, 25) > .55)) * (.25 + .75 * side)
        more = dict(rows=rows, start=.0, tuck=.024 - .018 * side, full=.004 + .013 * side ** 1.5, flick=0., cut=max(hem(base) + .016 - end, .002))
        level = path(base, end, .002, **more)[0][:, 1]
        # The front edge leaves the ear free: it starts further ahead on the crown and swings behind the ear.
        spread = np.interp(level, [1.37, 1.41, 1.47, 1.50, 1.56], [88, 85, 80, 90, 104])
        for r in range(rows):
            q, w = path(180 + (2 * share - 1) * spread[r], end, .002, **more)
            p[r, c], n[r, c] = q[r], w[r]
        edge = min(share, 1 - share) == 0
        low = np.clip((1.50 - level) / .03, 0, 1)
        out_ = unit(np.stack([p[:, c, 0] - MID[0], 0 * level, p[:, c, 2] - MID[2]], 1))
        p[:, c] -= out_ * (.012 * edge * low)[:, None]
        p[-1, c] += out_[-1] * turned
        turn[c] = base
    slits = np.array([columns[4 * k][0] for k in range(1, STRANDS)])

    def colours(a, b, s, t):
        im = flat(a, BASE)
        q = places(p, s, t)
        along = np.linalg.norm(np.diff(p, axis=1), axis=2).mean(0)
        own = np.concatenate([[0], np.cumsum(along)]) / along.sum()
        mark = np.interp(slits, [c[0] for c in columns], own)
        for k, m in enumerate(mark):
            long = .16 + .34 * noise(k, 26)
            lay(im, np.abs(s - m - .010 * (1 - t) * np.sign(noise(k, 27) - .5)) < .0062 * ((t - 1 + long) / long).clip(0, 1) ** .8, DARK)
            lay(im, np.abs(s - m) < .0034 * ((t - 1 + long * .45) / (long * .45)).clip(0, 1), DEEP)
        for k in range(11):  # hairs drawn from under the light
            m, top, long = (k + noise(k, 28)) / 11, .50 + .10 * noise(k, 29), .12 + .16 * noise(k, 30)
            lay(im, np.abs(s - m) < .0030 * np.sin(np.pi * ((t - top) / long).clip(0, 1)), DARK)
        lay(im, np.minimum(s, 1 - s) < .006, DEEP)
        return lit(im, q)
    return p, n, colours, turn


def locks():
    """(points, normals, painter, angle) of every lock, the lower layer first."""
    out_, n = [], 0

    def add(angle, wide, end, lift, dark=False, **more):
        nonlocal n
        n += 1
        p, normal = lock(angle, wide, end, lift, seed=n, **more)
        out_.append((p, normal, paint(p, dark, n), angle, dark))

    for a in (54, 306):
        add(a, .030, 1.392, -.004, True, point=.4, tuck=.012)
    for sign in (1, -1):
        # Two ends that turn out over the mane at the side and two at the back corner.
        for a, end, wide, flick in ((108, 1.428, .028, .014), (126, 1.418, .026, .010), (150, 1.428, .028, .008)):
            add(sign * a, wide, end + .004 * (sign > 0), .0045, lean=sign * 3, point=.30, flick=flick, full=.010 if a < 140 else .004, start=.35)
        # Over the ear.
        for a, lean in ((79, 17), (86, 13)):
            add(sign * a, .030, 1.460, .0025, lean=sign * lean, point=.30, tuck=-.003)
        # The long locks before the ear: full at the cheek, their points come in to the neck.
        for a, end, wide, lean, lift, tuck in ((60, 1.354, .046, -15, .001, .014), (67, 1.343, .060, -20, .004, .016), (54, 1.380, .034, -3, .0055, .008), (75, 1.366, .056, -9, .003, .004)):
            add(sign * a, wide, end + .003 * (sign < 0), lift, lean=sign * lean, point=.30, tuck=tuck, full=.010)
    # The fringe: teeth of uneven length over the brows, open where the clip holds it.
    fringe = ((-46, 1.444, .024, 3), (-38, 1.468, .023, 2), (-30, 1.477, .022, -2), (-22, 1.470, .021, 2), (-14, 1.480, .021, -2), (-7, 1.466, .020, 2), (1, 1.473, .020, -2), (8, 1.464, .021, 1), (15, 1.478, .021, 3), (23, 1.472, .022, -2),
              (31, 1.478, .022, 3), (39, 1.466, .024, -3), (47, 1.444, .024, -4))
    for i, (a, end, wide, lean) in enumerate(fringe):
        add(a, wide + .004, end, .001 + .0025 * (i % 2), lean=lean, point=.19, tuck=.004)
    for a, end in ((-34, 1.483), (-18, 1.484), (-3, 1.482), (12, 1.484), (27, 1.484), (43, 1.476)):
        add(a, .030, end, -.003, True, point=.35, tuck=.004)
    return out_


def cap():
    """A closed surface under the hair, so no skin shows between the locks and no sky behind them: the crown and the mane's inside."""
    half = np.array([0, 20, 40, 62, 76, 88, 95, 104, 118, 135, 150, 165, 180.])
    angles = np.concatenate([half, 360 - half[-2::-1]])
    end = np.interp(180 - np.abs(angles - 180), [0, 40, 62, 78, 88, 95, 180], [1.505, 1.500, 1.480, 1.474, 1.474, 0, 0])
    end = np.where(end < 1.3, hem(angles) + .008, end)
    p = np.empty((8, len(angles), 3))
    n = np.empty_like(p)
    for k, (a, e) in enumerate(zip(angles, end)):
        side = np.clip(abs(a - 180) / 90, 0, 1)
        behind = np.clip((90 - abs(a - 180)) / 10, 0, 1)
        p[:, k], n[:, k] = path(a, e, -.007, rows=8, start=.0, tuck=(.032 - .012 * side) * behind, full=.004 * side * behind)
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
    back, way, colour, turn = mane()
    shown.append(sheets.Sheet(back, colour, 'grzywa', .74))
    shown += held
    image, _ = sheets.picture(shown, SIZE)
    points, uv, t, which = sheets.joined(shown, SIZE)
    normal = np.concatenate([q[1].reshape(-1, 3) for q in made] + [n.reshape(-1, 3), way.reshape(-1, 3)])
    if held:
        hard = which > len(made) + 1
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
        elif k == len(made) + 1:
            for c, a in enumerate(turn):
                own = np.nonzero(on)[0][c::len(turn)]
                j[own], w[own] = weights(points[own], a, chains, head)
        else:
            j[on], w[on] = [head, 0, 0, 0], [1, 0, 0, 0]
    old = figure.part('HAIR')
    figure.parts[old.name] = Part(points, normal, uv, j, w, t, image, old.name, old.mesh, 'OPAQUE', True)
    return figure.parts[old.name]
