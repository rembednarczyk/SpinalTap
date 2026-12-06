"""The driver's door of a car's close-up as a part of its own (ADR-0097, the user's request of 21.11: doors
that open upward, so the driver thrown out and she herself pass through an open side).

The source car is one welded body with no door of its own: the door is cut out of the body's driver side along
`OUTLINE`, the model's own lines seen from the side (front edge behind the front wheel, the A-pillar, the roof
edge, the B-pillar and the sill). The cut is a mesh slice (user's notes of 21.11: no jagged ends from whole
triangles): every triangle of the body and of the side glass on the driver's side (`SIDE`) is clipped against
the outline's convex polygon (Sutherland-Hodgman, in the side view), its part inside goes to the door and the
parts outside stay with the body, each new corner with its normal and UVs interpolated, so the door and its
opening share one straight edge. A separate small piece (a trim, a vent) goes with the door only when it lies
wholly inside the outline, else it stays whole with the body (the skirt, the arches). The frame is the file's:
metres, front +z, ground y = 0, the driver's side +x (the engine mirrors the file's z and turns it round, so the
file's +x is the game's left, where the simulation seats her). The close-up keeps the door a range of vertices
of its own after the wheels; the engine turns it up about a hinge at its front (`vehicle-door.ts`).

A source car whose door is a part of its own (the 930's and the 240K's, the user's decision of 6.12: the door cut out
along the car's real line, as the first car's): its line is that part's edge, and no piece is sliced. With the
triangles' materials given (`own`), every piece of a material (its connected triangles) goes whole: to the door when
it lies wholly on the driver's side (`side`, less 10 cm, as a small piece of the first car's) and most of its side
view there lies within the outline (`SHARE`), else to the body. The door's skin, its shut faces, its glass, its frame,
its handle and its mirror go with the door; the wings, the sills' trims, the pillars and the windscreen stay with the
body, the body's own large piece always. The outline is the hull of the source's own door's pieces in the side view
(`city_vehicle_look_table`), so a piece lying a few millimetres over it (a sill's trim under the door's foot, the
door's hem past it in the side view, where a slice took a strip of the wing with the door) stays whole on its side:
no strip of the body's paint comes away with the door, and none of the door's panel stays in its opening.

Usage: from city_vehicles (the `skin` close-ups); `python3 -I tools/city_vehicle_doors.py` runs the self-test.
"""
import os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_vehicle_wheels import _pieces  # noqa: E402

# The door of 4d_Bob's car (veh-koziol) seen from its side, (z, y) counter-clockwise: the sill's front, up its
# front edge to the belt, up the A-pillar, along the roof edge, down the B-pillar. The model is symmetric.
OUTLINE = [(0.5, 0.21), (0.6, 0.68), (0.2, 0.99), (-0.42, 0.99), (-0.45, 0.21)]
# Triangles whose centre lies past this (x, m) are of the driver's side skin (the cabin's side lies within 0.53 .. 0.75).
SIDE = 0.5
# A triangle thinner than this (m²) left by a cut is dropped.
SLIVER = 1e-8
# A source's own door (`own`): a piece goes whole to the door from this share of its side view within the outline.
SHARE = 0.5


def _edges(outline=OUTLINE):
    return list(zip(outline, outline[1:] + outline[:1]))


def _side(v, a, b):
    """Signed distance-like value of vertex v (x, y, z, ...) from edge a->b in the (z, y) view: >= 0 inside."""
    return (b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[2] - a[0])


def _clip(poly, a, b, keep_inside):
    """Sutherland-Hodgman against one edge: the part of `poly` (vertex rows) inside it, or outside it."""
    out = []
    n = len(poly)
    for i in range(n):
        p, q = poly[i], poly[(i + 1) % n]
        dp, dq = _side(p, a, b), _side(q, a, b)
        if not keep_inside:
            dp, dq = -dp, -dq
        if dp >= 0:
            out.append(p)
        if (dp >= 0) != (dq >= 0):
            t = dp / (dp - dq)
            out.append(p + (q - p) * t)
    return out


def _fan(poly):
    return [np.stack([poly[0], poly[i], poly[i + 1]]) for i in range(1, len(poly) - 1)]


def _area(t):
    return 0.5 * np.linalg.norm(np.cross(t[1, :3] - t[0, :3], t[2, :3] - t[0, :3]))


def _parts(outline):
    """An outline as its convex parts: one convex polygon, or a list of them (a door whose window and panel make
    a concave shape, cut by each part in turn)."""
    return outline if isinstance(outline[0][0], (list, tuple)) else [outline]


def _split_convex(tri, outline):
    edges = _edges(outline)
    inside = list(tri)
    for a, b in edges:
        inside = _clip(inside, a, b, True)
        if not inside:
            break
    outside = []
    rest = list(tri)
    for a, b in edges:
        if not rest:
            break
        outside += _fan(_clip(rest, a, b, False))
        rest = _clip(rest, a, b, True)
    return _fan(inside) if len(inside) >= 3 else [], outside


def split(tri, outline=OUTLINE):
    """A triangle (3 vertex rows: x, y, z and attributes) cut by the outline (a convex polygon or a list of them):
    (inside triangles, outside triangles)."""
    inside, rest = [], [tri]
    for part in _parts(outline):
        left = []
        for t in rest:
            i, o = _split_convex(np.asarray(t), part)
            inside += i
            left += o
        rest = left
    keep = lambda ts: [t for t in ts if _area(t) > SLIVER]
    return keep(inside), keep(rest)


def _inside(v, outline):
    """Is vertex v (x, y, z) within the outline (any of its convex parts)?"""
    return any(all(_side(v, a, b) >= 0 for a, b in _edges(part)) for part in _parts(outline))


def _side_area(t):
    """A triangle's area in the side view (z, y)."""
    return 0.5 * abs((t[1, 2] - t[0, 2]) * (t[2, 1] - t[0, 1]) - (t[2, 2] - t[0, 2]) * (t[1, 1] - t[0, 1]))


def share_inside(T, outline=OUTLINE):
    """The share of triangles T [n, 3, A]'s side view within the outline (exact, by `split`)."""
    total = inside = 0.0
    for t in T:
        a = _side_area(t)
        if a <= 0:
            continue
        total += a
        inside += sum(_side_area(q) for q in split(t, outline)[0])
    return inside / total if total > 0 else 0.0


def own_pieces(P, own, side, keep=None):
    """A source's own door (`cut_door`'s `own`): its pieces by material (`own` [T], each its connected triangles of P
    [T, 3, 3]) on the driver's side, wholly past `side` less 10 cm, the body's largest piece and the `keep` ones out."""
    free = np.ones(len(P), bool) if keep is None else ~keep
    groups = [idx[g] for m in sorted(set(own.tolist())) for idx in [np.flatnonzero((own == m) & free)] if len(idx) for g in _pieces(P[idx])]
    body = max(groups, key=len)
    return [g for g in groups if g is not body and P[g][..., 0].min() > side - 0.1]


def _own(V, own, keep, outline, side):
    """Per triangle: the door's (its piece's side view mostly within the outline, `own_pieces`), else the body's."""
    door = np.zeros(len(V), bool)
    for g in own_pieces(V[..., :3], own, side, keep):
        door[g] = share_inside(V[g], outline) >= SHARE
    return door


def cut_door(V, glass, keep=None, outline=OUTLINE, side=SIDE, cut=None, own=None):
    """The driver's door cut out of triangles V [T, 3, A] (x, y, z first, then any attributes to interpolate).

    `glass` [T] bools of the glass roles; `keep` [T] bools of triangles never cut (the wheels); `outline` and
    `side` the door's of the car (4d_Bob's by default; each look of `city_vehicle_looks` has its own, its outline
    in convex parts); `cut` [T] bools of more triangles sliced along the outline (a look's door frame); `own` [T] the
    triangles' materials of a source whose door is a part of its own (its pieces whole, `_own`; `cut` unused). Returns
    (V2, src, door): the new triangles, the index in V each came from (its role), and a bool [T2] of the door's."""
    P = V[..., :3]
    c = P.mean(1)
    if own is not None:
        return V, np.arange(len(V)), _own(V, np.asarray(own), keep, outline, side)
    pieces = _pieces(P)
    body = max(pieces, key=len)
    whole = np.zeros(len(V), bool)
    cuttable = np.zeros(len(V), bool)
    cuttable[body] = True
    cuttable |= glass
    if cut is not None:
        cuttable |= cut
    zs = [q[0] for part in _parts(outline) for q in part]
    ys = [q[1] for part in _parts(outline) for q in part]
    for g in pieces:
        if g is body or glass[g].all():
            continue
        v = P[g].reshape(-1, 3)
        inside_all = all(_inside(np.array([x, y, z]), outline) for x, y, z in v)
        if v[:, 0].min() > side - 0.1 and inside_all:
            whole[g] = True
    out, src, door = [], [], []
    for t in range(len(V)):
        if (keep is not None and keep[t]) or c[t, 0] <= side:
            out.append(V[t]); src.append(t); door.append(False)
            continue
        if whole[t]:
            out.append(V[t]); src.append(t); door.append(True)
            continue
        if not cuttable[t] or c[t, 2] < min(zs) - 0.2 or c[t, 2] > max(zs) + 0.2 or c[t, 1] < min(ys) - 0.2:
            out.append(V[t]); src.append(t); door.append(False)
            continue
        ins, outs = split(V[t], outline)
        for tri in ins:
            out.append(tri); src.append(t); door.append(True)
        for tri in outs:
            out.append(tri); src.append(t); door.append(False)
    return np.array(out), np.array(src), np.array(door)


def _self_test():
    # A box car's driver's side (+x) as a grid of triangles with a UV each; a skirt piece along the whole side.
    tris = []
    for z in np.arange(-2, 2, 0.25):
        for y in np.arange(0, 1.25, 0.25):
            a, b, c_, d = (0.8, y, z), (0.8, y + 0.25, z), (0.8, y + 0.25, z + 0.25), (0.8, y, z + 0.25)
            tris += [(a, b, c_), (a, c_, d)]
    skirt = [((0.78, 0.18, -1.0), (0.78, 0.22, -1.0), (0.78, 0.22, 1.0))]
    P = np.array(tris + skirt, float)
    uv = P[..., 1:3] * 0.1
    V = np.concatenate([P, uv], -1)
    glass = np.zeros(len(P), bool)
    V2, src, door = cut_door(V, glass)
    D = V2[door]
    # The door lies within the outline, its corners on it: no triangle reaches past an edge.
    for t in D:
        for v in t:
            assert all(_side(v, a, b) >= -1e-9 for a, b in _edges()), v
    # The cut keeps the area: door and body together cover what the side did.
    area = lambda T: sum(_area(t) for t in T)
    assert abs(area(V2) - area(V)) < 1e-9
    # The outline's area is the door's (the grid covers it wholly).
    zy = np.array(OUTLINE)
    poly = 0.5 * abs(np.dot(zy[:, 0], np.roll(zy[:, 1], 1)) - np.dot(zy[:, 1], np.roll(zy[:, 0], 1)))
    assert abs(area(D) - poly) < 1e-6, (area(D), poly)
    # UVs follow the positions (interpolated with them).
    assert np.allclose(D[..., 3:5], D[..., 1:3] * 0.1)
    assert not door[src == len(P) - 1].any(), 'the skirt reaches past the door: it stays whole'
    # A concave door (panel and window) as two convex parts: the door's area theirs, the side's kept.
    parts = [[(-1.0, 0.2), (1.0, 0.2), (1.0, 0.7), (-1.0, 0.7)], [(-1.0, 0.7), (0.5, 0.7), (0.1, 1.1), (-1.0, 1.1)]]
    V3, src3, door3 = cut_door(V, glass, None, parts, cut=np.ones(len(V), bool))
    assert abs(area(V3) - area(V)) < 1e-9
    # The grid's part of the door, and the skirt's strip above y 0.2 (cut too: `cut` takes it in).
    want = 2.0 * 0.5 + (1.5 + 1.1) / 2 * 0.4
    assert abs(area(V3[door3 & (src3 < len(P) - 1)]) - want) < 1e-6, area(V3[door3])
    assert abs(area(V3[door3 & (src3 == len(P) - 1)]) - 0.03) < 1e-6
    # A source with a door of its own (`own`): its panel a piece of the paint 5 mm off the wing's, the outline its
    # hull 4 mm out; the wing's edge 2 mm inside the outline, the sill's trim's top 3 mm over its foot, a windscreen
    # across the car with its side edge in it. Each piece whole on its side, none sliced: the door its panel and glass.
    sq = lambda z0, z1, y0, y1, x=0.8: [((x, y0, z0), (x, y1, z0), (x, y1, z1)), ((x, y0, z0), (x, y1, z1), (x, y0, z1))]
    panel, wing = sq(-0.4, 0.6, 0.3, 0.86), sq(0.605, 1.2, 0.3, 0.86)
    trim = sq(-0.8, 0.9, 0.2, 0.299, 0.82)
    window = sq(-0.4, 0.4, 0.88, 1.15, 0.7)
    screen = [((-0.6, 0.9, 0.7), (0.62, 0.9, 0.7), (0.62, 1.2, 0.45))]
    body = [((0.8, 0.0, -2.0), (0.8, 0.29, -2.0), (0.8, 0.29, 2.0)), ((0.8, 0.0, -2.0), (0.8, 0.29, 2.0), (0.8, 0.0, 2.0)),
            ((-0.8, 0.0, -2.0), (-0.8, 0.29, 2.0), (-0.8, 0.29, -2.0)), ((0.8, 0.0, 2.0), (0.8, 0.29, 2.0), (-0.8, 0.29, 2.0))]
    T = np.array(panel + wing + trim + window + screen + body, float)
    mats = np.array(['paint'] * 4 + ['trim'] * 2 + ['glass'] * 3 + ['paint'] * 4)
    hull = [[(-0.404, 0.296), (0.604, 0.296), (0.604, 0.864), (-0.404, 0.864)], [(-0.404, 0.876), (0.404, 0.876), (0.404, 1.154), (-0.404, 1.154)]]
    V4 = np.concatenate([T, T[..., 1:3] * 0.1], -1)
    V5, src5, door5 = cut_door(V4, mats == 'glass', None, hull, 0.5, None, mats)
    assert len(V5) == len(V4) and (src5 == np.arange(len(V4))).all(), 'no piece sliced'
    assert door5.tolist() == [True] * 2 + [False] * 4 + [True] * 2 + [False] * 5, door5.tolist()
    print('ok', int(door.sum()), 'door triangles')


if __name__ == '__main__':
    _self_test()
