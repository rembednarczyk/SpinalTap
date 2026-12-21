"""Tessen's patrol car on repulsors (ADR-0116 stage 2): Karol Miklas's Merc Hovercar baked into
packages/app/public/city/vehicles/ as the look `veh-tessen` of the body `tessen-hover`, as the looks of
`city_vehicle_looks` are: `veh-tessen.glb` (near, `-lite` for the Low quality, `-far`, on the city kit's palette) and
`veh-tessen-hi.glb` (the close-up on its own skin of 2048 texels, the driver's door and the cabin she sits in, and the
other seat's door, ADR-0116 stage 5b2: the crew gets in and out on both sides).

The source is one skin for the whole car (no material per part, as the Porsche's and the Datsun's have), so its
parts are named by the skin's regions (`city_vehicle_hover_table.REGIONS`), by place and by colour. It is fitted
whole, one scale (4.60 m long), its four pods' undersides on the hover of `TESSEN_HOVER` (packages/core/src/world/
hover-spec.ts, read by `hover_spec`): the drawn pods where the physics' repulsors push (the test
`vehicle-hover-look.test.ts` holds them to it). Its yellow paint becomes the skin's tinted grey, the engine tinting it
in Tessen's navy (`VehicleVariant.livery`); the plates and the stars are left out (no brands). Tessen's dress
(ADR-0116 §7, question 8): red LED strips along the sills, "TESSEN" on both doors (close-up), a slim light bar on the
roof, red on the driver's side and cyan on the other, and the pods' glass rings lit, every light a cell of the skin's
glow or a glowing swatch: no material and no draw call of their own. The bar's halves are vertex ranges of their own at
the models' end (`beacon`), which the engine folds in turn to flash them (near and close-up; the far version's bar
shines whole). The close-up's pods are ranges of their own too (`pods`, the test's).

Patterns: a discrete LOD with a triangle budget per level (Luebke et al., "Level of Detail for 3D Graphics", 2002),
each level out of the source; a texture atlas with an emission channel (the skin's glow twin); a Flyweight fleet
(ADR-0050): the near versions on the shared palette mesh. Usage: python3 -I tools/city_kit.py --looks DIR --out DIR.
"""
import io, os, zlib
import numpy as np
from PIL import Image
from city_ccby import flat_normals, weld
from city_kit_gltf import png_bytes, read_model, scene_triangles, write_glb
from city_vehicle_glass import with_glass
from city_kit_palette import GRID, SWATCHES, palette_images, swatch_uv
from city_vehicle_accents import leds, split
from city_vehicle_cabin import cabin
from city_vehicle_doors import cut_door
from city_vehicle_atlas import cell_uv
from city_vehicle_blender import darkened
from city_vehicle_hover_skin import CELLS, SCALE, cell_of, flat_uv, skin, text_uv
from city_vehicle_hover_lods import palette_versions, ranges
from city_vehicle_simplify import simplified
from city_vehicle_skin import skin_model
from city_vehicle_wheels import _pieces
from city_vehicles import MAX_TRIS, SIZE
from city_street_e2 import is_ccby
import city_vehicle_hover_table as T

KEY, BODY = 'veh-tessen', 'tessen-hover'
HI_MAX = 12000


def _in(box, u):
    return (u[..., 0] >= box[0]) & (u[..., 0] < box[2]) & (u[..., 1] >= box[1]) & (u[..., 1] < box[3])


def hsv(rgb):
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = np.maximum(mx - mn, 1e-9)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, (mx - mn) / np.maximum(mx, 1e-9), mx


def is_paint(rgb):
    """The source's yellow paint (its dirt and shading in it), by colour."""
    h, s, v = hsv(rgb)
    return (s > 0.35) & (h > 20) & (h < 70) & (v > 0.25)


def base_texture(folder):
    j, blob = read_model(os.path.join(folder, *T.MERC))
    img = j['images'][j['textures'][j['materials'][1]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
    v = j['bufferViews'][img['bufferView']]
    return np.asarray(Image.open(io.BytesIO(blob[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')).astype(np.float64) / 255


def source(folder, tex):
    """The source's kept triangles in its own frame, their normals, UVs (0..1 of its skin) and parts: the plates and
    the stars left out, each triangle named by its skin's region, by place and by its colour (`tex`)."""
    P, N, mat, uv, j, _ = scene_triangles(os.path.join(folder, *T.MERC))
    names = np.array([j['materials'][m].get('name', '') if m >= 0 else '' for m in mat])
    uv = np.nan_to_num(uv) % 1.0
    keep = names != 'Plane_0'
    u = uv.mean(1) * 1024
    kept = np.flatnonzero(keep)
    for g in _pieces(P[kept]):
        if any(_in(b, u[kept[g]].mean(0)) for b in T.DROP):
            keep[kept[g]] = False
    P, N, uv, names, u = P[keep], N[keep], uv[keep], names[keep], u[keep]
    part = np.full(len(P), '', dtype=object)
    for name, box in T.REGIONS[::-1]:
        part[_in(box, u)] = name
    texel = tex[np.clip(u[:, 1].astype(int), 0, 1023), np.clip(u[:, 0].astype(int), 0, 1023)]
    c = P.mean(1)
    # The pods: the pieces of their region out at the corners, low; the rest of it the car's dark trims.
    pod = part == 'pod'
    idx = np.flatnonzero(pod)
    for g in _pieces(P[idx]):
        v = P[idx[g]].reshape(-1, 3)
        if np.abs(v[:, 0]).min() < 0.15 or v[:, 1].max() > 0.0:
            part[idx[g]] = 'dark'
    part[(part == 'pod') & (hsv(texel)[2] < 0.2)] = 'pod-dark'
    part[(part == 'headlamp') & (c[:, 2] < T.MIRRORS)] = 'mirror'
    rest = part == ''
    part[rest & is_paint(texel)] = 'paint'
    part[(part == '') & (hsv(texel)[2] < 0.16)] = 'dark'
    part[part == ''] = 'trim'
    # The source's clear material: the pods' glass rings, the headlamps' and the tail lamps' glass, the small lamps' caps.
    light = names == 'Material_light'
    part[light] = 'marker'
    idx = np.flatnonzero(light)
    for g in _pieces(P[idx]):
        v = P[idx[g]].reshape(-1, 3)
        if v[:, 1].max() < -0.1 and np.abs(v[:, 0]).min() > 0.25:
            part[idx[g]] = 'ring'
        elif np.ptp(v, 0).max() > 0.03 or _in_lamp(v.mean(0)[None], T.HEADLAMPS)[0] or _in_lamp(v.mean(0)[None], T.TAILLAMPS)[0]:
            part[idx[g]] = 'lens-head' if v[:, 2].mean() > 0 else 'lens-tail'
    # The headlamps' dark bowls round their lenses, facing ahead: the lamps' role (the source's lights are only their
    # small lenses).
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    ahead = n[:, 2] > 0.5 * np.linalg.norm(n, axis=1)
    part[(part == 'dark') & _in_lamp(c, T.HEADLAMPS) & ahead] = 'headlamp'
    return P, N, uv, part.astype(str)


def _in_lamp(c, box):
    """Whether points c [n, 3] (the source's frame) lie in a lamp's box (`T.HEADLAMPS`), either side."""
    (x0, y0, z0), (x1, y1, z1) = box
    return (np.abs(c[:, 0] - T.SOURCE_MID_X) > x0) & (np.abs(c[:, 0] - T.SOURCE_MID_X) < x1) & (c[:, 1] > y0) & (c[:, 1] < y1) & (c[:, 2] > z0) & (c[:, 2] < z1)


def fit(P, pods):
    """The fitted frame (see the module's text): one scale to the body's length, centred across and along, the pods'
    lowest on the hover. `pods`: which triangles are the pods'."""
    _, hover = T.hover_spec()
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    k = SIZE[BODY][2] / (hi[2] - lo[2])
    centre = np.array([(lo[0] + hi[0]) / 2, P[pods].reshape(-1, 3)[:, 1].min(), (lo[2] + hi[2]) / 2])
    return (P - centre) * k + np.array([0, hover, 0])


def _hits_down(P, x, z):
    """The highest surface of P over (x, z) (m), or -inf."""
    best = -np.inf
    a, b, c = P[:, 0], P[:, 1], P[:, 2]
    d = (b[:, 0] - a[:, 0]) * (c[:, 2] - a[:, 2]) - (c[:, 0] - a[:, 0]) * (b[:, 2] - a[:, 2])
    ok = np.abs(d) > 1e-12
    d = np.where(ok, d, 1)
    u = ((x - a[:, 0]) * (c[:, 2] - a[:, 2]) - (c[:, 0] - a[:, 0]) * (z - a[:, 2])) / d
    w = ((b[:, 0] - a[:, 0]) * (z - a[:, 2]) - (x - a[:, 0]) * (b[:, 2] - a[:, 2])) / d
    hit = ok & (u >= 0) & (w >= 0) & (u + w <= 1)
    if hit.any():
        best = float((a[hit, 1] + u[hit] * (b[hit, 1] - a[hit, 1]) + w[hit] * (c[hit, 1] - a[hit, 1])).max())
    return best


def _box(lo, hi, bottom=True):
    """A box's triangles facing out (its bottom left out when hidden in the roof)."""
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    q = [((x0, y1, z0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0)), ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)),
         ((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)), ((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)),
         ((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0))]
    if bottom:
        q.append(((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)))
    return np.array([t for a, b, c, d in q for t in ((a, b, c), (a, c, d))], float)


def light_bar(P):
    """The light bar's housing and its two lamps (red on the driver's side +x, cyan on the other), each a box: the
    rearmost place along the roof (from its crown forward, over the windscreen's header) where its top (`BAR['top']`)
    clears what is under it by `rise`, its foot in the roof. Triangles each."""
    w, depth, rise, gap, top = (T.BAR[k] for k in ('width', 'depth', 'rise', 'gap', 'top'))
    roof = P[P.mean(1)[:, 1] > 1.6]
    for z in np.arange(-0.8, 0.3, 0.01):
        under = [_hits_down(roof, x, zz) for x in (-w / 2, 0, w / 2) for zz in (z - depth / 2, z + depth / 2)]
        if min(under) > 1.6 and top - max(under) >= rise:
            break
    else:
        raise SystemExit('no room on the roof for the light bar')
    foot = min(under) - 0.01
    housing = _box((-w / 2, foot, z - depth / 2), (w / 2, top - 0.012, z + depth / 2), False)
    lamp = lambda s: _box((min(s * gap / 2, s * (w / 2 - 0.02)), max(under) - 0.005, z - depth / 2 - 0.003),
                          (max(s * gap / 2, s * (w / 2 - 0.02)), top, z + depth / 2 + 0.003), False)
    print(f'  light bar at z {z:.2f}, roof under it {min(under):.3f}-{max(under):.3f} m, top {top} m')
    return housing, lamp(1), lamp(-1)


# The parts on flat cells of the close-up's skin, not on the source's UVs (the clear material's are its normal map's).
FLAT = {'mirror': 'paint-flat', 'ring': 'ring', 'marker': 'black', 'lens-head': 'head', 'lens-tail': 'red'}


def _close_up_uvs(part, uv):
    """The close-up's skin UVs of the source's triangles: its own (the skin's 0..1 is the source's), the mirrors on
    the paint's cell, the clear material's on the lights' cells (its UVs are its normal map's)."""
    out = uv.copy()
    for name, cell in FLAT.items():
        sel = part == name
        out[sel] = flat_uv(int(sel.sum()), cell)
    return out


def _text(V, names):
    """The close-up's door panels' paint split along the text's window, the pieces in it on the text's cell."""
    (z0, z1), (y0, y1) = T.TEXT['z'], T.TEXT['y']

    def sides(V, names):
        c = V[..., :3].mean(1)
        n = np.cross(V[:, 1, :3] - V[:, 0, :3], V[:, 2, :3] - V[:, 0, :3])
        return (names == 'paint') & (np.abs(c[:, 0]) > T.TEXT['min_x']) & (n[:, 0] * np.sign(c[:, 0]) > 0)
    for axis, level in (((0, 0, 1), z0), ((0, 0, 1), z1), ((0, 1, 0), y0), ((0, 1, 0), y1)):
        V, src = split(V, sides(V, names), axis, level)
        names = names[src]
    c = V[..., :3].mean(1)
    inside = sides(V, names) & (c[:, 2] > z0) & (c[:, 2] < z1) & (c[:, 1] > y0) & (c[:, 1] < y1)
    for s in (1, -1):
        sel = inside & (np.sign(c[:, 0]) == s)
        V[sel, :, 6:8] = text_uv(V[sel][..., :3], s)
    print(f'  text: {int(inside.sum())} triangles')
    return V, names


def _mirrored(V):
    """Triangles [T, 3, A] (x, y, z, the normal, UVs) turned over the car's middle (x to -x), wound the other way."""
    M = V[:, ::-1].copy()
    M[..., 0] *= -1
    M[..., 3] *= -1
    return M


def _passenger_door(V, glass, keep):
    """The other seat's door cut out as the driver's is (ADR-0116 stage 5b2), along the same outline mirrored: the
    body turned over its middle, cut, turned back. Returns (V2, src, door) as `cut_door`; `keep` the triangles left
    whole (the pods and the driver's door). Its skin keeps its own UVs (the "TESSEN" on it reads the right way)."""
    V2, src, door = cut_door(_mirrored(V), glass, keep, T.DOOR, T.DOOR_SIDE)
    return _mirrored(V2), src, door


def _cabin(door):
    """The built cabin (`city_vehicle_cabin`) as the body's and the door card's triangles, normals and skin UVs: the
    card lined from the door's skin `door` [T, 3, 3] (its glass left out) and its window frame's faces over the belt."""
    n = np.cross(door[:, 1] - door[:, 0], door[:, 2] - door[:, 0])
    frame = door[(door.mean(1)[:, 1] > T.CABIN['belt']) & (n[:, 0] > 0)]
    out = []
    for Q, C, U in cabin(T.CABIN, T.SEAT, door, frame, passenger_card=False):
        uv = np.zeros(U.shape)
        for name in set(C.tolist()):
            uv[C == name] = cell_uv(U[C == name], cell_of(name))
        out.append((Q, flat_normals(Q), uv))
    return out


def _close_up(F, N, uv, part, bar, credit):
    """The close-up model and its extras: the body simplified per part to `HI` (`city_vehicle_simplify`), the LEDs
    and the text on their cells, the driver's door cut out along `DOOR` and the cabin built in, then the four pods
    (front left, front right, rear left, rear right in the game's frame: the file's +x is its left), the bar's red
    and cyan lamps and the door with its card, each a range of its own at the end."""
    names = part.copy()
    # Decimated by Blender (`city_vehicle_blender`, 17.12): the normals the surface's own, split over 35 degrees. The
    # pods shaped by meshoptimizer as before: Blender's collapse moved the front left one's foot 3.4 cm back (the test
    # holds them to the repulsors within 3 cm).
    opts = {'budget': T.HI, 'roles': T.ROLES, 'speck': 1e-3, 'min_closed': 12, 'blender': 35, 'meshopt': ('pod', 'pod-dark')}
    HP, HN, HUV, HM = simplified(F, N, _close_up_uvs(part, uv), names, opts)
    V, HM, led = leds(np.concatenate([HP, HN, HUV], -1), HM, [T.LED])
    V[led, :, 6:8] = flat_uv(int(led.sum()), 'led')
    V, HM = _text(V, HM)
    glass = HM == 'glass'
    pods = np.isin(HM, ('pod', 'pod-dark', 'ring'))
    V2, src, door = cut_door(V, glass, pods, T.DOOR, T.DOOR_SIDE)
    V2, src2, door_r = _passenger_door(V2, glass[src], pods[src] | door)
    src, door = src[src2], door[src2]
    pods, glass = pods[src], glass[src]
    (CP, CN, CUV), (DP, DN, DUV) = _cabin(V2[door & ~glass][..., :3])
    c = V2[..., :3].mean(1)
    corner = [pods & (np.sign(c[:, 0]) == sx) & (np.sign(c[:, 2]) == sz) for sz in (1, -1) for sx in (1, -1)]
    housing, red, cyan = bar
    lamp = lambda Q, cell: (Q, flat_normals(Q), flat_uv(len(Q), cell))
    rest = ~door & ~door_r & ~pods
    groups = [(V2[rest][..., :3], V2[rest][..., 3:6], V2[rest][..., 6:8]), (CP, CN, CUV), lamp(housing, 'bar')]
    groups += [(V2[k][..., :3], V2[k][..., 3:6], V2[k][..., 6:8]) for k in corner]
    groups += [lamp(red, 'red'), lamp(cyan, 'cyan'), (np.concatenate([V2[door][..., :3], DP]), np.concatenate([V2[door][..., 3:6], DN]), np.concatenate([V2[door][..., 6:8], DUV]))]
    # The other seat's door last, unlined: the engine makes it solid as the sink's last range (`solidDoor`).
    groups += [(V2[door_r][..., :3], V2[door_r][..., 3:6], V2[door_r][..., 6:8])]
    P = np.concatenate([g[0] for g in groups])
    Nn = np.concatenate([g[1] for g in groups])
    UV = np.concatenate([g[2] for g in groups])
    tail = [len(g[0]) for g in groups[3:]]
    m = skin_model(f'{KEY}-hi', P, Nn, UV, tail)
    if len(m['ind']) // 3 > HI_MAX:
        raise SystemExit(f'{KEY}-hi: {len(m["ind"]) // 3} triangles, over {HI_MAX}')
    parts = [{'first': a, 'count': n} for a, n in m['parts']]
    extras = {'size': [round(float(x), 3) for x in np.ptp(P.reshape(-1, 3), 0)], 'styles': ['veh-hi'], 'skin': KEY,
              'pods': parts[:4], 'beacon': {'red': parts[4], 'cyan': parts[5]}, 'door': {**parts[6], 'lined': True},
              # The other seat's door (ADR-0116 stage 5b2: the patrol car's crew gets in and out on both sides).
              'doorRight': parts[7],
              # Her hips in the cabin (the engine's frame: x to the driver's right), for the scan's probes; the
              # simulation's seat is a car's, 0.33 m up, under this floor (ADR-0116 stage 3).
              'seat': [round(-T.SEAT[0], 3), T.SEAT[1], T.SEAT[2]],
              **({'credit': credit} if credit else {})}
    return m, extras


def _ao_texels(colour):
    """The skin's texels the occlusion darkens: the source's (not the drawn cells of `CELLS`), not self-lit."""
    keep = colour[..., 3] != 0
    for (x, y, w, h), *_ in CELLS.values():
        keep[SCALE * y:SCALE * (y + h), SCALE * x:SCALE * (x + w)] = False
    return keep


def build_hover(folder, out_dir):
    """`veh-tessen.glb` and `veh-tessen-hi.glb` in `out_dir` (see the module's text)."""
    tex = base_texture(folder)
    P, N, uv, part = source(folder, tex)
    F = fit(P, np.isin(part, ('pod', 'pod-dark', 'ring')))
    bar = light_bar(F)
    credit = T.MERC[0] if is_ccby(T.MERC[0]) else None
    albedo, palette_glow = palette_images()
    # Its panes together and their tint (ADR-0131 stage 3a).
    hi, hi_extras = with_glass(*_close_up(F, N, uv, part, bar, credit))
    color, glow = skin(tex)
    color = darkened(color, F, uv, ~np.isin(part, FLAT), _ao_texels(color))
    dst = os.path.join(out_dir, f'{KEY}-hi.glb')
    write_glb([hi], png_bytes(albedo), png_bytes(palette_glow), dst, {hi['key']: hi_extras}, SWATCHES, GRID, [(f'skin:{KEY}', png_bytes(color)), (f'skin-glow:{KEY}', png_bytes(glow))])
    print(f"{hi['key']:24s} verts {len(hi['pos']):5d} tris {len(hi['ind']) // 3:5d} file {os.path.getsize(dst) // 1024} KB")
    models, extras = [], {}
    for suffix, Q, roles, lamps in palette_versions(F, part, bar):
        key = KEY + suffix
        # Each version as long as the body (the engine fits a model longer by its length, its height too: a version
        # a few cm short came out taller than the body's 1.88 m), its height and its pods' undersides as they are.
        lo, hi_ = Q.reshape(-1, 3)[:, 2].min(), Q.reshape(-1, 3)[:, 2].max()
        Q = Q.copy()
        Q[..., 2] = (Q[..., 2] - (lo + hi_) / 2) * SIZE[BODY][2] / (hi_ - lo)
        m = weld(key, Q, flat_normals(Q), roles, swatch_uv, MAX_TRIS)
        style = f'veh-{BODY}' if key == KEY else 'veh-lite' if key.endswith('-lite') else 'veh-far'
        extras[key] = {'size': [round(float(x), 3) for x in np.ptp(Q.reshape(-1, 3), 0)], 'styles': [style], **({'credit': credit} if credit else {}),
                       **({'closeUp': f'{KEY}-hi'} if key == KEY else {}), **({'beacon': dict(zip(('red', 'cyan'), ranges(m, lamps)))} if lamps else {})}
        models.append(m)
        print(f"{key:24s} verts {len(m['pos']):5d} tris {len(m['ind']) // 3:5d} roles {','.join(sorted(set(roles)))}")
    dst = os.path.join(out_dir, f'{KEY}.glb')
    write_glb(models, png_bytes(albedo), png_bytes(palette_glow), dst, extras, SWATCHES, GRID)
    print(dst, f'{os.path.getsize(dst) // 1024} KB', 'crc', format(zlib.crc32(open(dst, 'rb').read()), '08x'))
