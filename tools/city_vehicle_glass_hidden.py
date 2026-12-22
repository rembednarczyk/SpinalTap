"""The close-up's body triangles no one sees (ADR-0131 point 5, the 930's plates within its 12 thousand triangles: the
orchestrator's decision of 20.12 "Porsche odchudzone w wypieku"): dropped before the plates, on the looks `SLIM`.

Seen: met first by a ray from an eye to a point of a triangle (its middle and two thirds of the way to each corner),
the panes passed through, as the skin draws it (the first face turned to the ray) or as its outline might (the first
face either way). The eyes on every body that wears the look (`fit_of`, as the probe's `_worn`): round the car 1.5 m
and 4 m off its sides and ends, every 22.5 degrees, from 0.5 m under the road to 3 m up, over it and 1.5 m under
it (an overturned or rolled car shows its underside); in the cabin at her eye and the
camera's, beside her (the cabin's side camera), on the passenger's seat and on the back seats. Three times: the car as
it stands, its doors gone (open: the jambs), its wheels gone (turned: the arches). A triangle seen by none, on the
body (not a pane, not a part: the wheels, the doors, the pods), goes. Once: the file keeps their number
(`extras.slim`), and a second pass leaves it as it is (the bake's bytes the same; the rays to the triangles gone
would not be cast again). The 930: 429 of its 11 849 triangles (with the eyes under it; 475 without, its floor gone from under it), its outside on the street's shots as it was.
"""
import copy
import sys

import numpy as np
from city_vehicle_glass_plates import PLATED, _kinds, _ranges, _remap, _worn

# The looks slimmed (on the bodies of `PLATED`).
SLIM = ('veh-porsche',)
# The rays cast at once (memory: the pairs of a ray and a triangle over its tile).
BATCH = 8192


def _angles(v):
    """Azimuth and elevation (degrees) of directions `v` [n, 3]."""
    r = np.linalg.norm(v, axis=-1)
    return np.degrees(np.arctan2(v[..., 0], v[..., 2])), np.degrees(np.arcsin(np.clip(v[..., 1] / np.maximum(r, 1e-12), -1, 1)))


def _pairs(eye, T, targets, TILE):
    """(ray, triangle) pairs whose tiles meet: each ray's tile against each triangle's tiles. An eye with the whole car
    ahead of it (round it, over it, under it): tiles on its picture plane looking at the car (a triangle's picture a
    triangle, its corners' box exact, a tile more each way), `TILE` degrees at the middle. An eye in the cabin: tiles
    of its sky (azimuth and elevation, an edge's bulge a tile more, the whole round near the poles or across the back)."""
    # Towards the rays' targets (the triangles gone in a configuration stand far off).
    ahead = targets.mean(0) - eye
    ahead /= np.linalg.norm(ahead)
    side = np.cross([0.0, 1.0, 0.0] if abs(ahead[1]) < 0.9 else [1.0, 0.0, 0.0], ahead)
    side /= np.linalg.norm(side)
    up = np.cross(ahead, side)
    # A triangle gone (a configuration's door or wheel, stood far off) meets no tile.
    gone = np.abs(T).max((1, 2)) > 1e5
    depth = (T - eye) @ ahead
    if (depth[~gone] > 0.05).all() and ((targets - eye) @ ahead > 0.05).all():
        step = np.tan(np.radians(TILE))
        tx, ty = ((targets - eye) @ side) / ((targets - eye) @ ahead), ((targets - eye) @ up) / ((targets - eye) @ ahead)
        x0, y0 = tx.min(), ty.min()
        n_az = int((tx.max() - x0) / step) + 1
        n_rows = int((ty.max() - y0) / step) + 1
        depth = np.where(gone[:, None], 1.0, depth)
        X, Y = ((T - eye) @ side) / depth, ((T - eye) @ up) / depth
        lo_az = np.clip(np.floor((X.min(1) - x0) / step).astype(int) - 1, 0, n_az - 1)
        hi_az = np.clip(np.floor((X.max(1) - x0) / step).astype(int) + 1, -1, n_az - 1)
        lo_el = np.clip(np.floor((Y.min(1) - y0) / step).astype(int) - 1, 0, n_rows)
        hi_el = np.clip(np.floor((Y.max(1) - y0) / step).astype(int) + 1, -1, n_rows - 1)
        # Off the targets' picture: no tile.
        off = (X.max(1) < x0 - step) | (X.min(1) > x0 + n_az * step) | (Y.max(1) < y0 - step) | (Y.min(1) > y0 + n_rows * step)
        hi_el = np.where(off, lo_el - 1, hi_el)
        hi_az = np.where(off, lo_az, hi_az)
        ray_tile = np.floor((ty - y0) / step).astype(int) * n_az + np.floor((tx - x0) / step).astype(int)
    else:
        az, el = _angles(T - eye)
        # An edge's bulge off its corners' box: up to a quarter of the triangle's span (and a tile).
        bulge = 1 + ((el.max(1) - el.min(1)) / TILE / 4).astype(int) + ((np.ptp(np.unwrap(np.radians(az), axis=1), 1) * 180 / np.pi) / TILE / 4).astype(int)
        lo_el = np.floor((el.min(1) + 90) / TILE).astype(int) - bulge
        hi_el = np.floor((el.max(1) + 90) / TILE).astype(int) + bulge
        n_az = round(360 / TILE)
        span = az.max(1) - az.min(1)
        wrap = span > 180
        # Across the back (+-180): the azimuths shifted by 360 where negative.
        a = np.where(wrap[:, None] & (az < 0), az + 360, az)
        lo_az = np.floor((a.min(1) + 180) / TILE).astype(int) - bulge
        hi_az = np.floor((a.max(1) + 180) / TILE).astype(int) + bulge
        whole = (np.abs(el).max(1) > 80) | ((hi_az - lo_az) > n_az // 2)
        lo_az = np.where(whole, 0, lo_az)
        hi_az = np.where(whole, n_az - 1, hi_az)
        lo_el, hi_el = np.maximum(lo_el, 0), np.minimum(hi_el, int(180 / TILE) - 1)
        ra, re = _angles(targets - eye)
        ray_tile = (np.floor((re + 90) / TILE).astype(int)) * n_az + np.floor((ra + 180) / TILE).astype(int) % n_az
    order = np.argsort(ray_tile, kind='stable')
    tiles, start = np.unique(ray_tile[order], return_index=True)
    stop = np.append(start[1:], len(order))
    # Each triangle's tiles, all at once.
    hi_el = np.where(gone, lo_el - 1, hi_el)
    n_a, n_e = np.maximum(hi_az - lo_az + 1, 0), np.maximum(hi_el - lo_el + 1, 0)
    count = n_a * n_e
    tri = np.repeat(np.arange(len(T)), count)
    j = np.arange(count.sum()) - np.repeat(np.cumsum(count) - count, count)
    tile = (lo_el[tri] + j // n_a[tri]) * n_az + (lo_az[tri] + j % n_a[tri]) % n_az
    at = np.minimum(np.searchsorted(tiles, tile), len(tiles) - 1)
    met = tiles[at] == tile
    tri, at = tri[met], at[met]
    many = stop[at] - start[at]
    f = np.repeat(tri, many)
    k = np.arange(many.sum()) - np.repeat(np.cumsum(many) - many, many)
    return order[np.repeat(start[at], many) + k], f


def seen_from(eye, P0, E1, E2, NS, glass, targets):
    """The triangles seen from `eye` along its rays to `targets`: (as drawn, either way) masks. The rays a batch of
    `BATCH` at a time (each ray's first face its own: the same masks, in a bounded memory)."""
    if len(targets) > BATCH:
        drawn, either = np.zeros(len(P0), bool), np.zeros(len(P0), bool)
        for c in range(0, len(targets), BATCH):
            d, e = seen_from(eye, P0, E1, E2, NS, glass, targets[c:c + BATCH])
            drawn |= d
            either |= e
        return drawn, either
    T = np.stack([P0, P0 + E1, P0 + E2], 1)
    # Tiles of about a centimetre where the car is: finer the farther the eye.
    r, f = _pairs(eye, T, targets, max(0.1, min(1.0, np.degrees(0.01 / np.linalg.norm(targets.mean(0) - eye)))))
    keep = ~glass[f]
    r, f = r[keep], f[keep]
    hits = []
    for c in range(0, len(r), 1 << 20):
        rc, fc = r[c:c + (1 << 20)], f[c:c + (1 << 20)]
        d = targets[rc] - eye
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        p = np.cross(d, E2[fc])
        det = (E1[fc] * p).sum(1)
        ok = np.abs(det) >= 1e-12
        det = np.where(ok, det, 1.0)
        s = eye - P0[fc]
        u = (s * p).sum(1) / det
        q = np.cross(s, E1[fc])
        w = (q * d).sum(1) / det
        t = (E2[fc] * q).sum(1) / det
        hit = ok & (u >= 0) & (u <= 1) & (w >= 0) & (u + w <= 1) & (t > 0)
        hits.append((rc[hit], fc[hit], t[hit], (NS[fc[hit]] * d[hit]).sum(1) < 0))
    if not hits:
        return np.zeros(len(P0), bool), np.zeros(len(P0), bool)
    r, f, t, front = (np.concatenate([h[k] for h in hits]) for k in range(4))
    drawn, either = np.zeros(len(P0), bool), np.zeros(len(P0), bool)
    for mask, out in ((front, drawn), (np.ones(len(r), bool), either)):
        rr, ff, tt = r[mask], f[mask], t[mask]
        o = np.lexsort((tt, rr))
        first = np.ones(len(o), bool)
        first[1:] = rr[o][1:] != rr[o][:-1]
        out[ff[o][first]] = True
    return drawn, either


def _eyes(P, body, config):
    """The eyes of a configuration (`all`, `doors` gone, `wheels` gone) on a body worn (`P` its points)."""
    lo, hi = P.min(0), P.max(0)
    c, h = (lo + hi) / 2, (hi - lo) / 2
    w, length, _ = body
    x, z = -0.42 * w / 2, -0.065 * length
    out = []
    for off in (1.5, 4.0):
        for az in np.arange(0, 360, 22.5):
            a = np.radians(az)
            # Low and under the ground too: an overturned or rolled car shows its underside (G-1158, the close-up
            # drawn tilted).
            for y in (-0.5, 0.05, 0.3, 1.0, 1.7, 3.0):
                e = (c[0] + np.sin(a) * (h[0] + off), y, c[2] + np.cos(a) * (h[2] + off))
                # Into the open door's jambs from its side; under the arches from low down.
                if config == 'all' or (config == 'doors' and abs(e[0] - c[0]) > h[0]) or (config == 'wheels' and y <= 1.0):
                    out.append(e)
    out.append((c[0], 6.0, c[2]))
    # Under its footprint (its underside, the car on its roof).
    out += [(c[0] + u * h[0], -1.5, c[2] + v * h[2]) for u in (-0.6, 0.0, 0.6) for v in (-0.65, -0.22, 0.22, 0.65)]
    return out + [(x, 0.95, z), (x, 1.0, z), (x + 0.4, 1.0, z), (-x, 1.0, z), (0.3, 1.0, z - 0.9), (-0.3, 1.0, z - 0.9)]


def unseen(m, ex, look):
    """The body's triangles seen from no eye on no body of the look, in no configuration: a mask over triangles."""
    I = m['ind'].reshape(-1, 3)
    kind = _kinds(m, ex)
    part = np.zeros(len(m['pos']), bool)
    for r, _ in _ranges(ex):
        part[r['first']:r['first'] + r['count']] = True
    seen = np.zeros(len(I), bool)
    for body in PLATED[look]['bodies']:
        P, N, Iw, kw = _worn(m, ex, kind, body)
        for config in ('all', 'doors', 'wheels'):
            gone = np.zeros(len(Iw), bool)
            for r, k in _ranges(ex):
                if (config == 'doors' and k in ('door', 'doorRight')) or (config == 'wheels' and k == 'wheels'):
                    gone |= ((Iw >= r['first']) & (Iw < r['first'] + r['count'])).all(1)
            T = P[Iw].astype(np.float64)
            T[gone] = 1e6
            P0, E1, E2 = T[:, 0], T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
            NS = N[Iw].astype(np.float64).sum(1)
            mids = T.mean(1)
            targets = np.concatenate([mids] + [mids + (T[:, k] - mids) * 2 / 3 for k in range(3)])[np.tile(~gone, 4)]
            for e in _eyes(P[~np.isin(np.arange(len(P)), Iw[gone])], body, config):
                drawn, either = seen_from(np.array(e, float), P0, E1, E2, NS, kw == 2, targets)
                seen |= (drawn | either)[:len(I)]
            print(f"{m['key']}: {body} {config}: {int(seen.sum())} seen", file=sys.stderr)
    return (kind == 0) & ~part[I].any(1) & ~seen


def slim(m, ex):
    """The close-up without its body's triangles no one sees, on the looks `SLIM`, once (`extras.slim` their number):
    (model, extras). Its panes' range moved down by the triangles gone before it; its unused vertices gone too."""
    look = m['key'][:-len('-hi')]
    if look not in SLIM or 'slim' in ex:
        return m, ex
    gone = unseen(m, ex, look)
    I = m['ind'].reshape(-1, 3)
    # Its number before the panes' range, as a second pass reads them (the same bytes).
    ex = {**{k: v for k, v in ex.items() if k != 'glass'}, 'slim': int(gone.sum()), **({'glass': ex['glass']} if 'glass' in ex else {})}
    for k in ('glass',):
        if k in ex:
            before = int(gone[:ex[k]['first'] // 3].sum())
            ex[k] = {'first': ex[k]['first'] - before * 3, 'count': ex[k]['count']}
    I = I[~gone]
    used = np.zeros(len(m['pos']), bool)
    used[I] = True
    new_of = np.where(used, np.cumsum(used) - 1, -1)
    ex = copy.deepcopy(ex)
    return _remap({**m, 'ind': I.reshape(-1)}, ex, new_of, int(used.sum())), ex
