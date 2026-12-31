"""Duże napisy z bryłą: REMUR, NANA, アキラ, MŻYK, KABEL i splątany ZGRZYT."""

from bryla import *
from wzorki import *
from kosci import babel, klocek
import litery as L

TUSZ = "#140d1e"
SWIEZA = (0.95, 0.76)  # świeża farba na gładkim tynku: w 4 % wypełnienia widać por do ściany


def plotno(litery, szer, zapas, ziarno, wys=None):
    """Płótno skrojone do napisu: `zapas` (lewo, dół, prawo, góra) na bryłę, kontury i zacieki."""
    x0, y0, x1, y1 = unary_union(litery).bounds
    pole = (x0 - zapas[0], y0 - zapas[1], x1 + zapas[2], y1 + zapas[3])
    h = wys or int(np.ceil(szer * (pole[3] - pole[1]) / (pole[2] - pole[0]) / 16)) * 16
    return Plotno(szer, h, ziarno, pole)


def nierowne(litery, sila, ziarno, dlugosc=60):
    return [drzaca(g, sila, dlugosc, ziarno) for g in litery]


def mieszaj(a, b, m):
    m = m[..., None]
    return a * (1 - m) + (barwa(b) if isinstance(b, str) else b) * m


def remur():
    """REMUR: kanciaste litery, żar od dołu, obwody i raster."""
    lit = ulozone([L.R1(), L.E1(), L.M1(), L.U1(), L.R2()], [-15, -9, -13, -12], pochyl=6, wysokosci=[1.1, 0.96, 1, 0.97, 1.08], dol=[-3, 2, -1, 4, -2])
    lit = nierowne(lit, 0.7, 7)
    pl = plotno(lit, 1024, (12, 34, 24, 14), 11)
    pl.pory = SWIEZA
    pole = unary_union(lit).bounds
    sciezki, klin = pl.maska(obwody(pole, 5, 8.5, 90, 1.7)), pl.maska(odlamki(pole, 8, 18, 26))

    def wyp(pl, i, m):
        k = przejscie(pl, ["#c4124e", "#ff3b3b", "#ff8a1f", "#ffd83a", "#fff09a"], -8, 112, 0.2, i)
        k = mieszaj(k, "#ffffff", klin * 0.22)
        k = mieszaj(k, "#7a0f4e", raster_y(pl, -14, 46, 5.2))
        return mieszaj(k, "#d3420f", sciezki * krok(38, 50, pl.siatka()[1]))

    napis(pl, lit, wyp, wektor=(15, -15), boki=("#2fd6d8", "#17599c"), tusz=TUSZ, drugi=("#f4f1e6", 2.6), trzeci=("#7a35e8", 3.4), zaciek=20, splyw=("#f4f1e6", 5, 12, 27))
    for x, y, r in [(29, 104, 9), (322, 96, 7), (471, 16, 8)]:
        blysk(pl, x, y, r, obrys=TUSZ)
    return pl


def nana():
    """NANA: miękkie litery z cukru, bąble i siódemki (nana to po japońsku siedem)."""
    lit = ulozone([L.cukier_n(), L.cukier_a(), L.cukier_n(), L.cukier_a()], [-13, -15, -13], pochyl=-3, wysokosci=[1.08, 0.94, 1.02, 1.06], dol=[0, 5, -3, 2])
    lit = nierowne([affinity.rotate(g, k) for g, k in zip(lit, (4, -5, 3, -6))], 1.0, 3)
    pl = plotno(lit, 1024, (20, 32, 28, 20), 12)
    pl.pory = SWIEZA
    pole = unary_union(lit).bounds
    lista = bable(pole, 4, 60, (1.6, 7.5))
    kratka = pasy_ukosne(pl, 13, 0.75, 0, 0.42)

    def wyp(pl, i, m):
        k = przejscie(pl, ["#ff2f8e", "#ff5fae", "#ffa9d0", "#fff3e2"], -5, 104, 0.16, i)
        y = pl.siatka()[1]
        return mieszaj(k, "#ff8cc4", kratka * krok(58, 66, y + 14 * (szum(pl.ksztalt, 30 * pl.s, 9, 1) - 0.5)) * 0.7)

    def po(pl, i, m):
        pecherzyki(pl, m * (1 - krok(48, 62, pl.siatka()[1])), lista, "#ffd1e6")

    def chmura(pl, c):
        w = pl.pogrub(c, 11, 0.5)
        pl.mgielka(w, "#2be0c8", 9, 0.9)
        pl.poloz(pl.miekko(w, 1.4), "#23cdbb")
        pl.poloz(w * raster_y(pl, 112, 10, 6), "#8ff5dc")

    napis(pl, lit, wyp, wektor=(8, -15), boki=("#8a3cf0", "#4a1a9c"), tusz="#1b0f3a", kontur=3.3, drugi=("#fffdf4", 2.4), chmura=chmura, zaciek=14, po_literze=po, splyw=("#fffdf4", 4, 10, 22))
    for x, y, r in [(28, 100, 8), (224, 104, 7), (300, 16, 6)]:
        blysk(pl, x, y, r, obrys="#1b0f3a")
    return pl


def akira():
    """アキラ: ostrza płaskim pędzlem, kwas i turkus, cięte pasami prędkości."""
    lit = ulozone([L.kana_a(), L.kana_ki(), L.kana_ra()], [-6, 4], pochyl=9, wysokosci=[1.0, 0.98, 1.0], dol=[4, 0, 2])
    lit = nierowne(lit, 0.6, 5)
    pl = plotno(lit, 896, (12, 28, 34, 14), 13)
    pl.pory = SWIEZA
    pole = unary_union(lit).bounds
    kl = pl.maska(odlamki(pole, 21, 26, 40))
    osie = pl.maska(obwody(pole, 31, 9, 60, 1.6))

    def wyp(pl, i, m):
        k = przejscie(pl, ["#0c8f8c", "#19cfae", "#a8f03c", "#f4ff7a"], -16, 108, 0.14, i, 0.25)
        k = mieszaj(k, "#0a6f86", raster_y(pl, -30, 44, 5.4))
        k = mieszaj(k, "#f8ffd0", kl * 0.5)
        return mieszaj(k, "#1f9e5c", osie * krok(46, 58, pl.siatka()[1]))

    napis(pl, lit, wyp, wektor=(20, -11), boki=("#ff7a2e", "#b02a6b"), tusz=TUSZ, kontur=3.1, drugi=("#fff6e0", 2.6), trzeci=("#3a2fd0", 3.6), zaciek=16, splyw=("#fff6e0", 4, 9, 20))
    for x, y, r in [(16, 98, 9), (188, 108, 8), (330, 70, 7)]:
        blysk(pl, x, y, r, obrys=TUSZ)
    return pl


def mzyk():
    """MŻYK (mżawka po łobuzersku): litery ciekną, deszcz w wypełnieniu."""
    lit = [babel(z, 24, 36, 3) for z in "MŻYK"]
    lit = ulozone(lit, [-10, -15, -14], pochyl=4, wysokosci=[1.02, 0.84, 1.06, 1.0], dol=[0, 2, -5, 0])
    lit = nierowne(lit, 0.9, 13)
    pl = plotno(lit, 896, (24, 36, 14, 14), 14)
    X, Y = pl.siatka()
    los = np.random.default_rng(3)
    x0, y0, x1, y1 = unary_union(lit).bounds
    deszcz = unary_union([pas([(x, y, 0.5), (x - 3, y - l, 1.9)], False) for x, y, l in zip(x0 + (x1 - x0) * los.random(150), y0 + 130 * los.random(150), 8 + 16 * los.random(150))])
    deszcz = pl.maska(deszcz)

    def wyp(pl, i, m):
        k = przejscie(pl, ["#1b2a8c", "#2f6bff", "#5fc8ff", "#e6fbff"], -10, 108, 0.12, i)
        k = mieszaj(k, "#142069", raster_y(pl, -25, 30, 5))
        return mieszaj(k, "#c9f4ff", deszcz * 0.9)

    napis(pl, lit, wyp, wektor=(-12, -14), boki=("#ffe04a", "#e0862a"), tusz=TUSZ, kontur=3.0, drugi=("#ff4f8f", 3.4), zaciek=26)
    for x, y, r in [(20, 97, 8), (218, 88, 7)]:
        blysk(pl, x, y, r, obrys=TUSZ)
    return pl


def kabel():
    """KABEL: litery z listew, wtyczka na końcu, pasy ostrzegawcze w bryle liter."""
    lit = [affinity.scale(klocek(z, 22, 1.45, 0.12), 1.12, 1) for z in "KABEL"]
    lit = ulozone(lit, [-8, -11, -5, -4], pochyl=12, wysokosci=[1.05, 0.95, 1, 0.95, 1.05], dol=[0, 0, 0, 0, 0])
    lit = nierowne([zaokraglij(g, 2.4, 0.8) for g in lit], 0.7, 21)
    x1, y0 = lit[-1].bounds[2] - 4, lit[-1].bounds[1]
    wtyk = unary_union([pas([(x1 - 14, y0 + 12, 24), (x1 + 8, y0 + 8, 12), (x1 + 24, y0 + 22, 9), (x1 + 34, y0 + 38, 9), (x1 + 48, y0 + 38, 10)]), wielokat([(x1 + 44, y0 + 22), (x1 + 72, y0 + 16), (x1 + 74, y0 + 60), (x1 + 46, y0 + 54)]), *[wielokat([(x1 + 70, y0 + b), (x1 + 94, y0 + b + 1), (x1 + 94, y0 + b + 8), (x1 + 70, y0 + b + 8)]) for b in (22, 45)]])
    lit[-1] = unary_union([lit[-1], wtyk])
    pl = plotno(lit, 1024, (12, 32, 24, 22), 15)
    pasy = pasy_ukosne(pl, 15, 0.7, 0, 0.5)
    pole = unary_union(lit).bounds
    sc = pl.maska(obwody(pole, 41, 9, 80, 1.6))

    def wyp(pl, i, m):
        y = pl.siatka()[1]
        k = przejscie(pl, ["#0f7a5a", "#1fbf6e", "#9be84a"], -4, 104, 0.18, i)
        k = mieszaj(k, "#0b5c4c", sc * krok(22, 30, y))
        g = krok(24, 25, y + 4 * np.sin(pl.siatka()[0] / 40))
        return k * g[..., None] + mieszaj(np.broadcast_to(barwa("#ffcf2e"), k.shape), "#1a1420", pasy) * (1 - g[..., None])

    napis(pl, lit, wyp, wektor=(11, 10), boki=("#ff6a4a", "#d8365a"), tusz=TUSZ, kontur=3.0, drugi=("#f7f3e8", 3.0), zaciek=16)
    for x, y, r in [(26, 98, 8), (212, 97, 7)]:
        blysk(pl, x, y, r, obrys=TUSZ)
    return pl


def _grot(x, y, kat, l, w=11, g=27, zagiecie=0.0):
    """Strzałka wyrastająca z litery."""
    c, s = np.cos(np.radians(kat)), np.sin(np.radians(kat))
    P = lambda a, b: (x + a * c - b * s, y + a * s + b * c)
    z = zagiecie * l
    return unary_union([pas([(*P(0, 0), w * 1.3), (*P(l * 0.5, z), w), (*P(l, 0), w)], True, "ostre"), wielokat([P(l - 5, g / 2), P(l + g * 0.95, 0), P(l - 5, -g / 2), P(l + 2, 0)])])


def zgrzyt():
    """ZGRZYT, wildstyle: litery wchodzą w siebie, listwy strzelają strzałkami."""
    lit = [klocek(z, 23, 1.5, 0.3) for z in "ZGRZYT"]
    lit = [affinity.rotate(g, k) for g, k in zip(lit, (5, -6, 4, -7, 6, -4))]
    lit = ulozone(lit, [-26, -24, -26, -26, -30], pochyl=14, wysokosci=[1.12, 0.92, 1.1, 0.95, 1.12, 1.05], dol=[-6, 6, -4, 5, -8, 2])
    b = [g.bounds for g in lit]
    d = [
        [_grot(b[0][0] + 16, 12, 196, 34, zagiecie=0.25), _grot(b[0][2] - 18, 104, 62, 16)],
        [_grot(b[1][0] + 30, 6, 262, 18, zagiecie=0.2)],
        [_grot(b[2][2] - 16, 6, -24, 30, zagiecie=-0.2), _grot(b[2][0] + 22, 108, 118, 14)],
        [_grot(b[3][0] + 30, 98, 84, 18)],
        [_grot(b[4][0] + 34, 2, 250, 20, zagiecie=0.3)],
        [_grot(b[5][2] - 16, 96, 12, 34, zagiecie=0.22)],
    ]
    lit = nierowne([zaokraglij(unary_union([g, *q]), 1.6, 0.8) for g, q in zip(lit, d)], 0.6, 31)
    pl = plotno(lit, 1024, (14, 28, 26, 16), 16)
    pole = unary_union(lit).bounds
    kl = pl.maska(odlamki(pole, 51, 40, 34))
    lista = bable(pole, 6, 70, (1.4, 5))
    pary = [("#ff2f7d", "#ff9a3c"), ("#ffb13c", "#fff07a")]

    def wyp(pl, i, m):
        a, z = pary[i % 2]
        k = przejscie(pl, [a, z, "#fff6d8"], -10, 118, 0.3, i, 0.2)
        k = mieszaj(k, "#a01566" if i % 2 == 0 else "#e8642a", raster_y(pl, -12, 40, 4.6))
        return mieszaj(k, "#ffffff", kl * 0.3)

    def po(pl, i, m):
        pecherzyki(pl, m * krok(0.5, 0.6, szum(pl.ksztalt, 50 * pl.s, 70 + i, 1)), lista, "#fff3c2")

    def chmura(pl, c):
        w = pl.pogrub(c, 10, 0.6)
        pl.mgielka(w, "#23306e", 8, 0.8)
        pl.poloz(pl.miekko(w, 1.4), "#2b3a86")
        pl.poloz(w * raster_y(pl, 122, 40, 6), "#4d6be0")

    napis(pl, lit, wyp, wektor=(12, -13), boki=("#35d6e8", "#1b6fb8"), tusz=TUSZ, kontur=2.7, drugi=("#f3f7ff", 2.2), chmura=chmura, kolejnosc=[1, 3, 0, 2, 5, 4], zaciek=12, po_literze=po)
    return pl


WZORY = {"remur": remur, "nana": nana, "akira": akira, "mzyk": mzyk, "kabel": kabel, "zgrzyt": zgrzyt}
