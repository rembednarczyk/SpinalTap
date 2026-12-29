"""The shirt's yoke and its lying collar round the new neck (ADR-0132 E3b).

The donor's shirt is one closed skin. It is cut once, along a cone round the neck; the yoke starts on the very points of
that cut and runs in under the neck's skin, so nothing can gape between them, whatever the collar over it does. The
collar is a folded sheet with a turned-in edge: high at the nape and on his left, low under the ports on his right.
Lengths in the head's centimetres (`headmesh`), angles round the neck's axis from the throat to his right.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from headmesh import curve, grid, normals, unit
from headmesh import smoothstep as ss

AXIS = np.array([0., 0., -2.2])  # the neck's axis at the collar
CONE = -13.0, .66  # the cut: y = CONE[0] + CONE[1] * (distance from the axis)
SLEEVE = 13.0  # |x| from which the cloth is a sleeve, not a collar
# How far the shoulders come down, by |x|: his left, then his right with the ports; so they fall away from the collar.
DROP_X, DROPS = (4, 9, 13, 16, 20, 24), ((0, 1.6, 1.9, 1.4, .5, 0), (0, 2.5, 2.7, 1.9, .7, 0))
BASE = -14.0  # the height where the drop starts
# The fold's height round the neck: (degrees from the throat, cm) on his left and on his right.
FOLD = (((0, -6.8), (12, -6.6), (45, -4.9), (90, -2.7), (135, -.9), (180, -.2)), ((0, -6.8), (12, -6.7), (60, -6.75), (102, -6.75), (125, -4.9), (152, -1.4), (180, -.2)))
# How far the skin comes out of its place when the clips turn the head, by the height of the place.
ROOM_Y, ROOM = (-7, -5.5, -4.5, -3.5, -2.5, -1.5, -.5, .5), (.15, .18, .25, .5, .8, 1.2, 1.4, 1.6)
FRONT, FRONT_MORI = 1.6, 1.0  # and how much further in front, where the chest moves it: on Mori's long neck the whole left a dark slit round the throat
OPEN, COLUMNS, LIFT = .17, 52, .30  # radians to the collar's front edges, its columns, cm it lies over the shirt
CORE = AXIS + [0, -16, 0]  # the middle of the chest, from which the cloth is looked at
AROUND = 48  # points of the yoke's rings
PLACKET = 22.0  # degrees each side of the throat where the shirt shows between the vest's edges
VEST = (.146, .43), (.39, .39)  # plain places of the vest in the donor's shirt picture: the back's, the front's
SWATCH = 340, 8, 688, 150  # px of 1024 in that picture, free since the donor's collar is cut away: the new one's cloth
CLOTH, SHADE, THREAD = (250, 247, 250), (176, 182, 218), (122, 126, 158)


def polar(p):
    """(angle from the front to his right in radians, distance) round the neck's axis."""
    d = p - AXIS
    return np.arctan2(d[..., 0], d[..., 2]), np.hypot(d[..., 0], d[..., 2])


def point(a, r, y):
    a, r, y = np.broadcast_arrays(a, r, y)
    return np.stack([AXIS[0] + r * np.sin(a), y, AXIS[2] + r * np.cos(a)], -1)


def drop_shoulders(p):
    """Points of the shirt or the skin with the shoulders brought down."""
    x, y = np.abs(p[:, 0]), p[:, 1]
    down = np.where(p[:, 0] < 0, np.interp(x, DROP_X, DROPS[0]), np.interp(x, DROP_X, DROPS[1]))
    return p - np.stack([0 * x, down * ss(BASE, -2.5, y), 0 * x], 1)


def cut(p, t, fields):
    """Cuts a closed mesh along the cone and drops the inside: (points' fields, triangles, the longest loop of the cut in order).

    `fields`: arrays with a row a point, the points themselves first. A loop is a list of places (points at one place
    are one there: the donor's picture has seams), each the number of one of its points.
    """
    _, r = polar(p)
    over = np.where(np.abs(p[:, 0]) > SLEEVE, -1, p[:, 1] - CONE[0] - CONE[1] * r)
    _, place = np.unique(p.round(3), axis=0, return_inverse=True)
    place = place.ravel()
    extra, made, tri, at, links = [[] for _ in fields], {}, [], {}, {}

    def cross(i, j):
        i, j = min(i, j), max(i, j)
        if (i, j) not in made:
            k = over[i] / (over[i] - over[j])
            for f, e in zip(fields, extra):
                e.append(f[i] * (1 - k) + f[j] * k)
            made[i, j] = len(p) + len(made)
        spot = min(place[i], place[j]), max(place[i], place[j])
        at.setdefault(spot, made[i, j])
        return made[i, j], spot
    for corner in t:
        out = [over[i] > 0 for i in corner]
        if all(out):
            continue
        if not any(out):
            tri.append(list(corner))
            continue
        ring, ends = [], []
        for k in range(3):
            i, j = int(corner[k]), int(corner[(k + 1) % 3])
            if not out[k]:
                ring.append(i)
            if out[k] != out[(k + 1) % 3]:
                new, spot = cross(i, j)
                ring.append(new)
                ends.append(spot)
        tri += [[ring[0], ring[k], ring[k + 1]] for k in range(1, len(ring) - 1)]
        if ends[0] != ends[1]:
            links.setdefault(ends[0], []).append(ends[1])
            links.setdefault(ends[1], []).append(ends[0])
    return [np.concatenate([f, np.array(e)]) for f, e in zip(fields, extra)], np.array(tri), [at[k] for k in longest(links)]


def longest(links):
    """The longest closed walk over {place: its two neighbours}."""
    best, left = [], dict(links)
    while left:
        walk = [next(iter(left))]
        while True:
            follow = [k for k in left.pop(walk[-1]) if k in left]
            if not follow:
                break
            walk.append(follow[0])
        best = max(best, walk, key=len)
    return best


def zip_loops(a, b, at):
    """Triangles between two loops of point numbers, `at` a row (angle) a point; both run the same way round from the throat."""
    i, j, out = 0, 0, []
    ends = lambda q, k: at[q[k % len(q)]] + 2 * np.pi * (k // len(q))
    while i < len(a) or j < len(b):
        if j == len(b) or (i < len(a) and ends(a, i + 1) <= ends(b, j + 1)):
            out.append([a[i % len(a)], a[(i + 1) % len(a)], b[j % len(b)]])
            i += 1
        else:
            out.append([a[i % len(a)], b[(j + 1) % len(b)], b[j % len(b)]])
            j += 1
    return np.array(out)


def fold_y(a):
    """The fold's height at the angles `a`."""
    c = np.degrees(np.abs((np.asarray(a) + np.pi) % (2 * np.pi) - np.pi))
    left, right = (curve(np.array(k), 12) for k in FOLD)
    return np.where(np.sin(a) < 0, np.interp(c, left[:, 0], left[:, 1]), np.interp(c, right[:, 0], right[:, 1]))


def seam_y(a):
    """Where the cloth meets the neck, out of sight behind the stand; at the nape the stand is taller."""
    return np.minimum(fold_y(a) - 1.5 + .9 * ss(.6, .95, np.cos(a)), -3.2)


class Fason:
    """A cut of the collar as the element of ADR-0132 E3e takes it: how high it folds and where its foot stands, both by the angle."""

    def __init__(self, fold=fold_y, seam=seam_y, front=FRONT_MORI):
        self.fold, self.seam, self.front = fold, seam, front


def room(a, y, front=FRONT_MORI):
    """How far the collar stands off the skin at rest: as far as the clips move the neck; in front, as far as the chest does."""
    return np.interp(y, ROOM_Y, ROOM) + front * ss(.35, 1, np.cos(a))


def inner_at(neck, a, y, front=FRONT_MORI):
    """The inside of the stand: its distance from the axis."""
    return neck(a, y) + room(a, y, front)


def yoke(p, w, loop, neck, chest, skin):
    """The cloth from the cut to the neck, which its inner edge goes with: (the loop in order, points, weights, triangles), the loop's own points first."""
    a, _ = polar(p[loop])
    first = int(np.argmin(a))
    loop = np.roll(loop, -first)
    if np.unwrap(np.roll(a, -first))[-1] < a[first]:
        loop = np.roll(loop[::-1], 1)
    a, r1 = polar(p[loop])
    n = AROUND
    b = -np.pi + 2 * np.pi * np.arange(n) / n
    wide = lambda v: np.interp(b, np.concatenate([a - 2 * np.pi, a, a + 2 * np.pi]), np.tile(v, 3))
    edge_r, edge_y = wide(r1), wide(p[loop][:, 1])
    edge_w = np.stack([wide(w[loop][:, k]) for k in range(w.shape[1])], 1)
    seam = seam_y(b)
    hole = neck(b, seam) + room(b, seam) + .15
    p, w = [p[loop]], [w[loop]]
    for k in (.86, .62, .36, .14, 0):
        p.append(point(b, hole + (edge_r - hole) * k, seam + (edge_y - seam) * k))
        own = ss(.36, -.12, k)
        w.append((chest + (edge_w - chest) * ss(0, 1, k)) * (1 - own) + skin(p[-1]) * own)
    p.append(point(b, neck(b, seam - .1) - .35, seam - .1))
    w.append(skin(p[-1]))
    p, w = np.concatenate(p), np.concatenate(w)
    row = lambda k: list(range(len(loop) + k * n, len(loop) + (k + 1) * n))
    at = np.concatenate([a, np.tile(b, 6)])
    t = np.concatenate([zip_loops(list(range(len(loop))), row(0), at)] + [grid(2, n, True) + len(loop) + k * n for k in range(5)])
    return loop, p, w, t


def coloured(p, n, w, t, inner):
    """The yoke's points once more for every colour that meets in them: the vest's front and back, the shirt's in the opening and
    in the triangles after the first `inner`, under the collar."""
    middle = p[t].mean(1)
    a, _ = polar(middle)
    inside = (np.abs(a) < np.radians(PLACKET)) | (np.arange(len(t)) >= inner)
    kind = np.where(inside, 2, np.where(np.cos(a) > .15, 1, 0))
    key, back = np.unique(np.column_stack([t.ravel(), np.repeat(kind, 3)]), axis=0, return_inverse=True)
    uv = np.array([*VEST, cloth_uv(.5, .55)])[key[:, 1]]
    return p[key[:, 0]], n[key[:, 0]], w[key[:, 0]], uv, back.reshape(-1, 3)


def cloth_uv(along, down):
    """The place in the collar's swatch: `along` the edge 0..1 and `down` from the fold's inside (0) to the leaf's edge (1)."""
    x0, y0, x1, y1 = SWATCH
    return np.stack(np.broadcast_arrays((x0 + 6 + (x1 - x0 - 12) * np.asarray(along)) / 1024, (y0 + 6 + (y1 - y0 - 12) * np.asarray(down)) / 1024), -1)


FOLD_AT = .30  # `down` at the fold: above it the stand, under it the leaf


def paint_cloth(picture):
    """The donor's shirt picture (RGBA) with the collar's cloth in the swatch: shade inside the stand and under the fold, a seam along the edge."""
    x0, y0, x1, y1 = SWATCH
    k = picture.width // 1024
    w, h = (x1 - x0) * k, (y1 - y0) * k
    down = (np.arange(h) - 6 * k) / (h - 12 * k)
    tone = .8 * ss(FOLD_AT, .05, down) + .55 * np.exp(-((down - FOLD_AT - .03) / .035) ** 2) + .30 * ss(.75, 1, down)
    rows = np.array(CLOTH) + (np.array(SHADE, float) - CLOTH) * tone.clip(0, 1)[:, None]
    im = Image.fromarray(np.repeat(rows[:, None], w, 1).round().astype(np.uint8), 'RGB')
    pen, seam = ImageDraw.Draw(im), int((6 + .86 * (y1 - y0 - 12)) * k)
    side = 16 * k
    pen.line([(side, int(.42 * h)), (side, seam), (w - side, seam), (w - side, int(.42 * h))], fill=THREAD, width=3 * k)
    out = picture.copy()
    out.paste(im.filter(ImageFilter.GaussianBlur(.6 * k)).convert('RGBA'), (x0 * k, y0 * k))
    return out


def section(p, t, a, far):
    """The cloth's outline in the half-plane at the angle `a`: rows (r, y) of where it cuts the triangles, up to the distance `far`."""
    d = p - AXIS
    side, r = d[:, 0] * np.cos(a) - d[:, 2] * np.sin(a), d[:, 0] * np.sin(a) + d[:, 2] * np.cos(a)
    i = t[:, [0, 1, 2]].ravel()
    j = t[:, [1, 2, 0]].ravel()
    on = (side[i] > 0) != (side[j] > 0)
    i, j = i[on], j[on]
    k = side[i] / (side[i] - side[j])
    q = np.stack([r[i] * (1 - k) + r[j] * k, p[i, 1] * (1 - k) + p[j, 1] * k], 1)
    return q[(q[:, 0] > 0) & (q[:, 0] < far) & (q[:, 1] > -22)]


def taut(start, q, long):
    """The way of a cloth pulled from `start` over the points `q` of an outline: (r, y) at the distances `long` along it."""
    line, q = [np.asarray(start, float)], q[q[:, 0] > start[0] - .8]
    way = np.pi / 2
    for _ in range(40):
        d = q - line[-1]
        far = np.hypot(d[:, 0], d[:, 1]) > 1e-3
        turn = np.where(far, np.arctan2(d[:, 1], d[:, 0]), -9)
        turn = np.where(turn > way + 1e-6, -9, turn)
        k = int(np.argmax(turn))
        if turn[k] < -np.pi * .55:
            break
        way = turn[k]
        line.append(q[k])
    line.append(line[-1] + [6 * np.cos(max(way, -1.5)), 6 * np.sin(max(way, -1.5))])
    line = np.array(line)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    return np.stack([np.interp(long, s, line[:, k]) for k in (0, 1)], 1)


def smooth(v, times=6):
    """Rows of columns, evened along the collar without moving its ends."""
    for _ in range(times):
        v = np.concatenate([v[:1], .25 * v[:-2] + .5 * v[1:-1] + .25 * v[2:], v[-1:]])
    return v


def leaf(p, t, w, neck, chest, cut=Fason()):
    """The folded collar over the cloth (p, t) with weights w: (points, weights, UVs, triangles). `cut`: Mori's by default."""
    from scipy.spatial import cKDTree
    a = np.concatenate([np.linspace(OPEN, .9, 9)[:-1], np.linspace(.9, 2 * np.pi - .9, COLUMNS - 16), np.linspace(2 * np.pi - .9, 2 * np.pi - OPEN, 9)[1:]])
    c = np.minimum(a, 2 * np.pi - a)  # from the throat round to the nape
    sg = np.where(a < np.pi, 1, -1)
    y = cut.fold(a)
    under_ports = ss(.75, 1.0, a) * ss(2.35, 2.0, a)
    long = 2.8 - .3 * under_ports + .9 * ss(1.9, 2.9, c) + 4.0 * ((1.2 - c) / (1.2 - OPEN)).clip(0) ** 2.2  # to a sharp point in front
    foot = cut.seam(a) - .05  # on the yoke: deeper it would hang under it, against the skin
    inner = lambda h: inner_at(neck, a, h, cut.front)
    rows = [(point(a, inner(foot) + .12, foot), 0), (point(a, inner((y + foot) / 2), (y + foot) / 2), .17), (point(a, inner(y) + .03, y - .10), .26),
            (point(a, inner(y) + .20, y), FOLD_AT)]
    fold = np.stack([inner(y) + .42, y - .10], 1)
    rows.append((point(a, *fold.T), FOLD_AT + .03))
    shares, ways = (.14, .36, .58, .80, 1.0), []
    for share in shares:
        turned = c + .36 * share * ss(1.1, OPEN, c)  # the points stand apart, the opening is a V
        got = np.array([taut(f, section(p, t, s * b, f[0] + 1.4 * cm), np.array([cm * share]))[0] for f, s, b, cm in zip(fold, sg, turned, long)])
        ways.append((sg * turned, smooth(got)))
    for (b, q), share in zip(ways, shares):
        rows.append((point(b, q[:, 0], q[:, 1]), FOLD_AT + .03 + (.94 - FOLD_AT) * share))
    pts = np.stack([q for q, _ in rows])
    top = pts[5:]
    out = np.stack([np.cross(np.gradient(top, axis=1)[k], np.gradient(pts[4:], axis=0)[k + 1]) for k in range(len(top))])
    out = unit(out)
    out *= np.sign((out * (top - CORE)).sum(-1, keepdims=True))
    pts[5:] = lift_off(top + out * LIFT * .5, p, t, LIFT * np.array([.4, .8, 1, 1, 1]), (2.2, 1.8, 1.3, .8, .45))
    b, r = polar(pts[5:])  # and it stays outside its own stand where the fold climbs to the nape
    least = np.where(pts[5:, :, 1] > cut.seam(b), inner_at(neck, b, pts[5:, :, 1], cut.front) + .30, 0)
    pts[5:] = point(b, np.maximum(r, least), pts[5:, :, 1])
    edge = pts[-1]
    beyond = unit(edge - pts[-2])
    hem = np.stack([edge + beyond * .05 - out[-1] * .12, edge - beyond * .1 - out[-1] * (LIFT - .02)])  # turned in, down to the cloth
    pts, down = np.concatenate([pts, hem]), np.array([d for _, d in rows] + [.98, 1.0])
    # the front ends: the same rows once more, sunk, so the sheet has no open side
    drop = np.stack([np.concatenate([np.tile([0., -.25, 0], (4, 1)), [[0, -.3, 0]], -out[:, k] * (LIFT + .25), np.zeros((2, 3))]) for k in (0, -1)], 1)
    pts = np.concatenate([pts[:, :1] + drop[:, :1], pts, pts[:, -1:] + drop[:, 1:]], 1)
    share = np.concatenate([[0], np.linspace(0, 1, len(a)), [1]])
    n = pts.shape[1]
    uv = cloth_uv(share[None, :], down[:, None]).reshape(-1, 2)
    flat = pts.reshape(-1, 3)
    far, near = cKDTree(p).query(flat, k=6)
    near_w = (w[near] / (far[..., None] + .3)).sum(1) / (1 / (far[..., None] + .3)).sum(1)
    k = np.repeat(np.array([0, 0, 0, 0, .1, .3, .6, .85, 1, 1, 1, 1]), n)[:, None]
    return flat, chest * (1 - k) + near_w * k, uv, grid(len(pts), n)


def reach(way, p, t):
    """How far from CORE the cloth lies in the directions `way`: its last crossing of each ray, 0 with none."""
    a, e1, e2 = p[t[:, 0]] - CORE, p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    s1, s2, best = np.cross(-a, e1), (np.cross(-a, e1) * e2).sum(1), np.zeros(len(way))
    for k, d in enumerate(way):
        h = np.cross(d, e2)
        det = (e1 * h).sum(1)
        f = 1 / np.where(np.abs(det) < 1e-9, np.inf, det)
        u, v, far = -(a * h).sum(1) * f, (s1 @ d) * f, s2 * f
        best[k] = far[(u >= 0) & (v >= 0) & (u + v <= 1) & (f != 0)].max(initial=0)
    return best


def lift_off(rows, p, t, over, most):
    """The leaf's rows of points drawn to `most` cm (a row) above the cloth, seen from CORE, then moved out until its
    vertices and the middles of its faces lie `over` cm above it."""
    want = np.broadcast_to(np.asarray(over)[:, None], rows.shape[:2])
    far = np.linalg.norm(rows - CORE, axis=-1, keepdims=True)
    on = reach(((rows - CORE) / far).reshape(-1, 3), p, t).reshape(far.shape)
    rows = CORE + (rows - CORE) / far * np.where(on > 0, np.minimum(far, on + np.asarray(most)[:, None, None]), far)
    for _ in range(4):
        push = np.zeros(rows.shape[:2])
        spots = [(rows, want, ((0, 0),))]
        spots.append(((rows[:-1, :-1] + rows[1:, 1:]) / 2, (want[:-1, :-1] + want[1:, 1:]) / 2, ((0, 0), (1, 1))))
        spots.append(((rows[1:, :-1] + rows[:-1, 1:]) / 2, (want[:-1, :-1] + want[1:, 1:]) / 2, ((1, 0), (0, 1))))
        spots.append(((rows[:-1] + rows[1:]) / 2, (want[:-1] + want[1:]) / 2, ((0, 0), (1, 0))))
        for q, need, corners in spots:
            far = np.linalg.norm(q - CORE, axis=-1)
            lack = (reach(((q - CORE) / far[..., None]).reshape(-1, 3), p, t).reshape(far.shape) + need - far).clip(0)
            for i, j in corners:
                part = push[i:i + lack.shape[0], j:j + lack.shape[1]]
                np.maximum(part, lack, out=part)
        rows = rows + unit(rows - CORE) * push[..., None]
    return rows


def turned_out(p, t, middle):
    """Triangles of a patch turned one way, the way that looks away from `middle` on the whole."""
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    return t if (f * (p[t].mean(1) - middle)).sum() > 0 else t[:, ::-1]


def filled(fields, t, starts):
    """The mesh without its empty triangles and the points nothing uses, which have no normal: the inside the cut dropped, and
    the front ends of the hem, whose last columns lie on one another. `starts`: numbers of triangles, brought up to date."""
    p = fields[0]
    full = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1) > 1e-9
    used, back = np.unique(t[full], return_inverse=True)
    return (*(f[used] for f in fields), back.reshape(-1, 3)), tuple(int(full[:k].sum()) for k in starts)


def dress(m, neck, chest, skin):
    """The shirt cut, with its new yoke and collar: ((p, n, uv, w, t), the numbers of the triangles where the yoke and the collar start).

    `neck(angle, y)`: the skin's radius; `chest`: a point's weights on the chest alone; `skin(points)`: those of the neck.
    """
    (p, n, uv, w), t, loop = cut(m.p, m.t, [m.p, m.n, m.uv, m.w])
    p = drop_shoulders(p)
    fresh = normals(p, t)
    near = (ss(24, 20, np.abs(p[:, 0])) * ss(BASE - 1, -9, p[:, 1]))[:, None]
    n = unit(n * (1 - near) + np.where((fresh * n).sum(1, keepdims=True) < 0, -fresh, fresh) * near)
    loop, yp, yw, yt = yoke(p, w, np.array(loop), neck, chest, skin)
    yt = turned_out(yp, yt, AXIS + [0, -20, 0])
    yn = normals(yp, yt)
    yn[:len(loop)] = n[loop]
    yp, yn, yw, yuv, yt = coloured(yp, yn, yw, yt, len(yt) - 4 * AROUND)
    p, w, t = np.concatenate([p, yp]), np.concatenate([w, yw]), np.concatenate([t, yt + len(p)])
    outline = t[(p[t][..., 1].max(1) > -20) & (np.abs(p[t][..., 0]).max(1) < 22)]
    lp, lw, luv, lt = leaf(p, outline, w, neck, chest)
    lt = turned_out(lp, lt, AXIS + [0, -9, 0])
    fields = [np.concatenate(v) for v in ((p, lp), (n, yn, normals(lp, lt)), (uv, yuv, luv), (w, lw))]
    return filled(fields, np.concatenate([t, lt + len(p)]), (len(t) - len(yt), len(t)))
