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
WIDE, AHEAD, BEHIND = .1035, .1155, .1110    # the skull with hair on it: to the side, to the face, to the nape
BASE, DARK, DEEP, SHINE, SHINE_LOW = '#293045', '#1b2131', '#131824', '#4e627a', '#36435c'
ROWS = 9
BEHIND_TONE = .84  # behind, where the game's sun mostly falls, the same hair is painted darker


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
    far = far + full * low - tuck * low ** 1.6 + flick * low ** 2.6 + lift * np.sin(np.pi / 2 * np.clip(s / arc, 0, 1))
    p = np.stack([MID[0] + x * far, y, MID[2] + z * far], 1)
    way = unit(np.stack([x * far / r ** 2, np.maximum(y - MID[1], 0) / high ** 2 * 1.0, z * far / r ** 2], 1))
    return p, way


# Where the light lies on the crown, one broken band at one height: the middle and half the width of each smear, degrees.
BAND = 1.5400
SMEARS = ((-64, 13), (-31, 11), (2, 11), (31, 7), (64, 13), (99, 11), (133, 11), (180, 9), (227, 11), (261, 11))
STREAKS = ((-47, 14, .5), (-44, 9, .4), (-16, 13, .3), (-13, 8, .3), (17, 11, -.3), (21, 14, -.3), (41, 9, -.4), (81, 13, -.5), (84, 9, -.4), (115, 11, -.5), (148, 16, -.6), (154, 12, -.4), (163, 7, -.2), (167, 9, -.2),
           (193, 9, .2), (197, 7, .2), (206, 12, .4), (212, 16, .5), (245, 12, .5), (276, 9, .4), (279, 13, .5))  # single hairs between them: degrees, millimetres long, lean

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


def wave(v, seed):
    """Uneven teeth, 0 to 1, one for every whole step of `v`."""
    k = np.floor(v)
    top = .25 + .5 * noise(k, seed)
    f = v - k
    return np.where(f < top, f / top, (1 - f) / (1 - top)) * (.45 + .55 * noise(k, seed + 1))


def lit(im, q):
    """The light on the crown as one broken band of narrow smears with ragged ends, and the short arcs at the parting."""
    x, z = q[..., 0] - MID[0], q[..., 2] - MID[2]
    angle, y = np.degrees(np.arctan2(-x, -z)), q[..., 1]
    for k, (middle, half) in enumerate(SMEARS):
        off = (angle - middle + 180) % 360 - 180
        lean = (y - BAND) * 90 * (1 if k % 2 else -1)  # the hairs in its ends lean with the hair
        u = off / half
        far = np.abs(u)
        ragged = ((far - .35) / .65).clip(0, 1)
        comb = wave((off + lean) / 2.6 + 50, k + 40)
        high = BAND + .0010 + .0110 * far ** 1.8 - .0100 * ragged * comb + .0020 * np.sin(k * 2.1)
        low = BAND - .0075 - .0110 * far ** 2 * wave((off + lean) / 4.1 + 50, k + 60) + .0065 * (1 - far).clip(0) * np.sin(k * 1.3 + 1) + .0020 * np.sin(k * 2.1)
        lay(im, (far < 1) & (y < high + .0014) & (y > low - .0016), SHINE_LOW)
        lay(im, (far < .95) & (y < high) & (y > low), SHINE)
    for middle, long, lean in STREAKS:
        v = (y - BAND + .001) / (long * .0008)
        off = (angle - middle + v * lean + 180) % 360 - 180
        lay(im, np.abs(off) < .95 * (1 - v ** 2).clip(0), SHINE)
    top = y > 1.565
    for k, points in enumerate(PARTING):
        (ax, az), (bx, bz), (cx, cz) = points
        v = np.linspace(0, 1, 9)
        px, pz = ((1 - v) ** 2 * m + 2 * v * (1 - v) * (2 * n - (m + o) / 2) + v ** 2 * o for m, n, o in ((ax, bx, cx), (az, bz, cz)))
        for i in range(8):
            wide = .0034 * np.sin(np.pi * (.12 + .80 * (i + .5) / 8))
            lay(im, top & sheets.line(x, z, ((px[i], pz[i]), (px[i + 1], pz[i + 1])), wide), DEEP)
    return im


def wedge(im, across, y, at, low, high, wide, colour):
    """A drawn line between two strands: `wide` at the height `low`, nothing at `high`."""
    k = ((high - y) / (high - low)).clip(0, 1)
    return lay(im, (np.abs(across - at) < wide / 2 * k ** 1.3) & (y < high), colour)


def level(rows):
    """Heights of a sheet's rows: numbers over 2 are degrees over the crown, others metres over the floor. (height, share of the way out)"""
    high, k = CROWN - MID[1], np.radians(np.where(np.asarray(rows) > 2, rows, 90))
    y = np.where(np.asarray(rows) > 2, MID[1] + high * np.cos(k).clip(0) ** .92, rows)
    return y, np.where(np.asarray(rows) > 2, np.sin(k).clip(0) ** .86, 1.)


CROWN_ROWS = 2.01, 14, 26, 38, 49, 60, 70, 79  # degrees from the top


def hung(angle, y, share, out_=0.):
    """Places on the hair's round at an angle and a height, `out_` metres off it, and the way out there."""
    angle, y, share, out_ = np.broadcast_arrays(np.asarray(angle, float), y, share, out_)
    r, x, z = out(angle)
    far = r * share + out_
    sunk = .0035 * np.exp(-(x * far / .010) ** 2) * (y > CROWN - .022)
    p = np.stack([MID[0] + x * far, y - sunk, MID[2] + z * far], -1)
    return p, unit(np.stack([x * far / r ** 2, np.maximum(y - MID[1], 0) / (CROWN - MID[1]) ** 2, z * far / r ** 2], -1))


def hem(angle):
    """The height of the mane's end: over the ports behind, falling in an arc to the jaw under the ears."""
    return np.interp(np.abs(angle - 180), [0, 24, 42, 60, 80, 92], [1.4035, 1.4025, 1.4005, 1.3980, 1.3950, 1.3935])


def teeth(share, deep, gap, seed, tip):
    """The columns of a sheet that ends in strands: (share of its width, height over the end, number of the strand) for each.

    `share`: the strands' widths; `deep`: metres of each slit; `gap`: share of the width a slit is open at its foot; `tip`: metres a strand's far corner lies over its point, for each."""
    at = np.concatenate([[0], np.cumsum(share)]) / np.sum(share)
    out_ = []
    for k in range(len(share)):
        point = .5 + .40 * np.sign(noise(k, seed) - .5) * noise(k, seed + 1) ** .5
        a, b = at[k] + gap / 2, at[k + 1] - gap / 2
        out_ += [(at[k], deep[k], k), (a, tip[k] * (.15 + point), k), (a + (b - a) * point, 0., k), (b, tip[k] * (1.15 - point), k)]
    out_.append((1., deep[-1], len(share) - 1))
    return np.array(out_), at


STRANDS = 17
# How far the hair stands off the skull below the ear's top, by the share of the way to the hem: behind, and beside the face, where it is a bell.
BEHIND_OFF = [0, .25, .50, .75, .90, 1], [-.0020, -.0040, -.0110, -.0220, -.0300, -.0350]
BESIDE_OFF = [0, .15, .30, .55, .75, .90, 1], [0, .0120, .0145, .0135, .0090, .0030, -.0020]


def bell(turn, y, end):
    """Metres off the skull's round at an angle (degrees) and a height; the front edge lies close behind the ear, so what follows it faces the front."""
    side = (np.abs(turn - 180) / 90).clip(0, 1)
    k = ((1.4660 - y) / (1.4660 - end)).clip(0, 1)
    behind, beside = np.interp(k, *BEHIND_OFF), np.interp(k, *BESIDE_OFF)
    # Behind the sensor it swells from higher up, or the hair was pinched under it like a tail.
    early = .0135 * np.interp(side, [.30, .52, .70, .77], [0, 1, 1, 0]) * np.interp(y, [1.480, 1.550], [1, 0]) * (y > 1.44)
    off = behind * (1 - side) + beside * side * np.interp(side, [.80, 1], [1, .30])
    return np.where(early > 0, np.maximum(off, early), off)


def mane():
    """The hair behind the ears as one cloth from the crown to a hem of small uneven strands: (points, normals, painter, angle of each column).

    It is widest at the height of the mouth and rolls in to the nape; its front edge goes over the ear and down behind it."""
    many = np.arange(STRANDS)
    columns, _ = teeth(.80 + .4 * noise(many, 21), .0050 + .0030 * noise(np.arange(STRANDS + 1), 22), .10, 23, .0030 + .0030 * noise(many, 24))
    turn = 180 + (2 * columns[:, 0] - 1) * 90
    crown, down = level(CROWN_ROWS)
    end = hem(turn) - .0030 * (noise(columns[:, 2], 25) - .5)
    # Under the widest line the rows share what is left to the hem; the ear's upper edge has two of its own.
    left = np.array([.0, .15, .38, .60, .80, .93])[:, None]
    y = np.concatenate([np.repeat(crown[:, None], len(turn), 1), np.array([1.4800, 1.4660])[:, None].repeat(len(turn), 1), 1.4530 - (1.4530 - end) * left[1:], (end + columns[:, 1])[None]])
    share = np.concatenate([down, np.ones(len(y) - len(down))])[:, None]
    k = ((1.4660 - y) / (1.4660 - end)).clip(0, 1)
    off = .002 * share + bell(turn, y, end)
    spread = np.interp(y, [1.385, 1.395, 1.412, 1.440, 1.464, 1.479, 1.51, 1.56], [74, 78, 84, 81, 80, 96, 106, 122])
    p, n = hung(180 + (2 * columns[:, 0] - 1) * spread, y, share, off)
    edge = np.interp(np.minimum(columns[:, 0], 1 - columns[:, 0]), [0, .02], [1, 0]) * (y < 1.47)
    p -= n * [1, 0, 1] * (.010 * edge)[..., None]
    # Beside the ear it is lit as what faces the front: seen from there its own round lay in the rim's light, a pale strip off the dark hair.
    ahead = np.interp(np.abs(turn - 180), [58, 84], [0, .75]) * np.interp(y, [1.450, 1.560], [1, 0])
    n = unit(n - np.array([0, 1., 0]) * (.55 * k ** 2)[..., None] - np.array([0, 0, 1.]) * ahead[..., None])

    def colours(a, b, s, t):
        im = flat(a, BASE) * BEHIND_TONE
        q = places(p, s, t)
        x, z, y = q[..., 0] - MID[0], q[..., 2] - MID[2], q[..., 1]
        angle = np.degrees(np.arctan2(-x, -z)) % 360
        foot = hem(angle)
        lay(im, y < foot + .009 + .012 * wave(angle / 23, 35) + .040 * wave(angle / 8.6, 31) ** 3, DARK)  # the roll's shade, with the strands' points in it
        for k, at in enumerate((104, 129, 158, 191, 224, 252)):
            wedge(im, angle, y, at, 1.405, 1.462 + .016 * noise(k, 33), 4.6, DARK)
            wedge(im, angle, y, at, 1.400, 1.440 + .010 * noise(k, 33), 2.4, DEEP)
        lay(im, np.minimum(s, 1 - s) < .006, DEEP)
        return lit(im, q)
    return p, n, colours, turn


def filling(sign, low):
    """The dark mass seen from the front beside the neck: behind the ear, from the mane's front edge in to the neck, or (`low`) behind the long lock down to the chin."""
    u = np.linspace(0, 1, 7 if low else 5)
    if low:  # close behind the lock, so from the side and from behind it is one with it
        end = np.interp(u, [0, 1], [1.3540, 1.3600]) + np.array([.001, .008, 0, .005, .010, 0, .008])
        rows = ((.0880, .0700), (-.0100, -.0140)), ((.0750, .0495), (-.0240, -.0290))
        y = np.stack([np.full(7, 1.4140), end])
    else:
        rows = ((.0985, .0500), (.0285, .0445)), ((.0960, .0560), (.0330, .0445))
        y = np.stack([np.full(5, 1.4640), np.full(5, 1.3980)])
    x, z = (np.array([row[0] + (row[1] - row[0]) * u for row in kind]) for kind in zip(*rows))
    x, y, z = (np.stack([v[0], v.mean(0), v[1]]) for v in (x, y, z))
    z[1, 1:-1] -= .0015  # round to both sides, or its flat corners would lie on those of the body `backed` gives it
    p = np.stack([sign * x, y, z], -1)
    n = unit(np.broadcast_to([.35 * sign, .1, -1.], p.shape))
    return p, n, lambda a, b, s, t: lay(flat(a, DARK), (t > .55 + .3 * wave(s * 4, 71)) | (s > .8), DEEP), np.full(len(u), -sign * 100.)


# Two strands on each side that stand off the hair: angle from the face, half the width in degrees, the heights of the root and the point, how far that lies off the hair.
WINGS = (119, 11, 1.4900, 1.4260, .0170), (70, 5, 1.4320, 1.3760, .0125)


def wing(sign, which):
    at, half, top, end, off = WINGS[which]
    v, u = np.array([0, .2, .45, .7, .88, 1]), np.array([-1, 0, 1.])
    y = top + (end - top) * v[:, None] * np.ones(3)
    slim = np.interp(v, [0, .2, .45, .7, .88, 1], [.55, 1, .92, .62, .28, .01])[:, None]
    turn = at + 6 * v[:, None] ** 2 + half * slim * u
    under = hem(turn)
    # Turned about its own length, so that from the front too it is a wedge and not a line.
    out_ = .002 + bell(turn, y, under) * (at > 90) + np.interp(v, [0, .2, .45, .7, 1], [-.0040, .0006, .0025, .0070, off])[:, None] + .0045 * u * np.interp(v, [0, .45, .88, 1], [0, 1, .7, 0])[:, None]
    p, n = hung(sign * turn, y, 1., out_)
    n = unit(n - np.array([0, 0, 1.]) * .45)
    return p, n, lambda a, b, s, t: lay(flat(a, BASE) * BEHIND_TONE, t > .62 + .25 * wave(s * 3, 73), DARK), np.full(3, sign * float(at))


# The fringe read off the drawing, from her right to her left: the strands' points (millimetres from the middle, height, half the width of a blunt end)
# and the feet of the slits between them. Two slits are open high over the brows; the middle strand is the broad one that comes down to the nose.
TIPS = ((-80.0, 1.4640, 0), (-68.0, 1.4790, 0), (-57.0, 1.4730, 0), (-44.1, 1.4654, 0), (-36.0, 1.4728, 0), (-27.7, 1.4629, 0), (-15.4, 1.4698, 0),
        (-0.7, 1.458, 7.5), (11.8, 1.4629, 0), (18.1, 1.4715, 0), (26.5, 1.4654, 0), (40.9, 1.4757, 0), (48.3, 1.4679, 0),
        (57.0, 1.4740, 0), (68.0, 1.4780, 0), (80.0, 1.4650, 0))
SLITS = ((-73.5, 1.4910), (-62.5, 1.4880), (-50.2, 1.4875), (-40.4, 1.4906), (-31.1, 1.4862), (-21.3, 1.5034), (-9.8, 1.4801),
         (7.8, 1.4801), (15.2, 1.4826), (21.3, 1.4862), (36.0, 1.5107), (44.6, 1.4899), (51.7, 1.4862),
         (62.5, 1.4890), (73.5, 1.4905))
FRINGE_WIDE = 64  # degrees on each side; what lies past 56 is under the long lock
BEND = 1.4  # how late a strand narrows to its point: 1 is a straight tooth


def fringe():
    """One sheet over the brow that parts into curved strands of uneven length and width; the same four things as `mane`."""
    fan = np.linspace(-FRINGE_WIDE, FRINGE_WIDE, 257)
    r, x, _ = out(fan)
    side = lambda mm: np.interp(np.asarray(mm, float) / 1000, -r * x, fan)  # her right is +x and less than 0 degrees
    feet = np.array([side(m) for m, _ in SLITS])
    feet, high = np.concatenate([[-FRINGE_WIDE], feet, [FRINGE_WIDE]]), np.array([1.4760, *(h for _, h in SLITS), 1.4760])
    crown, down = level((2.01, 15, 28, 41, 53, 62, 70))
    v = np.array([0, .42, .76, 1.])
    turns, heights = [], []
    for k, (mm, end, blunt) in enumerate(TIPS):
        point = side(mm)
        wide = side(mm + blunt) - point
        for foot, y0, to in ((feet[k], high[k], None), (feet[k], high[k], point - wide), ((feet[k] + feet[k + 1]) / 2, (high[k] + high[k + 1]) / 2, point), (feet[k + 1], high[k + 1], point + wide)):
            turns.append(np.full(4, foot) if to is None else foot + (to - foot) * v ** (BEND if abs(mm) < 70 else .75))
            heights.append(np.full(4, y0) if to is None else y0 + (end + (.0012 if blunt and to != point else 0) - y0) * v)
    turns.append(np.full(4, feet[-1]))
    heights.append(np.full(4, high[-1]))
    turn, low = np.array(turns).T, np.array(heights).T
    y = np.concatenate([np.repeat(crown[:, None], turn.shape[1], 1), low])
    share = np.concatenate([down, np.ones(4)])[:, None]
    number = np.minimum(np.arange(turn.shape[1]) // 4, len(TIPS) - 1)
    free = np.concatenate([np.zeros(7), v])[:, None]
    turn = np.concatenate([np.repeat(turn[:1], 7, 0), turn])
    temple = np.interp(np.abs(turn), [38, 50], [0, 1])  # there it hangs clear of the lashes
    p, n = hung(turn, y, share, .0030 * share - .0035 * free * (y < 1.490) * (1 - 2 * temple) + .0014 * (1 - (number % 2) * 2) * free)

    def colours(a, b, s, t):
        im = flat(a, BASE)
        q = places(p, s, t)
        y = q[..., 1]
        angle = np.degrees(np.arctan2(-(q[..., 0] - MID[0]), -(q[..., 2] - MID[2])))
        for k in range(1, len(TIPS)):
            wedge(im, angle, y, feet[k], high[k] - .004, high[k] + .016 + .020 * noise(k, 55), 1.5, DEEP)
        for k, at in enumerate((-44, -13, -2.5, 4, 24, 41)):
            wedge(im, angle, y, at, 1.466, 1.492 + .014 * noise(k, 58), 1.1, DARK)
        lay(im, y < 1.4690 + .004 * wave(angle / 11 + 50, 56), DARK)
        return lit(im, q)
    return p, n, colours, turn[-1]


# The long lock before the ear: height, its back edge, its front edge (metres along the head), how far out its middle and its front edge lie.
LONG = ((1.585, -.006, -.026, None, None), (1.560, .000, -.036, None, None), (1.530, .004, -.0420, None, None), (1.500, .0040, -.0490, None, None), (1.475, .0000, -.0550, .1020, .0745), (1.450, -.0015, -.0515, .1015, .0725), (1.425, -.0015, -.0475, .0985, .0680),
        (1.402, -.0020, -.0465, .0940, .0660), (1.385, -.0070, -.0455, .0885, .0640), (1.367, -.0165, -.0450, .0845, .0635), (1.352, -.0280, -.0455, .0825, .0665), (1.336, -.0455, -.0468, .0815, .0805))


def long_lock(sign):
    """A narrow curtain from the crown past the corner of the eye to one sharp point under the jaw."""
    u = np.array([0, .10, .38, .70, .92, 1.])
    rows = []
    for y, behind, ahead, middle, front in LONG:
        z = behind + (ahead - behind) * u
        k = np.arccos(np.clip((y - MID[1]) / (CROWN - MID[1]), 0, 1) ** (1 / .92))
        s = np.sin(k) ** .86
        deep = np.where(z < MID[2], AHEAD, BEHIND)
        x = WIDE * np.sqrt((s ** 2 - ((z - MID[2]) / deep) ** 2).clip(.0004))
        x = x + np.interp(y, [1.53, 1.575], [.0055, -.003]) - .0045 * np.array([1, 0, 0, 0, 0, 1]) * (y < 1.55)
        if middle:
            x = np.minimum(x, middle + .0015) if y > 1.47 else np.interp(u, [0, .10, .38, .70, .92, 1], [middle - .010 * min(1, (y - 1.336) / .016), middle - .002, middle, middle * .72 + front * .28 + .004, front + .0035, front])
        rows.append(np.stack([sign * x, np.full(6, y), z], 1))
    p = np.array(rows)
    n = unit((p - MID) * [1, 0, 1] / [WIDE ** 2, 1, AHEAD ** 2] + np.array([0, 1., 0]) * ((p[..., 1:2] - MID[1]).clip(0) / (CROWN - MID[1]) ** 2))
    # Its front half is turned to the face, as it hangs: with the skull's round alone the whole lock was in the neons' rim at night.
    face = np.interp(u, [0, .10, .38, .70, 1], [.02, .10, .52, .80, .92])
    n = unit(n + (np.stack([sign * np.sqrt(1 - face ** 2), 0 * u, -face], 1) - n) * np.interp(p[..., 1:2], [1.470, 1.530], [1, 0]))

    def colours(a, b, s, t):
        im = flat(a, BASE)
        q = places(p, s, t)
        y = q[..., 1]
        wedge(im, s, y, .34, 1.35, 1.452, .10, DARK)
        wedge(im, s, y, .70, 1.35, 1.430, .09, DARK)
        lay(im, y < 1.372 + .020 * wave(s * 3.3, 57 + sign), DARK)
        lay(im, ((s < .035) | (s > .965)) & (y < 1.545), DEEP)
        return lit(im, q)
    return p, n, colours, np.full(6, -sign * 68.)


def backed(made, deep, turned=False):
    """The other side of a strip that hangs free: dark, `deep` metres behind its middle and one with it at its edges, so it is a thin body and not a film."""
    p, n, _, turn = made
    u, v = np.linspace(-1, 1, p.shape[1]), np.linspace(-1, 1, p.shape[0])
    k = ((1 - np.abs(u) ** 4) * (1 - np.abs(v[:, None]) ** 6))[..., None]
    way = np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1))  # its own, not the one it is lit with
    back = p - unit(way * np.sign((way * n).sum())) * deep * k
    way = -1 if turned else 1  # mirrored columns: with the same diagonals a square one's corners lie on the corners in front of them
    return back[:, ::way], -n[:, ::way], lambda a, b, s, t: flat(a, DEEP), turn[::way]


def cap():
    """A closed surface under the hair, so no skin shows between the locks and no sky behind them: the crown and the mane's inside."""
    half = np.array([0, 20, 40, 62, 76, 88, 99, 102, 118, 135, 150, 165, 180.])
    angles = np.concatenate([half, 360 - half[-2::-1]])
    turn = 180 - np.abs(angles - 180)
    end = np.interp(turn, [0, 40, 62, 78, 88, 99, 100, 180], [1.506, 1.504, 1.492, 1.486, 1.486, 1.480, 0, 0])
    end = np.where(end < 1.3, hem(angles) + .009, end)
    p, n = np.empty((8, len(angles), 3)), np.empty((8, len(angles), 3))
    for k, (a, e) in enumerate(zip(angles, end)):
        side = np.clip(abs(a - 180) / 90, 0, 1)
        behind = np.clip((82 - abs(a - 180)) / 10, 0, 1)
        p[:, k], n[:, k] = path(a, e, -.007, rows=8, start=.0, tuck=(.033 - .010 * side) * behind, full=.004 * side * behind)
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


FRINGE, STILL = 4, (2, 3, 8, 9, 14, 15, 16, 17)  # their numbers among the sheets: the fringe, and what never swings
SWAY = .05  # how much of the chains' swing the fringe takes
CLOSED = 2, 3, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17  # the strips with another side
DENSE = .30, .30, .15, .15, .92, .92, .70, .70, .10, .10, .10, .10, .30, .30, .15, .15, .10, .10  # how fine the picture of each sheet is


def grown(figure, held=()):
    """Puts the new hair in place of the old; returns its part. `held`: sheets fixed in the hair (sensors, clip): a helmet takes them off with it."""
    chains, head = springs(figure), figure.bone('C_Head')
    made = [wing(-1, 0), wing(1, 0), filling(-1, False), filling(1, False), fringe(), mane(), long_lock(-1), long_lock(1)]
    made += [backed(made[2], .003, True), backed(made[3], .003, True), backed(made[6], .004), backed(made[7], .004), wing(-1, 1), wing(1, 1)]
    made += [filling(-1, True), filling(1, True), *(backed(filling(sign, True), .003, True) for sign in (-1, 1))]  # (points, normals, painter, angle of the whole or of each column)
    shown = [sheets.Sheet(p, colour, f'pasmo {k}', min(DENSE[k], .90 * SIZE / sheets.DENSITY / sheets.Sheet(p, None).size()[0])) for k, (p, _, colour, _) in enumerate(made)]
    p, n = cap()
    shown.append(sheets.Sheet(p, lambda a, b, s, t: lay(flat(a, DEEP), t < .22, BASE), 'czepiec', .12))
    shown += held
    image, _ = sheets.picture(shown, SIZE)
    points, uv, t, which = sheets.joined(shown, SIZE)
    normal = np.concatenate([q[1].reshape(-1, 3) for q in made] + [n.reshape(-1, 3)])
    if held:
        normal = np.concatenate([normal, normals(points, t)[which > len(made)]])
    # Every triangle looks the way its normals do.
    q = points[t]
    against = (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * normal[t].sum(1)).sum(1) < 0
    for k in CLOSED:  # a thin body has one outside: its triangles turn together
        on = which[t[:, 0]] == k
        against[on] = np.median(np.where(against[on], -1, 1)) < 0
    t[against] = t[against][:, ::-1]
    j, w = np.zeros((len(points), 4), int), np.zeros((len(points), 4))
    for k in range(len(shown)):
        on = np.nonzero(which == k)[0]
        if k < len(made) and k not in STILL:
            turn = np.broadcast_to(made[k][3], made[k][0].shape[:2]).ravel()
            if k == FRINGE:  # by the temples it lies on the face: only the middle swings
                turn = np.where(np.abs(turn) < 38, turn, np.nan)
                j[on[np.isnan(turn)]], w[on[np.isnan(turn)]] = [head, 0, 0, 0], [1, 0, 0, 0]
            for a in np.unique(turn[~np.isnan(turn)]):
                j[on[turn == a]], w[on[turn == a]] = weights(points[on[turn == a]], a, chains, head)
            if k == FRINGE:  # and that little: it lies on the brow
                w[on] = w[on] * SWAY + np.array([1 - SWAY, 0, 0, 0])
        else:
            j[on], w[on] = [head, 0, 0, 0], [1, 0, 0, 0]
    old = figure.part('HAIR')
    figure.parts[old.name] = Part(points, normal, uv, j, w, t, image, old.name, old.mesh, 'OPAQUE', True)
    return figure.parts[old.name]
