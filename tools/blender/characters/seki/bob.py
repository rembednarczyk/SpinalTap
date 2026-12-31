"""The bob as one closed shell stretched over the outlines of the drawing's sheet 2 (ADR-0132 E8s, round 8).

A place on it is an angle round the head, from the middle of the face (0) over her left side (90) to the nape (180), and a `level`: the height
the hair would hang to if it fell straight. The outlines give how far it lies from the middle there; its lower edge, with the face, the strands'
points and the ear's window, is one line drawn in those two numbers. Metres and degrees at rest.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial import Delaunay, cKDTree

from model import unit  # noqa: I001  (finds `sheets`)
import sheets

MID, CROWN = np.array([0, 1.474, .016]), 1.602
# Read off the drawing every centimetre: height, half its width from the front, how far it reaches to the face and to the nape in profile (millimetres from the ear's line).
OUTLINE = np.array((
    (1.6000, 26, 14, 30), (1.5965, 41, 29, 45), (1.5866, 57, 54, 66), (1.5767, 68, 72, 80), (1.5668, 77, 85, 90), (1.5569, 83.5, 94, 98), (1.5470, 88.5, 101, 104),
    (1.5371, 92.5, 106, 109), (1.5272, 96, 109, 113), (1.5173, 98.5, 111, 116), (1.5074, 100.5, 112, 119), (1.4975, 102, 112, 121), (1.4876, 103.5, 111, 122.5),
    (1.4777, 104.5, 110, 123.5), (1.4678, 105.5, 109, 124), (1.4579, 106, 108, 124.5), (1.4480, 106.5, 107, 124.5), (1.4381, 106.5, 106, 124.5), (1.4282, 106, 105, 124),
    (1.4183, 104, 104, 123.5), (1.4084, 100.5, 103, 123), (1.3985, 96.5, 102, 122), (1.3886, 92, 101, 120), (1.3787, 88, 100, 118), (1.3688, 84.5, 99, 116), (1.3589, 82, 98, 114), (1.3300, 78, 96, 110)))
SQUARE, SQUARE_BEHIND = 2.5, 2.15  # both are fuller than an ellipse (2): so the drawing in three quarters
# How much further than the outline the mass behind the ear stands off, by height: the sensors lie nearly flat in it.
BULK = PchipInterpolator([1.330, 1.360, 1.400, 1.440, 1.475, 1.515, 1.545, 1.575], [.0020, .0030, .0050, .0075, .0085, .0085, .0045, 0])


def smooth(v, lo, hi):
    k = np.clip((v - lo) / (hi - lo), 0, 1)
    return k * k * (3 - 2 * k)


def _rounds():
    y, w, a, b = np.concatenate([[(CROWN, 0, 0, 0)], OUTLINE]).T
    a, b = np.append(0, a[1:] / 1000 + MID[2]), np.append(0, b[1:] / 1000 - MID[2])
    return [PchipInterpolator(-y, v ** 2) for v in (w / 1000, a, b)]


ROUNDS = _rounds()


def hull(turn, y):
    """How far the hair lies from the middle at an angle and a height, by the outlines alone."""
    w, a, b = (np.sqrt(f(-np.clip(y, 1.33, CROWN)).clip(1e-10)) for f in ROUNDS)
    s, c = np.abs(np.sin(np.radians(turn))), np.cos(np.radians(turn))
    front = ((s / w) ** SQUARE + (np.abs(c) / a) ** SQUARE) ** (-1 / SQUARE)
    behind = ((s / w) ** SQUARE_BEHIND + (np.abs(c) / b) ** SQUARE_BEHIND) ** (-1 / SQUARE_BEHIND)
    a = np.abs((np.asarray(turn, float) + 180) % 360 - 180)
    return np.where(c > 0, front, behind) + BULK(np.clip(y, 1.33, 1.575)) * smooth(a, 64, 104) * (1 - smooth(a, 140, 172))


# The curtain before the ear lies on the cheek: how far from the middle its front edge is, by height.
CHEEK = PchipInterpolator([1.330, 1.350, 1.380, 1.410, 1.440, 1.470, 1.490, 1.510, 1.530], [.0850, .0865, .0900, .0950, .1000, .1055, .1125, .1190, .1240])
EDGE = 42.  # the angle of that edge
# Behind, the last centimetres roll in to the nape: by the angle from the face, the height where they begin, how far down and how far in they go.
ROLL = {90: (1.4090, .0375, .0060), 100: (1.4110, .0410, .0160), 110: (1.4240, .0539, .0290), 125: (1.4320, .0594, .0400), 145: (1.4370, .0640, .0460), 165: (1.4380, .0622, .0470), 180: (1.4380, .0588, .0470)}
_roll = [PchipInterpolator(list(ROLL), v) for v in zip(*ROLL.values())]
HOLLOW = .012  # so near the ear's rim the shell has no inside (metres); further off the far side is seen from within when the mass behind goes up
FRONT_OF_EAR = 83.4  # the angle of the curtain's back edge at the ear
# The ear's rim, seen from the side: (how far behind the face's plane, height), and how far from the middle hair lies that goes under it.
RIM = np.array([(.0168, 1.4626), (.0266, 1.4598), (.0314, 1.4472), (.0314, 1.4360), (.0280, 1.4276), (.0182, 1.4206), (.0128, 1.4166), (.0072, 1.4212), (.0040, 1.4330), (.0066, 1.4490), (.0112, 1.4556)])
UNDER_EAR = PchipInterpolator([1.390, 1.400, 1.410, 1.420, 1.430, 1.440, 1.455, 1.470, 1.480], [.0850, .0770, .0710, .0700, .0755, .0800, .0825, .0880, .0925])
AT_EAR = .092  # how far from the middle the ear lies


def off_ear(a, level):
    """Metres from the ear's rim on the head's side; less than nothing inside it."""
    q = np.stack([np.tan(np.radians(np.clip(a, 40, 140) - 90)) * AT_EAR + MID[2], np.asarray(level, float)], -1)
    far = np.full(q.shape[:-1], np.inf)
    for p, e in zip(RIM, np.roll(RIM, -1, 0)):
        d = e - p
        k = (((q - p) @ d) / (d @ d)).clip(0, 1)
        far = np.minimum(far, np.linalg.norm(q - p - k[..., None] * d, axis=-1))
    return np.where(inside(RIM, q.reshape(-1, 2)).reshape(far.shape), -far, far)


def lift(turn, level, cheek=True):
    """Places on the shell; without `cheek` it does not bend in to the face nor under the ear, as it is lit."""
    turn, level = np.broadcast_arrays(np.asarray(turn, float), np.asarray(level, float))
    a = np.abs((turn + 180) % 360 - 180)
    start, down, into = (f(np.clip(a, 90, 180)) for f in _roll)
    round_ = smooth(a, 90, 118)
    phi = ((start - level) / (np.pi / 2 * np.sqrt((down ** 2 + into ** 2) / 2))).clip(0, 1.25) * np.pi / 2
    y = level + round_ * (start - down * np.sin(phi) - level) * (level < start)
    r = hull(turn, np.where(level < start, level + round_ * (start - level), level)) - round_ * into * (1 - np.cos(phi))
    near = smooth(a, 26, EDGE) * (1 - smooth(a, EDGE, 60)) * (level < 1.53) * cheek
    r = r + np.minimum(CHEEK(np.clip(level, 1.33, 1.53)) - r, 0) * near
    # The curtain's back edge lies on the ear; behind it the hair goes under the ear's rim, so that the whole ear lies on it.
    r = r - (.0160 * smooth(a, 66, FRONT_OF_EAR) + .0110 * smooth(a, FRONT_OF_EAR - 4, FRONT_OF_EAR)) * np.exp(-((level - 1.4400) / .030) ** 4) * (1 - smooth(a, FRONT_OF_EAR + 3, 95.8)) * cheek
    # From the rim out it rises evenly, so that from behind the mass uncovers the whole rim at once and not in pieces; over the ear it is back under the sensor sooner.
    by_ear = (1 - smooth(off_ear(a, level), .0030, .0234 - .0074 * smooth(level, 1.452, 1.470))) * smooth(a, FRONT_OF_EAR - 1, FRONT_OF_EAR + 4) * cheek
    r = r + np.minimum(UNDER_EAR(np.clip(level, 1.39, 1.48)) - r, 0) * by_ear
    x, z = -np.sin(np.radians(turn)) * r, -np.cos(np.radians(turn)) * r
    y = y - .0035 * np.exp(-(x / .010) ** 2) * smooth(y, CROWN - .030, CROWN - .012)  # the parting sinks a little
    return np.stack([MID[0] + x, y, MID[2] + z], -1)


# A flat map of it: the crown in the middle, the way along the hair outwards. Everything is cut and painted there.
_y = CROWN - np.linspace(0, 1, 800) ** 2 * (CROWN - 1.326)
_r = hull(np.array([0, 60, 90, 130, 180.])[:, None], _y).mean(0)
_far = np.concatenate([[0], np.cumsum(np.hypot(np.diff(_y), np.diff(_r)))])
REACH = _far[-1]


def on_map(turn, level):
    far = np.interp(-np.asarray(level, float), -_y, _far)
    return np.stack([np.sin(np.radians(turn)) * far, np.cos(np.radians(turn)) * far], -1)


def off_map(q):
    far = np.hypot(q[..., 0], q[..., 1])
    return np.degrees(np.arctan2(q[..., 0], q[..., 1])), np.interp(far, _far, _y)


# The fringe from her right to her left: the strands' points (millimetres from the middle, height, half the width of a blunt end) and the feet of
# the slits between them. By the temples each is longer than the one before, in an arc that ends in the curtain.
TIPS = ((-62.5, 1.4635, 0), (-54.5, 1.4705, 0), (-45.8, 1.4745, 0), (-36.5, 1.4735, 0), (-27.7, 1.4629, 0), (-15.4, 1.4698, 0), (-0.7, 1.458, 7.5), (11.8, 1.4629, 0), (18.1, 1.4715, 0),
        (26.5, 1.4654, 0), (38.5, 1.4748, 0), (46.8, 1.4752, 0), (55.0, 1.4705, 0), (63.0, 1.4640, 0))
SLITS = (-66.5, 1.4780), (-58.8, 1.4835), (-50.4, 1.4880), (-41.0, 1.4906), (-31.1, 1.4862), (-21.3, 1.5034), (-9.8, 1.4801), (7.8, 1.4801), (15.2, 1.4826), (21.3, 1.4862), (34.5, 1.5107), (43.0, 1.4899), (51.0, 1.4872), (59.2, 1.4830), (66.8, 1.4780)
# From the curtain's front edge back to the ear and on to the nape: (angle, level, is it a point). Past 100 degrees the points lie where `low` says.
SIDE = ((41.6, 1.440, 0), (41.2, 1.400, 0), (39.8, 1.362, 0), (42.8, 1.3390, 1), (46.8, 1.3465, 0), (49.5, 1.3520, 0), (53.0, 1.3510, 0), (57.5, 1.3500, 1), (61.5, 1.3555, 0), (67.0, 1.3585, 0), (73.0, 1.3610, 0),
        (78.5, 1.3625, 0), (81.5, 1.3700, 0), (86.0, 1.3660, 0), (91.0, 1.3650, 1), (95.0, 1.3730, 0), (100.0, 1.3665, 1))
TURNED = .74  # how much of the quarter round the strands behind go in


def fringe_line():
    """[(angle, level)] of the fringe's edge, from her right temple to her left."""
    fan = np.linspace(-60, 60, 481)
    x = -lift(fan, 1.474)[:, 0] * 1000  # her left is +
    side = lambda mm: float(np.interp(mm, x, fan))
    v, line_ = np.linspace(0, 1, 5)[1:], []
    for k, (mm, end, blunt) in enumerate(TIPS):
        (a, ya), (b, yb) = SLITS[k], SLITS[k + 1]
        for foot, y0, to, order in ((a, ya, mm - blunt, 1), (b, yb, mm + blunt, -1)):
            way = [(side(foot + (to - foot) * s ** 1.4), y0 + (end + (.0012 if blunt else 0) - y0) * s) for s in v]
            line_ += ([(side(foot), y0)] + way) if order > 0 else way[::-1][0 if blunt else 1:]
    return line_ + [(side(SLITS[-1][0]), SLITS[-1][1])]


def noise(k, seed=0):
    x = np.sin((np.asarray(k, float) + 1) * 127.1 + seed * 311.7) * 43758.5453
    return x - np.floor(x)


def low(a):
    """The level of the strands' points behind the ear."""
    start, down, into = (float(f(np.clip(a, 90, 180))) for f in _roll)
    return float(np.interp(a, [100, 122], [1.3665, start - TURNED * np.pi / 2 * np.sqrt((down ** 2 + into ** 2) / 2)]))


def side_line(sign):
    """The same for one side, from the temple to the nape, `sign` 1 for her left; behind, small uneven strands."""
    out_ = [(a, y) for a, y, _ in SIDE]
    at, k = 104., 0
    out_.append((at, low(at) + .0070))
    while True:
        wide = 8.5 + 6.0 * noise(k, 41 + sign)
        point, foot = at + wide * (.35 + .3 * noise(k, 42 + sign)), at + wide
        if foot > 176:
            break
        out_ += [(point, low(point) - .0020 * noise(k, 43 + sign)), (foot, low(foot) + .0050 + .0055 * noise(k, 44 + sign))]
        at, k = foot, k + 1
    return [(sign * a, y) for a, y in out_]


def window(sign):
    """The ear's: the curtain's straight edge before it, behind it a line under the ear's rim."""
    middle = RIM.mean(0)
    q = middle + (RIM - middle) * (1 - np.array([.0010, .0016, .0034, .0036, .0034, .0024, .0014, .0014, 0, 0, .0010]) / np.linalg.norm(RIM - middle, axis=1))[:, None]
    a = 90 + np.degrees(np.arctan2(q[:, 0] - MID[2], AT_EAR))
    a = np.where(np.arange(len(q)) > 7, FRONT_OF_EAR, a)
    return [(sign * b, h) for b, h in zip(a, q[:, 1])]


def dense(ring, step):
    """A closed line on the map with a point at least every `step`."""
    out_ = []
    for p, q in zip(ring, np.roll(ring, -1, 0)):
        n = max(1, int(np.ceil(np.linalg.norm(q - p) / step)))
        out_ += [p + (q - p) * k / n for k in range(n)]
    return np.array(out_)


def inside(ring, q):
    x, y = q[:, 0], q[:, 1]
    on = np.zeros(len(q), bool)
    for (ax, ay), (bx, by) in zip(ring, np.roll(ring, -1, 0)):
        with np.errstate(divide='ignore', invalid='ignore'):
            on ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
    return on


def rings():
    front, left, right = fringe_line(), side_line(1), side_line(-1)
    nape = [(180., low(180) + .0050)]
    return [dense(on_map(*np.array(r).T), step) for r, step in ((front + left + nape + right[::-1], .012), (window(1), .02), (window(-1), .02))]


def cut(rings_, ring_step, angle_step, clear):
    """(points on the map, triangles, the lines as they were laid): the map inside the outer line and outside the others."""
    fars = np.append(np.arange(.011, REACH, ring_step), [])
    grid = [np.zeros((1, 2))]
    for k, far in enumerate(fars):
        n = int(round(360 / angle_step * min(1, .25 + far / .09)))
        a = np.radians((np.arange(n) + .5 * (k % 2)) * 360 / n)
        grid.append(np.stack([np.sin(a), np.cos(a)], 1) * far)
    grid = np.concatenate(grid)
    if ring_step < .02:  # round the ear the shell turns in sharply: rows of its own there
        turn, level = off_map(grid)
        near = (off_ear(np.abs(turn), level) < .0300) & (np.abs(turn) > FRONT_OF_EAR)
        out_, rows = unit(RIM - RIM.mean(0)), []
        for far, step in ((.0045, .0085), (.0105, .0105), (.0175, .0130), (.0255, .0150)):
            q = dense(RIM + out_ * far, step)
            a = 90 + np.degrees(np.arctan2(q[:, 0] - MID[2], AT_EAR))
            q, a = q[a > FRONT_OF_EAR + 2], a[a > FRONT_OF_EAR + 2]
            rows += [on_map(sign * a, q[:, 1]) for sign in (-1, 1)]
        grid = np.concatenate([grid[~near], *rows])
    while True:
        edge = np.concatenate(rings_)
        ok = inside(rings_[0], grid) & ~np.any([inside(r, grid) for r in rings_[1:]], 0) & (cKDTree(edge).query(grid)[0] > clear)
        p = np.concatenate([edge, grid[ok]])
        t = Delaunay(p).simplices
        middle = p[t].mean(1)
        t = t[inside(rings_[0], middle) & ~np.any([inside(r, middle) for r in rings_[1:]], 0)]
        have = {tuple(sorted(e)) for q in t for e in ((q[0], q[1]), (q[1], q[2]), (q[2], q[0]))}
        # Where a piece of the line is not a triangle's side, it gets a point in its middle and all is laid again.
        n, more, lacking = 0, [], False
        for r in rings_:
            row = []
            for k in range(len(r)):
                row.append(r[k])
                if tuple(sorted((n + k, n + (k + 1) % len(r)))) not in have:
                    row.append((r[k] + r[(k + 1) % len(r)]) / 2)
                    lacking = True
            more.append(np.array(row))
            n += len(r)
        if not lacking:
            return p, t, rings_
        rings_ = more


def round_about(q, t):
    """Triangles of the map all turned one way: up out of the head."""
    a, b = q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]
    return np.where((a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0] > 0)[:, None], t, t[:, ::-1])


EDGE_THICK = .0012


class Shell(sheets.Sheet):
    """Outside and inside with one common edge; its picture is the map, the inside takes the dark of the map's corner."""

    def __init__(self, paint, dense_):
        edge = rings()
        outer, t, edge = cut(edge, .0130, 8.6, .0045)
        inner, u, same = cut(edge, .026, 17, .010)
        assert len(np.concatenate(edge)) == len(np.concatenate(same))  # the inside added nothing to the common line
        self.turn, self.level = (np.concatenate(v) for v in zip(off_map(outer), off_map(inner)))
        far = np.concatenate([np.zeros(len(outer)), cKDTree(np.concatenate(edge)).query(inner)[0]])
        self.out = np.arange(len(outer) + len(inner)) < len(outer)
        self.n = way(self.turn, self.level)
        p = lift(self.turn, self.level) - self.n * np.where(self.out, 0, np.interp(far, [0, .012, .030], [EDGE_THICK, .0045, .0060]))[:, None]
        self.map = np.concatenate([outer, np.full((len(inner), 2), -REACH * .985)])
        t = round_about(outer, t)
        sides = {(a, b) for v in t for a, b in ((v[0], v[1]), (v[1], v[2]), (v[2], v[0]))}
        rim, n, o = [], 0, len(outer)
        for ring in edge:  # the thin side between the two, along every line of the edge
            for k in range(len(ring)):
                a, b = n + k, n + (k + 1) % len(ring)
                if (a, b) in sides:
                    a, b = b, a
                rim += [(a, b, a + o), (b, b + o, a + o)]
            n += len(ring)
        # Round the ear nobody sees the inside: its long triangles would come out through the hollow behind the rim.
        hollow = (off_ear(np.abs(self.turn[o:]), self.level[o:]) < HOLLOW) & (np.abs(self.turn[o:]) > FRONT_OF_EAR - 3) & (self.level[o:] > 1.402)
        u = u[~hollow[u].all(1)]
        self.t = np.concatenate([t, round_about(inner, u)[:, ::-1] + len(outer), rim])
        # Outside it is lit by its own way out, inside by the other way; the inside's edge looks along the shell, or the thin side had no light of its own.
        q = p[np.array(rim)]
        side = np.zeros_like(p)
        for c in range(3):
            np.add.at(side, np.array(rim)[:, c], -np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]))
        on = ~self.out & (np.abs(side).sum(1) > 0)
        self.lit = np.where(self.out[:, None], self.n, -self.n)
        self.lit[on] = unit(unit(side[on]) * .8 - self.n[on] * .6)
        super().__init__(p, paint, 'włosy', dense_)

    def size(self):
        return 2 * REACH, 2 * REACH

    def triangles(self):
        return self.t

    def shares(self):
        return tuple((self.map / REACH / 2 + .5).T)


def way(turn, level, cheek=True):
    """The way out of the shell at a place."""
    d, e = .4, .0008
    n = np.cross(lift(turn + d, level, cheek) - lift(turn - d, level, cheek), lift(turn, level - e, cheek) - lift(turn, level + e, cheek))
    n = unit(n)
    out_ = lift(turn, level) - MID
    n = n * np.sign((n * out_).sum(-1, keepdims=True))
    return np.where((np.asarray(level) > CROWN - .0015)[..., None], np.array([0, 1., 0]), n)
