"""Zestaw do ślepej oceny: dziesięć obrazów bez podpisów w `slepa/`, klucz obok, poza tym katalogiem."""
import json

import numpy as np
from PIL import Image

from arkusze import GLOWA, KARTY, NOGA, PARTIA, PLECY, Arkusze, polacz

PYTANIA = """# Ślepa ocena, 10 obrazów

Obejrzyj obrazy 01 do 10 po kolei, każdy raz, bez zaglądania do innych plików. Przy każdym odpowiedz:

1. Co to jest i do czego służy (własnymi słowami)?
2. Który z czterech poziomów: A sklecone z odzyskanych części, B zwykły wyrób seryjny, C sprzęt służbowy albo firmowy, D zrobione na miarę dla kogoś bogatego?

Odpowiedzi zapisz w pliku `odpowiedzi.md`. Obraz jest zaliczony, gdy obie odpowiedzi są trafne. Próg zestawu: 7 z 10.
"""


def main():
    a, los = Arkusze(), np.random.Generator(np.random.PCG64(7))
    pary = [(i, p) for i in KARTY for p in polacz.POZIOMY]
    pary = [pary[k] for k in los.permutation(len(pary))[:10]]
    kat = PARTIA / 'slepa'
    kat.mkdir(exist_ok=True)
    klucz = {}
    for n, (i, p) in enumerate(pary):
        kto = ('m', 'k', 'm-ciemna', 'k-ciemna')[n % 4]
        az = {NOGA: (125, 55), GLOWA: (-125, -150), PLECY: (150, 125)}[i][n % 2]
        o = a.pole(a.sc(i, p, kto), i, kto, az, (900, 1000))
        Image.fromarray(o).save(kat / ('%02d.png' % (n + 1)))
        klucz['%02d' % (n + 1)] = dict(pozycja=i, poziom=p, litera='ABCD'[polacz.POZIOMY.index(p)])
    (kat / 'pytania.md').write_text(PYTANIA)
    (PARTIA / 'slepa-klucz.json').write_text(json.dumps(klucz, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
