"""Jeden atlas 1024 dla wszystkich modyfikacji i poziomów: próbki (rola x paleta) oraz rysowane panele.

Rola osoby (`skora`, `styk-skory`, `wlosy`) ma własny wiersz na osobę, bo zależy od karnacji i włosów, a nie od wykonania.
"""
import json
import pathlib

import numpy as np
from PIL import Image, ImageDraw, ImageFont

BOK, PROBKA, WIERSZE, WLASNE = 1024, 16, 32, ('skora', 'styk-skory', 'wlosy')
TU = pathlib.Path(__file__).parent
# nazwa: (x, y, szerokość, wysokość) w pikselach
PANELE = {
    'numer-lej': (272, 0, 176, 112), 'numer-klapa': (464, 0, 128, 64), 'tabliczka': (608, 0, 128, 64), 'marka': (752, 0, 128, 64), 'rdza': (272, 128, 480, 64),
    'deski': (272, 208, 240, 240), 'torba': (528, 208, 240, 240), 'kontener': (784, 208, 240, 240), 'deski-bok': (0, 528, 240, 240), 'torba-bok': (256, 528, 240, 240),
    'kontener-bok': (512, 528, 240, 240), 'futeral': (768, 528, 240, 240), 'zlobki-0': (0, 784, 160, 112), 'zlobki-1': (176, 784, 160, 112), 'zlobki-2': (352, 784, 160, 112),
}


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def ciemniej(h, k):
    return tuple(int(min(255, v * k)) for v in (rgb(h) if isinstance(h, str) else h))


class Atlas:
    def __init__(self, osoby):
        """`osoby`: {nazwa: {skora, styk-skory, wlosy}} w zapisie #rrggbb, w stałej kolejności nazw."""
        d = json.loads((TU / 'palety.json').read_text())
        self.role, self.palety, self.osoby = d['role'], d['palety'], dict(sorted(osoby.items()))
        self.wiersz = {n: i for i, n in enumerate([*self.palety, *self.osoby])}
        assert len(self.wiersz) <= WIERSZE

    def probka(self, rola, paleta):
        """UV środka próbki; `paleta` = (nazwa palety, nazwa osoby)."""
        w = self.wiersz[paleta[1 if rola in WLASNE else 0]]
        return (self.role.index(rola) * PROBKA + PROBKA / 2) / BOK, (w * PROBKA + PROBKA / 2) / BOK

    def zlobki(self, osoba):
        return 'zlobki-%d' % (list(self.osoby).index(osoba) % 3)

    def panel(self, nazwa, u=(0, 1, 1, 0), v=(1, 1, 0, 0)):
        """UV rogów panelu; (u, v) od lewego górnego rogu, domyślnie rogi: lewy dolny, prawy dolny, prawy górny, lewy górny."""
        x, y, w, h = PANELE[nazwa]
        return np.stack([x + 1 + np.asarray(u, float) * (w - 2), y + 1 + np.asarray(v, float) * (h - 2)], -1) / BOK

    def obraz(self):
        im = Image.new('RGB', (BOK, BOK), (70, 72, 78))
        d = ImageDraw.Draw(im)
        for n, w in self.wiersz.items():
            for k, r in enumerate(self.role):
                c = self.osoby[n].get(r, '#808080') if n in self.osoby else self.palety[n][k]
                d.rectangle((k * PROBKA, w * PROBKA, k * PROBKA + PROBKA - 1, w * PROBKA + PROBKA - 1), fill=rgb(c))
        los = np.random.Generator(np.random.PCG64(20261228))
        for n, (x, y, w, h) in PANELE.items():
            p = Image.new('RGB', (w, h))
            if n.startswith('zlobki'):
                k = int(n[-1])
                rysuj_zlobki(ImageDraw.Draw(p), w, h, list(self.osoby.values())[k % len(self.osoby)]['wlosy'] if self.osoby else '#2a2f45')
            else:
                RYSUNKI[n](ImageDraw.Draw(p), w, h, los)
            im.paste(p, (x, y))
        return im


def napis(d, x, y, t, wys, kolor):
    d.text((x, y), t, font=ImageFont.load_default(wys), fill=kolor, anchor='mm')


def odpryski(d, w, h, los, ile, kolor, r=(1, 4)):
    for _ in range(ile):
        x, y, a = los.integers(0, w), los.integers(0, h), los.integers(*r)
        d.ellipse((x - a, y - a // 2 - 1, x + a, y + a // 2 + 1), fill=kolor)


def numer_lej(d, w, h, los):
    d.rectangle((0, 0, w, h), fill=rgb('#d5dbe0'))
    napis(d, w / 2, h * .46, 'KD 27', 60, rgb('#1d2a3d'))
    d.rectangle((0, h - 14, w, h), fill=rgb('#1d2a3d'))


def numer_klapa(d, w, h, los):
    d.rectangle((0, 0, w, h), fill=rgb('#d5dbe0'))
    napis(d, w / 2, h / 2, '0418', 52, rgb('#1d2a3d'))


def tabliczka(d, w, h, los):
    d.rectangle((0, 0, w, h), fill=rgb('#c9b98a'))
    napis(d, w / 2, h * .4, '9 1  -', 40, rgb('#5a4a34'))
    for _ in range(16):
        x, y = los.integers(0, w), los.integers(0, h)
        d.line((x, y, x + los.integers(8, 40), y - los.integers(4, 18)), fill=rgb('#7a6a4a'), width=2)
    odpryski(d, w, h, los, 9, rgb('#a5532f'), (2, 6))


def marka(d, w, h, los):
    d.rectangle((0, 0, w, h), fill=rgb('#e8ebe6'))
    d.polygon([(14, 50), (30, 14), (46, 50)], fill=rgb('#d9622b'))
    napis(d, 84, h / 2, 'LINT', 28, rgb('#41474f'))


def rdza(d, w, h, los):
    d.rectangle((0, 0, w, h), fill=rgb('#6f5a4e'))
    for _ in range(46):
        x, y, a = los.integers(0, w), los.integers(0, h), los.integers(8, 34)
        d.line((x - a * 2, y, x + a * 2, y + los.integers(-2, 3)), fill=rgb(['#7d5341', '#5f4a40', '#8a5a44', '#7c6a60'][los.integers(0, 4)]), width=int(los.integers(4, 12)))
    odpryski(d, w, h, los, 14, rgb('#a5532f'), (3, 9))
    d.rectangle((0, 0, w, 5), fill=rgb('#4b3a33'))
    d.rectangle((0, h - 6, w, h), fill=rgb('#4b3a33'))


def deski(d, w, h, los, bok=False):
    d.rectangle((0, 0, w, h), fill=rgb('#4f3b2c'))
    n = 4
    for i in range(n):
        y = i * h / n
        k = ['#b08a58', '#a37c4c', '#bd9764', '#98744a'][(i + bok) % 4]
        d.rectangle((0, y + 7, w, y + h / n - 7), fill=rgb(k))
        for _ in range(4):
            q = y + 12 + los.integers(0, int(h / n) - 26)
            d.line((los.integers(0, 60), q, w - los.integers(0, 60), q + 2), fill=ciemniej(k, .82), width=2)
    for x in (10, w - 34):
        d.rectangle((x, 0, x + 24, h), fill=rgb('#8a6640'))
        for i in range(n):
            d.ellipse((x + 8, (i + .5) * h / n - 4, x + 16, (i + .5) * h / n + 4), fill=rgb('#3a2c22'))
    if not bok:
        d.rectangle((66, 74, 174, 122), fill=rgb('#5f7f78'))
        napis(d, 120, 98, 'TARG', 38, rgb('#e4dcc0'))


def torba(d, w, h, los, bok=False):
    d.rectangle((0, 0, w, h), fill=rgb('#aeb3b0'))
    d.rectangle((0, 0, w, 58), fill=rgb('#8d928e'))
    d.rectangle((0, 56, w, 62), fill=rgb('#2b2f36'))
    d.rectangle((0, h - 52, w, h - 30), fill=rgb('#e8ebe6'))
    d.rectangle((0, h - 24, w, h), fill=rgb('#5b6068'))
    for x in (8, w - 10):
        d.line((x, 62, x, h - 52), fill=rgb('#7a7f7c'), width=3)
    if not bok:
        d.polygon([(66, 162), (98, 84), (130, 162)], fill=rgb('#d9622b'))
        napis(d, 172, 128, '+4°', 44, rgb('#41474f'))


def kontener(d, w, h, los, bok=False):
    d.rectangle((0, 0, w, h), fill=rgb('#3b618f'))
    d.rectangle((0, 0, w, 12), fill=rgb('#2c4a70'))
    d.rectangle((0, h - 12, w, h), fill=rgb('#2c4a70'))
    # Pas 60 mm przy wysokości 460 mm.
    a = h * .30
    b = a + h * 60 / 460
    d.rectangle((0, a, w, b + 14), fill=rgb('#d5dbe0'))
    if not bok:
        napis(d, w / 2, (a + b) / 2 + 7, '518', 52, rgb('#1d2a3d'))
    d.line((0, h * .62, w, h * .62), fill=rgb('#24405f'), width=6)
    for x in ((40, w - 40) if not bok else (w / 2,)):
        d.rectangle((x - 13, h * .62 - 14, x + 13, h * .62 + 18), fill=rgb('#7f8992'))


def futeral(d, w, h, los):
    d.rectangle((0, 0, w, h), fill=rgb('#3a1f2b'))
    for i in range(0, 60, 4):
        d.ellipse((w * .22 + i / 2, h * .1 + i, w * .78 - i / 2, h * .9 - i), outline=ciemniej('#3a1f2b', 1 + i / 160))
    d.line((w / 2, 8, w / 2, h - 8), fill=rgb('#22121a'), width=5)


def rysuj_zlobki(d, w, h, kolor):
    d.rectangle((0, 0, w, h), fill=rgb(kolor))
    for i in range(-2, 15):
        y = i * h / 11
        q = [(x, y + 15 * np.sin(x / w * 3.4 + i * .28) + x * .12) for x in range(0, w + 8, 8)]
        d.line(q, fill=ciemniej(kolor, .45), width=4)
        d.line([(x, v + 3) for x, v in q], fill=ciemniej(kolor, 1.7), width=2)


RYSUNKI = {
    'numer-lej': numer_lej, 'numer-klapa': numer_klapa, 'tabliczka': tabliczka, 'marka': marka, 'rdza': rdza, 'deski': deski, 'torba': torba, 'kontener': kontener,
    'deski-bok': lambda *a: deski(*a, bok=True), 'torba-bok': lambda *a: torba(*a, bok=True), 'kontener-bok': lambda *a: kontener(*a, bok=True), 'futeral': futeral,
}
