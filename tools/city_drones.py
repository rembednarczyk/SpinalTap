"""The drones over the street canyons of ADR-0058 stage 7 in packages/app/public/city/drone-props.glb, on the city
kit's swatch palette like the other props files (the engine loads it after them and merges them, `mergeCityProps`).

One airframe for all three kinds: Berk Gedik's Cyberpunk Drone Concept Design (CC-BY 4.0, E4 of the user's second
pack, docs/plany/assety-paczka-2.md): a hull between two ducted fans, front to +Z. Each kind gets its livery from
the hull's role, its lights set into the airframe (G-1155: found on it by rays, not hung beside it) after aviation's
lights (FAA AC 20-30, EASA CS-23): steady red on the left (+X, glTF's frame facing +Z) and green on the right, under
the fans' rims at their outer edge, a white anti-collision strobe aft of each (the engine flashes it), a light under
its hull in the kind's colour and a white strobe aft of it, all looking down to the street, a white strobe on top of
its hull looking up (G-1176: aviation's upper beacon, seen from the roofs over it), and its own gear, drawn here as
boxes, style `drone-<kind>`:
- `drone-patrol`: police or corporate patrol (Tessen), a silver hull with a red and blue light bar on top;
- `drone-delivery`: a courier, an amber hull with a dark teal parcel hung under it on a hanger set into its keel;
- `drone-ad`: an advertising drone, a dark hull with a screen hung under it on two posts set into its airframe (neon
  stripes on a black face, both sides, no brand).
The engine draws them in one shared mesh (`engine/.../drones/drone-views.ts`), its far version of a few boxes
procedural. Sizes: `DRONE_SIZE` of packages/engine/src/renderer/drones/drone-flight.ts as (width, height, length),
`SIZE` here (a test holds the two together): the model is fitted into it, foot on y = 0, centred on X/Z.

Colours per triangle from the textures: emissive texels as the nearest neon, the saturated red of the hull as the
kind's livery, orange cables as amber trim, the rest by the value of the mean texel. The airframe is decimated by
Blender with the normals of its surface and its fans' rotors kept apart, the model's last vertices, which the engine
spins (`city_drone_rotors.py`, the user's decision of 17.12). Node `extras`: {"size", "styles", "credit": source id,
"rotors": [{"first", "count": its vertices, "at": its hub's centre, "axis": the fan's, up}], glTF's frame}.

Usage: python3 -I tools/city_kit.py --drones DIR --out DIR (DIR as filled by tools/assets/fetch.mjs).
"""
import os, zlib
import numpy as np
from city_ccby import flat_normals, weld
from city_drone_rotors import baked
from city_kit_gltf import png_bytes, scene_triangles, write_glb
from city_kit_palette import GRID, SWATCHES, hsv, palette_images, swatch_uv
from city_props import material_image, nearest_neon, texel_mean
from city_street import box_tris

SOURCE = ('sketchfab-cyberpunk-drone', 'cyberpunk_drone_concept_design.glb')

# (width, height, length) m and the fans' span (FRAME): DRONE_SIZE of packages/engine/src/renderer/drones/drone-flight.ts.
SIZE = {'patrol': (3.4, 1.25, 1.65), 'delivery': (3.0, 1.85, 1.45), 'ad': (3.4, 3.1, 1.45)}
# The airframe's width per kind (its fans' span); the rest of the size is the kind's gear.
FRAME = {'patrol': 3.4, 'delivery': 3.0, 'ad': 3.0}
# The hull's livery per kind.
HULL = {'patrol': 'paint', 'delivery': 'fabric-amber', 'ad': 'dark'}
# The light under the hull per kind: what the street sees of a drone at night.
BELLY = {'patrol': 'neon-blue', 'delivery': 'neon-amber', 'ad': 'neon-pink'}

# The airframe's triangles with its rotors, the same for every kind, its gear and lights on top (G-1155: cut to what
# the gear left, the ad drone's fan rims came apart; a test holds a model to 1000).
AIRFRAME_TRIS = 800
MAX_TRIS = 1500


def source_roles(path):
    """Triangles of the airframe and their roles: emissive as neon, the red hull as 'hull', the rest by value."""
    P, _, mat, uv, j, blob = scene_triangles(path)
    mats = j.get('materials', [])
    folder = os.path.dirname(path)
    images = {}
    roles = []
    for t in range(len(P)):
        mi = int(mat[t])
        if mi not in images:
            m = mats[mi] if mi >= 0 else {}
            images[mi] = (material_image(j, blob, m, folder, 'base'), material_image(j, blob, m, folder, 'emissive'))
        base, em = images[mi]
        bad = np.isnan(uv[t]).any()
        if em is not None and not bad and texel_mean(em, uv[t]).max() > 0.2:
            roles.append(nearest_neon(texel_mean(em, uv[t])))
            continue
        rgb = texel_mean(base, uv[t]) if base is not None and not bad else np.array([0.3, 0.3, 0.3])
        h, s, v = hsv(tuple(rgb))
        deg = h * 360
        if s > 0.45 and v > 0.25 and (deg >= 340 or deg < 15):
            roles.append('hull')
        elif s > 0.45 and v > 0.35 and 15 <= deg < 55:
            roles.append('fabric-amber')
        elif v < 0.1:
            roles.append('dark')
        elif v < 0.22:
            roles.append('trim')
        elif v < 0.45:
            roles.append('metal')
        else:
            roles.append('trim-light')
    return P, roles


def frame_of(P, width):
    """How the source P is fitted `width` across (uniformly), foot on y = 0, centred on X/Z: (its point that goes to
    the origin, the scale)."""
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    return np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]), width / (hi[0] - lo[0])


def closed_box(cx, cy, cz, w, h, d):
    """`box_tris` with its bottom: what hangs under a drone is seen from the street."""
    x0, x1, y0, z0, z1 = cx - w / 2, cx + w / 2, cy, cz - d / 2, cz + d / 2
    a, b, c, e = (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)
    return np.concatenate([box_tris(cx, cy, cz, w, h, d), np.array([[a, b, c], [a, c, e]], np.float64)])


def gear(kind, lift, roof, P):
    """The kind's own boxes: a light bar on the hull's roof (`roof`: its lowest and highest point under the bar), its
    plate sunk into it, or the parcel or the screen hung `lift` metres below the frame, the parcel's hanger and the
    screen's posts up into the airframe P (`socket`)."""
    out = []
    w, h, l = SIZE[kind]
    if kind == 'patrol':
        foot, top = roof[0] - SINK, roof[1] + SINK
        out += [(box_tris(-0.16, top, 0, 0.3, 0.08, 0.22), 'neon-red'), (box_tris(0.16, top, 0, 0.3, 0.08, 0.22), 'neon-blue')]
        out += [(closed_box(0, foot, 0, 0.7, top - foot, 0.3), 'dark')]
    elif kind == 'delivery':
        out += [(closed_box(0, 0, 0, 0.8, lift - 0.12, 0.8), 'dumpster'), (closed_box(0, lift - 0.12, HANG_Z, 2 * HANGER, socket(P, (0.0, HANG_Z), HANGER) - lift + 0.12, 2 * HANGER), 'metal')]
        out += [(closed_box(0, lift * 0.45, 0.405, 0.8, 0.08, 0.01), 'neon-amber'), (closed_box(0, lift * 0.45, -0.405, 0.8, 0.08, 0.01), 'neon-amber')]
    else:
        face = lift - 0.3
        out += [(closed_box(0, 0, 0, w, face, 0.1), 'sign-back')]
        for k, role in enumerate(('neon-pink', 'neon-cyan', 'neon-violet', 'neon-pink')):
            y = 0.2 + k * (face - 0.4) / 4
            for side in (1, -1):
                out += [(closed_box(0, y, side * 0.055, w * (0.85 - 0.12 * (k % 2)), (face - 0.4) / 6, 0.01), role)]
        out += [(closed_box(sx * POST_X, face, 0, 2 * POST, socket(P, (sx * POST_X, 0.0), POST) - face, 2 * POST), 'metal') for sx in (-1, 1)]
    return out


def ray_hit(P, o, d):
    """How far a ray from `o` along `d` goes before it meets one of the triangles P (Moller-Trumbore), None for none."""
    a, b, c = P[:, 0], P[:, 1], P[:, 2]
    e1, e2 = b - a, c - a
    h = np.cross(d, e2)
    det = (e1 * h).sum(1)
    ok = np.abs(det) > 1e-12
    f = np.where(ok, 1 / np.where(ok, det, 1), 0)
    s = o - a
    u = f * (s * h).sum(1)
    q = np.cross(s, e1)
    v = f * (q * d).sum(1)
    t = f * (e2 * q).sum(1)
    hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0)
    return float(t[hit].min()) if hit.any() else None


# A light's housing sinks this far into the airframe under all its footprint.
SINK = 0.01
# The lens's dome is as tall as this much of the lamp's smaller half size (`LENS_DOME`, drone-lenses.ts).
DOME = 0.4
# Half sizes of the lamps, all looking down to the street, (across, along): under each fan's rim at its outer edge the
# navigation light and the white strobe just aft of it, a wingtip's pair; under the keel the belly light and the
# strobe aft of it. A dome 8 cm across or more: at 30 m over the street a few pixels, not one (G-1155, round 2: lamps
# of 4 to 7 cm read as nothing; the rim's outer face is a ridge, a lamp that size on it a pod).
NAV, STROBE, BELLY_HALF, BELLY_STROBE = (0.05, 0.08), (0.05, 0.05), (0.12, 0.2), (0.08, 0.08)
# The upper beacon on the hull's roof (G-1176), as big as the strobe under it, and how far forward (z) it may stand: ahead
# of the patrol's light bar and its plate, where the roof is flat; there the hull is the airframe's top, so the lamp
# stands proud of it within the kind's height.
TOP_BEACON, TOP_Z = BELLY_STROBE, (0.25, 0.4)
# How uneven the rim may be under a lamp (m): flatter, it reads as set in.
FLAT = 0.03
# Half the hull's roof the patrol's light bar stands on, (across, along).
ROOF_HALF = (0.18, 0.15)
# The courier's hanger: its half size across and where along (z) it meets the keel, just aft of the belly light (z 0.06
# and on), so it covers no lens, where the V of the keel is lowest: from z -0.08 aft its sides step up 20 cm (G-1163).
HANGER, HANG_Z = 0.04, -0.03
# A ray up to a socket that meets the airframe this much over the others' median went through a seam (`socket`).
CRACK = 0.05
# The ad drone's screen posts: their half size across and how far out (x) they meet the airframe, where its underside
# is flat between the hull and the fan (2.76 to 2.78 m over the post; at 0.6 the post's corner was over the fan's
# opening, G-1194).
POST, POST_X = 0.04, 0.5


def open_box(lo, hi, axis, side):
    """A box from `lo` to `hi` as triangles wound out, without its face toward -`side` along `axis`: the foot a lamp
    stands on, which tells the engine which way it looks (`drone-lenses.ts`)."""
    out = []
    for a in range(3):
        u, v = [k for k in range(3) if k != a]
        for sg in (-1, 1):
            if a == axis and sg == -side:
                continue
            q = []
            for cu, cv in ((0, 0), (1, 0), (1, 1), (0, 1)):
                p = np.zeros(3)
                p[a] = hi[a] if sg > 0 else lo[a]
                p[u] = hi[u] if cu else lo[u]
                p[v] = hi[v] if cv else lo[v]
                q.append(p)
            n = np.cross(q[1] - q[0], q[2] - q[0])
            if n[a] * sg < 0:
                q = q[::-1]
            out += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    return np.array(out, np.float64)


def surface(P, axis, side, centre, half):
    """Where the airframe P is along `axis`, seen from outside on `side`, at the middle and 8 points round the edge of
    an ellipse at `centre` (the other two coordinates, in axis order) of half sizes `half`; None where a ray misses."""
    u, v = [a for a in range(3) if a != axis]
    out = []
    for k in range(9):
        r, a = (0.0, 0.0) if k == 8 else (1.0, k / 8 * 2 * np.pi)
        o, d = np.zeros(3), np.zeros(3)
        o[axis], o[u], o[v] = side * 10.0, centre[0] + r * half[0] * np.cos(a), centre[1] + r * half[1] * np.sin(a)
        d[axis] = -side
        t = ray_hit(P, o, d)
        out.append(None if t is None else side * (10.0 - t))
    return out


def unevenness(P, axis, side, centre, half):
    """How far apart in depth the airframe is under a lens's footprint (m); inf off its edge."""
    s = surface(P, axis, side, centre, half)
    return float('inf') if None in s else max(s) - min(s)


def proud(half):
    """How far a lamp of half sizes `half` stands out of the surface's furthest point: its dome's height and a bezel of
    `SINK`, so all its lens is out of the airframe."""
    return SINK + DOME * min(half)


def seated(P, axis, side, centre, half):
    """A light's box on the airframe P, looking out along `axis` to `side` (+1 or -1) at `centre`, `half` its half
    size across: its foot `SINK` under the surface all over its footprint, its top `proud` over the surface's furthest
    point out, its foot face left open."""
    s = surface(P, axis, side, centre, half)
    if None in s:
        raise ValueError(f'light at {centre} off the airframe')
    u, v = [a for a in range(3) if a != axis]
    lo, hi = np.zeros(3), np.zeros(3)
    ends = (min(s, key=lambda x: side * x) - side * SINK, max(s, key=lambda x: side * x) + side * proud(half))
    lo[axis], hi[axis] = min(ends), max(ends)
    lo[u], hi[u] = centre[0] - half[0], centre[0] + half[0]
    lo[v], hi[v] = centre[1] - half[1], centre[1] + half[1]
    return open_box(lo, hi, axis, side)


def under_rim(P, side):
    """Under the fan's rim on `side` (+1: +X) the navigation light and the strobe aft of it, (centre (x, z), half): as
    far out as the rim is `FLAT` under both, there the flattest."""
    gap = NAV[1] + STROBE[1] + 0.01
    edge = float((side * P[:, :, 0]).max())
    for x in np.arange(edge - NAV[0] - 0.01, edge - 0.4, -0.01):
        u, z = min((max(unevenness(P, 1, -1, (side * x, z), NAV), unevenness(P, 1, -1, (side * x, z - gap), STROBE)), z) for z in np.arange(-0.3, 0.2, 0.01))
        if u <= FLAT:
            return [((side * x, z), NAV), ((side * x, z - gap), STROBE)]
    raise ValueError(f'no flat rim on {side}')


def socket(P, centre, half):
    """Where a part hung under the airframe P ends, its attachment point: `SINK` into it over its highest point above
    the part's square of half size `half` at `centre` (x, z), as rays up from under it find it (G-1163: the parcel's
    hanger stopped 2 cm over the airframe's lowest point, `lift`, and the keel over it is 15 to 35 cm higher; G-1194:
    the screen's posts too, 53 cm under the airframe). The rays go up at its corners, the middles of its sides and its
    middle, a millimetre in (as `drone-hung.ts` checks it); one more than `CRACK` over their median went up a seam
    between two of the airframe's pieces (decimated each on its own, 17.12: one ray of nine met the hull's roof 19 cm
    over its keel) and does not count."""
    s = []
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            o = np.array([centre[0] + dx * (half - 1e-3), -10.0, centre[1] + dz * (half - 1e-3)])
            t = ray_hit(P, o, np.array([0.0, 1.0, 0.0]))
            if t is None:
                raise ValueError(f'no airframe over the part at {centre}')
            s.append(t - 10.0)
    mid = float(np.median(s))
    return max(y for y in s if y <= mid + CRACK) + SINK


def lights(P, belly):
    """The airframe's own lights set into it, all looking down, (triangles, role): under each fan's rim at its outer
    edge its navigation light (red on the left, +X) and the white strobe just aft of it, and under the hull, where the
    keel is flattest, the light in the kind's colour `belly` and aft of it a white strobe (aviation's lower beacon), and
on the hull's roof, where it is flattest, a white strobe looking up (the upper beacon, G-1176)."""
    out = []
    for side, role in ((1, 'neon-red'), (-1, 'neon-green')):
        out += [(seated(P, 1, -1, c, h), r) for (c, h), r in zip(under_rim(P, side), (role, 'win-white'))]
    for (lo, hi), half, role in (((0.2, 0.46), BELLY_HALF, belly), ((-0.45, -0.1), BELLY_STROBE, 'win-white')):
        z = min(np.arange(lo, hi, 0.01), key=lambda z: unevenness(P, 1, -1, (0.0, z), half))
        out += [(seated(P, 1, -1, (0.0, z), half), role)]
    z = min(np.arange(*TOP_Z, 0.01), key=lambda z: unevenness(P, 1, 1, (0.0, z), TOP_BEACON))
    out += [(seated(P, 1, 1, (0.0, z), TOP_BEACON), 'win-white')]
    return out


def drone(kind, P0, base):
    """The kind's model: the airframe in its livery over its gear, its lights set into it, (triangles, normals, roles),
    and its rotors [(triangles, normals, roles, centre, axis)] (`city_drone_rotors.baked`: `base`), all fitted as P0
    (the baked triangles) is."""
    lo, k = frame_of(P0, FRAME[kind])
    w, h, l = SIZE[kind]
    frame_h = float((P0.reshape(-1, 3)[:, 1].max() - lo[1]) * k)
    lift = 0.0 if kind == 'patrol' else h - frame_h
    fit = lambda X: (X - lo) * k + np.array([0, lift, 0])
    Pa, N, roles0 = base['air']
    P = fit(Pa)
    roles = [HULL[kind] if r == 'hull' else r for r in roles0]
    # The roof under the light bar, as rays from above find it over the hull's width (G-1155: the bar stood on the
    # airframe's highest point, a fan's rim, 5 to 10 cm over the hull).
    roof = [y for y in surface(P, 1, 1, (0.0, 0.0), ROOF_HALF) if y is not None]
    parts = gear(kind, lift, (min(roof), max(roof)), P) + lights(P, BELLY[kind])
    N = np.concatenate([N] + [flat_normals(t) for t, _ in parts])
    P = np.concatenate([P] + [t for t, _ in parts])
    roles = list(roles) + [r for t, r in parts for _ in range(len(t))]
    rotors = [(fit(Pr), Nr, [HULL[kind] if r == 'hull' else r for r in rr], fit(c), axis) for Pr, Nr, rr, c, axis in base['rotors']]
    return (P, N, roles), rotors


def merged(key, parts):
    """Welded parts as one model, in turn (each its own vertices: a rotor's range shares none with the airframe),
    and each part's [first vertex, vertex count]."""
    out = {'key': key, 'pos': [], 'nor': [], 'uv': [], 'ind': []}
    ranges, n = [], 0
    for P, N, roles in parts:
        m = weld(key, P, N, roles, swatch_uv, MAX_TRIS)
        out['pos'].append(m['pos'])
        out['nor'].append(m['nor'])
        out['uv'].append(m['uv'])
        out['ind'].append(m['ind'] + n)
        ranges.append((n, len(m['pos'])))
        n += len(m['pos'])
    m = {k: (v if k == 'key' else np.concatenate(v)) for k, v in out.items()}
    m['pos'] = m['pos'].astype(np.float32)
    m['ind'] = m['ind'].astype(np.uint32)
    if len(m['ind']) // 3 > MAX_TRIS:
        raise ValueError(f'{key}: {len(m["ind"]) // 3} triangles, over {MAX_TRIS}')
    return m, ranges


def build_drones(folder, out_dir):
    P0, roles0 = source_roles(os.path.join(folder, *SOURCE))
    base = baked(P0, roles0, AIRFRAME_TRIS)
    # Fitted as drawn: the collapse moves a corner out of the source's box by a millimetre or so.
    P0 = np.concatenate([base['air'][0]] + [r[0] for r in base['rotors']])
    out, extras = [], {}
    for kind in ('patrol', 'delivery', 'ad'):
        key = f'drone-{kind}'
        body, rotors = drone(kind, P0, base)
        flat = np.concatenate([body[0]] + [r[0] for r in rotors]).reshape(-1, 3)
        lo, hi = flat.min(0), flat.max(0)
        size = [round(float(x), 3) for x in hi - lo]
        w, h, l = SIZE[kind]
        if size[0] > w + 1e-3 or size[1] > h + 1e-3 or size[2] > l + 1e-3:
            raise ValueError(f'{key}: {size} over its size {SIZE[kind]}')
        m, ranges = merged(key, [body] + [r[:3] for r in rotors])
        out.append(m)
        spin = [{'first': int(f), 'count': int(c), 'at': [round(float(x), 4) for x in r[3]], 'axis': [round(float(x), 4) for x in r[4]]} for (f, c), r in zip(ranges[1:], rotors)]
        extras[key] = {'size': size, 'styles': [key], 'credit': SOURCE[0], 'rotors': spin}
        roles = sorted(set(body[2]) | {x for r in rotors for x in r[2]})
        print(f"{key:16s} verts {len(m['pos']):5d} tris {len(m['ind']) // 3:5d} size {size} rotors {[c for _, c in ranges[1:]]} roles {','.join(roles)}")
    albedo, glow = palette_images()
    dst = os.path.join(out_dir, 'drone-props.glb')
    write_glb(out, png_bytes(albedo), png_bytes(glow), dst, extras, SWATCHES, GRID)
    print(dst, f'{os.path.getsize(dst) // 1024} KB', 'crc', format(zlib.crc32(open(dst, 'rb').read()), '08x'))
