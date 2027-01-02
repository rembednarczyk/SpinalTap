"""Seki by the user's drawing of 29 December (ADR-0132 E8s): `python3 -I build.py --out seki.vrm [--surowe]`.

`--surowe` leaves the pictures in the drawing's colours, for a look outside the game.
"""
import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import model  # noqa: E402  (finds the other tools)
import colours  # noqa: E402
import facework  # noqa: E402
import closer  # noqa: E402
import hairdo  # noqa: E402
import implants  # noqa: E402
import jacket  # noqa: E402
import legs  # noqa: E402
import lighter  # noqa: E402
import merged  # noqa: E402
import neckline  # noqa: E402
import shape  # noqa: E402
import wardrobe  # noqa: E402
import wholebody  # noqa: E402

BASE = os.path.join(HERE, '..', 'chars', 'seki', 'baza.vrm')


def built():
    figure = model.Figure(BASE)
    model.without_small(figure.part('Body_00_SKIN'), 1.35, 420)  # the two old ports and the old scar
    field = shape.shaped(figure)
    jacket.cut(figure)
    shape.stronger_neck(figure.part('Body_00_SKIN'), figure.where('C_Neck'))
    shirt, lip = neckline.lowered(figure)
    for part in figure.parts.values():
        if part.mesh == model.BODY:
            part.n = model.normals(part.p, part.t)
    legs.dressed(figure, field.axis_now)
    facework.painted(figure)
    hairdo.grown(figure, implants.crown())
    neckline.chest(figure, shirt, lip)
    implants.made(figure)
    return figure, field


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument('--out', required=True)
    ask.add_argument('--surowe', action='store_true')
    ask.add_argument('--dlonie', action='store_true', help='the body\'s drawing on the hands and the neck of today too: a trial, not the game\'s file')
    a = ask.parse_args()
    figure, field = built()
    colours.cloth(figure)
    colours.sash(figure)
    jacket.bands(figure)
    jacket.darts(figure)
    cloth = jacket.copy_of(figure.part('Tops'))
    jacket.settled(figure, *(figure.part(k) for k in ('Tops', 'Body_00_SKIN', 'Accessory_03')))
    lighter.lighter(figure)
    hairdo.lit_nape(figure)
    hairdo.hairline(figure)
    legs.calm(figure.part('Bottoms'))
    for key in ('Bottoms', 'Accessory_02'):  # the trousers with their pocket
        legs.slimmed(figure.part(key), field.axis_now)
    jacket.collared(figure, cloth)
    body = wholebody.made(figure, field, BASE)
    closer.closer(figure, field)
    runs = wardrobe.counted(figure)
    merged.merged(figure)
    if a.dlonie:
        wholebody.in_game(figure)
    if not a.surowe:
        colours.filmed([*figure.parts.values(), body[0]])
    merged.fitted(figure)
    wholebody.patched(figure, body, *([lambda c: c] if a.surowe else []))
    wardrobe.made(figure, runs)
    size = figure.save(a.out)
    print(f'{a.out}: {size / 2 ** 20:.2f} MiB, {sum(figure.triangles().values())} trójkątów, {len({p.name for p in figure.parts.values()})} materiałów', figure.triangles())


if __name__ == '__main__':
    main()
