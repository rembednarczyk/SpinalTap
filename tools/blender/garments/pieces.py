"""The small elements of a garment (ADR-0132 E3e): cuff, placket with buttons, pocket, strap, belt and buckle, laid on a finished surface.

Each takes its shape from its card (millimetres) and its place and weights from the cloth under it, `Pod`: a point of a strap moves
as the point of the shirt it lies on, so the layers stay in order in every pose.
"""
import numpy as np

from panels import Element, cast, four, from_edges, lent, loops, rims

UNDER = .0015  # metres an edge that lies on other cloth is sunk into it, so nothing gapes there


class Pod:
    """A surface to lay things on: points, triangles, weights of all the elements given, as one mesh."""

    def __init__(self, elements):
        at = np.cumsum([0] + [len(e.p) for e in elements])
        self.p, self.w = np.concatenate([e.p for e in elements]), np.concatenate([e.w for e in elements])
        self.t = np.concatenate([e.t + o for e, o in zip(elements, at)])

    def under(self, q):
        """(the nearest place, its normal, its weights) of the points."""
        return lent(q, self.p, self.t, self.w)

    def front(self, x, y, way=-1):
        """The surface's outermost points over (x, y), seen from the front (`way` -1) or from behind (1)."""
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        o = np.column_stack([x.ravel(), y.ravel(), np.zeros(x.size)])
        far = cast(o, np.tile([0, 0, float(way)], (len(o), 1)), self.p, self.t)
        if np.isnan(far).any():
            raise ValueError(f'nie ma tkaniny pod punktem {o[np.isnan(far)][0].round(3).tolist()}')
        o[:, 2] = way * far
        return o


def net(rows, cols, wrap=False):
    """Triangles of a rows x cols net of points; `wrap` joins the last column to the first."""
    i, j = (g.ravel() for g in np.meshgrid(np.arange(rows - 1), np.arange(cols if wrap else cols - 1), indexing='ij'))
    a, b, c, d = i * cols + j, i * cols + (j + 1) % cols, (i + 1) * cols + (j + 1) % cols, (i + 1) * cols + j
    return np.concatenate([np.column_stack([a, b, c]), np.column_stack([a, c, d])])


def corners_open(rows, cols):
    """`net` with the diagonals of its corner cells turned to the inside: a triangle with all its points on the edge would have no middle to draw a seam by."""
    t = net(rows, cols)
    for i, j in ((0, cols - 2), (rows - 2, 0)):
        k = i * (cols - 1) + j
        a, b, c = t[k]
        d = t[k + len(t) // 2][2]
        t[k], t[k + len(t) // 2] = [a, b, d], [b, c, d]
    return t


def outward(p, t, n):
    """The triangles turned the way most of the normals `n` look."""
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    return t if (face * n[t].mean(1)).sum() > 0 else t[:, ::-1]


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def ribbon(name, role, path, up, wide, thick, pod, closed=False, ends=(True, True)):
    """A flat strip `wide` across and `thick` over the path's points, `up` their normals; it lies on `pod` with its edges sunk in."""
    along = np.roll(path, -1, 0) - np.roll(path, 1, 0) if closed else np.gradient(path, axis=0)
    side = unit(np.cross(up, along))
    rows, normals_ = [], []
    for s, h, lean in ((-1, -UNDER, 1.4), (-1, thick, .35), (0, thick, 0), (1, thick, .35), (1, -UNDER, 1.4)):
        q = path + side * s * wide / 2
        at, n, _ = pod.under(q)
        off = ((q - at) * n).sum(1)  # over a hollow the strip stays taut, over a bump it is lifted clear
        q = q + n * (np.maximum(h - off, 0) if h > 0 else h - np.maximum(off, 0))[:, None]
        rows.append(q)
        normals_.append(unit(up + lean * s * side))
    p, n, m = np.concatenate(rows), np.concatenate(normals_), len(path)
    t = net(5, m, closed)
    t = outward(p, t, n)
    if not closed:
        caps = [[k, k + m, k + 3 * m, k + 4 * m] for k, on in zip((0, m - 1), ends) if on]
        t = np.concatenate([t] + [c if (np.cross(p[c[0][1]] - p[c[0][0]], p[c[0][2]] - p[c[0][0]]) @ way) > 0 else c[:, ::-1]
                                  for q, way in zip(caps, (path[0] - path[1], path[-1] - path[-2])) for c in [np.array([[q[0], q[1], q[2]], [q[0], q[2], q[3]]])]])
    edge = np.repeat([0, .001, wide / 2, .001, 0], m)
    return Element(name, role, p, n, four(pod.under(p)[2]), t, edge)


def cuff(name, role, sleeve, axis, card):
    """The turned-up end of a sleeve: a band `szerokosc_mm` back over it, `grubosc_mm` thick, and a lining that runs in.

    Its first ring is the sleeve's own end, point for point. `axis`: the sleeve's direction from the shoulder.
    """
    wide, thick, deep = (card[k] / 1000 for k in ('szerokosc_mm', 'grubosc_mm', 'podwiniecie_mm'))
    walk = max(loops(sleeve.t), key=lambda r: (sleeve.p[r] @ axis).mean())
    end = sleeve.p[walk]
    core = end.mean(0)
    out = unit((end - core) - ((end - core) @ axis)[:, None] * axis)

    def on(back, off):
        at, n, _ = lent(end - axis * back, sleeve.p, sleeve.t, sleeve.w)
        return at + unit(n + .5 * out) * off
    rows = [on(deep, -thick), end - out * thick * .6 + axis * .001, end, end + out * thick * .8 + axis * .002, on(wide * .5, thick + .003), on(wide, thick + .002), on(wide + .001, -UNDER)]
    lean = [-out, -.7 * out + axis, .2 * out + axis, .8 * out + .6 * axis, out, .8 * out - .6 * axis, out - axis]
    p, n, m = np.concatenate(rows), np.concatenate([unit(v) for v in lean]), len(walk)
    t = net(len(rows), m, True)
    middle = np.tile(core, (len(p), 1)) - axis * wide / 2
    t = outward(p, t, np.where((np.arange(len(p)) >= 3 * m)[:, None], unit(p - middle), 0))
    w = np.concatenate([lent(q, sleeve.p, sleeve.t, sleeve.w)[2] for q in rows])
    w[2 * m:3 * m] = sleeve.w[walk]
    n[2 * m:3 * m] = sleeve.n[walk]
    edge = np.repeat([.05, .0, .0, .0, wide / 2, .0, .0], m)
    return Element(name, role, p, n, four(w), t, edge)


def patch(name, role, corners, cols, rows, pod, card, way=-1, open_top=True):
    """A flat piece sewn onto the front: `corners(u, v)` gives (x, y) for u, v in 0..1; three sides sunk in, the top open by `luz_mm`."""
    thick, loose = card['grubosc_mm'] / 1000, card.get('luz_mm', 0) / 1000
    u, v = (g.ravel() for g in np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows)))
    x, y = corners(u, v)
    at = pod.front(x, y, way)
    n = pod.under(at)[1]
    return raised(name, role, at, n, thick + loose * (1 - v) ** 2 * 4 * u * (1 - u) * open_top, rows, cols, lambda q, _: four(pod.under(q)[2]))


def raised(name, role, at, n, lift, rows, cols, weights):
    """A net of points `at` lifted by `lift` along their normals, its border sunk into the cloth; `weights(points, the border's numbers)` of them all."""
    p = at + n * lift[:, None]
    t = outward(p, corners_open(rows, cols), n)
    around = rims(t)
    walk, after = [int(around[0, 0])], {i: b for i, _, b in around.tolist()}
    while after[walk[-1]] != walk[0]:
        walk.append(after[walk[-1]])
    low = at[walk] - n[walk] * UNDER
    out = unit(p[walk] - p.mean(0) - ((p[walk] - p.mean(0)) * n[walk]).sum(1)[:, None] * n[walk])
    k = len(walk)
    t = np.concatenate([t, [[walk[(i + 1) % k], walk[i], len(p) + i] for i in range(k)], [[walk[(i + 1) % k], len(p) + i, len(p) + (i + 1) % k] for i in range(k)]])
    seams = np.column_stack([walk, np.roll(walk, -1)])
    edge = np.concatenate([from_edges(p, t, seams), np.zeros(k)])
    n = n.copy()
    n[walk] = unit(n[walk] + .35 * out)
    p, n = np.concatenate([p, low]), np.concatenate([n, unit(n[walk] + 1.2 * out)])
    return Element(name, role, p, n, weights(p, walk), t, edge)


def on_net(name, role, sheet, rows, cols, card):
    """A pocket on the front of a sheet made as a `rows` x `cols` net: it lies on the sheet's own points, the nearest to its card's rectangle, with
    their weights, so the sheet may fold as it likes and never comes through it."""
    (x, y), (w, h) = np.array(card['srodek_mm']) / 1000, np.array(card['rozmiar_mm']) / 1000
    p, n, sets = (a[:rows * cols].reshape(rows, cols, -1) for a in (sheet.p, sheet.n, sheet.w))
    i0, i1 = (int(np.abs(p[:, cols // 2, 1] - v).argmin()) for v in (y + h / 2, y - h / 2))
    side = [int(np.abs(p[(i0 + i1) // 2, :, 0] + x - v).argmin()) for v in (-w / 2, w / 2)]
    j0, j1 = min(side), max(side)
    at, up, own = (a[i0:i1 + 1, j0:j1 + 1].reshape(-1, a.shape[2]) for a in (p, n, sets))
    return raised(name, role, at, up, np.full(len(at), card['grubosc_mm'] / 1000), i1 - i0 + 1, j1 - j0 + 1, lambda _, walk: np.concatenate([own, own[walk]]))


def pocket(name, role, pod, card):
    """A patch pocket: `srodek_mm` = (from the middle to his left, height over the floor), its corners cut below."""
    (x, y), (w, h), cut = np.array(card['srodek_mm']) / 1000, np.array(card['rozmiar_mm']) / 1000, card['sciecie_mm'] / 1000

    def corners(u, v):
        edge = np.abs(2 * u - 1)
        return -x + w * (u - .5), y + h / 2 - v * (h - cut * edge ** 2)
    return patch(name, role, corners, 5, 5, pod, card)


def solid(name, role, at, up, along, bands, sides, pod, hole=False):
    """A turned or framed part at a point: `bands` = rows of (half across, half along, height) metres; one set of weights, so it stays stiff."""
    side = unit(np.cross(up, along))
    a = 2 * np.pi * (np.arange(sides) + .5) / sides
    round_ = np.column_stack([np.cos(a), np.sin(a)]) / (np.abs(np.cos(a)).max() if sides == 4 else 1)
    p = np.concatenate([at + side * round_[:, :1] * x + along * round_[:, 1:] * y + up * h for x, y, h in bands])
    t = net(len(bands), sides, True)
    if not hole:
        p, last = np.concatenate([p, [at + up * bands[-1][2]]]), (len(bands) - 1) * sides
        t = np.concatenate([t, [[last + i, last + (i + 1) % sides, len(p) - 1] for i in range(sides)]])
    mid = at + up * np.mean([b[2] for b in bands])
    ring = np.repeat(np.arange(len(bands)), sides)
    n = unit(np.concatenate([p[:len(ring)] - mid, [up]] if not hole else [p - mid]) + 0)
    inner = [b[0] for b in bands]
    if hole:
        n = unit(np.concatenate([unit(p[ring == i] - at) * (1 if inner[i] >= max(inner) - 1e-6 else -1) * .6 + up * (1 if bands[i][2] > 0 else 0) for i in range(len(bands))]))
    else:
        n[-1] = up
        n[ring.size - sides:ring.size] = unit(n[ring.size - sides:ring.size] + 1.5 * up)
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    if (face[:sides] * n[t[:sides]].mean(1)).sum() < 0:
        t = t[:, ::-1]
    return Element(name, role, p, n, np.tile(four(pod.under(at[None])[2]), (len(p), 1)), t, np.full(len(p), .02))


def joined(name, parts):
    """Several small parts as one element."""
    at = np.cumsum([0] + [len(e.p) for e in parts])
    return Element(name, parts[0].role, *(np.concatenate([getattr(e, k) for e in parts]) for k in ('p', 'n', 'w')), np.concatenate([e.t + o for e, o in zip(parts, at)]), np.concatenate([e.edge for e in parts]))


def buttons(name, role, places_, pod, card):
    """Round buttons at the places, flat against the cloth."""
    r, h = card['srednica_mm'] / 2000, card['wysokosc_mm'] / 1000
    at, n, _ = pod.under(places_)
    return joined(name, [solid(name, role, q, up, unit(np.array([0, 1.0, 0]) - up[1] * up), [(r, r, -UNDER), (r, r, h * .6), (r * .8, r * .8, h)], 8, pod) for q, up in zip(at, n)])


def buckle(name, role, at, along, pod, card):
    """A frame with a tongue across it, lying on a strap that runs `along`."""
    (w, h), bar, high = np.array(card['rozmiar_mm']) / 2000, card['ramka_mm'] / 1000, card['grubosc_mm'] / 1000
    q, up, _ = pod.under(at[None])
    q, up = q[0], up[0]
    way = unit(along - (along @ up) * up)
    frame = solid(name, role, q, up, way, [(h, w, -UNDER), (h, w, high), (h - bar, w - bar, high), (h - bar, w - bar, -UNDER)], 4, pod, hole=True)
    tongue = solid(name, role, q, up, way, [(bar * .4, w, 0), (bar * .4, w, high * 1.25)], 4, pod)
    return joined(name, [frame, tongue])
