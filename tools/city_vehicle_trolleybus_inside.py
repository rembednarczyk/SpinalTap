"""The trolleybus's close-up `veh-trolleybus-hi` (ADR-0131 stage 2): its near version (the РоАЗ-5236 in MPK Lublin's
livery, `city_vehicle_livery`, 2 thousand triangles) and a plain inside built here, on the palette
(`city_vehicle_palette_closeup`), up to `INSIDE_MAX` triangles. On the move its glass will be 85% dark (ADR-0131 pt 4),
so a plain inside does: the source's own (`Roaz5236_Interior`) is out of the ADR.

The near version is a box of a body (the frame: front +z, the driver's side +x, ground y = 0): its floor at 0.6 m,
down to 0.4 m in the three doors' wells on the kerb's side (-x), the wheel arches as boxes up to 1.15 m, the windows'
band 1.43-2.64 m, the roof 3.05 m, its faces facing out. Behind a pane the street would see the paint from inside
(481 rays of the probe `throughGlass` before it). The inside, every face facing in:
- the floor (0.62 m, the wells 0.42 m with their risers), the ceiling (2.72 m), the arches' boxes;
- the walls lined (dark) round the panes: each side, the front and the rear as a grid of the panes' own corners, a cell
  lined unless a pane covers it;
- forward-facing seats as plain boxes (cushion and back): pairs on the driver's side, singles on the kerb's between
  the doors, none over the arches; yellow upright poles along the aisle; the driver's partition, seat and dashboard.

Usage: from city_vehicles; `python3 -I tools/city_vehicle_trolleybus_inside.py` runs the self-test on the file.
"""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_vehicle_cabin import Parts  # noqa: E402
from city_vehicle_palette_closeup import close_up, triangles  # noqa: E402

KEY = 'veh-trolleybus'
# The inside's triangles at most (ADR-0131 pt 5: some 1000).
INSIDE_MAX = 1000
# Heights (m): the floor over the body's (0.6), the doors' wells over theirs (0.4), the ceiling under the roof (3.05):
# lower, the windscreen's rays rose over it.
FLOOR, WELL, CEILING = 0.62, 0.4, 2.98
# The lining's planes: the sides' inside and the ends' (the body's skin at 1.275 m, 1.256 m at the roof's edge, its
# front corners round from 5.65 m along, its rear's at 5.95 m).
SIDE, FRONT, REAR = 1.252, 5.64, -5.93
# Past the front lining, the body's corners from this far across and its header over the windscreen (2.64 m).
CORNER, HEADER = 0.9, 2.6
# The doors' panes and their wells on the kerb's side (-x, along z, the wells' as the body's), the aisle's edge over
# them (the body's riser at 0.668 m).
DOORS = ((-4.46, -3.67), (-1.66, -0.26), (1.42, 2.86))
WELLS = ((-4.509, -3.636), (-1.698, -0.224), (1.385, 2.896))
WELL_X = -0.675
# The rear's floor rising to the engine's room (the body's from 0.61 m at 4.509 m back to 0.748 m at its end): over
# it from here back.
RAMP = (-4.5, 0.76)
# Each lined cell reaches this far into the panes' openings round it: from inside, a ray along the wall into the
# gap between the lining and the body's skin meets it (from outside it is culled, a lining's back).
OVERLAP = 0.04
# The arches (along z) and their boxes' top and inner side.
ARCHES = ((-3.24, -1.76), (2.9, 4.4))
ARCH_TOP, ARCH_X = 1.18, 0.57
# A seat: its cushion's top over the floor, its depth, its back's top over the floor and thickness; rows' pitch.
CUSHION, DEPTH, BACK, THICK, PITCH = 0.45, 0.42, 1.12, 0.06, 0.8
PAIR, SINGLE = (0.3, 1.16), (-1.16, -0.7)
# The driver's partition behind her (z), across from the aisle (x) to her side, its top; the dashboard's top.
PARTITION, PARTITION_X, DASH = 4.62, 0.3, 1.18
# The passengers' display hung from the ceiling over the aisle ahead (x, y, z ranges): the windscreen's rays down
# the 12 m bus meet it (the probe looks 8 m past a pane).
DISPLAY = ((-0.62, 0.3), (1.95, 2.25), (4.3, 4.38))
# The poles' radius and places along the aisle (x, z).
POLE_R = 0.02
POLES = [(x, z) for x in (0.27, -0.58) for z in (-5.0, -2.9, -1.0, 0.6, 2.2, 4.0)] + [(-0.58, -4.1), (-0.58, 1.4)]
# The swatches.
ROLES = {'floor': 'trim', 'ceiling': 'trim-light', 'lining': 'trim', 'seat': 'fabric-teal', 'pole': 'fabric-amber',
         'partition': 'trim', 'driver': 'dark', 'arch': 'trim'}


def _v(*p):
    return np.array(p, float)


def _box(m, lo, hi, cell, faces='tfbslr'):
    """A box from `lo` to `hi`, its faces out: top, front (+z), back, its sides (+x 'l', -x 'r')."""
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    if 't' in faces:
        m.quad(_v(x0, y1, z0), _v(x1, y1, z0), _v(x1, y1, z1), _v(x0, y1, z1), (0, 1, 0), cell)
    if 'f' in faces:
        m.quad(_v(x0, y0, z1), _v(x1, y0, z1), _v(x1, y1, z1), _v(x0, y1, z1), (0, 0, 1), cell)
    if 'b' in faces:
        m.quad(_v(x0, y0, z0), _v(x1, y0, z0), _v(x1, y1, z0), _v(x0, y1, z0), (0, 0, -1), cell)
    if 'l' in faces:
        m.quad(_v(x1, y0, z0), _v(x1, y1, z0), _v(x1, y1, z1), _v(x1, y0, z1), (1, 0, 0), cell)
    if 'r' in faces:
        m.quad(_v(x0, y0, z0), _v(x0, y1, z0), _v(x0, y1, z1), _v(x0, y0, z1), (-1, 0, 0), cell)


def _covered(G, a, b, u, v):
    """Whether the point (u, v) lies within a pane of `G` projected on its axes (a, b)."""
    p0, p1, p2 = G[:, 0][:, [a, b]], G[:, 1][:, [a, b]], G[:, 2][:, [a, b]]
    cross = lambda o, q: (q[:, 0] - o[:, 0]) * (v - o[:, 1]) - (q[:, 1] - o[:, 1]) * (u - o[:, 0])
    d0, d1, d2 = cross(p0, p1), cross(p1, p2), cross(p2, p0)
    return bool((((d0 >= 0) & (d1 >= 0) & (d2 >= 0)) | ((d0 <= 0) & (d1 <= 0) & (d2 <= 0))).any())


def floor_at(z):
    """The inside's floor's height at `z` along the bus (the aisle's): flat, rising at the rear (`RAMP`)."""
    return float(np.interp(z, (REAR, RAMP[0]), (RAMP[1], FLOOR)))


def _lined(m, G, axis, at, want, span, height, floor):
    """A wall's lining at `at` along `axis` (0 a side, 2 an end), facing `want`: a grid over the panes `G`'s corners
    across `span` and up `height`, each cell lined unless a pane covers its middle, a column's cells merged in runs,
    each run reaching `OVERLAP` into the openings round it. `floor(u)` the floor's height at u along the wall."""
    a = 2 if axis == 0 else 0
    us = np.unique(np.round(np.concatenate([G[..., a].ravel(), span]), 3))
    us = us[(us >= span[0]) & (us <= span[1])]
    pt = (lambda u, v: _v(at, v, u)) if axis == 0 else (lambda u, v: _v(u, v, at))
    for u0, u1 in zip(us[:-1], us[1:]):
        f = floor((u0 + u1) / 2)
        vs = np.unique(np.round(np.concatenate([G[..., 1].ravel(), [f, height]]), 3))
        vs = vs[(vs >= f) & (vs <= height)]
        lined = [not _covered(G, a, 1, (u0 + u1) / 2, (v0 + v1) / 2) for v0, v1 in zip(vs[:-1], vs[1:])]
        k = 0
        while k < len(lined):
            if not lined[k]:
                k += 1
                continue
            e = k
            while e + 1 < len(lined) and lined[e + 1]:
                e += 1
            a0, a1 = max(u0 - OVERLAP, span[0]), min(u1 + OVERLAP, span[1])
            v0, v1 = max(vs[k] - OVERLAP, f), min(vs[e + 1] + OVERLAP, height)
            m.quad(pt(a0, v0), pt(a1, v0), pt(a1, v1), pt(a0, v1), want, ROLES['lining'])
            k = e + 1


def _in_any(z0, z1, spans, gap=0.0):
    return any(z0 < b + gap and z1 > a - gap for a, b in spans)


def _seat(m, x0, x1, z):
    """A forward-facing seat across x0..x1, its back at z: the cushion box and the back's slab, on the floor there."""
    base = floor_at(z)
    top, front = base + CUSHION, z + DEPTH
    _box(m, (x0, base - 0.05, z), (x1, top, front), ROLES['seat'], 'tflr')
    _box(m, (x0, top, z - THICK), (x1, base + BACK, z), ROLES['seat'], 'tfblr')


def _pole(m, x, z):
    k = 6
    ring = lambda y: [_v(x + POLE_R * np.cos(t), y, z + POLE_R * np.sin(t)) for t in np.linspace(0, 2 * np.pi, k, endpoint=False)]
    m.strip([ring(floor_at(z) - 0.02), ring(CEILING)], lambda i, p: _v(x, p[1], z), ROLES['pole'])


def _floor(m):
    """The floor: the aisle and the driver's side, flat and up the rear's ramp; the kerb's side in runs between the
    wells, the wells lower with their risers to the aisle and their ends; the ceiling."""
    for x0, x1, zs in ((WELL_X, SIDE, [REAR, RAMP[0], FRONT]), (-SIDE, WELL_X, [REAR, RAMP[0]] + [z for w in WELLS for z in w] + [FRONT])):
        for z0, z1 in zip(zs[:-1], zs[1:]):
            y0, y1 = (WELL, WELL) if x1 == WELL_X and (z0, z1) in WELLS else (floor_at(z0), floor_at(z1))
            m.quad(_v(x0, y0, z0), _v(x1, y0, z0), _v(x1, y1, z1), _v(x0, y1, z1), (0, 1, 0), ROLES['floor'])
            if y0 == WELL:
                m.quad(_v(WELL_X, WELL, z0), _v(WELL_X, FLOOR, z0), _v(WELL_X, FLOOR, z1), _v(WELL_X, WELL, z1), (-1, 0, 0), ROLES['floor'])
                for z, w in ((z0, 1), (z1, -1)):
                    m.quad(_v(-SIDE, WELL, z), _v(WELL_X, WELL, z), _v(WELL_X, FLOOR, z), _v(-SIDE, FLOOR, z), (0, 0, w), ROLES['floor'])
    m.quad(_v(-SIDE, CEILING, REAR), _v(SIDE, CEILING, REAR), _v(SIDE, CEILING, FRONT), _v(-SIDE, CEILING, FRONT), (0, -1, 0), ROLES['ceiling'])


def _furniture(m):
    """The arches' boxes over the body's, the seats in rows from the rear (none over an arch, a well or past the
    partition), the poles, the driver's partition up to the ceiling (both faces and its aisle's edge), the display,
    her seat, the dashboard."""
    for z0, z1 in ARCHES:
        for s in (1, -1):
            x0, x1 = sorted((s * ARCH_X, s * SIDE))
            _box(m, (x0, FLOOR, z0), (x1, ARCH_TOP, z1), ROLES['arch'], 'tfb' + ('r' if s > 0 else 'l'))
    z = REAR + 0.35
    while z + DEPTH < PARTITION - 0.2:
        if not _in_any(z - THICK, z + DEPTH, ARCHES, 0.05):
            _seat(m, *PAIR, z)
            if not _in_any(z - THICK, z + DEPTH, WELLS, 0.05):
                _seat(m, *SINGLE, z)
        z += PITCH
    for x, z in POLES:
        _pole(m, x, z)
    _box(m, (PARTITION_X, FLOOR, PARTITION - 0.03), (SIDE, CEILING, PARTITION), ROLES['partition'], 'fbr')
    _box(m, *zip(*DISPLAY), ROLES['partition'], 'fblr')
    (x0, x1), (y0, _), (z0, z1) = DISPLAY
    m.quad(_v(x0, y0, z0), _v(x1, y0, z0), _v(x1, y0, z1), _v(x0, y0, z1), (0, -1, 0), ROLES['partition'])
    _seat(m, 0.55, 1.05, PARTITION + 0.35)
    _box(m, (-SIDE, FLOOR, FRONT - 0.4), (SIDE, DASH, FRONT), ROLES['driver'], 'tb')


def inside(P, names):
    """The inside's triangles and their swatches, for the near model's triangles `P` and swatches `names`."""
    m = Parts()
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    glass = np.isin(names, ('glass-blue', 'glass-dark'))
    _floor(m)
    # The walls lined round the panes: the sides', the front's and the rear's.
    for s in (1, -1):
        G = P[glass & (s * n[:, 0] > 0.5)]
        _lined(m, G, 0, s * SIDE, (-s, 0, 0), (REAR, FRONT), CEILING, lambda z, s=s: WELL if s < 0 and _in_any(z, z, WELLS) else FLOOR)
    for at, w in ((FRONT, -1), (REAR, 1)):
        G = P[glass & (-w * n[:, 2] > 0.5)]
        _lined(m, G if len(G) else np.zeros((0, 3, 3)), 2, at, (0, 0, w), (-SIDE, SIDE), CEILING, lambda x: FLOOR)
    _furniture(m)
    # The body's faces ahead of the front lining (the windscreen wraps round its corners, its header over it) and the
    # panes' reveals (the faces turned along the sides, out of the lining toward the skin: the doors' leaves' edges)
    # lined where they are, facing in (as the Kozioł GT's greenhouse, `city_vehicle_koziol_cabin._lining`): a ray
    # along a pane into the gap behind the lining meets them.
    c = P.mean(1)
    ahead = (c[:, 2] > FRONT) & (c[:, 1] > FLOOR) & (c[:, 1] < CEILING) & ((np.abs(c[:, 0]) > CORNER) | (c[:, 1] > HEADER))
    gap = (np.abs(c[:, 0]) > SIDE) & (np.abs(n[:, 0]) < 0.9) & (c[:, 2] < FRONT) & (c[:, 1] < CEILING)
    for t in P[~glass & (ahead | gap)]:
        m.tri(t[0], t[2], t[1], -np.cross(t[1] - t[0], t[2] - t[0]), ROLES['lining'])
    T, C, _ = m.arrays()
    return T, C


def build(near, near_extras):
    """`veh-trolleybus-hi` (model, extras) from the near model `near` as its file has it."""
    P, names = triangles(near)
    T, C = inside(P, names)
    if len(T) > INSIDE_MAX:
        raise SystemExit(f'{KEY}-hi: {len(T)} triangles inside, over {INSIDE_MAX}')
    return close_up(near, near_extras, f'{KEY}-hi', T, C, names == 'glass-blue')


if __name__ == '__main__':
    from city_vehicles import kept_models
    here = os.path.dirname(os.path.abspath(__file__))
    models, extras, _ = kept_models(os.path.join(here, '..', 'packages', 'app', 'public', 'city', 'vehicle-props.glb'), {KEY})
    near = next(m for m in models if m['key'] == KEY)
    hi, ex = build(near, extras[KEY])
    T, C = inside(*triangles(near))
    c = T.mean(1)
    # Within the body's box (the close-up's size is the near version's), the built parts (but the lining, some of it on
    # the body's faces) within the lining's.
    V, B = T.reshape(-1, 3), triangles(near)[0].reshape(-1, 3)
    assert (V.min(0) >= B.min(0) - 1e-6).all() and (V.max(0) <= B.max(0) + 1e-6).all(), (V.min(0), V.max(0))
    W = T[(c[:, 2] <= FRONT) & (C != ROLES['lining'])].reshape(-1, 3)
    assert (np.abs(W[:, 0]) <= SIDE + 1e-9).all() and W[:, 1].min() >= WELL - 1e-9 and W[:, 1].max() <= CEILING + 1e-9
    assert ex['inside'] == [len(near['ind']) // 3, len(T)] and len(T) <= INSIDE_MAX
    assert sum(k for _, k in ex['panes']) == int((triangles(near)[1] == 'glass-blue').sum())
    print('ok', len(T), 'triangles inside,', len(hi['ind']) // 3, 'in all')
