"""Dark plates behind the close-ups' clear panes where the street would see through the body (ADR-0131 point 5,
"a hole the stage does not mend": the orchestrator's decision of 20.12 for the 930, the 240K and the Merc).

The probe is the engine's `throughGlass` (`packages/engine/test/vehicle-probes.ts`), on the close-up as each body wears
it (`PLATED[...]['bodies']`: stretched as `fitOf` stretches it, mirrored as the engine reads glTF, in float32, so that
its rays meet the faces, edges and all, as the engine's test meets them): from 16 eyes round the car (4 m off its sides
and ends, at 1.2 m and 1.7 m) a ray to the middle of each pane's triangle turned to the eye and not hidden behind the
body; past the pane the first face turned to the ray must come before any face culled, or the ray must leave through
another pane. Every face but the panes and the plates is the body here (the source's cabins are not told from their
shells), so a face met from behind is a hole: the street through the glass, the paint from inside culled. Before the
plates: the 930 499 rays on the sedan's body, 499 on the hatchback's, the 240K 74, the Merc 360 (with the faces met
from behind passed over, the rays that meet no face at all: 249, 243, 4 and 175).

The plates, two kinds. A face met from behind gets its lining (`_lining`): the face mirrored in its own plane, its
winding and normals turned, its own texels (the panel's other side), its corners `GROW` m out (a door's within the door's box): the panel solid,
nothing floating in the cabin (the first plates, standing before groups of such holes, stood as black wedges and
shards before her seat). A ray through nothing (a crack between two faces) gets a flat plate: such holes grouped by
the face a ray a hair to their side meets (its normal within `COS` of the group's, `NEAR` m of one of its holes, the
same part: the body, the door or the other door, so that a door's plate swings with it); each group one plate turned
to the panes, `BEFORE` m before the nearest of its holes and behind every one of its panes, round the points where
its rays cross its plane, cut to the inside of its panes and faces and to `CORNERS` corners (`city_vehicle_glass_
outline`); a group whose plate stands over a pane or in the driver's sight (`_in_her_way`) is split. A plate takes
the texels of the panel behind its crack (else the nearest panel's: a dark shard on a seat's back otherwise); the
look's pane's dark texel (`PLATED[...]['texel']`) is left for a plate given none.
Rounds until the probe finds nothing on any body. The plates' triangles go last in the index buffer (`extras.plates`,
{first, count} in indices, after the panes); their vertices before the parts' (the wheels, the doors, the pods), a
door's last in its door's range (its box, so its hinge, as it was). A second pass strips them first, so it gives the
same bytes. After them: the 930 276 triangles, the 240K 23, the Merc 158.
"""
import copy
import math

import numpy as np
from city_vehicle_glass_outline import area, clip, plate

# The looks with plates: each its bodies (`VEHICLE_SIZE` of core: width, length, height; the 930 on the sedan's and the
# hatchback's, the 240K on its own, the Merc on Tessen's patrol car's, as `VEHICLE_VARIANTS` of the engine puts them)
# and its plates' texel (x, y of 1024, on its skin's glass: lit as it is, alpha 255, no glow, even 12 texels round):
# the 930's (9, 10, 10), the 240K's (12, 16, 16), the Merc's windscreen's (41, 41, 41). The 930's body slimmed first
# (`city_vehicle_glass_hidden`): its plates out of the driver's sight would take it over its 12 thousand triangles.
PLATED = {
    'veh-porsche': {'bodies': [(1.82, 4.5, 1.45), (1.75, 4.1, 1.4)], 'texel': (206, 865)},
    'veh-datsun': {'bodies': [(1.63, 4.46, 1.375)], 'texel': (339, 294)},
    'veh-tessen': {'bodies': [(2.24, 4.6, 1.88)], 'texel': (884, 584)},
}
COS, NEAR, DEPTH, BEFORE, ROUNDS = 0.3, 0.7, 1.0, 0.01, 30
# A lining's corners out from its middle (m): in its face's plane, a ray met at a graze near its edge still meets it.
GROW = 3e-3
# Her sight to a pane: a grid of this many steps a side over it (28 points).
SIGHT = 6
# A plate over a pane: within this far behind it (m), and over this much of it (m²).
BEHIND, OVER = 0.05, 2e-3
# The extras' ranges of vertices (each a {first, count} or a list or a dict of them); `glass` and `plates` are of indices.
PARTS = ('wheels', 'door', 'doorRight', 'pods', 'beacon')


def fit_of(size, body):
    """The stretch of the engine's `fitOf`: the model's (x, y, z) size to the body's (width, length, height)."""
    w, length, h = body
    return np.array([w / size[0], min(max(1.0, length / size[2]), h / size[1]), length / size[2]])


def _hits(P0, E1, E2, NS, o, d, far):
    """Each face met along the ray (`hitsAlong`): (faces, distances, facing), nearest first."""
    p = np.cross(d, E2)
    det = (E1 * p).sum(1)
    ok = np.abs(det) >= 1e-12
    det = np.where(ok, det, 1.0)
    s = o - P0
    u = (s * p).sum(1) / det
    q = np.cross(s, E1)
    w = (q * d).sum(1) / det
    t = (E2 * q).sum(1) / det
    hit = ok & (u >= 0) & (u <= 1) & (w >= 0) & (u + w <= 1) & (t > 0) & (t < far)
    f = np.flatnonzero(hit)
    f = f[np.argsort(t[f], kind='stable')]
    return f, t[f], (NS[f] * d).sum(1) < 0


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
            for f in np.flatnonzero(glass):
                mid = P0[f] + (E1[f] + E2[f]) / 3
                length = math.hypot(*(mid - eye))
                d = (mid - eye) / length
                if NS[f] @ d / (np.linalg.norm(NS[f]) or 1) > -0.1:
                    continue
                fs, ts, facing = _hits(P0, E1, E2, NS, eye, d, length + 8)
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


def _part_of(ex, verts):
    """The part (`door`, `doorRight` or None: the body) whose vertex range holds all of `verts`."""
    for k in ('door', 'doorRight'):
        if k in ex and all(ex[k]['first'] <= v < ex[k]['first'] + ex[k]['count'] for v in verts):
            return k
    return None


def _crack(T, NS, eye, d, length):
    """Where a ray through nothing past its pane slips through the body (between two faces, a crack of a float's width):
    the face a ray a hair (1e-4) to a side meets first 5 mm past the pane or more, as (face, distance), or None."""
    P0, E1, E2 = T[:, 0], T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
    u = np.cross(d, [0, 1, 0] if abs(d[1]) < 0.9 else [1, 0, 0])
    u /= np.linalg.norm(u)
    for side in (u, -u, np.cross(d, u), -np.cross(d, u)):
        e = d + side * 1e-4
        e /= np.linalg.norm(e)
        fs, ts, _ = _hits(P0, E1, E2, NS, eye, e, length + 8)
        past = ts > length + 0.005
        if past.any():
            return int(fs[past][0]), float(ts[past][0])
    return None


def _holes(P, N, I, ex, seen):
    """The probe's holes as (part, the normal of the plate's face (the face met, outward, or the ray's), the point met,
    the pane's point, eye, direction, the pane's outward normal, the face's, the face met: -1 through a crack, the face
    behind: the one met, or the one past the crack)."""
    T = P[I].astype(np.float64)
    NS = N[I].astype(np.float64).sum(1)
    out = []
    for (_, _, f), (eye, d, length, (what, face, t)) in seen.items():
        if what != 'hole':
            continue
        pn = NS[f] / np.linalg.norm(NS[f])
        met = face
        if face < 0:
            # Through nothing: the face by the crack it slips through, else the plate square to the ray 10 cm on.
            face, t = _crack(T, NS, eye, d, length) or (-1, length + 0.1)
        if face < 0:
            out.append((None, d, eye + d * t, eye + d * length, eye, d, pn, d, -1, -1))
            continue
        a, b, c = T[face]
        n = np.cross(b - a, c - a)
        n /= np.linalg.norm(n) or 1
        if n @ NS[face] < 0:
            n = -n
        out.append((_part_of(ex, I[face]), n, eye + d * t, eye + d * length, eye, d, pn, n, met, face))
    return out


def _plane_of(group):
    """The group's plate: (its normal n, its offset c: n·x = c), or None when no plane lies behind all its panes and
    before all its holes: `BEFORE` m before the nearest hole, or halfway to it from the farthest pane when that is nearer."""
    n = np.mean([h[1] for h in group], 0)
    n /= np.linalg.norm(n)
    if min(n @ h[5] for h in group) < 0.05:
        return None
    near, far = min(n @ h[2] for h in group), max(n @ h[3] for h in group)
    if near - far < 5e-4 or max(n @ h[2] for h in group) - near > DEPTH:
        return None
    return n, max(near - BEFORE, (near + far) / 2)


def _group(holes):
    """The holes in groups, each with its plane: [(part, n, c, holes)]. A hole whose face no plate can stand before
    (met at a graze, or just behind its pane) is closed square to its ray."""
    groups = []
    for h in holes:
        if _plane_of([h]) is None:
            h = (h[0], h[5]) + h[2:]
        for g in groups:
            if g[0] != h[0] or g[1] @ h[1] < COS or np.linalg.norm(g[3][0][2] - h[2]) > NEAR:
                continue
            plane = _plane_of(g[3] + [h])
            if plane:
                g[1], g[2] = plane
                g[3].append(h)
                break
        else:
            plane = _plane_of([h])
            if plane is None:
                raise SystemExit(f'a hole behind a pane no plate can close: {h[2].round(3)}, its pane {h[3].round(3)}')
            groups.append([h[0], plane[0], plane[1], [h]])
    return groups



def _ranges(ex):
    """The extras' ranges of vertices: [(the dict holding first and count, its part)]."""
    out = []
    for k in PARTS:
        v = ex.get(k)
        items = v if isinstance(v, list) else list(v.values()) if isinstance(v, dict) and 'first' not in v else [v] if v else []
        out += [(r, k) for r in items]
    return out


def _remap(m, ex, new_of, size):
    """`m` and `ex` with each old vertex v at `new_of[v]` (or dropped at -1) of `size` vertices."""
    for r, _ in _ranges(ex):
        kept = new_of[r['first']:r['first'] + r['count']]
        kept = kept[kept >= 0]
        r['first'], r['count'] = (int(kept[0]), int(kept[-1] - kept[0] + 1)) if len(kept) else (r['first'], 0)
    I = m['ind'].reshape(-1, 3)
    I = I[(new_of[I] >= 0).all(1)]
    out = {**m, 'ind': new_of[I].reshape(-1).astype(np.uint32)}
    other = [k for k, v in m.items() if isinstance(v, np.ndarray) and k not in ('pos', 'nor', 'uv', 'tint', 'ind') and len(v) == len(new_of)]
    if other:
        raise SystemExit(f"{m['key']}: vertex arrays the plates do not know: {other}")
    for k in ('pos', 'nor', 'uv', 'tint'):
        if k in m:
            a = np.zeros((size,) + m[k].shape[1:], m[k].dtype)
            a[new_of[new_of >= 0]] = m[k][new_of >= 0]
            out[k] = a
    return out


def strip(m, ex):
    """The close-up without its plates (as the bake made it before them): (model, extras)."""
    ex = copy.deepcopy(ex)
    p = ex.pop('plates', None)
    if not p:
        return m, ex
    I = m['ind']
    if p['first'] + p['count'] != len(I):
        raise SystemExit(f"{m['key']}: its plates not last")
    used = np.zeros(len(m['pos']), bool)
    used[I[:p['first']]] = True
    new_of = np.where(used, np.cumsum(used) - 1, -1)
    return _remap({**m, 'ind': I[:p['first']]}, ex, new_of, int(used.sum())), ex


def _insert(m, ex, plates, texel):
    """`m` and `ex` with the plates [(part, vertices)]: their vertices before the first part's (the body's) or last in
    their door's range, their triangles (fans) last in the index buffer (`plates`)."""
    ex = copy.deepcopy(ex)
    V = len(m['pos'])
    ranges = _ranges(ex)
    body_at = min([r['first'] for r, _ in ranges] + [V])
    at_of = {None: body_at, **{k: ex[k]['first'] + ex[k]['count'] for k in ('door', 'doorRight') if k in ex}}
    # The old vertices' new places: shifted past the blocks inserted at or before them.
    blocks = sorted(((at_of[p[0]], i) for i, p in enumerate(plates)))
    shift = np.zeros(V + 1, np.int64)
    for at, i in blocks:
        shift[at:] += len(plates[i][1])
    new_of = np.arange(V) + shift[:V]
    size = V + int(shift[V])
    I = m['ind'].reshape(-1, 3)
    out = _remap(m, ex, new_of, size)
    # A door grows by its plates' vertices.
    for k in ('door', 'doorRight'):
        if k in ex:
            ex[k]['count'] += sum(len(p[1]) for p in plates if p[0] == k)
    uv = np.array([(texel[0] + 0.5) / 1024, (texel[1] + 0.5) / 1024])
    tris, owner = [], []
    for at, i in blocks:
        verts = plates[i][1]
        # Its block: right before the vertex now at `at`'s new place, after the blocks before it at the same place.
        first = (new_of[at] if at < V else size) - sum(len(plates[j][1]) for a, j in blocks if a == at and j >= i)
        # A lining's own normals, a plate's its face's.
        n = plates[i][2] if len(plates[i]) > 2 and plates[i][2] is not None else sum(np.cross(verts[k] - verts[0], verts[k + 1] - verts[0]) for k in range(1, len(verts) - 1))
        if len(plates[i]) == 2 or plates[i][2] is None:
            n /= np.linalg.norm(n)
        out['pos'][first:first + len(verts)] = verts
        out['nor'][first:first + len(verts)] = n
        # A lining's the face's own texels (the panel's other side), a plate's its panel's; else the pane's dark one.
        out['uv'][first:first + len(verts)] = plates[i][3] if len(plates[i]) > 3 else uv
        tris += [(first, first + k, first + k + 1) for k in range(1, len(verts) - 1)]
        owner += [i] * (len(verts) - 2)
    order = np.argsort([t[0] for t in tris], kind='stable')
    tris = np.array(tris, np.uint32).reshape(-1, 3)[order]
    ex['plates'] = {'first': len(I) * 3, 'count': len(tris) * 3}
    out['ind'] = np.concatenate([out['ind'], tris.reshape(-1)]).astype(np.uint32)
    return out, ex, [owner[k] for k in order]


def _worn(m, ex, kind, body):
    """The close-up as the body wears it, for the probe: (positions, normals, triangles, kind), stretched as `fitOf`
    stretches it and turned round as the engine's template (its rays met as the engine's test meets them, edges and
    all), with the engine's inside of an unlined door that is the last range (`solidDoor`: each face moved in
    across the car by 6 cm, wound the other way, its normals turned; its rim left out), inside."""
    s = fit_of(ex['size'], body)
    # Mirrored in z as the engine reads glTF (Babylon's left hand), turned round as its sink turns it (`addModel`, turn
    # π), in float32 as its template: x mirrored all told.
    c, sn = math.cos(math.pi), math.sin(math.pi)
    flip = np.array([1.0, 1.0, -1.0])
    P = m['pos'].astype(np.float64) * flip * s
    P = np.stack([P[:, 0] * c + P[:, 2] * sn, P[:, 1], -P[:, 0] * sn + P[:, 2] * c], 1).astype(np.float32).astype(np.float64)
    N = m['nor'] * flip / s
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    N = np.stack([N[:, 0] * c + N[:, 2] * sn, N[:, 1], -N[:, 0] * sn + N[:, 2] * c], 1).astype(np.float32).astype(np.float64)
    I = m['ind'].reshape(-1, 3).astype(np.int64)
    for k in ('door', 'doorRight'):
        r = ex.get(k)
        if not r or r.get('lined') or r['first'] + r['count'] != len(P):
            continue
        a, b = r['first'], r['first'] + r['count']
        tris = I[((I >= a) & (I < b)).all(1)]
        side = -1 if P[a:b, 0].sum() < 0 else 1
        inner = (P[a:b] - [side * 0.06, 0, 0]).astype(np.float32).astype(np.float64)
        base = len(P)
        P, N = np.concatenate([P, inner]), np.concatenate([N, -N[a:b]])
        I = np.concatenate([I, tris[:, [0, 2, 1]] - a + base])
        kind = np.concatenate([kind, np.full(len(tris), 3, np.int8)])
    return P, N, I, kind


def _kinds(m, ex):
    """Per triangle: 2 its panes, 1 its plates, 0 the rest (the body)."""
    kind = np.zeros(len(m['ind']) // 3, np.int8)
    for k, v in (('glass', 2), ('plates', 1)):
        if k in ex:
            kind[ex[k]['first'] // 3:(ex[k]['first'] + ex[k]['count']) // 3] = v
    return kind


def holes_of(m, ex, look):
    """The probe's holes behind the panes on every body that wears the look, in the file's space (`_holes`)."""
    holes = []
    for body in PLATED[look]['bodies']:
        s = fit_of(ex['size'], body)
        P, N, I, kind = _worn(m, ex, _kinds(m, ex), body)
        # Back to the file's space: mirrored in x again, unstretched.
        R = np.array([-1.0, 1.0, 1.0])
        for part, n, hit, pane, eye, d, pn, _, face, behind in _holes(P, N, I, ex, rays(P, N, I, kind)):
            n, d, pn = (R * n * s, R * d / s, R * pn * s)
            n, d, pn = (x / np.linalg.norm(x) for x in (n, d, pn))
            holes.append((part, n, R * hit / s, R * pane / s, R * eye / s, d, pn, n, face, behind))
    return holes


def _split(holes):
    """The holes in two by where they are met (halves along the axis they spread most along)."""
    hit = np.array([h[2] for h in holes])
    axis = int(np.argmax(np.ptp(hit, 0)))
    order = np.argsort(hit[:, axis], kind='stable')
    half = len(holes) // 2
    return [[holes[i] for i in order[:half]], [holes[i] for i in order[half:]]]



def _covers(v, panes):
    """Whether the plate `v` (corners) stands over a pane just behind it (within `BEHIND` m past its plane, seen square
    to it): the street through two windows, or her window from her seat, would meet it. `panes`: [3, 3] corners each."""
    # Summed over its fan: three corners of it may lie on a line.
    n = sum(np.cross(v[k] - v[0], v[k + 1] - v[0]) for k in range(1, len(v) - 1))
    n = -n / np.linalg.norm(n)
    c = n @ v[0]
    u = np.cross(n, [0, 1, 0] if abs(n[1]) < 0.9 else [1, 0, 0])
    u /= np.linalg.norm(u)
    w = np.cross(n, u)
    flat = [(p @ u, p @ w) for p in v[::-1]]
    for tri in panes:
        k = tri @ n - c
        if k.min() < -2e-3 or k.max() > BEHIND:
            continue
        t = [(p @ u, p @ w) for p in tri]
        poly = [np.array([*q, 0.0]) for q in t] if area(t) > 0 else [np.array([*q, 0.0]) for q in t[::-1]]
        for a, b in zip(flat, flat[1:] + flat[:1]):
            e = np.subtract(b, a)
            poly = clip(poly, np.array([e[1], -e[0], 0.0]), e[1] * a[0] - e[0] * a[1])
            if len(poly) < 3:
                break
        if len(poly) >= 3 and abs(area([q[:2] for q in poly])) > OVER:
            return True
    return False


def _in_her_way(m, ex, look):
    """The plates' triangles in the driver's way (the engine's seat probes, `seatFaults` and `windowHits`, where the
    simulation seats her: 0.42 of the half width to the left, 6.5% of the length back, her hips 0.33 m up, a hovercar's
    at its `seat`): over her cushion up to her chest and her head (0.25 to 1.05 m over the floor under her, at her hips
    and a hand round them), out through her window from her eye (0.95 m), and from her eye, the cabin's camera (1 m)
    and its side camera (0.4 m to her right) to every pane (its middle and two thirds of the way to each corner): the
    street through the glass as she sees it from her seat. From an eye only a plate turned to it is in the way: the
    skin culls the others."""
    out = set()
    rise = ex['seat'][1] - 0.33 if 'seat' in ex else 0.0
    for body in PLATED[look]['bodies']:
        w, length, _ = body
        P, N, I, kind = _worn(m, ex, _kinds(m, ex), body)
        T = P[I].astype(np.float64)
        P0, E1, E2 = T[:, 0], T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
        NS = N[I].astype(np.float64).sum(1)
        x, z = -0.42 * w / 2, -0.065 * length
        ways = [((x + dx, rise + 0.25, z + dz), (0.0, 1.0, 0.0), 0.8) for dx, dz in ((0, 0), (0.1, 0), (-0.1, 0), (0, 0.15), (0, -0.15), (0, 0.05), (0, -0.1))]
        ways += [((x, rise + 0.95, z), np.array([np.sign(x), dy, dz]) / math.hypot(1, dy, dz), 2.5) for dy, dz in ((0.15, 0.6), (0.2, 1.0), (0.1, 1.4))]
        for k, (o, d, far) in enumerate(ways):
            fs, _, facing = _hits(P0, E1, E2, NS, np.array(o), np.array(d), far)
            # Over her seat any plate; out of her window those turned to her (the skin culls a face from behind).
            out |= {int(f) for f, turned in zip(fs, facing) if kind[f] == 1 and (k < 7 or turned)}
        # From her eyes to every pane, at `SIGHT` points of it (a grid over it, a hair in from its edges): the plates
        # turned to her before it, all rays against all plates at once.
        pane = T[kind == 2]
        a, b = np.meshgrid(np.arange(SIGHT + 1), np.arange(SIGHT + 1))
        a, b = a[a + b <= SIGHT] / SIGHT, b[a + b <= SIGHT] / SIGHT
        bary = np.stack([1 - a - b, a, b], 1) * 0.96 + 0.04 / 3
        points = np.einsum('pk,tkc->tpc', bary, pane).reshape(-1, 3)
        plates = np.flatnonzero(kind == 1)
        for eye in (np.array([x, rise + 0.95, z]), np.array([x, rise + 1.0, z]), np.array([x + 0.4, rise + 1.0, z])):
            v = points - eye
            far = np.linalg.norm(v, axis=1)
            d = v / far[:, None]
            for c in range(0, len(plates), 64):
                f = plates[c:c + 64]
                p = np.cross(d[:, None], E2[f][None])
                det = (E1[f][None] * p).sum(2)
                det = np.where(np.abs(det) < 1e-12, np.nan, det)
                s0 = eye - P0[f]
                u = (s0[None] * p).sum(2) / det
                q = np.cross(s0, E1[f])
                w = (d @ q.T) / det
                t = (E2[f] * q).sum(1)[None] / det
                hit = (u >= 0) & (u <= 1) & (w >= 0) & (u + w <= 1) & (t > 0) & (t < far[:, None] - 1e-3) & ((d @ NS[f].T) < 0)
                out |= {int(x) for x in f[hit.any(0)]}
    return out


def _lining(m, face, box=None):
    """The face's lining (its vertices, their normals, their texels): the face mirrored in its own plane, its winding
    and its normals turned, its texels its own (the panel's other side, lit and coloured as the panel: a seat's back
    brown, not a dark shard on it), its corners `GROW` m out from its middle (a door's within its box). The engine draws one of
    the two from any side (it culls by winding), the probe meets the lining within a millimetre of the face."""
    idx = m['ind'][face * 3:face * 3 + 3][[0, 2, 1]]
    tri = m['pos'][idx].astype(np.float64)
    out = tri - tri.mean(0)
    tri = tri + out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9) * GROW
    # A door's within its box (`box`: its least and most corner), so that its hinge stays.
    return (tri if box is None else np.clip(tri, *box)), -m['nor'][idx].astype(np.float64), m['uv'][idx]


def with_plates(m, ex):
    """The close-up `m` (its panes together: `with_glass`) with the holes behind its panes closed (none for the looks
    not `PLATED`): (model, extras). A face met from behind gets its lining (`_lining`: the panel solid, flush with it,
    nothing floating in the cabin); a ray through a crack, a plate before each group of them. Each round closes the
    holes left; a group whose plate stands over a pane, or in the driver's way (`_in_her_way`), is split in two (a
    single hole's plate stays)."""
    m, ex = strip(m, ex)
    look = m['key'][:-len('-hi')]
    if look not in PLATED:
        return m, ex
    I = m['ind'].reshape(-1, 3)
    g = ex['glass']
    panes = m['pos'][I[g['first'] // 3:(g['first'] + g['count']) // 3]].astype(np.float64)
    groups, linings = [], {}
    # The panels (not its panes) and their middles, for a crack plate's texels.
    body = np.ones(len(I), bool)
    body[g['first'] // 3:(g['first'] + g['count']) // 3] = False
    mids = m['pos'][I].astype(np.float64).mean(1)
    # A door's box (its hinge, `doorPart` of the engine): its linings kept inside it.
    boxes = {k: (m['pos'][ex[k]['first']:ex[k]['first'] + ex[k]['count']].min(0), m['pos'][ex[k]['first']:ex[k]['first'] + ex[k]['count']].max(0))
             for k in ('door', 'doorRight') if k in ex}
    for _ in range(ROUNDS):
        made, k = [(part, *_lining(m, face, boxes.get(part))) for face, part in sorted(linings.items())], 0
        while k < len(groups):
            part, holes = groups[k]
            plane = _plane_of(holes)
            v = plate(*plane, holes) if plane else None
            if v is None and len(holes) == 1:
                raise SystemExit(f"{m['key']}: a hole with no plate at {holes[0][2].round(3)}")
            if v is None or (len(holes) > 1 and _covers(v, panes)):
                groups[k:k + 1] = [[part, half] for half in _split(holes)]
                continue
            # Its texels the face's behind it (the crack's panel), else (a ray past every face, or past a plate) the
            # nearest panel's: no pane's dark texel in the cabin.
            behind = holes[0][9]
            if not 0 <= behind < len(body):
                behind = int(np.argmin(np.where(body, ((mids - v.mean(0)) ** 2).sum(1), np.inf)))
            made.append((part, v, None, np.repeat(m['uv'][I[behind]].mean(0)[None], len(v), 0)))
            k += 1
        base, base_ex, owner = _insert(m, ex, made, PLATED[look]['texel']) if made else (m, ex, [])
        first, lined = len(m['ind']) // 3, len(linings)
        in_way = {owner[t - first] - lined for t in _in_her_way(base, base_ex, look) if owner[t - first] >= lined}
        split = sorted({k for k in in_way if len(groups[k][1]) > 1}, reverse=True)
        for k in split:
            part, hs = groups.pop(k)
            groups += [[part, half] for half in _split(hs)]
        holes = holes_of(base, base_ex, look) if not split else []
        if not holes and not split:
            return base, base_ex
        linings.update({h[8]: h[0] for h in holes if h[8] >= 0})
        groups += [[part, hs] for part, _, _, hs in _group([h for h in holes if h[8] < 0])]
    raise SystemExit(f"{m['key']}: holes behind its panes, or plates in the way, after {ROUNDS} rounds")
