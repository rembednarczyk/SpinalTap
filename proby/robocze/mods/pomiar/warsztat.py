"""Wspólny początek pomiarów i arkuszy: dwa ciała, karnacje, atlas i osoby z modyfikacją."""
import copy
import json
import pathlib
import sys

TU = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(TU), str(TU.parent)]

import atlas as modul_atlasu  # noqa: E402
import czesci  # noqa: E402
import polacz  # noqa: E402
import ubierz  # noqa: E402
import zapis  # noqa: E402

PARTIA = TU.parent.parent
MODELE = pathlib.Path('/home/user/SpinalTap/packages/app/public/models')
KARTY = ('noga-ploza', 'pokrywa-ciemienia', 'stelaz-plecowy')
CIEMNA = (.60, .47, .40)
WLOSY = {'m': (46, 42, 52), 'k': (58, 40, 34), 'm-ciemna': (34, 30, 34), 'k-ciemna': (34, 30, 34)}


def osoba(kto):
    """`m` to ganger.vrm, `k` to base-female.vrm, dopisek `-ciemna` przyciemnia skórę."""
    o = zapis.Osoba(MODELE / {'m': 'ganger.vrm', 'k': 'base-female.vrm'}[kto[0]])
    if kto.endswith('ciemna'):
        o.karnacja(CIEMNA)
    ubierz.wlosy(o, WLOSY[kto])
    return o


class Warsztat:
    def __init__(self, kto=('m', 'k', 'm-ciemna', 'k-ciemna')):
        self.osoby = {k: osoba(k) for k in kto}
        self.atlas = modul_atlasu.Atlas({k: ubierz.kolory_osoby(o) for k, o in self.osoby.items()})
        self.png = ubierz.png(self.atlas.obraz())
        self.gniazda = {}

    def czysta(self, kto):
        o = self.osoby[kto]
        n = copy.copy(o)
        n.J, n.prym, n.obrazy = copy.deepcopy(o.J), [dict(q) for q in o.prym], list(o.obrazy)
        return n

    def buduj(self, id_karty, poziom, kto='m', wersja=0, ziarno=0, par=None):
        par = par or polacz.parametry(id_karty, poziom, ziarno)
        k = (par['gniazdo'], par['strona'], kto)
        m, c, G, b = czesci.zbuduj(par, self.osoby[kto], self.atlas, kto, polacz.GESTOSCI[wersja], self.gniazda.get(k))
        self.gniazda[k] = G
        return m, c, G, b, par

    def ubrana(self, id_karty, poziom, kto='m', wersja=0, ziarno=0, par=None):
        m, c, G, b, par = self.buduj(id_karty, poziom, kto, wersja, ziarno, par)
        if wersja:
            c = self.buduj(id_karty, poziom, kto, 0, ziarno, par)[1]
        o = self.czysta(kto)
        ubierz.zaloz(o, m, c, G, par['ubranie'], self.png)
        return o


def pozy(plik='pozy.json', ktory=''):
    """Klatki ruchu obu osób; `ktory`: początek nazwy pliku osoby z modyfikacją."""
    d = json.loads((PARTIA / 'tmp' / plik).read_text())
    if ktory:
        return {q: next(v for k, v in d.items() if ktory in k and k.endswith('-%s.vrm' % q)) for q in 'mk'}
    return {'m': next(v for k, v in d.items() if 'ganger' in k), 'k': next(v for k, v in d.items() if 'female' in k)}
