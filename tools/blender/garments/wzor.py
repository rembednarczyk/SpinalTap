"""How the apron's sheet would hang as cloth: Blender's simulation as a measure of `drape.py` (ADR-0132 E3f).

    python3 -I tools/blender/garments/wzor.py --card chars/mori/karta.json --baza HEAD.vrm --out FILE.npz [--kroki 0,9,12]

The sheet as it is laid, the trousers and every step of `drape.STEPS` go to Blender (`clothsim.py`) with the numbers of the material's card; back comes the
place of each point once the cloth has come to rest. Beside it stand the cloth of `drape.hung` and the sheet as the file has it. Nothing of this
goes into a figure's file: it is a measure, good to about 3 cm in a kneel (`THREADS`).
"""
import argparse
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'characters')]
import numpy as np  # noqa: E402

import apron  # noqa: E402
import drape  # noqa: E402
import garmentbuild  # noqa: E402
import garmentcheck  # noqa: E402
import gcard  # noqa: E402
import karta  # noqa: E402
import pieces  # noqa: E402
import tailor  # noqa: E402

BLENDER = os.environ.get('SEKI_BLENDER', '/usr/bin/blender')
NAMES = ('skłon L', 'skłon P', 'chód L', 'chód P', 'bieg 1 L', 'bieg 1 P', 'bieg 2 L', 'bieg 2 P', 'bieg 3 L', 'bieg 3 P', 'klęk L', 'klęk P', 'siad', 'prosto')
FINER = 2  # times each triangle of the sheet is cut in four for the simulation
THREADS = 2  # fixed: with one number of threads Blender writes the same bytes again, with another a kneeling sheet lies up to 3 cm elsewhere
CUTS = 2 ** FINER  # a triangle of the sheet is looked at in as many places as the simulated one has triangles there
GAP, STILL = 5, 60  # frames between two parts of the way into a step, and frames to come to rest


def settings(card):
    """The material's numbers in Blender's own: its presets for cotton, denim and leather lie on these curves."""
    stiff = card['zgiecie_uNm'] / 10
    return {'mass': .3 * card['ciezar_g_m2'] / 150, 'tension': 15 * stiff ** .43, 'bending': .5 * stiff ** 1.4, 'friction': min(card['tarcie'] * 100, 80), 'room': card['luz_w_ruchu_mm'] / 1000}


def finer(t, *rows):
    """The triangles each cut in four by the middles of their edges, and the points' `rows` with the middles' own after them."""
    edges, k = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), axis=1), axis=0, return_inverse=True)
    a, b, c = k.reshape(3, -1) + len(rows[0])
    cut = np.concatenate([np.column_stack(x) for x in ((t[:, 0], a, c), (a, t[:, 1], b), (c, b, t[:, 2]), (a, b, c))])
    return cut, *(np.concatenate([x, x[edges].mean(1)]) for x in rows)


def hanging(t, free):
    """Which triangles are not wholly held: those that pass from the belt to the free sheet hang too, and cut into the thighs first."""
    return (free[t] > 0).any(1)


def blender(given, threads=THREADS):
    """(the points of the sheet at rest, how far each went in the last frame) for what `clothsim.py` reads."""
    with tempfile.TemporaryDirectory() as tmp:
        source, target = os.path.join(tmp, 'we.npz'), os.path.join(tmp, 'wy.npz')
        np.savez(source, **given)
        done = subprocess.run([BLENDER, '-b', '--factory-startup', '-t', str(threads), '--python-exit-code', '1', '--python', os.path.join(HERE, 'clothsim.py'), '--', source, target], capture_output=True, text=True)
        if done.returncode or not os.path.exists(target):
            raise RuntimeError(f'Blender: {(done.stdout + done.stderr)[-2000:]}')
        out = np.load(target)
        return (out['p'], out['went'], *([out['kept']] if 'keep' in given else []))


def simulated(sheet, who, card, step):
    """(where the sheet's own points lie, the whole finer sheet, its triangles that hang, the furthest way of a point in the last frame) of a step."""
    p, t, w, free = sheet
    count, hangs = len(p), np.tile(hanging(t, free), 4 ** FINER)  # `finer` puts the four parts one after another
    for _ in range(FINER):
        t, p, w, free = finer(t, p, w, free)
    poses = [drape.bones(who.s.at, who.names, step, k / drape.STAGES) for k in range(drape.STAGES + 1)]
    lies, went = blender({'sheet': [drape.moved(p, w, x)[0] for x in poses], 'sheet_t': t, 'held': 1 - free, 'gap': GAP, 'still': STILL,
                          'body': [drape.moved(who.legs, who.cut.trousers_w, x)[0] for x in poses], 'body_t': who.legs_t, **settings(card)})
    return lies[:count], lies, t[hangs], float(went.max())


def worn(path, base):
    """(who, the apron's sheet as `apron.laid` has it, its material's card) of a figure's card."""
    card, elements, garments, materials = karta.wczytaj(path), *(gcard.read(k) for k in ('elements', 'garments', 'materials'))
    who, under = garmentbuild.figure(card, base)[2], []
    for key in ('koszula', 'spodnie'):
        under += tailor.dress(who, garments[key], elements, materials, who.card, under).values()
    entry = next(e for e in garments['fartuch']['elementy'] if e.get('rodzaj') == 'fartuch')
    own = gcard.sewn(entry, garments['fartuch'], elements, materials)
    return who, apron.laid(who, who.card, own, pieces.Pod(apron.lying_under(under))), own['tkanina']


def sunk(who, step, p, t, cuts):
    """Square centimetres of a sheet's triangles `t` that lie inside the trousers in a step."""
    return garmentcheck.within(p, t, drape.moved(who.legs, who.cut.trousers_w, drape.bones(who.s.at, who.names, step))[0], who.legs_t, cuts)


def apart(x, own, free, hem):
    """Centimetres from the points of the simulated sheet `own` to the same points of the sheet `x`: of half of them, of 95% and of the furthest, and how much
    higher the hem of `x` lies. Only what hangs wholly free counts: a point held at the belt is near however the sheet hangs."""
    off = np.linalg.norm(x - own, axis=1)[free == 1] * 100
    return {'polowa': float(np.median(off)), 'p95': float(np.percentile(off, 95)), 'najwiecej': float(off.max()), 'rabek': float(((x - own)[hem, 1] * 100).mean())}


def compared(who, sheet, card, steps):
    """[{the step's numbers}] and [{the places of the three sheets}], and the triangles that hang of the simulated one."""
    p, t, w, free = sheet
    hangs = t[hanging(t, free)]
    learnt = apron.taught(who, sheet, card)
    under, hem = (who.legs, who.legs_t, who.cut.trousers_w), np.arange(apron.face()).reshape(apron.BIB)[-1]
    made = [simulated(sheet, who, card, drape.STEPS[k]) for k in steps]
    rows, places = [], []
    for k, (own, fine, fine_t, went) in zip(steps, made):
        step = drape.STEPS[k]
        near = {'opadanie': drape.hung(p, t, w, free, under, who.s.at, who.names, step, card['luz_w_ruchu_mm'] / 1000, drape.sukno(card)),
                'plik': drape.moved(*learnt, drape.bones(who.s.at, who.names, step))[0]}
        row = {'krok': NAMES[k], 'ruch_mm': went * 1000, 'wzor_w_spodniach_cm2': sunk(who, step, fine, fine_t, 1)}
        for name, x in near.items():
            row[name] = {**apart(x, own, free, hem), 'w_spodniach_cm2': sunk(who, step, x, hangs, CUTS)}
        rows.append(row)
        places.append({'krok': NAMES[k], 'wzor': fine, **near})
    return rows, places, fine_t


def main():
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('--card', required=True)
    args.add_argument('--baza')
    args.add_argument('--out', required=True)
    args.add_argument('--kroki', default=','.join(map(str, range(len(drape.STEPS)))))
    a = args.parse_args()
    who, sheet, card = worn(a.card, a.baza)
    rows, places, fine_t = compared(who, sheet, card, [int(k) for k in a.kroki.split(',')])
    for r in rows:
        print(f"{r['krok']:9} wzór: ruch {r['ruch_mm']:.2f} mm, w spodniach {r['wzor_w_spodniach_cm2']:.1f} cm2; " + '; '.join(
            f"{k}: połowa {v['polowa']:.1f}, 95% {v['p95']:.1f}, najwięcej {v['najwiecej']:.1f}, rąbek {v['rabek']:+.1f} cm, w spodniach {v['w_spodniach_cm2']:.1f} cm2" for k, v in r.items() if isinstance(v, dict)))
    np.savez(a.out, t=sheet[1][hanging(sheet[1], sheet[3])], fine_t=fine_t, legs_t=who.legs_t, **{f"{x['krok']}/{k}": v for x in places for k, v in x.items() if k != 'krok'},
             **{f"{x['krok']}/spodnie": drape.moved(who.legs, who.cut.trousers_w, drape.bones(who.s.at, who.names, drape.STEPS[NAMES.index(x['krok'])]))[0] for x in places})


if __name__ == '__main__':
    main()
