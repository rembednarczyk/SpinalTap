"""The coat's flaps as cloth: Blender's simulation on the trousers of the film's own poses, the measure of `coatchains.py` (ADR-0132 E3f).

    python3 -I tools/blender/garments/coatsim.py --card chars/<id>/karta.json --pozy POSES.json [--klip bieg,...] [--siedzisko 0.547] --out DIR

`POSES.json`: `tools/character-preview/src/poses` with SEKI_POZY_FILM=1. Writes `<clip>.npz`: `p` the flaps' points at every picture, `t` their triangles, `flap` each
point's place (`coat.FLAP`). `--siedzisko`: how high the film's box is he sits on (m). The coat is held at the belt; nothing of this goes into a figure's file.
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'characters')]
import numpy as np  # noqa: E402

import coat  # noqa: E402
import garmentbuild  # noqa: E402
import gcard  # noqa: E402
import karta  # noqa: E402
import ruch  # noqa: E402
import tailor  # noqa: E402
import wzor  # noqa: E402

ROOM = .010  # metres Blender keeps the cloth off the trousers: with the card's room in movement (32 mm) it stands off the hips further than the coat is cut
BOX = .42, .30, .40  # metres across, behind the figure's place and from front to back of the box he sits on (`film-shots.ts`)
FREE = .06  # share of the flap under the belt over which the hold ends


def worn(path):
    """(who, the coat's `Form`, its material's card) of a figure's card."""
    card, elements, garments, materials = karta.wczytaj(path), *(gcard.read(k) for k in ('elements', 'garments', 'materials'))
    _, body, who = garmentbuild.figure(card, None)
    under = []
    for key in ('koszula', 'spodnie', 'plaszcz'):
        made = tailor.dress(who, garments[key], elements, materials, who.card, under)
        under += made.values()
    who.places = body.joints
    return who, made['przod_L'].form, materials[garments['plaszcz']['tkanina']]


def flaps(who, form):
    """(points, triangles, weights, how free, their places) of both flaps' nets, as they are cut."""
    p, t, place = [], [], []
    for side, (s, grid) in form.nets.items():
        rows, cols = grid.shape[:2]
        k = np.arange(rows * cols).reshape(rows, cols) + sum(map(len, p))
        a, b, c, d = (x.ravel() for x in (k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[1:, :-1]))
        tri = np.concatenate([np.column_stack([a, b, c]), np.column_stack([a, c, d])])
        t.append(tri if side > 0 else tri[:, ::-1])
        p.append(grid.reshape(-1, 3))
        place.append(np.column_stack([s.ravel(), np.repeat(coat.ROWS, cols), np.full(rows * cols, side)]))
    place = np.concatenate(place)
    return np.concatenate(p), np.concatenate(t), coat.still(who, place), np.clip(place[:, 1] / FREE, 0, 1), place


def boxed(high):
    """The film's box under one who sits (`SEAT` in `film-shots.ts`): (points, triangles), in the figure's own axes."""
    p = np.array([[x, y, BOX[1] + z] for x in (-BOX[0] / 2, BOX[0] / 2) for y in (0, high) for z in (-BOX[2] / 2, BOX[2] / 2)])
    t = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])
    return p, t


def main():
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    for name in ('--card', '--pozy', '--out'):
        args.add_argument(name, required=True)
    args.add_argument('--klip')
    args.add_argument('--siedzisko', type=float)
    a = args.parse_args()
    who, form, material = worn(a.card)
    p, t, w, free, place = flaps(who, form)
    t, p, w, free, place = wzor.finer(t, p, w, free, place)
    with open(a.pozy, encoding='utf-8') as fh:
        poses = next(iter(json.load(fh).values()))
    os.makedirs(a.out, exist_ok=True)
    for clip in a.klip.split(',') if a.klip else poses:
        frames = poses[clip]
        keys = lambda q, v: [q + (ruch.laid(q, v, who, frames[0]) - q) * min(1, k / ruch.INTO * 2) for k in range(ruch.INTO)] + [ruch.laid(q, v, who, f) for f in frames]
        body, body_t = keys(who.legs, who.cut.trousers_w), who.legs_t
        if a.siedzisko and clip == 'siad':
            box, box_t = boxed(a.siedzisko)
            body, body_t = [np.concatenate([q, box]) for q in body], np.concatenate([body_t, box_t + len(who.legs)])
        out = wzor.blender({'sheet': keys(p, w), 'sheet_t': t, 'held': 1 - free, 'gap': ruch.GAP, 'still': 2, 'fps': ruch.FPS, 'keep': len(frames),
                            'body': body, 'body_t': body_t, **wzor.settings(material), 'room': ROOM})[2]
        np.savez(os.path.join(a.out, f'{clip}.npz'), p=out.astype(np.float32), t=t, flap=place)
        print(f'{clip}: {len(out)} klatek', flush=True)


if __name__ == '__main__':
    main()
