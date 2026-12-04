"""Round lamps of a close-up rebuilt as clean discs on the source's own lamps (`city_vehicle_looks`, a look's `lamps`),
as its wheels are rebuilt as solids of revolution on the source's axles.

The Datsun 240K GT (4.12) has four round headlamps and four round tail lamps, each in the source three lenses one
over the other, a chrome reflector and a bezel: thousands of triangles a lamp. Simplified with the rest to a few
dozen they came out as torn flaps over a black grille, the lamps gone (the coordinator's lesson of the 930: lamps are
what shows at night). Each lamp is left out of the source (every piece wholly within its bowl, of any material) and
drawn again where it was: its lens a shallow dome (self-lit on its cell, or the clear lens of a reversing lamp), a
chrome bezel round it sloping back into the body, and optionally a smaller disc at its middle (the reversing lamp's
red centre). Measured on the fitted body (metres, front +z), given for the driver's side (+x) and mirrored: (centre,
radius, lens cell, role[, {'centre': (radius, cell, role), 'reach': m}]).

Usage: from city_vehicle_looks; `python3 -I tools/city_vehicle_lamps.py` runs the self-test.
"""
import os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_vehicle_wheels import _pieces  # noqa: E402

# Segments round a lens, a centre disc; the bezel's outer radius over the lens's; the lens's dome (m).
SEGMENTS, CENTRE_SEGMENTS = 12, 8
BEZEL, DOME = 1.16, 0.012
# A source piece within this share of a lamp's radius about its axis, and within its bowl's depth (m), goes with it.
REACH, DEPTH, PROUD = 1.25, 0.12, 0.05


def _all(lamps):
    """Each lamp of the look and its mirror across x = 0: (centre, radius, cell, role, centre disc or None, reach:
    the radius about its axis within which a source piece goes with it, `REACH` times its own by default)."""
    out = []
    for lamp in lamps:
        (x, y, z), r, cell, role = lamp[:4]
        extra = dict(lamp[4]) if len(lamp) > 4 else {}
        for s in (1, -1):
            out.append((np.array([s * x, y, z], float), r, cell, role, extra.get('centre'), extra.get('reach', REACH * r)))
    return out


def lamp_pieces(P, lamps):
    """Bools [T] of the triangles of P [T, 3, 3] (fitted frame) in pieces lying wholly within a lamp's bowl."""
    out = np.zeros(len(P), bool)
    if not lamps:
        return out
    every = _all(lamps)
    for g in _pieces(P):
        v = P[g].reshape(-1, 3)
        for c, r, _, _, _, reach in every:
            f = np.sign(c[2])
            along = (v[:, 2] - c[2]) * f
            if (np.hypot(v[:, 0] - c[0], v[:, 1] - c[1]) < reach).all() and (along > -DEPTH).all() and (along < PROUD).all():
                out[g] = True
                break
    return out


def _ring(c, r, dz, k):
    a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    return np.stack([c[0] + r * np.cos(a), c[1] + r * np.sin(a), np.full(k, c[2] + dz)], -1)


def _fan(tip, ring, want, out):
    for k in range(len(ring)):
        out.append(([tip, ring[k], ring[(k + 1) % len(ring)]], want))


def lamps(spec, segments=None):
    """The rebuilt lamps: triangles [T, 3, 3] wound to face out, and each one's cell and role; `segments` round a lens
    (`SEGMENTS` by default, the close-up of 12 thousand triangles more), its centre disc in proportion."""
    k = segments or SEGMENTS
    kc = CENTRE_SEGMENTS * k // SEGMENTS
    tris, cells, roles = [], [], []
    for c, r, cell, role, centre, _ in _all(spec):
        f = np.sign(c[2])
        out = []
        lens = _ring(c, r, 0.0, k)
        _fan(c + [0, 0, f * DOME], lens, (0, 0, f), out)
        cells += [cell] * k
        roles += [role] * k
        outer = _ring(c, BEZEL * r, -f * 0.01, k)
        for j in range(k):
            q = (j + 1) % k
            want = (lens[j] + lens[q]) / 2 - c
            want = want / np.linalg.norm(want) * 0.3 + [0, 0, f]
            out += [([lens[j], outer[j], outer[q]], want), ([lens[j], outer[q], lens[q]], want)]
        cells += ['chrome'] * (2 * k)
        roles += ['metal'] * (2 * k)
        if centre is not None:
            rc, cc, rr = centre
            _fan(c + [0, 0, f * (DOME + 0.004)], _ring(c, rc, f * (DOME * (1 - (rc / r) ** 2) + 0.003), kc), (0, 0, f), out)
            cells += [cc] * kc
            roles += [rr] * kc
        for t, want in out:
            t = np.array(t, float)
            n = np.cross(t[1] - t[0], t[2] - t[0])
            tris.append(t if np.dot(n, want) >= 0 else t[::-1])
    return np.array(tris).reshape(-1, 3, 3), cells, roles


if __name__ == '__main__':
    spec = [((0.5, 0.6, 2.1), 0.07, 'lamp', 'headlight'), ((0.4, 0.7, -2.2), 0.07, 'lamp-housing', 'trim-light', {'centre': (0.03, 'red_glass', 'taillight')})]
    T, C, R = lamps(spec)
    assert len(T) == len(C) == len(R) == 2 * (3 * SEGMENTS) + 2 * (3 * SEGMENTS + CENTRE_SEGMENTS), len(T)
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    front = T.mean(1)[:, 2] > 0
    # Every face looks out of the car: ahead at the front, back at the rear.
    assert (n[front, 2] > 0).all() and (n[~front, 2] < 0).all()
    assert C.count('red_glass') == 2 * CENTRE_SEGMENTS and R.count('headlight') == 2 * SEGMENTS
    # The close-up's at twice the segments: twice the triangles, as round.
    T2, C2, _ = lamps(spec, 2 * SEGMENTS)
    assert len(T2) == 2 * len(T) and C2.count('red_glass') == 4 * CENTRE_SEGMENTS, len(T2)
    # A lens's three layers within the bowl go with it; the grille round it (wider) stays.
    disc = lambda z, r: np.array([[(0.5, 0.6, z), (0.5 + r, 0.6, z), (0.5, 0.6 + r, z)]])
    P = np.concatenate([disc(2.1, 0.06), disc(2.09, 0.065) + [1, 0, 0], disc(2.1, 0.3) + [0, 0, 0.5]])
    P[1] -= [1, 0, 0]
    got = lamp_pieces(P, spec)
    assert got.tolist() == [True, True, False], got
    print('ok', len(T), 'triangles')
