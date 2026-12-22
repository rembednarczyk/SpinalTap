"""The probe's rays for the close-ups' plates (`city_vehicle_glass_plates`, ADR-0131 pkt 5): what the street sees
through each pane (`rays`, the engine's `throughGlass`) and which plates meet the driver's sight lines (`_plate_rays`,
`_meets`), split from the plates (ADR-0031). A ray tries only the faces it may meet: the faces' boxes as its eye sees
them (`_View`), the plates' spheres against the panes' (`_plate_rays`); on those the same arithmetic face by face as
on all, so the same faces, distances and order (the self-test of `city_vehicle_glass` checks the files' bytes). Trying
every face for every ray took the self-test over 20 s in CI (G-1832's test, 21.12); now some 5 s.

Usage: from city_vehicle_glass_plates.
"""
import math

import numpy as np

def _hits(P0, E1, E2, NS, o, d, far):
    """Each face met along the ray (`hitsAlong`): (faces, distances, facing), nearest first. The products written out
    by component: the same arithmetic as `np.cross` and a sum over three, without their cost on a few faces."""
    ex, ey, ez = E2[:, 0], E2[:, 1], E2[:, 2]
    px, py, pz = d[1] * ez - d[2] * ey, d[2] * ex - d[0] * ez, d[0] * ey - d[1] * ex
    det = E1[:, 0] * px + E1[:, 1] * py + E1[:, 2] * pz
    ok = np.abs(det) >= 1e-12
    det = np.where(ok, det, 1.0)
    s = o - P0
    sx, sy, sz = s[:, 0], s[:, 1], s[:, 2]
    u = (sx * px + sy * py + sz * pz) / det
    ax, ay, az = E1[:, 0], E1[:, 1], E1[:, 2]
    qx, qy, qz = sy * az - sz * ay, sz * ax - sx * az, sx * ay - sy * ax
    w = (qx * d[0] + qy * d[1] + qz * d[2]) / det
    t = (ex * qx + ey * qy + ez * qz) / det
    hit = ok & (u >= 0) & (u <= 1) & (w >= 0) & (u + w <= 1) & (t > 0) & (t < far)
    f = np.flatnonzero(hit)
    f = f[np.argsort(t[f], kind='stable')]
    return f, t[f], (NS[f, 0] * d[0] + NS[f, 1] * d[1] + NS[f, 2] * d[2]) < 0


class _View:
    """The faces as an eye sees them (a perspective projection on the plane square to `ahead`): each face's box there,
    so a ray from the eye tries only the faces whose box holds its own point (`_hits` on them, the same arithmetic face
    by face, so the same faces, distances and order). A face reaching to or behind the eye's plane is always tried.
    The probe tried every face for every ray: some 40 thousand rays over 12 thousand faces, a minute of the self-test."""

    def __init__(self, T, eye, ahead):
        self.eye, self.ahead = eye, ahead / np.linalg.norm(ahead)
        r = np.cross(self.ahead, [0.0, 1.0, 0.0] if abs(self.ahead[1]) < 0.9 else [1.0, 0.0, 0.0])
        self.r = r / np.linalg.norm(r)
        self.u = np.cross(self.r, self.ahead)
        rel = T - eye
        depth = rel @ self.ahead
        self.always = depth.min(1) <= 1e-6
        safe = np.where(self.always[:, None], 1.0, depth)
        x, y = (rel @ self.r) / safe, (rel @ self.u) / safe
        self.box = (x.min(1), x.max(1), y.min(1), y.max(1))

    def faces(self, d):
        """The faces a ray along `d` may meet, in their order."""
        dd = d @ self.ahead
        if dd <= 1e-9:
            return np.flatnonzero(self.always)
        x, y = (d @ self.r) / dd, (d @ self.u) / dd
        x0, x1, y0, y1 = self.box
        e = 1e-7 * (1 + abs(x) + abs(y))
        return np.flatnonzero(self.always | ((x0 <= x + e) & (x1 >= x - e) & (y0 <= y + e) & (y1 >= y - e)))


def _hits_in(view, P0, E1, E2, NS, ds, fars):
    """`_hits` from the view's eye along each of `ds` (short of `fars`) on the faces it may meet (`_View.faces`), all
    rays' faces in one pass of the same arithmetic face by face: [(faces, distances, facing), nearest first] a ray."""
    cs = [view.faces(d) for d in ds]
    if not cs:
        return []
    R = np.repeat(np.arange(len(ds)), [len(c) for c in cs])
    F = np.concatenate(cs)
    D = np.asarray(ds)[R]
    d0, d1, d2 = D[:, 0], D[:, 1], D[:, 2]
    ex, ey, ez = E2[F, 0], E2[F, 1], E2[F, 2]
    px, py, pz = d1 * ez - d2 * ey, d2 * ex - d0 * ez, d0 * ey - d1 * ex
    ax, ay, az = E1[F, 0], E1[F, 1], E1[F, 2]
    det = ax * px + ay * py + az * pz
    ok = np.abs(det) >= 1e-12
    det = np.where(ok, det, 1.0)
    s = view.eye - P0[F]
    sx, sy, sz = s[:, 0], s[:, 1], s[:, 2]
    u = (sx * px + sy * py + sz * pz) / det
    qx, qy, qz = sy * az - sz * ay, sz * ax - sx * az, sx * ay - sy * ax
    w = (qx * d0 + qy * d1 + qz * d2) / det
    t = (ex * qx + ey * qy + ez * qz) / det
    hit = np.flatnonzero(ok & (u >= 0) & (u <= 1) & (w >= 0) & (u + w <= 1) & (t > 0) & (t < np.asarray(fars)[R]))
    # By ray, then nearest first (ties in the faces' order, as a stable sort of one ray's).
    hit = hit[np.lexsort((t[hit], R[hit]))]
    facing = (NS[F[hit], 0] * d0[hit] + NS[F[hit], 1] * d1[hit] + NS[F[hit], 2] * d2[hit]) < 0
    cut = np.searchsorted(R[hit], np.arange(len(ds) + 1))
    return [(F[hit[i:j]], t[hit[i:j]], facing[i:j]) for i, j in zip(cut[:-1], cut[1:])]


def rays(P, N, I, kind):
    """What the street sees through each pane (`throughGlass`'s rays): {(azimuth, eye height, pane): (eye, direction,
    distance to the pane, what it sees: ('shown', face) a face turned to it, ('pane', face) the street through another
    pane, ('hole', face or -1) a face culled or nothing, and its distance)}. `kind`: per triangle 0 the body, 1 a
    plate, 2 a pane, 3 the engine's inside of a door."""
    T = P[I].astype(np.float64)
    P0, E1, E2 = T[:, 0], T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
    NS = N[I].astype(np.float64).sum(1)
    lo, hi = P.min(0).astype(np.float64), P.max(0).astype(np.float64)
    c, h = (lo + hi) / 2, (hi - lo) / 2
    glass = kind == 2
    out = {}
    for az in range(0, 360, 45):
        for y in (1.2, 1.7):
            a = az * np.pi / 180
            eye = np.array([c[0] + np.sin(a) * (h[0] + 4), y, c[2] + np.cos(a) * (h[2] + 4)])
            view = _View(T, eye, c - eye)
            todo = []
            for f in np.flatnonzero(glass):
                mid = P0[f] + (E1[f] + E2[f]) / 3
                length = math.hypot(*(mid - eye))
                d = (mid - eye) / length
                if NS[f] @ d / (np.linalg.norm(NS[f]) or 1) > -0.1:
                    continue
                todo.append((f, d, length))
            met = _hits_in(view, P0, E1, E2, NS, [d for _, d, _ in todo], [length + 8 for _, _, length in todo])
            for (f, d, length), (fs, ts, facing) in zip(todo, met):
                at = np.flatnonzero(fs == f)
                if not len(at) or (facing[:at[0]] & ~glass[fs[:at[0]]] & (ts[:at[0]] < length - 1e-4)).any():
                    continue
                keep = (np.arange(len(fs)) > at[0]) & (ts > length + 1e-4)
                fs, ts, facing = fs[keep], ts[keep], facing[keep]
                drawn = facing & ~glass[fs]
                shown = (int(fs[drawn][0]), ts[drawn][0]) if drawn.any() else (-1, np.inf)
                hole = (-1, np.inf)
                for k in np.flatnonzero((kind[fs] == 0) & ~facing):
                    if not (drawn & (np.abs(ts - ts[k]) < 1e-3)).any():
                        hole = (int(fs[k]), ts[k])
                        break
                pane = (int(fs[glass[fs]][0]), ts[glass[fs]][0]) if glass[fs].any() else (-1, np.inf)
                if shown[0] >= 0 and shown[1] <= hole[1]:
                    seen = ('shown',) + shown
                elif pane[1] < min(shown[1], hole[1]):
                    seen = ('pane',) + pane
                else:
                    seen = ('hole',) + hole
                out[(az, y, int(f))] = (eye, d, length, seen)
    return out


def probe(P, N, I, kind):
    """The holes behind the panes: [(eye, direction, distance to the pane, face met or -1, its distance or None, the
    pane)]."""
    return [(eye, d, length, seen[1], None if seen[1] < 0 else float(seen[2]), key[2])
            for key, (eye, d, length, seen) in rays(P, N, I, kind).items() if seen[0] == 'hole']


def _sphere(tris):
    """Each triangle's middle and the radius through its farthest corner, a hair wider for rounding."""
    C = tris.mean(1)
    return C, np.sqrt(((tris - C[:, None]) ** 2).sum(2).max(1)) * (1 + 1e-6) + 1e-6


def _plate_rays(T, plates, pane, per, eye):
    """Each plate with the rays from `eye` that may meet it: [(plate, ray indices)], those with some; the rays `per`
    to a pane, pane by pane (`pane`: their triangles). From the eye a plate's sphere and a pane's (`_sphere`) must
    overlap in angle for a ray to the pane to meet the plate; an eye in either sphere tries them all."""
    out = []
    if not len(plates):
        return out
    Cp, Rp = _sphere(T[plates])
    Cg, Rg = _sphere(pane)
    Vp, Vg = Cp - eye, Cg - eye
    Lp, Lg = np.linalg.norm(Vp, axis=1), np.linalg.norm(Vg, axis=1)
    half_p = np.where(Rp < Lp, np.arcsin(np.minimum(Rp / np.maximum(Lp, 1e-12), 1.0)), np.pi)
    half_g = np.where(Rg < Lg, np.arcsin(np.minimum(Rg / np.maximum(Lg, 1e-12), 1.0)), np.pi)
    cos = np.clip((Vp / np.maximum(Lp, 1e-12)[:, None]) @ (Vg / np.maximum(Lg, 1e-12)[:, None]).T, -1.0, 1.0)
    near = np.arccos(cos) <= half_p[:, None] + half_g[None] + 1e-6
    for k, f in enumerate(plates):
        g = np.flatnonzero(near[k])
        if len(g):
            out.append((f, (g[:, None] * per + np.arange(per)[None]).reshape(-1)))
    return out


def _meets(P0, E1, E2, NS, eye, d, far, f):
    """Whether any of the rays from `eye` along `d` meets the face `f` turned to it short of `far` less a millimetre."""
    f = np.array([f])
    p = np.cross(d[:, None], E2[f][None])
    det = (E1[f][None] * p).sum(2)
    det = np.where(np.abs(det) < 1e-12, np.nan, det)
    s0 = eye - P0[f]
    u = (s0[None] * p).sum(2) / det
    q = np.cross(s0, E1[f])
    w = (d @ q.T) / det
    t = (E2[f] * q).sum(1)[None] / det
    hit = (u >= 0) & (u <= 1) & (w >= 0) & (u + w <= 1) & (t > 0) & (t < far[:, None] - 1e-3) & ((d @ NS[f].T) < 0)
    return bool(hit.any())
