"""Arkusze do obejrzenia: `python3 mods/arkusze.py [nazwa …]`. Polskie podpisy, bok do 2000 px, najwyżej osiem pól."""
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'pomiar'))
from warsztat import KARTY, PARTIA, Warsztat, polacz, pozy  # noqa: E402
import geometria as g  # noqa: E402
import raster as R  # noqa: E402
import scena  # noqa: E402
import widok  # noqa: E402

NOGA, GLOWA, PLECY = KARTY
NAZWA = {NOGA: 'Noga z płozą', GLOWA: 'Pokrywa ciemienia', PLECY: 'Stelaż plecowy'}
PLIK = {NOGA: 'ploza', GLOWA: 'pokrywa', PLECY: 'stelaz'}
OSOBA = {'m': 'mężczyzna, jasna skóra', 'k': 'kobieta, jasna skóra', 'm-ciemna': 'mężczyzna, ciemna skóra', 'k-ciemna': 'kobieta, ciemna skóra'}
SRODEK = {NOGA: ('J_Bip_L_LowerLeg', (0, -.23, -.02)), GLOWA: ('J_Bip_C_Head', (.02, .09, .0)), PLECY: ('J_Bip_C_UpperChest', (0, -.09, .06))}
STANIE = 17  # klatka spokojnego stania: stopy obok siebie, głowa prosto
WYS = {NOGA: .82, GLOWA: .42, PLECY: 1.0}  # ile metrów mieści się w polu
CZCIONKA = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def napis(roz):
    return ImageFont.truetype(CZCIONKA, roz)


class Arkusze:
    def __init__(self):
        self.w, self.ruch = Warsztat(), pozy('ruch.json')
        self.poza = pozy('pozy.json')
        self.pam = {}

    def sc(self, i, p, kto='m', v=0):
        k = (i, p, kto, v)
        if k not in self.pam:
            self.pam[k] = scena.Scena(self.w.ubrana(i, p, kto, v))
        return self.pam[k]

    def stoi(self, kto):
        return self.poza[kto[0]]['stanie'][STANIE]

    @staticmethod
    def przy(kosci, kosc, o):
        """Punkt kadru przy kości w danej pozie, w osiach pliku."""
        return list(np.asarray(kosci[kosc]).reshape(4, 4)[3, :3] * [1, 1, -1] + o)

    def pole(self, s, i, kto, az, roz, odl=3., pora='dzien', kosci=0, cel=None, wys=None, el=None, razy=None):
        """Pole `roz` z kamery stojącej w odległości `odl`; `razy`: kadr gry powiększony tyle razy bez wygładzania."""
        ko = self.stoi(kto) if kosci == 0 else kosci
        cel = cel if isinstance(cel, list) else self.przy(ko, *(cel or SRODEK[i]))
        wys = wys or WYS[i]
        k = dict(el=el) if el is not None else dict(oko_y=1.6)
        if razy:
            a = s.obraz(R.Kamera(cel, az, odl, (roz[0] // razy, roz[1] // razy), **k), ko, pora)
            return np.kron(a, np.ones((razy, razy, 1), np.uint8))
        return s.obraz(R.Kamera(cel, az, odl, roz, f=roz[1] / wys * odl, **k), ko, pora)


def zloz(nazwa, tytul, pola, kolumny, uwaga=''):
    """`pola`: lista (obraz, podpis)."""
    h, w = pola[0][0].shape[:2]
    pas, gora = 40, 60
    rz = -(-len(pola) // kolumny)
    im = Image.new('RGB', (w * kolumny + 8 * (kolumny - 1), gora + rz * (h + pas) + (34 if uwaga else 0)), (250, 250, 250))
    d = ImageDraw.Draw(im)
    d.text((14, 12), tytul, fill=(20, 20, 30), font=napis(30))
    for n, (a, p) in enumerate(pola):
        x, y = n % kolumny * (w + 8), gora + n // kolumny * (h + pas)
        im.paste(Image.fromarray(a), (x, y))
        f = 23
        while d.textlength(p, font=napis(f)) > w - 16:
            f -= 1
        d.text((x + 10, y + h + 6), p, fill=(20, 20, 30), font=napis(f))
    if uwaga:
        d.text((14, im.height - 32), uwaga, fill=(90, 90, 100), font=napis(20))
    if max(im.size) > 2000:
        s = 2000 / max(im.size)
        im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    kat = PARTIA / 'arkusze'
    kat.mkdir(exist_ok=True)
    im.save(kat / (nazwa + '.png'))
    print(kat / (nazwa + '.png'), im.size)


def poziomy(a, i):
    kat = {NOGA: ((0, 'przód'), (90, 'bok'), (180, 'tył')), GLOWA: ((-90, 'bok'), (-135, 'skos od tyłu'), (180, 'tył')), PLECY: ((0, 'przód'), (90, 'bok'), (180, 'tył'))}[i]
    for cz, p2 in enumerate((polacz.POZIOMY[:2], polacz.POZIOMY[2:])):
        pola = [(a.pole(a.sc(i, p), i, 'm', az, (480, 700)), polacz.podpis(p) + ', ' + n) for p in p2 for az, n in kat]
        zloz('1-poziomy-%s-%d' % (PLIK[i], cz + 1), NAZWA[i] + ', z 3 m (powiększone)', pola, 3)


def styk(a, i):
    cel = {NOGA: ('J_Bip_L_LowerLeg', (0, -.12, 0)), GLOWA: ('J_Bip_C_Head', (.05, .11, .03)), PLECY: ('J_Bip_C_UpperChest', (0, 0, .08))}[i]
    az, wys = {NOGA: (125, .34), GLOWA: (-125, .24), PLECY: (105, .56)}[i]
    pola = [(a.pole(a.sc(i, p), i, 'm', az, (900, 640), 1.2, cel=cel, wys=wys, el=12), polacz.podpis(p)) for p in polacz.POZIOMY]
    zloz('2-styk-' + PLIK[i], NAZWA[i] + ': styk z ciałem, z 1,2 m', pola, 2)


def odleglosci(a, i):
    az = {NOGA: 125, GLOWA: -145, PLECY: 150}[i]
    pola = []
    for pora, pn in (('dzien', 'dzień'), ('noc', 'noc')):
        for odl, razy in ((3., 1), (10., 2), (25., 4)):
            kadr = dict(cel=a.przy(a.stoi('m'), 'J_Bip_C_Hips', (0, -.1, 0))) if odl > 10 else {}
            obr = [a.pole(a.sc(i, p), i, 'm', az, (308, 352), odl, pora, razy=razy, **kadr) for p in polacz.POZIOMY]
            pola.append((np.concatenate([np.concatenate(obr[:2], 1), np.concatenate(obr[2:], 1)]), '%d m, %s, powiększone %d×' % (odl, pn, razy)))
    zloz('3-odleglosci-' + PLIK[i], NAZWA[i] + ' w pikselach gry; w każdym polu u góry poziomy 1 i 2, u dołu 3 i 4', pola, 3)


def karnacje(a, i):
    az = {NOGA: 55, GLOWA: -120, PLECY: 125}[i]
    pola = [(a.pole(a.sc(i, p, o), i, o, az, (480, 640), 3., wys=WYS[i] * .9), '%s, %s' % (polacz.podpis(p), OSOBA[o])) for p in (polacz.POZIOMY[0], polacz.POZIOMY[3]) for o in OSOBA]
    zloz('4-osoby-' + PLIK[i], NAZWA[i] + ': dwa ciała i dwie karnacje', pola, 4)


def linia(o, kam, y=0., kat=0.):
    """Podłoga z boku: kreska pod stopami (albo pochyła)."""
    im = Image.fromarray(o)
    d = ImageDraw.Draw(im)
    z = np.linspace(-1, 1, 201)
    h = -z * np.tan(np.radians(kat))
    p = kam.rzut(np.stack([np.full(201, -.10), y + h, z], 1))
    d.line([tuple(q[:2]) for q in p], fill=(200, 60, 30), width=3)
    return np.asarray(im)


def ploza_w_ruchu(a):
    s, roz = a.sc(NOGA, polacz.POZIOMY[1]), (480, 700)
    po = pozy('ruch-n.json', NOGA + '-' + polacz.POZIOMY[1])['m']
    fr = po['chod']
    kr = 34  # klatki jednego pełnego kroku przy 30 klatkach na sekundę
    kam = lambda c, w: R.Kamera(c, 90, 6., roz, f=roz[1] / w * 6., el=2)
    pola = []
    for n in range(8):
        f = fr[12 + round(n * kr / 8)]
        k = kam([0, .52, 0], 1.25)
        pola.append((linia(s.obraz(k, f), kam([0, .52, 0], 1.25)), 'klatka %d z 8' % (n + 1)))
    zloz('5-ploza-chod', 'Noga z płozą (bliższa): jeden krok z boku, kreska to podłoga', pola, 4, 'Ruch z proponowaną poprawką silnika, tylko dla osób z płozą. Dzisiejsza gra, w której płoza wisi, jest na następnym arkuszu.')
    pola = []
    for nz, r in (('dzisiaj', a.ruch['m']), ('po poprawce', po)):
        for kn, kl, nr in (('chód, odbicie', 'chod', 5), ('chód, odbicie później', 'chod', 43), ('bieg, podparcie', 'bieg', 16), ('bieg, podparcie później', 'bieg', 37)):
            pola.append((linia(s.obraz(kam([0, .52, 0], 1.25), r[kl][nr]), kam([0, .52, 0], 1.25)), kn + ', ' + nz))
    zloz('5-ploza-przed-i-po', 'Noga z płozą (bliższa): ta sama chwila dzisiaj (u góry) i po poprawce ruchu (u dołu)', pola, 4, 'Poprawka to propozycja zmiany w silniku gry, tylko dla osób z płozą, jeszcze niewprowadzona. Do tego czasu gracz widziałby górny rząd.')
    pola = []
    for nz, kl, nr, przod in (('siad', 'siad', 50, 0), ('przyklęk', 'kucanie', 50, -.35)):
        k = kam([0, .55, przod], 1.35)
        pola.append((linia(s.obraz(k, a.ruch['m'][kl][nr]), kam([0, .55, przod], 1.35)), nz))
    st = a.stoi('m')
    kost = float(s.osoba.poz['J_Bip_L_Foot'][2])
    for nz, kat, sch in (('stopień 17 cm, prawa noga niżej', 0, True), ('pochylnia 20 stopni pod górę', 20, False)):
        c = [0, .30, 0]
        k = kam(c, .80)
        o = s.obraz(k, None)
        if sch:
            pola.append((stopnica(o, kam(c, .80), kost), nz))
        else:
            pola.append((linia(o, kam(c, .80), y=kost * np.tan(np.radians(kat)), kat=kat), nz))
    zloz('5-ploza-siad-schodek', 'Noga z płozą (bliższa): siad, przyklęk, stopień i pochylnia', pola, 4, 'Stopień i pochylnia to przymiarka stojącej postaci: gra nie ma klipu wchodzenia.')


def spodnica(a):
    """Kobieta w biegu, największe zgięcie kolana: zdrowa noga i płoza w tej samej chwili, z bliska i z 3 m."""
    po, zd = pozy('ruch-n.json', NOGA + '-' + polacz.POZIOMY[1])['k']['bieg'], scena.Scena(a.w.czysta('k'))
    s, pola = a.sc(NOGA, polacz.POZIOMY[1], 'k'), []
    for nr in (20, 39):
        for sc, r, nz in ((zd, a.ruch['k']['bieg'], 'zdrowa noga'), (s, po, 'płoza')):
            for az, wys, jak in ((90, .75, 'z boku'), (150, 1.5, 'od tyłu, z 3 m')):
                cel = a.przy(r[nr], 'J_Bip_L_UpperLeg', (0, -.15 if wys < 1 else -.05, .15))
                pola.append((a.pole(sc, NOGA, 'k', az, (480, 560), 3., kosci=r[nr], cel=cel, wys=wys), '%s, %s' % (nz, jak)))
    zloz('9-ploza-spodnica', 'Kobieta w biegu, największe zgięcie kolana: zdrowa noga i płoza', pola, 4, 'Dwie chwile biegu (u góry i u dołu), ruch z proponowaną poprawką. Łuk listwy przechodzi przez brzeg spódnicy.')


def stopnica(o, kam, kost):
    im = Image.fromarray(o)
    d = ImageDraw.Draw(im)
    z0, z1 = kost + .10, kost - .19
    q = kam.rzut(np.array([[-.1, -.17, .6], [-.1, -.17, z0], [-.1, 0, z0], [-.1, 0, z1], [-.1, .17, z1], [-.1, .17, -.6]]))
    d.line([tuple(p[:2]) for p in q], fill=(200, 60, 30), width=3)
    return np.asarray(im)


def wersje(a, i):
    p, az = polacz.POZIOMY[1], {NOGA: 125, GLOWA: -135, PLECY: 150}[i]
    pola = [(a.pole(a.sc(i, p, v=v), i, 'm', az, (480, 560)), 'wersja %d z bliska: %d trójkątów' % (v + 1, len(a.w.buduj(i, p, 'm', v)[0]['T']))) for v in range(4)]
    for v, (odl, razy) in enumerate(zip(widok.progi_wersji(i), (4, 10, 20))):
        x = np.concatenate([a.pole(a.sc(i, p, v=v + q), i, 'm', az, (240, 560), odl, razy=razy) for q in (0, 1)], 1)
        pola.append((x, 'z %d m: wersja %d i %d obok siebie' % (odl, v + 1, v + 2)))
    zloz('6-wersje-' + PLIK[i], NAZWA[i] + ', ' + polacz.podpis(p) + ': cztery wersje na odległość', pola, 4)


def piaty(a):
    """Sprawdzian budowy: poziom z wymieszanych wartości."""
    pola = []
    for i, az in ((NOGA, 125), (GLOWA, -135), (PLECY, 150)):
        for n in range(2):
            s = scena.Scena(a.w.ubrana(i, None, 'm', par=polacz.wymieszany(i, n)))
            pola.append((a.pole(s, i, 'm', az, (480, 560)), '%s, mieszanka %d' % (NAZWA[i], n + 1)))
    zloz('8-piaty-poziom', 'Sztuczny piąty poziom z wymieszanych wartości (sprawdzian budowy)', pola, 3)


def main(co):
    a = Arkusze()
    for f in (poziomy, styk, odleglosci, karnacje, wersje):
        if not co or f.__name__ in co:
            for i in KARTY:
                f(a, i)
    if not co or 'ploza_w_ruchu' in co:
        ploza_w_ruchu(a)
    if not co or 'spodnica' in co:
        spodnica(a)
    if not co or 'piaty' in co:
        piaty(a)


if __name__ == '__main__':
    main(sys.argv[1:])
