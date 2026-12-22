"""The plates' outlines (`city_vehicle_glass_plates`): a plate's corners round the points where its rays cross its
plane, grown by `PAD` m, cut to the inside of its panes and the faces met, and to `CORNERS` corners."""
import numpy as np

PAD, CORNERS, INSIDE = 0.005, 4, 5e-4


def _turn(o, a, b):
    """The z of (a - o) × (b - o): > 0 a left turn."""
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])


def _hull(pts):
    """The convex hull of 2D points, counter-clockwise (Andrew's monotone chain)."""
    pts = sorted(set(map(tuple, np.round(pts, 6))))
    if len(pts) < 3:
        return np.array(pts)

    def half(seq):
        out = []
        for p in seq:
            while len(out) >= 2 and _turn(out[-2], out[-1], p) <= 0:
                out.pop()
            out.append(p)
        return out
    lower, upper = half(pts), half(pts[::-1])
    return np.array(lower[:-1] + upper[:-1])


def _meet(p, e, q, f):
    """Where the line p + s·e meets the line q + t·f (None when they run side by side)."""
    det = e[0] * f[1] - e[1] * f[0]
    if abs(det) < 1e-12:
        return None
    s = ((q[0] - p[0]) * f[1] - (q[1] - p[1]) * f[0]) / det
    return p + s * e


def _outline(pts):
    """The plate's outline round 2D points, counter-clockwise: their hull grown by `PAD` (each edge moved out, its
    corners where the moved edges meet; one point a square, two a strip), then cut to `CORNERS` corners or fewer,
    each time dropping the edge whose two neighbours, run on to meet, add the least area (the outline still holds
    every point)."""
    hull = _hull(pts)
    if len(hull) < 3:
        a = hull[-1] - hull[0] if len(hull) == 2 else np.array([1.0, 0.0])
        a = a / (np.hypot(*a) or 1)
        b = np.array([-a[1], a[0]])
        return np.array([hull[0] - (a + b) * PAD, hull[-1] + (a - b) * PAD, hull[-1] + (a + b) * PAD, hull[0] - (a - b) * PAD])
    edges = []
    for k in range(len(hull)):
        e = hull[(k + 1) % len(hull)] - hull[k]
        e = e / np.hypot(*e)
        edges.append((hull[k] + np.array([e[1], -e[0]]) * PAD, e))
    while True:
        corners = [_meet(*edges[k - 1], *edges[k]) for k in range(len(edges))]
        if len(edges) <= CORNERS:
            return np.array(corners)
        best = None
        for k in range(len(edges)):
            # Edge k dropped: edges k - 1 and k + 1 run on to meet, if they meet ahead (a turn under 180 degrees).
            (p, e), (q, f) = edges[k - 1], edges[(k + 1) % len(edges)]
            x = _meet(p, e, q, f)
            if x is None or e[0] * f[1] - e[1] * f[0] <= 0:
                continue
            a, c = corners[k], corners[(k + 1) % len(edges)]
            area = abs(_turn(a, c, x)) / 2
            if best is None or area < best[0] - 1e-12:
                best = (area, k)
        if best is None:
            return np.array(corners)
        del edges[best[1]]


def clip(poly, k, at):
    """The convex polygon (3D corners) cut to k·x <= at."""
    out = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        da, db = k @ a - at, k @ b - at
        if da <= 0:
            out.append(a)
        if (da < 0) != (db < 0) and abs(da - db) > 1e-12:
            out.append(a + (b - a) * da / (da - db))
    return out


def plate(n, c, holes):
    """The plate's corners in the plane n·x = c, wound to face the panes (against n): `_outline` round the points
    where its rays cross the plane, cut to the inside of each of its panes and holes (their planes, `INSIDE` m in, but
    those its rays cross the plate beyond: no plate stands out through the glass or the body), then cut down to
    `CORNERS` corners, each time dropping the corner whose loss takes the least area off; None when nothing is left."""
    u = np.cross(n, [0, 1, 0] if abs(n[1]) < 0.9 else [1, 0, 0])
    u /= np.linalg.norm(u)
    v = np.cross(n, u)
    x = [h[4] + h[5] * (c - n @ h[4]) / (n @ h[5]) for h in holes]
    poly = [n * c + a * u + b * v for a, b in _outline([(p @ u, p @ v) for p in x])]
    for h in holes:
        for point, k in ((h[3], h[6]), (h[2], h[7])):
            # Not a plane its own rays cross the plate behind (a pane's inside face met across the cabin).
            if max(k @ p for p in x) <= k @ point - INSIDE:
                poly = clip(poly, k, k @ point - INSIDE)
    while len(poly) > CORNERS:
        k = min(range(len(poly)), key=lambda i: np.linalg.norm(np.cross(poly[i] - poly[i - 1], poly[(i + 1) % len(poly)] - poly[i - 1])))
        del poly[k]
    if len(poly) < 3 or np.linalg.norm(np.cross(poly[1] - poly[0], poly[2] - poly[0])) < 1e-8:
        return None
    # Counter-clockwise about n is turned to n: reversed, it faces the panes (-n).
    return np.array(poly[::-1])

def area(poly):
    """The area of a 2D polygon (positive counter-clockwise)."""
    return sum(_turn(poly[0], poly[k], poly[k + 1]) for k in range(1, len(poly) - 1)) / 2
