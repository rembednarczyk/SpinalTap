"""The civilian hovercar's close-up `veh-cyber-hi` (ADR-0131 stage 2): its near version (`city_vehicle_cyber`, 2.5
thousand triangles on the palette) and a cabin built after the patrol car's (`city_vehicle_cabin`, as `CABIN` of
`city_vehicle_hover_table`: two seats, the dashboard with its gauges, the wheel, the door cards, a bulkhead behind the
seats), on the palette (`city_vehicle_palette_closeup`). The heroine can steal it and then looks through its glass from
the chase camera: before it the near version had no cabin, its tub's floor and sides the body's outside.

The near version (the frame: front +z, the driver's side +x, ground y = 0): the cockpit's tub from 0.6 m behind the
middle to 1.0 m ahead of it, its floor at 0.8 m, its sides 0.95 m out up to the belt (1.25 m), the canopy over it up to
1.9 m. The source's `gloss` (the role `glass-dark`) is its canopy and its black gloss panels over the whole body (the
hood, the engine's deck, the flanks): its panes (`panes` in the extras, for the probe `throughGlass` and the glass of
stage 3a) are the canopy's, over the belt along the cockpit (`CANOPY`), and its paint glazed: the side windows at her
eye (`SIDE`) and the windscreen over the dashboard (`WINDSCREEN`).

The near version comes from the source (`build_cyber`), so the close-up is made out of veh-cyber.glb as it stands,
whose near model names it (`closeUp`) and has its windows glass (`glazed`, G-1639): with the source away the bake keeps
the file's models (their bytes read back exactly) and writes the same two files.

Usage: `python3 -I tools/city_vehicle_cyber_cabin.py [--out packages/app/public/city/vehicles]` bakes the close-up out
of the file (after `--cyber`); without `--out` it runs the self-test: two bakes give the same bytes as each other and
as the files in the repo.
"""
import os
import sys
import zlib
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_kit_gltf import png_bytes, write_glb  # noqa: E402
from city_kit_palette import GRID, SWATCHES, palette_images, swatch_uv  # noqa: E402
from city_vehicle_glass import with_glass  # noqa: E402
from city_vehicle_cabin import cabin  # noqa: E402
from city_vehicle_palette_closeup import close_up, glaze, triangles  # noqa: E402
from city_vehicle_reverse import with_reverse, without_reverse  # noqa: E402

KEY = 'veh-cyber'
HERE = os.path.dirname(os.path.abspath(__file__))
VEHICLES = os.path.join(HERE, '..', 'packages', 'app', 'public', 'city', 'vehicles')
# The cabin measured on the near version (`city_vehicle_cabin`'s numbers): the floor over the tub's (0.8 m), the door
# cards inside its sides, the dashboard under the canopy's front (1.8 m at 0.2 m ahead to 1.4 m at 1.0 m), the
# bulkhead just behind the tub's rear step (0.6 m behind: her eye, 0.3 m behind her hips, in front of it), the visors
# under the canopy. No headliner: the canopy narrows over
# the belt (it would stand out of it), its roof the glass. The seat's room as the street cars' (G-1557, the user's
# decision of 18.12: the driving pose's heel 17.5 cm under her hips): the floor 0.19 m under her hips (her heel 1.6 cm
# over it), the cushion 0.145 m under them (0.135 m with its front's lift). At first the floor 0.82 m, the cushion
# 0.89 m: her seat 2.5 cm over the chassis' rails, which stood through her (`CHASSIS`).
CYBER_CABIN = {
    'floor': 0.81, 'side': 0.85, 'belt': 1.25, 'sill': 0.95, 'door': (-0.5, 0.4), 'toe': 0.7, 'firewall': 0.95,
    'rear_seat': -0.6, 'parcel': (-0.64, 1.3), 'bulkhead': True, 'headliner': False,
    'dash': [(0.95, 1.36), (0.68, 1.36), (0.63, 1.35), (0.62, 1.34), (0.63, 1.14), (0.78, 1.12), (0.95, 1.12)],
    'gauges': 1.29, 'gear': 0.12, 'wheel': (1.29, 0.42, 0.17, 25), 'cushion': 0.855, 'recline': 35,
    'roof_z': [-0.6, 0.2, 0.6], 'roof_y': [1.85, 1.8, 1.6],
}
# Her hips (`driverSeat` of `CYBER_HOVER`: 0.42 of the half width to the driver's side, 0.065 of the length behind the
# middle, `hips` 1.0 m), the file's +x her side.
SEAT = (0.449, 1.0, -0.306)
# The canopy's panes: the gloss over the belt along the cockpit from the bulkhead (z from, to; the lowest middle's
# height): behind the bulkhead it is the engine's deck's. Her hips (1.0 m) stand 0.1 m over the chassis' rails in the
# tub (0.9 m) and over the slabs of its bottom (their corners up to 1.0 m by the seats): verifier of 19.12, they stood
# through her and her cushion.
# The tub's own faces round the cabin (its rear corners lean in to 0.62 m over the floor) lined where they are, facing
# in (as the Kozioł GT's greenhouse): within this box (x out from, y from, to, z from, to).
TUB = (0.55, 0.85, 1.45, -0.64, 0.95)
# And the shell over her and behind her lined too (G-1624: 12 of the probe's rays from her eye went up through the roof's
# outward faces 0.25 m over her eye, 3 back over the bulkhead's top through the engine's deck and the tub's rear wall):
# the roof over the cockpit, and behind the bulkhead from the sills up. G-1627: looking level from her eye (-10..20
# degrees) 26 of 48 rays still went out, through the canopy's painted frame between the tub's lining and the roof's
# (1.45-1.8 m: her side over the belt is paint, its panes a few strips) and the shell behind her past 1.0 m (the engine's
# deck, its gloss and fins to 1.9 m); so the roof's box from the tub's top and both back to 2.0 m behind the middle, and
# ahead of the firewall to 1.5 m under the dashboard's top (looking down past it); G-1636: through her side windows
# (`SIDE`) the street looks across the cabin under the windscreen at the hood's gloss from inside (1.25-1.45 m up, 1.3-1.9
# m ahead; 5 rays of `throughGlass`), so the hood's top lined on to 1.9 m. Never the panes (`panes`): the glass of stage 3.
SHELL = (TUB, (0.0, 1.45, 2.2, -2.0, 0.95), (0.0, CYBER_CABIN['sill'], 2.2, -2.0, CYBER_CABIN['parcel'][0]), (0.0, 0.85, 1.45, 0.95, 1.5),
         (0.0, 1.2, 1.45, 1.5, 1.9))
CANOPY = (-0.64, 1.05, 1.0)
# G-1636 (the user's decision of 19.12): a side window at her eye on each side, the canopy's slanted flank between the
# belt's line and the roof's edge (1.39-1.84 m, from 0.92 m behind the middle to 0.81 m ahead), painted on the near
# version: its faces turned out (x of their normal over `out`) and up (y between `up`), their middles between `y` and
# along the cockpit (`z`; behind it the engine's deck's flank, the mirror's arm under it). Glass on the close-up: panes,
# unlined, on the glass's swatch. Before it her eye (1.62 m) met the frame's lining all round, the street only in strips
# 25-40 degrees up.
SIDE = {'out': 0.78, 'up': (0.3, 0.62), 'y': (1.45, 1.8), 'z': (-0.95, 1.0)}
# G-1643: her windscreen, the canopy's dome ahead of its gloss band over her (from 0.36 m ahead of the middle) to the
# hood's line (1.0 m), from the hood's top (1.45 m) up, between the side windows (|x| under 0.6 m), its faces turned
# ahead (z of their normal over `ahead`; the band's and the roof's 0.23-0.33); painted on the near version as the
# flanks. Lined after G-1627 (the shell's box from 1.45 m), it stood a dark sheet over the dashboard from her seat.
WINDSCREEN = {'ahead': 0.35, 'x': 0.6, 'y': (1.45, 1.8), 'z': (0.36, 1.0)}
# The near model's faces in the cockpit over the built floor (a corner 5 mm over it, the middle under the sills' 0.95 m),
# between the tub's lined sides (|x| under 0.55 m) from the bulkhead to the firewall: the chassis' rails and the tub's
# bottom, left out of the close-up, its floor closed underneath in their place (a dark sheet facing the road).
CHASSIS = (0.55, -0.64, 0.95)
# The cabin's parts on the palette.
CELLS = {'carpet': 'trim', 'leather': 'trim-light', 'black': 'dark', 'plate': 'metal', 'tyre': 'tyre', 'gauge': 'neon-cyan', 'headliner': 'roof'}


def windows(P):
    """The canopy's faces (of `P`) at her eye (`SIDE`) and ahead of her (`WINDSCREEN`), whatever their swatch."""
    c = P.mean(1)
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    (lo, hi), (y0, y1), (z0, z1) = SIDE['up'], SIDE['y'], SIDE['z']
    side = (n[:, 0] * np.sign(c[:, 0]) > SIDE['out']) & (n[:, 1] > lo) & (n[:, 1] < hi) \
        & (c[:, 1] > y0) & (c[:, 1] < y1) & (c[:, 2] > z0) & (c[:, 2] < z1)
    (y0, y1), (z0, z1) = WINDSCREEN['y'], WINDSCREEN['z']
    ahead = (n[:, 2] > WINDSCREEN['ahead']) & (np.abs(c[:, 0]) < WINDSCREEN['x']) \
        & (c[:, 1] > y0) & (c[:, 1] < y1) & (c[:, 2] > z0) & (c[:, 2] < z1)
    return side | ahead


def glazed(P, names):
    """The near model's windows still painted (the source's): glass in both files the bake writes (`glaze`)."""
    return (names == 'paint') & windows(P)


def panes(P, names):
    """The near model's glass: the canopy's gloss over the belt along the cockpit, its side windows and windscreen."""
    c = P.mean(1)
    canopy = (c[:, 2] > CANOPY[0]) & (c[:, 2] < CANOPY[1]) & (c[:, 1] > CANOPY[2])
    return ((names == 'glass-dark') & (canopy | windows(P))) | glazed(P, names)


def chassis(P, names):
    """The near model's faces (of `P`, `names`) in the cockpit over the floor (`CHASSIS`), its panes but."""
    c, (x0, z0, z1) = P.mean(1), CHASSIS
    return ~panes(P, names) & (np.abs(c[:, 0]) < x0) & (c[:, 2] > z0) & (c[:, 2] < z1) & (c[:, 1] < CYBER_CABIN['sill']) \
        & (P[..., 1].max(1) > CYBER_CABIN['floor'] + 0.005)


def inside(P, names):
    """The cabin's triangles and swatches: its body's parts and both door cards (no door opens on the close-up), and
    the tub's faces round it (of the near model's `P`, `names`) lined."""
    (T, C, _), (D, DC, _) = cabin(CYBER_CABIN, SEAT)
    c = P.mean(1)
    tub = ~panes(P, names) & np.any([(np.abs(c[:, 0]) > x0) & (c[:, 1] > y0) & (c[:, 1] < y1) & (c[:, 2] > z0) & (c[:, 2] < z1)
                                     for x0, y0, y1, z0, z1 in SHELL], 0)
    lining = P[tub][:, ::-1]
    # The floor's underside where the chassis' faces were, facing the road (wound clockwise seen from above).
    F, x, (zb, zf) = CYBER_CABIN['floor'] - 0.002, CYBER_CABIN['side'], (CYBER_CABIN['parcel'][0], CYBER_CABIN['firewall'])
    under = np.array([[[-x, F, zb], [x, F, zb], [x, F, zf]], [[-x, F, zb], [x, F, zf], [-x, F, zf]]])
    # The chassis' faces past the sheet (the rails to 0.81 m behind the bulkhead and 1.09 m ahead of the firewall, the tub's
    # bottom to 0.9 m out), their plan 1 mm under it, facing the road: no hole in the body seen from under it (verifier of
    # 19.12: 4 of them out to 0.9 m, 25 down from 0.86-0.95 m, nothing of the body under some).
    cut = P[chassis(P, names)]
    past = cut[(np.abs(cut[..., 0]).max(1) > x) | (cut[..., 2].min(1) < zb) | (cut[..., 2].max(1) > zf)].copy()
    past[..., 1] = F - 0.001
    u, v = past[:, 1] - past[:, 0], past[:, 2] - past[:, 0]
    up = u[:, 2] * v[:, 0] - u[:, 0] * v[:, 2]
    past = np.where((up > 0)[:, None, None], past[:, ::-1], past)[np.abs(up) > 1e-9]
    under = np.concatenate([under, past])
    return np.concatenate([T, D, lining, under]), np.array([CELLS[c] for c in np.concatenate([C, DC])] + ['dark'] * (len(lining) + len(under)))


def build(near, near_extras):
    """`veh-cyber-hi` (model, extras) from the near model `near` as its file has it."""
    P, names = triangles(near)
    T, C = inside(P, names)
    return close_up(near, near_extras, f'{KEY}-hi', T, C, panes(P, names), chassis(P, names), glazed(P, names))


def bake(src_dir, out_dir):
    """veh-cyber-hi.glb out of `src_dir`'s veh-cyber.glb, and veh-cyber.glb with its near model naming it, in `out_dir`."""
    from city_vehicles import kept_models
    models, extras, _ = kept_models(os.path.join(src_dir, f'{KEY}.glb'), {KEY})
    # The reversing lamps (ADR-0134 stage 2) off: put back last after the glazing, so a bake out of the file adds them once.
    for i, m in enumerate(models):
        models[i], extras[m['key']] = without_reverse(m, extras[m['key']])
    # G-1639 (the user's decision of 19.12): the near version's windows glass as the close-up's, so the street sees them
    # on every car, not on the nearest few alone; once glazed, a bake out of the file finds none painted.
    models = [glaze(m, glazed(*triangles(m))) if m['key'] == KEY else m for m in models if not m['key'].endswith('-hi')]
    # Its near version's reversing lamps last (not the phone's, at its budget), the close-up's among its near version's.
    for i, m in enumerate(models):
        if m['key'] == KEY:
            models[i], lamps = with_reverse(m, *triangles(m), swatch_uv, len(m['ind']) // 3 + 100)
            extras[m['key']] = {**extras[m['key']], **lamps}
    # Its panes together and their tint (ADR-0131 stage 3a).
    hi, hi_extras = with_glass(*build(next(m for m in models if m['key'] == KEY), extras[KEY]))
    extras[KEY]['closeUp'] = hi['key']
    # The lamps' range last in the extras, as a first bake writes them (a bake out of the file reads `closeUp` before it).
    for e in extras.values():
        if 'reverse' in e:
            e['reverse'] = e.pop('reverse')
    albedo, glow = palette_images()
    for name, ms, ex in ((f'{KEY}-hi', [hi], {hi['key']: hi_extras}), (KEY, models, {m['key']: extras[m['key']] for m in models})):
        dst = os.path.join(out_dir, f'{name}.glb')
        write_glb(ms, png_bytes(albedo), png_bytes(glow), dst, ex, SWATCHES, GRID)
        print(dst, f'{os.path.getsize(dst) // 1024} KB', 'crc', format(zlib.crc32(open(dst, 'rb').read()), '08x'))
    print(f"{hi['key']:24s} tris {len(hi['ind']) // 3:5d} (inside {hi_extras['inside'][1]}), glass {hi_extras['glass']['count'] // 3}")


if __name__ == '__main__':
    if '--out' in sys.argv:
        out = sys.argv[sys.argv.index('--out') + 1]
        bake(out, out)
        sys.exit(0)
    import tempfile
    files = [f'{KEY}.glb', f'{KEY}-hi.glb']
    repo = {f: open(os.path.join(VEHICLES, f), 'rb').read() for f in files}
    with tempfile.TemporaryDirectory() as tmp:
        runs = []
        for run, prev in (('a', VEHICLES), ('b', os.path.join(tmp, 'a'))):
            os.makedirs(os.path.join(tmp, run))
            bake(prev, os.path.join(tmp, run))
            runs.append({f: open(os.path.join(tmp, run, f), 'rb').read() for f in files})
    assert runs[0] == runs[1], 'two bakes differ'
    assert runs[0] == repo, 'the bake differs from the files in the repo'
    from city_vehicles import kept_models
    near = next(m for m in kept_models(os.path.join(VEHICLES, f'{KEY}.glb'), {KEY})[0] if m['key'] == KEY)
    T, C = inside(*triangles(near))
    c = T.mean(1)
    # Nothing over her hips but her cushion (under them), up to her chest.
    over = (np.abs(c[:, 0] - SEAT[0]) < 0.08) & (np.abs(c[:, 2] - SEAT[2]) < 0.1) & (c[:, 1] > SEAT[1] - 0.07) & (c[:, 1] < SEAT[1] + 0.52)
    assert not over.any(), c[over]
    print('ok', ', '.join(f'{f} {len(b)} B' for f, b in repo.items()), len(T), 'triangles inside')
