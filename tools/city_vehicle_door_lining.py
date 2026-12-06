"""The driver's door's lining and its opening's seal along the source's own door line (`city_vehicle_cabin`, the user's
decision of 6.12: the door cut out along the car's real line, its opening and its card from inside with no strip of
paint and no slit, the door from outside the shape of the side's panel).

The built cabin's door card was a box of the cabin's plan (`door`: its run, from the sill to the belt). On a door whose
line leans and rounds (the 930's rear edge 20 cm forward at its foot, the 240K's front edge 6 cm past the box), the
card stood out of the lifted door at its rear lower corner, and between the card's box and the door's line the street
showed through. With the door's line (`line`: the panel's part of the look's door outline, the source's own door's
hull), the card is that line 6 mm in, under the belt; its edges run along it out to the door's skin; the cabin's side
round it (the old box less the door's line) is lined in place; and the opening is sealed along the line from the
lining out to the skin in black, facing in, as a real car's door aperture has its rubber seal. The pattern: polygon
clipping (Sutherland-Hodgman, as `city_vehicle_doors`) and the door aperture's weatherstrip of a car's body.

Polygons are (z, y) counter-clockwise, convex. Usage: from city_vehicle_cabin; `python3 -I tools/city_vehicle_door_lining.py`
runs the self-test.
"""
import numpy as np

# The card's edge this far inside the door's line (m): the seal on the line, the card's edges off it.
INSET = 0.006


def clip(poly, a, b):
    """The part of a convex polygon (list of (z, y)) left of the line a->b (Sutherland-Hodgman)."""
    out = []
    side = lambda p: (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    for i in range(len(poly)):
        p, q = np.asarray(poly[i], float), np.asarray(poly[(i + 1) % len(poly)], float)
        dp, dq = side(p), side(q)
        if dp >= 0:
            out.append(p)
        if (dp >= 0) != (dq >= 0):
            out.append(p + (q - p) * dp / (dp - dq))
    return out


def _edges(poly):
    return list(zip(poly, poly[1:] + poly[:1]))


def inset(poly, d):
    """A convex polygon with every edge moved `d` in (the half-planes' intersection)."""
    out = [np.array(p, float) for p in ((-9, -9), (9, -9), (9, 9), (-9, 9))]
    for a, b in _edges([np.asarray(p, float) for p in poly]):
        e = (b - a) / np.linalg.norm(b - a)
        n = np.array([-e[1], e[0]])
        out = clip(out, a + n * d, b + n * d)
    return out


def below(poly, y):
    """The part of a convex polygon under the height y."""
    return clip(poly, (1.0, y), (-1.0, y))


def minus(rect, poly):
    """A convex polygon less a convex one: the convex pieces of `rect` outside `poly`."""
    out, rest = [], list(rect)
    for a, b in _edges([np.asarray(p, float) for p in poly]):
        if len(rest) < 3:
            break
        piece = clip(rest, b, a)
        if len(piece) >= 3 and _area(piece) > 1e-6:
            out.append(piece)
        rest = clip(rest, a, b)
    return out


def _area(poly):
    p = np.asarray(poly, float)
    return 0.5 * (np.dot(p[:, 0], np.roll(p[:, 1], -1)) - np.dot(p[:, 1], np.roll(p[:, 0], -1)))


def span(poly, y0, y1):
    """The run (z) a convex polygon has over the whole height from y0 to y1, or None."""
    lo, hi = -np.inf, np.inf
    for y in (y0, y1):
        cut = [p for p in clip(clip(poly, (1.0, y + 1e-4), (-1.0, y + 1e-4)), (-1.0, y - 1e-4), (1.0, y - 1e-4))]
        if not cut:
            return None
        zs = [p[0] for p in cut]
        lo, hi = max(lo, min(zs)), min(hi, max(zs))
    return (lo, hi) if hi > lo else None


def plane(m, poly, x, s, want, cell, box):
    """A convex polygon (z, y) as a fan at |x| on the `s` side, facing `want`, its UVs over `box` ((z0, z1), (y0, y1))."""
    (z0, z1), (y0, y1) = box
    uv = lambda p: ((p[0] - z0) / (z1 - z0), 1 - (p[1] - y0) / (y1 - y0))
    v = lambda p: np.array([s * x, p[1], p[0]])
    for k in range(1, len(poly) - 1):
        a, b, c = poly[0], poly[k], poly[k + 1]
        m.tri(v(a), v(b), v(c), want, cell, tuple(np.clip(uv(p), 0, 1) for p in (a, b, c)))


def rim(m, poly, s, x_in, x_out, outward, cell_of, keep=lambda a, b: True):
    """Strips along a convex polygon's edges (those `keep` takes) from |x| `x_in` to `x_out(y, z)`, each facing out of the
    polygon in the side view (`outward`) or into it, its cell `cell_of(normal)`."""
    for a, b in _edges([np.asarray(p, float) for p in poly]):
        e = b - a
        if np.linalg.norm(e) < 1e-4 or not keep(a, b):
            continue
        n = np.array([e[1], -e[0]]) / np.linalg.norm(e) * (1 if outward else -1)
        quad = [np.array([s * x_in, a[1], a[0]]), np.array([s * x_in, b[1], b[0]]),
                np.array([s * x_out(b[1], b[0]), b[1], b[0]]), np.array([s * x_out(a[1], a[0]), a[1], a[0]])]
        m.quad(*quad, (0, n[1], n[0]), cell_of(n))


def card(c):
    """The door's card in the side view: its line (`c['line']`) `INSET` in, under the belt (the window's sill)."""
    return below(inset([tuple(p) for p in c['line']], INSET), c['belt'] - 0.01)


def fit(poly, y0, y1, z0, z1, margin=0.02):
    """A run (z0, z1) of a part of the card between the heights y0 and y1 moved and cut to lie within it, `margin` in."""
    run = span(poly, y0, y1)
    if run is None:
        return None
    lo, hi = run[0] + margin, run[1] - margin
    if z1 - z0 > hi - lo:
        return (lo, hi) if hi > lo else None
    shift = max(lo - z0, 0) + min(hi - z1, 0)
    return z0 + shift, z1 + shift


def opening(m, c, skin):
    """The driver's door's opening (`c['line']`) on the cabin's side: the old card's box less the card, lined at the
    cabin's side facing in; and the opening's seal along the line under the belt, from just inside the lining out to
    the skin (`skin(y, z)`, the door's skin's |x|), black, facing into the opening."""
    side, (z0, z1), F, belt = c['side'], c['door'], c['sill'], c['belt'] - 0.01
    rect = [(z0, F), (z1, F), (z1, belt), (z0, belt)]
    for piece in minus(rect, card(c)):
        plane(m, piece, side, 1, (-1, 0, 0), 'leather', ((z0, z1), (F, belt)))
    line = below([tuple(p) for p in c['line']], belt)
    rim(m, line, 1, side - 0.02, lambda y, z: skin(y, z) - 0.003, False, lambda n: 'black',
        lambda a, b: min(a[1], b[1]) < belt - 1e-3)


if __name__ == '__main__':
    square = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    assert abs(_area(inset(square, 0.1)) - 0.64) < 1e-9
    assert abs(_area(below(square, 0.25)) - 0.25) < 1e-9
    # A door leaning at its rear (its foot 0.2 m shorter): the box less it is the triangle behind it.
    door = [(0.2, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    rest = minus(square, door)
    assert abs(sum(_area(p) for p in rest) - 0.1) < 1e-9, [_area(p) for p in rest]
    assert np.allclose(span(door, 0.0, 0.5), (0.2, 1.0), atol=1e-3)
    print('ok')
