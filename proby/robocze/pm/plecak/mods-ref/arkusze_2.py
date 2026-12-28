import numpy as np


def z_wlosami(s, kosci):
    """Klatki ruchu nie mają kości włosów: w arkuszu włosy idą sztywno za głową."""
    ko = dict(kosci)
    for sk in np.unique(s.sk):
        n, ib = s.osoba.kosci(sk), s.osoba.odwrotne(sk)
        if 'J_Bip_C_Head' in n:
            g = ib[n.index('J_Bip_C_Head')] @ np.asarray(kosci['J_Bip_C_Head']).reshape(4, 4)
            ko.update({k: (np.linalg.inv(b) @ g).ravel() for k, b in zip(n, ib) if k not in kosci and 'Hair' in k})
    return ko


def skladaj():
    """Arkusze z pól narysowanych rendererem gry (gra/arkusz.ts -> tmp/pola)."""
    import sys
    from pathlib import Path
    from PIL import Image
    K = Path(__file__).resolve().parents[1]
    sys.path[:0] = [str(K / 'mods'), str(K / 'mods/pomiar')]
    import arkusze
    im = lambda n, r=None: np.asarray((lambda x: x.resize(r, Image.NEAREST) if r else x)(Image.open(K / 'tmp/pola' / n).convert('RGB')))
    W = (('tyl', 'od tyłu'), ('skos', 'skosem'), ('bok', 'z boku'), ('gora', 'z góry, skosem'))
    for n, nazwa, tyt in (('hina', '1-plecak', 'Hina, plecak wiśniowy'), ('dorosly', '1-plecak-dorosly', 'Dorosły przechodzień, wersja 1 granatowa, wersja 2 koniakowa')):
        arkusze.zloz(nazwa, tyt + ': u góry wersja 1, u dołu wersja 2', [(im('a1-%s-%s-%s.png' % (n, v, w)), '%s, %s' % (o, p)) for v, o in (('v1', 'wersja 1'), ('v2', 'wersja 2')) for w, p in W], 4, 'Renderer gry, dzień. Propozycja, jeszcze nie w grze.')
    KOL = ('czarny', 'brązowy', 'wiśniowy', 'granatowy', 'grafitowy, piąty: dla Nao', 'koniak, szósty: propozycja')
    arkusze.zloz('2-kolory', 'Plecak, wersja 2: sześć kolorów na jednej teksturze 512 × 512', [(im('a2-%d.png' % i), k) for i, k in enumerate(KOL)], 3, 'Renderer gry, dzień. Cztery pierwsze z dzisiejszej puli gry.')
    OD = (('1.5', '1,5 m'), ('3', '3 m'), ('10', '10 m, wersja L0'), ('28', '28 m, wersja L1'))
    arkusze.zloz('3-odleglosci', 'Plecak, wersja 2: z 1,5, 3, 10 i 28 m w kadrze gry, dzień i noc', [(im('a3-%s-%s.png' % (d, p), (480, 480)), '%s, %s' % (o, q)) for p, q in (('dzien', 'dzień'), ('noc', 'noc')) for d, o in OD], 4, 'Wycinki klatki 1920 × 1080 z polem widzenia gry, powiększone do tej samej wielkości: 10 m ok. 3,7 raza, 28 m ok. 10 razy.')

    C = (('dorosly-waski-h', 'mori'), ('dorosly-t', 'kaito'), ('dorosly-wlosy-c', 'dorosły civilian'))
    P = [(im('a4-%s-%s.png' % (q, w)), '%s, %s' % (n, p)) for q, n in C for w, p in (('tyl', 'od tyłu'), ('bok', 'z boku'))]
    P += [(im('a5-h-a.png'), 'mori, chód ze skrętem *'), (im('a5-c-b.png'), 'Hina, bieg ze skrętem *')]
    arkusze.zloz('4-inne-ciala', 'Plecak, wersja 2: pozostałe ciała i ruch ze skrętem tułowia', P, 4, 'Renderer gry, dzień. * Własny podgląd z klatek gałęzi ze skrętem tułowia, najgorsza klatka z pomiaru; włosy idą tam sztywno za głową.')

    P = [(im('a6-v1-36.png'), 'wersja 1, 36 stopni'), (im('a6-r2-36.png'), 'poprzednia runda, 36 stopni')] + [(im('a6-v2-%d.png' % k), 'teraz, %d stopni' % k) for k in (20, 36, 60, 90)]
    P += [(im('a6-dorosly-36.png'), 'dorosły, wiśniowy, 36 stopni'), (im('a6-czarny-36.png'), 'dorosły, czarny, 36 stopni')]
    arkusze.zloz('5-od-przodu', 'Plecak, wersja 2: od przodu skosem, kąt liczony od przodu', P, 4, 'Renderer gry, dzień, kamera 2 m. Propozycja, jeszcze nie w grze.')


if __name__ == '__main__':
    skladaj()
