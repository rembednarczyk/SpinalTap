"""Cross-sections of a mesh along an axis (ADR-0132 pkt 11, E2): the measured profile of a part, plain numpy.

A plane across the axis at the station `s` cuts the part's triangles into segments; from the middle of the segments'
bounding box rays at `n` equal angles find the outermost crossing, which is the ring's radius at that angle (the
star-shaped outline of the section about its centre). An angle whose ray meets nothing meets the chord between its
neighbours' hits, a station with no section takes the centre of its neighbours and the radius 0.
"""
import numpy as np

from geometry import angles


def local(points, o, d, u):
    """Points as (s, a, b): along the axis and across it in the frame (u, v = d x u)."""
    p = np.asarray(points, float) - np.asarray(o, float)
    v = np.cross(d, u)
    return np.stack([p @ d, p @ u, p @ v], axis=1)


def cut(tris, s):
    """Segments (M x 2 x 2, the across coordinates) of the triangles (T x 3 x 3 in local coordinates) crossing the
    plane at `s`; vertices on the plane are nudged up by a nanometre."""
    h = tris[:, :, 0] - s
    h = np.where(h == 0.0, 1e-9, h)
    above = h > 0
    n_above = above.sum(axis=1)
    sel = (n_above == 1) | (n_above == 2)
    t, h, above = tris[sel], h[sel], above[sel]
    if not len(t):
        return np.zeros((0, 2, 2))
    # the lone vertex (on its own side of the plane) and the two edges from it
    lone = np.where(n_above[sel] == 1, np.argmax(above, axis=1), np.argmin(above, axis=1))
    idx = np.arange(len(t))
    pts = []
    for k in (1, 2):
        other = (lone + k) % 3
        a, b = t[idx, lone], t[idx, other]
        ha, hb = h[idx, lone], h[idx, other]
        w = (ha / (ha - hb))[:, None]
        pts.append((a + w * (b - a))[:, 1:])
    return np.stack(pts, axis=1)


def rays(seg, centre, n):
    """Distance from `centre` to the outermost crossing of each of `n` rays with the segments; NaN for a miss."""
    a = angles(n)
    dirs = np.stack([np.cos(a), np.sin(a)], axis=1)            # n x 2
    p = seg[:, 0] - centre                                       # M x 2
    e = seg[:, 1] - seg[:, 0]                                    # M x 2
    # centre + t dir = p0 + w e  ->  t dir - w e = p
    den = dirs[:, None, 0] * (-e[None, :, 1]) - dirs[:, None, 1] * (-e[None, :, 0])   # n x M
    with np.errstate(divide='ignore', invalid='ignore'):
        t = (p[None, :, 0] * (-e[None, :, 1]) - p[None, :, 1] * (-e[None, :, 0])) / den
        w = (dirs[:, None, 0] * p[None, :, 1] - dirs[:, None, 1] * p[None, :, 0]) / den
    ok = (np.abs(den) > 1e-12) & (t > 0) & (w >= -1e-9) & (w <= 1 + 1e-9)  # a ray through a vertex hits both edges
    t = np.where(ok, t, -np.inf).max(axis=1)
    return np.where(np.isfinite(t), t, np.nan)


def fill_chords(r):
    """A missed ray (NaN) meets the chord between the nearest hits on either side of it (the polygon of the hits),
    or gets 0 when the chord does not cross it (hits more than half a turn apart); all NaN stays NaN. Filling by
    the neighbours' radii instead drew spikes where a section has no surface of this part (the front of the hips,
    under the spine)."""
    r = np.asarray(r, float)
    n = len(r)
    good = np.nonzero(~np.isnan(r))[0]
    if len(good) in (0, n):
        return r
    a = angles(n)
    pts = np.stack([r * np.cos(a), r * np.sin(a)], axis=1)
    out = r.copy()
    for j in np.nonzero(np.isnan(r))[0]:
        k = np.searchsorted(good, j)
        i0, i1 = good[k - 1], good[k % len(good)]
        p0, p1 = pts[i0], pts[i1]
        d = np.array([np.cos(a[j]), np.sin(a[j])])
        e = p1 - p0
        den = d[0] * (-e[1]) - d[1] * (-e[0])
        if abs(den) < 1e-12:
            out[j] = 0.0
            continue
        t = (p0[0] * (-e[1]) - p0[1] * (-e[0])) / den
        w = (d[0] * p0[1] - d[1] * p0[0]) / den
        out[j] = max(float(t), 0.0) if 0.0 <= w <= 1.0 else 0.0
    return out


def profile(tris, stations, n):
    """Centres (K x 2) and radii (K x n) of the sections at the stations; empty stations get radius 0 and the centre
    interpolated along the axis."""
    k = len(stations)
    c = np.full((k, 2), np.nan)
    r = np.zeros((k, n))
    for i, s in enumerate(stations):
        seg = cut(tris, s)
        if not len(seg):
            continue
        flat = seg.reshape(-1, 2)
        c[i] = (flat.min(axis=0) + flat.max(axis=0)) / 2
        ri = fill_chords(rays(seg, c[i], n))
        r[i] = np.nan_to_num(ri, nan=0.0)
    good = np.nonzero(~np.isnan(c[:, 0]))[0]
    if not len(good):
        return np.zeros((k, 2)), r
    for j in (0, 1):
        c[:, j] = np.interp(np.arange(k), good, c[good, j])
    return c, r


def stations(lo, hi, step, end=0.0005):
    """Stations from just inside one end of the part to just inside the other, about `step` apart."""
    count = max(3, int(np.ceil((hi - lo) / step)) + 1)
    return np.linspace(lo + end, hi - end, count)
