"""Rysunki do szablonów, plakatów i murali: koziołek, cebularz, dłoń, wąż, oko, chmura, kana."""

from farba import *
from kosci import klocek

rot, prz, ska = affinity.rotate, affinity.translate, affinity.scale


def plama(punkty, gestosc=10):
    """Gładki kształt zamknięty przez punkty."""
    p = np.array(punkty, float)
    q = krzywa(np.vstack([p[-2:], p, p[:2]]), gestosc)
    return wielokat(q[2 * gestosc : -2 * gestosc])


def lustro(g):
    return unary_union([g, ska(g, -1, 1, origin=(0, 0))])


def lin(p, w, konce="okragle", gladko=True):
    return pas([(x, y, w) if len(q) == 2 else tuple(q) for q in p for x, y in [q[:2]]], gladko, konce)


def slowo(t, wys=20, w=15, odst=8, mosty=True, sz=1.0):
    """Napis z kości jako szablon: litery z listew, z mostkami w zamkniętych brzuchach."""
    g, x = [], 0.0
    for z in t:
        if z == " ":
            x += 30
            continue
        if z in "0123456789":
            l = _cyfra(z, w)
        elif z in ".!-":
            l = {".": wielokat([(0, 0), (w, 0), (w, w), (0, w)]), "!": unary_union([wielokat([(0, 0), (w, 0), (w, w), (0, w)]), wielokat([(0, 28), (w, 28), (w, 100), (0, 100)])]), "-": wielokat([(0, 42), (34, 42), (34, 58), (0, 58)])}[z]
        else:
            l = klocek(z, w, 1.0)
        x0, _, x1, _ = l.bounds
        if mosty and z in "ABDOPRĄÓ0689":
            c = (x0 + x1) / 2 + (3 if z in "BDPR" else 0)
            l = l.difference(wielokat([(c - 2.6, -40), (c + 2.6, -40), (c + 2.6, 105), (c - 2.6, 105)]))
        g.append(prz(ska(l, sz, 1, origin=(x0, 0)), x - x0, 0))
        x += (x1 - x0) * sz + odst
    u = unary_union(g)
    return ska(u, wys / 100, wys / 100, origin=(0, 0))


_SEG = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg"}


def _cyfra(z, w):
    L = {"a": [(0, 97), (46, 97)], "b": [(46, 100), (46, 50)], "c": [(46, 50), (46, 0)], "d": [(0, 3), (46, 3)], "e": [(0, 50), (0, 0)], "f": [(0, 100), (0, 50)], "g": [(0, 50), (46, 50)]}
    return unary_union([LineString(L[s]).buffer(w / 2, cap_style=3, join_style=2) for s in _SEG[z]])


KANA = {
    "雨": [[(2, 94), (92, 94)], [(10, 70), (10, 0)], [(10, 70), (86, 70), (86, 4), (72, 6)], [(47, 94), (47, 0)], [(22, 52), (35, 44)], [(22, 28), (35, 20)], [(59, 52), (72, 44)], [(59, 28), (72, 20)]],
    "の": [[(48, 78), (40, 40), (24, 10), (8, 26), (12, 60), (40, 84), (74, 76), (88, 46), (78, 16), (54, 2)]],
    "ち": [[(10, 76), (74, 80)], [(44, 98), (34, 66), (22, 42), (44, 54), (70, 50), (80, 28), (66, 6), (36, 0)]],
    "見": [[(24, 98), (24, 34)], [(24, 98), (74, 98), (74, 34)], [(24, 77), (74, 77)], [(24, 56), (74, 56)], [(24, 35), (74, 35)], [(38, 35), (32, 14), (8, 0)], [(60, 35), (60, 8), (70, 2), (90, 4), (92, 20)]],
    "て": [[(8, 84), (50, 88), (88, 92), (58, 74), (44, 44), (54, 14), (82, 2)]],
    "る": [[(20, 90), (72, 92), (44, 66), (14, 38), (44, 54), (76, 50), (86, 26), (70, 4), (42, 0), (34, 14), (48, 24), (60, 10)]],
    "よ": [[(50, 98), (52, 50), (50, 14), (30, 2), (14, 14), (28, 26), (56, 20), (86, 4)], [(52, 68), (82, 72)]],
}


def kana(t, wys=20, w=11):
    g, x = [], 0.0
    for z in t:
        czesci = []
        for s in KANA[z]:
            lam = z in "雨見"
            czesci.append(LineString(s).buffer(w / 2, cap_style=2, join_style=2) if lam and len(s) < 6 and not (z == "見" and len(s) in (3, 5) and s[0][1] == 35) else pas([(a, b, w) for a, b in s]))
        g.append(prz(unary_union(czesci), x, 0))
        x += 106
    return ska(unary_union(g), wys / 100, wys / 100, origin=(0, 0))


def koziolek():
    """Lubelski koziołek na wprost, w wizjerze. Zwraca warstwy: sylwetka, tusz, wizjer, blik."""
    glowa = lustro(plama([(0, 78), (14, 79), (24, 70), (27, 56), (23, 38), (18, 22), (17, 9), (10, 0), (0, -3), (-6, 20), (-8, 60)]))
    rog = pas([(11, 74, 15), (18, 94, 14), (34, 112, 12), (54, 114, 9), (68, 100, 6), (71, 84, 1.5)])
    zeb = unary_union([rot(wielokat([(x - 9, y - 1.5), (x + 9, y - 1.5), (x + 9, y + 1.5), (x - 9, y + 1.5)]), k) for x, y, k in ((14, 86, -20), (22, 100, -40), (34, 111, -65), (48, 115, -95), (60, 109, -130))])
    ucho = plama([(23, 66), (38, 68), (58, 58), (66, 46), (52, 46), (34, 50), (24, 56)])
    ucho_w = plama([(34, 61), (46, 59), (56, 51), (46, 51), (36, 55)])
    broda = unary_union([pas([(x, 0, 9), (x * 1.1, -12, 8), (x * 0.7 + 1, -24 - d, 1)]) for x, d in ((-7, 0), (0, 9), (7, 2))])
    wiz = unary_union([plama([(-34, 60), (-30, 66), (0, 68), (30, 66), (34, 60), (31, 45), (18, 41), (6, 45), (0, 48), (-6, 45), (-18, 41), (-31, 45)])])
    sylw = unary_union([glowa, lustro(unary_union([rog, ucho])), broda])
    nos = plama([(-9, 17), (0, 18), (9, 17), (7, 11), (0, 7), (-7, 11)])
    pysk = unary_union([lin([(0, 10), (0, 3)], 2), lin([(-11, 3), (-5, 0), (0, 3), (5, 0), (11, 3)], 2)])
    grzywa = plama([(-11, 80), (-4, 90), (0, 84), (5, 92), (11, 80), (6, 70), (2, 74), (-3, 68), (-7, 74)])
    tusz = unary_union([lustro(unary_union([zeb.intersection(rog), ucho_w])), nos, pysk, grzywa, wiz.buffer(3), lustro(lin([(20, 34), (16, 24)], 2.2))])
    blik = unary_union([wielokat([(-26, 50), (-20, 62), (-14, 62.5), (-20, 48)]), wielokat([(-11, 49), (-7, 63), (-4, 63), (-8, 48)])])
    return sylw, tusz, wiz, blik.intersection(wiz)


def cebularz():
    """Cebularz: placek z cebulą i makiem, w słuchawkach i okularach. Warstwy: ciasto, tusz, cebula, słuchawki."""
    ciasto = plama([(46 * np.cos(a) * (1 + 0.03 * np.sin(5 * a)), 44 * np.sin(a) * (1 + 0.03 * np.cos(3 * a))) for a in np.linspace(0, 6.283, 18, endpoint=False)])
    srodek = plama([(35 * np.cos(a) * (1 + 0.05 * np.sin(6 * a)), 33 * np.sin(a) * (1 + 0.05 * np.cos(4 * a))) for a in np.linspace(0, 6.283, 22, endpoint=False)])
    los = np.random.default_rng(4)
    ceb, mak = [], []
    for _ in range(26):
        a, r, k = los.random() * 6.283, 31 * los.random() ** 0.5, los.random() * 180
        l = 4 + 3 * los.random()
        ceb.append(prz(rot(lin([(-l, 0), (0, l * 0.7), (l, 0)], 2.2), k), r * np.cos(a), r * np.sin(a)))
    for _ in range(60):
        a, r = los.random() * 6.283, 33 * los.random() ** 0.5
        mak.append(Point(r * np.cos(a), r * np.sin(a)).buffer(0.85))
    okul = unary_union([wielokat([(-29, 14), (-3, 12), (-5, -1), (-12, -5), (-22, -4), (-28, 2)]), wielokat([(29, 14), (3, 12), (5, -1), (12, -5), (22, -4), (28, 2)]), wielokat([(-4, 12), (4, 12), (4, 8), (-4, 8)])])
    usta = lin([(-13, -17), (0, -23), (15, -15)], 3)
    palak = pas([(-49, 4, 6), (-46, 34, 7), (-24, 56, 8), (0, 62, 9), (24, 56, 8), (46, 34, 7), (49, 4, 6)])
    muszla = lustro(unary_union([plama([(44, 18), (56, 20), (64, 8), (64, -10), (56, -21), (44, -19)])]))
    pas_m = lustro(lin([(56, 10), (56, -10)], 3.4))
    blik = unary_union([wielokat([(a, 11), (a + 5, 11), (a - 1, -1), (a - 5, -1)]) for a in (-20, 12)])
    return dict(ciasto=ciasto, srodek=srodek, cebula=unary_union(ceb).intersection(srodek), mak=unary_union(mak), okulary=okul, usta=usta, sluchawki=unary_union([palak, muszla]), listwa=pas_m, blik=blik.intersection(okul))


def dlon():
    """Dłoń z gniazdami w opuszkach i przewodem w nadgarstku."""
    palce = [((-24, 38), (-34, 84), 15), ((-8, 44), (-11, 102), 15.5), ((9, 44), (12, 100), 15.5), ((24, 38), (35, 80), 14)]
    g = [plama([(-32, 40), (-16, 50), (16, 50), (32, 38), (34, 14), (25, -10), (18, -34), (-18, -34), (-24, -10), (-33, 12)])]
    linie, gn, dziury = [], [], []
    for (x0, y0), (x1, y1), w in palce:
        g.append(pas([(x0, y0, w), ((x0 + x1) / 2, (y0 + y1) / 2, w * 0.95), (x1, y1, w * 0.92)]))
        for t in (0.34, 0.64):
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            a = np.arctan2(y1 - y0, x1 - x0) + np.pi / 2
            linie.append(lin([(x - np.cos(a) * 9, y - np.sin(a) * 9), (x + np.cos(a) * 9, y + np.sin(a) * 9)], 1.8))
        gn.append(Point(x1, y1 + 1).buffer(5))
        dziury.append(Point(x1, y1 + 1).buffer(2.2))
    g.append(pas([(26, 4, 20), (44, 24, 16), (56, 44, 14)]))
    gn.append(Point(56, 45).buffer(4.8))
    dziury.append(Point(56, 45).buffer(2.1))
    linie += [lin([(-28, 30), (-6, 24), (14, 32)], 2), lin([(28, 26), (4, 14), (-14, -8)], 2), lin([(36, 30), (47, 20)], 1.8)]
    obw = unary_union([LineString(p).buffer(1, cap_style=2, join_style=2) for p in ([(-18, -34), (-18, -14), (-10, -4), (-10, 8)], [(0, -34), (0, -2), (6, 6)], [(12, -34), (12, -20), (22, -8), (22, 6)])] + [Point(p).buffer(2.4) for p in ((-10, 8), (6, 6), (22, 6))])
    return unary_union(g), unary_union([*linie, obw]), unary_union(gn), unary_union(dziury)


def waz():
    """Wąż Hebi zwinięty w pierścień, głowa nad ogonem."""
    a = np.linspace(-0.35, 5.35, 40)
    r = 40
    cialo = [(r * np.cos(t - 1.2) * (1 + 0.02 * k), r * np.sin(t - 1.2), 4 + 13 * krok(0, 0.55, k / 39)) for k, t in enumerate(a)]
    c = pas(cialo, True)
    x, y, _ = cialo[-1]
    glowa = prz(rot(plama([(-14, -8), (-14, 8), (0, 12.5), (13, 9), (26, 3.5), (28, 0), (26, -3.5), (13, -9), (0, -12.5)]), -28, origin=(0, 0)), x - 3, y - 3)
    oko = prz(rot(wielokat([(4, 5), (13, 2.8), (12, 6), (6, 8)]), -28, origin=(0, 0)), x - 3, y - 3)
    jez = prz(rot(unary_union([lin([(27, 0), (40, 0)], 2.4), lin([(39, 0), (47, 5)], 2), lin([(39, 0), (47, -5)], 2)]), -28, origin=(0, 0)), x - 3, y - 3)
    luski = []
    for k in range(5, 37, 2):
        px, py, w = cialo[k]
        qx, qy, _ = cialo[k + 1]
        kat = np.degrees(np.arctan2(qy - py, qx - px))
        luski.append(prz(rot(wielokat([(-3.4, 0), (0, w * 0.3), (3.4, 0), (0, -w * 0.3)]), kat, origin=(0, 0)), px, py))
    return unary_union([c, glowa]), unary_union(luski), oko, jez


def oko_przeslona():
    """Oko z przesłoną aparatu zamiast źrenicy."""
    bialko = plama([(-60, 0), (-40, 20), (-14, 31), (14, 31), (40, 19), (60, -3), (38, -22), (12, -30), (-14, -29), (-40, -18)])
    tecz = Point(0, 1).buffer(27)
    listki = []
    for k in range(7):
        a = k * 2 * np.pi / 7
        listki.append(lin([(9.5 * np.cos(a), 1 + 9.5 * np.sin(a)), (26 * np.cos(a + 0.95), 1 + 26 * np.sin(a + 0.95))], 1.7))
    otwor = wielokat([(9.5 * np.cos(k * 2 * np.pi / 7), 1 + 9.5 * np.sin(k * 2 * np.pi / 7)) for k in range(7)])
    powieka = pas([(-68, 2, 3), (-42, 26, 8), (-14, 37, 11), (14, 37, 11), (42, 24, 8), (70, -4, 3)])
    dolna = pas([(-58, -4, 2), (-38, -23, 4), (0, -34, 5), (38, -26, 4), (60, -6, 2)])
    rzesy = unary_union([pas([(x, y, 5), (x * 1.22, y + 15 - abs(x) * 0.08, 1)]) for x, y in ((-48, 24), (-32, 33), (-14, 40), (6, 41), (26, 36), (44, 26))])
    return bialko, tecz, unary_union(listki), otwor, unary_union([powieka, dolna, rzesy])


def zuraw():
    """Żuraw w locie. Warstwy: ciało, czarne lotki, linie, czapka."""
    skrz1 = plama([(-6, 6), (6, 34), (4, 70), (-12, 108), (-34, 138), (-30, 112), (-46, 118), (-40, 94), (-54, 94), (-44, 72), (-54, 66), (-40, 48), (-34, 26), (-22, 6)])
    skrz2 = plama([(8, 6), (24, 30), (46, 52), (78, 68), (112, 72), (92, 60), (108, 54), (86, 46), (96, 36), (72, 32), (78, 20), (54, 18), (34, 4)])
    tulow = plama([(-40, -14), (-22, 4), (6, 12), (30, 8), (44, -2), (24, -14), (-4, -20), (-28, -20)])
    szyja = pas([(34, 0, 17), (56, -12, 11), (74, -8, 8.5), (90, 8, 7.5), (104, 14, 8)])
    glowa = plama([(98, 9), (102, 20), (112, 21), (120, 15), (114, 9), (104, 7)])
    dziob = wielokat([(116, 18), (150, 12), (117, 11)])
    nogi = unary_union([lin([(-32, -14), (-70, -26), (-112, -30)], 2.6), lin([(-30, -17), (-68, -32), (-106, -40)], 2.6), lin([(-112, -30), (-124, -26)], 2), lin([(-106, -40), (-119, -39)], 2)])
    ogon = plama([(-26, -2), (-46, 4), (-62, -6), (-52, -10), (-64, -20), (-44, -20), (-28, -18)])
    return dict(s1=skrz1, s2=skrz2, tulow=tulow, szyja=szyja, glowa=glowa, dziob=dziob, nogi=nogi, ogon=ogon)


__all__ = [n for n in dir() if not n.startswith("_")]
