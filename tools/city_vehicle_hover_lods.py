"""The palette's versions of Tessen's patrol car (`city_vehicle_hover`, ADR-0116 stage 2): near, phone (`-lite`) and
far, on the city kit's swatches (`city_vehicle_hover_table.ROLES`), the sills' LED strips on the red neon and the
light bar's housing and its two lamps at each one's end (the lamps a vertex range each: `ranges`).

- near: the source's quadrics (`city_vehicles.reduce`), the pods' roles on their own, a quarter of the budget;
- phone: out of the source's pieces of a size (`T.SPECK`: the studs and the pods' turbines left out), each pod's
  housing simplified on its own, the lamps and the rings in their shares, the rest clustered (meshoptimizer's
  `simplifySloppy`: the source's open, seamed body holds edge collapse at some 430 triangles over the phone's 350)
  and the welded result collapsed to its room,
  the sills' LEDs a decal over it (`city_vehicle_accents.decal`);
- far: `city_vehicles.far_lod`'s boxes, raised to the hover, with the whole bar (it shines there without flashing).

Usage: from city_vehicle_hover.
"""
import numpy as np
from city_ccby import flat_normals
from city_qem import _nearest_roles, qem_simplify, qem_simplify_attributes
from city_vehicle_accents import decal, leds
from city_vehicle_wheels import _pieces
from city_vehicles import far_lod, reduce
import city_vehicle_hover_table as T

# The pods' roles simplified on their own in the near version, a quarter of its budget (`reduce`'s wheels).
PODS = (('tyre', 'metal'), 4)


def ranges(m, counts):
    """The vertex ranges {first, count} of the last triangles of a model `m`, `counts` of them in turn (the bar's
    lamps): each its own vertices, in a row, none shared with a triangle before them."""
    ind = m['ind'].reshape(-1, 3)
    out = []
    starts = np.cumsum([len(ind) - sum(counts)] + list(counts))
    for a, b in zip(starts[:-1], starts[1:]):
        v = np.unique(ind[a:b])
        if v.max() - v.min() + 1 != len(v) or np.isin(v, ind[:a]).any():
            raise SystemExit(f"{m['key']}: the bar's lamp is not a range of its own")
        out.append({'first': int(v.min()), 'count': int(len(v))})
    return out


def _big(P, part):
    """Which triangles of P are of a piece (`_pieces`) as large across as its part's `T.SPECK` (its default) or more."""
    out = np.zeros(len(P), bool)
    for name in set(part.tolist()):
        idx = np.flatnonzero(part == name)
        for g in _pieces(P[idx]):
            out[idx[g]] = np.linalg.norm(np.ptp(P[idx[g]].reshape(-1, 3), 0)) >= T.SPECK.get(name, T.SPECK[''])
    return out


def _phone(F, part, roles, target):
    """The phone's body (see the module's text) in `target` triangles at most: (triangles, roles)."""
    big = _big(F, part)
    out, out_roles = [], []
    housing = np.flatnonzero(big & (part == 'pod-dark'))
    for g in _pieces(F[housing]):
        Q, R = qem_simplify(F[housing[g]], list(roles[housing[g]]), T.LITE_POD, 1.0)
        out.append(Q)
        out_roles += R
    for role, budget in T.LITE_LAMPS.items():
        sel = big & (roles == role) & (part != 'pod-dark')
        Q, R = qem_simplify(F[sel], list(roles[sel]), budget, 1.0)
        out.append(Q)
        out_roles += R
    rest = big & ~np.isin(roles, list(T.LITE_LAMPS)) & ~np.isin(part, ('pod', 'pod-dark'))
    R0, r0 = F[rest], list(roles[rest])
    ids = sorted(set(r0))
    A = np.repeat(np.array([ids.index(r) for r in r0], float)[:, None, None], 3, 1)
    # Clustered to some three times its room (the grid holds the body's shape and closes its seams), then the
    # quadrics take the welded result down to the room.
    room = target - sum(map(len, out))
    M = qem_simplify_attributes(R0, A, T.LITE_CLUSTER * room, [0.0], 1.0, (), True)[0]
    Q, _ = qem_simplify(M, _nearest_roles(M, R0, r0), room, 1.0)
    if len(Q) > room:
        raise SystemExit("the patrol car's phone version does not fit its budget")
    print(f'  phone: pods and lamps {sum(map(len, out))}, the rest {len(R0)} -> {len(M)} (clustered) -> {len(Q)}')
    return np.concatenate(out + [Q]), out_roles + _nearest_roles(Q, R0, r0)


def palette_versions(F, part, bar):
    """The near, phone and far versions (key, triangles, roles, the bar's lamps' triangle counts or None) of the
    fitted source F (its triangles' parts `part`) with the light bar `bar` (housing, red lamp, cyan lamp)."""
    _, hover = T.hover_spec()
    keep = ~np.isin(part, ('marker', 'stud'))
    F, part = F[keep], part[keep]
    roles = np.array([T.ROLES[p] for p in part], object)
    col = np.repeat(np.arange(len(F), dtype=float)[:, None, None], 3, 1)
    V, _, led = leds(np.concatenate([F, flat_normals(F), col], -1), part, [T.LED])
    striped = list(roles[np.round(V[:, 0, 6]).astype(int)])
    for t in np.flatnonzero(led):
        striped[t] = 'neon-red'
    housing, red, cyan = bar
    tail = [housing, red, cyan]
    tail_roles = ['dark'] * len(housing) + ['neon-red'] * len(red) + ['neon-cyan'] * len(cyan)
    near = reduce(V[..., :3], striped, T.NEAR - sum(map(len, tail)), PODS)
    sill = V[led][..., :3].reshape(-1, 3)
    lo, hi = sill.min(0), sill.max(0)
    spec = {'band': (lo[1], hi[1]), 'z': (lo[2], hi[2]), 'slant': 0.0, 'min_x': 0.6}
    body, body_roles = _phone(F, part, roles, T.LITE - sum(map(len, tail)) - T.LITE_LEDS)
    # The sills are the trim's (`T.LED`), the decal's rays look for the paint's: the body's sides all count.
    D = decal(body, ['paint' if r in ('paint', 'trim', 'dark') else r for r in body_roles], spec, span=1.2)
    print(f'  phone: LEDs {len(D)} (spared {T.LITE_LEDS})')
    lite = (np.concatenate([body, D]), list(body_roles) + ['neon-red'] * len(D))
    far = far_lod(V[..., :3] - np.array([0, hover, 0]), striped)
    far = (far[0] + np.array([0, hover, 0]), far[1])
    out = []
    for key, (Q, R), lamps in (('', near, True), ('-lite', lite, True), ('-far', far, False)):
        out.append((key, np.concatenate([Q] + tail), list(R) + tail_roles, (len(red), len(cyan)) if lamps else None))
    return out
