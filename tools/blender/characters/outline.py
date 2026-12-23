"""Flat outlines of a character's parts for `sketch.py` (ADR-0132 E3): plain Python, points as tuples.

A part is a list of rings along its axis, already projected to a view. Across the axis the outline is the band between
the rings' extreme points; seen along the axis it is the convex hull of all of them.
"""
import math

END_ON = 0.35  # rings whose middles span less than this share of their own size are seen along the axis


def _mid(ring):
    return sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)


def _median(v):
    """Running median of five: one section that grazes a fold must not notch the outline."""
    if len(v) < 8:
        return v
    return v[:2] + [sorted(v[i - 2:i + 3])[2] for i in range(2, len(v) - 2)] + v[-2:]


def hull(points):
    """Convex hull (Andrew's monotone chain), counter-clockwise from the lowest x."""
    pts = sorted(set(points))
    if len(pts) < 3:
        return pts

    def half(seq):
        out = []
        for p in seq:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]
    return half(pts) + half(pts[::-1])


def silhouette(rings):
    """The outline of a part's projected rings."""
    a, b = _mid(rings[0]), _mid(rings[-1])
    span = math.hypot(b[0] - a[0], b[1] - a[1])
    everything = [p for r in rings for p in r]
    size = max(max(p[i] for p in everything) - min(p[i] for p in everything) for i in (0, 1))
    if span < END_ON * size:
        return hull(everything)
    nx, ny = -(b[1] - a[1]) / span, (b[0] - a[0]) / span
    sides = [[(p[0] * nx + p[1] * ny, p) for p in r] for r in rings]
    out = []
    for pick in (min, max):
        chain = [pick(s) for s in sides]
        depth = _median([c[0] for c in chain])
        line = [(p[0] + (m - c) * nx, p[1] + (m - c) * ny) for (c, p), m in zip(chain, depth)]
        out.append(line)
    return out[0] + out[1][::-1]


def grown(rings, mm):
    """Rings of 3D points moved away from their middle by `mm`."""
    out = []
    for r in rings:
        c = [sum(p[i] for p in r) / len(r) for i in range(3)]
        ring = []
        for p in r:
            d = [p[i] - c[i] for i in range(3)]
            n = math.sqrt(sum(x * x for x in d)) or 1.0
            ring.append(tuple(p[i] + d[i] / n * mm for i in range(3)))
        out.append(ring)
    return out


def _chain(pts, tol):
    if len(pts) < 3:
        return pts
    (ax, ay), (bx, by) = pts[0], pts[-1]
    length = math.hypot(bx - ax, by - ay)
    far, at = -1.0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / length if length else math.hypot(x - ax, y - ay)
        if d > far:
            far, at = d, i
    if far <= tol:
        return [pts[0], pts[-1]]
    return _chain(pts[:at + 1], tol)[:-1] + _chain(pts[at:], tol)


def simplify(pts, tol):
    """A closed polygon with fewer points: no dropped point lies further than `tol` from the new outline."""
    if len(pts) < 5:
        return pts
    far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    return _chain(pts[:far + 1], tol)[:-1] + _chain(pts[far:] + pts[:1], tol)[:-1]


def smooth(pts, n=6):
    """Catmull-Rom curve through points of any dimension, `n` steps between neighbours."""
    if len(pts) < 3:
        return list(pts)
    ext = [tuple(2 * a - b for a, b in zip(pts[0], pts[1]))] + list(pts) + [tuple(2 * a - b for a, b in zip(pts[-1], pts[-2]))]
    out = []
    for i in range(1, len(ext) - 2):
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
                             for a, b, c, d in zip(*ext[i - 1:i + 3])))
    return out + [tuple(pts[-1])]


def length(pts):
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def at(table, x):
    """Linear interpolation in rows [x, y] with rising x; the ends hold."""
    if x <= table[0][0]:
        return table[0][1]
    for (x0, y0), (x1, y1) in zip(table, table[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return table[-1][1]
