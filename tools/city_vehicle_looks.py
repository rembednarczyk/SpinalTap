"""The looks of the street's cars with files of their own (ADR-0058, the user's decision of 4.12 "option 3": each
new look has its own close-up `-hi`, ~2500 triangles, with the seat's room, the driver's door and the wheels the
taking of a car uses), in packages/app/public/city/vehicles/:
- `<key>.glb`: the near version (style `veh-<body>`), the phone's `-lite` and the far `-far`, on the city kit's
  palette like vehicle-props.glb (the engine merges it with the props files, `mergeCityProps`); the near model's
  extras name its close-up's file (`closeUp`), which the engine loads when a car of the look comes near;
- `<key>-hi.glb`: the close-up on its own skin (`city_vehicle_atlas`: a cell per material of the source), its
  wheels and driver's door as parts of their own at its end (`city_vehicle_wheels`, `city_vehicle_doors`).

The source keeps its shape: its triangles fitted to the body as vehicle-props.glb's (`city_vehicles.fit`, the
height in proportion to the length), simplified per material by meshoptimizer's attribute-aware quadrics with
the skin's UVs and the normals weighing in (`city_qem.qem_simplify_attributes`), never in the game. Its wheels are
rebuilt as solids of revolution on the source's axles (radius and width the source's), their outer face a few
centimetres inside the wings (in the arches, flush with the side), straight ahead (the engine steers them), the
face drawn from the source's rim and tyre (`city_vehicle_atlas.bake_side`). Its stickers, number plate letters,
badges and air freshener are left out (no brands), its roof aerial too (above the body's height).

Usage: python3 -I tools/city_kit.py --looks DIR --out DIR (DIR as filled by tools/assets/fetch.mjs; --out the
folder of the vehicles' files).
"""
import io, os, zlib
import numpy as np
from PIL import Image
from city_ccby import flat_normals, weld
from city_kit_gltf import png_bytes, scene_triangles, write_glb
from city_kit_palette import GRID, SWATCHES, palette_images, swatch_uv
from city_qem import qem_simplify, qem_simplify_attributes
from city_street_e2 import is_ccby
from city_vehicle_atlas import bake_side, body_image, cell_uv, compose, planar_uv
from city_vehicle_doors import cut_door
from city_vehicle_skin import skin_model
from city_vehicle_wheels import _pieces, wheels as find_wheels
from city_props import to_srgb
from city_vehicles import GLOWS, MAX_TRIS, SIZE, WHEELS, fit, lods

Image.MAX_IMAGE_PIXELS = None

PORSCHE = ('sketchfab-porsche-911-930-turbo', 'free_1975_porsche_911_930_turbo.glb')

# key, body, source, options
#   roles: material -> role of the palette versions ('lamp': headlight ahead, taillight behind, its housing trim)
#   drop: materials left out; above: pieces reaching above this height (source units) left out (an aerial)
#   wheel: the tyre's and the rim's materials (rebuilt); coat: the clear coat whose map shades the body's cell
#   lens: (material, size): the lamps' clear glass, its pieces over the size (source units across) kept as the
#   headlights' self-lit glass (the reflectors behind face every way), the smaller ones (the indicators') left out
#   shell: (material, lowest y, width): the source's stand-in for a cabin, a closed black box from the belt to the
#   roof (its pieces of that material wholly above the lowest y and wider than the width), left out: it would cross
#   the driver at her chest; the seats' backs and the steering wheel under it stay
#   cells: material -> (x, y, w, h) texels of the skin, code, gain; budget: material -> close-up triangles
#   door: the driver's door seen from its side in the fitted frame, convex parts of (z, y) counter-clockwise;
#   door_cut: materials sliced along it besides the body and the glass (its window frame); side: x past which the
#   driver's side's skin lies (the file's +x, the game's left)
LOOKS = [
    # Lionsharp Studios' 930 Turbo (CC-BY 4.0, the user's pack of 4.12) on the hatchback's body (4.1 m, the real car 4.29 m).
    ('veh-porsche', 'hatchback', PORSCHE, {
        'roles': {'paint': 'paint', '930_plastics': 'trim', '930_chromes': 'metal', '930_lights': 'lamp', 'glass': 'glass-dark', 'black': 'dark', 'plate': 'trim-light',
                  '930_lights_refraction': 'headlight'},
        'drop': ('coat', 'material_0', '930_stickers', '930_wunderbaum'),
        'lens': ('930_lights_refraction', 0.15),
        'shell': ('black', 0.9, 1.2),
        'above': 1.6,
        'wheel': ('930_tire', '930_rim'),
        'coat': 'coat',
        'cells': {
            'paint': ((0, 0, 512, 512), 'tint', 1.0),
            '930_plastics': ((512, 0, 512, 512), 'lit', 1.25),
            'lamp': ((0, 512, 256, 256), 'glow', 1.0),
            'lamp-housing': ((256, 512, 256, 256), 'lit', 1.0),
            '930_chromes': ((512, 512, 256, 256), 'lit', 1.1),
            'wheel': ((768, 512, 256, 256), 'lit', 1.3),
            'glass': ((0, 768, 256, 256), 'lit', 0.55),
            'black': ((256, 768, 64, 64), 'lit', 1.0),
            'plate': ((320, 768, 64, 64), 'lit', 1.0),
            'tyre': ((384, 768, 64, 64), 'lit', 1.0),
            '930_lights_refraction': ((448, 768, 64, 64), 'glow', 1.0),
        },
        'budget': {'paint': 950, 'black': 220, '930_plastics': 330, '930_chromes': 220, 'glass': 110, '930_lights': 180, 'plate': 12, '930_lights_refraction': 60},
        # The door's panel below the belt, its window under the A-pillar and the mirror at its corner (convex parts).
        'door': [[(-0.47, 0.265), (0.70, 0.265), (0.70, 0.80), (-0.47, 0.80)],
                 [(-0.47, 0.80), (0.44, 0.80), (0.18, 1.12), (-0.47, 1.12)],
                 [(0.40, 0.80), (0.56, 0.80), (0.56, 0.89), (0.40, 0.89)]],
        'door_cut': ('930_plastics', '930_chromes'),
        'side': 0.55,
    }),
]

# Segments round a rebuilt wheel, and the share of its radius the rim's face takes.
WHEEL_SEGMENTS = 16
RIM = 0.62
# How far inside the wing a rebuilt wheel's outer face lies (source units).
WHEEL_INSET = 0.03
# The close-up's triangles: the decision of 4.12 asks some 2500; over this the bake stops.
HI_MAX = 3000
# Flat colours of the skin's cells without a texture (linear 0..1).
FLAT = {'black': (0.05, 0.05, 0.06), 'plate': (0.78, 0.8, 0.82), 'tyre': (0.07, 0.07, 0.08), '930_lights_refraction': (1.0, 0.96, 0.85)}
# Weights of the normals and the UVs in the close-up's simplification (meshoptimizer's attribute quadrics).
WEIGHTS = (0.02, 0.02, 0.02, 0.1, 0.1)
# A grille (`_grilles`): a piece of at least this many triangles with border edges over this share of them, and
# the share of its material's budget the grilles get.
GRILLE_TRIS, GRILLE_BORDER, GRILLE_SHARE = 2000, 0.1, 0.3
# The share of the phone's budget its lamps get (1 / this): a fifth, not `city_vehicles.reduce`'s tenth, so the round
# headlights keep a few triangles beside the rear's light bar (night, ADR-0058).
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
    corner = lambda b: (0 if (b[0][2] + b[1][2]) > 0 else 2) + (0 if (b[0][0] + b[1][0]) < 0 else 1)
    boxes.sort(key=corner)
    if [corner(b) for b in boxes] != [0, 1, 2, 3]:
        return None
    return [{'axle': [float(x) for x in (lo + hi) / 2], 'radius': float(hi[1] - lo[1]) / 2, 'width': float(hi[0] - lo[0])} for lo, hi in boxes]


def _source(folder, src, opts):
    """The source's kept triangles (materials of `roles`, the aerial and the dropped ones out), their normals, UVs and
    material names, its tyres' wheels (axle, radius, width), and the json and blob (its images)."""
    P, N, mat, uv, j, blob = scene_triangles(os.path.join(folder, src[0], src[1]))
    names = np.array([j['materials'][m].get('name', '') if m >= 0 else '' for m in mat])
    found = _tyres(P[names == opts['wheel'][0]])
    if found is None:
        raise SystemExit(f'{src[1]}: no four tyres')
    keep = ~np.isin(names, list(opts['drop']) + list(opts['wheel']))
    if 'shell' in opts:
        shell, low, wide = opts['shell']
        idx = np.flatnonzero(names == shell)
        for g in _pieces(P[idx]):
            v = P[idx[g]].reshape(-1, 3)
            if v[:, 1].min() > low and np.ptp(v[:, 0]) > wide:
                keep[idx[g]] = False
    if 'lens' in opts:
        lens, size = opts['lens']
        idx = np.flatnonzero(names == lens)
        for g in _pieces(P[idx]):
            keep[idx[g]] = np.linalg.norm(np.ptp(P[idx[g]].reshape(-1, 3), 0)) > size
    # The aerial: a piece reaching above the body (its foot on the wing included).
    kept = np.flatnonzero(keep)
    for g in _pieces(P[kept]):
        if P[kept[g]][..., 1].max() > opts['above']:
            keep[kept[g]] = False
    wheels_src = {'P': P[np.isin(names, list(opts['wheel']))], 'uv': uv[np.isin(names, list(opts['wheel']))], 'mat': mat[np.isin(names, list(opts['wheel']))]}
    return P[keep], N[keep], uv[keep], names[keep], found, wheels_src, j, blob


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


def _fit_xform(P, body):
    """The source's frame into the body's (`city_vehicles.fit`, the height in proportion to the length): an
    offset and a scale per axis."""
    w, hgt, length = SIZE[body]
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    span = hi - lo
    height = min(hgt, span[1] * length / span[2])
    centre = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])
    return centre, np.array([w, height, length]) / span


def _role(name, P, N, opts):
    """The palette role of a source triangle: its material's, a lamp a headlight facing ahead at the front, a
    taillight facing back at the rear, else its housing."""
    r = opts['roles'][name]
    if r != 'lamp':
        return r
    c, n = P.mean(0), N.mean(0)
    n = n / max(np.linalg.norm(n), 1e-12)
    return 'headlight' if c[2] > 0 and n[2] > 0.3 else 'taillight' if c[2] < 0 and n[2] < -0.3 else 'trim-light'


def _skin_uvs(P, N, uv, names, opts):
    """Each source triangle's UVs in its material's cell of the skin; a lamp's glass in the cell that shines, its
    housing in one that does not (one texture, two cells)."""
    cells = opts['cells']
    lamp = next(m for m, r in opts['roles'].items() if r == 'lamp')
    out = np.zeros(P.shape[:2] + (2,))
    lit = np.array([n == lamp and _role(n, p, q, opts) in ('headlight', 'taillight') for n, p, q in zip(names, P, N)])
    for name in set(names.tolist()):
        sel = names == name
        if name == lamp:
            out[sel & lit] = cell_uv(uv[sel & lit], cells['lamp'][0])
            out[sel & ~lit] = cell_uv(uv[sel & ~lit], cells['lamp-housing'][0])
        else:
            out[sel] = cell_uv(uv[sel], cells[name][0])
    return out


def _grilles(P):
    """Indices of the triangles of P [T, 3, 3] in grilles: pieces of over `GRILLE_TRIS` triangles whose border edges
    (each slot's rim) are over `GRILLE_BORDER` of their triangles. Edge collapse may not move a border off its line,
    so a grille keeps its thousands of triangles whatever the budget."""
    out = []
    for g in _pieces(P):
        if len(g) < GRILLE_TRIS:
            continue
        keys = {}
        ids = np.array([keys.setdefault(tuple(np.round(v, 5)), len(keys)) for v in P[g].reshape(-1, 3)]).reshape(-1, 3)
        e = np.sort(np.concatenate([ids[:, [0, 1]], ids[:, [1, 2]], ids[:, [2, 0]]]), 1)
        _, count = np.unique(e, axis=0, return_counts=True)
        if (count == 1).sum() > GRILLE_BORDER * len(g):
            out.append(g)
    return np.concatenate(out) if out else np.zeros(0, int)


def _simplified(P, N, UV, names, opts):
    """The close-up's body: each material down to its budget by attribute-aware quadrics (positions, normals, UVs),
    collapsing across the UV seams too (`Permissive`: the source's parts are cut in many UV islands); its grilles
    by vertex clustering, on a share of the budget by their triangles."""
    A = np.concatenate([N, UV], -1)
    outP, outA, outM = [], [], []
    left = set(names.tolist()) - set(opts['budget'])
    if left:
        raise SystemExit(f'no close-up budget for {sorted(left)}')
    for m, budget in opts['budget'].items():
        idx = np.flatnonzero(names == m)
        if not len(idx):
            continue
        grille = np.zeros(len(idx), bool)
        if opts['roles'][m] != 'paint':
            grille[_grilles(P[idx])] = True
        share = int(budget * GRILLE_SHARE) if grille.any() else 0
        parts = [(idx[~grille], budget - share, False), (idx[grille], share, True)]
        for sel, target, sloppy in parts:
            if not len(sel):
                continue
            Q, B = qem_simplify_attributes(P[sel], A[sel], target, WEIGHTS, 1.0, ('Permissive',), sloppy)
            print(f'  {m:16s}{" grille" if sloppy else "       "} {len(sel):6d} -> {len(Q):5d} (budget {target})')
            outP.append(Q)
            outA.append(B)
            outM += [m] * len(Q)
    A = np.concatenate(outA)
    n = A[..., :3] / np.maximum(np.linalg.norm(A[..., :3], axis=-1, keepdims=True), 1e-9)
    return np.concatenate(outP), n, A[..., 3:5], np.array(outM)


def _wheel_meshes(rebuilt, opts):
    """The rebuilt wheels' triangles, corner normals, skin UVs and palette roles: the faces drawn from the source's
    wheel (`cells['wheel']`), the tread and the inner face on the tyre's flat cell; the tread's normals radial."""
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


def _skin(j, blob, opts, wheel_src, rebuilt):
    """The close-up's skin (`city_vehicle_atlas.compose`): each material's texture times its colour in its cell, the
    body's from the clear coat's map (tinted), the lamps' glass self-lit, the wheel's face from the source's rear
    wheel seen from outside (`bake_side`, not steered), the parts without a texture flat."""
    mats = {m.get('name', ''): m for m in j['materials']}
    lamp = next(m for m, r in opts['roles'].items() if r == 'lamp')
    ax, r, _, _ = next(w for w in rebuilt if w[0][2] < 0)
    wP, wuv, wmat = wheel_src['P'], wheel_src['uv'], wheel_src['mat']
    c = wP.mean(1)
    near = (np.abs(c[:, 2] - ax[2]) < 1.2 * r) & (np.sign(c[:, 0]) == np.sign(ax[0]))
    textures = {int(m): _image(j, blob, j['materials'][int(m)], 1024) for m in set(wmat[near].tolist())}
    face = bake_side(wP[near], wuv[near], textures, wmat[near], ax, r, 256, float(np.sign(ax[0])))
    factor = lambda name: to_srgb(np.asarray(mats[name].get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])[:3]))
    entries = []
    for name, (cell, code, gain) in opts['cells'].items():
        if name == 'paint':
            image, color = body_image(_image(j, blob, mats[opts['coat']], 512)), (1, 1, 1)
        elif name in ('lamp', 'lamp-housing'):
            image, color = _image(j, blob, mats[lamp]), factor(lamp)
        elif name == 'wheel':
            image, color = face, (1, 1, 1)
        elif name in FLAT:
            image, color = None, FLAT[name]
        else:
            image, color = _image(j, blob, mats[name]), factor(name)
        entries.append({'cell': cell, 'image': image, 'color': tuple(color), 'code': code, 'gain': gain, 'glow_at': 0.35})
    return compose(entries)


def _close_up(key, HP, HN, HUV, HM, wheels, opts, credit):
    """The close-up model: its body with the driver's door cut out (`cut_door`, along the look's outline), then the
    four wheels in the simulation's order, then the door, as `skin_model` parts; and its node extras."""
    glass = np.array([opts['roles'][m] == 'glass-dark' for m in HM])
    V2, _, door = cut_door(np.concatenate([HP, HN, HUV], -1), glass, None, opts['door'], opts['side'], np.isin(HM, opts['door_cut']))
    WP, WN, WUV = wheels
    order, found = find_wheels(WP)
    if order is None:
        raise SystemExit(f'{key}: the rebuilt wheels are not four on the ground')
    P = np.concatenate([V2[~door][..., :3], WP[order], V2[door][..., :3]])
    N = np.concatenate([V2[~door][..., 3:6], WN[order], V2[door][..., 3:6]])
    UV = np.concatenate([V2[~door][..., 6:8], WUV[order], V2[door][..., 6:8]])
    tail = [f['tris'] for f in found] + ([int(door.sum())] if door.any() else [])
    m = skin_model(f'{key}-hi', P, N, UV, tail)
    if len(m['ind']) // 3 > HI_MAX:
        raise SystemExit(f'{key}-hi: {len(m["ind"]) // 3} triangles, over {HI_MAX}')
    extras = {'size': [round(float(x), 3) for x in np.ptp(P.reshape(-1, 3), 0)], 'styles': ['veh-hi'], 'skin': key,
              'wheels': [{'first': a, 'count': n, 'axle': w['axle'], 'radius': w['radius']} for (a, n), w in zip(m['parts'], found)],
              **({'credit': credit} if credit else {})}
    if door.any():
        a, n = m['parts'][len(found)]
        extras['door'] = {'first': a, 'count': n}
    return m, extras


def _lite(P, roles, target, _reduce):
    """The phone's version (`city_vehicles.reduce` with no bound on the error): its lamps and tyres on their own,
    then the rest on what they leave. A source car of many small parts (lamps of a few pieces each, trims) holds
    the quadrics' error at its default over the phone's budget."""
    groups = [(lambda r: r in GLOWS, target // LITE_LAMPS), (lambda r: r in WHEELS[0], target // WHEELS[1])]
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
    P, N, uv, names, found, wheel_src, j, blob = _source(folder, src, opts)
    rebuilt = _rebuilt_wheels(P, found)
    WP, WN, WUV, wroles = _wheel_meshes(rebuilt, opts)
    UV = _skin_uvs(P, N, uv, names, opts)
    # Into the body's frame (metres, front +z, ground y = 0): the normals by the inverse scale.
    centre, scale = _fit_xform(np.concatenate([P, WP]), body)
    unit = lambda n: n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
    P, N, WP, WN = (P - centre) * scale, unit(N / scale), (WP - centre) * scale, unit(WN / scale)
    HP, HN, HUV, HM = _simplified(P, N, UV, names, opts)
    # Fitted again (the simplification leaves it a few millimetres short of its body), as the near ones are.
    centre, scale = _fit_xform(np.concatenate([HP, WP]), body)
    HP, HN, WP, WN = (HP - centre) * scale, unit(HN / scale), (WP - centre) * scale, unit(WN / scale)
    hroles = [_role(m, p, n, opts) for m, p, n in zip(HM, HP, HN)]
    credit = src[0] if is_ccby(src[0]) else None
    hi, hi_extras = _close_up(key, HP, HN, HUV, HM, (WP, WN, WUV), opts, credit)
    color, glow = _skin(j, blob, opts, wheel_src, rebuilt)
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

