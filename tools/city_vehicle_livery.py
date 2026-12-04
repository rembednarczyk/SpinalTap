"""Lublin's trolleybus (`veh-trolleybus` of tools/city_vehicles.py) on Yo.Ri's "City Bus - rigged | РоАЗ-5236"
(CC-BY 4.0, the user's pack of 4.12) in the livery of MPK Lublin, after the user's photo
(docs/world/koncepty/pojazdy/mpk-lublin-trolejbus-barwy.jpg): a red roof and a red band over the windows,
the windows' band black, its panes (`spans`) a shade lighter than their pillars (the palette's sky-tinted
glass, as glued glazing on the photo's Solaris), the doors' leaves from the floor, the windscreen in a black
frame, a thin red line under the windows, a white band, a green skirt with a white arc on the front door's lower
panel; round wheels of a 275/70 R22.5 in the arches (`city_vehicle_wheel`). No lettering, numbers or crest
(somebody else's branding, ADR-0058).

Pattern: a palette swap by role masks (ADR-0022), not a texture: the livery is roles of the kit's palette the
engine tints (`TROLLEY_LIVERY`: `wall` red, `paint` white, `wall-dark` green; `dark` black, `glass-blue` glass).
The model is low-poly (843 triangles of body, a side panel one triangle from skirt to roof), so a role per
source triangle could not draw a band. Each band's edge is cut into the mesh first, as the zero set of a
field over the surface (y - level for a band, the arc's offset curves for the arc): a triangle the set
crosses is split along it, the crossing points interpolated along its edges (marching triangles, one
iso-line at a time). Every band edge is then an edge of the mesh, and the quadric simplification
(`city_qem`, swatch seams kept) keeps it straight at the near and the phone's budget. Where the source
texture is dark below the windows (the doors' glass, the arches) the cut pieces keep it dark, by the mean
texel of each piece (the UVs are carried through the cuts); the front door's lower panel is painted, as on
the photo.

Differences from the pattern: no texture or trim sheet at all (the kit's palette has three tinted swatches,
and the close-ups' skin, `city_vehicle_skin`, is one per fleet: the sports car's); the band heights are
measured off this model (its window line at 1.47 m), not read from a livery sheet.
"""
import numpy as np
from city_kit_gltf import scene_triangles
from city_qem import qem_simplify
from city_props import material_image
from city_street import box_tris
from city_vehicle_roles import _parts
from city_vehicle_wheel import LITE, NEAR, RADIUS, SEGMENTS, axles, wheel

# The cabin's interior behind the dark glass, its shadow plane and the mirrors: the mirrors' arms reach
# 0.28 m out of the 2.54 m body, past the sim's 2.55 m box the renderer fits the model to.
SKIP = {'Roaz5236_Interior', 'Roaz5236_IntDoors', 'RoAZ_5236_Shadow', 'Mirrors'}
BODY = 'RoAZ_5236'
WHEEL = 'BusWheel'

# The livery's bands over the ground (m, the model as it comes: 3.03 m to the roof, the windows from 1.47 m),
# low to high, each up to its top: the photo's proportions on this body's window line.
BANDS = [(0.0, 'wall-dark'), (1.12, 'paint'), (1.42, 'wall'), (1.47, 'dark'), (2.62, 'wall')]
# The white arc on the front door's lower panel: from low at the front corner up to the white band before
# the front wheel, 7 cm wide (along the length: metres behind the front).
ARC = {'from': (0.12, 0.5), 'to': (1.55, 1.12), 'half': 0.035}
# The front door, metres behind the front: its lower panel is painted (the photo), the other doors stay glass.
FRONT_DOOR = (0.35, 1.2)
# Cuts across the length along the arc (its curve follows them).
ARC_STEP = 0.06
# A texel this dark below the windows is an arch's inside.
DARK = 0.22

# The glazing (4.12, after review): panes between pillars, the doors' leaves, the windscreen in a frame, measured
# off the model's texture (metres along it, the front at +6.12, the door side x < 0). The texture's panes are one
# black run along each side (its pillars a pixel or two), so the pillars are laid out: the doors' frames, the
# driver's partition on the other side, and between them panes of at most PANE, as on a 12 m city bus
# (pillars every 1.2-1.5 m). Pillars and frames are black (`PILLAR`), as on the photo, and the glass (`GLASS`) the
# palette's sky-tinted glass, a shade lighter, so the panes still read one by one in the black band.
DOORS = [(-4.56, -3.75), (-1.70, -0.27), (1.44, 2.91), (4.98, 5.73)]
DOOR_SIDE = -1
PARTITION = (3.6, 3.9)
GLAZING = (-5.85, 5.75)
PANE = 1.45
POST = 0.1
# A double door's leaves split down the middle by their frames (aluminium), a door this wide or wider.
LEAF = 0.06
DOUBLE = 1.1
PILLAR = 'dark'
GLASS = 'glass-blue'
LEAF_FRAME = 'trim-light'
# The windscreen: from 1.55 m (the texture's) to the red band, inside a frame this wide at its sides.
SCREEN = 1.55
SCREEN_HALF = 1.17
# A piece this far out across is on a side (1.25-1.27 m), not an arch's back wall (0.86 m).
SIDE = 1.0
# The wheels' arches (the model's, round its axles); the wheels in them at a 275/70 R22.5's size, their outer
# face this far inside the body's side (1.25 m): in the arch, not out past the side.
WHEEL_INSET = 0.03


def spans(side):
    """The panes of a side along it, [(z0, z1, role)]: glass, a door's leaf ('door') and its frames."""
    fixed = [(z0 - POST, z1 + POST) for z0, z1 in DOORS] if side == DOOR_SIDE else [PARTITION]
    out, at = [], GLAZING[0]
    for a, b in sorted(fixed) + [(GLAZING[1], GLAZING[1])]:
        length = a - at
        if length > 0.25:
            n = int(np.ceil((length + POST) / (PANE + POST)))
            w = (length - (n - 1) * POST) / n
            out += [(at + k * (w + POST), at + k * (w + POST) + w, 'glass') for k in range(n)]
        at = b
    if side == DOOR_SIDE:
        for z0, z1 in DOORS:
            mid = (z0 + z1) / 2
            if z1 - z0 >= DOUBLE:
                out += [(z0, mid - LEAF / 2, 'door'), (mid - LEAF / 2, mid + LEAF / 2, 'leaf'), (mid + LEAF / 2, z1, 'door')]
            else:
                out.append((z0, z1, 'door'))
    return sorted(out)


def span_at(side, z):
    """The pane's role at `z` along a side: 'glass', 'door', 'leaf' or None (a pillar)."""
    return next((r for z0, z1, r in spans(side) if z0 <= z <= z1), None)


def cut(P, UV, f, region=None):
    """Triangles P [T,3,3] (UVs [T,3,2]) split along the zero set of `f` (points [n,3] -> values [n]):
    a crossed triangle becomes its lone corner's triangle and the other side's quad (two), the crossing
    points linear along its edges; winding kept. With `region` (triangles -> bool), only those it takes."""
    d = f(P.reshape(-1, 3)).reshape(-1, 3)
    d = np.where(np.abs(d) < 1e-7, 0.0, d)
    take = np.ones(len(P), bool) if region is None else region(P)
    outP, outU = [], []
    for t in range(len(P)):
        s = np.sign(d[t])
        if not take[t] or (s >= 0).all() or (s <= 0).all():
            outP.append(P[t])
            outU.append(UV[t])
            continue
        # The corner alone on its side (the others on the other side or on the set), rotated to the front.
        k = next(i for i in range(3) if s[i] != 0 and s[(i + 1) % 3] != s[i] and s[(i + 2) % 3] != s[i])
        a, b, c = k, (k + 1) % 3, (k + 2) % 3

        def at(i, j):
            w = d[t, i] / (d[t, i] - d[t, j])
            return P[t, i] + w * (P[t, j] - P[t, i]), UV[t, i] + w * (UV[t, j] - UV[t, i])
        if s[b] == 0 or s[c] == 0:
            # One corner on the set: two triangles.
            on, off = (b, c) if s[b] == 0 else (c, b)
            p, u = at(a, off)
            tris = [(P[t, a], P[t, b], p) if on == b else (P[t, a], p, P[t, c]), (p, P[t, b], P[t, c])]
            uvs = [(UV[t, a], UV[t, b], u) if on == b else (UV[t, a], u, UV[t, c]), (u, UV[t, b], UV[t, c])]
        else:
            pb, ub = at(a, b)
            pc, uc = at(a, c)
            tris = [(P[t, a], pb, pc), (pb, P[t, b], P[t, c]), (pb, P[t, c], pc)]
            uvs = [(UV[t, a], ub, uc), (ub, UV[t, b], UV[t, c]), (ub, UV[t, c], uc)]
        outP += [np.array(x) for x in tris]
        outU += [np.array(x) for x in uvs]
    return np.array(outP), np.array(outU)


def arc_y(back):
    """The arc's height over the ground at `back` metres behind the front: a quarter ellipse rising from its
    start to the white band, steep at first and flattening as it meets it."""
    (b0, y0), (b1, y1) = ARC['from'], ARC['to']
    u = np.clip((back - b0) / (b1 - b0), 0, 1)
    return y0 + (y1 - y0) * np.sqrt(1 - (1 - u) ** 2)


def source(path):
    """The model in its rig's rest pose, front to +z, on the ground, centred: triangles, UVs, material names
    and the materials' images, the mirrors' arms left out (with their material)."""
    P, _, mat, uv, j, blob = scene_triangles(path, skins=True)
    names = [m.get('name', '') for m in j['materials']]
    keep = np.array([names[m] not in SKIP for m in mat])
    P, mat, uv = P[keep], mat[keep], uv[keep]
    # Body parts out past its sides: the mirrors' arms.
    body = np.array([names[m] == BODY for m in mat])
    _, part = _parts(P[body])
    wide = {p for p in set(part) if np.abs(P[body][part == p][:, :, 0]).max() > 1.3}
    drop = np.zeros(len(P), bool)
    drop[np.flatnonzero(body)[np.isin(part, list(wide))]] = True
    P, mat, uv = P[~drop], mat[~drop], uv[~drop]
    # Front to +z (the rig's front is -z): turned half round about y; on the ground, centred.
    P = P * np.array([-1, 1, -1])
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    P = P - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])
    images = {mi: material_image(j, blob, j['materials'][mi], '', 'base') for mi in set(mat.tolist())}
    return P, uv, [names[m] for m in mat], [images[m] for m in mat]


# Barycentric samples over a triangle: a grid of 28 points.
GRID = np.array([(i / 6, j / 6, 1 - (i + j) / 6) for i in range(7) for j in range(7 - i)])


def texels(img, uv):
    """The texels under a piece (28 points over it), RGB [28, 3]."""
    if img is None or np.isnan(uv).any():
        return np.full((len(GRID), 3), 0.5)
    pts = GRID @ uv
    h, w = img.shape[:2]
    return img[np.clip(((pts[:, 1] % 1) * h).astype(int), 0, h - 1), np.clip(((pts[:, 0] % 1) * w).astype(int), 0, w - 1)]


def band(y):
    return next(r for top, r in reversed(BANDS) if y >= top)


def body_roles(P, UV, imgs, front):
    """The livery's role of each cut piece of the body (front: the body's front end, z)."""
    c = P.mean(1)
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    out = []
    for t in range(len(P)):
        y, back = c[t, 1], front - c[t, 2]
        role = band(y)
        glazed = BANDS[3][0] <= y < BANDS[4][0]
        side = abs(n[t, 0]) > 0.6 and abs(c[t, 0]) > SIDE
        pane = span_at(int(np.sign(c[t, 0])), c[t, 2]) if side else None
        if side and glazed:
            role = PILLAR if pane is None else LEAF_FRAME if pane == 'leaf' else GLASS
        elif side and pane in ('door', 'leaf') and y < BANDS[3][0] and not FRONT_DOOR[0] <= back <= FRONT_DOOR[1]:
            # A door's leaves down to the floor; the front door's lower panel wears the livery (the photo).
            role = LEAF_FRAME if pane == 'leaf' else GLASS
        elif n[t, 2] > 0.6 and back < 0.6 and glazed:
            role = GLASS if y >= SCREEN and abs(c[t, 0]) < SCREEN_HALF else PILLAR
        elif y < BANDS[3][0]:
            if not side and (texels(imgs[t], UV[t]).max(1) < DARK).mean() > 0.5 and abs(n[t, 2]) < 0.6:
                # The arches' insides, their back walls and the floor's underside.
                role = 'dark'
            elif side and ARC['from'][0] <= back <= ARC['to'][0] and abs(c[t, 1] - arc_y(back)) < ARC['half']:
                role = 'paint'
        if n[t, 1] < -0.5:
            role = 'dark'
        out.append(role)
    return out


def lamps(back):
    """The rear's lamp clusters (the texture's columns of round lamps, 0.95-1.45 m at its corners), as thin
    plates on its face: taillight. The headlights are the model's own parts."""
    out = np.concatenate([box_tris(sx * 1.08, 0.95, back - 0.004, 0.14, 0.5, 0.012) for sx in (-1, 1)])
    return out, ['taillight'] * len(out)


def plain_roles(P):
    """The livery by height alone: green, white, the black windows, red; no doors, arc, thin red line or dark
    underside (the phone's version)."""
    return [band(y) if y >= BANDS[3][0] or y < BANDS[1][0] else 'paint' for y in P.mean(1)[:, 1]]


def _split(roles):
    """Masks of the wheels, the lamps and the body."""
    roles = np.array(roles)
    wheels = np.isin(roles, ['tyre', 'metal'])
    lamp = np.isin(roles, ['headlight', 'taillight'])
    return roles, wheels, lamp, ~wheels & ~lamp


def near(P, roles, target):
    """The near version: the wheels as built (round, `city_vehicle_wheel`), the lamps on a tenth of the budget,
    the body simplified with its seams kept (bands, panes, pillars, doors: a blurred colour is worse than a few
    triangles over) into the rest."""
    roles, wheels, lamp, body = _split(roles)
    L, LR = qem_simplify(P[lamp], list(roles[lamp]), target // 10)
    S, SR = qem_simplify(P[body], list(roles[body]), target - len(L) - int(wheels.sum()), seams=True)
    return np.concatenate([S, L, P[wheels]]), [*SR, *LR, *map(str, roles[wheels])]


def lite(P, roles, target):
    """The phone's version, of the body cut by its bands alone (`trolleybus(path, panes=False)`): the wheels
    spun again as discs (`LITE`), the lamps on a tenth of the budget, the body's bands by height alone
    (`plain_roles`) simplified with their seams kept into the rest. With the doors, panes, the arc and the thin
    line the seams would hold the body over the phone's budget (650 triangles in all; the panes' cuts alone 460
    for the body); without, the bands come out straight at some 250. A looser error bound would fit more easily
    but flattens the roof onto the windows (2.64 m instead of 3.05 m)."""
    roles, wheels, lamp, body = _split(roles)
    spun = [wheel(side, centre, outer, LITE, SEGMENTS['lite'], radius) for side, centre, outer, radius in axles(P, roles)]
    L, LR = qem_simplify(P[lamp], list(roles[lamp]), target // 10)
    taken = len(L) + sum(len(t) for t, _ in spun)
    S, SR = qem_simplify(P[body], plain_roles(P[body]), target - taken, seams=True)
    return np.concatenate([S, L, *[t for t, _ in spun]]), [*SR, *LR, *[r for _, rs in spun for r in rs]]


def far(P, roles):
    """The far version: the livery's bands as boxes the body's width and length (the bus is a box from
    afar), the wheels' dark skirt under them, the lamps front and back. Some 100 triangles."""
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    roles = np.array(roles)
    w, length, cz = hi[0] - lo[0], hi[2] - lo[2], (lo[2] + hi[2]) / 2
    # The body's underside over the ground (the wheels aside).
    skirt = float(np.percentile(P[~np.isin(roles, ['tyre', 'metal'])][:, :, 1], 1))
    tops = [top for top, _ in BANDS[1:]] + [hi[1]]
    out, out_roles = [], []

    def add(tris, role):
        out.append(tris)
        out_roles.extend([role] * len(tris))
    for (y0, role), y1 in zip(BANDS, tops):
        y0 = max(y0, skirt)
        add(box_tris(0, y0, cz, w, y1 - y0, length), role)
    add(box_tris(0, 0, cz, w * 0.9, skirt, length * 0.86), 'tyre')
    for role, z in (('headlight', hi[2] + 0.01), ('taillight', lo[2] - 0.01)):
        sel = roles == role
        y = float(P[sel][:, :, 1].mean())
        x = float(np.abs(P[sel][:, :, 0]).mean())
        for sx in (-1, 1):
            add(box_tris(sx * x, y - 0.06, z, 0.3, 0.12, 0.04), role)
    return np.concatenate(out).astype(np.float64), out_roles


def trolleybus(path, panes=True):
    """The trolleybus's triangles (front +z, on the ground, centred) and their roles; without `panes`, its body
    cut by the bands alone (the phone's version, `lite`)."""
    P, UV, names, imgs = source(path)
    flat = P.reshape(-1, 3)
    front, back = flat[:, 2].max(), flat[:, 2].min()
    body = np.array([n == BODY for n in names])
    B, BU = P[body], UV[body]
    B_img = [i for i, k in zip(imgs, body) if k]
    # The headlights: the body's two small parts low at the front.
    _, part = _parts(B)
    sizes = {p: (part == p).sum() for p in set(part)}
    main = max(sizes, key=sizes.get)
    head = part != main
    roles_head = ['headlight'] * int(head.sum())
    H, B, BU = B[head], B[~head], BU[~head]
    B_img = [i for i, k in zip(B_img, ~head) if k]
    # Cut: the bands, the length (finer along the arc), the arc's two edges.
    levels = [top for top, _ in BANDS[1:]]
    zs = sorted(set(np.round(np.concatenate([front - np.arange(ARC['from'][0], ARC['to'][0] + ARC_STEP, ARC_STEP), front - np.array(FRONT_DOOR)]), 4)))

    def on_side(s):
        def region(Q):
            c, n = Q.mean(1), np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0])
            return (np.abs(n[:, 0]) > 0.6 * np.linalg.norm(n, axis=1)) & (np.sign(c[:, 0]) == s) & (np.abs(c[:, 0]) > SIDE)
        return region

    def on_front(Q):
        c, n = Q.mean(1), np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0])
        return (n[:, 2] > 0.6 * np.linalg.norm(n, axis=1)) & (front - c[:, 2] < 0.6) & (c[:, 1] > BANDS[3][0])

    def low_front(Q):
        """Pieces under the windows by the front door and the arc: the only ones cut along the length."""
        return (Q[:, :, 1].min(1) < BANDS[2][0]) & (front - Q[:, :, 2].min(1) > min(ARC['from'][0], FRONT_DOOR[0]) - 0.01) & (front - Q[:, :, 2].max(1) < max(ARC['to'][0], FRONT_DOOR[1]) + 0.01)
    fields = [(lambda p, y=y: p[:, 1] - y, None) for y in levels] + [(lambda p, z=z: p[:, 2] - z, low_front) for z in zs]
    for side in (-1, 1):
        fields.append((lambda p, s=side: np.where((front - p[:, 2] >= ARC['from'][0]) & (front - p[:, 2] <= ARC['to'][0]), p[:, 1] - arc_y(front - p[:, 2]) - s * ARC['half'], 1.0), low_front))
        # The panes' and doors' edges along the side, the whole height (a door's down to the floor).
        edges = sorted({round(z, 4) for z0, z1, _ in spans(side) for z in (z0, z1)})
        fields += [(lambda p, z=z: p[:, 2] - z, on_side(side)) for z in edges] if panes else []
    # The windscreen's frame: its bottom and its sides.
    fields += [(lambda p: p[:, 1] - SCREEN, on_front)] + [(lambda p, x=x: p[:, 0] - x, on_front) for x in (-SCREEN_HALF, SCREEN_HALF)] if panes else []
    B_P, B_U = B, BU
    tri_img = np.arange(len(B))
    for f, region in fields:
        # The source image of each piece follows it through the cut: carried as a third UV coordinate.
        X = np.concatenate([B_U, np.repeat(tri_img[:, None, None], 3, 1).astype(np.float64)], -1)
        B_P, X = cut(B_P, X, f, region)
        B_U, tri_img = X[:, :, :2], np.rint(X[:, 0, 2]).astype(int)
    roles = body_roles(B_P, B_U, [B_img[i] for i in tri_img], front)
    # The wheels: the model's outer four at their axles (the rear's inner twins hidden behind them), spun round
    # at a 275/70 R22.5's size (the model's are 1.15 m across) on the ground, their outer face inside the side.
    W = P[np.array([n == WHEEL for n in names])]
    _, wpart = _parts(W)
    side_x = float(np.abs(B[(B[:, :, 1].max(1) < 1.2) & (B[:, :, 1].min(1) > 0.3)][:, :, 0]).max())
    spun = []
    for p in sorted(set(wpart)):
        Q = W[wpart == p].reshape(-1, 3)
        if np.abs(Q[:, 0]).max() >= 1.0:
            spun.append(wheel(np.sign(Q[:, 0].mean()), (RADIUS, (Q[:, 2].min() + Q[:, 2].max()) / 2), side_x - WHEEL_INSET, NEAR, SEGMENTS['near']))
    L, L_roles = lamps(back)
    return np.concatenate([B_P, H, *[t for t, _ in spun], L]), roles + roles_head + [r for _, rs in spun for r in rs] + L_roles
