"""The cabin of a close-up whose source car has none (`city_vehicle_looks`, the coordinator's review of 4.12: from the
seat the road showed through the floor, no dashboard, the seats' backs black slabs), built after the real car's
plan in the close-up's fitted frame (metres, front +z, ground y = 0, the driver's side +x, the game's left).

A closed cabin, every surface facing in: the carpeted floor with the tunnel, the toe board and the firewall, the
sills, the kick panels and the rear quarters' trims, the dashboard under the windscreen with the gauges' hood and
the round gauges in a row, the steering wheel on its column, two bucket seats (bolstered cushion, a back laid back
as the game's driver is, the headrest at its top), the 2+2's rear seats and parcel shelf, the door cards with their
armrest, pocket and pull, the headliner with the sun visors, the pedals standing from the floor. The driver's door
card is a part of its own, to go with the door, and lines it: its edges out to the door's skin and its window frame's
inside, so that the engine adds no inside of its own (its copy of the door's window showed a black slab from the
seat, the coordinator's review of 4.12).

The numbers are the look's (`cabin` of a look in `city_vehicle_looks.LOOKS`), measured on its fitted body: the
floor, the side's inside, the belt, the windscreen's foot, the roof over the cabin, the rear window's foot.
Parts: (triangles [T, 3, 3], the skin's cell, UVs [T, 3, 2] within the cell 0..1); `cabin()` gives the body's and
the driver's door card's. The pattern: a procedural interior from parametric parts (as a configurator's or a racing
game's cockpit kit), its sizes the car's; no template mesh.

Usage: from city_vehicle_looks; `python3 -I tools/city_vehicle_cabin.py` runs the self-test.
"""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import city_vehicle_door_lining as lining  # noqa: E402

# The 930's five round instruments in a row, the tachometer in the middle the largest: (across from the driver,
# radius, segments round).
DIALS = tuple(zip((-0.24, -0.12, 0, 0.12, 0.24), (0.042, 0.05, 0.058, 0.05, 0.042), (8, 10, 10, 10, 8)))
# The least gap between the navigation screen and a gauge (`nav_clearance`), so that its bezel stands clear of a drum.
NAV_GAP = 0.01

# The close-up's seat at `detail` 2 (12 thousand triangles, 4.12): the cushion's section (across from the hips, height)
# with its bolsters rounded, its rows along it (from the front, the lift), the back's sections (along it, width,
# bolster's reach) with the shoulders' bend rounded.
ROUND_SEAT = {
    'cushion': ((-0.25, -0.24, -0.225, -0.21, -0.19, -0.17, -0.15, 0.15, 0.17, 0.19, 0.21, 0.225, 0.24, 0.25),
                (-0.03, 0.02, 0.045, 0.05, 0.04, 0.02, 0.0, 0.0, 0.02, 0.04, 0.05, 0.045, 0.02, -0.03)),
    'rows': ((0, 0.03), (0.17, 0.026), (0.5, 0.012), (0.75, 0.005), (1, 0.0)),
    'back': [(0.0, 0.27, 0.09), (0.26, 0.262, 0.07), (0.52, 0.25, 0.05), (0.56, 0.2, 0.03), (0.6, 0.13, 0.0), (0.72, 0.145, 0.0), (0.84, 0.14, 0.0)],
}


class Parts:
    """Triangles with the way each faces (`want`, wound to it at the end), their cell and UVs."""

    def __init__(self):
        self.tris, self.wants, self.cells, self.uvs = [], [], [], []

    def tri(self, a, b, c, want, cell, uv=((0, 0), (1, 0), (1, 1))):
        self.tris.append([a, b, c])
        self.wants.append(want)
        self.cells.append(cell)
        self.uvs.append(uv)

    def quad(self, a, b, c, d, want, cell, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
        self.tri(a, b, c, want, cell, (uv[0], uv[1], uv[2]))
        self.tri(a, c, d, want, cell, (uv[0], uv[2], uv[3]))

    def strip(self, rings, centre, cell, closed=True, uv=None):
        """Quads between consecutive rings of points (each [k, 3]), facing away from the `centre` line
        (a function of the ring index and the point) or along a fixed vector."""
        for i in range(len(rings) - 1):
            r0, r1 = rings[i], rings[i + 1]
            n = len(r0) if closed else len(r0) - 1
            for k in range(n):
                q = (k + 1) % len(r0)
                mid = (r0[k] + r0[q] + r1[k] + r1[q]) / 4
                want = mid - centre(i, mid) if callable(centre) else centre
                v = uv(i, k) if uv else ((0, 0), (1, 0), (1, 1), (0, 1))
                self.quad(r0[k], r0[q], r1[q], r1[k], want, cell, v)

    def fan(self, ring, centre, want, cell, uv=None):
        for k in range(len(ring)):
            q = (k + 1) % len(ring)
            self.tri(centre, ring[k], ring[q], want, cell, uv(k) if uv else ((0.5, 0.5), (0, 0), (1, 0)))

    def mirrored(self):
        """The parts mirrored across x = 0 (the passenger's side)."""
        m = Parts()
        flip = np.array([-1.0, 1.0, 1.0])
        m.tris = [[np.asarray(p) * flip for p in t] for t in self.tris]
        m.wants = [np.asarray(w) * flip for w in self.wants]
        m.cells, m.uvs = list(self.cells), list(self.uvs)
        return m

    def extend(self, other):
        for k in ('tris', 'wants', 'cells', 'uvs'):
            getattr(self, k).extend(getattr(other, k))

    def arrays(self):
        """Triangles wound so their normal (b - a) x (c - a) looks along their `want`, cells, UVs."""
        if not self.tris:
            return np.zeros((0, 3, 3)), np.zeros(0, '<U16'), np.zeros((0, 3, 2))
        T = np.array(self.tris, float)
        U = np.array(self.uvs, float)
        n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
        back = np.einsum('ij,ij->i', n, np.array(self.wants, float)) < 0
        T[back] = T[back][:, ::-1]
        U[back] = U[back][:, ::-1]
        return T, np.array(self.cells), U


def _v(*p):
    return np.array(p, float)


def _shell(m, c):
    """Floor, tunnel, toe board and firewall, sills, kick panels, the rear quarters' trims, the 2+2's rear seats
    and parcel shelf, the headliner."""
    F, side, belt = c['floor'], c['side'], c['belt']
    zr, zt, zf = c['rear_seat'], c['toe'], c['firewall']
    tun, tun_h = 0.09, F + 0.13
    for s in (1, -1):
        x0, x1 = s * tun, s * side
        m.quad(_v(x0, F, zr), _v(x1, F, zr), _v(x1, F, zt), _v(x0, F, zt), (0, 1, 0), 'carpet')
        m.quad(_v(x0, F, zt), _v(x1, F, zt), _v(x1, F + 0.28, zf), _v(x0, F + 0.28, zf), (0, 0.7, -0.7), 'carpet')
        # The tunnel's side, the sill's inside and top, the kick panel ahead of the door.
        m.quad(_v(x0, F, zr), _v(x0, F, zt + 0.1), _v(s * 0.065, tun_h, zt + 0.05), _v(s * 0.065, tun_h, zr), (s, 0.4, 0), 'carpet')
        m.quad(_v(x1, F, zr), _v(x1, F, c['door'][1]), _v(x1, c['sill'], c['door'][1]), _v(x1, c['sill'], zr), (-s, 0, 0), 'black')
        # The sill's top (the driver's door along its own line: its opening's seal, `city_vehicle_door_lining`).
        own = s > 0 and c.get('line') is not None
        if not own:
            m.quad(_v(x1, c['sill'], c['door'][0]), _v(x1, c['sill'], c['door'][1]), _v(s * (side + 0.06), c['sill'], c['door'][1]), _v(s * (side + 0.06), c['sill'], c['door'][0]), (0, 1, 0), 'black')
        m.quad(_v(x1, F, c['door'][1]), _v(x1, F, zf + 0.04), _v(x1, c['dash'][-1][1], zf + 0.04), _v(x1, c['dash'][-1][1], c['door'][1]), (-s, 0, 0), 'black')
        # The rear quarter's trim behind the door, up to the side window, and its sill.
        q, zq = side - 0.04, c['parcel'][0]
        m.quad(_v(s * q, F, c['door'][0]), _v(s * q, F, zq), _v(s * q, belt, zq), _v(s * q, belt, c['door'][0]), (-s, 0, 0), 'leather', ((0, 0), (0, 1), (1, 1), (1, 0)))
        m.quad(_v(s * q, belt, c['door'][0]), _v(s * q, belt, zq), _v(s * (side + 0.06), belt, zq), _v(s * (side + 0.06), belt, c['door'][0]), (0, 1, 0), 'black')
        m.quad(_v(x1, F, zr), _v(x1, F, c['door'][0]), _v(s * q, F, c['door'][0]), _v(s * q, F, zr), (0, 1, 0), 'carpet')
        # The door's jamb on the B-pillar, from the trim out past the card (no slit to the street between them).
        if not own:
            m.quad(_v(s * q, F, c['door'][0]), _v(s * (side + 0.06), F, c['door'][0]), _v(s * (side + 0.06), belt, c['door'][0]), _v(s * q, belt, c['door'][0]), (0, 0, 1), 'leather')
    m.quad(_v(-0.065, tun_h, zr), _v(0.065, tun_h, zr), _v(0.065, tun_h, zt + 0.05), _v(-0.065, tun_h, zt + 0.05), (0, 1, 0), 'carpet')
    m.quad(_v(-side, F + 0.28, zf), _v(side, F + 0.28, zf), _v(side, c['dash'][-1][1], zf), _v(-side, c['dash'][-1][1], zf), (0, 0, -1), 'black')
    bz, by = c['parcel']
    if c.get('bulkhead'):
        # A two-seater's (the Kozioł GT's, ADR-0131 stage 1): the bulkhead behind the seats up to the rear window's
        # foot, dark, closing the engine's or the cargo's room behind (the van's and the delivery's), no rear seats.
        m.quad(_v(-side, F, bz), _v(side, F, bz), _v(side, by, bz), _v(-side, by, bz), (0, 0, 1), 'black')
    xs = [] if c.get('bulkhead') else [-side + 0.04, -0.33, -0.06, 0.06, 0.33, side - 0.04]
    # The rear seats: the riser, the cushions (two hollows), the backs laid back to the parcel shelf under the window.
    dip = lambda x: -0.025 if abs(abs(x) - 0.33) < 0.01 else 0.0
    cy, zb = F + 0.17, zr - 0.3
    for a, b in zip(xs[:-1], xs[1:]):
        m.quad(_v(a, F, zr), _v(b, F, zr), _v(b, cy + dip(b), zr), _v(a, cy + dip(a), zr), (0, 0, 1), 'leather')
        m.quad(_v(a, cy + dip(a), zr), _v(b, cy + dip(b), zr), _v(b, cy + dip(b), zb), _v(a, cy + dip(a), zb), (0, 1, 0), 'leather', ((0, 0), (1, 0), (1, 1), (0, 1)))
        m.quad(_v(a, cy + dip(a), zb), _v(b, cy + dip(b), zb), _v(b, by - 0.06, bz + 0.12 - dip(b)), _v(a, by - 0.06, bz + 0.12 - dip(a)), (0, 0.5, 0.85), 'leather')
        m.quad(_v(a, by - 0.06, bz + 0.12 - dip(a)), _v(b, by - 0.06, bz + 0.12 - dip(b)), _v(b, by, bz), _v(a, by, bz), (0, 1, 0.2), 'black')
    # The headliner under the roof, falling to the rails at its sides (unless the source's own is kept).
    if not c.get('headliner', True):
        return
    zs = c['roof_z']
    lx = [-side + 0.04, -0.3, 0.3, side - 0.04]
    y = lambda x, z: np.interp(z, zs, c['roof_y']) - 0.045 - (0.06 if abs(x) > 0.31 else 0.0)
    for z0, z1 in zip(zs[:-1], zs[1:]):
        for a, b in zip(lx[:-1], lx[1:]):
            m.quad(_v(a, y(a, z0), z0), _v(b, y(b, z0), z0), _v(b, y(b, z1), z1), _v(a, y(a, z1), z1), (0, -1, 0), 'headliner')


def _dash(m, c, seat):
    """The dashboard (a profile across the cabin, its ends capped), the gauges' hood over the driver's row of five,
    the gauges as short drums with their dials, the pedals standing from the floor, the gear lever."""
    side, prof = c['side'], [np.array(p, float) for p in c['dash']]
    inside = np.mean(prof, 0)
    for p, q in zip(prof[:-1], prof[1:]):
        mid = (p + q) / 2
        m.quad(_v(-side, p[1], p[0]), _v(side, p[1], p[0]), _v(side, q[1], q[0]), _v(-side, q[1], q[0]), (0, mid[1] - inside[1], mid[0] - inside[0]), 'black')
    ring = prof + [np.array([prof[-1][0], prof[0][1]])]
    for s in (1, -1):
        m.fan([_v(s * side, p[1], p[0]) for p in ring], _v(s * side, inside[1], inside[0]), (s, 0, 0), 'black')
    # The hood: up from the dash's top to its lip over the gauges, a visor's end at each side.
    x0, x1 = seat[0] - 0.31, min(seat[0] + 0.31, side)
    top, lip = prof[1], prof[2]
    hood = [(top[0] + 0.1, top[1]), (top[0] - 0.02, top[1] + 0.045), (lip[0] - 0.03, top[1] + 0.035), (lip[0] - 0.03, lip[1] - 0.01)]
    hood = [np.array(p) for p in hood]
    for p, q in zip(hood[:-1], hood[1:]):
        m.quad(_v(x0, p[1], p[0]), _v(x1, p[1], p[0]), _v(x1, q[1], q[0]), _v(x0, q[1], q[0]), (0, 1, -0.6) if q[0] > p[0] - 0.05 else (0, 0.3, -1), 'black')
    for x, s in ((x0, -1), (x1, 1)):
        m.fan([_v(x, p[1], p[0]) for p in hood], _v(x, hood[0][1] + 0.01, hood[1][0]), (s, 0, 0), 'black')
    # The gauges (`dials`: across from the driver, radius, segments), the 930's five by default.
    face_z = prof[3][0] - 0.008
    d = c.get('detail', 1)
    for dx, r, k in c.get('dials', DIALS):
        k *= d
        cx, cy = seat[0] + dx, c['gauges']
        a = np.linspace(0, 2 * np.pi, k, endpoint=False)
        front = [_v(cx + r * np.cos(t), cy + r * np.sin(t), face_z) for t in a]
        back = [p + _v(0, 0, 0.02) for p in front]
        dial_uv = lambda j: ((0.5, 0.5), (0.5 + 0.5 * np.cos(a[j]), 0.5 - 0.5 * np.sin(a[j])), (0.5 + 0.5 * np.cos(a[(j + 1) % k]), 0.5 - 0.5 * np.sin(a[(j + 1) % k])))
        m.fan(front, _v(cx, cy, face_z), (0, 0, -1), 'gauge', dial_uv)
        m.strip([front, back], lambda i, p: _v(cx, cy, p[2]), 'gauge', uv=lambda i, j: ((0.5, 0.02),) * 4)
    if 'nav' in c:
        if nav_clearance(c, seat) < NAV_GAP:
            raise SystemExit(f"the navigation screen {c['nav']} cuts a gauge ({nav_clearance(c, seat):.3f} m)")
        _nav(m, c['nav'])
    # The 911's pedals hinged at the floor: clutch, brake and throttle, standing up from the toe board's foot.
    F, zt = c['floor'], c['toe']
    for dx, w in ((-0.12, 0.05), (-0.02, 0.06), (0.1, 0.045)):
        x = seat[0] + dx
        m.quad(_v(x - w / 2, F + 0.03, zt + 0.02), _v(x + w / 2, F + 0.03, zt + 0.02), _v(x + w / 2, F + 0.15, zt + 0.06), _v(x - w / 2, F + 0.15, zt + 0.06), (0, 0.3, -1), 'tyre')
    # The gear lever on the tunnel: its boot, its stick and its knob.
    g = c['gear']
    base = [_v(s1 * 0.04, F + 0.13, g + s2 * 0.04) for s1, s2 in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    m.fan(base[::-1], _v(0, F + 0.2, g - 0.01), (0, 1, 0), 'leather')
    stick = lambda y, z: [_v(s1 * 0.008, y, z + s2 * 0.008) for s1, s2 in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    m.strip([stick(F + 0.19, g - 0.01), stick(F + 0.36, g - 0.05)], lambda i, p: _v(0, p[1], p[2]), 'plate')
    knob = [_v(0.02 * np.cos(t), F + 0.38, g - 0.055 + 0.02 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 6 * d, endpoint=False)]
    m.fan(knob, _v(0, F + 0.405, g - 0.055), (0, 1, 0), 'black')
    m.fan(knob[::-1], _v(0, F + 0.355, g - 0.05), (0, -1, 0), 'black')


def nav_clearance(c, seat):
    """The least gap (m, across the dash's face) between the navigation screen's bezel (`nav`) and a gauge's drum
    (`dials`: across from the driver's `seat`, at `gauges`' height, its radius): below 0 they cross."""
    x, y, w, h = c['nav'][:4]
    gaps = []
    for dx, r, _k in c.get('dials', DIALS):
        cx, cy = seat[0] + dx, c['gauges']
        near = np.clip([cx, cy], [x - w / 2, y - h / 2], [x + w / 2, y + h / 2])
        gaps.append(float(np.hypot(cx - near[0], cy - near[1])) - r)
    return min(gaps)


def _nav(m, nav):
    """A restomod's navigation screen (Lublin 2077's accents, 4.12) in the dashboard's middle: its face to the cabin
    (the cell `nav`, drawn by `city_vehicle_accent_cells.nav`, read from the seat: her right is -x), its bezel's sides
    back into the dash. `nav`: across, height of its middle, width, height, its face's z, its depth."""
    x, y, w, h, z, depth = nav
    face = [_v(x - w / 2, y - h / 2, z), _v(x + w / 2, y - h / 2, z), _v(x + w / 2, y + h / 2, z), _v(x - w / 2, y + h / 2, z)]
    m.quad(*face, (0, 0, -1), 'nav', ((1, 1), (0, 1), (0, 0), (1, 0)))
    back = [p + _v(0, 0, depth) for p in face]
    for k, out in enumerate(((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))):
        q = (k + 1) % 4
        m.quad(face[k], face[q], back[q], back[k], out, 'black')


def _wheel(m, c, seat):
    """The steering wheel: a rim of four faces round (eight at the close-up's `detail` 2), four spokes (two across,
    two down), the padded hub, the column into the dash; its plane laid back toward the driver."""
    w, dt = c['wheel'], c.get('detail', 1)
    centre, radius, tilt = _v(seat[0], w[0], w[1]), w[2], np.radians(w[3])
    n = _v(0, np.sin(tilt), -np.cos(tilt))
    ex, ey = _v(1, 0, 0), np.cross(n, _v(1, 0, 0))
    ey = -ey if ey[1] < 0 else ey
    on = lambda rr, t, d=0.0: centre + rr * (np.cos(t) * ex + np.sin(t) * ey) + d * n
    a = np.linspace(0, 2 * np.pi, 12 * dt, endpoint=False)
    tube = [(0.016, 0), (0, 0.016), (-0.016, 0), (0, -0.016)] if dt == 1 else [(0.016 * np.cos(t), 0.016 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 4 * dt, endpoint=False)]
    rings = [[on(radius + dr, t, dn) for dr, dn in tube] for t in a]
    for k in range(len(a)):
        r0, r1 = rings[k], rings[(k + 1) % len(a)]
        for j in range(len(tube)):
            q = (j + 1) % len(tube)
            mid = (r0[j] + r0[q] + r1[j] + r1[q]) / 4
            m.quad(r0[j], r0[q], r1[q], r1[j], mid - on(radius, (a[k] + a[(k + 1) % len(a)]) / 2), 'black')
    for t in np.radians((-8, 188, 245, 295)):
        side = np.cos(t) * ey - np.sin(t) * ex
        p0, p1 = on(0.05, t), on(radius - 0.01, t)
        for d, want in ((0.006, n), (-0.006, -n)):
            m.quad(p0 + d * n - 0.014 * side, p1 + d * n - 0.014 * side, p1 + d * n + 0.014 * side, p0 + d * n + 0.014 * side, want, 'tyre')
    hub = [on(0.06, t) for t in np.linspace(0, 2 * np.pi, 8 * dt, endpoint=False)]
    m.fan(hub, centre + 0.025 * n, n, 'black')
    m.strip([[p + 0.025 * n for p in hub], [p - 0.02 * n for p in hub]], lambda i, p: centre + n * float(np.dot(p - centre, n)), 'black')
    col = [centre - 0.02 * n + 0.025 * (np.cos(t) * ex + np.sin(t) * ey) for t in np.linspace(0, 2 * np.pi, 6 * dt, endpoint=False)]
    m.strip([col, [p - 0.2 * n for p in col]], lambda i, p: centre + n * float(np.dot(p - centre, n)), 'black')


def _seat(c, seat):
    """A bucket seat for the hips at `seat`: the cushion (its bolsters up, its front a little raised), the back laid
    back as the game's driver lies, narrowing to the neck and up to the headrest. At the close-up's `detail` 2 its
    bolsters rounded (`ROUND_SEAT`), its back's shoulders too, the same seat within them."""
    m = Parts()
    F, x, fine = c['floor'], seat[0], c.get('detail', 1) > 1
    top = c['cushion']
    zf, zb = seat[2] + 0.2, seat[2] - 0.155
    us, hs = ROUND_SEAT['cushion'] if fine else ((-0.25, -0.21, -0.15, 0.15, 0.21, 0.25), (-0.03, 0.05, 0.0, 0.0, 0.05, -0.03))
    edge = lambda z, lift: [_v(x + u, top + h + lift, z) for u, h in zip(us, hs)]
    rows = ROUND_SEAT['rows'] if fine else ((0, 0.03), (0.5, 0.012), (1, 0.0))
    # Its front's lift scaled (`cushion_lift`, 1 but on a car whose cushion lies on its floor, the Kozioł GT's).
    rows = [(t, lift * c.get('cushion_lift', 1)) for t, lift in rows]
    front, back = edge(zf, rows[0][1]), edge(zb, rows[-1][1])
    m.strip([edge(zf + t * (zb - zf), lift) for t, lift in rows], _v(0, 1, 0), 'leather', closed=False)
    m.strip([[_v(p[0], F, p[2]) for p in front], front], _v(0, 0, 1), 'leather', closed=False)
    for s, i in ((-1, 0), (1, -1)):
        m.quad(_v(front[i][0], F, zf), front[i], back[i], _v(back[i][0], F, zb), (s, 0, 0), 'leather')
    rec = np.radians(c['recline'])
    up, fwd = _v(0, np.cos(rec), -np.sin(rec)), _v(0, np.sin(rec), np.cos(rec))
    base = _v(x, top, zb)
    # Cross-sections along the back: (width, bolster's reach forward) at each height along it.
    sections = ROUND_SEAT['back'] if fine else [(0.0, 0.27, 0.09), (0.52, 0.25, 0.05), (0.6, 0.13, 0.0), (0.84, 0.14, 0.0)]
    rings = []
    for s_, w, b in sections:
        o = base + s_ * up
        half = [(-w, 0), (-w + 0.02, 0.65 * b), (-w + 0.05, b), (-w + 0.08, 0.5 * b + 0.01)] if fine else [(-w, 0), (-w + 0.05, b)]
        pts = half + [(-w + 0.1, 0.02), (w - 0.1, 0.02)] + [(-u, d) for u, d in half[::-1]] + [(w, -0.07), (-w, -0.07)]
        rings.append([o + _v(u, 0, 0) + d * fwd for u, d in pts])
    m.strip(rings, lambda i, p: base + up * float(np.dot(p - base, up)) + _v(x - base[0], 0, 0) - 0.03 * fwd, 'leather')
    m.fan(rings[-1], base + 0.86 * up, up, 'leather')
    return m


def _skin_x(c, door):
    """The door's skin from inside: a function of (y, z) giving the least |x| of the door's skin corners near there
    (`door` [T, 3, 3], its glass left out), outboard of the card; the card's plane plus 5 cm where it has none."""
    V = np.abs(door.reshape(-1, 3)) if door is not None and len(door) else np.zeros((0, 3))
    V = V[V[:, 0] > c['side'] + 0.02]

    def at(y, z):
        for r in (0.03, 0.06, 0.12):
            near = (np.abs(V[:, 1] - y) < r) & (np.abs(V[:, 2] - z) < 2 * r)
            if near.any():
                return float(V[near, 0].min()) - 0.004
        return c['side'] + 0.05
    return at


def _door_edges(m, c, s, skin, opens):
    """The door's edges from the card out to its skin: its top (the window's sill), and on the door that `opens`
    its bottom, front and rear too, so that it is a box when it is up (as a door is: skin, frame, card), each
    facing out of the door."""
    side, (z0, z1), F = c['side'] + 0.005, c['door'], c['sill']
    belt = c['belt'] - 0.01
    zs, ys = np.linspace(z0, z1, 4), np.linspace(F, belt, 3)
    for y, want in ((belt, (0, 1, 0)), (F, (0, -1, 0)))[:2 if opens else 1]:
        rings = [[_v(s * side, y, z), _v(s * skin(y, z), y, z)] for z in zs]
        m.strip(rings, want, 'black' if want[1] > 0 else 'leather', closed=False)
    for z, want in ((z1, (0, 0, 1)), (z0, (0, 0, -1))) if opens else ():
        rings = [[_v(s * side, y, z), _v(s * skin(y, z), y, z)] for y in ys]
        m.strip(rings, want, 'leather', closed=False)


def _frame_sheet(frame):
    """The sheet of the door's window frame's inside (`frame` [T, 3, 3], its outward faces over the belt): each corner's
    |x| 12 mm in from the frame's innermost corner within 2 cm (a function of y and z), and the faces of a part
    standing out of it (the mirror's housing at its corner)."""
    V = frame.reshape(-1, 3)
    d = np.linalg.norm(V[:, None, 1:] - V[None, :, 1:], axis=-1)
    x = np.where(d < 0.02, np.abs(V[:, 0])[None, :], np.inf).min(1) - 0.012
    return x, (np.abs(V[:, 0]) - x > 0.04).reshape(-1, 3).any(1)


def _frame_inside(m, frame, s):
    """The inside of the door's window frame (`frame` [T, 3, 3], its outward faces over the belt), black rubber and
    paint as a 930's frame is from the seat: each face laid on the frame's sheet (`_frame_sheet`), facing in, a part
    standing out of it moved in inside itself. Each face only moved in, its seals and lips at their own depths with
    no faces between them (those turn in or along), stood in the windscreen from the seat as loose black slivers once
    the close-up kept them (12 thousand triangles, the coordinator's review of 4.12)."""
    if not len(frame):
        return
    x, out = _frame_sheet(frame)
    flat = np.concatenate([s * x[:, None], frame.reshape(-1, 3)[:, 1:]], 1).reshape(-1, 3, 3)
    for t, o, k in zip(flat, frame, out):
        if k:
            m.tri(*(p - _v(s * 0.012, 0, 0) for p in o), -np.cross(o[1] - o[0], o[2] - o[0]), 'black')
        elif np.linalg.norm(np.cross(t[1] - t[0], t[2] - t[0])) > 1e-8:
            m.tri(*t, _v(-s, 0, 0), 'black')


def _pillar_trims(m, c):
    """The A-pillars' trims, on both sides, facing in: `pillar`, the band the pillar shows from the seat on the door's
    frame's lining and the windscreen's seal, its rear edge and its front edge each at its foot and its head (x, y,
    z); the trim 4 mm in from it (before it from the seat, as a car's pillar trim is) and 15 mm past each edge. The lining of a frame of 12 thousand triangles
    is many faces with cracks between them (the source's pillar is its outer skin, which the renderer culls from the
    seat), so from the seat the street showed through the pillar in slits (the coordinator's review of 4.12)."""
    if 'pillar' not in c:
        return
    rear_foot, rear_head, front_foot, front_head = (np.asarray(p, float) for p in c['pillar'])
    for s in (1, -1):
        rings = []
        for t in np.linspace(0, 1, 5):
            r, f = (1 - t) * rear_foot + t * rear_head, (1 - t) * front_foot + t * front_head
            rings.append([_v(s * (r[0] - 0.004), r[1], r[2] - 0.015), _v(s * (f[0] - 0.004), f[1], f[2] + 0.015)])
        m.strip(rings, _v(-s, 0, 0), 'black', closed=False)


def _door_card(c, s, door=None, frame=None):
    """A door's inside on the `s` side: the card, the armrest, the map pocket, the pull, the window's sill; with the
    door's skin (`door`, the driver's: `cabin`), its edges out to the skin and its window frame's inside."""
    m = Parts()
    side, (z0, z1), F = c['side'] + 0.005, c['door'], c['sill']
    x, belt = s * side, c['belt'] - 0.01
    # The driver's door along its own line (6.12, `city_vehicle_door_lining`): the card that line 6 mm in, its edges
    # along it out to the skin, its armrest, pocket and pull within it; else the cabin's box.
    line = lining.card(c) if s > 0 and c.get('line') is not None else None
    within = (lambda y0, y1, run: lining.fit(line, y0, y1, *run)) if line is not None else (lambda y0, y1, run: run)
    if line is None:
        m.quad(_v(x, F, z0), _v(x, F, z1), _v(x, belt, z1), _v(x, belt, z0), (-s, 0, 0), 'leather', ((0, 1), (1, 1), (1, 0), (0, 0)))
        _door_edges(m, c, s, _skin_x(c, door), frame is not None)
    else:
        lining.plane(m, line, side, s, (-s, 0, 0), 'leather', ((z0, z1), (F, belt)))
        lining.rim(m, line, s, side, _skin_x(c, door), True, lambda n: 'black' if n[1] > 0.7 else 'leather')
    if frame is not None:
        _frame_inside(m, frame, s)
    ya, xa, za = (F + 0.22, F + 0.27), s * (side - 0.06), within(F + 0.22, F + 0.27, (z0 + 0.15, z0 + 0.62))
    box = [(_v(x, ya[1], za[0]), _v(x, ya[1], za[1]), _v(xa, ya[1], za[1]), _v(xa, ya[1], za[0]), (0, 1, 0)),
           (_v(xa, ya[1], za[0]), _v(xa, ya[1], za[1]), _v(xa, ya[0], za[1]), _v(xa, ya[0], za[0]), (-s, 0, 0)),
           (_v(xa, ya[0], za[0]), _v(xa, ya[0], za[1]), _v(x, ya[0], za[1]), _v(x, ya[0], za[0]), (0, -1, 0)),
           (_v(x, ya[0], za[0]), _v(xa, ya[0], za[0]), _v(xa, ya[1], za[0]), _v(x, ya[1], za[0]), (0, 0, -1)),
           (_v(x, ya[0], za[1]), _v(x, ya[1], za[1]), _v(xa, ya[1], za[1]), _v(xa, ya[0], za[1]), (0, 0, 1))]
    for a, b, cc, d, want in box:
        m.quad(a, b, cc, d, want, 'leather')
    xp = s * (side - 0.035)
    zk = within(F + 0.03, F + 0.13, (z0 + 0.1, z1 - 0.15))
    m.quad(_v(x, F + 0.03, zk[0]), _v(x, F + 0.03, zk[1]), _v(xp, F + 0.13, zk[1]), _v(xp, F + 0.13, zk[0]), (-s, 0.5, 0), 'black')
    zp = within(F + 0.36, F + 0.39, (z1 - 0.22, z1 - 0.13))[0]
    m.quad(_v(x - s * 0.004, F + 0.36, zp), _v(x - s * 0.004, F + 0.36, zp + 0.09), _v(x - s * 0.004, F + 0.39, zp + 0.09), _v(x - s * 0.004, F + 0.39, zp), (-s, 0, 0), 'plate')
    return m


def _visors(m, c):
    for s in (1, -1):
        z1 = c['roof_z'][-1] - 0.01
        y = np.interp(z1, c['roof_z'], c['roof_y']) - 0.06
        m.quad(_v(s * 0.08, y, z1 - 0.17), _v(s * 0.55, y, z1 - 0.17), _v(s * 0.55, y, z1), _v(s * 0.08, y, z1), (0, -1, 0), 'leather')


def cabin(c, seat, door=None, frame=None, passenger_card=True):
    """The cabin's body parts and the driver's door's inside: two (triangles, cells, UVs). `seat`: the driver's hips
    (x on the +x side); `door`: the door's skin triangles but its glass, `frame`: its window frame's outward faces
    (the door's lining, `_door_card`; the passenger's card reaches the mirrored skin). `passenger_card` False: none on
    the other side, whose door opens too and is made solid by the engine (Tessen's patrol car, ADR-0116 stage 5b2)."""
    m = Parts()
    _shell(m, c)
    _dash(m, c, seat)
    _wheel(m, c, seat)
    seats = _seat(c, seat)
    m.extend(seats)
    m.extend(seats.mirrored())
    if passenger_card:
        m.extend(_door_card(c, -1, door))
    if c.get('line') is not None:
        lining.opening(m, c, _skin_x(c, door))
    _visors(m, c)
    _pillar_trims(m, c)
    return m.arrays(), _door_card(c, 1, door, frame).arrays()


# The Porsche 930's (`city_vehicle_looks`), for the self-test.
EXAMPLE = {
    'floor': 0.12, 'side': 0.68, 'belt': 0.86, 'sill': 0.29, 'door': (-0.44, 0.67), 'toe': 0.5, 'firewall': 0.78,
    'rear_seat': -0.62, 'parcel': (-1.3, 0.9), 'dash': [(0.68, 0.875), (0.5, 0.875), (0.445, 0.865), (0.432, 0.855), (0.44, 0.6), (0.6, 0.55), (0.78, 0.55)],
    'gauges': 0.8, 'gear': 0.15, 'wheel': (0.74, 0.31, 0.19, 25), 'cushion': 0.21, 'recline': 35,
    'roof_z': [-0.7, -0.4, -0.1, 0.18], 'roof_y': [1.247, 1.295, 1.31, 1.297],
}

if __name__ == '__main__':
    (T, C, U), (D, DC, DU) = cabin(EXAMPLE, (0.3675, 0.33, -0.2665))
    assert T.shape[1:] == (3, 3) and len(C) == len(T) == len(U) and len(D) > 10
    assert (U >= -1e-9).all() and (U <= 1 + 1e-9).all()
    flat = T.reshape(-1, 3)
    assert np.abs(flat[:, 0]).max() < 0.75 and flat[:, 1].min() >= 0.12 - 1e-9 and flat[:, 1].max() < 1.31, (flat.min(0), flat.max(0))
    # The floor faces up, the dashboard's face back to the driver, the headliner down.
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    c = T.mean(1)
    floor = (C == 'carpet') & (np.abs(c[:, 1] - 0.12) < 1e-6)
    assert floor.any() and (n[floor, 1] > 0).all()
    assert (n[C == 'headliner', 1] < 0).all()
    assert (n[C == 'gauge'][:, 2] <= 1e-9).sum() > 30
    # Nothing over the driver's hips but her cushion (under them), up to her chest.
    over = (np.abs(c[:, 0] - 0.3675) < 0.08) & (np.abs(c[:, 2] + 0.2665) < 0.1) & (c[:, 1] > 0.26) & (c[:, 1] < 0.85)
    assert not over.any(), c[over]
    # Her cushion's top faces up, in leather (G-1558: wound down, the renderer drew the carpet through it).
    under = (np.abs(c[:, 0] - 0.3675) < 0.08) & (np.abs(c[:, 2] + 0.2665) < 0.1) & (c[:, 1] > 0.15) & (c[:, 1] < 0.26)
    assert under.any() and (C[under] == 'leather').all() and (n[under, 1] > 0).all(), (C[under], n[under])
    # The close-up's (`detail` 2): more triangles, the seat's room the same, its wheel and gauges rounder.
    (T2, C2, _), _ = cabin({**EXAMPLE, 'detail': 2}, (0.3675, 0.33, -0.2665))
    c2 = T2.mean(1)
    over = (np.abs(c2[:, 0] - 0.3675) < 0.08) & (np.abs(c2[:, 2] + 0.2665) < 0.1) & (c2[:, 1] > 0.26) & (c2[:, 1] < 0.85)
    assert len(T2) > 2 * len(T) and not over.any() and (C2 == 'gauge').sum() == 2 * (C == 'gauge').sum(), (len(T2), c2[over])
    # The navigation screen (4.12), the 930's as its look has it: clear of every gauge (at first its bezel cut the
    # rightmost one's drum, verifier of #1366), its face to the cabin, its bezel round it, nothing else moved; a screen
    # over a gauge stops the bake.
    from city_vehicle_look_table import PORSCHE_CABIN
    nav = PORSCHE_CABIN['nav']
    assert nav_clearance({**EXAMPLE, 'nav': nav}, (0.3675, 0.33, -0.2665)) >= NAV_GAP, nav_clearance({**EXAMPLE, 'nav': nav}, (0.3675, 0.33, -0.2665))
    assert nav_clearance({**EXAMPLE, 'nav': (0.0, 0.72, 0.2, 0.125, 0.42, 0.016)}, (0.3675, 0.33, -0.2665)) < 0
    (T3, C3, _), _ = cabin({**EXAMPLE, 'nav': nav}, (0.3675, 0.33, -0.2665))
    n3 = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0])
    assert (C3 == 'nav').sum() == 2 and (n3[C3 == 'nav', 2] < 0).all() and len(T3) == len(T) + 10
    # Its bezel's back sinks into the dash's face (z 0.432 at 0.855 m to 0.44 at 0.6 m): no slit round it.
    face_z = lambda y: np.interp(y, (0.6, 0.855), (0.44, 0.432))
    assert all(nav[4] + nav[5] >= face_z(y) for y in (nav[1] - nav[3] / 2, nav[1] + nav[3] / 2))
    try:
        cabin({**EXAMPLE, 'nav': (0.0, 0.72, 0.2, 0.125, 0.42, 0.016)}, (0.3675, 0.33, -0.2665))
        raise AssertionError('a screen over a gauge baked')
    except SystemExit:
        pass
    # Lined from a door skin at x 0.74 with a frame face over the belt: the edges reach the skin, the sill faces up,
    # the frame's inside faces in.
    skin = np.array([[(0.74, 0.29, -0.47), (0.74, 0.29, 0.7), (0.74, 0.86, 0.7)], [(0.74, 0.29, -0.47), (0.74, 0.86, 0.7), (0.74, 0.86, -0.47)]])
    frame = np.array([[(0.6, 0.9, -0.4), (0.6, 1.1, 0.0), (0.6, 0.9, 0.4)]])
    _, (D2, DC2, _) = cabin(EXAMPLE, (0.3675, 0.33, -0.2665), skin, frame)
    n2 = np.cross(D2[:, 1] - D2[:, 0], D2[:, 2] - D2[:, 0])
    assert abs(D2.reshape(-1, 3)[:, 0].max() - 0.736) < 1e-6, D2.reshape(-1, 3)[:, 0].max()
    sill = np.abs(D2.mean(1)[:, 1] - 0.85) < 1e-6
    assert sill.sum() == 6 and (n2[sill, 1] > 0).all()
    inside = (np.abs(D2[..., 0] - 0.588) < 1e-6).all(1)
    assert len(D2) == len(D) + 8 + 6 + 1 and inside.sum() == 1 and n2[inside, 0] < 0 and DC2[inside] == 'black'
    print('ok', len(T), 'cabin triangles,', len(D), 'on the door card,', len(D2), 'lined')
