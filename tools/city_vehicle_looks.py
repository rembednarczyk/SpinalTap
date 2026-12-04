"""The looks of the street's cars with files of their own (ADR-0058, the user's decision of 4.12 "option 3": each
new look has its own close-up `-hi`, ~2500 triangles, with the seat's room, the driver's door and the wheels the
taking of a car uses), in packages/app/public/city/vehicles/:
- `<key>.glb`: the near version (style `veh-<body>`), the phone's `-lite` and the far `-far`, on the city kit's
  palette like vehicle-props.glb (the engine merges it with the props files, `mergeCityProps`); the near model's
  extras name its close-up's file (`closeUp`), which the engine loads when a car of the look comes near;
- `<key>-hi.glb`: the close-up on its own skin (`city_vehicle_atlas`: a cell per material of the source), its
  wheels and driver's door as parts of their own at its end (`city_vehicle_wheels`, `city_vehicle_doors`).

The source keeps its shape: its triangles fitted to the body as vehicle-props.glb's (`city_vehicles.fit`, the
height the real car's or in proportion to the length), simplified per material by meshoptimizer's attribute-aware
quadrics with the skin's UVs and the normals weighing in, part by part (`city_vehicle_simplify`), never in the game.
Its wheels are rebuilt as solids of revolution on the source's axles (radius and width the source's), their outer
face a few centimetres inside the wings (in the arches, flush with the side), straight ahead (the engine steers
them), the face a drawn rim (`city_vehicle_trims.fuchs`). A source with no cabin gets one built after the real
car's plan (`city_vehicle_cabin`), its own seats' backs and steering wheel left out. Its stickers, number plate
letters, badges and air freshener are left out (no brands), its roof aerial too (above the body's height).

Usage: python3 -I tools/city_kit.py --looks DIR --out DIR (DIR as filled by tools/assets/fetch.mjs; --out the
folder of the vehicles' files).
"""
import io, os, zlib
import numpy as np
from PIL import Image
from city_ccby import flat_normals, weld
from city_kit_gltf import png_bytes, scene_triangles, write_glb
from city_kit_palette import GRID, SWATCHES, palette_images, swatch_uv
from city_qem import qem_simplify
from city_street_e2 import is_ccby
from city_vehicle_atlas import BODY, body_image, cell_uv, compose, planar_uv
from city_vehicle_cabin import cabin
from city_vehicle_doors import cut_door
from city_vehicle_lamps import lamp_pieces, lamps as rebuilt_lamps
from city_vehicle_look_table import LOOKS
from city_vehicle_rim import face as rim_face
from city_vehicle_simplify import simplified
from city_vehicle_trims import carpet, dial, fuchs, leather
from city_vehicle_skin import skin_model
from city_vehicle_wheels import _pieces, wheels as find_wheels
from city_props import to_srgb
from city_vehicles import GLOWS, MAX_TRIS, SIZE, WHEELS, fit, lods

Image.MAX_IMAGE_PIXELS = None

# Segments round a rebuilt wheel, and the share of its radius the rim's face takes.
WHEEL_SEGMENTS = 14
RIM = 0.62
# How far inside the wing a rebuilt wheel's outer face lies (source units).
WHEEL_INSET = 0.03
# The close-up's triangles: the decision of 4.12 asks some 2500; over this the bake stops.
HI_MAX = 3000
# Flat colours of the skin's cells without a texture (linear 0..1).
FLAT = {'black': (0.05, 0.05, 0.06), 'plate': (0.78, 0.8, 0.82), 'tyre': (0.07, 0.07, 0.08), '930_lights_refraction': (1.0, 0.96, 0.85),
        'headliner': (0.17, 0.17, 0.18)}
# The texel value from which a self-lit cell's texels shine: the headlights' reflectors from their bright parts, the
# rear's light bar whole (its red glass and the reflector band between the lamps, dark in the source's map).
GLOW_AT = {'lamp-tail': 0.0}
# The share of the phone's budget its lamps get (1 / this): a fifth, not `city_vehicles.reduce`'s tenth, half to the
# round headlights and half to the rear's light bar, so neither collapses into the other (night, ADR-0058).
LITE_LAMPS = 5


def _image(j, blob, mat, side=1024):
    """A material's base colour texture as float RGB, at most `side` texels across (the sources' are up to 4096)."""
    tex = mat.get('pbrMetallicRoughness', {}).get('baseColorTexture')
    if not tex:
        return None
    img = j['images'][j['textures'][tex['index']]['source']]
    v = j['bufferViews'][img['bufferView']]
    im = Image.open(io.BytesIO(blob[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')
    if max(im.size) > side:
        im = im.resize((side, side * im.size[1] // im.size[0]), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255


def _wheel(axle, radius, width, outer):
    """A wheel as a solid of revolution about an axle across x: its outer face (the rim's disc and the tyre's
    ring) at x = `outer`, the tread, its inner face. Triangles [T, 3, 3] and their parts ('rim', 'tyre-face',
    'tread', 'inner'), the faces' normals outward."""
    s = np.sign(outer - axle[0]) or 1.0
    xo, xi = outer, outer - s * width
    a = np.linspace(0, 2 * np.pi, WHEEL_SEGMENTS, endpoint=False)
    ring = lambda x, r: np.stack([np.full_like(a, x), axle[1] + r * np.sin(a), axle[2] + r * np.cos(a)], -1)
    hub, rim_o, tyre_o, tyre_i = np.array([xo, axle[1], axle[2]]), ring(xo, radius * RIM), ring(xo, radius), ring(xi, radius)
    hub_i = np.array([xi, axle[1], axle[2]])
    tris, parts = [], []
    for k in range(WHEEL_SEGMENTS):
        n = (k + 1) % WHEEL_SEGMENTS
        face = [[hub, rim_o[k], rim_o[n]], [rim_o[k], tyre_o[k], tyre_o[n]], [rim_o[k], tyre_o[n], rim_o[n]]]
        tris += face + [[tyre_o[k], tyre_i[k], tyre_i[n]], [tyre_o[k], tyre_i[n], tyre_o[n]], [hub_i, tyre_i[n], tyre_i[k]]]
        parts += ['rim', 'tyre-face', 'tyre-face', 'tread', 'tread', 'inner']
    T = np.array(tris)
    # Wound so the faces look out: the outer face along s x, the inner one against it, the tread away from the axle.
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    kind = np.array(parts)
    radial = (T.mean(1) - [0, axle[1], axle[2]]) * [0, 1, 1]
    facing = np.where(kind == 'tread', np.einsum('ij,ij->i', n, radial), np.where(kind == 'inner', -s * n[:, 0], s * n[:, 0]))
    T[facing < 0] = T[facing < 0][:, ::-1]
    return T, parts


def _tyres(T):
    """The four tyres of a source's tyre material T [T, 3, 3], in the simulation's order (as `city_vehicle_wheels.
    wheels`): {'axle', 'radius', 'width'} each, from their boxes. Not that function's test of a narrow tyre: a
    steered front tyre's box is as wide as it is long."""
    pieces = sorted(_pieces(T), key=len)[-4:]
    if len(pieces) != 4:
        return None
    boxes = [(T[g].reshape(-1, 3).min(0), T[g].reshape(-1, 3).max(0)) for g in pieces]
    # About the four's middle: a source car stands anywhere in its scene (the Datsun's 9 m off its origin).
    mid = np.mean([lo + hi for lo, hi in boxes], 0)
    corner = lambda b: (0 if (b[0][2] + b[1][2]) > mid[2] else 2) + (0 if (b[0][0] + b[1][0]) < mid[0] else 1)
    boxes.sort(key=corner)
    if [corner(b) for b in boxes] != [0, 1, 2, 3]:
        return None
    return [{'axle': [float(x) for x in (lo + hi) / 2], 'radius': float(hi[1] - lo[1]) / 2, 'width': float(hi[0] - lo[0])} for lo, hi in boxes]


def _source(folder, src, opts):
    """The source's kept triangles (materials of `roles`, the aerial and the dropped ones out), their normals, UVs and
    material names, its tyres' wheels (axle, radius, width), the json and blob (its images), and with `rim: 'source'`
    the triangles of a rear wheel (tyre, rim and hub) for its face (`_rim_face`)."""
    P, N, mat, uv, j, blob = scene_triangles(os.path.join(folder, src[0], src[1]))
    uv = np.nan_to_num(uv)
    names = np.array([j['materials'][m].get('name', '') if m >= 0 else '' for m in mat])
    found = _tyres(P[names == opts['wheel'][0]])
    if found is None:
        raise SystemExit(f'{src[1]}: no four tyres')
    if opts.get('axles'):
        P = _on_axles(P, found)
    keep = ~np.isin(names, list(opts['drop']) + list(opts['wheel']))
    if 'shell' in opts:
        shell, low, wide = opts['shell']
        idx = np.flatnonzero(names == shell)
        for g in _pieces(P[idx]):
            v = P[idx[g]].reshape(-1, 3)
            if v[:, 1].min() > low and np.ptp(v[:, 0]) > wide:
                keep[idx[g]] = False
    if 'lens' in opts:
        lens, count = opts['lens']
        idx = np.flatnonzero(names == lens)
        pieces = sorted(_pieces(P[idx]), key=lambda g: -np.linalg.norm(np.ptp(P[idx[g]].reshape(-1, 3), 0)))
        for g in pieces[count:]:
            names[idx[g]] = next(m for m, r in opts['roles'].items() if r == 'glass-dark')
    hubs = _hubs(P, names, keep, found) if opts.get('hub') else np.zeros(len(P), int) - 1
    keep &= hubs < 0
    # The aerial: a piece reaching above the body (its foot on the wing included).
    kept = np.flatnonzero(keep)
    for g in _pieces(P[kept]):
        if P[kept[g]][..., 1].max() > opts['above']:
            keep[kept[g]] = False
    rim = None
    if opts.get('rim') == 'source':
        f = found[3]
        r = np.linalg.norm((P.mean(1) - f['axle'])[:, 1:], axis=-1)
        near = (np.abs(P.mean(1)[:, 0] - f['axle'][0]) < f['width'] / 2 + 0.05) & (r < f['radius'] * 1.02)
        sel = (hubs == 3) | (np.isin(names, list(opts['wheel'])) & near)
        colour = {m.get('name', ''): to_srgb(np.asarray(m.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])[:3])) for m in j['materials']}
        rim = (P[sel], N[sel], np.array([colour[m] for m in names[sel]]), f)
    return P[keep], N[keep], uv[keep], names[keep], found, j, blob, rim


def _on_axles(P, found):
    """The source and its four wheels about the wheels' middle in x and z (a car anywhere in its scene: the Datsun's
    9 m off its origin), each pair of wheels on one axle (its middle): a steered wheel's box is off its hub (the
    Datsun's front ones 6 cm apart along the car)."""
    mid = np.mean([f['axle'] for f in found], 0) * [1, 0, 1]
    for a, b in ((0, 1), (2, 3)):
        yz = (np.array(found[a]['axle'])[1:] + np.array(found[b]['axle'])[1:]) / 2
        for k in (a, b):
            found[k]['axle'] = [found[k]['axle'][0] - mid[0], float(yz[0]), float(yz[1] - mid[2])]
    return P - mid


def _hubs(P, names, keep, found):
    """The wheel (0-3) each kept triangle's piece lies wholly within (its centre, nuts, brake: within the tyre's radius
    about the axle and its width), else -1: left out with the wheel, which is rebuilt."""
    out = np.full(len(P), -1)
    for m in set(names[keep].tolist()):
        idx = np.flatnonzero((names == m) & keep)
        for g in _pieces(P[idx]):
            v = P[idx[g]].reshape(-1, 3)
            for k, f in enumerate(found):
                ax = np.asarray(f['axle'])
                if (np.abs(v[:, 0] - ax[0]) < f['width'] / 2 + 0.03).all() and (np.linalg.norm(v[:, 1:] - ax[1:], axis=-1) < f['radius'] * 1.02).all():
                    out[idx[g]] = k
                    break
    return out


def _cabin_drop(P, names, opts):
    """The kept triangles of P (fitted frame) without the source's own cabin pieces (`cabin_drop`)."""
    keep = np.ones(len(P), bool)
    drops = opts.get('cabin_drop', [])
    for m, lo, hi in [drops] if drops and isinstance(drops[0], str) else drops:
        idx = np.flatnonzero(names == m)
        for g in _pieces(P[idx]):
            v = P[idx[g]].reshape(-1, 3)
            if (v.min(0) > lo).all() and (v.max(0) < hi).all():
                keep[idx[g]] = False
    return keep


def _split(P, names, opts):
    """The material names with the pieces wholly in a box of `split` (fitted frame) under a name of their own, with
    its own budget and role (the Datsun's headliner and pillars' trims, black as its grille, on a budget of their
    own: by area and detail the black's 200 triangles gave them 23)."""
    names = names.copy()
    for new, (m, lo, hi) in opts.get('split', {}).items():
        idx = np.flatnonzero(names == m)
        for g in _pieces(P[idx]):
            v = P[idx[g]].reshape(-1, 3)
            if (v.min(0) > lo).all() and (v.max(0) < hi).all():
                names[idx[g]] = new
    return names


def _with_lamps(HP, HN, HUV, HM, opts):
    """The close-up's body with its rebuilt round lamps (`city_vehicle_lamps`) added, each triangle on its cell's
    middle (flat cells), under a name of its role; the options with those names' roles."""
    T, cells, roles = rebuilt_lamps(opts['lamps'])
    uv = np.concatenate([cell_uv(np.full((1, 3, 2), 0.5), opts['cells'][c][0]) for c in cells])
    names = np.array([f'rebuilt:{r}' for r in roles])
    opts = {**opts, 'roles': {**opts['roles'], **{f'rebuilt:{r}': r for r in set(roles)}}}
    return np.concatenate([HP, T]), np.concatenate([HN, flat_normals(T)]), np.concatenate([HUV, uv]), np.concatenate([HM, names]), opts


def _rebuilt_wheels(P, found):
    """The four wheels on the source's axles, straight ahead, their outer faces `WHEEL_INSET` inside the body's
    widest point round each wheel (in the arch, flush with the side). The narrowest tyre's width for all (the
    source's front wheels are steered: their box is wider than the tyre)."""
    width = min(f['width'] for f in found)
    flat = P.reshape(-1, 3)
    out = []
    for f in found:
        ax = np.array(f['axle'])
        r = f['radius']
        near = (np.abs(flat[:, 2] - ax[2]) < r) & (flat[:, 1] > ax[1] - 0.2 * r) & (flat[:, 1] < ax[1] + r) & (np.sign(flat[:, 0]) == np.sign(ax[0]))
        wing = float(np.abs(flat[near, 0]).max())
        outer = np.sign(ax[0]) * (wing - WHEEL_INSET)
        out.append((ax, r, width, outer))
    return out


def _round(WP, WN):
    """The fitted wheels round again: a body fitted to the real car's height is stretched up (the 930's source is
    1.21 m in proportion to the hatchback's 4.1 m, the car 1.31 m), its wheels not; each wheel's height brought to
    its length about its axle, on the ground."""
    WP, WN = WP.copy(), WN.copy()
    n = len(WP) // 4
    for k in range(4):
        P, N = WP[k * n:(k + 1) * n], WN[k * n:(k + 1) * n]
        lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0)
        k_y = (hi[2] - lo[2]) / (hi[1] - lo[1])
        P[..., 1] = (P[..., 1] - lo[1]) * k_y
        N[..., 1] /= k_y
        N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9)
    return WP, WN


def _fit_xform(P, body, height=None):
    """The source's frame into the body's (`city_vehicles.fit`, the height `height` or in proportion to the
    length, under the body's): an offset and a scale per axis."""
    w, hgt, length = SIZE[body]
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    span = hi - lo
    height = min(hgt, height or span[1] * length / span[2])
    centre = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])
    return centre, np.array([w, height, length]) / span


def _role(name, P, N, opts):
    """The palette role of a source triangle: its material's, a lamp a headlight facing ahead at the front, a
    taillight facing back at the rear (or the look's `lamp_rear`), else its housing."""
    r = opts['roles'][name]
    if r != 'lamp':
        return r
    c, n = P.mean(0), N.mean(0)
    n = n / max(np.linalg.norm(n), 1e-12)
    return 'headlight' if c[2] > 0 and n[2] > 0.3 else opts.get('lamp_rear', 'taillight') if c[2] < 0 and n[2] < -0.3 else 'trim-light'


def _skin_uvs(P, N, uv, names, opts):
    """Each source triangle's UVs in its material's cell of the skin; a lamp's glass in a cell that shines (the
    rear's whole, `lamp-tail`), its housing in one that does not (one texture, three cells)."""
    cells = opts['cells']
    lamp = next(m for m, r in opts['roles'].items() if r == 'lamp')
    out = np.zeros(P.shape[:2] + (2,))
    role = np.array([_role(n, p, q, opts) if n == lamp else '' for n, p, q in zip(names, P, N)])
    for name in set(names.tolist()):
        sel = names == name
        if name == lamp:
            for r, cell in (('headlight', 'lamp'), ('taillight', 'lamp-tail'), ('trim-light', 'lamp-housing')):
                out[sel & (role == r)] = cell_uv(uv[sel & (role == r)], cells[cell][0])
        else:
            out[sel] = cell_uv(uv[sel], cells[name][0])
    return out


def _wheel_meshes(rebuilt, opts):
    """The rebuilt wheels' triangles, corner normals, skin UVs and palette roles: the faces on the drawn Fuchs rim
    (`cells['wheel']`, `city_vehicle_trims.fuchs`), the tread and the inner face on the tyre's flat cell; the
    tread's normals radial."""
    cells = opts['cells']
    tyre = cell_uv(np.full((1, 3, 2), 0.5), cells['tyre'][0])[0, 0]
    P, N, UV, roles = [], [], [], []
    for ax, r, w, outer in rebuilt:
        T, parts = _wheel(ax, r, w, outer)
        kind = np.array(parts)
        n = flat_normals(T)
        radial = (T - [0, ax[1], ax[2]]) * [0, 1, 1]
        tread = kind == 'tread'
        n[tread] = radial[tread] / np.maximum(np.linalg.norm(radial[tread], axis=-1, keepdims=True), 1e-9)
        uv = np.repeat(np.repeat(tyre[None, None], len(T), 0), 3, 1)
        face = np.isin(kind, ['rim', 'tyre-face'])
        uv[face] = planar_uv(T[face], ax, r, cells['wheel'][0])
        P.append(T)
        N.append(n)
        UV.append(uv)
        roles += ['metal' if k == 'rim' else 'tyre' for k in parts]
    return np.concatenate(P), np.concatenate(N), np.concatenate(UV), roles


def _skin(j, blob, opts, rim=None):
    """The close-up's skin (`city_vehicle_atlas.compose`): each material's texture times its colour in its cell, the
    body's from the clear coat's map (tinted; flat without one), the lamps' glass self-lit, the drawn cells
    (`city_vehicle_trims`: the wheel's Fuchs face, or the source's own wheel `rim` drawn by `city_vehicle_rim`, the
    gauges' dial, the seats' leather, the carpet), the parts without a texture flat (the look's `flat` first)."""
    mats = {m.get('name', ''): m for m in j['materials']}
    lamp = next(m for m, r in opts['roles'].items() if r == 'lamp')
    drawn = {'wheel': lambda s: fuchs(s, RIM), 'gauge': dial, 'leather': leather, 'carpet': carpet}
    if rim is not None:
        P, N, colours, f = rim
        drawn['wheel'] = lambda s: rim_face(P, N, colours, f['axle'], f['radius'], 1 if f['axle'][0] > 0 else -1, s)
    flat, glow_at = opts.get('flat', {}), {**GLOW_AT, **opts.get('glow_at', {})}
    factor = lambda name: to_srgb(np.asarray(mats[name].get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])[:3]))
    entries = []
    for name, (cell, code, gain) in opts['cells'].items():
        if name in flat:
            image, color = None, flat[name]
        elif name == 'paint':
            coat = _image(j, blob, mats[opts['coat']], 512) if opts['coat'] else None
            image, color = (body_image(coat), (1, 1, 1)) if coat is not None else (None, (BODY,) * 3)
        elif name in ('lamp', 'lamp-housing', 'lamp-tail'):
            image, color = _image(j, blob, mats[lamp]), factor(lamp)
        elif name in drawn:
            image, color = drawn[name](cell[2]), (1, 1, 1)
        elif name in FLAT:
            image, color = None, FLAT[name]
        else:
            image, color = _image(j, blob, mats[name]), factor(name)
        entries.append({'cell': cell, 'image': image, 'color': tuple(color), 'code': code, 'gain': gain, 'glow_at': glow_at.get(name, 0.35)})
    return compose(entries)


def _cabin_parts(opts, door):
    """The built cabin (`city_vehicle_cabin`) as the body's and the driver's door's triangles, normals and skin
    UVs, the door lined from its skin `door` (its glass left out) and its window frame's outward faces over the
    belt; empty for a look whose source has its own."""
    if 'cabin' not in opts:
        return [(np.zeros((0, 3, 3)), np.zeros((0, 3, 3)), np.zeros((0, 3, 2)))] * 2
    n = np.cross(door[:, 1] - door[:, 0], door[:, 2] - door[:, 0])
    frame = door[(door.mean(1)[:, 1] > opts['cabin']['belt']) & (n[:, 0] > 0)]
    out = []
    for T, C, U in cabin(opts['cabin'], opts['seat'], door, frame):
        uv = np.zeros(U.shape)
        for name in set(C.tolist()):
            uv[C == name] = cell_uv(U[C == name], opts['cells'][name][0])
        out.append((T, flat_normals(T), uv))
    return out


def _close_up(key, HP, HN, HUV, HM, wheels, opts, credit):
    """The close-up model: its body with the driver's door cut out (`cut_door`, along the look's outline) and the
    built cabin, then the four wheels in the simulation's order, then the door with its card, as `skin_model`
    parts; and its node extras."""
    glass = np.array([opts['roles'][m] == 'glass-dark' for m in HM])
    V2, src, door = cut_door(np.concatenate([HP, HN, HUV], -1), glass, None, opts['door'], opts['side'], np.isin(HM, opts['door_cut']))
    WP, WN, WUV = wheels
    order, found = find_wheels(WP)
    if order is None:
        raise SystemExit(f'{key}: the rebuilt wheels are not four on the ground')
    (CP, CN, CUV), (DP, DN, DUV) = _cabin_parts(opts, V2[door & ~glass[src]][..., :3])
    P = np.concatenate([V2[~door][..., :3], CP, WP[order], V2[door][..., :3], DP])
    N = np.concatenate([V2[~door][..., 3:6], CN, WN[order], V2[door][..., 3:6], DN])
    UV = np.concatenate([V2[~door][..., 6:8], CUV, WUV[order], V2[door][..., 6:8], DUV])
    tail = [f['tris'] for f in found] + ([int(door.sum()) + len(DP)] if door.any() else [])
    m = skin_model(f'{key}-hi', P, N, UV, tail)
    if len(m['ind']) // 3 > HI_MAX:
        raise SystemExit(f'{key}-hi: {len(m["ind"]) // 3} triangles, over {HI_MAX}')
    extras = {'size': [round(float(x), 3) for x in np.ptp(P.reshape(-1, 3), 0)], 'styles': ['veh-hi'], 'skin': key,
              'wheels': [{'first': a, 'count': n, 'axle': w['axle'], 'radius': w['radius']} for (a, n), w in zip(m['parts'], found)],
              **({'credit': credit} if credit else {})}
    if door.any():
        a, n = m['parts'][len(found)]
        # Lined (the built cabin's card and edges): the engine leaves it as it is (`solidDoor`).
        extras['door'] = {'first': a, 'count': n, **({'lined': True} if len(DP) else {})}
    return m, extras


def _lite(P, roles, target, _reduce):
    """The phone's version (`city_vehicles.reduce` with no bound on the error): its lamps and tyres on their own,
    then the rest on what they leave. A source car of many small parts (lamps of a few pieces each, trims) holds
    the quadrics' error at its default over the phone's budget."""
    lamps = target // LITE_LAMPS // 2
    groups = [(lambda r: r == 'headlight', lamps), (lambda r: r in GLOWS, lamps), (lambda r: r in WHEELS[0], target // WHEELS[1])]
    rest = np.ones(len(P), bool)
    outP, outR = [], []
    for test, budget in groups:
        sel = np.array([test(r) for r in roles]) & rest
        rest &= ~sel
        if sel.any():
            Q, R = qem_simplify(P[sel], [r for r, k in zip(roles, sel) if k], budget, 1.0)
            outP.append(Q)
            outR += R
    Q, R = qem_simplify(P[rest], [r for r, k in zip(roles, rest) if k], target - sum(len(q) for q in outP), 1.0)
    return np.concatenate(outP + [Q]), outR + R


def build_look(folder, out_dir, key, body, src, opts):
    """`<key>.glb` and `<key>-hi.glb` of one look in `out_dir`."""
    P, N, uv, names, found, j, blob, rim = _source(folder, src, opts)
    rebuilt = _rebuilt_wheels(P, found)
    WP, WN, WUV, wroles = _wheel_meshes(rebuilt, opts)
    UV = _skin_uvs(P, N, uv, names, opts)
    # Into the body's frame (metres, front +z, ground y = 0): the normals by the inverse scale.
    centre, scale = _fit_xform(np.concatenate([P, WP]), body, opts.get('height'))
    unit = lambda n: n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
    P, N, WP, WN = (P - centre) * scale, unit(N / scale), (WP - centre) * scale, unit(WN / scale)
    keep = _cabin_drop(P, names, opts) & ~lamp_pieces(P, opts.get('lamps'))
    names = _split(P, names, opts)
    HP, HN, HUV, HM = simplified(P[keep], N[keep], UV[keep], names[keep], opts)
    # Fitted again (the simplification leaves it a few millimetres short of its body), as the near ones are.
    centre, scale = _fit_xform(np.concatenate([HP, WP]), body, opts.get('height'))
    HP, HN, WP, WN = (HP - centre) * scale, unit(HN / scale), (WP - centre) * scale, unit(WN / scale)
    WP, WN = _round(WP, WN)
    if opts.get('lamps'):
        HP, HN, HUV, HM, opts = _with_lamps(HP, HN, HUV, HM, opts)
    hroles = [_role(m, p, n, opts) for m, p, n in zip(HM, HP, HN)]
    credit = src[0] if is_ccby(src[0]) else None
    hi, hi_extras = _close_up(key, HP, HN, HUV, HM, (WP, WN, WUV), opts, credit)
    color, glow = _skin(j, blob, opts, rim)
    albedo, palette_glow = palette_images()
    dst = os.path.join(out_dir, f'{key}-hi.glb')
    write_glb([hi], png_bytes(albedo), png_bytes(palette_glow), dst, {hi['key']: hi_extras}, SWATCHES, GRID, [(f'skin:{key}', color), (f'skin-glow:{key}', glow)])
    print(f"{hi['key']:24s} verts {len(hi['pos']):5d} tris {len(hi['ind']) // 3:5d} door {hi_extras.get('door')} file {os.path.getsize(dst) // 1024} KB")
    # The palette's versions out of the close-up's body and the wheels: near, phone, far.
    models, extras = [], {}
    for k, Q, r in lods(key, np.concatenate([HP, WP]), hroles + wroles, lite=_lite):
        flat = Q.reshape(-1, 3)
        Q = fit(Q, body, min(float(np.ptp(flat[:, 1])), SIZE[body][1]))
        m = weld(k, Q, flat_normals(Q), r, swatch_uv, MAX_TRIS)
        style = f'veh-{body}' if k == key else 'veh-lite' if k.endswith('-lite') else 'veh-far'
        extras[k] = {'size': [round(float(x), 3) for x in np.ptp(Q.reshape(-1, 3), 0)], 'styles': [style], **({'credit': credit} if credit else {}),
                     **({'closeUp': f'{key}-hi'} if k == key else {})}
        models.append(m)
        print(f"{k:24s} verts {len(m['pos']):5d} tris {len(m['ind']) // 3:5d} roles {','.join(sorted(set(r)))}")
    dst = os.path.join(out_dir, f'{key}.glb')
    write_glb(models, png_bytes(albedo), png_bytes(palette_glow), dst, extras, SWATCHES, GRID)
    print(dst, f'{os.path.getsize(dst) // 1024} KB', 'crc', format(zlib.crc32(open(dst, 'rb').read()), '08x'))


def build_looks(folder, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    for key, body, src, opts in LOOKS:
        build_look(folder, out_dir, key, body, src, opts)

