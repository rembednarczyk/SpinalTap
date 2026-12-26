"""The apron's sheet of finished files in the game's own movement, beside the cloth Blender hangs on the same legs (ADR-0132 E3f).

    python3 -I tools/blender/garments/ruch.py wzor --card chars/mori/karta.json --baza HEAD.vrm --pozy POSES.json --klip bieg --out DIR
    python3 -I tools/blender/garments/ruch.py miara --card chars/mori/karta.json --baza HEAD.vrm --wzor DIR --pozy-w DIR FILE.vrm ...

`POSES.json`: `tools/character-preview/src/poses` with SEKI_POZY_PLACHTA=1 and SEKI_POZY_KROKI; the clips have 30 pictures a second and the clip `kroki`
is `drape.STEPS`. `wzor` writes `<klip>.npz` with the simulated sheet at every picture (a minute or two a clip). `miara` prints for each file (its poses in
`DIR/<name>.json`) and clip: the furthest point from that cloth, half of the points, the trousers seen before the sheet and the sheet inside them (cm2, the
worst picture), how much a point's way changes from one picture to the next (mm, in the hips' own frame), over the clip and in its last third of a second, and the
sharpest corner of the hem's middle (degrees, the mean and the worst picture; `rabek_caly`: from side to side, `rabek_wzor`: the middle of the simulated cloth's).
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'characters')]
import numpy as np  # noqa: E402

import apron  # noqa: E402
import garmentcheck as gc  # noqa: E402
import wzor  # noqa: E402

FPS, INTO, GAP = 60, 30, 2  # simulated frames a second, keys on the way from the file's pose into the clip, and frames between two keys
CLIPS = 'stanie', 'chod', 'bieg', 'zwrot', 'zwrot w biegu', 'siad', 'kucanie'


def bones_of(poses, clip):
    return next(iter(poses.values()))[clip]


def laid(p, w, who, bones):
    """The points with the weights `w` over the figure's skeleton in a picture of the engine's, turned as the file is."""
    m = np.array([np.array(bones.get(n, np.eye(4))).reshape(4, 4) for n in who.names])  # the skeleton's root holds no point
    at = np.array([who.places[n] for n in who.names])
    flip = np.sign(np.linalg.det(m[1, :3, :3]))
    local = p[:, None] - at[None]
    return np.einsum('nb,nbk->nk', w, np.einsum('nbi,bik->nbk', local, m[:, :3, :3]) + m[:, 3, :3]) * [1, 1, flip]


def simulated(who, sheet, card, frames):
    """[the finer sheet's points] at every picture of a clip, its triangles that hang; the cloth gets half a second into the first picture and as long to settle."""
    p, t, w, free = sheet
    hangs = np.tile(wzor.hanging(t, free), 4 ** wzor.FINER)
    for _ in range(wzor.FINER):
        t, p, w, free = wzor.finer(t, p, w, free)
    keys = lambda q, v: [q + (laid(q, v, who, frames[0]) - q) * min(1, k / INTO * 2) for k in range(INTO)] + [laid(q, v, who, f) for f in frames]
    # every joint turns the shorter way only in small steps, so the way in goes straight from place to place: the cloth is slack there and settles after it
    given = {'sheet': keys(p, w), 'sheet_t': t, 'held': 1 - free, 'gap': GAP, 'still': 2, 'fps': FPS, 'keep': len(frames),
             'body': keys(who.legs, who.cut.trousers_w), 'body_t': who.legs_t, **wzor.settings(card)}
    return wzor.blender(given)[2], t[hangs]


def worn(args):
    who, sheet, card = wzor.worn(args.card, args.baza)
    who.places = {n: -b[3, :3] for n, b in zip(who.names, gc.Ubrany(args.baza).binds)} if not hasattr(who, 'places') else who.places
    return who, sheet, card


def in_hips(body, bones, own):
    """The points `own` of a picture as the hips see them."""
    m = np.linalg.inv(body.binds[body.names.index('J_Bip_C_Hips')] @ np.array(bones['J_Bip_C_Hips']).reshape(4, 4))
    p, flip = body.posed(bones)
    return np.column_stack([p[own] * [1, 1, flip], np.ones(len(own))]) @ m[:, :3]


def shaken(p):
    """Millimetres by which each point's way changes from one picture to the next."""
    return np.linalg.norm(np.diff(p, 2, axis=0), axis=2) * 1000


def seen(body, bones):
    """cm2 of the trousers one sees before the sheet, from the worst of the sides `gc.patches` looks from."""
    return gc.patches(body, bones).get(('spodnie', 'fartuch'), (0.0,))[0]


def front(body):
    """The points of the sheet's front, in the order of `apron.laid`."""
    own = np.unique(body.t[(body.layer == 'fartuch') & (body.piece == 'przod')])
    return own.min() + np.arange(apron.face())


def hem(body, wide=.09):
    """The points of the hem, as far as `wide` from its middle, from his left to his right, those a finer net has in the middle of two of them too."""
    row = front(body)[-apron.BIB[1]:]
    others = np.setdiff1d(np.unique(body.t[(body.layer == 'fartuch') & (body.piece == 'przod')]), row)
    middles = (body.p[row[1:]] + body.p[row[:-1]]) / 2
    row = np.concatenate([row, others[np.linalg.norm(body.p[others][:, None] - middles, axis=2).min(1) < 1e-5]])
    row = row[np.abs(body.p[row, 0]) < wide]
    return row[np.argsort(-body.p[row, 0])]


def corner(p):
    """The sharpest corner of a line in space, in degrees."""
    way = np.diff(p, axis=0)
    way = way / np.linalg.norm(way, axis=1, keepdims=True)
    return float(np.degrees(np.arccos(np.clip((way[1:] * way[:-1]).sum(1), -1, 1))).max())


def measured(body, frames, cloth, free, every):
    """The numbers of a clip; `cloth`: the simulated sheet's own points at every picture, or None."""
    own, hangs = front(body), free == 1
    ways = shaken(np.array([in_hips(body, f, own) for f in frames]))
    out = {'szarpniecie_p99': float(np.percentile(ways, 99)), 'szarpniecie': float(ways.max()), 'bezruch': float(ways[-10:].max())}
    placed = [body.posed(f)[0] for f in frames]
    for name, row in (('rabek_caly', hem(body, 9)), ('rabek', hem(body))):
        bends = [corner(p[row]) for p in placed]
        out[name] = [round(float(np.mean(bends))), round(max(bends))]
    if cloth is not None:
        same = np.searchsorted(own, np.intersect1d(row, own))
        bends = [corner(q[same[np.argsort(-body.p[own[same], 0])]].astype(float)) for q in cloth]
        out['rabek_wzor'] = [round(float(np.mean(bends))), round(max(bends))]
        off = np.array([np.linalg.norm(body.posed(f)[0][own] - q, axis=1)[hangs] for f, q in zip(frames, cloth)]) * 100
        out.update(polowa=float(np.median(off)), najwiecej=float(off.max()), srednio_najwiecej=float(off.max(1).mean()))
    looked = frames[::every]
    out.update(widac=[round(seen(body, f), 2) for f in looked], w_spodniach=[round(gc.inside(body, f), 1) for f in looked])
    return out


def main():
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('co', choices=('wzor', 'miara'))
    args.add_argument('--card', required=True)
    args.add_argument('--baza', required=True)
    args.add_argument('--pozy')
    args.add_argument('--pozy-w')
    args.add_argument('--klip', default=','.join(CLIPS))
    args.add_argument('--wzor')
    args.add_argument('--out')
    args.add_argument('--co-ile', type=int, default=3)
    args.add_argument('pliki', nargs='*')
    a = args.parse_args()
    who, sheet, card = worn(a)
    for clip in a.klip.split(','):
        if a.co == 'wzor':
            with open(a.pozy, encoding='utf-8') as fh:
                cloth, t = simulated(who, sheet, card, bones_of(json.load(fh), clip))
            np.savez(os.path.join(a.out, f'{clip}.npz'), p=cloth.astype(np.float32), t=t)
            print(f'{clip}: {len(cloth)} klatek', flush=True)
            continue
        cloth = np.load(os.path.join(a.wzor, f'{clip}.npz'))['p'][:, :apron.face()]
        for path in a.pliki:
            with open(os.path.join(a.pozy_w, os.path.splitext(os.path.basename(path))[0] + '.json'), encoding='utf-8') as fh:
                row = measured(gc.Ubrany(path), bones_of(json.load(fh), clip), cloth, sheet[3], a.co_ile)
            print(json.dumps({'klip': clip, 'plik': os.path.basename(path), **row}, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    main()
