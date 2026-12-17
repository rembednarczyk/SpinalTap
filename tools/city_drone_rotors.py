"""The drone's airframe decimated by Blender and its fans' rotors apart (ADR-0058 stage 7, the user's decision of 17.12:
the drones came out ugly, bake them again from the source the way the Porsche, the Datsun and Tessen's car were).

Before, meshoptimizer's vertex clustering (`city_ccby.simplify`) cut the source's 21 thousand triangles to 800 with
flat normals: the ducts were facets, the blades triangles fanned from the hub. Now Blender collapses the airframe
(`tools/blender/decimate.py`, `city_vehicle_blender.run`, one thread and fixed addresses) and gives it the normals of
its decimated surface, smooth under `ANGLE` degrees and split over it. The collapse sees no roles (a border between
roles as a UV seam kept the source's speckled roles, the ring's metal and trim, as spikes); each decimated triangle
takes the role of the source's nearest to it (`nearest_roles`). The airframe goes piece by piece (its loose parts), each
on its share of the budget by area (`_shares`): collapsed as one, the small parts came out as spikes, 128 of 704
triangles left as specks, and the ducts got too few.

The rotors (each fan's blades and hub, the loose parts inside its duct) are cut out first and kept as parts of their
own, the model's last vertices, so the engine spins them about their fan's axis (`drone-rotors.ts`): the blades as
the source has them, two-sided (single-sided they faced the street only), the hub decimated to `HUB_TRIS`.
"""
import numpy as np
from city_ccby import flat_normals
from city_vehicle_blender import run as blender_run
from city_vehicle_wheels import _pieces

# Normals smooth across edges under this angle (degrees), split over it: the cars' close-ups' (`hi.blender`).
ANGLE = 35
# A rotor's part: a loose piece wholly on a fan's side (|x| over `FAN_X`, source units: the hull is 0.19 wide) smaller
# than `PART` across (a blade 0.22, the hub 0.09; the ring of the duct, 0.49, stays with the airframe).
FAN_X, PART = 0.3, 0.3
# Each hub's triangles after decimation (764 in the source; a hand's width at the drone's size).
HUB_TRIS = 16
# The airframe's loose pieces under this area (source units squared, of 3.9 in all) are left out: bolts, the hull's
# ribs, the lenses' clusters on its nose and the cables, 0.02 each at most, which Blender cut to 12 triangles came out
# as tufts of spikes (the engine sets its own lamps in, `lights`). The ten kept share the budget by their area, each
# at least `MIN_PIECE` triangles.
SPECK_AREA, MIN_PIECE = 0.03, 12


def rotor_parts(P):
    """Each fan's rotor in the source triangles P, +X first: (indices of its blades, of its hub, the hub's centre, the
    fan's axis: the blades' plane's normal, up)."""
    pieces = _pieces(P)
    out = []
    for side in (1, -1):
        parts = [np.asarray(g) for g in pieces if (side * P[g][:, :, 0]).min() > FAN_X and np.ptp(P[g].reshape(-1, 3), 0).max() < PART]
        if len(parts) < 3:
            raise ValueError(f'no rotor on side {side}')
        k = max(range(len(parts)), key=lambda i: len(parts[i]))
        hub, blades = parts[k], np.concatenate([g for i, g in enumerate(parts) if i != k])
        v, h = P[blades].reshape(-1, 3), P[hub].reshape(-1, 3)
        axis = np.linalg.svd(v - v.mean(0))[2][2]
        out.append((blades, hub, (h.min(0) + h.max(0)) / 2, axis * np.sign(axis[1])))
    return out


def two_sided(P):
    """Triangles with their backs, flat normals: a blade seen from the street and from the roofs."""
    back = P[:, ::-1]
    Q = np.concatenate([P, back])
    return Q, flat_normals(Q)


def baked(P, roles, airframe_tris):
    """The source's airframe and rotors through Blender: {'air': (P, N, roles), 'rotors': [(P, N, roles, centre,
    axis)]}, in the source's units. The airframe gets what the rotors leave of `airframe_tris`."""
    roles = list(roles)
    fans = rotor_parts(P)
    cut = np.zeros(len(P), bool)
    for blades, hub, _, _ in fans:
        cut[blades] = cut[hub] = True
    rotor_tris = sum(2 * len(b) + HUB_TRIS for b, _, _, _ in fans)
    pick = lambda idx: [roles[i] for i in idx]
    pieces = [np.asarray(g) for g in _pieces(P) if not cut[g].any() and _area(P[g]) >= SPECK_AREA]
    no_uv = lambda g: np.zeros((len(g), 3, 2))
    jobs = [(P[g], no_uv(g), n) for g, n in zip(pieces, _shares(P, pieces, airframe_tris - rotor_tris))]
    jobs += [(P[hub], no_uv(hub), HUB_TRIS) for _, hub, _, _ in fans]
    out = blender_run(jobs, ANGLE)
    air = out[:len(pieces)]
    Pa, Na = np.concatenate([q[0] for q in air]), np.concatenate([q[1] for q in air])
    ra = [r for g, q in zip(pieces, air) for r in nearest_roles(P[g], pick(g), q[0])]
    rotors = []
    for (blades, hub, centre, axis), (Ph, Nh, _) in zip(fans, out[len(pieces):]):
        Pb, Nb = two_sided(P[blades])
        rotors.append((np.concatenate([Pb, Ph]), np.concatenate([Nb, Nh]), pick(blades) * 2 + nearest_roles(P[hub], pick(hub), Ph), centre, axis))
    kept = sum(len(g) for g in pieces)
    print(f'drone airframe: {int((~cut).sum())} -> {kept} in {len(pieces)} pieces -> {len(Pa)} triangles, rotors {[len(r[0]) for r in rotors]}')
    return {'air': (Pa, Na, ra), 'rotors': rotors}


def _area(P):
    return float(np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1).sum() / 2)


def _shares(P, pieces, budget):
    """Each piece's triangles of `budget`, by its area, at least `MIN_PIECE` (or all it has, if fewer)."""
    area = np.array([_area(P[g]) for g in pieces])
    floor = np.array([min(len(g), MIN_PIECE) for g in pieces])
    left = budget - floor.sum()
    return [int(min(len(g), f + np.floor(left * a / area.sum()))) for g, f, a in zip(pieces, floor, area)]


def nearest_roles(Ps, roles, Pd):
    """Each of the triangles Pd takes the role of the source triangles Ps nearest to it: a vote of its centroid and the
    midpoints between it and its corners, each to the nearest source triangle's centroid."""
    cs = Ps.mean(1)
    out = []
    for T in Pd:
        c = T.mean(0)
        votes = {}
        for q in [c] + [(c + v) / 2 for v in T]:
            i = int(np.argmin(((cs - q) ** 2).sum(1)))
            votes[roles[i]] = votes.get(roles[i], 0) + 1
        out.append(max(sorted(votes), key=votes.get))
    return out
