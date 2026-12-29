"""The layers of a dressed figure (ADR-0132 E3e): what of them nobody sees is cut away, the rest goes into the file, apart or as one mesh.

The drawing of the seams is one small picture, a column a role: down a column lie the first five centimetres from an edge, so a point's
place in it is its distance from the nearest seam and a line of stitches runs along every edge at the same few millimetres. Across a column
the cloth darkens: the game's light throws no shadow of a collar on a shirt, so a point near a higher piece lies nearer the dark side.
"""
import io

import numpy as np
from PIL import Image

from panels import rims

SIZE, DEEP, WIDE = 128, .05, 16  # pixels of the picture's side, metres its height covers, pixels of a role's column
DARK, MARGIN, NEAR, FAR = .40, 2.5, .006, .040  # how dark the column's far side is, its plain pixels at each side, metres from a higher piece at which the shadow is whole and at which it ends
STITCH, SEAM = .0012, .0016  # metres: a stitch line's width, the dark of the seam itself
CUFF, LEG = .14, .32  # the same at a cuff and at a trouser leg, down which an eye sees further
ROUND = .40  # metres to each side in which an island of the skin has cloth
UNDER_BIB = .05  # the same under an apron's bib, whose sides stand off the shirt when the body bends
UNDER_COAT = .09  # the same behind the front edges of an open coat
SAFE, LID = .065, .10  # metres a hidden triangle lies from the edge of what covers it, and the furthest a cover may hang over it


def picture(colours, stitches):
    """The PNG of the roles' columns; `colours` {role: '#rrggbb'}, `stitches` {role: mm from the edge or None}; (bytes, {role: column})."""
    out, columns = np.zeros((SIZE, SIZE, 3)), {}
    dim = 1 - DARK * np.clip((np.arange(WIDE) + .5 - MARGIN) / (WIDE - 2 * MARGIN), 0, 1)
    deep = (np.arange(SIZE) + .5) / SIZE * DEEP
    for i, role in enumerate(sorted(colours)):
        base = np.array([int(colours[role][k:k + 2], 16) for k in (1, 3, 5)], float)
        tone = 1 - .38 * np.clip(1.5 - deep / SEAM, 0, 1)
        if stitches.get(role):
            tone = tone - .30 * np.clip(1.5 - np.abs(deep - stitches[role] / 1000) / STITCH * 2, 0, 1)
        out[:, i * WIDE:(i + 1) * WIDE] = base * (tone[:, None] * dim)[..., None]
        columns[role] = i
    if len(colours) * WIDE > SIZE:
        raise ValueError(f'obrazek ma {SIZE // WIDE} kolumn, ról jest {len(colours)}')
    data = io.BytesIO()
    Image.fromarray(out.round().clip(0, 255).astype(np.uint8)).save(data, 'PNG', compress_level=9)
    return data.getvalue(), columns


def drawn(e, columns):
    """The UVs of an element's points."""
    u = (columns[e.role] * WIDE + MARGIN + e.shade * (WIDE - 2 * MARGIN)) / SIZE
    return np.column_stack([u, np.clip(e.edge / DEEP, .5 / SIZE, 1 - .5 / SIZE)])


def shaded(sewn):
    """Gives every element of the garments `sewn` = [(garment, {name: Element})] the shadow of the pieces that lie over it."""
    from bodywarp import ss
    from panels import lent
    all_ = [(g['warstwa'] * 10 + UPON.get(n, 0), n, e) for g, made in sewn for n, e in made.items()]
    for rank, n, e in all_:
        for high, name, lid in all_:
            if high > rank and name not in NO_SHADOW and not (name == 'przod' and UPON.get(n, 0) < 0):  # a strap runs under the apron's sheet, but its stitched end lies on it
                e.shade = np.maximum(e.shade, (COAT_CUFF if rank >= 400 and name.startswith('mankiet') else FLAT.get(name, 1)) * ss(FAR, NEAR, np.linalg.norm(lent(e.p, lid.p, lid.t, lid.w)[0] - e.p, axis=1)))


UPON = {'karczek': 1, 'mankiet_L': 1, 'mankiet_R': 1, 'kolnierz': 2, 'listwa': 2, 'kieszen': 2, 'pasek': 2, 'troczek': -1, 'szelka_L': -1, 'szelka_R': -1, 'guziki': 3, 'klamra': 3}
# the elements that lie on others of their own garment, and how high; an apron's straps under its sheet
FLAT = {'kieszen': .45}  # a pocket stands too little off its cloth for a whole shadow
COAT_CUFF = .45  # on a coat's dark wool the whole shadow of the turned-up cuff lay as soot
NO_SHADOW = 'karczek', 'guziki', 'klamra'  # the yoke goes on as the shirt, the others are smaller than the cloth's net


def openings(elements, closed):
    """Points along the edges the elements leave open together (a seam between two of them is none); `closed`: the levels (from, to) between
    which an edge lies under another garment and lets nobody look in."""
    from panels import places
    p = np.concatenate([e.p for e in elements])
    t = np.concatenate([e.t + o for e, o in zip(elements, np.cumsum([0] + [len(e.p) for e in elements]))])
    at = places(p)
    one = np.zeros((at.max() + 1, 3))
    one[at] = p
    r = rims(at[t])
    q = one[r[:, [0, 2]]]
    q = q[~((q[:, :, 1] > closed[0]) & (q[:, :, 1] < closed[1])).all(1)]
    return np.concatenate([q[:, 0], q.mean(1)])


def hidden(p, t, n, cover, edge, safe=SAFE):
    """Which triangles of (p, t), normals `n`, the elements `cover` hide: every corner and the middle has cloth straight over it, within
    `LID`, and none lies nearer than `safe` (one number, or one a point) to `edge`, the points where that cloth ends."""
    from scipy.spatial import cKDTree
    q, qt = np.concatenate([e.p for e in cover]), np.concatenate([e.t + o for e, o in zip(cover, np.cumsum([0] + [len(e.p) for e in cover]))])
    used = np.unique(t)
    near = lambda x, way: covered(x, way, q, qt)
    ok = np.zeros(len(p), bool)
    ok[used] = near(p[used], n[used])
    if len(edge):
        far, k = cKDTree(edge).query(p[used])
        ok[used] &= far > np.broadcast_to(safe, len(edge))[k]
    whole = ok[t].all(1)
    mid, way = p[t[whole]].mean(1), n[t[whole]].mean(1)
    whole[whole] = near(mid, way / (np.linalg.norm(way, axis=1, keepdims=True) + 1e-12))
    return whole


def apart(p, t, edge, cover, safe=SAFE):
    """Which of the triangles left lie in islands that come nowhere near an opening (`safe` metres from `edge`): folds of the skin, as between
    the legs, whose own way out meets no cloth. An island counts when the cloth of `cover` stands on all four sides of each of its points."""
    from panels import places
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    at = places(p)[t]
    a, b = at[:, [0, 1]].ravel(), at[:, [1, 2]].ravel()
    n = at.max() + 1
    island = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (n, n)), directed=False)[1][at[:, 0]]
    from scipy.spatial import cKDTree
    far, k = cKDTree(edge).query(p[t])
    near = (far < np.broadcast_to(safe, len(edge))[k]).any(1)
    out = ~np.isin(island, np.unique(island[near]))
    q, qt = np.concatenate([e.p for e in cover]), np.concatenate([e.t + o for e, o in zip(cover, np.cumsum([0] + [len(e.p) for e in cover]))])
    for k in np.unique(island[out]):
        x = p[np.unique(t[island == k])]
        if not all(covered(x, np.tile(np.array(way, float), (len(x), 1)), q, qt, ROUND).all() for way in ((1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1))):
            out[island == k] = False
    return out


def covered(x, way, q, qt, reach=LID):
    """Whether the ray from each point along its normal meets the mesh within `reach`, or lies on its inner side."""
    out = np.zeros(len(x), bool)
    mid, size = q[qt].mean(1), np.linalg.norm(q[qt] - q[qt].mean(1, keepdims=True), axis=2).max(1).max()
    from scipy.spatial import cKDTree
    tree = cKDTree(mid)
    a, e1, e2 = q[qt[:, 0]], q[qt[:, 1]] - q[qt[:, 0]], q[qt[:, 2]] - q[qt[:, 0]]
    for i, (o, d, close) in enumerate(zip(x, way, tree.query_ball_point(x + way * reach / 2, reach / 2 + size))):
        k = np.sort(np.array(close, int))
        if not len(k):
            continue
        h = np.cross(d, e2[k])
        det = (e1[k] * h).sum(1)
        f = 1 / np.where(np.abs(det) < 1e-14, np.inf, det)
        s = o - a[k]
        c = np.cross(s, e1[k])
        u, v, far = (s * h).sum(1) * f, (c @ d) * f, (c * e2[k]).sum(1) * f
        out[i] = ((f != 0) & (u >= 0) & (v >= 0) & (u + v <= 1) & (far > -.002) & (far < reach)).any()
    return out


def compact(e, gone):
    """The element without the triangles `gone` and without the points nothing uses then."""
    e.ahead = int((~gone[len(gone) - e.ahead:]).sum())
    used, t = np.unique(e.t[~gone], return_inverse=True)
    e.p, e.n, e.w, e.edge, e.shade, e.t = e.p[used], e.n[used], e.w[used], e.edge[used], e.shade[used], t.reshape(-1, 3)
    return e
