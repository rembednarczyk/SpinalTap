"""The looks of the street's cars with files of their own (ADR-0058, the user's decision of 4.12 "option 3": each
new look has its own close-up `-hi`, with the seat's room, the driver's door and the wheels the taking of a car uses;
the decision of 4.12 after it: some 12 thousand triangles, at first some 2500, and a skin of 2048 texels), in
packages/app/public/city/vehicles/:
- `<key>.glb`: the near version (style `veh-<body>`), the phone's `-lite` and the far `-far`, on the city kit's
  palette like vehicle-props.glb (the engine merges it with the props files, `mergeCityProps`); the near model's
  extras name its close-up's file (`closeUp`), which the engine loads when a car of the look comes near;
- `<key>-hi.glb`: the close-up on its own skin (`city_vehicle_atlas`: a cell per material of the source), its
  wheels and driver's door as parts of their own at its end (`city_vehicle_wheels`, `city_vehicle_doors`).

The source keeps its shape: its triangles fitted to the body as vehicle-props.glb's (`city_vehicles.fit`, the
height the real car's or in proportion to the length), simplified per material by meshoptimizer's attribute-aware
quadrics with the skin's UVs and the normals weighing in, part by part (`city_vehicle_simplify`), never in the game:
twice, to the near versions' budget (`budget`, their bytes as before the close-ups of 12 thousand) and to the
close-up's (`hi`). A discrete LOD with a triangle budget per level (Luebke et al., "Level of Detail for 3D Graphics",
2002), the levels simplified from the source each, not one from the other: the near versions keep their file.
Its wheels are rebuilt as solids of revolution on the source's axles (`city_vehicle_rebuilt_wheels`), the face a
drawn rim (`city_vehicle_trims.fuchs`). A source with no cabin gets one built after the real
car's plan (`city_vehicle_cabin`), its own seats' backs and steering wheel left out. Its stickers, number plate
letters, badges and air freshener are left out (no brands), its roof aerial too (above the body's height).

Usage: python3 -I tools/city_kit.py --looks DIR --out DIR (DIR as filled by tools/assets/fetch.mjs; --out the
folder of the vehicles' files).
"""
import io, os, zlib
import numpy as np
from PIL import Image
import city_vehicle_accents as accents
from city_ccby import flat_normals, weld
from city_vehicle_accent_cells import skin_cells
from city_kit_gltf import png_bytes, scene_triangles, write_glb
from city_vehicle_glass import with_glass
from city_kit_palette import GRID, SWATCHES, palette_images, swatch_uv
from city_qem import qem_simplify, qem_simplify_attributes
from city_street_e2 import is_ccby
from city_vehicle_atlas import BODY, MARGIN, body_image, cell_uv, compose
from city_vehicle_blender import occluded
from city_vehicle_cabin import cabin
from city_vehicle_doors import cut_door
from city_vehicle_lamps import lamp_pieces, lamps as rebuilt_lamps
from city_vehicle_look_table import LOOKS
from city_vehicle_rebuilt_wheels import HI_SEGMENTS, RIM, WHEEL_SEGMENTS, rebuilt_wheels, round_wheels, wheel_meshes
from city_vehicle_rim import face as rim_face
from city_vehicle_simplify import simplified
from city_vehicle_trims import carpet, dial, fuchs, leather
from city_vehicle_skin import skin_model
from city_vehicle_wheels import _pieces, wheels as find_wheels
from city_props import to_srgb
from city_vehicles import GLOWS, MAX_TRIS, SIZE, WHEELS, fit, lods

Image.MAX_IMAGE_PIXELS = None

# The close-up's triangles: the decision of 4.12 asks some 12 thousand (at first some 2500); over this the bake stops.
HI_MAX = 12000
# The close-up's skin: its cells (`cells` of a look, texels of a 1024 square) this many times larger, the sources'
# textures read at up to as many times 1024 (the 930's up to 4096: none is smaller than its cell, none scaled up);
# its glow (the lamps' glass, blurred by the glow layer) at this side, a quarter of the memory.
SKIN_SCALE = 2
GLOW_SIDE = 1024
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
    the triangles of a rear wheel (tyre, rim and hub) for its face (`_rim_face`); and which are the lamp material's
    behind the small lenses (`lens`: the fog lamps' reflectors, `_small_lamps`)."""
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
    behind = np.zeros(len(P), bool)
    if 'lens' in opts:
        lens, count = opts['lens']
        idx = np.flatnonzero(names == lens)
        pieces = sorted(_pieces(P[idx]), key=lambda g: -np.linalg.norm(np.ptp(P[idx[g]].reshape(-1, 3), 0)))
        lamp, c = next(m for m, r in opts['roles'].items() if r == 'lamp'), P.mean(1)
        for g in pieces[count:]:
            names[idx[g]] = next(m for m, r in opts['roles'].items() if r == 'glass-dark')
            # The lamp's own triangles in its box, a fifth of its diagonal round it (its reflector, a few cm deep).
            v = P[idx[g]].reshape(-1, 3)
            lo, hi = v.min(0), v.max(0)
            m = 0.2 * np.linalg.norm(hi - lo)
            behind |= (names == lamp) & np.all((c > lo - m) & (c < hi + m), 1)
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
    return P[keep], N[keep], uv[keep], names[keep], found, j, blob, rim, behind[keep]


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
    middle (flat cells), under a name of its role; the options with those names' roles. At the options'
    `lamp_segments` round (the close-up's of 12 thousand triangles), else the near versions' `SEGMENTS`."""
    T, cells, roles = rebuilt_lamps(opts['lamps'], opts.get('lamp_segments'))
    uv = np.concatenate([cell_uv(np.full((1, 3, 2), 0.5), opts['cells'][c][0]) for c in cells])
    names = np.array([f'rebuilt:{r}' for r in roles])
    opts = {**opts, 'roles': {**opts['roles'], **{f'rebuilt:{r}': r for r in set(roles)}}}
    return np.concatenate([HP, T]), np.concatenate([HN, flat_normals(T)]), np.concatenate([HUV, uv]), np.concatenate([HM, names]), opts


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


def _small_lamps(P, N, uv, names, UV, behind, opts):
    """The close-up's material names and skin UVs: the lamp material's triangles `behind` the small lenses (the
    930's fog lamps' chrome reflectors) on the windows' dark glass with their lenses, whatever the close-up's
    `speck` keeps. At its 1e-3 they came through on the self-lit headlight cell: two white blotches under the
    bumper by night, grey by day (the verifier's review of #1361; the palette's versions leave them out, their
    bytes as they were)."""
    if not behind.any():
        return names, UV
    names = names.copy()
    names[behind] = next(m for m, r in opts['roles'].items() if r == 'glass-dark')
    return names, _skin_uvs(P, N, uv, names, opts)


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


def _skin(j, blob, opts, rim=None, scale=1):
    """The close-up's skin (`city_vehicle_atlas.compose`): each material's texture times its colour in its cell, the
    body's from the clear coat's map (tinted; flat without one), the lamps' glass self-lit, the drawn cells
    (`city_vehicle_trims`: the wheel's Fuchs face, or the source's own wheel `rim` drawn by `city_vehicle_rim`, the
    gauges' dial, the seats' leather, the carpet), the parts without a texture flat (the look's `flat` first).

    At `scale` times the cells' texels (`SKIN_SCALE`: the close-up of 12 thousand triangles, 4.12), the UVs as they
    are (each cell the same share of the skin); the sources' textures read at up to `scale` x 1024 texels, the drawn
    cells drawn at their new size, the glow at `GLOW_SIDE` (`compose`)."""
    mats = {m.get('name', ''): m for m in j['materials']}
    lamp = next(m for m, r in opts['roles'].items() if r == 'lamp')
    drawn = {'wheel': lambda s: fuchs(s, RIM), 'gauge': dial, 'leather': leather, 'carpet': carpet}
    if rim is not None:
        P, N, colours, f = rim
        drawn['wheel'] = lambda s: rim_face(P, N, colours, f['axle'], f['radius'], 1 if f['axle'][0] > 0 else -1, s)
    flat, glow_at = opts.get('flat', {}), {**GLOW_AT, **opts.get('glow_at', {})}
    factor = lambda name: to_srgb(np.asarray(mats[name].get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])[:3]))
    entries, extra = [], skin_cells(opts, scale, MARGIN)
    for name, (cell, code, gain) in opts['cells'].items():
        cell, lit = tuple(scale * v for v in cell), None
        if name in extra:
            image, color, lit = extra[name]
        elif name in flat:
            image, color = None, flat[name]
        elif name == 'paint':
            coat = _image(j, blob, mats[opts['coat']], 512 * scale) if opts['coat'] else None
            image, color = (body_image(coat), (1, 1, 1)) if coat is not None else (None, (BODY,) * 3)
        elif name in ('lamp', 'lamp-housing', 'lamp-tail'):
            image, color = _image(j, blob, mats[lamp], 1024 * scale), factor(lamp)
        elif name in drawn:
            image, color = drawn[name](cell[2]), (1, 1, 1)
        elif name in FLAT:
            image, color = None, FLAT[name]
        else:
            image, color = _image(j, blob, mats[name], 1024 * scale), factor(name)
        if image is not None and (image.shape[1] < cell[2] or image.shape[0] < cell[3]):
            print(f'  skin cell {name}: {image.shape[1]} x {image.shape[0]} scaled up (Lanczos) to {cell[2]} x {cell[3]}')
        entries.append({'cell': cell, 'image': image, 'color': tuple(color), 'code': code, 'gain': gain, 'glow_at': glow_at.get(name, 0.35), 'lit': lit})
    return compose(entries, 1024 * scale, GLOW_SIDE)


def _cabin_parts(opts, door):
    """The built cabin (`city_vehicle_cabin`) as the body's and the driver's door's triangles, normals and skin
    UVs, the door lined from its skin `door` (its glass left out) and its window frame's outward faces over the
    belt; empty for a look whose source has its own."""
    if 'cabin' not in opts:
        return [(np.zeros((0, 3, 3)), np.zeros((0, 3, 3)), np.zeros((0, 3, 2)))] * 2
    n = np.cross(door[:, 1] - door[:, 0], door[:, 2] - door[:, 0])
    frame = door[(door.mean(1)[:, 1] > opts['cabin']['belt']) & (n[:, 0] > 0)]
    out = []
    # The card, its edges and the opening's seal along the door's own line (its outline's panel, 6.12).
    for T, C, U in cabin({**opts['cabin'], 'line': opts['door'][0]}, opts['seat'], door, frame):
        uv = np.zeros(U.shape)
        for name in set(C.tolist()):
            uv[C == name] = cell_uv(U[C == name], opts['cells'][name][0])
        out.append((T, flat_normals(T), uv))
    return out


def _aperture_seal(V, names, opts):
    """The close-up's pieces (`cut_door`'s [T, 3, 8]: positions, normals, UVs; `names` their materials) with the paint
    of the front pillars' rear faces (over the belt, at the sides, facing back: the door's aperture) on the black
    cell, as a door's seal is on a real car, and which to keep: not the paint's flanges round the windscreen's foot
    (ahead of the door's card, short of the wings by the bonnet, over the belt less 10 cm) facing in or back, loose
    splinters only the cabin sees. From the seat the 930's showed a strip of paint up its A-pillar once the close-up
    kept the faces, and on the sedan's body (her eye lower in the stretched car) the splinters by the mirror's foot
    (12 thousand triangles, the coordinator's review of 4.12). The doors' tops along the belt (inboard of the cabin's
    side or facing in) are on the black cell too: the 930's showed a 6 cm strip of paint over its door card, the
    Datsun's a strip facing in over hers."""
    keep = np.ones(len(V), bool)
    if 'cabin' not in opts:
        return V, keep
    T = V[..., :3]
    c = T.mean(1)
    # The way it is wound (the renderer culls by it), not its corners' normals: a face the simplification folded
    # back keeps the pillar's outward normals.
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    paint = np.array([opts['roles'][m] == 'paint' for m in names])
    side = paint & (np.abs(c[:, 0]) > 0.4) & (c[:, 2] > -0.2)
    cab = opts['cabin']
    back = side & (c[:, 1] > cab['belt'] + 0.05) & (n[:, 2] < -0.4)
    flange = side & (c[:, 1] > cab['belt'] - 0.1) & (c[:, 2] < cab['door'][1] - 0.15) & ((n[:, 0] * np.sign(c[:, 0]) < -0.3) | (n[:, 2] < -0.4))
    # The doors' tops along the belt, inboard of the cabin's side or facing in: a real car's window sill is a black cap.
    sill = paint & (np.abs(c[:, 0]) > 0.4) & (np.abs(c[:, 1] - cab['belt']) < 0.04) \
        & ((np.abs(c[:, 0]) < cab['side'] + 0.02) | (n[:, 0] * np.sign(c[:, 0]) < -0.5)) \
        & (c[:, 2] > cab['door'][0] - 0.05) & (c[:, 2] < cab['door'][1] + 0.02)
    out = V.copy()
    dark = back | sill
    out[dark, :, 6:8] = cell_uv(np.full((int(dark.sum()), 3, 2), 0.5), opts['cells']['black'][0])
    keep[flange & ~dark] = False
    return out, keep


def _close_up(key, HP, HN, HUV, HM, wheels, opts, credit):
    """The close-up model: its body with the driver's door cut out (`cut_door`, along the look's outline) and the
    built cabin, then the four wheels in the simulation's order, then the door with its card, as `skin_model`
    parts; and its node extras."""
    glass = np.array([opts['roles'][m] == 'glass-dark' for m in HM])
    # The source's door a part of its own: each piece whole (`own`, 6.12: no strip of the wing sliced off with it).
    V2, src, door = cut_door(np.concatenate([HP, HN, HUV], -1), glass, None, opts['door'], opts['side'], None, HM)
    V2, kept = _aperture_seal(V2, HM[src], opts)
    V2, src, door = V2[kept], src[kept], door[kept]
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


def _lite(P, roles, target, _reduce, height=None, spare=0):
    """The phone's version (`city_vehicles.reduce` with no bound on the error): its lamps and tyres on their own,
    then the rest on what they leave. A source car of many small parts (lamps of a few pieces each, trims) holds
    the quadrics' error at its default over the phone's budget. With `height` (a look's `lite_height`), the rest
    with its corners' height as an attribute of that weight (`_rest_by_height`); `spare` triangles taken off the
    headlights' and the tyres' shares for a look's accents (`city_vehicle_accents.lite`; off the rest's, from 12 of
    them on, the 930's lost its driver's door's panel)."""
    lamps = target // LITE_LAMPS // 2
    groups = [(lambda r: r == 'headlight', lamps - spare // 2), (lambda r: r in GLOWS, lamps), (lambda r: r in WHEELS[0], target // WHEELS[1] - (spare + 1) // 2)]
    rest = np.ones(len(P), bool)
    outP, outR = [], []
    for test, budget in groups:
        sel = np.array([test(r) for r in roles]) & rest
        rest &= ~sel
        if sel.any():
            Q, R = qem_simplify(P[sel], [r for r, k in zip(roles, sel) if k], budget, 1.0)
            outP.append(Q)
            outR += R
    simplify = (lambda Q, R, t: _rest_by_height(Q, R, t, height)) if height else (lambda Q, R, t: qem_simplify(Q, R, t, 1.0))
    Q, R = simplify(P[rest], [r for r, k in zip(roles, rest) if k], target - spare - sum(len(q) for q in outP))
    return np.concatenate(outP + [Q]), outR + R


def _rest_by_height(P, roles, target, weight):
    """`P` [T, 3, 3] down to `target` by meshoptimizer's attribute-aware quadrics with each corner's height an
    attribute of `weight` and its role a seam of no weight: a collapse that lowers a vertex costs more, so a gently
    curved roof's crown is kept (the Datsun's phone version lost 8 cm of it, 1.284 m against 1.365, verifier of
    PR #1352); the roles' seams as `qem_simplify`'s first pass keeps them."""
    names = sorted(set(roles))
    rid = np.repeat(np.array([names.index(r) for r in roles], float)[:, None, None], 3, 1)
    Q, A = qem_simplify_attributes(P, np.concatenate([P[..., 1:2], rid], -1), target, [weight, 0.0], 1.0)
    return Q, [names[int(round(a))] for a in A[:, 0, 1]]


def _baked(P, N, UV, names, keep, rebuilt, body, opts, segments):
    """The source fitted to its body, its kept triangles simplified to the options' budgets (`city_vehicle_simplify`)
    and fitted again, the wheels rebuilt at `segments` round, the lamps rebuilt: the body's triangles, normals, UVs
    and names, the wheels' triangles, normals, UVs and roles, and the options with the rebuilt lamps' roles."""
    WP, WN, WUV, wroles = wheel_meshes(rebuilt, opts, segments)
    unit = lambda n: n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
    # Into the body's frame (metres, front +z, ground y = 0): the normals by the inverse scale.
    centre, scale = _fit_xform(np.concatenate([P, WP]), body, opts.get('height'))
    P, N, WP, WN = (P - centre) * scale, unit(N / scale), (WP - centre) * scale, unit(WN / scale)
    HP, HN, HUV, HM = simplified(P[keep], N[keep], UV[keep], names[keep], opts)
    # Fitted again (the simplification leaves it a few millimetres short of its body), as the near ones are.
    centre, scale = _fit_xform(np.concatenate([HP, WP]), body, opts.get('height'))
    HP, HN, WP, WN = (HP - centre) * scale, unit(HN / scale), (WP - centre) * scale, unit(WN / scale)
    WP, WN = round_wheels(WP, WN)
    if opts.get('lamps'):
        HP, HN, HUV, HM, opts = _with_lamps(HP, HN, HUV, HM, opts)
    return (HP, HN, HUV, HM), (WP, WN, WUV, wroles), opts


def build_look(folder, out_dir, key, body, src, opts):
    """`<key>.glb` and `<key>-hi.glb` of one look in `out_dir`: the palette's versions (near, phone, far) out of the
    body simplified to its `budget`, as before the close-ups of 12 thousand triangles, and the close-up out of the
    body simplified anew to its `hi` options' (`HI_MAX`, the user's decision of 4.12), its skin `SKIN_SCALE` times
    the near versions' cells."""
    P, N, uv, names, found, j, blob, rim, behind = _source(folder, src, opts)
    rebuilt = rebuilt_wheels(P, found)
    UV = _skin_uvs(P, N, uv, names, opts)
    # The cabin's and the lamps' boxes in the body's frame (the near versions' fit).
    centre, scale = _fit_xform(np.concatenate([P, wheel_meshes(rebuilt, opts)[0]]), body, opts.get('height'))
    fitted = (P - centre) * scale
    keep = _cabin_drop(fitted, names, opts) & ~lamp_pieces(fitted, opts.get('lamps'))
    # The close-up's own (`hi`'s `cabin_drop`, the Datsun's floor pan): the near versions keep those pieces.
    hi_keep = keep & _cabin_drop(fitted, names, opts['hi'])
    names = _split(fitted, names, opts)
    credit = src[0] if is_ccby(src[0]) else None
    hi_names, hi_UV = _small_lamps(P, N, uv, names, UV, behind, opts)
    (HP, HN, HUV, HM), (WP, WN, WUV, _), hi_opts = _baked(P, N, hi_UV, hi_names, hi_keep, rebuilt, body, {**opts, **opts['hi']}, HI_SEGMENTS)
    if opts.get('accents'):
        HP, HN, HUV, HM = accents.close_up(HP, HN, HUV, HM, hi_opts)
    # Its panes together and their tint (ADR-0131 stage 3a).
    hi, hi_extras = with_glass(*_close_up(key, HP, HN, HUV, HM, (WP, WN, WUV), hi_opts, credit))
    color, glow = _skin(*occluded(j, blob, fitted[hi_keep], uv[hi_keep], names[hi_keep], lambda: (wheel_meshes(rebuilt, opts, HI_SEGMENTS)[0] - centre) * scale, opts), opts, rim, SKIN_SCALE)
    albedo, palette_glow = palette_images()
    dst = os.path.join(out_dir, f'{key}-hi.glb')
    write_glb([hi], png_bytes(albedo), png_bytes(palette_glow), dst, {hi['key']: hi_extras}, SWATCHES, GRID, [(f'skin:{key}', color), (f'skin-glow:{key}', glow)])
    print(f"{hi['key']:24s} verts {len(hi['pos']):5d} tris {len(hi['ind']) // 3:5d} door {hi_extras.get('door')} file {os.path.getsize(dst) // 1024} KB")
    # The palette's versions out of the body at its near budget and the wheels: near, phone, far.
    (HP, HN, HUV, HM), (WP, WN, WUV, wroles), opts = _baked(P, N, UV, names, keep, rebuilt, body, opts, WHEEL_SEGMENTS)
    hroles = [_role(m, p, n, opts) for m, p, n in zip(HM, HP, HN)]
    striped = None
    if opts.get('accents'):
        SP, sroles = accents.palette(HP, HN, HUV, HM, hroles, opts)
        striped = (np.concatenate([SP, WP]), sroles + wroles)
    models, extras = [], {}
    near, lite, far = accents.versions(opts.get('accents'), lambda Q, R, t, spare=0: _lite(Q, R, t, None, opts.get('lite_height'), spare), striped)
    for k, Q, r in lods(key, np.concatenate([HP, WP]), hroles + wroles, lite=lite, far=far, near=near):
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

