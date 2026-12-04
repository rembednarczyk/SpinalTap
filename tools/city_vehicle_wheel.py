"""Round wheels for a low-poly vehicle (the trolleybus of `city_vehicle_livery`, 4.12): a surface of revolution
(a lathe) about the wheel's axle, from a profile of (radius, depth into the body) points, at a given number of
segments round. The model's own wheels came out lumpy from the quadric simplification at their share of the
budget (some 125 triangles each, the tread's ring collapsed unevenly); a lathe at 16 segments is round at 128.

Pattern: a surface of revolution, sampled evenly round its axis (as a lathe or a "spin" in a modeller), so the
outline stays a regular polygon at any budget; the segments per version are its discrete LOD (Luebke 2002).
Difference: the profile is not traced off the model's mesh but set from the tyre's size (275/70 R22.5: 0.96 m
across, rim 22.5 in) and placed at the model's axles, in its arches."""
import numpy as np

# The tyre's radius and width (275/70 R22.5: 0.2 * 0.7 * 275 mm of sidewall over a 22.5 in rim; 0.275 m wide).
RADIUS = 0.478
WIDTH = 0.28
RIM = 0.286
# Near: the hub's dish (metal), the sidewall, the shoulder and the tread (tyre), the inner face; radius over the
# tyre's, depth from the outer face (m).
NEAR = [(0.0, 0.07, 'metal'), (RIM / RADIUS, 0.03, 'tyre'), (0.9, 0.0, 'tyre'), (1.0, 0.05, 'tyre'), (1.0, WIDTH - 0.03, 'tyre'), (0.0, WIDTH, None)]
# The phone's: the outer face, one fan (its depth unseen in the arch at the phone's distance).
LITE = [(0.0, 0.0, 'tyre'), (1.0, 0.0, None)]
SEGMENTS = {'near': 16, 'lite': 10}


def wheel(side, centre, outer, profile, segments, radius=RADIUS):
    """The triangles and roles of a wheel on the `side` (+1/-1 along x) whose axle is at `centre` (y, z), its
    outer face at |x| = `outer`: `profile` [(radius share, depth, role of the band to the next point)], spun
    `segments` times round. Outward winding; a point at radius 0 makes a fan, not a strip."""
    a = np.linspace(0, 2 * np.pi, segments, endpoint=False)
    cy, cz = centre

    def ring(share, depth):
        r = share * radius
        x = side * (outer - depth)
        return np.stack([np.full(segments, x), cy + r * np.cos(a), cz + r * np.sin(a)], 1)
    tris, roles = [], []
    for (s0, d0, role), (s1, d1, _) in zip(profile, profile[1:]):
        p, q = ring(s0, d0), ring(s1, d1)
        for k in range(segments):
            k1 = (k + 1) % segments
            quad = [(p[k], p[k1], q[k1]), (p[k], q[k1], q[k])]
            for t in quad:
                # A fan's degenerate half (both points on the axle) left out.
                if np.linalg.norm(np.cross(t[1] - t[0], t[2] - t[0])) < 1e-9:
                    continue
                t = np.array(t)
                # Outward: away from the axle's middle, or out of the body on a face across the axle.
                n = np.cross(t[1] - t[0], t[2] - t[0])
                c = t.mean(0)
                out = np.array([side * (outer - WIDTH / 2), cy, cz])
                if np.dot(n, c - out) < 0:
                    t = t[[0, 2, 1]]
                tris.append(t)
                roles.append(role)
    return np.array(tris), roles


def axles(P, roles):
    """The wheels of a model built by `wheel` (its tyre and metal triangles): (side, centre (y, z), outer |x|,
    radius) each, by side and end."""
    roles = np.array(roles)
    sel = np.isin(roles, ['tyre', 'metal'])
    Q = P[sel]
    c = Q.mean(1)
    out = []
    for side in (-1, 1):
        for end in (-1, 1):
            k = (np.sign(c[:, 0]) == side) & (np.sign(c[:, 2]) == end)
            if not k.any():
                continue
            pts = Q[k].reshape(-1, 3)
            lo, hi = pts.min(0), pts.max(0)
            out.append((side, ((lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), float(np.abs(pts[:, 0]).max()), (hi[1] - lo[1]) / 2))
    return out
