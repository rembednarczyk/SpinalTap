"""The street cars' reversing lamps (ADR-0134 stage 2): the role `reverse`, a white lamp at the back on either side, in
the inner part of the rear lamp's cluster (as most cars carry it), a pane facing back just behind its glass: two
triangles a lamp, so the near versions keep within their budget. On the palette it is the `win-white` swatch (white,
self-lit; not `headlight`, which lights the front): the role is a range of the model's vertices, its last, named in the
node's extras (`reverse: {first, count}`, as a hover's `beacon`), which the engine folds away unless the car goes
backwards. A new swatch would put this file on a palette of its own, and the engine merges only props files on one palette.
"""
import numpy as np
from city_ccby import flat_normals, weld

# The lamp's share of its cluster's width (inner side), its least and most width and its height (m).
SHARE, MIN_W, MAX_W, HEIGHT = 0.35, 0.08, 0.16, 0.06
# How far behind the cluster's rearmost point it stands (m): in front of the glass, never in it.
OUT = 0.012
# Its swatch, and the triangles of a car's two lamps.
SWATCH = 'win-white'
REVERSE_TRIS = 4


def pane(x0, x1, y0, y1, z):
    """A pane facing back (-Z) as two triangles, outward winding (`box_tris`' back face)."""
    a, b, c, e = (x1, y0, z), (x0, y0, z), (x0, y1, z), (x1, y1, z)
    return [[a, b, c], [a, c, e]]


def reverse_lamps(P, roles):
    """Triangles (n, 3, 3) of the two reversing lamps of a car `P` (front +Z) with its `roles`, or None without a
    `taillight`; a cluster on one side only is mirrored."""
    roles = np.asarray(roles)
    c = P.mean(1)
    sel = (roles == 'taillight') & (c[:, 2] < 0)
    if not sel.any():
        return None
    sides = [sel & (c[:, 0] < 0), sel & (c[:, 0] >= 0)]
    clusters = [P[s].reshape(-1, 3) for s in sides]
    out = []
    for k, sx in enumerate((-1, 1)):
        V = clusters[k] if sides[k].any() else clusters[1 - k] * np.array([-1, 1, 1])
        ax = np.abs(V[:, 0])
        inner, outer = float(ax.min()), float(ax.max())
        w = min(max((outer - inner) * SHARE, MIN_W), MAX_W)
        y = float(V[:, 1].mean())
        x0, x1 = sorted((sx * inner, sx * (inner + w)))
        out += pane(x0, x1, y - HEIGHT / 2, y + HEIGHT / 2, float(V[:, 2].min()) - OUT)
    return np.array(out, np.float64)


def with_reverse(m, P, roles, swatch_uv, max_tris):
    """The welded model `m` with the reversing lamps of `P` appended as its last vertices, and its extras' `reverse`
    range; `m` and no range for a car without rear lamps."""
    lamps = reverse_lamps(P, roles)
    if lamps is None:
        return m, {}
    r = weld(m['key'], lamps, flat_normals(lamps), [SWATCH] * len(lamps), swatch_uv, max_tris)
    first = len(m['pos'])
    joined = {**m, 'pos': np.concatenate([m['pos'], r['pos']]), 'nor': np.concatenate([m['nor'], r['nor']]),
              'uv': np.concatenate([m['uv'], r['uv']]), 'ind': np.concatenate([m['ind'], r['ind'] + first]).astype(np.uint32)}
    return joined, {'reverse': {'first': first, 'count': len(r['pos'])}}


def without_reverse(m, extras):
    """A model read back from its file (`city_vehicles.kept_models`) and its extras without the reversing lamps it was
    baked with (its last vertices), so a bake out of the file appends them once."""
    r = extras.get('reverse')
    if not r:
        return m, extras
    first = r['first']
    if first + r['count'] != len(m['pos']):
        raise SystemExit(f"{m['key']}: its reversing lamps are not its last vertices")
    I = m['ind'].reshape(-1, 3)
    kept = I[(I < first).all(1)].reshape(-1)
    return ({**m, 'pos': m['pos'][:first], 'nor': m['nor'][:first], 'uv': m['uv'][:first], 'ind': kept.astype(m['ind'].dtype)},
            {k: v for k, v in extras.items() if k != 'reverse'})
