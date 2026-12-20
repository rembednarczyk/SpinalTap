"""The street's vehicles of ADR-0058 stage 4 in packages/app/public/city/vehicle-props.glb, on the city kit's
swatch palette like the other props files (the engine loads it after them and merges them, `mergeCityProps`).

The sim's vehicles keep their bodies (`VEHICLE_SIZE` in packages/core/src/ports/types.ts, `SIZE` here; a test
holds the two together): a vehicle model is a look the renderer picks for a body, fitted to it; a new body only
for a look whose real car fits none of them (`datsun`, ADR-0058, 4.12). Near models, one per look, style `veh-<body>`:
- `veh-koziol`: the Kozioł GT (the user's decision of 6.12), 4d_Bob's Cyberpunk car (CC-BY 4.0, E5 of the user's second pack), a hatchback's body;
- `veh-dirty`: 3D Error 404's Dirty car (CC-BY 4.0, E5), an old saloon, a sedan's body;
- `veh-suv`, `veh-pickup`: Kenney Car Kit's SUV and pickup (CC0), a van's body;
- `veh-garbage`: Kenney Car Kit's garbage truck (CC0), a delivery's body;
- `veh-trolleybus`: Yo.Ri's РоАЗ-5236 (CC-BY 4.0, the user's pack of 4.12), a 12 m city bus as Lublin's
  trolleybus in the livery of MPK Lublin (`city_vehicle_livery`), the roof's gear and the booms drawn by the engine.
Each near model also has `<key>-lite` (the phone's, style `veh-lite`) and `<key>-far` (style `veh-far`, a few
boxes after its silhouette, slice by slice along its length); so have the city kit's own cars (`car-sedan`...,
read from packages/app/public/city/city-kit.glb itself), whose near models stay in the kit.

Colours per triangle: Kenney's from its colormap (`city_kit.car_roles`), a textured model's by the value of its
mean texel (`bands`; emissive texels become the nearest neon; with `settle` smoothed over its mesh), the
trolleybus's by its livery's bands cut into its mesh (`city_vehicle_livery`). The `paint` swatch is tinted per
vehicle by the engine; the trolleybus's livery is tinted by swatch (`paint` white, `wall` red, `wall-dark` green).
Node `extras`: {"size", "styles", "credit": source id for CC-BY}; a near model with a close-up names its file, "closeUp";
a near model with rear lamps has its reversing lamps as its last vertices, "reverse" (`city_vehicle_reverse`, ADR-0134).
The close-ups (`<key>-hi`, the Kozioł GT's and the trolleybus's) go to files of their own, `vehicles/<key>-hi.glb`
next to the props file, with their skins (ADR-0131, the user's decision of 18.12: the props file keeps its limit); the
trolleybus's is its near version with a plain inside on the palette (`city_vehicle_trolleybus_inside`, stage 2).

Usage: python3 -I tools/city_kit.py --vehicles DIR --out DIR (DIR as filled by tools/assets/fetch.mjs).
"""
import os, zlib
import numpy as np
from PIL import Image
from city_ccby import flat_normals, weld
from city_qem import qem_simplify
from city_kit import car_roles
from city_kit_gltf import accessor, png_bytes, read_glb, scene_triangles, write_glb
from city_kit_palette import GRID, SWATCHES, hsv, palette_images, swatch_uv
from city_props import material_image, nearest_neon, texel_mean
from city_street import box_tris
from city_street_e2 import drop_specks, is_ccby
from city_vehicle_roles import settle_roles
from city_vehicle_reverse import REVERSE_TRIS, with_reverse
from city_vehicle_skin import fitted_normals, skin_images, skin_model
from city_vehicle_wheels import wheels
from city_vehicle_doors import cut_door
from city_vehicle_koziol_cabin import with_cabin
from city_vehicle_closeups import close_up_path, write_close_ups
from city_vehicle_trolleybus_inside import build as trolleybus_close_up
from city_vehicle_livery import far as livery_far, lite as livery_lite, near as livery_near, trolleybus as livery_trolleybus

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, '..', 'packages', 'app', 'public', 'city', 'city-kit.glb')

# VEHICLE_SIZE of packages/core/src/ports/types.ts as (width, height, length), metres.
SIZE = {
    'sedan': (1.82, 1.45, 4.5), 'hatchback': (1.75, 1.4, 4.1), 'taxi': (1.82, 1.6, 4.6),
    'van': (1.95, 1.95, 5.0), 'delivery': (2.05, 2.45, 5.8), 'trolleybus': (2.55, 3.4, 12.0),
    'datsun': (1.63, 1.375, 4.46), 'tessen-hover': (2.24, 1.88, 4.6), 'cyber-hover': (2.14, 2.13, 4.7),
}
# The trolleybus's body up to its roof; the roof's gear and the booms above are the engine's.
TROLLEY_BODY = 3.05

CYBER = ('sketchfab-cyberpunk-car', 'cyberpunk_car.glb')
DIRTY = ('sketchfab-dirty-car', 'dirty_car.glb')
KENNEY = 'kenney-car-kit-2'
BUS = ('sketchfab-city-bus-5236', 'city_bus_-_rigged__-5236.glb')

# A textured car by the value of its mean texel: (upper bound, role) in turn.
CYBER_BANDS = [(0.06, 'tyre'), (0.1, 'trim'), (0.16, 'paint'), (0.25, 'metal'), (9, 'trim-light')]
DIRTY_BANDS = [(0.12, 'tyre'), (0.3, 'trim'), (0.45, 'metal'), (9, 'paint')]

# key, body, source, file, yaw (deg about Y, front to +Z), options
#   bands: value bands of a textured model; materials: material name -> role (or 'bands:<list>' by value)
#   livery: the trolleybus's own roles and far version (`city_vehicle_livery`); wheels: (roles, share) as `WHEELS`
#   lights: the role whose front half is headlight, rear half taillight
#   headlamps: (roles, (|x| from, to), (y from, to)): its triangles of those roles facing ahead in that box within
#     `LAMP_DEPTH` of its front (fitted, metres) are its headlights, kept whole in every version (lamps in its texture)
#   glass: (lowest height share, highest |normal y|, z share range) where the paint above the belt is glass
#   roof: role of the up-facing triangles of the top tenth
#   proportional: its height scaled as its length (not stretched to the body's)
#   settle: its roles settled over its mesh (dark rims, no specks; `city_vehicle_roles`)
#   skin: its close-up `-hi` whole on its own UVs and texture (`city_vehicle_skin`, user's notes of 21.11)
VEHICLES = [
    # Every vehicle of the street but the trolleybus wears it (decision of the user of 19.11), the nearest few in its close-up `-hi`: the whole of 4d_Bob's car, 11.4 thousand triangles (the user's decision of 21.11: the car is in plain view, the full 12 thousand).
    # Its headlights the two self-lit strips under the bonnet's edge (G-250: they came out neon, at night it showed none).
    ('veh-koziol', 'hatchback', CYBER, 180, {'proportional': True, 'bands': CYBER_BANDS, 'glass': (0.6, 0.85, (-0.3, 0.3)), 'high': 12000, 'settle': True, 'skin': True,
                                             'headlamps': (('neon-cyan',), (0.38, 0.68), (0.4, 0.48))}),
    # Its headlights the grey glass either side of the grille (G-250: by value they were metal).
    ('veh-dirty', 'sedan', DIRTY, 0, {'proportional': True, 'bands': DIRTY_BANDS, 'materials': {'large_car_glass_mat': 'glass-dark', 'large_car_wheels_mat': 'tyre'},
                                      'headlamps': (('metal',), (0.4, 0.66), (0.56, 0.73))}),
    ('veh-suv', 'van', (KENNEY, 'x/Models/GLB format/suv.glb'), 0, {'kenney': True}),
    ('veh-pickup', 'van', (KENNEY, 'x/Models/GLB format/truck.glb'), 0, {'kenney': True}),
    ('veh-garbage', 'delivery', (KENNEY, 'x/Models/GLB format/garbage-truck.glb'), 0, {'kenney': True}),
    # РоАЗ-5236 in MPK Lublin's livery (4.12): 843 triangles of body cut by its bands, wheels and lamps, near some 2 thousand.
    ('veh-trolleybus', 'trolleybus', BUS, 0, {'livery': True, 'near': 2000, 'wheels': (('tyre', 'metal'), 4)}),
]
# The city kit's own cars (front -Z in the kit): their phone and far versions.
KIT_CARS = [('car-sedan', 'sedan'), ('car-hatchback', 'hatchback'), ('car-taxi', 'taxi'), ('car-van', 'van'), ('car-delivery', 'delivery')]

NEAR_TRIS, LITE_TRIS = 2500, 350
MAX_TRIS = 3750
# The welded model may come out a little over its target (the lamps, neon and tyres are reduced on their own).
MAX_OVER = 1.5
# How deep behind its front a car's headlamps lie (m): the old saloon's dashboard behind its windscreen is metal facing ahead too.
LAMP_DEPTH = 0.5


def turn(P, yaw):
    a = np.radians(yaw)
    R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    return (P.reshape(-1, 3) @ R.T).reshape(-1, 3, 3)


def band_role(v, bands):
    return next(r for top, r in bands if v < top)


def textured_roles(path, opts, tex=None):
    """Roles of a textured glTF car: emissive texels as neon, materials by name, the rest by value bands.
    With `tex` (a dict) it also gets the normals, the UVs and its first material's images (the skin's)."""
    P, N, mat, uv, j, blob = scene_triangles(path)
    mats = j.get('materials', [])
    folder = os.path.dirname(path)
    images = {}
    roles = []
    for t in range(len(P)):
        mi = int(mat[t])
        m = mats[mi] if mi >= 0 else {}
        if mi not in images:
            images[mi] = (material_image(j, blob, m, folder, 'base'), material_image(j, blob, m, folder, 'emissive'))
        base, em = images[mi]
        if tex is not None and 'base' not in tex:
            tex.update(base=base, emissive=em)
        named = opts.get('materials', {}).get(m.get('name', ''))
        bad = np.isnan(uv[t]).any()
        if em is not None and not bad and texel_mean(em, uv[t]).max() > 0.2:
            roles.append(nearest_neon(texel_mean(em, uv[t])))
            continue
        rgb = texel_mean(base, uv[t]) if base is not None and not bad else np.array([0.5, 0.5, 0.5])
        h, s, v = hsv(tuple(rgb))
        if named == 'tyre':
            roles.append('tyre' if v < 0.3 else 'metal')
        elif named:
            roles.append(named)
        elif s > 0.45 and v > 0.35 and (h * 360 >= 340 or h * 360 < 15):
            roles.append('taillight')
        elif s > 0.45 and v > 0.5 and 20 <= h * 360 < 55:
            roles.append('neon-amber')
        else:
            roles.append(band_role(v, opts['bands']))
    if tex is not None:
        tex.update(N=N, uv=uv)
    return P, roles


def kenney_roles(path):
    P, _, _, uv, _, _ = scene_triangles(path)
    tex = np.asarray(Image.open(os.path.join(os.path.dirname(path), 'Textures', 'colormap.png')).convert('RGB')).astype(np.float64) / 255
    h, w = tex.shape[:2]
    m = uv.mean(1)
    px = np.clip((m[:, 0] % 1) * w, 0, w - 1).astype(int)
    py = np.clip((m[:, 1] % 1) * h, 0, h - 1).astype(int)
    return P, car_roles(P, tex[py, px])


def fit(P, body, height=None):
    """Into the body's box per axis, foot on y = 0, centred on X/Z; `height` in place of the body's."""
    w, hgt, l = SIZE[body]
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    return (P - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])) * (np.array([w, height or hgt, l]) / (hi - lo))


def tidy(P, roles, opts):
    """Lights split front and back, the headlamps, glass above a sports car's belt, the roof's role."""
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    c = P.mean(1)
    n = flat_normals(P)[:, 0]
    lamp_roles, (x0, x1), (y0, y1) = opts.get('headlamps', ((), (0, 0), (0, 0)))
    out = []
    for t, r in enumerate(roles):
        if r == opts.get('lights'):
            r = 'headlight' if c[t, 2] > 0 else 'taillight'
        if r in lamp_roles and c[t, 2] > hi[2] - LAMP_DEPTH and n[t, 2] > 0.5 and x0 <= abs(c[t, 0]) <= x1 and y0 <= c[t, 1] <= y1:
            r = 'headlight'
        # A settled model's panes are its parts of their own (`city_vehicle_roles`): its body's paint stays paint.
        if 'glass' in opts and r == 'paint' and not opts.get('settle'):
            y0, ny, (za, zb) = opts['glass']
            zs = (c[t, 2] - lo[2]) / (hi[2] - lo[2]) - 0.5
            if c[t, 1] > lo[1] + y0 * (hi[1] - lo[1]) and abs(n[t, 1]) < ny and za <= zs <= zb:
                r = 'glass-dark'
        if 'roof' in opts and n[t, 1] > 0.9 and c[t, 1] > hi[1] - 0.1 * (hi[1] - lo[1]):
            r = opts['roof']
        out.append(r)
    return out


def far_lod(P, roles):
    """A few boxes after the silhouette: per slice along the length its body up to the belt and its cabin (glass)
    or load above, a dark skirt, the lamps front and back. Some 100-170 triangles."""
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    length, c = hi[2] - lo[2], P.mean(1)
    area = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1)
    roles = np.array(roles)
    slices = 3 if length < 6.5 else 5
    edges = np.linspace(lo[2], hi[2], slices + 1)
    out, out_roles = [], []

    def add(tris, role):
        out.append(tris)
        out_roles.extend([role] * len(tris))

    def dominant(sel):
        """The paint where it covers a fair share, else the most used role (lamps and tyres aside)."""
        acc = {}
        for r, a in zip(roles[sel], area[sel]):
            if r not in ('tyre', 'headlight', 'taillight'):
                acc[r] = acc.get(r, 0) + a
        if acc.get('paint', 0) >= 0.1 * sum(acc.values()):
            return 'paint'
        return max(acc, key=acc.get) if acc else 'paint'
    skirt = 0.3
    for z0, z1 in zip(edges[:-1], edges[1:]):
        sel = (c[:, 2] >= z0) & (c[:, 2] <= z1)
        if not sel.any():
            continue
        ys = P[sel][:, :, 1].reshape(-1)
        top = float(np.percentile(ys, 97))
        half = float(np.percentile(np.abs(P[sel][:, :, 0].reshape(-1)), 97))
        glass = sel & (roles == 'glass-dark')
        belt = float(np.percentile(c[glass, 1], 10)) if area[glass].sum() > 0.04 * area[sel].sum() else top
        belt = min(max(belt, skirt + 0.2), top)
        add(box_tris(0, skirt, (z0 + z1) / 2, 2 * half, belt - skirt, z1 - z0), dominant(sel & (c[:, 1] < belt)))
        if top - belt > 0.08:
            add(box_tris(0, belt, (z0 + z1) / 2, 2 * half * 0.9, top - belt, z1 - z0), 'glass-dark' if belt < top - 0.08 and glass.any() else dominant(sel & (c[:, 1] >= belt)))
    add(box_tris(0, 0, (lo[2] + hi[2]) / 2, (hi[0] - lo[0]) * 0.86, skirt, length * 0.9), 'tyre')
    for role, z in (('headlight', hi[2] + 0.01), ('taillight', lo[2] - 0.01)):
        sel = roles == role
        if not sel.any():
            continue
        y = float(c[sel, 1].mean())
        x = float(np.abs(c[sel, 0]).mean())
        for sx in (-1, 1):
            add(box_tris(sx * max(x, 0.3), y - 0.06, z, 0.3, 0.12, 0.04), role)
    return np.concatenate(out).astype(np.float64), out_roles


def kit_car(key):
    """A car of city-kit.glb as triangles and roles (its swatch by UV), turned front to +Z."""
    j, blob = read_glb(KIT)
    node = next(n for n in j['nodes'] if n.get('name') == key)
    pr = j['meshes'][node['mesh']]['primitives'][0]
    pos = accessor(j, blob, pr['attributes']['POSITION'])
    uv = accessor(j, blob, pr['attributes']['TEXCOORD_0'])
    ind = accessor(j, blob, pr['indices']).astype(np.int64).reshape(-1, 3)
    names = [s['name'] for s in j['asset']['extras']['swatches']]
    grid = j['asset']['extras']['grid']
    cell = np.floor(uv[ind].mean(1) * grid).astype(int)
    roles = [names[y * grid + x] for x, y in cell]
    return turn(pos[ind], 180), roles


def source(folder, key, src, yaw, body, opts, tex=None):
    """The fitted model and its roles; for a textured one with `tex` (a dict), its turned and fitted normals and
    its UVs and images too (the skin of its close-up, `city_vehicle_skin`)."""
    path = os.path.join(folder, src[0], src[1])
    if opts.get('livery'):
        P, roles = livery_trolleybus(path, opts['livery'] != 'plain')
    elif opts.get('kenney'):
        P, roles = kenney_roles(path)
    else:
        P, roles = textured_roles(path, opts, tex)
        if opts.get('settle'):
            roles = settle_roles(P, roles, opts.get('glass'))
    P = turn(P, yaw)
    if tex is not None and 'N' in tex:
        tex['N'] = turn(tex['N'], yaw)
        tex['turned'] = P
    height = TROLLEY_BODY if body == 'trolleybus' else None
    if opts.get('proportional'):
        # A low sports car stays low: its height scaled as its length, never above the body.
        flat = P.reshape(-1, 3)
        span = flat.max(0) - flat.min(0)
        height = min(SIZE[body][1], span[1] * SIZE[body][2] / span[2])
    P = fit(P, body, height)
    return P, tidy(P, roles, opts)


GLOWS = {name for name, _, kind in SWATCHES if kind == 'glow'}


# The wheels' roles simplified on their own and their share of the budget (a sixth): the tyres; the trolleybus's
# rims too, whose bolts and twin rear wheels would otherwise eat its body's budget.
WHEELS = (('tyre',), 6)


def reduce(P, roles, target, wheels=WHEELS, whole=()):
    """Quadric simplification (`city_qem`, meshoptimizer) with the lamps and neon (a tenth of the budget) and the
    tyres (a sixth) on their own: small or round, they would melt into the body, and the lamps are what shows at
    night. Vertex clustering tore the near and phone versions (holes, wedges, a wheel off; audit of 20.11).
    The roles `whole` are kept as they are: a few headlight triangles among hundreds of neon ones went with the
    glows' share on the phone (G-250)."""
    groups = [(lambda r: r in whole, len(P)), (lambda r: r in GLOWS, target // 10), (lambda r: r in wheels[0], target // wheels[1])]
    rest = np.ones(len(P), bool)
    outP, outR = [], []
    for test, budget in groups:
        sel = np.array([test(r) for r in roles]) & rest
        rest &= ~sel
        if sel.any():
            Q, R = qem_simplify(P[sel], [r for r, k in zip(roles, sel) if k], budget)
            outP.append(Q)
            outR += R
    # No specks to drop: edge collapse leaves none (the clustering did), and a roof or a pane is no speck.
    Q, R = qem_simplify(P[rest], [r for r, k in zip(roles, rest) if k], target - sum(len(q) for q in outP))
    return np.concatenate(outP + [Q]), outR + R


def lods(key, P, roles, high_tris=None, near_tris=NEAR_TRIS, far=far_lod, wheels=WHEELS, lite=None, near=None, whole=()):
    """The near, phone and far versions of a fitted model, and with `high_tris` its close-up `-hi`:
    (key, triangles, roles) each; `near` and `lite` make the near and phone's versions their own way (the
    trolleybus's livery); the roles `whole` unsimplified in each (`reduce`)."""
    near = near(P, roles, near_tris) if near else reduce(P, roles, near_tris, wheels, whole)
    lite = lite(P, roles, LITE_TRIS, lambda Q, r, t: reduce(Q, r, t, wheels, whole)) if lite else reduce(P, roles, LITE_TRIS, wheels, whole)
    far = far(P, roles)
    hi = [(f'{key}-hi', *reduce(P, roles, high_tris, wheels, whole))] if high_tris else []
    return [(key, *near), (f'{key}-lite', *lite), (f'{key}-far', *far), *hi]


def kept_models(path, keys):
    """The models `keys` (with their phone and far versions) as they stand in the file at `path`: for a
    vehicle whose source did not come down, its look is carried over unchanged (the quantized
    attributes read back exactly)."""
    j, blob = read_glb(path)
    out, extras = [], {}
    for n in j['nodes']:
        if n['name'].split('-lite')[0].split('-far')[0].split('-hi')[0] not in keys:
            continue
        prim = j['meshes'][n['mesh']]['primitives'][0]
        a = prim['attributes']
        out.append({'key': n['name'], 'pos': accessor(j, blob, a['POSITION']).astype(np.float32), 'nor': accessor(j, blob, a['NORMAL']),
                    'uv': accessor(j, blob, a['TEXCOORD_0']), 'ind': accessor(j, blob, prim['indices']).reshape(-1).astype(np.uint32),
                    'uv16': j['accessors'][a['TEXCOORD_0']]['componentType'] == 5123})
        extras[n['name']] = n['extras']
    # Their skins too (`city_vehicle_skin`): the images named after them.
    skins = []
    for im in j.get('images', []):
        name = im.get('name', '')
        if name.split(':')[-1] in keys and name.startswith(('skin:', 'skin-glow:')):
            v = j['bufferViews'][im['bufferView']]
            skins.append((name, bytes(blob[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']])))
    return out, extras, skins


def build_vehicles(folder, out_dir):
    out, extras = [], {}
    dst = os.path.join(out_dir, 'vehicle-props.glb')
    missing = [key for key, _, src, _, _ in VEHICLES if not os.path.isdir(os.path.join(folder, src if isinstance(src, str) else src[0]))]
    if missing:
        if not os.path.exists(dst):
            raise SystemExit(f'no source for {missing} and no {dst} to keep them from')
        print('kept from the file, their source missing:', ', '.join(missing))
        kept, kept_extras, kept_skins = kept_models(dst, set(missing))
        # The close-ups from their own files (ADR-0131, 18.12), once moved out of the props file.
        for key in missing:
            if os.path.exists(close_up_path(out_dir, f'{key}-hi')):
                hi, hi_extras, hi_skins = kept_models(close_up_path(out_dir, f'{key}-hi'), {key})
                kept, kept_skins = kept + hi, kept_skins + hi_skins
                kept_extras.update(hi_extras)
        out.extend(kept)
        extras.update(kept_extras)

    def emit(key, body, P, roles, styles, credit, max_tris=MAX_TRIS):
        # Fitted again: the simplification and the dropped specks (mirrors) leave it smaller than its body.
        flat = P.reshape(-1, 3)
        P = fit(P, body, min(flat[:, 1].max() - flat[:, 1].min(), TROLLEY_BODY if body == 'trolleybus' else SIZE[body][1]))
        flat = P.reshape(-1, 3)
        lo, hi = flat.min(0), flat.max(0)
        m = weld(key, P, flat_normals(P), roles, swatch_uv, max_tris)
        # The near versions' reversing lamps (ADR-0134 stage 2); not the phone's (each at its 350 triangles), nor the
        # trolleybus's (its close-up is built off its near version).
        m, lamps = with_reverse(m, P, roles, swatch_uv, max_tris) if styles[0] == f'veh-{body}' and body != 'trolleybus' else (m, {})
        size = [round(float(x), 3) for x in hi - lo]
        out.append(m)
        extras[key] = {'size': size, 'styles': styles, **({'credit': credit} if credit else {}), **lamps}
        print(f"{key:24s} verts {len(m['pos']):5d} tris {len(m['ind']) // 3:5d} size {size} roles {','.join(sorted(set(roles)))}")

    images = list(kept_skins) if missing else []
    for key, body, src, yaw, opts in VEHICLES:
        if key in missing:
            continue
        tex = {} if opts.get('skin') else None
        P, roles = source(folder, key, src, yaw, body, opts, tex)
        credit = src[0] if is_ccby(src[0]) else None
        high = opts.get('high')
        # Room in the near version for its reversing lamps (ADR-0134 stage 2), its budget kept.
        near = opts.get('near', NEAR_TRIS) - (REVERSE_TRIS if body != 'trolleybus' and 'taillight' in roles else 0)
        if tex:
            # The close-up whole, on its own UVs and texture (`city_vehicle_skin`): no swatches, no simplification.
            # Its wheels as parts of their own at its end, each turned by the engine about its axle (ADR-0097 §3).
            order, found = wheels(P)
            N = fitted_normals(tex['N'], tex['turned'], P)
            if order is None:
                m = skin_model(f'{key}-hi', P, N, tex['uv'])
            else:
                # The driver's door sliced out of the body along its outline (21.11): it opens upward in the engine.
                n_wheel = sum(w['tris'] for w in found)
                wheel_tris = order[len(order) - n_wheel:]
                in_wheel = np.zeros(len(P), bool)
                in_wheel[wheel_tris] = True
                V = np.concatenate([P, N, tex['uv']], -1)
                V2, src, is_door = cut_door(V, np.array([r == 'glass-dark' for r in roles]), in_wheel)
                # Body (cut), the wheels in their order (untouched: the same triangles), the door last.
                at_src = {int(t): i for i, t in enumerate(src) if in_wheel[t]}
                body2 = [i for i in range(len(V2)) if not is_door[i] and not in_wheel[src[i]]]
                order2 = np.array(body2 + [at_src[int(t)] for t in wheel_tris] + [i for i in range(len(V2)) if is_door[i]])
                tail = [w['tris'] for w in found] + ([int(is_door.sum())] if is_door.any() else [])
                m = skin_model(f'{key}-hi', V2[order2, :, :3], V2[order2, :, 3:6], V2[order2, :, 6:8], tail)
            flat = P.reshape(-1, 3)
            out.append(m)
            wheel_extras = {'wheels': [{'first': a, 'count': n, 'axle': w['axle'], 'radius': w['radius']} for (a, n), w in zip(m['parts'], found)]} if 'parts' in m else {}
            if 'parts' in m and len(m['parts']) > len(found):
                a, n = m['parts'][len(found)]
                wheel_extras['door'] = {'first': a, 'count': n}
            extras[m['key']] = {'size': [round(float(x), 3) for x in np.ptp(flat, 0)], 'styles': ['veh-hi'], 'skin': key, **wheel_extras, **({'credit': credit} if credit else {})}
            images += list(zip((f'skin:{key}', f'skin-glow:{key}'), skin_images(tex['base'], tex['emissive'], tex['uv'], roles)))
            print(f"{m['key']:24s} verts {len(m['pos']):5d} tris {len(m['ind']) // 3:5d} skin {key}")
            high = None
        far, lite, own = (livery_far, None, livery_near) if opts.get('livery') else (far_lod, None, None)
        if opts.get('livery'):
            # The phone's version of the body cut by its bands alone (`city_vehicle_livery.lite`).
            plain = source(folder, key, src, yaw, body, {**opts, 'livery': 'plain'})

            def lite(_P, _roles, target, _reduce, plain=plain):
                return livery_lite(*plain, target)
        whole = ('headlight',) if 'headlamps' in opts else ()
        for k, Q, r in lods(key, P, roles, high, near, far, opts.get('wheels', WHEELS), lite, own, whole):
            style = f'veh-{body}' if k == key else 'veh-hi' if k.endswith('-hi') else 'veh-lite' if k.endswith('-lite') else 'veh-far'
            emit(k, body, Q, r, [style], credit, int(high * MAX_OVER) if k.endswith('-hi') else max(MAX_TRIS, int(near * MAX_OVER)) if k == key else MAX_TRIS)
    for key, body in KIT_CARS:
        P, roles = kit_car(key)
        P = fit(P, body)
        for k, Q, r in lods(key, P, roles)[1:]:
            emit(k, body, Q, r, ['veh-lite' if k.endswith('-lite') else 'veh-far'], None)
    # The Kozioł GT's cabin built in its close-up (ADR-0131 stage 1), once: a lined one is kept as it is.
    for i, m in enumerate(out):
        if m['key'] == 'veh-koziol-hi':
            sk = dict(images)
            out[i], extras[m['key']], color, glow = with_cabin(m, extras[m['key']], sk['skin:veh-koziol'], sk['skin-glow:veh-koziol'])
            images = [(n, {'skin:veh-koziol': color, 'skin-glow:veh-koziol': glow}.get(n, b)) for n, b in images]
    # The trolleybus's close-up (ADR-0131 stage 2): its near version as it comes out and a plain inside, each bake.
    out = [m for m in out if m['key'] != 'veh-trolleybus-hi']
    hi, extras['veh-trolleybus-hi'] = trolleybus_close_up(next(m for m in out if m['key'] == 'veh-trolleybus'), extras['veh-trolleybus'])
    out.append(hi)
    albedo, glow = palette_images()
    out, images = write_close_ups(out, extras, images, out_dir, albedo, glow)
    write_glb(out, png_bytes(albedo), png_bytes(glow), dst, {k: e for k, e in extras.items() if not k.endswith('-hi')}, SWATCHES, GRID, images)
    print(dst, f'{os.path.getsize(dst) // 1024} KB', 'crc', format(zlib.crc32(open(dst, 'rb').read()), '08x'))
