"""Plecak z klapą z plecionki (G-2149): `python3 -I tools/blender/garments/plecak/buduj.py [--sprawdz] [--out plik.glb]`.

Pisze `packages/app/public/garments/backpack.glb`: cztery ciała po cztery wersje odległości i obrazek z sześcioma kolorami. Ten sam
kod i te same pliki postaci dają ten sam plik, bajt w bajt; `--sprawdz` (self-test) porównuje go z plikiem w repo i niczego nie pisze.
Kształt, wymiary i kolory: `karta.json`, `palety.json`. Potem `pnpm wypiek:ktx2` robi wersję ze skompresowanym obrazkiem (README garments).
"""
import argparse
import copy
import io
import json
import pathlib
import sys

TU = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(TU))

import dodatki  # noqa: E402
import klapy  # noqa: E402
import worek  # noqa: E402
import zapis  # noqa: E402
from atlas import Atlas  # noqa: E402
from bryly import Siatka  # noqa: E402
from plecy import Plecy  # noqa: E402

PUBLICZNE = TU.parents[3] / 'packages/app/public'
PLIK = PUBLICZNE / 'garments/backpack.glb'
# Ciało w grze: (plik postaci, wariant z karty). Dziecko chodzi w pliku kobiety, ma niższy i szerszy worek.
CIALA = {'child': ('civilian.vrm', 'dziecko'), 'civilian': ('civilian.vrm', 'dorosly-wlosy'), 'ganger': ('ganger.vrm', 'dorosly'), 'kaito': ('kaito.vrm', 'dorosly')}
# Udział pełnej gęstości siatki w wersjach odległości.
GESTOSCI = (1., .45, .15, .05)
TYPY = {'korpus': worek.korpus, 'klapa': klapy.klapa, 'kieszenie': klapy.kieszenie, 'pasek': dodatki.pasek, 'sznurek': dodatki.sznurek, 'uchwyt': dodatki.uchwyt, 'regulator': dodatki.regulator, 'szelka': dodatki.szelka}


class Budowa:
    """Plecak w trakcie budowy: siatka `m`, plecy `G`, gęstość `g`, części, na których wiszą następne."""

    def __init__(self, siatka, plecy, gestosc, nosna):
        self.m, self.G, self.g, self.nosna = siatka, plecy, gestosc, nosna
        self.wezly, self.belki = {}, {}


def naloz(a, b):
    """Słownik a z wartościami b na wierzchu, w głąb."""
    return {**a, **{k: naloz(a[k], v) if isinstance(v, dict) and isinstance(a.get(k), dict) else copy.deepcopy(v) for k, v in b.items()}}


def zbuduj(karta, wariant, plecy, atlas, gestosc):
    """Siatka plecaka w kolorze pierwszego paska obrazka; inny kolor to przesunięcie v o wysokość paska."""
    m = Siatka(atlas, next(iter(atlas.kolory)), gestosc > .5)
    nosna = worek.WagaPlecow(plecy, *karta['zakres_wag'], karta['miekkosc'])
    b = Budowa(m, plecy, gestosc, nosna)
    for c in karta['czesci']:
        p = naloz(c, karta['warianty'][wariant].get(c['id'], {}))
        if gestosc < p.get('od_gestosci', 0):
            continue
        na_ubraniu = p['typ'] in ('szelka', 'regulator')
        m.czesc(p['id'], plecy.waga if na_ubraniu else nosna)
        ile = len(m.p)
        TYPY[p['typ']](b, p)
        m.wzor = None
        if not na_ubraniu:
            m.p[ile:] = [q * [plecy.szer, 1, 1] for q in m.p[ile:]]
    return m.gotowa(52.)


def wszystko():
    """(bajty pliku, {siatka: (punkty, trójkąty)})."""
    karta, atlas = json.loads((TU / 'karta.json').read_text()), Atlas()
    ciala, osoby = {}, {}
    for nazwa, (vrm, wariant) in CIALA.items():
        osoba = osoby.setdefault(vrm, None) or zapis.Osoba(PUBLICZNE / 'models' / vrm)
        osoby[vrm] = osoba
        plecy = Plecy(osoba)
        ciala[nazwa] = osoba, [zbuduj(karta, wariant, plecy, atlas, g) for g in GESTOSCI]
    png = io.BytesIO()
    atlas.obraz().save(png, 'PNG', optimize=True)
    return zapis.plik(ciala, png.getvalue()), {'%s-L%d' % (n, i): (len(m['P']), len(m['T'])) for n, (_, w) in ciala.items() for i, m in enumerate(w)}


def main():
    a = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    a.add_argument('--sprawdz', action='store_true', help='porównaj z plikiem w repo i niczego nie pisz')
    a.add_argument('--out', type=pathlib.Path, default=PLIK)
    a = a.parse_args()
    b, siatki = wszystko()
    if a.sprawdz:
        if a.out.read_bytes() != b:
            sys.exit('%s nie jest tym, co buduje ten kod: puść buduj.py bez --sprawdz' % a.out)
        return print('zgodny: %s' % a.out)
    a.out.write_bytes(b)
    print('%s: %d B' % (a.out, len(b)), siatki)


if __name__ == '__main__':
    main()
