"""The layers of a dressed figure (ADR-0132 E3e): what of them nobody sees is cut away, the rest goes into the file, apart or as one mesh.

The drawing of the seams is one small picture, a column a role: down a column lie the first five centimetres from an edge, so a point's
place in it is its distance from the nearest seam and a line of stitches runs along every edge at the same few millimetres.
"""
import io

import numpy as np
from PIL import Image

from panels import rims

SIZE, DEEP, WIDE = 128, .05, 16  # pixels of the picture's side, metres its height covers, pixels of a role's column
STITCH, SEAM = .0012, .0016  # metres: a stitch line's width, the dark of the seam itself
SAFE, LID = .035, .10  # metres a hidden triangle lies from the edge of what covers it, and the furthest a cover may hang over it


def picture(colours, stitches):
    """The PNG of the roles' columns; `colours` {role: '#rrggbb'}, `stitches` {role: mm from the edge or None}; (bytes, {role: column})."""
    out, columns = np.zeros((SIZE, SIZE, 3)), {}
    deep = (np.arange(SIZE) + .5) / SIZE * DEEP
    for i, role in enumerate(sorted(colours)):
        base = np.array([int(colours[role][k:k + 2], 16) for k in (1, 3, 5)], float)
        tone = 1 - .38 * np.clip(1.5 - deep / SEAM, 0, 1)
        if stitches.get(role):
            tone = tone - .30 * np.clip(1.5 - np.abs(deep - stitches[role] / 1000) / STITCH * 2, 0, 1)
        out[:, i * WIDE:(i + 1) * WIDE] = (base * tone[:, None])[:, None]
        columns[role] = i
    if len(colours) * WIDE > SIZE:
        raise ValueError(f'obrazek ma {SIZE // WIDE} kolumn, ról jest {len(colours)}')
    data = io.BytesIO()
    Image.fromarray(out.round().clip(0, 255).astype(np.uint8)).save(data, 'PNG', compress_level=9)
    return data.getvalue(), columns


def drawn(e, columns):
    """The UVs of an element's points."""
    u = np.full(len(e.p), (columns[e.role] + .5) * WIDE / SIZE)
    return np.column_stack([u, np.clip(e.edge / DEEP, .5 / SIZE, 1 - .5 / SIZE)])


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


def hidden(p, t, n, cover, edge):
    """Which triangles of (p, t), normals `n`, the elements `cover` hide: every corner and the middle has cloth straight over it, within
    `LID`, and none lies nearer than `SAFE` to `edge`, the points where that cloth ends."""
    from scipy.spatial import cKDTree
    q, qt = np.concatenate([e.p for e in cover]), np.concatenate([e.t + o for e, o in zip(cover, np.cumsum([0] + [len(e.p) for e in cover]))])
    used = np.unique(t)
    near = lambda x, way: covered(x, way, q, qt)
    ok = np.zeros(len(p), bool)
    ok[used] = near(p[used], n[used])
    if len(edge):
        ok[used] &= cKDTree(edge).query(p[used])[0] > SAFE
    whole = ok[t].all(1)
    mid, way = p[t[whole]].mean(1), n[t[whole]].mean(1)
    whole[whole] = near(mid, way / (np.linalg.norm(way, axis=1, keepdims=True) + 1e-12))
    return whole


def covered(x, way, q, qt):
    """Whether the ray from each point along its normal meets the mesh within `LID`, or lies on its inner side."""
    out = np.zeros(len(x), bool)
    mid, size = q[qt].mean(1), np.linalg.norm(q[qt] - q[qt].mean(1, keepdims=True), axis=2).max(1).max()
    from scipy.spatial import cKDTree
    tree = cKDTree(mid)
    a, e1, e2 = q[qt[:, 0]], q[qt[:, 1]] - q[qt[:, 0]], q[qt[:, 2]] - q[qt[:, 0]]
    for i, (o, d, close) in enumerate(zip(x, way, tree.query_ball_point(x + way * LID / 2, LID / 2 + size))):
        k = np.sort(np.array(close, int))
        if not len(k):
            continue
        h = np.cross(d, e2[k])
        det = (e1[k] * h).sum(1)
        f = 1 / np.where(np.abs(det) < 1e-14, np.inf, det)
        s = o - a[k]
        c = np.cross(s, e1[k])
        u, v, far = (s * h).sum(1) * f, (c @ d) * f, (c * e2[k]).sum(1) * f
        out[i] = ((f != 0) & (u >= 0) & (v >= 0) & (u + v <= 1) & (far > -.002) & (far < LID)).any()
    return out


def compact(e, gone):
    """The element without the triangles `gone` and without the points nothing uses then."""
    used, t = np.unique(e.t[~gone], return_inverse=True)
    e.p, e.n, e.w, e.edge, e.t = e.p[used], e.n[used], e.w[used], e.edge[used], t.reshape(-1, 3)
    return e
