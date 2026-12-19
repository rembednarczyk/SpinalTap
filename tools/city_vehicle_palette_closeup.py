"""A close-up on the city kit's palette (ADR-0131 stage 2): a look's near version with an inside built by the tool, for
the looks whose close-up on a skin of its own would not fit the close-ups' limit (1200 KiB with the Kozioł GT's): the
trolleybus (`city_vehicle_trolleybus_inside`) and the civilian hovercar (`city_vehicle_cyber_cabin`). Its triangles are
the near version's as they stand in its file, in its order, then the inside's; its extras say which are its panes
(`panes`, runs of [first, count] as the Kozioł GT's) and which the inside (`inside`, [first, count]), for the probe of
what the street sees through the glass (`throughGlass`, packages/engine/test/vehicle-probes.ts) and for the glass of
stage 3a. Its style `veh-hi`, no skin: the engine draws it on the kit's palette material, its swatches tinted as the
near version's (the trolleybus's livery, the street's paints).

Usage: from the two modules above.
"""
import numpy as np
from city_ccby import flat_normals, weld
from city_kit_palette import GRID, SWATCHES, swatch_uv

NAMES = [name for name, _, _ in SWATCHES]


def triangles(m):
    """A model's triangles [T, 3, 3] and each one's swatch (by its UVs' cell)."""
    I = m['ind'].reshape(-1, 3)
    cell = np.floor(m['uv'][I].mean(1) * GRID).astype(int)
    return m['pos'][I].astype(np.float64), np.array([NAMES[y * GRID + x] for x, y in cell])


def runs(mask):
    """The runs of True in `mask` as [first, count]."""
    edges = np.flatnonzero(np.diff(np.concatenate([[0], np.asarray(mask, int), [0]])))
    return [[int(a), int(b - a)] for a, b in zip(edges[::2], edges[1::2])]


def close_up(near, near_extras, key, inside, roles, panes):
    """The close-up `key` (`<look>-hi`): the near model `near` (a dict as `city_vehicles.kept_models` reads it), then
    the inside's triangles `inside` [T, 3, 3] (wound to face where they show) on the swatches `roles`; `panes` marks
    the near model's triangles that are glass. Returns (model, extras)."""
    n = len(near['ind']) // 3
    if len(inside) == 0:
        raise SystemExit(f'{key}: no inside')
    m = weld(key, inside, flat_normals(inside), list(roles), swatch_uv, len(inside))
    model = {'key': key, 'pos': np.concatenate([near['pos'], m['pos']]).astype(np.float32),
             'nor': np.concatenate([near['nor'], m['nor']]), 'uv': np.concatenate([near['uv'], m['uv']]),
             'ind': np.concatenate([near['ind'], m['ind'] + len(near['pos'])]).astype(np.uint32)}
    extras = {'size': near_extras['size'], 'styles': ['veh-hi'], 'panes': runs(panes), 'inside': [n, len(inside)],
              **({'credit': near_extras['credit']} if 'credit' in near_extras else {})}
    return model, extras
