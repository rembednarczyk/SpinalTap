"""The civilian hovercar (ADR-0116 stage 7a): Karol Miklas's Cyberpunk Hovercar baked into
packages/app/public/city/vehicles/ as the look `veh-cyber` of the body `cyber-hover`: `veh-cyber.glb` with its near,
phone (`-lite`) and far versions on the city kit's palette, as the patrol car's (`city_vehicle_hover`); its close-up
`veh-cyber-hi.glb`, the near version with a cabin (ADR-0131 stage 2), out of the file it writes
(`city_vehicle_cyber_cabin`).

The source (86 943 triangles, 126 parts, 7 materials, a black gloss body over chrome and plastics) is a three-wheeler
concept on rings: one ring ahead under the nose, two behind on struts, all three standing on the scene's ground as
wheels without hubs. At its own scale it is 6.26 x 2.84 m, wider than a trolleybus. It is fitted whole, one scale,
`LENGTH` long, its rings' undersides on the hover of `CYBER_HOVER` (packages/core/src/world/hover-spec.ts, read
here): the drawn rings where the physics' repulsors push (`vehicle-cyber-look.test.ts`). Its body takes the street's
paints (the palette's tinted `paint`), its chrome the `metal`, its rings' inner hoops shine violet (`neon-violet`), its
thruster amber, its lamps as a car's.

Every version is Blender's collapse (`tools/blender/decimate.py`, one thread, fixed layout: `city_vehicle_blender.run`)
role by role to that role's share of the version's budget (`NEAR`, `LITE`): the source's specks out first (bolts, the
thruster's slits, the cockpit's switches), the rings each on their own. The far version is `city_vehicles.far_lod`'s
boxes. Patterns: a discrete LOD with a triangle budget per level (Luebke et al., "Level of Detail for 3D Graphics",
2002), a Flyweight fleet (ADR-0050). Deterministic: two runs give the same bytes.
Usage: python3 -I tools/city_kit.py --cyber DIR --out packages/app/public/city/vehicles.
"""
import os
import re
import zlib
import numpy as np
from city_ccby import flat_normals, weld
from city_qem import _nearest_roles, qem_simplify, qem_simplify_attributes
from city_kit_gltf import accessor, node_matrix, png_bytes, read_model, write_glb
from city_kit_palette import GRID, SWATCHES, palette_images, swatch_uv
from city_street_e2 import is_ccby
from city_vehicle_blender import run
from city_vehicle_wheels import _pieces
from city_vehicles import MAX_TRIS, SIZE, far_lod

KEY, BODY = 'veh-cyber', 'cyber-hover'
SRC = ('sketchfab-cyberpunk-hovercar', 'free_cyberpunk_hovercar.glb')
# The body's length (m): the source's 6.26 m at 0.75, 2.13 m wide, a little under the delivery van's 2.05 m and its
# lanes' room; the scene's ground and the cockpit's stand-ins for lights left out (`DROP`).
LENGTH = 4.7
DROP = ('Plane.005_0',)
# Role of each material; the lamps (`white_light`) by place, the rings' parts by name.
MATERIAL_ROLES = {'cdp_body': 'paint', 'cdp_metal': 'metal', 'cdp_plastic': 'dark', 'gloss': 'glass-dark', 'thruster': 'neon-amber', 'white_light': 'neon-cyan'}
RING = re.compile(r'^Torus\.(\d+)_\d$')
# The near versions' triangles (as the patrol car's: 2500, the phone 350, the far some 150) and each role's share.
NEAR, LITE = 2500, 350
SHARES = {
    'near': {'paint': 950, 'metal': 520, 'dark': 360, 'glass-dark': 260, 'tyre': 150, 'neon-violet': 120, 'headlight': 50, 'taillight': 40, 'neon-amber': 30, 'neon-cyan': 20},
    # The phone's rings their lit hoops alone (some 35 triangles each, the least Blender closes a hoop in), its lamps;
    # the body clustered (`_phone_body`).
    'lite': {'neon-violet': 105, 'headlight': 10, 'taillight': 10, 'neon-amber': 6},
}
# Pieces smaller than this across (m, fitted) left out of each version, the lamps' at the least; a role whose pieces
# Blender cannot bring down to its share (the chrome's 41 thousand triangles are some 300 parts, each closed: they
# stall at some 1200) loses its smaller pieces in turn (`STEPS`), the first that fits kept; with none, it is left out
# (the phone's chrome: its chassis alone is 170 triangles, so the phone has none and the paint takes its share).
SPECK = {'near': 0.06, 'lite': 0.25}
LAMPS = ('headlight', 'taillight', 'neon-amber', 'neon-cyan')
STEPS = (1, 1.5, 2, 3, 4, 6, 9, 13)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def hover_spec():
    """The hover of `CYBER_HOVER` (packages/core/src/world/hover-spec.ts): the rings' undersides over the road (m)."""
    src = open(os.path.join(ROOT, 'packages', 'core', 'src', 'world', 'hover-spec.ts'), encoding='utf-8').read()
    block = src[src.index('export const CYBER_HOVER'):]
    return float(re.search(r'hover: ([\d.]+)', block).group(1))


def source(folder):
    """The source's triangles [T, 3, 3] (its own frame, y up, the nose +z), each one's role and part (ring index or
    -1); the nodes scaled to nothing (hidden in the source) and the scene's ground left out."""
    j, blob = read_model(os.path.join(folder, *SRC))
    mats = [m['name'] for m in j['materials']]
    P, roles, ring = [], [], []

    def visit(ni, parent):
        node = j['nodes'][ni]
        m = parent @ node_matrix(node)
        if 'mesh' in node and abs(np.linalg.det(m[:3, :3])) > 1e-12:
            for pr in j['meshes'][node['mesh']]['primitives']:
                name = mats[pr['material']]
                if name in DROP:
                    continue
                V = accessor(j, blob, pr['attributes']['POSITION'])
                I = accessor(j, blob, pr['indices']).astype(np.int64).reshape(-1, 3)
                T = (V @ m[:3, :3].T + m[:3, 3])[I]
                P.append(T)
                found = RING.match(node.get('name', ''))
                roles.extend([MATERIAL_ROLES[name]] * len(T))
                ring.extend([int(found.group(1)) if found else -1] * len(T))
        for c in node.get('children', []):
            visit(c, m)

    for r in j['scenes'][0]['nodes']:
        visit(r, np.eye(4))
    P, roles, ring = np.concatenate(P), np.array(roles, object), np.array(ring)
    c = P.mean(1)
    # The rings: their outer tyre dark, their inner hoop lit; the lamps a car's ahead and behind, strips elsewhere.
    roles[(ring >= 0) & (roles == 'dark')] = 'tyre'
    roles[(ring >= 0) & (roles == 'metal')] = 'neon-violet'
    lamp = roles == 'neon-cyan'
    roles[lamp & (c[:, 2] > 1.5)] = 'headlight'
    roles[lamp & (c[:, 2] < -2.9)] = 'taillight'
    return P, roles, ring


def fit(P, hover):
    """The source fitted: `LENGTH` long, centred across and along, its lowest point (the rings' undersides) on the hover."""
    flat = P.reshape(-1, 3)
    lo, hi = flat.min(0), flat.max(0)
    k = LENGTH / (hi[2] - lo[2])
    return (P - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])) * k + np.array([0, hover, 0])


def rings(F, ring):
    """The rings' undersides (x, z, lowest y) in the fitted frame, the nose's first then the left's and the right's."""
    out = []
    for r in sorted(set(ring.tolist()) - {-1}):
        V = F[ring == r].reshape(-1, 3)
        out.append((float(V[:, 0].mean()), float(V[:, 2].mean()), float(V[:, 1].min())))
    return sorted(out, key=lambda p: (-p[1], p[0]))


def _kept(F, sel, speck):
    """Which of the triangles `sel` lie in pieces as large across as `speck` or more."""
    idx = np.flatnonzero(sel)
    out = np.zeros(len(F), bool)
    for g in _pieces(F[idx]):
        out[idx[g]] = np.linalg.norm(np.ptp(F[idx[g]].reshape(-1, 3), 0)) >= speck
    return out


def version(F, roles, ring, level):
    """A palette version: Blender's collapse role by role (each ring's on its own) to the level's shares, one run."""
    jobs, tries = [], []
    for role, budget in SHARES[level].items():
        speck = min(SPECK[level], SPECK['near']) if role in LAMPS else SPECK[level]
        if role in ('tyre', 'neon-violet'):
            sel = roles == role
            for r in sorted(set(ring[sel].tolist())):
                tries.append((role, [len(jobs)]))
                g = sel & (ring == r)
                jobs.append((F[g], np.zeros((int(g.sum()), 3, 2)), budget // 3))
            continue
        options = []
        for step in STEPS:
            g = _kept(F, roles == role, speck * step)
            if g.any():
                options.append(len(jobs))
                jobs.append((F[g], np.zeros((int(g.sum()), 3, 2)), budget))
        tries.append((role, options, budget))
    out = run(jobs, 35.0)
    Q, R, said = [], [], []
    for role, options, *budget in tries:
        if budget:
            fits = [i for i in options if len(out[i][0]) <= budget[0]]
            options = fits[:1]
        for i in options:
            Q.append(out[i][0])
            R += [role] * len(out[i][0])
        said.append(f'{role} {sum(len(out[i][0]) for i in options)}')
    print(f'  {level}: ' + ', '.join(said))
    return np.concatenate(Q), R


# The phone's body (`_phone_body`): its roles, clustered to this many times its room first.
LITE_BODY, LITE_CLUSTER = ('paint', 'metal', 'dark', 'glass-dark'), 3


def _phone_body(F, roles, room):
    """The phone's body (paint, chrome, plastics, glass) in `room` triangles at most. Blender's collapse leaves the
    source's open panels in shreds at some 300 triangles (flying shards, holes through the body: 17.12), as the
    patrol car's quadrics stalled over its open body (`city_vehicle_hover_lods._phone`): its pieces from 0.25 m across
    clustered (meshoptimizer's `simplifySloppy`, the grid closes the seams) and the welded result collapsed to room,
    each triangle the role of the source's nearest facing its way."""
    sel = _kept(F, np.isin(roles, LITE_BODY), SPECK['lite'])
    R0, r0 = F[sel], list(roles[sel])
    ids = sorted(set(r0))
    A = np.repeat(np.array([ids.index(r) for r in r0], float)[:, None, None], 3, 1)
    M = qem_simplify_attributes(R0, A, LITE_CLUSTER * room, [0.0], 1.0, (), True)[0]
    Q, _ = qem_simplify(M, _nearest_roles(M, R0, r0), room, 1.0)
    print(f'  lite: body {len(R0)} -> {len(M)} (clustered) -> {len(Q)}')
    return Q, _nearest_roles(Q, R0, r0)


def build_cyber(folder, out_dir):
    """`veh-cyber.glb` in `out_dir` (see the module's text)."""
    hover = hover_spec()
    P, roles, ring = source(folder)
    F = fit(P, hover)
    print(f'  source {len(P)} triangles, fitted {np.ptp(F.reshape(-1, 3), 0).round(3)} m, rings {[tuple(round(v, 3) for v in r) for r in rings(F, ring)]}')
    credit = SRC[0] if is_ccby(SRC[0]) else None
    albedo, palette_glow = palette_images()
    near, (L, LR) = version(F, roles, ring, 'near'), version(F, roles, ring, 'lite')
    B, BR = _phone_body(F, roles, LITE - len(L))
    lite = (np.concatenate([B, L]), list(BR) + LR)
    far = far_lod(near[0] - np.array([0, hover, 0]), near[1])
    far = (far[0] + np.array([0, hover, 0]), far[1])
    models, extras = [], {}
    for suffix, (Q, R), budget in (('', near, NEAR), ('-lite', lite, LITE), ('-far', far, 150)):
        key = KEY + suffix
        if len(Q) > budget:
            raise SystemExit(f'{key}: {len(Q)} triangles over its {budget}')
        # Each version as long as the body (the engine fits a model by its length).
        lo, hi = Q.reshape(-1, 3)[:, 2].min(), Q.reshape(-1, 3)[:, 2].max()
        Q = Q.copy()
        Q[..., 2] = (Q[..., 2] - (lo + hi) / 2) * SIZE[BODY][2] / (hi - lo)
        m = weld(key, Q, flat_normals(Q), R, swatch_uv, MAX_TRIS)
        style = f'veh-{BODY}' if key == KEY else 'veh-lite' if key.endswith('-lite') else 'veh-far'
        size = [round(float(x), 3) for x in np.ptp(Q.reshape(-1, 3), 0)]
        # The phone's version in the near one's frame (the engine fits a model to its body by its size): its rings' hoops
        # alone, the tyres round them left out, it is 1.93 m wide and 3 cm off the middle, and fitted by its own width it
        # stood 11% wider than the near one, past the body (G-1625).
        extras[key] = {'size': extras[KEY]['size'] if suffix == '-lite' else size, 'styles': [style], **({'credit': credit} if credit else {})}
        models.append(m)
        print(f"{key:24s} verts {len(m['pos']):5d} tris {len(m['ind']) // 3:5d} roles {','.join(sorted(set(R)))}")
    dst = os.path.join(out_dir, f'{KEY}.glb')
    write_glb(models, png_bytes(albedo), png_bytes(palette_glow), dst, extras, SWATCHES, GRID)
    print(dst, f'{os.path.getsize(dst) // 1024} KB', 'crc', format(zlib.crc32(open(dst, 'rb').read()), '08x'))
    # Its close-up out of the file, the near model naming it (ADR-0131 stage 2).
    from city_vehicle_cyber_cabin import bake
    bake(out_dir, out_dir)
