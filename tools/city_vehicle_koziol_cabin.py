"""The Kozioł GT's cabin (ADR-0131 stage 1, G-1104, G-1106): its close-up `veh-koziol-hi` (in vehicles/veh-koziol-hi.glb since 18.12), kept
from the file while its source is away (`city_vehicles.kept_models`), gets the cabin built after the real car's plan
(`city_vehicle_cabin`, as the 930's and the 240K's) in place of the source's open one.

Before it, from the driver's eye 34 to 39 of 48 rays left the cabin (the road through the floor at 0.21-0.30 m, the
sky through the roof), the van and the delivery had no seat under her, and the engine's copy of the door's glass
(`solidDoor`) stood as a black slab in her window. After it:
- the source's floor within the cabin's footprint left out, the built one under it (0.13 m since G-1557: the driving
  pose's heel 17.5 cm under her hips, `car-seat-model.test.ts`) and closed underneath up to the body's floor; the
  seats, the dashboard, the wheel, the door cards, the pedals of `city_vehicle_cabin`, a bulkhead behind the seats (a
  two-seater: the seats' backs reach the rear window), dark, closing the engine's room on the hatchback and the
  cargo's on the van and the delivery;
- the greenhouse lined: each of the body's faces over the belt round the cabin (the roof, the pillars) twinned facing
  in, at its own place (her head 1.05 m under the roof's outside on the hatchback: no room for a headliner under it),
  on the headliner's cell; the driver's door lined with its card along its own line (`door.lined`: the engine adds no
  inside of its own);
- its four wheels (1288 triangles each, the source's) simplified to `WHEEL_TRIS`, so the close-up stays within the
  decision of 4.12 (12 thousand triangles);
- the skin a strip of the cabin's cells (`CELLS`) taller under the source's texture: its texels as they were, its
  UVs' v scaled to the taller image.

A cabin already lined (`door.lined` in its extras) is left as it is: the bake keeps the file's bytes.
The glass is the source's panes: texels lit as they are (the skin's alpha 255, `city_vehicle_skin`) over the belt
along the cabin.

Usage: from city_vehicles; `python3 -I tools/city_vehicle_koziol_cabin.py` runs the self-test on the file; with
`--rebuild OLD --out packages/app/public/city` it builds the cabin anew out of the close-up before it (`rebuild`).
"""
import io
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_ccby import flat_normals  # noqa: E402
from city_qem import qem_simplify_attributes  # noqa: E402
from city_vehicle_cabin import Parts, cabin  # noqa: E402
from city_vehicle_doors import OUTLINE  # noqa: E402
from city_vehicle_skin import skin_model  # noqa: E402
from city_vehicle_trims import carpet, dial, leather  # noqa: E402

# The cabin on the close-up's fitted body (the hatchback's, 1.75 x 1.066 x 4.1 m), measured on it: the door's skin
# inside at 0.66-0.8 m across, the side window's foot (the belt) at 0.68-0.72 m, the door's run (`OUTLINE`), the
# windscreen's foot (0.72 m along, 0.8 m up), the front arches from 0.79 m along, the rear window's foot (-0.96 m,
# 0.84 m), the roof's outside 1.05 m over her hips. The seat's room after the user's decision of 18.12 (G-1557: the
# driving pose's shins 19 degrees down, her heel 17.5 cm under her hips at 0.33 m): the floor 0.13 m (her heel 2.6 cm
# over it, on the taxi's body, the close-up stretched up 1.124 times, 1 cm), the cushion lying on it at 0.19 m with a
# third of a seat's front lift (0.193 m under her hips), the toe board from 0.66 m along, ahead of her soles (their
# tips 0.63 m): at 0.56 m her heel stood 3.8 cm in it. At first the floor stood where the source's was (0.21 m), the
# cushion at 0.213 m.
KOZIOL_CABIN = {
    'floor': 0.13, 'side': 0.64, 'belt': 0.74, 'sill': 0.24, 'door': (-0.45, 0.6), 'toe': 0.66, 'firewall': 0.78,
    'rear_seat': -0.94, 'parcel': (-0.94, 0.8495), 'bulkhead': True, 'headliner': False,
    'dash': [(0.75, 0.73), (0.48, 0.78), (0.43, 0.77), (0.42, 0.76), (0.43, 0.55), (0.58, 0.5), (0.78, 0.5), (0.78, 0.73)],
    'gauges': 0.69, 'gear': 0.15, 'wheel': (0.63, 0.3, 0.17, 30), 'cushion': 0.19, 'cushion_lift': 0.3, 'recline': 35,
    'roof_z': [-0.75, 0.15], 'roof_y': [1.05, 1.05],
}
# The driver's hips on the hatchback's body (`driverSeat`, x on the file's +x: the game's left).
SEAT = (0.3675, 0.33, -0.2665)
# The most the close-up is stretched up on a body of a car (`propsVehicle`: the taxi's 4.6 m over its 4.1 m, 1.122,
# rounded up), her hips staying where they are.
CAR_STRETCH = 1.124
# The greenhouse lined: the body's faces over the belt (less a hair) along the cabin, from the bulkhead to the
# windscreen's foot, within the body's sides.
LINED_Z = (-1.15, 0.95)
# The side windows' foot outside (0.72-0.73 m): the panes over it; the inner sill (`belt`) higher, as a car's door's top
# stands over its glass's waist seal.
GLASS_FOOT = 0.7
# Within the rear window's half width (the source's pane, 0.7 m across, its frame from 0.32 m): the bulkhead up to
# the shell (the pane's frame, the roof) beside it.
REAR_WINDOW = 0.3
# The four wheels' triangles each (the source's 1288; the 930's rebuilt wheels some 700).
WHEEL_TRIS = 900
# The skin's strip of the cabin's cells under the source's 1024 texels: (x, y, w, h) within the strip.
SIDE, STRIP, MARGIN = 1024, 128, 4
CELLS = {'gauge': (0, 0, 128, 128), 'leather': (128, 0, 128, 128), 'carpet': (256, 0, 64, 64),
         'headliner': (256, 64, 64, 64), 'black': (320, 0, 32, 32), 'plate': (320, 32, 32, 32), 'tyre': (352, 0, 32, 32)}
FLAT = {'headliner': (0.17, 0.17, 0.18), 'black': (0.05, 0.05, 0.06), 'plate': (0.78, 0.8, 0.82), 'tyre': (0.07, 0.07, 0.08)}
DRAWN = {'gauge': dial, 'leather': leather, 'carpet': carpet}


def _cell_uv(U, name):
    """UVs within a cell 0..1 [T, 3, 2] into the skin's strip of the cabin's cells (v down, the image SIDE + STRIP high)."""
    x, y, w, h = CELLS[name]
    u = np.clip(np.nan_to_num(U), 0, 1)
    return np.stack([(x + MARGIN + u[..., 0] * (w - 2 * MARGIN)) / SIDE,
                     (SIDE + y + MARGIN + u[..., 1] * (h - 2 * MARGIN)) / (SIDE + STRIP)], -1)


def _skin(color, glow):
    """The skin's colour and glow PNGs a strip taller: the cells drawn into the colour's (lit as they are), the glow's dark."""
    rgba = np.asarray(Image.open(io.BytesIO(color)).convert('RGBA'))
    strip = np.zeros((STRIP, SIDE, 4), np.uint8)
    strip[..., 3] = 255
    for name, (x, y, w, h) in CELLS.items():
        img = DRAWN[name](w) if name in DRAWN else np.ones((h, w, 3)) * np.asarray(FLAT[name])
        strip[y:y + h, x:x + w, :3] = (np.clip(img, 0, 1) * 255).astype(np.uint8)
    g = np.asarray(Image.open(io.BytesIO(glow)).convert('RGBA'))
    dark = np.zeros((STRIP * g.shape[0] // SIDE, g.shape[1], 4), np.uint8)
    dark[..., 3] = 255
    out = []
    for arr in (np.concatenate([rgba, strip]), np.concatenate([g, dark])):
        buf = io.BytesIO()
        Image.fromarray(arr, 'RGBA').save(buf, 'PNG', optimize=True)
        out.append(buf.getvalue())
    return out


def _triangles(m):
    """A model's triangles: positions, normals, UVs [T, 3, *] and each one's first vertex."""
    I = m['ind'].reshape(-1, 3)
    return m['pos'][I].astype(np.float64), np.asarray(m['nor'], np.float64)[I], np.asarray(m['uv'], np.float64)[I], I[:, 0]


def _parts(P):
    """A connected component per triangle, the corners welded at 1 cm (as `city_vehicle_roles`)."""
    _, ids = np.unique(np.round(P.reshape(-1, 3), 2), axis=0, return_inverse=True)
    ids = ids.reshape(-1, 3)
    parent = np.arange(ids.max() + 1)

    def root(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    for a, b, c in ids:
        for x in (b, c):
            ra, rx = root(a), root(x)
            if ra != rx:
                parent[rx] = ra
    return np.array([root(a) for a in ids[:, 0]])


def _on_surface(Q, T, gap=0.01):
    """Which points Q [K, 3] lie on the triangles T [M, 3, 3]: within `gap` of a triangle's plane, inside its edges."""
    e1, e2 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
    n = np.cross(e1, e2)
    n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    out = np.zeros(len(Q), bool)
    for i, q in enumerate(Q):
        d = q - T[:, 0]
        h = np.einsum('ij,ij->i', d, n)
        p = d - h[:, None] * n
        g11, g12, g22 = np.einsum('ij,ij->i', e1, e1), np.einsum('ij,ij->i', e1, e2), np.einsum('ij,ij->i', e2, e2)
        b1, b2 = np.einsum('ij,ij->i', p, e1), np.einsum('ij,ij->i', p, e2)
        det = np.maximum(g11 * g22 - g12 * g12, 1e-18)
        u, v = (g22 * b1 - g12 * b2) / det, (g11 * b2 - g12 * b1) / det
        out[i] = ((np.abs(h) < gap) & (u >= -0.02) & (v >= -0.02) & (u + v <= 1.02)).any()
    return out


def glass_of(P, UV, alpha):
    """The source's panes: the parts of their own over the belt along the cabin, their skin's texels lit as they are
    (alpha 255; the paint 128), as `city_vehicle_roles` made them glass; and the driver's side's, welded to the body
    and cut with the door, as lit triangles on the mirror of the other side's panes (the car is symmetric). The window
    seals and the roof's trims, lit too but off the panes, are not glass."""
    c = P.mean(1)
    px = np.clip((UV.mean(1) * SIDE).astype(int), 0, SIDE - 1)
    lit = (alpha[px[:, 1], px[:, 0]] == 255) & (c[:, 1] > GLASS_FOOT) & (c[:, 2] > LINED_Z[0] - 0.1) & (c[:, 2] < LINED_Z[1] + 0.1)
    part = _parts(P)
    biggest = np.bincount(part).argmax()
    panes = np.zeros(len(P), bool)
    for p in set(part[lit].tolist()) - {biggest}:
        sel = part == p
        if lit[sel].mean() > 0.5 and P[sel].reshape(-1, 3)[:, 1].min() > GLASS_FOOT:
            panes |= sel
    other = panes & (c[:, 0] < 0)
    loose = np.flatnonzero(lit & ~panes & (c[:, 0] > 0))
    panes[loose[_on_surface(c[loose] * np.array([-1.0, 1.0, 1.0]), P[other])]] = True
    return panes


def _facing(P):
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def _floor(P):
    """The source's floor within the cabin's footprint (up to the sills, from the bulkhead to the firewall), left out."""
    c, n, cab = P.mean(1), _facing(P), KOZIOL_CABIN
    return (c[:, 1] < 0.27) & (np.abs(c[:, 0]) < cab['side'] + 0.03) & (c[:, 2] > cab['parcel'][0] - 0.03) \
        & (c[:, 2] < cab['firewall'] + 0.03) & (np.abs(n[:, 1]) > 0.7)


def _lining(P, N, keep):
    """The body's faces over the belt round the cabin (`keep`: not glass, not left out) twinned where they are, turned
    the other way, their corners' normals turned (shared as the body's: a vertex a corner, not three), on the
    headliner's cell: the roof and the pillars from inside, and the window openings' walls facing the panes (the rear
    window's sides) from behind, a shell with no side the renderer culls to the street."""
    c = P.mean(1)
    sel = keep & (c[:, 1] > GLASS_FOOT - 0.05) & (c[:, 2] > LINED_Z[0]) & (c[:, 2] < LINED_Z[1])
    return P[sel][:, ::-1], -N[sel][:, ::-1], _cell_uv(np.full((int(sel.sum()), 3, 2), 0.5), 'headliner')


def _underside():
    """The cabin's tub from its floor up to the body's (0.22 m): its bottom, its sides and its ends, dark, facing out."""
    cab, m = KOZIOL_CABIN, Parts()
    F, x, (z0, z1), top = cab['floor'], cab['side'] + 0.06, (cab['parcel'][0], cab['firewall']), 0.22
    v = lambda *p: np.array(p, float)
    m.quad(v(-x, F, z0), v(x, F, z0), v(x, F, z1), v(-x, F, z1), (0, -1, 0), 'black')
    for s in (1, -1):
        m.quad(v(s * x, F, z0), v(s * x, F, z1), v(s * x, top, z1), v(s * x, top, z0), (s, 0, 0), 'black')
    for z, s in ((z0, -1), (z1, 1)):
        m.quad(v(-x, F, z), v(x, F, z), v(x, top, z), v(-x, top, z), (0, 0, s), 'black')
    return m.arrays()


def _shell_over(P, x, z, above):
    """The lowest of the faces P [T, 3, 3] over (x, z) higher than `above`, or None."""
    a, b, c = P[:, 0], P[:, 1], P[:, 2]
    d = (b[:, 0] - a[:, 0]) * (c[:, 2] - a[:, 2]) - (c[:, 0] - a[:, 0]) * (b[:, 2] - a[:, 2])
    ok = np.abs(d) > 1e-12
    d = np.where(ok, d, 1.0)
    u = ((x - a[:, 0]) * (c[:, 2] - a[:, 2]) - (c[:, 0] - a[:, 0]) * (z - a[:, 2])) / d
    w = ((b[:, 0] - a[:, 0]) * (z - a[:, 2]) - (x - a[:, 0]) * (b[:, 2] - a[:, 2])) / d
    y = a[:, 1] + u * (b[:, 1] - a[:, 1]) + w * (c[:, 1] - a[:, 1])
    y = y[ok & (u >= 0) & (w >= 0) & (u + w <= 1) & (y > above)]
    return float(y.min()) if len(y) else None


def _side_at(P, y, z):
    """The least |x| over 0.6 m of the faces P [T, 3, 3] across the line at height y and length z: the body's side
    from inside there (its haunch over the rear wheel), or 0.9 m where none is."""
    a, b, c = P[:, 0], P[:, 1], P[:, 2]
    d = (b[:, 1] - a[:, 1]) * (c[:, 2] - a[:, 2]) - (c[:, 1] - a[:, 1]) * (b[:, 2] - a[:, 2])
    ok = np.abs(d) > 1e-12
    d = np.where(ok, d, 1.0)
    u = ((y - a[:, 1]) * (c[:, 2] - a[:, 2]) - (c[:, 1] - a[:, 1]) * (z - a[:, 2])) / d
    w = ((b[:, 1] - a[:, 1]) * (z - a[:, 2]) - (y - a[:, 1]) * (b[:, 2] - a[:, 2])) / d
    x = np.abs(a[:, 0] + u * (b[:, 0] - a[:, 0]) + w * (c[:, 0] - a[:, 0]))
    x = x[ok & (u >= 0) & (w >= 0) & (u + w <= 1) & (x > 0.6)]
    return float(x.min()) if len(x) else 0.9


def _closures(body):
    """The cabin's closings the plan leaves open on this car, each 5 mm inside the body's shell: the bulkhead from its
    top (the rear window's foot) up to the shell beside the rear window and out to the haunches from the quarters'
    sill, so that past the seats only the window shows the engine's deck; the rear quarters' sill out to the haunch
    (the plan's stops 6 cm past the trim, the haunch bulges 20 cm); and the sun visors' tops and edges
    (`city_vehicle_cabin` draws their undersides, which the windscreen shows from above)."""
    cab, m = KOZIOL_CABIN, Parts()
    v = lambda *p: np.array(p, float)
    bz, by = cab['parcel']
    belt, z0 = cab['belt'], cab['door'][0]
    # The dashboard's top closed to its front under the windscreen's foot (its profile is open there).
    (za, ya), (zb, yb), side = cab['dash'][0], cab['dash'][-1], cab['side']
    m.quad(v(-side, ya, za), v(side, ya, za), v(side, yb, zb), v(-side, yb, zb), (0, 1, 0), 'black')
    # The firewall over it up to the cowl, 5 mm under its shell: the windscreen's foot showed the front trunk past it.
    xs = np.linspace(-side, side, 9)
    tops = [(_shell_over(body, x, zb, yb) or yb + 0.005) - 0.005 for x in xs]
    for (x0, t0), (x1, t1) in zip(zip(xs[:-1], tops[:-1]), zip(xs[1:], tops[1:])):
        m.quad(v(x0, yb, zb), v(x1, yb, zb), v(x1, t1, zb), v(x0, t0, zb), (0, 0, -1), 'black')
    for s in (1, -1):
        out = _side_at(body, belt + 0.01, bz) - 0.005
        xs = np.concatenate([np.linspace(REAR_WINDOW, cab['side'], 9), np.linspace(cab['side'], out, 4)[1:]])
        for x0, x1 in zip(xs[:-1], xs[1:]):
            foot = by if x0 < cab['side'] - 1e-6 else belt
            t0, t1 = ((_shell_over(body, s * x, bz, foot) or foot + 0.005) - 0.005 for x in (x0, x1))
            m.quad(v(s * x0, foot, bz), v(s * x1, foot, bz), v(s * x1, t1, bz), v(s * x0, t0, bz), (0, 0, 1), 'black')
        # The B-pillar's face behind the door's seal, from the quarter's trim out to the skin.
        jamb = _side_at(body, 0.5, z0) - 0.005
        m.quad(v(s * (cab['side'] - 0.05), cab['sill'], z0), v(s * jamb, cab['sill'], z0), v(s * jamb, belt, z0), v(s * (cab['side'] - 0.05), belt, z0), (0, 0, 1), 'black')
        zs = np.linspace(bz, z0, 5)
        edge = [_side_at(body, belt + 0.01, z) - 0.005 for z in zs]
        for (za, ea), (zb, eb) in zip(zip(zs[:-1], edge[:-1]), zip(zs[1:], edge[1:])):
            m.quad(v(s * (cab['side'] + 0.06), belt, za), v(s * ea, belt, za), v(s * eb, belt, zb), v(s * (cab['side'] + 0.06), belt, zb), (0, 1, 0), 'black')
        z1 = cab['roof_z'][-1] - 0.01
        y0 = np.interp(z1, cab['roof_z'], cab['roof_y']) - 0.06
        y, (xa, xb), zv = y0 + 0.004, (s * 0.08, s * 0.55), z1 - 0.17
        m.quad(v(xa, y, zv), v(xb, y, zv), v(xb, y, z1), v(xa, y, z1), (0, 1, 0), 'leather')
        # Its edges: a ray along the windscreen's top met the underside from above between them.
        m.quad(v(xa, y0, z1), v(xb, y0, z1), v(xb, y, z1), v(xa, y, z1), (0, 0, 1), 'leather')
        m.quad(v(xa, y0, zv), v(xb, y0, zv), v(xb, y, zv), v(xa, y, zv), (0, 0, -1), 'leather')
        for x, w in ((xa, -s), (xb, s)):
            m.quad(v(x, y0, zv), v(x, y0, z1), v(x, y, z1), v(x, y, zv), (w, 0, 0), 'leather')
    return m.arrays()


def _on_cells(T, C, U):
    uv = np.zeros(U.shape)
    for name in set(C.tolist()):
        uv[C == name] = _cell_uv(U[C == name], name)
    return T, flat_normals(T), uv


def _wheel(P, N, UV):
    """A wheel's triangles down to `WHEEL_TRIS`, its normals and UVs weighing in (meshoptimizer's attribute quadrics)."""
    Q, A = qem_simplify_attributes(P, np.concatenate([N, UV], -1), WHEEL_TRIS, (0.5, 0.5, 0.5, 1.0, 1.0))
    return Q, A[..., :3], A[..., 3:]


def with_cabin(m, extras, color, glow):
    """The close-up `m` (`skin_model`'s dict) with its extras and skin PNGs, the cabin built in: (m, extras, colour, glow)."""
    if extras.get('door', {}).get('lined'):
        return m, extras, color, glow
    P, N, UV, first = _triangles(m)
    glass = glass_of(P, UV, np.asarray(Image.open(io.BytesIO(color)).convert('RGBA'))[..., 3])
    UV = UV * np.array([1.0, SIDE / (SIDE + STRIP)])
    wheels = [(w['first'], w['first'] + w['count']) for w in extras['wheels']]
    door_at = extras['door']['first']
    in_wheel = [(first >= a) & (first < b) for a, b in wheels]
    door = first >= door_at
    body = ~door & ~np.any(in_wheel, 0)
    keep = body & ~_floor(P)
    cab = {**KOZIOL_CABIN, 'line': OUTLINE}
    # The card's edges out to the door's skin and its glass (the inner sill over the glass's foot stops at the pane
    # leaning in: past it, it would stand out of the window), its frame's inside from the skin but the glass.
    skin = P[door & ~glass]
    n = _facing(skin)
    frame = skin[(skin.mean(1)[:, 1] > cab['belt']) & (n[:, 0] > 0)]
    (CT, CC, CU), (DT, DC, DU) = cabin(cab, SEAT, P[door], frame)
    # The gauges' hood and the dashboard's ends both ways: the hood's slope is wound to the driver, an end out to its
    # door, and the windscreen and the far side's windows show them from behind.
    cc = CT.mean(1)
    hood = (CC == 'black') & (cc[:, 1] > cab['dash'][1][1] + 0.005) & (cc[:, 2] > 0.38) & (cc[:, 2] < 0.6)
    hood |= (CC == 'black') & (np.abs(np.abs(CT[..., 0]) - cab['side']) < 1e-6).all(1) & (cc[:, 2] > cab['dash'][3][0])
    CT, CC, CU = np.concatenate([CT, CT[hood][:, ::-1]]), np.concatenate([CC, CC[hood]]), np.concatenate([CU, CU[hood][:, ::-1]])
    parts = [(P[keep], N[keep], UV[keep]), _on_cells(CT, CC, CU), _lining(P, N, keep & ~glass), _on_cells(*_underside()),
             _on_cells(*_closures(P[keep]))]
    wheel_parts = [_wheel(P[w], N[w], UV[w]) for w in in_wheel]
    # The door's frame round its pane both ways (its faces over the glass's foot but the pane), on the door: through the
    # other windows its edges showed from behind.
    rim = door & ~glass & (P.mean(1)[:, 1] > GLASS_FOOT - 0.03)
    door_part = [(P[door], N[door], UV[door]), _on_cells(DT, DC, DU),
                 (P[rim][:, ::-1], -N[rim][:, ::-1], _cell_uv(np.full((int(rim.sum()), 3, 2), 0.5), 'black'))]
    cat = lambda ps, k: np.concatenate([p[k] for p in ps])
    allp = parts + wheel_parts + door_part
    tail = [len(w[0]) for w in wheel_parts] + [sum(len(p[0]) for p in door_part)]
    out = skin_model(m['key'], cat(allp, 0), cat(allp, 1), cat(allp, 2), tail)
    ex = dict(extras)
    ex['wheels'] = [{**w, 'first': a, 'count': c} for w, (a, c) in zip(extras['wheels'], out['parts'])]
    a, c = out['parts'][len(wheels)]
    ex['door'] = {'first': a, 'count': c, 'lined': True}
    # Its panes' triangles (runs of [first, count] in the model's order), for the probe of what shows through them.
    flags = np.concatenate([glass[keep], np.zeros(sum(len(p[0]) for p in parts[1:] + wheel_parts), bool), glass[door], np.zeros(len(DT) + int(rim.sum()), bool)])
    edges = np.flatnonzero(np.diff(np.concatenate([[0], flags.astype(int), [0]])))
    ex['panes'] = [[int(a), int(b - a)] for a, b in zip(edges[::2], edges[1::2])]
    return (out, ex, *_skin(color, glow))


def rebuild(old_props, out_dir):
    """The close-up's cabin built anew (G-1557: the cabin's sizes changed) out of the close-up before any cabin, as
    vehicle-props.glb of 5120109a has it (the source is away): `<out_dir>/vehicles/veh-koziol-hi.glb`."""
    from city_kit_palette import palette_images
    from city_vehicle_closeups import write_close_ups
    from city_vehicles import kept_models
    models, extras, skins = kept_models(old_props, {'veh-koziol'})
    hi, sk = next(k for k in models if k['key'] == 'veh-koziol-hi'), dict(skins)
    assert not extras['veh-koziol-hi'].get('door', {}).get('lined'), 'a close-up with its cabin already'
    m, ex, color, glow = with_cabin(hi, extras['veh-koziol-hi'], sk['skin:veh-koziol'], sk['skin-glow:veh-koziol'])
    write_close_ups([m], {'veh-koziol-hi': ex, 'veh-koziol': {}}, [('skin:veh-koziol', color), ('skin-glow:veh-koziol', glow)], out_dir, *palette_images())


if __name__ == '__main__':
    from city_vehicles import kept_models
    if '--rebuild' in sys.argv:
        # python3 -I tools/city_vehicle_koziol_cabin.py --rebuild OLD.glb --out packages/app/public/city, OLD.glb out of
        # `git show 5120109a:packages/app/public/city/vehicle-props.glb`: two bakes, the same bytes.
        import tempfile
        old, out = sys.argv[sys.argv.index('--rebuild') + 1], sys.argv[sys.argv.index('--out') + 1]
        path = os.path.join('vehicles', 'veh-koziol-hi.glb')
        with tempfile.TemporaryDirectory() as tmp:
            rebuild(old, tmp)
            first = open(os.path.join(tmp, path), 'rb').read()
        rebuild(old, out)
        assert open(os.path.join(out, path), 'rb').read() == first, 'two bakes differ'
        sys.exit(0)
    here = os.path.dirname(os.path.abspath(__file__))
    models, extras, skins = kept_models(os.path.join(here, '..', 'packages', 'app', 'public', 'city', 'vehicles', 'veh-koziol-hi.glb'), {'veh-koziol'})
    hi = next(k for k in models if k['key'] == 'veh-koziol-hi')
    sk = dict(skins)
    if extras['veh-koziol-hi'].get('door', {}).get('lined'):
        # Lined already: left as it is.
        assert with_cabin(hi, extras['veh-koziol-hi'], sk['skin:veh-koziol'], sk['skin-glow:veh-koziol'])[0] is hi
    (T, C, U), (D, _, _) = cabin({**KOZIOL_CABIN, 'line': OUTLINE}, SEAT)
    c = T.mean(1)
    # The cushion's top over the floor, and on the taxi's body (stretched up `CAR_STRETCH` times) every corner of it
    # between its bolsters from its front to its back 8 cm under her hips at least (the probe's reach).
    cushion = (C == 'leather') & (np.abs(c[:, 0] - SEAT[0]) < 0.12) & (np.abs(c[:, 2] - SEAT[2]) < 0.1) & (c[:, 1] < 0.3)
    assert cushion.any() and KOZIOL_CABIN['floor'] < c[cushion, 1].min(), c[cushion, 1]
    V = T[C == 'leather'].reshape(-1, 3)
    top = V[(np.abs(V[:, 0] - SEAT[0]) < 0.15) & (np.abs(V[:, 2] - SEAT[2]) < 0.21) & (V[:, 1] < 0.3) & (V[:, 1] > KOZIOL_CABIN['floor'])]
    assert len(top) and top[:, 1].max() * CAR_STRETCH < SEAT[1] - 0.08, top[:, 1].max()
    # No rear seats: the bulkhead across the cabin at the rear window's foot, facing her.
    bulk = (np.abs(c[:, 2] - KOZIOL_CABIN['parcel'][0]) < 1e-6) & (C == 'black')
    assert bulk.sum() == 2 and (_facing(T[bulk])[:, 2] > 0.99).all()
    uv = _cell_uv(np.array([[[0, 0], [1, 0], [1, 1]]], float), 'gauge')
    assert (uv[..., 1] >= SIDE / (SIDE + STRIP)).all() and (uv[..., 1] <= 1).all()
    print('ok', len(T), 'cabin triangles,', len(D), 'on the door card')
