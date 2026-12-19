"""Explicit meshes of the character's parts (ADR-0132 pkt 6, E2): plain numpy, no Blender, no random numbers.

Every shape is a list of vertices (metres, Blender's axes of `cube.py`: z up, front -y, the character's left +x) and
a list of faces (vertex indices, counter-clockwise seen from outside). Blender's own primitives give a different face
order in different processes (the prototype of 19.12), so the tool never calls them: the same numbers give the same
lists, and the same lists give the same bytes of the exported file.

A loft is a stack of rings along an axis: station `s` along the unit axis `d` from the origin `o`, a centre offset
`(cu, cv)` in the frame `(u, v)` across the axis and the radii at `n` angles, angle 0 along `u`, growing towards `v`
(`v = d x u`). The ends are closed by fans to the rings' centres.
"""
import math

import numpy as np


def frame(d, up=None):
    """Unit `u` across the unit axis `d`: the world's up projected off the axis, or the front (-y) for an axis
    near the vertical; `up` picks another reference."""
    d = np.asarray(d, float)
    ref = np.asarray(up, float) if up is not None else (np.array([0.0, 0.0, 1.0]) if abs(d[2]) < 0.9
                                                         else np.array([0.0, -1.0, 0.0]))
    u = ref - d * float(ref @ d)
    return u / np.linalg.norm(u)


def angles(n):
    return np.arange(n) * (2.0 * math.pi / n)


def ring_points(o, d, u, s, c, r):
    """Points of one ring in the world: o + s d + (cu + r cos a) u + (cv + r sin a) v."""
    o, d, u = (np.asarray(x, float) for x in (o, d, u))
    v = np.cross(d, u)
    a = angles(len(r))
    r = np.asarray(r, float)
    across = (c[0] + r * np.cos(a))[:, None] * u + (c[1] + r * np.sin(a))[:, None] * v
    return o + s * d + across


def stack(rings, cap=True):
    """Vertices and faces of rings of equal length stacked in order (quads between neighbours). The rings must run
    counter-clockwise about the stack's direction. `cap`: True closes each end by a fan to its ring's centre,
    'band' closes a band ring (an outer arc, then the inner arc back) by quads across the band, False leaves the
    ends open."""
    rings = [np.asarray(x, float) for x in rings]
    n, k = len(rings[0]), len(rings)
    verts = np.concatenate(rings, axis=0)
    faces = []
    for i in range(k - 1):
        a, b = i * n, (i + 1) * n
        faces += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
    last = (k - 1) * n
    if cap == 'band':
        m = n // 2
        inner = lambda j: n - 1 - j  # noqa: E731  (the inner point at the outer point's angle)
        faces += [(j, inner(j), inner(j + 1), j + 1) for j in range(m - 1)]
        faces += [(last + j, last + j + 1, last + inner(j + 1), last + inner(j)) for j in range(m - 1)]
    elif cap:
        lo, hi = len(verts), len(verts) + 1
        verts = np.concatenate([verts, rings[0].mean(axis=0)[None], rings[-1].mean(axis=0)[None]], axis=0)
        faces += [(lo, (j + 1) % n, j) for j in range(n)]
        faces += [(hi, last + j, last + (j + 1) % n) for j in range(n)]
    return verts, faces


def loft(o, d, u, s, c, r, cap=True):
    """A measured part: rings at stations `s` (ascending), centres `c` and radii `r` (rows of equal length)."""
    rings = [ring_points(o, d, u, s[i], c[i], r[i]) for i in range(len(s))]
    return stack(rings, cap)


def sphere(centre, radii, n=16, m=8):
    """An ellipsoid with semi-axes `radii` along x, y, z from an explicit latitude-longitude grid (`n` around, `m`
    bands): the replacement for Blender's UV sphere, whose face order changes between processes."""
    cx, cy, cz = centre
    rx, ry, rz = radii
    a = angles(n)
    rings = []
    for i in range(1, m):
        t = math.pi * i / m  # from the bottom pole up
        rings.append(np.stack([cx + rx * math.sin(t) * np.cos(a), cy + ry * math.sin(t) * np.sin(a),
                               np.full(n, cz - rz * math.cos(t))], axis=1))
    verts, faces = stack(rings, cap=False)
    lo, hi = len(verts), len(verts) + 1
    verts = np.concatenate([verts, [[cx, cy, cz - rz], [cx, cy, cz + rz]]], axis=0)
    last = (m - 2) * n
    faces += [(lo, (j + 1) % n, j) for j in range(n)]
    faces += [(hi, last + j, last + (j + 1) % n) for j in range(n)]
    return verts, faces


BOX_FACES = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def obox(centre, ax, ay, half):
    """An oriented box: centre, two unit axes (the third is their cross product) and half sizes."""
    c, ax = np.asarray(centre, float), np.asarray(ax, float)
    ay = np.asarray(ay, float)
    ay = ay - ax * float(ax @ ay)
    ay /= np.linalg.norm(ay)
    az = np.cross(ax, ay)
    hx, hy, hz = half
    verts = [c + sx * hx * ax + sy * hy * ay + sz * hz * az
             for sz in (-1, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return np.array(verts), list(BOX_FACES)


def cone(base, tip, r, n=8):
    """A closed cone from a disc of radius `r` at `base` to the point `tip` (fangs, spikes)."""
    base, tip = np.asarray(base, float), np.asarray(tip, float)
    d = tip - base
    d /= np.linalg.norm(d)
    u = frame(d)
    ring = ring_points(base, d, u, 0.0, (0.0, 0.0), np.full(n, r))
    verts = np.concatenate([ring, tip[None], base[None]], axis=0)
    faces = [(j, (j + 1) % n, n) for j in range(n)] + [(n + 1, (j + 1) % n, j) for j in range(n)]
    return verts, faces


def mirror_x(verts, faces):
    """The other side's part: x negated, faces turned back outwards."""
    v = np.array(verts, float)
    v[:, 0] = -v[:, 0]
    return v, [tuple(reversed(f)) for f in faces]


def quantise(verts):
    """Vertices on a 0.01 mm grid: the same numbers from any order of floating point sums."""
    return np.round(np.asarray(verts, float), 5)


def volume(verts, faces):
    """Volume of a closed mesh (divergence theorem over a fan of each face), m^3."""
    v = np.asarray(verts, float)
    total = 0.0
    for f in faces:
        a = v[f[0]]
        for i in range(1, len(f) - 1):
            total += float(a @ np.cross(v[f[i]], v[f[i + 1]]))
    return total / 6.0
