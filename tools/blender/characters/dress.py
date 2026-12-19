"""Shapes of the parts by kind (ADR-0132 pkt 4 and 6, E2): explicit vertex and face lists, plain numpy.

`shape(spec, profiles, joints, f)` gives one part on the left side (a pair's right side is its mirror in `body.py`):
    loft   the measured profile of the template (`geometry.loft`);
    eye    a sphere sunk behind the head's surface towards the eye joint;
    ear, nose   ellipsoids on the head's surface at a height above the head joint;
    fang   a cone down from the mouth's line on the head's front;
    shell  a layer `thickness_mm` over measured parts (`sources`: part, from and to as fractions of its stations),
           whole round or an arc `sector` (degrees of the source's frame), optionally longer by `extend_mm`;
    flare  a layer hanging down from the ring of a source part at `at`, `length_mm` long, widening by `spread`
           metres a metre, whole round or an arc;
    box    an oriented box at a joint's offset.
Millimetres and degrees in `parts.json`, metres and radians here.
"""
import math

import numpy as np

import geometry

MM = 0.001


def arc(sector, step_deg=7.5):
    """Angles (radians) of an arc from sector[0] to sector[1] degrees, about `step_deg` apart, ends included."""
    a0, a1 = sector
    n = max(2, int(math.ceil((a1 - a0) / step_deg)) + 1)
    return np.radians(np.linspace(a0, a1, n))


def band_ring(prof, s, c, r, thickness, sector, n_full):
    """One ring of a layer: the outer surface (radius + thickness) all round, or a closed band over an arc."""
    if sector is None:
        a = geometry.angles(n_full)
        return [prof.point(s, c, prof.radius(r, x) + thickness, x) for x in a]
    a = arc(sector)
    outer = [prof.point(s, c, prof.radius(r, x) + thickness, x) for x in a]
    inner = [prof.point(s, c, max(prof.radius(r, x) - 0.002, 0.0005), x) for x in a[::-1]]
    return outer + inner


def shell(spec, profs):
    t = spec['thickness_mm'] * MM
    sector = spec.get('sector')
    verts, faces = np.zeros((0, 3)), []
    for src, a, b in spec['sources']:
        prof = profs[src]
        n = len(prof.r[0])
        span = prof.s[-1] - prof.s[0]
        cuts = sorted({a, b} | {float((s - prof.s[0]) / span) for s in prof.s if a < (s - prof.s[0]) / span < b})
        rings = []
        for x in cuts:
            s, c, r = prof.ring(x)
            rings.append(band_ring(prof, s, c, r, t, sector, n))
        if spec.get('extend_mm'):
            s, c, r = prof.ring(b)
            rings.append(band_ring(prof, s + spec['extend_mm'] * MM, c, r, t, sector, n))
        v, f = geometry.stack(rings, 'band' if sector is not None else True)
        faces += [tuple(i + len(verts) for i in x) for x in f]
        verts = np.concatenate([verts, v], axis=0)
    return verts, faces


def flare(spec, profs):
    """Rings straight down from the source's ring, each `step` lower and wider by `spread` a metre of drop."""
    prof = profs[spec['source']]
    s, c, r = prof.ring(spec['at'])
    t, length, spread = spec['thickness_mm'] * MM, spec['length_mm'] * MM, spec['spread']
    centre = prof.point(s, c, 0.0, 0.0)
    a = geometry.angles(len(r)) if spec.get('sector') is None else arc(spec['sector'])
    tops = [prof.point(s, c, prof.radius(r, x), x) for x in a]
    dirs = []
    for p in tops:
        h = np.array([p[0] - centre[0], p[1] - centre[1], 0.0])
        dirs.append(h / max(np.linalg.norm(h), 1e-6))
    count = max(2, int(math.ceil(length / 0.04)) + 1)
    rings = []
    for h in np.linspace(0.0, length, count):
        down = np.array([0.0, 0.0, -h])
        outer = [p + d * (t + spread * h) + down for p, d in zip(tops, dirs)]
        if spec.get('sector') is None:
            rings.append(outer)
        else:
            inner = [p + d * (spread * h - 0.002) + down for p, d in zip(tops, dirs)]
            rings.append(outer + inner[::-1])
    rings = rings[::-1]  # bottom first: the stack runs up, as the rings turn about +z
    return geometry.stack(rings, 'band' if spec.get('sector') is not None else True)


def on_head(spec, profs, height, angle_deg, half, sink):
    head = profs['head']
    p, out, _ = head.surface_at(height, math.radians(angle_deg))
    centre = p + out * (half - sink)
    return centre


def ellipsoid_on_head(spec, profs, angle_deg):
    hx, hy, hz = (x * MM for x in spec['half_mm'])
    depth = hx if angle_deg == 90 else hy
    centre = on_head(spec, profs, spec['height_mm'] * MM, angle_deg, depth, spec['sink_mm'] * MM)
    return geometry.sphere(centre, (hx, hy, hz), n=12, m=6)


def eye(spec, profs, joints):
    head = profs['head']
    j = joints['J_Adj_L_FaceEye']
    s = float((j - head.o) @ head.d)
    t = (s - head.s[0]) / (head.s[-1] - head.s[0])
    _, c, _ = head.ring(float(np.clip(t, 0.0, 1.0)))
    angle = head.angle_to(s, c, j)
    p, out, _ = head.surface_at(s, angle)
    r = spec['radius_mm'] * MM
    return geometry.sphere(p - out * (r + spec['sink_mm'] * MM), (r, r, r), n=16, m=8)


def fang(spec, profs):
    head = profs['head']
    across = spec['across_mm'] * MM
    p, out, c = head.surface_at(spec['height_mm'] * MM, 0.0)
    base = p - out * 0.001 + head.v * across
    tip = base + np.array([0.0, 0.0, -spec['length_mm'] * MM]) + out * 0.002
    return geometry.cone(base, tip, spec['radius_mm'] * MM)


def box(spec, joints):
    at = joints[spec['anchor']] + np.array(spec['offset_mm'], float) * MM
    return geometry.obox(at, (1.0, 0.0, 0.0), (0.0, 1.0, 0.0), [x * MM for x in spec['half_mm']])


def shape(spec, profs, joints, f):
    kind = spec['kind']
    if kind == 'loft':
        p = profs[spec['id']]
        return geometry.loft(p.o, p.d, p.u, p.s, p.c, p.r)
    if kind == 'eye':
        return eye(spec, profs, joints)
    if kind == 'ear':
        return ellipsoid_on_head(spec, profs, 90)
    if kind == 'nose':
        return ellipsoid_on_head(spec, profs, 0)
    if kind == 'fang':
        return fang(spec, profs)
    if kind == 'shell':
        return shell(spec, profs)
    if kind == 'flare':
        return flare(spec, profs)
    if kind == 'box':
        return box(spec, joints)
    raise ValueError(f"część {spec['id']}: nieznany rodzaj {kind}")
