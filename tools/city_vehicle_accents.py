"""Lublin 2077's accents on a look's car (the user's decision of 4.12, "porsche dostaje cyberpunkowe akcenty", ADR-0058):
a restomod, the car's shape and proportions the source's, the accents in its detail and its light, every one in
the skin and the palette of the look's own files (no mesh and no draw call of their own):
- LED strips (`led`): along the sills' foot and the spoiler's trailing edge, a band of a material's triangles split
  off by a plane `depth` in from their lowest along an axis, on a self-lit cell (the close-up's `led`) or swatch;
- the number plates (`plate`): self-lit, Lublin's "LU" and a number drawn in the close-up's cell `plate-lit`
  (`city_vehicle_accent_cells`), each plate's triangles projected on its box;
- the faction's stripe (`livery`): a band along the sides in a faction's colour, the close-up's by a projection of
  the side's paint into a cell whose texels say paint (tinted) or stripe (lit), the near palette version's cut into
  its mesh (`split`) on a swatch the engine tints (`VehicleVariant.livery`), the far version's a patch of colour;
- on the phone's version (`lite`) the stripe, the LEDs and the plates laid over its simplified body as quads of their
  swatches (projected decals), the triangles they take off its headlights' and tyres' shares;
- the dashboard's navigation screen: a part of the built cabin (`nav` of its options, `city_vehicle_cabin`), seen
  from the seat in the close-up only.

Patterns: a texture atlas with an emission channel (the skin's glow twin; a cell per accent, its alpha code the mask
of what shines and what is tinted, ADR-0022) in place of meshes of lights of their own; a discrete LOD per level
(Luebke et al., "Level of Detail for 3D Graphics", 2002), the far version's accents as the mean colour of their cell
(the swatch, as a mipmap's last level would give it) on patches over its boxes; the marching triangles of
`city_vehicle_livery.cut` (one iso-line at a time) for the cuts. Usage: from city_vehicle_looks;
`python3 tools/city_vehicle_accents.py` runs the self-test (not under `-I`: it imports its neighbours in tools/).
"""
import numpy as np
from city_vehicle_atlas import cell_uv
from city_vehicles import far_lod, reduce

EPS = 1e-7
# The far version's patches stand this far (m) off its boxes' faces.
PATCH = 0.005


def split(V, take, axis, level):
    """Triangles V [T, 3, k] (position, unit normal, then any attributes) of `take` split where the position along
    `axis` crosses `level`: its lone corner's triangle and the other side's two, every attribute linear along the
    edges (winding kept, the normals made unit again). Also the source triangle of each."""
    d = V[..., :3] @ np.asarray(axis, float) - level
    d = np.where(np.abs(d) < EPS, EPS, d)
    cross = take & (d.min(1) < 0) & (d.max(1) > 0)
    rows, src = [], []
    for t in range(len(V)):
        if not cross[t]:
            rows.append(V[t])
            src.append(t)
            continue
        above = d[t] > 0
        k = int(np.flatnonzero(above if above.sum() == 1 else ~above)[0])
        i, j = (k + 1) % 3, (k + 2) % 3
        a, b, c = V[t, k], V[t, i], V[t, j]
        p = a + (b - a) * (d[t, k] / (d[t, k] - d[t, i]))
        q = a + (c - a) * (d[t, k] / (d[t, k] - d[t, j]))
        for tri in ((a, p, q), (p, b, c), (p, c, q)):
            rows.append(np.array(tri))
            src.append(t)
    out = np.array(rows)
    out[..., 3:6] /= np.maximum(np.linalg.norm(out[..., 3:6], axis=-1, keepdims=True), 1e-12)
    return out, np.array(src)


def _boxes(spec):
    lo, hi = np.array(spec['box'][0], float), np.array(spec['box'][1], float)
    if not spec.get('mirror'):
        return [(lo, hi)]
    return [(lo, hi), (np.array([-hi[0], lo[1], lo[2]]), np.array([-lo[0], hi[1], hi[2]]))]


def leds(V, names, specs):
    """V [T, 3, k] and its material names with the LED strips split off (see the module's text), and which are them:
    for each spec (and its mirror across x = 0), its material's triangles with their middle in its box, split
    `depth` in from their lowest along `axis`, the part below it."""
    led = np.zeros(len(V), bool)
    for spec in specs:
        axis = np.array(spec['axis'], float)
        for lo, hi in _boxes(spec):
            c = V[..., :3].mean(1)
            take = (names == spec['material']) & np.all((c > lo) & (c < hi), 1) & ~led
            if not take.any():
                raise SystemExit(f"no {spec['material']} for a LED strip in {lo} - {hi}")
            level = float((V[take][..., :3] @ axis).min()) + spec['depth']
            V, src = split(V, take, axis, level)
            names, led, take = names[src], led[src], take[src]
            led |= take & (V[..., :3].mean(1) @ axis < level)
    return V, names, led


def _sides(V, names, spec):
    """The triangles of the stripe's material on the outside of the car's sides: off its middle and facing out (by
    their winding: the engine culls by it)."""
    P = V[..., :3]
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    c = P.mean(1)
    return (names == spec['material']) & (np.abs(c[:, 0]) > spec['min_x']) & (n[:, 0] * np.sign(c[:, 0]) > spec['facing'])


def in_stripe(y, z, spec):
    """Whether points (side on: height y, along z) lie in the stripe: between its band's heights, its ends leaning by
    `slant` (m along per m up)."""
    a, b = spec['band']
    z0, z1 = spec['z']
    shift = spec['slant'] * (y - a)
    return (y > a) & (y < b) & (z > z0 + shift) & (z < z1 + shift)


def stripe_cut(V, names, spec):
    """The palette's versions' stripe cut into their mesh: the band's edges and its ends split along (`split`), the
    pieces within it on the outside of the sides. V, names and which are the stripe."""
    a, b = spec['band']
    k = spec['slant']
    for axis, level in (((0, 1, 0), a), ((0, 1, 0), b), ((0, -k, 1), spec['z'][0] - k * a), ((0, -k, 1), spec['z'][1] - k * a)):
        V, src = split(V, _sides(V, names, spec), axis, level)
        names = names[src]
    c = V[..., :3].mean(1)
    return V, names, _sides(V, names, spec) & in_stripe(c[:, 1], c[:, 2], spec)


def stripe_touched(V, names, spec):
    """The close-up's triangles on the outside of the sides that reach into the stripe's band and run: projected
    whole into the stripe's cell (`stripe_uv`), its edges drawn in the cell, not cut into the mesh."""
    a, b = spec['band']
    z0, z1 = spec['z']
    shifts = sorted((0.0, spec['slant'] * (b - a)))
    y, z = V[..., 1], V[..., 2]
    hit = (y.min(1) < b) & (y.max(1) > a) & (z.min(1) < z1 + shifts[1]) & (z.max(1) > z0 + shifts[0])
    return _sides(V, names, spec) & hit


def stripe_uv(P, spec, cell):
    """UVs [T, 3, 2] of triangles P [T, 3, 3] in the stripe's cell: the side seen along x, z across its `window`'s
    length, y down its height (glTF's v down)."""
    (za, zb), (ya, yb) = spec['window']
    flat = P.reshape(-1, 3)
    if flat[:, 1].min() < ya or flat[:, 1].max() > yb or flat[:, 2].min() < za or flat[:, 2].max() > zb:
        raise SystemExit(f"the stripe's triangles reach out of its window {spec['window']}")
    u = (P[..., 2] - za) / (zb - za)
    v = (yb - P[..., 1]) / (yb - ya)
    return cell_uv(np.stack([u, v], -1), cell)


def plate_uv(P, names, plate, cell):
    """UVs [T, 3, 2] of the number plates' triangles (`names == plate`) in the drawn plate's cell: each plate (front,
    back) projected on its box as one reads it from before it (the file's +x the game's left: from behind its right
    is -x)."""
    out = np.zeros(P.shape[:2] + (2,))
    sel = names == plate
    for front in (True, False):
        s = sel & ((P[..., 2].mean(1) > 0) == front)
        if not s.any():
            continue
        v = P[s].reshape(-1, 3)
        lo, hi = v.min(0), v.max(0)
        u = (P[s][..., 0] - lo[0]) / (hi[0] - lo[0])
        out[s] = np.stack([u if front else 1 - u, (hi[1] - P[s][..., 1]) / (hi[1] - lo[1])], -1)
    return cell_uv(out, cell)[sel]


def _quad(a, b, c, d, want):
    """A quad as two triangles wound to face along `want`."""
    T = np.array([[a, b, c], [a, c, d]], float)
    n = np.cross(T[0, 1] - T[0, 0], T[0, 2] - T[0, 0])
    return T[:, ::-1] if n @ np.asarray(want, float) < 0 else T


def close_up(P, N, UV, names, opts):
    """The close-up's body (triangles, normals, skin UVs, material names) with the look's accents (`accents`): the
    LED strips split off on the `led` cell, the plates on `plate-lit`, the side's paint the stripe reaches on
    `livery`; the materials as they were (the door's cut and the roles go by them)."""
    acc, cells = opts['accents'], opts['cells']
    V, names, led = leds(np.concatenate([P, N, UV], -1), names, acc['led'])
    V[led, :, 6:8] = cell_uv(np.full((int(led.sum()), 3, 2), 0.5), cells['led'][0])
    V[names == acc['plate'], :, 6:8] = plate_uv(V[..., :3], names, acc['plate'], cells['plate-lit'][0])
    touched = stripe_touched(V, names, acc['livery'])
    V[touched, :, 6:8] = stripe_uv(V[touched][..., :3], acc['livery'], cells['livery'][0])
    print(f"  accents: {int(led.sum())} LED triangles, {int((names == acc['plate']).sum())} plate, {int(touched.sum())} under the stripe")
    return V[..., :3], V[..., 3:6], V[..., 6:8], names


def palette(P, N, UV, names, roles, opts):
    """The palette's versions' body (triangles and their roles `roles`) with the look's accents on their swatches
    (`accents`' `roles`): the LED strips split off, the plates lit and the stripe cut in, as (triangles, roles). The
    near and far versions are made from it; the phone's from the body as it was, its accents laid over it (`lite`)."""
    acc = opts['accents']
    plain = np.array(roles, object)
    plain[names == acc['plate']] = acc['roles']['plate']
    # Each triangle's role and whether it is a LED carried through the cuts as attributes (the same at its three
    # corners, so they stay as they are along its edges).
    col = lambda a: np.repeat(np.asarray(a, float)[:, None, None], 3, 1)
    V, names, led = leds(np.concatenate([P, N, UV, col(np.arange(len(P)))], -1), names, acc['led'])
    out = plain[np.round(V[:, 0, 8]).astype(int)]
    out[led] = acc['roles']['led']
    V2, _, stripe = stripe_cut(np.concatenate([V[..., :8], col(np.arange(len(V)))], -1), names, acc['livery'])
    cut = out[np.round(V2[:, 0, 8]).astype(int)]
    cut[stripe] = acc['roles']['livery']
    print(f"  accents: {int(led.sum())} LED triangles, {int((names == acc['plate']).sum())} plate, {int(stripe.sum())} stripe")
    return V2[..., :3], list(cut)


def versions(acc, simplify, striped=None):
    """The near, phone's and far versions' makers for `city_vehicles.lods`. `simplify(P, roles, target, spare)`: the
    look's phone's simplification (`city_vehicle_looks._lite`), `spare` the triangles its body leaves. Without
    accents those as they were; with them the near and far versions out of `striped` (`palette`'s, with the wheels),
    the phone's accents laid over its body (`lite`), the far version's patches over its boxes (`far`)."""
    if not acc:
        return None, (lambda P, R, t, _reduce: simplify(P, R, t)), far_lod
    return ((lambda _P, _R, t: reduce(*striped, t)), (lambda P, R, t, _reduce: lite(P, R, t, simplify, acc, striped)),
            (lambda _P, _R: far(*striped, acc['roles'])))


def lite(P, roles, target, simplify, acc, striped):
    """The phone's version: its body simplified as it was, then the accents laid over it (`decal`, `_overlays`), the
    triangles they take spared by the simplification (`spare`), until all fit the budget. Cut into its mesh (or
    split off it) they cost more and left holes: at 350 triangles a band of the stripe's own role kept 3 of them,
    and cut into the simplified mesh it took some 150 (its side's triangles span it whole); with the LEDs split off
    the simplification kept the cuts' edges as borders: 187 rays through the body where the near version stops them
    (of 1508), 139 on main, 141 so."""
    spec, role = acc['livery'], acc['roles']['livery']
    spare = 0
    for _ in range(8):
        Q, R = simplify(P, roles, target, spare)
        D = decal(Q, R, spec, span=0.8)
        O, orl = _overlays(Q, R, striped, acc)
        print(f'  phone: body {len(Q)}, stripe {len(D)}, LEDs and plates {len(O)} (spared {spare})')
        if len(Q) + len(D) + len(O) <= target:
            return np.concatenate([Q, D, O]), list(R) + [role] * len(D) + orl
        spare += len(Q) + len(D) + len(O) - target
    raise SystemExit("the accents do not fit the phone's budget")


def _overlays(P, roles, striped, acc):
    """The LEDs and the plates over a simplified body P [T, 3, 3], as (triangles, roles), where the near version
    (`striped`) has them: the sills' a decal over its sides' paint (`decal`, a quad or two a side) as high as the
    near version's, the spoiler's and the plates' a quad each off the body's ends (`_end`)."""
    S, sroles = striped
    S = np.asarray(S)[..., :3]
    sroles = np.array(sroles)
    c = S.mean(1)
    led, plate = sroles == acc['roles']['led'], sroles == acc['roles']['plate']
    sill = S[led & (c[:, 1] < 0.5)].reshape(-1, 3)
    lo, hi = sill.min(0), sill.max(0)
    # From the simplified rocker's foot (some 5 cm over the near version's: rays as low pass under it).
    foot = _foot(P, roles, lo[1], np.linspace(lo[2], hi[2], 9))
    out = [decal(P, roles, {'band': (foot, foot + hi[1] - lo[1]), 'z': (lo[2], hi[2]), 'slant': 0.0, 'min_x': 0.5}, span=0.8)]
    out_roles = [acc['roles']['led']] * len(out[0])
    for sel, role, front in ((led & (c[:, 1] >= 0.5), 'led', False), (plate & (c[:, 2] > 0), 'plate', True), (plate & (c[:, 2] < 0), 'plate', False)):
        if sel.any():
            out.append(_end(P, S[sel].reshape(-1, 3), front))
            out_roles += [acc['roles'][role]] * 2
    return np.concatenate(out), out_roles


def _end(P, v, front):
    """A quad over the box of points `v` facing the car's front (+z) or back, `PATCH` off the body P [T, 3, 3] there
    or off the points, whichever stands further out."""
    a, b = v.min(0), v.max(0)
    s = 1.0 if front else -1.0
    at, t = _hits(P, np.array([[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 4.0 * s]]), np.array([0.0, 0.0, -s]))
    z = s * (max(s * (b[2] if front else a[2]), 4.0 - t[0] if at[0] >= 0 else -np.inf) + PATCH)
    return _quad((a[0], a[1], z), (b[0], a[1], z), (b[0], b[1], z), (a[0], b[1], z), (0, 0, s))


def _foot(P, roles, low, zs, step=0.01, reach=0.12):
    """The median height over stations `zs` on both sides of a body P [T, 3, 3] where a ray across the car first
    meets its sides' paint, from `low` up by `step` (no higher than `reach` over it; `low` without any)."""
    found = []
    for s in (1, -1):
        for z in zs:
            for y in np.arange(low, low + reach, step):
                at, t = _hits(P, np.array([[2.0 * s, y, z]]), np.array([-s, 0.0, 0.0]))
                if at[0] >= 0 and roles[at[0]] == 'paint' and 2.0 - t[0] > 0.5:
                    found.append(y)
                    break
    return float(np.median(found)) if found else low

def _hits(P, origins, direction):
    """The first triangle of P [T, 3, 3] each ray from `origins` [n, 3] along `direction` meets, and how far (-1 and
    inf for none; Möller and Trumbore 1997, both faces)."""
    e1, e2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]
    h = np.cross(direction, e2)
    a = np.einsum('ij,ij->i', e1, h)
    ok = np.abs(a) > 1e-12
    f = np.where(ok, 1 / np.where(ok, a, 1), 0)
    best, at = np.full(len(origins), np.inf), np.full(len(origins), -1)
    for i, o in enumerate(origins):
        s = o - P[:, 0]
        u = f * np.einsum('ij,ij->i', s, h)
        q = np.cross(s, e1)
        v = f * (q @ direction)
        t = f * np.einsum('ij,ij->i', e2, q)
        hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6)
        if hit.any():
            k = int(np.argmin(np.where(hit, t, np.inf)))
            best[i], at[i] = t[k], k
    return at, best


def decal(P, roles, spec, step=0.05, span=0.4):
    """The stripe laid over the sides of a simplified body P [T, 3, 3] (roles `roles`) as a strip of quads off its
    surface (a projected decal): stations every `step` along the stripe, each its band's foot and top found by a ray
    across the car (its ends leaning by `slant`), the runs of stations whose rays meet the paint (the arches' tyres
    break them), each run in even quads of `span` at most, set `PATCH` off the surface's furthest bulge between their
    corners (one offset a run, so its quads meet: the side never shows through). Its triangles, facing out."""
    a, b = spec['band']
    z0, z1 = spec['z']
    lean = spec['slant'] * (b - a)
    paint = np.array([r == 'paint' for r in roles])
    out = []
    for s in (1, -1):
        zs = np.linspace(z0, z1, int(np.ceil((z1 - z0) / step)) + 1)
        across = lambda y, dz: np.stack([np.full_like(zs, 2.0 * s), np.full_like(zs, y), zs + dz], 1)
        foot, tf = _hits(P, across(a, 0.0), np.array([-s, 0.0, 0.0]))
        top, tt = _hits(P, across(b, lean), np.array([-s, 0.0, 0.0]))
        good = (foot >= 0) & (top >= 0) & paint[foot] & paint[top] & (np.minimum(2.0 - tf, 2.0 - tt) > spec['min_x'])
        xf, xt = 2.0 - tf, 2.0 - tt
        edges = np.flatnonzero(np.diff(np.concatenate([[0], good.astype(int), [0]])))
        for first, end in zip(edges[::2], edges[1::2]):
            if end - first < 2:
                continue
            run = np.arange(first, end)
            keep = run[np.round(np.linspace(0, len(run) - 1, int(np.ceil((zs[end - 1] - zs[first]) / span)) + 1)).astype(int)]
            bulge = max(float(np.max(x[run] - np.interp(zs[run], zs[keep], x[keep]))) for x in (xf, xt))
            off = PATCH + max(bulge, 0.0)
            for i, j in zip(keep[:-1], keep[1:]):
                out.append(_quad((s * (xf[i] + off), a, zs[i]), (s * (xf[j] + off), a, zs[j]), (s * (xt[j] + off), b, zs[j] + lean),
                                 (s * (xt[i] + off), b, zs[i] + lean), (s, 0, 0)))
    return np.concatenate(out) if out else np.zeros((0, 3, 3))


def far(P, roles, accents):
    """The far version (`city_vehicles.far_lod`) with the accents as patches of their swatch on its boxes' faces: the
    stripe on each slice's sides, the sills' LEDs on the skirt's, the spoiler's LED and the plates on its ends. Each
    patch spans its accent's triangles of the near version (`roles` there: the accents' swatches) seen from that
    face."""
    F, R = far_lod(P, roles)
    roles = np.array(roles)
    c = P.mean(1)
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    slices = []
    edges = np.linspace(lo[2], hi[2], (3 if hi[2] - lo[2] < 6.5 else 5) + 1)
    for z0, z1 in zip(edges[:-1], edges[1:]):
        sel = (c[:, 2] >= z0) & (c[:, 2] <= z1)
        slices.append((z0, z1, float(np.percentile(np.abs(P[sel][:, :, 0].reshape(-1)), 97))))
    out, out_roles = [F], list(R)

    def patch(sel, role, faces):
        if not sel.any():
            return
        v = P[sel].reshape(-1, 3)
        a, b = v.min(0), v.max(0)
        for T in faces(a, b):
            out.append(T)
            out_roles.extend([role] * len(T))

    stripe, led, plate = (roles == accents['livery']), (roles == accents['led']), (roles == accents['plate'])
    skirt = (hi[0] - lo[0]) * 0.86 / 2 + PATCH
    for s in (1, -1):
        side = np.sign(c[:, 0]) == s
        for z0, z1, half in slices:
            x = s * (half + PATCH)
            patch(stripe & side & (c[:, 2] >= z0) & (c[:, 2] <= z1), accents['livery'],
                  lambda a, b, x=x, s=s: [_quad((x, a[1], a[2]), (x, a[1], b[2]), (x, b[1], b[2]), (x, b[1], a[2]), (s, 0, 0))])
        patch(led & side & (c[:, 1] < 0.5), accents['led'],
              lambda a, b, s=s: [_quad((s * skirt, a[1], a[2]), (s * skirt, a[1], b[2]), (s * skirt, b[1], b[2]), (s * skirt, b[1], a[2]), (s, 0, 0))])
    for front in (True, False):
        z, want = (hi[2] + PATCH, (0, 0, 1)) if front else (lo[2] - PATCH, (0, 0, -1))
        end = (c[:, 2] > 0) == front
        face = lambda a, b, z=z, want=want: [_quad((a[0], a[1], z), (b[0], a[1], z), (b[0], b[1], z), (a[0], b[1], z), want)]
        patch(plate & end, accents['plate'], face)
        patch(led & end & (c[:, 1] >= 0.5), accents['led'], face)
    return np.concatenate(out).astype(np.float64), out_roles


if __name__ == '__main__':
    # A unit square in two triangles (positions, normals +z, UVs) split at x = 0.25: the pieces cover it, their
    # winding the same, the UVs along.
    sq = np.array([[(0, 0, 0), (1, 0, 0), (1, 1, 0)], [(0, 0, 0), (1, 1, 0), (0, 1, 0)]], float)
    V = np.concatenate([sq, np.broadcast_to([0, 0, 1.0], sq.shape), sq[..., :2]], -1)
    V2, src = split(V, np.ones(2, bool), (1, 0, 0), 0.25)
    area = lambda T: 0.5 * np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    assert len(V2) == 6 and np.allclose(area(V2[..., :3])[:, 2].sum(), 1) and (area(V2[..., :3])[:, 2] > 0).all()
    assert np.allclose(V2[..., 6], V2[..., 0]) and set(src.tolist()) == {0, 1}
    assert ((V2[..., 0] <= 0.25 + 1e-9).all(1) | (V2[..., 0] >= 0.25 - 1e-9).all(1)).all()
    spec = {'band': (0.3, 0.4), 'z': (-1.0, 1.0), 'slant': 0.5}
    assert in_stripe(np.array([0.35, 0.35, 0.45]), np.array([0.0, 1.03, 0.0]), spec).tolist() == [True, False, False]
    assert in_stripe(np.array([0.39]), np.array([1.04]), spec).tolist() == [True]
    q = _quad((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, -1))
    assert np.cross(q[0, 1] - q[0, 0], q[0, 2] - q[0, 0])[2] < 0
    print('ok')
