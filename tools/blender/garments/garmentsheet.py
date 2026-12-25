"""Sheets of the garments for the eye (ADR-0132 E3e): the elements laid out, the garment put on layer by layer, the seams from near, the poses.

    python3 -I tools/blender/garments/garmentsheet.py --out DIR --card chars/<id>/karta.json [--baza HEAD.vrm] --ubrania a,b FILE.vrm ...
        [--pozy poses.json]

The files are `garmentbuild.py`'s; heads are smooth dummies. `poses.json` as for `garmentcheck.py`.
"""
import argparse
import io
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'characters')]
import garmentbuild  # noqa: E402
import gcard  # noqa: E402
import karta  # noqa: E402
import layers  # noqa: E402
import raster  # noqa: E402
import tailor  # noqa: E402
from garmentcheck import HEAD, SHOES, SKIN, Ubrany, view  # noqa: E402

CELL = 300
PLAIN = str.maketrans('ąćęłńóśźż', 'acelnoszz')  # the picture library's own letters have no others
FRAMES = ('stanie', 6, 35), ('chod', 8, 35), ('bieg', 0, 35), ('bieg', 3, 35), ('bieg', 6, 0), ('bieg', 7, 35), ('bieg', 14, 0), ('bieg', 8, 180), ('siad', 2, 35), ('siad', 2, 180), ('kucanie', 3, 0), ('kucanie', 3, 180)  # clip, frame, turn


def saved(rows, path):
    """The rows of [(label, picture)] as one PNG."""
    wide = max(sum(p.shape[1] for _, p in row) for row in rows)
    out = Image.new('RGB', (wide, sum(max(p.shape[0] for _, p in row) + 22 for row in rows)), 'white')
    pen, y = ImageDraw.Draw(out), 0
    for row in rows:
        x = 0
        for label, picture in row:
            out.paste(Image.fromarray(picture), (x, y + 22))
            pen.text((x + 6, y + 5), label.translate(PLAIN), 'black')
            x += picture.shape[1]
        y += max(p.shape[0] for _, p in row) + 22
    out.save(path)


def laid_out(card, garments, elements, materials, base):
    """[(label, picture)] of every element of the garments by itself, from its own best side."""
    who, worn, out = garmentbuild.figure(card, base)[2], [], []
    for g in garments:
        made = tailor.dress(who, g, elements, materials, who.card, worn)
        worn += made.values()
        layers.shaded([(g, made)])
        stitch = {e.get('rola', elements[e['element']]['rola']): elements[e['element']]['szew'].get('sciegi_mm') for e in g['elementy']}
        png, columns = layers.picture(g['kolory'], stitch)
        pic = np.asarray(Image.open(io.BytesIO(png)).convert('RGB'), float)
        for name, e in made.items():
            uv = layers.drawn(e, columns)

            def paint(k, share, e=e, uv=uv):
                q = np.einsum('nk,nkc->nc', share, uv[e.t[k]])
                return pic[(q[:, 1] * len(pic)).astype(int).clip(0, len(pic) - 1), (q[:, 0] * len(pic)).astype(int).clip(0, len(pic) - 1)]
            low, high = e.p.min(0), e.p.max(0)
            turn = 180 if name == 'plecy' or e.p[:, 2].mean() > .06 else 25
            out.append((f"{g['klucz']}: {name}, {len(e.t)}", raster.shaded(e.p, e.t, e.n, paint, turn, (low + high) / 2, max(np.ptp(e.p, axis=0).max() / 2 * 1.1, .02), (CELL, CELL))))
    return [out[i:i + 6] for i in range(0, len(out), 6)]


def put_on(body):
    """The figure as the layers come one over another, from the front and from behind."""
    names = sorted(set(body.layer) - {SKIN, SHOES, HEAD}, key=body.order.get)
    rows = []
    for turn, side in ((20, 'z przodu'), (180, 'z tyłu')):
        row = []
        for i in range(1, len(names) + 1):  # never without clothes: the first picture is the first garment alone
            own = np.isin(body.layer, names[:i])
            row.append((f"{side}: {' + '.join(names[:i])}, bez ciała", view(body, None, turn, [0, 1.0, 0], .72, (CELL, 480), own)))
        rows.append(row + [(f'{side}: postać', view(body, None, turn, [0, .95, 0], 1.0, (CELL + 200, 480)))])
    return rows


def near(body):
    """The seams and the edges from near, and the front as from 1.5 m."""
    at = lambda bone: -body.binds[body.names.index('J_Bip_' + bone)][3, :3]
    chest, arm, elbow, hips = at('C_UpperChest'), at('L_UpperArm'), at('L_LowerArm'), at('C_Hips')
    spots = (('kołnierz', chest + [0, .12, 0], 15, .11), ('pacha i bark', arm, 60, .12), ('mankiet', elbow, 40, .09), ('szew boczny', chest - [0, .15, 0], 85, .14),
             ('pasek i klamra', hips + [0, .08, 0], 10, .12), ('tył', chest, 180, .24), ('z 1,5 m', chest - [0, .1, 0], 25, .6))
    row = [(k, view(body, None, turn, p, half, (CELL, CELL))) for k, p, turn, half in spots]
    return [row[:4], row[4:]]


def main():
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    for name in ('--out', '--card', '--ubrania'):
        args.add_argument(name, required=True)
    args.add_argument('--baza')
    args.add_argument('--pozy')
    args.add_argument('files', nargs='+')
    a = args.parse_args()
    elements, garments, materials = (gcard.read(k) for k in ('elements', 'garments', 'materials'))
    os.makedirs(a.out, exist_ok=True)
    own = sorted((garments[k] for k in a.ubrania.split(',')), key=lambda g: g['warstwa'])
    saved(laid_out(karta.wczytaj(a.card), own, elements, materials, a.baza), os.path.join(a.out, 'elementy.png'))
    bodies = {os.path.basename(f)[:-4]: Ubrany(f) for f in a.files}
    for i, (name, body) in enumerate(list(bodies.items())[:2]):  # the second figure, without an apron, shows its belt
        if not i:
            saved(put_on(body), os.path.join(a.out, f'warstwy-{name}.png'))
        saved(near(body), os.path.join(a.out, f'szwy-{name}.png'))
    saved([[(n, view(b, None, turn, [0, .9, 0], .98, (CELL - 40, 420))) for n, b in bodies.items()] for turn in (20, 90, 180)], os.path.join(a.out, 'obsada.png'))
    if a.pozy:
        with open(a.pozy, encoding='utf-8') as fh:
            poses = json.load(fh)
        rows = []
        for (n, b), f in zip(bodies.items(), a.files):
            row = []
            for clip, k, turn in FRAMES:
                bones = poses[f][clip][k % len(poses[f][clip])]
                hips = np.array(bones['J_Bip_C_Hips']).reshape(4, 4)[3, :3] * [1, 1, b.posed(bones)[1]]
                row.append((f'{n}: {clip} {k}, {turn} st.', view(b, bones, turn, hips, .95, (CELL - 40, 340))))
            rows.append(row)
        saved(rows, os.path.join(a.out, 'pozy.png'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
