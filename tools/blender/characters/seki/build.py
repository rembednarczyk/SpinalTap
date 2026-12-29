"""Seki by the user's drawing of 29 December (ADR-0132 E8s): `python3 -I build.py --out seki.vrm [--surowe]`.

`--surowe` leaves the pictures in the drawing's colours, for a look outside the game.
"""
import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import model  # noqa: E402  (finds the other tools)
import hairdo  # noqa: E402
import legs  # noqa: E402
import shape  # noqa: E402

BASE = os.path.join(HERE, '..', 'chars', 'seki', 'baza.vrm')


def built():
    figure = model.Figure(BASE)
    field = shape.shaped(figure)
    for part in figure.parts.values():
        if part.mesh == model.BODY:
            part.n = model.normals(part.p, part.t)
    legs.dressed(figure, field.axis_now)
    hairdo.grown(figure)
    return figure


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument('--out', required=True)
    ask.add_argument('--surowe', action='store_true')
    a = ask.parse_args()
    figure = built()
    size = figure.save(a.out)
    print(f'{a.out}: {size / 2 ** 20:.2f} MiB, {sum(figure.triangles().values())} trójkątów, {len(figure.parts)} materiałów', figure.triangles())


if __name__ == '__main__':
    main()
