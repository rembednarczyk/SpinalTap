"""Pomiary na obrazie w kadrze gry (1920 px, 80 stopni w poziomie): pole znaku, odróżnialność, skok konturu przy zmianie wersji."""
import numpy as np
from scipy.ndimage import distance_transform_edt

import raster as R

KIERUNKI = range(0, 360, 45)
OKO = 1.6
# Pole karty z 3 i 10 m (px) i progi odległości zmiany wersji (m).
POLE = {'noga-ploza': (1000, 90), 'pokrywa-ciemienia': (400, 35), 'stelaz-plecowy': (5650, 505)}
PROGI_WERSJI = (8., 20., 45.)
SRODEK = {'noga-ploza': lambda o: [o.poz['J_Bip_L_LowerLeg'][0], .26, 0.], 'pokrywa-ciemienia': lambda o: [0, o.poz['J_Bip_C_Head'][1] + .09, 0.], 'stelaz-plecowy': lambda o: [0, o.poz['J_Bip_C_UpperChest'][1] - .05, .1]}
WYCINEK = {'noga-ploza': 300, 'pokrywa-ciemienia': 200, 'stelaz-plecowy': 420}


def kadr(id_karty, osoba, azymut, odl, razy=1.):
    n = max(16, int(np.ceil(WYCINEK[id_karty] * 3 / odl)) // 2 * 2)
    return R.Kamera(SRODEK[id_karty](osoba), azymut, odl, (n * int(razy), n * int(razy)), f=R.F_GRY * razy, oko_y=OKO)


def obrazy(sc, id_karty, odl, poza, pora='dzien'):
    g = sc.poza(poza)
    return [sc.obraz(kadr(id_karty, sc.osoba, a, odl), pora=pora, gotowe=g) for a in KIERUNKI]


def zmienione(a, b):
    return [int(R.rozne(x, y).sum()) for x, y in zip(a, b)]


def maska(sc, id_karty, azymut, odl, poza, razy=8):
    """Piksele, na których z przodu jest modyfikacja, w `razy` drobniejszej siatce."""
    p, _ = sc.poza(poza)
    f, _, _ = R.przod(p, sc.t, kadr(id_karty, sc.osoba, azymut, odl, razy), sc.alfa)
    mod = np.array(['Mech' in m for m in sc.mat])
    return (f >= 0) & mod[np.maximum(f, 0)]


def skok(a, b, razy=8):
    """O ile pikseli gry przesuwa się kontur: grubość najgrubszego miejsca, które jest w jednej masce, a nie ma go w drugiej."""
    x = a ^ b
    return 0. if not x.any() else float(2 * distance_transform_edt(np.pad(x, 1)).max() - 1) / razy
