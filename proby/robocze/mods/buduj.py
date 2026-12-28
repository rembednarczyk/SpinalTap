"""Zapisuje modyfikacje do plików: `glb/<id>-<poziom>-L0..L3.glb` na ciele `m` (podkatalog `k` na drugim), wspólny atlas i osoby do podglądu gry."""
import json
import sys

sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent / 'pomiar'))
import polacz  # noqa: E402
import zapis  # noqa: E402
from warsztat import KARTY, PARTIA, Warsztat  # noqa: E402


def pliki(w, kto, kat):
    kat.mkdir(parents=True, exist_ok=True)
    (kat / 'atlas.png').write_bytes(w.png)
    out = {}
    for i in KARTY:
        for p in polacz.POZIOMY:
            for v in range(len(polacz.GESTOSCI)):
                n = '%s-%s-L%d' % (i, p, v)
                out[n] = zapis.zapisz_glb(kat / (n + '.glb'), w.buduj(i, p, kto, v)[0], w.osoby[kto])
    return out


if __name__ == '__main__':
    cel = PARTIA / (sys.argv[1] if len(sys.argv) > 1 else 'glb')
    w = Warsztat(('m', 'k'))
    r = dict(m=pliki(w, 'm', cel), k=pliki(w, 'k', cel / 'k'), atlas_b=len(w.png))
    (cel / 'rozmiary.json').write_text(json.dumps(r, indent=1, sort_keys=True))
    print(len(r['m']) + len(r['k']), 'plików')
