"""Zapisuje plecak 2: pliki L0-L3 na każde ciało i wariant, atlas i osoby do podglądu gry. `buduj_2.py [vrm]` pomija pliki glb."""
import json
import sys

sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'pomiar'))
import polacz  # noqa: E402
import zapis  # noqa: E402
from warsztat import PARTIA, PLIKI, Warsztat  # noqa: E402

ID = 'plecak-2'
NOSZA = [('c', 'dziecko'), ('c', 'dorosly-wlosy'), ('h', 'dorosly-waski'), ('m', 'dorosly'), ('t', 'dorosly')]
if __name__ == '__main__':
    w = Warsztat(('m', 'c', 'h', 't'))
    if 'vrm' not in sys.argv:
        (PARTIA / 'glb/atlas.png').write_bytes(w.png)
        r = {}
        for kto, war in NOSZA:
            for v in range(4):
                n = '%s-%s-%s-L%d' % (ID, war, PLIKI[kto][:-4], v)
                r[n] = zapis.zapisz_glb(PARTIA / 'glb' / (n + '.glb'), w.buduj(ID, None, kto, v, par=polacz.rzecz(ID, war))[0], w.osoby[kto])
        r['atlas.png'] = dict(bajty=len(w.png))
        (PARTIA / 'glb/rozmiary.json').write_text(json.dumps(r, indent=1))
        print({k: (x.get('trojkaty'), x['bajty']) for k, x in r.items()})
    for kto, war, pal, vs in (('c', 'dziecko', 2, range(4)), ('m', 'dorosly', 5, range(4)), ('h', 'dorosly-waski', 1, (0,)), ('t', 'dorosly', 0, (0,)), ('c', 'dorosly-wlosy', 3, (0,))):
        for v in vs:
            w.ubrana(ID, None, kto, v, par=polacz.rzecz(ID, war, pal)).zapisz(PARTIA / 'podglad' / ('%s-%s-%s-L%d.vrm' % (ID, war, kto, v)))
    for pal in range(5):  # szósty kolor to koniak, zapisany wyżej
        w.ubrana(ID, None, 'm', 0, par=polacz.rzecz(ID, 'dorosly', pal)).zapisz(PARTIA / 'podglad' / ('%s-kolor-%d.vrm' % (ID, pal)))
