"""Szablony, plakaty, grupa vlepek i zamalowania."""

from ksztalty import *
from wzorki import *
from duze import TUSZ, plotno
from wrzuty import plachta


def odbij(pl, warstwy, karta=None, mgla="#e9e6dc"):
    """Odbija warstwy szablonu: farba rzadsza ku brzegom, mgiełka zatrzymana na krawędzi kartonu."""
    if karta is not None:
        k = pl.maska(karta)
        za = (1 - k) * krok(9 * pl.s, 0, nd.distance_transform_edt(k < 0.5))
        sz = szum(pl.ksztalt, 16 * pl.s, pl.nowe(), 2)
        los = np.random.default_rng(pl.nowe())
        pl.poloz((los.random(pl.ksztalt, np.float32) < za * krok(0.45, 0.75, sz) * 0.5).astype(np.float32), mgla, 0.75)
    for g, kolor in warstwy:
        m = pl.maska(drzaca(g, 0.25, 30, pl.nowe()))
        nierowno = krok(0.5, 0.82, szum(pl.ksztalt, 20 * pl.s, pl.nowe(), 3))
        ziarno = szum(pl.ksztalt, 0.8 * pl.s, pl.nowe(), 1)
        podciek = pl.pogrub(m, 0.55, 0.9)
        pl.poloz(np.maximum(m, podciek * 0.55) * (1 - nierowno * krok(0.42, 0.6, ziarno) * 0.75), kolor)


def _karta(g, z=9):
    x0, y0, x1, y1 = g.bounds
    return wielokat([(x0 - z, y0 - z), (x1 + z, y0 - z), (x1 + z, y1 + z), (x0 - z, y1 + z)])


def _pod(g, t, szer, y, wys=17, **k):
    """Napis wyśrodkowany pod rysunkiem, dopasowany do szerokości."""
    s = slowo(t, wys, **k)
    x0, _, x1, _ = s.bounds
    s = ska(s, szer / (x1 - x0), min(1.25, max(0.8, szer / (x1 - x0))), origin=(x0, 0))
    x0, _, x1, _ = s.bounds
    return prz(s, -(x0 + x1) / 2, y)


def koziolek_wizjer():
    s, t, w, b = koziolek()
    pl = plotno([s], 448, (14, 16, 14, 14), 51)
    odbij(pl, [(s, "#f2eee2"), (t, TUSZ), (w, "#19d3e6"), (b, "#f7ffff")], _karta(s, 6))
    pl.zacieki(pl.maska(w), "#19d3e6", 3, 22, 1.5)
    return pl


def sciany_maja_porty():
    s, l, g, d = dlon()
    a, b = _pod(s, "ŚCIANY MAJĄ", 128, -60, 19), _pod(s, "PORTY", 128, -98, 27)
    pl = plotno([s, a, b], 416, (12, 14, 12, 12), 52)
    odbij(pl, [(unary_union([s, a, b]), "#ff5a36"), (l, TUSZ), (g, TUSZ), (d, "#fff2c8")], _karta(unary_union([s, a, b]), 6), "#ff5a36")
    return pl


def cebularz_cieply():
    c = cebularz()
    cialo = unary_union([c["ciasto"], c["sluchawki"]])
    n = _pod(cialo, "NA CIEPŁO", 128, -78, 20)
    pl = plotno([cialo, n], 416, (12, 14, 12, 12), 53)
    czarny = unary_union([c["okulary"], c["usta"], c["mak"], c["ciasto"].buffer(2.2).difference(c["ciasto"].buffer(-0.8)), c["srodek"].buffer(0.7).difference(c["srodek"].buffer(-0.7))])
    odbij(pl, [(c["ciasto"], "#e9a94b"), (c["srodek"], "#f6dc96"), (c["cebula"], "#fff7e0"), (czarny, TUSZ), (c["sluchawki"].buffer(2), TUSZ), (c["sluchawki"].buffer(-0.6), "#7b4bff"), (c["listwa"], "#7dfbe0"), (c["blik"], "#ff5aa8"), (n, "#f2eee2")], _karta(unary_union([cialo, n]), 6))
    return pl


def kod_kreskowy():
    """Kod kreskowy, którego kreski są dachami Lublina."""
    los = np.random.default_rng(77)
    kr, x = [], -64.0
    # Zarys: kamienice, wieża Trynitarska, wieżowce 2077.
    zar = [(-64, 34), (-50, 40), (-44, 34), (-34, 46), (-26, 40), (-18, 86), (-10, 104), (-2, 86), (4, 44), (16, 52), (24, 44), (34, 72), (46, 72), (48, 52), (64, 58)]
    while x < 62:
        w = float(los.choice([1.8, 1.8, 3.4, 5.2]))
        y = np.interp(x + w / 2, *zip(*zar))
        kr.append(wielokat([(x, 0), (x + w, 0), (x + w, y - 0.6), (x, y + 0.6)]))
        x += w + float(los.choice([1.7, 1.7, 3.0]))
    kr.append(wielokat([(-10.8, 100), (-9.2, 100), (-9.6, 118), (-10.4, 118)]))
    k = unary_union(kr)
    a, b = _pod(k, "2077 07 31", 122, -23, 15, odst=16), _pod(k, "LUBLIN W PROMOCJI", 126, -46, 14)
    pl = plotno([k, a, b], 416, (12, 14, 12, 12), 54)
    wsz = unary_union([k, a, b])
    odbij(pl, [(wsz, "#f2eee2")], _karta(wsz, 6))
    pl.zacieki(pl.maska(unary_union([k])), "#f2eee2", 5, 14, 1.4)
    pl.poloz(pl.maska(wielokat([(-70, 26), (70, 28), (70, 30.4), (-70, 28.4)])), "#ff2f5e")
    return pl


def hebi_szablon():
    """Wąż zwinięty w pierścień: znak terytorium Hebi z szablonu."""
    c, l, o, j = waz()
    pl = plotno([c, j], 384, (12, 16, 12, 12), 55)
    odbij(pl, [(c.buffer(2.6), TUSZ), (c, "#a8ff2a"), (l, "#157a3c"), (o, "#ff2f5e"), (j, "#ff2f5e")], _karta(c, 6), "#a8ff2a")
    pl.zacieki(pl.maska(c), "#a8ff2a", 6, 26, 1.7)
    return pl


# -- papier --------------------------------------------------------------------


def arkusz(pl, x0, y0, x1, y1, kolor, ziarno, dziury=2):
    """Papier na klej: poszarpane brzegi, oddarte rogi, zagniecenia, zacieki kleju."""
    g = drzaca(wielokat([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 0.7, 22, ziarno)
    los = np.random.default_rng(ziarno)
    for i in range(dziury):
        x, y = (x0, x1)[int(los.integers(2))], (y0, y1)[int(los.integers(2))]
        r = 9 + 12 * los.random()
        g = g.difference(drzaca(Point(x, y).buffer(r), 2.6, 12, ziarno + i))
    pl.poloz(pl.pogrub(pl.maska(g), 1.2, 0.8), "#cfc6ae", 0.55)
    m = pl.maska(g)
    pl.poloz(m, kolor)
    return g, m


def zagniecenia(pl, m, ziarno):
    s = szum(pl.ksztalt, 34 * pl.s, ziarno, 2)
    gy, gx = np.gradient(s)
    f = np.clip((gx + gy) * 34 * pl.s, -1, 1)
    fala = krok(0.35, 0.5, np.abs(f))
    pl.poloz(m * fala * (f > 0), "#000000", 0.10)
    pl.poloz(m * fala * (f < 0), "#ffffff", 0.12)
    # Zagięcia arkusza na cztery.
    X, Y = pl.siatka()
    ys, xs = np.nonzero(m > 0.5)
    mx, my = (xs.mean() - pl.ox) / pl.s, (pl.oy - ys.mean()) / pl.s
    pl.poloz(m * krok(0.7, 0.2, np.abs(X - mx + 0.6 * np.sin(Y / 9))), "#ffffff", 0.35)
    pl.poloz(m * krok(0.7, 0.2, np.abs(Y - my + 0.6 * np.sin(X / 9))), "#ffffff", 0.35)


def plakat_oko():
    """見てるよ („patrzę na ciebie”): oko w rastrze na żółtym papierze."""
    pl = Plotno(384, 544, 61, (-76, -108, 76, 108))
    g, m = arkusz(pl, -68, -99, 68, 99, "#f7cf3a", 61)
    X, Y = pl.siatka()
    prom = (np.floor(np.arctan2(Y - 12, X) / (np.pi / 12)).astype(int) % 2).astype(np.float32)
    pl.poloz(m * prom, "#f2a72b")
    b, t, l, o, p = (prz(ska(q, 1.0, 1.0, origin=(0, 0)), 0, 12) for q in oko_przeslona())
    pl.poloz(pl.maska(unary_union([b, p]).buffer(3)) * m, TUSZ)
    pl.poloz(pl.maska(b) * m, "#fdf7e6")
    pl.poloz(pl.maska(b) * m * raster_y(pl, 46, 18, 4), "#e87a9a")
    pl.poloz(pl.maska(t.buffer(1.8).intersection(b)) * m, TUSZ)
    pl.poloz(pl.maska(t.intersection(b)) * m, przejscie(pl, ["#0f6fd8", "#26d7e8"], -14, 40, 0.05))
    pl.poloz(pl.maska(unary_union([l, o]).intersection(b)) * m, TUSZ)
    pl.poloz(pl.maska(Point(-10, 24).buffer(4)) * m, "#ffffff")
    pl.poloz(pl.maska(p) * m, TUSZ)
    k = kana("見てるよ", 27, 12)
    x0, _, x1, _ = k.bounds
    pl.poloz(pl.maska(wielokat([(-68, 64), (68, 60), (68, 98), (-68, 98)]).intersection(g)), "#e2304c")
    pl.poloz(pl.maska(prz(k, -(x0 + x1) / 2, 67)) * m, "#fdf7e6")
    for t_, y, w in (("PATRZĘ NA CIEBIE", -62, 16), ("I TROCHĘ SIĘ NUDZĘ", -88, 12)):
        pl.poloz(pl.maska(_pod(None, t_, 120, y, w, mosty=False)) * m, TUSZ)
    zagniecenia(pl, m, 62)
    return pl


def plakat_deszcz():
    """雨のち雨 („deszcz, później deszcz”): prognoza pogody dla Lublina 2077."""
    pl = Plotno(384, 544, 63, (-76, -108, 76, 108))
    g, m = arkusz(pl, -68, -99, 68, 99, "#efe6d2", 64)
    pl.poloz(pl.maska(wielokat([(-60, -30), (60, -30), (60, 92), (-60, 92)])) * m, "#23308f")
    los = np.random.default_rng(9)
    ramka = pl.maska(wielokat([(-60, -30), (60, -30), (60, 92), (-60, 92)])) * m
    kr = unary_union([pas([(x, y, 0.4), (x - 4, y - l, 1.9)], False) for x, y, l in zip(-60 + 126 * los.random(70), -40 + 84 * los.random(70), 10 + 14 * los.random(70))])
    pl.poloz(pl.maska(kr) * ramka, "#7fd4ff")
    pl.poloz(ramka * raster_y(pl, -34, 24, 4.6), "#101a5c")
    slonce = Point(20, 66).buffer(17)
    pl.poloz(pl.maska(slonce) * ramka, "#ff4f5e")
    ch = unary_union([Point(-26, 48).buffer(17), Point(-4, 58).buffer(21), Point(20, 50).buffer(17), Point(36, 44).buffer(12), wielokat([(-28, 31), (38, 32), (38, 46), (-28, 46)])]).buffer(-1.5).buffer(1.5)
    pl.poloz(pl.maska(ch.buffer(2.4)) * ramka, TUSZ)
    pl.poloz(pl.maska(ch) * ramka, "#f6f3ea")
    pl.poloz(pl.maska(ch) * ramka * raster_y(pl, 28, 58, 4), "#9fb2e8")
    oczy = unary_union([wielokat([(-18, 52), (-4, 51), (-6, 46), (-16, 46)]), wielokat([(6, 51), (20, 52), (18, 46), (8, 46)]), lin([(-4, 38), (1, 40), (6, 38)], 2)])
    pl.poloz(pl.maska(oczy) * ramka, TUSZ)
    k = kana("雨のち雨", 25, 12)
    x0, _, x1, _ = k.bounds
    pl.poloz(pl.maska(prz(k, -(x0 + x1) / 2, -62)) * m, "#d8263f")
    pl.poloz(pl.maska(_pod(None, "JUTRO TEŻ DESZCZ", 118, -86, 14, mosty=False)) * m, "#1a2270")
    zagniecenia(pl, m, 65)
    return pl


def vlepki():
    """Grupa vlepek: każda innej ręki, naklejane jedna na drugą."""
    pl = Plotno(512, 384, 66, (-104, -78, 104, 78))
    los = np.random.default_rng(12)

    def karta(x, y, w, h, kat, kolor, okragla=False):
        g = Point(0, 0).buffer(w / 2) if okragla else wielokat([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]).buffer(2)
        T = lambda q: prz(rot(q, kat, origin=(0, 0)), x, y)
        pl.poloz(pl.maska(prz(T(g.buffer(1.6)), 0.8, -0.8)), "#000000", 0.35)
        pl.poloz(pl.maska(T(g.buffer(1.6))), "#f4f1e8")
        m = pl.maska(T(g))
        pl.poloz(m, kolor)
        return T, m

    def rys(T, m, warstwy):
        for q, k in warstwy:
            pl.poloz(pl.maska(T(q)) * m, k)

    wys = lambda q, dx, dy, s: ska(prz(q, dx, dy), s, s, origin=(0, 0))
    T, m = karta(-62, 34, 58, 60, 9, "#ff5a36")
    s, t, w, b = koziolek()
    rys(T, m, [(wys(q, 0, -42, 0.36), k) for q, k in ((s, "#fdf7e6"), (t, TUSZ), (w, "#19d3e6"), (b, "#ffffff"))])
    T, m = karta(62, 44, 74, 30, -7, "#ff2f7d")
    rys(T, m, [(_pod(None, "HALO TU ŚCIANA", 50, -5, 12, mosty=False), "#fdf7e6")])
    T, m = karta(2, 40, 46, 46, 0, "#ffd21f", True)
    rys(T, m, [(unary_union([wielokat([(-17, 9), (17, 9), (15, 0), (4, -1), (0, 2), (-4, -1), (-15, 0)]), lin([(-11, -8), (0, -13), (12, -7)], 2.6)]), TUSZ), (wielokat([(-12, 7), (-6, 7), (-10, 1), (-14, 1)]), "#35e6e0")])
    T, m = karta(-58, -30, 70, 36, -5, "#f4f1e8")
    x = -30.0
    kr = []
    while x < 29:
        w_ = float(los.choice([1.0, 1.8, 3.0]))
        kr.append(wielokat([(x, -7), (x + w_, -7), (x + w_, 14), (x, 14)]))
        x += w_ + float(los.choice([1.0, 1.7]))
    rys(T, m, [(unary_union(kr), TUSZ), (_pod(None, "NIE SKANOWAĆ", 58, -15, 7, mosty=False), "#e2304c")])
    T, m = karta(12, -22, 50, 50, 12, "#23308f")
    rys(T, m, [(wys(kana("雨", 34, 12), -16, -17, 1), "#7fd4ff")])
    T, m = karta(70, -8, 52, 52, -14, "#141018", True)
    b_, t_, l_, o_, p_ = oko_przeslona()
    rys(T, m, [(wys(q, 0, 0, 0.36), k) for q, k in ((unary_union([b_, p_]).buffer(3), "#b6ff2e"), (b_, "#fdf7e6"), (t_.intersection(b_), "#7b4bff"), (unary_union([l_, o_]), TUSZ))])
    T, m = karta(56, -52, 66, 22, 4, "#2ee6c8")
    rys(T, m, [(_pod(None, "MOKRO ALE CIEPŁO", 58, -5, 10, mosty=False), TUSZ)])
    T, m = karta(-16, -60, 40, 22, -12, "#fdf7e6")
    rys(T, m, [(unary_union([lin([(-14, 0), (10, 0)], 5, "ostre"), wielokat([(6, -9), (18, 0), (6, 9)])]), "#ff8a1f")])
    calosc = (pl.a > 0.95).astype(np.float32)
    zdarte = calosc * krok(0.77, 0.8, szum(pl.ksztalt, 13 * pl.s, 90, 3))
    pl.poloz(zdarte, "#e6dfce")
    return pl


# -- zamalowania ----------------------------------------------------------------


def _duch(pl, wzor, dx, dy, sk, moc):
    """Stary napis, który przebija spod farby zarządcy."""
    o = wzor().oddaj()
    im = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8)).resize((int(o.shape[1] * sk * NAD), int(o.shape[0] * sk * NAD)), Image.BICUBIC)
    o = np.asarray(im, np.float32) / 255
    h, w = o.shape[:2]
    y, x = int(dy * NAD), int(dx * NAD)
    plat = np.zeros((*pl.ksztalt, 4), np.float32)
    plat[y : y + h, x : x + w] = o[: pl.H - y, : pl.W - x]
    pl.poloz(plat[..., 3] * moc, plat[..., :3])


def zamalowane_nie():
    """NIE MALOWAĆ: zarządca zamalował BZIK, ktoś dopisał ALE ŁADNIE."""
    from wrzuty import bzik

    pl = Plotno(640, 416, 71, (-128, -83, 128, 83))
    _duch(pl, bzik, 6, 6, 0.98, 0.9)
    pola = [((-118, -52), (-20, 62)), ((-34, -62), (66, 54)), ((52, -46), (118, 66))]
    for i, ((x0, y0), (x1, y1)) in enumerate(pola):
        plachta(pl, pl.maska(drzaca(wielokat([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 2.4, 30, 72 + i)) * 0.93, ("#a9a397", "#b3ab9b", "#a39e95")[i], 24)
    odbij(pl, [(prz(_pod(None, "NIE MALOWAĆ", 168, 0, 24), 0, 8), "#1f2a44")])
    from tagi import slad

    ruch = [[(-84, -40), (-78, -14), (-70, -40)], [(-82, -30), (-70, -28)], [(-60, -12), (-62, -38), (-48, -37)], [(-26, -14), (-38, -14), (-40, -26), (-30, -26), (-40, -28), (-38, -40), (-24, -38)],
            [(-2, -10), (-6, -38), (8, -37)], [(-10, -28), (4, -20)], [(14, -39), (21, -12), (29, -40)], [(16, -30), (28, -28)], [(38, -12), (36, -38), (50, -34), (52, -20), (38, -12)], [(60, -38), (62, -12), (74, -38), (76, -12)], [(84, -12), (82, -38)], [(104, -12), (93, -14), (91, -26), (101, -25), (92, -27), (92, -39), (106, -37)]]
    g = unary_union([pas([tuple(q) for q in slad(r, 5.4, "puszka")], False) for r in ruch])
    pl.poloz(pl.maska(g), "#ff2f5e")
    pl.zacieki(pl.maska(g), "#ff2f5e", 7, 18, 1.4)
    return pl


def zamalowane_puste():
    """Same łaty: trzy odcienie, spod których widać KLEKS."""
    from wrzuty import kleks

    pl = Plotno(640, 352, 73, (-128, -70, 128, 70))
    _duch(pl, kleks, 2, 6, 0.9, 0.95)
    for i, ((x0, y0), (x1, y1)) in enumerate([((-122, -34), (-8, 56)), ((-30, -50), (58, 44)), ((44, -38), (122, 54))]):
        plachta(pl, pl.maska(drzaca(wielokat([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 2.6, 28, 74 + i)) * 0.86, ("#8f8a86", "#a39a8c", "#87857f")[i], 22)
    pl.zacieki(pl.maska(wielokat([(-118, -34), (118, -40), (118, 40), (-118, 40)])), "#a39a8c", 7, 20, 1.6)
    return pl


def zamalowane_bylo():
    """Zarządca zamalował PYK i odbił ŚWIEŻO MALOWANE; napis widać dalej."""
    from wrzuty import pyk

    pl = Plotno(560, 448, 75, (-112, -90, 112, 90))
    _duch(pl, pyk, 34, 14, 0.98, 0.95)
    for i, ((x0, y0), (x1, y1)) in enumerate([((-104, -58), (64, 2)), ((-88, -8), (100, 66))]):
        plachta(pl, pl.maska(drzaca(wielokat([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 2.2, 34, 76 + i)) * 0.84, ("#7f94a0", "#8fa3ab")[i], 18)
    odbij(pl, [(prz(_pod(None, "ŚWIEŻO", 98, 0, 24), -30, -18), "#fbf3df"), (prz(_pod(None, "MALOWANE", 126, 0, 24), -16, -48), "#fbf3df")])
    return pl


def zamalowane_walkiem():
    """Sama plama wałka, równa i nowa: nic spod niej nie widać."""
    pl = Plotno(640, 320, 77, (-128, -64, 128, 64))
    g = unary_union([wielokat([(-118, -34), (96, -30), (96, 40), (-118, 44)]), wielokat([(-60, 30), (-14, 30), (-14, 58), (-60, 58)]), wielokat([(80, -52), (118, -52), (118, 12), (80, 12)])])
    m = pl.maska(drzaca(g, 2.0, 26, 78))
    plachta(pl, m, "#b98f6a", 20)
    pl.zacieki(m, "#b98f6a", 9, 26, 1.8)
    return pl


def zamalowane_neko():
    """Kot (ネコ) pod dwiema łatami, ktoś zostawił mu oczy."""
    from wrzuty import neko

    pl = Plotno(512, 448, 79, (-102, -89, 102, 89))
    _duch(pl, neko, 34, 22, 1.0, 0.95)
    for i, ((x0, y0), (x1, y1)) in enumerate([((-96, -14), (92, 62)), ((-80, -66), (96, -6))]):
        plachta(pl, pl.maska(drzaca(wielokat([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 2.4, 28, 80 + i)) * 0.88, ("#6f8a74", "#829a80")[i], 21)
    oczy = [(-34, 22), (34, 22)]
    pl.poloz(pl.maska(unary_union([affinity.scale(Point(x, y).buffer(17), 1.25, 0.8) for x, y in oczy])), TUSZ)
    pl.poloz(pl.maska(unary_union([affinity.scale(Point(x, y).buffer(13.5), 1.25, 0.8) for x, y in oczy])), "#ffe04a")
    pl.poloz(pl.maska(unary_union([affinity.scale(Point(x, y).buffer(9), 0.35, 1.1) for x, y in oczy])), TUSZ)
    pl.zacieki(pl.maska(unary_union([Point(x, y).buffer(17) for x, y in oczy])), TUSZ, 4, 26, 1.6)
    return pl


WZORY = {
    "koziolek": koziolek_wizjer, "porty": sciany_maja_porty, "cebularz": cebularz_cieply, "kod": kod_kreskowy, "hebi-szablon": hebi_szablon,
    "plakat-oko": plakat_oko, "plakat-deszcz": plakat_deszcz, "vlepki": vlepki, "zamal-nie": zamalowane_nie, "zamal": zamalowane_puste,
    "zamal-bylo": zamalowane_bylo, "zamal-walek": zamalowane_walkiem, "zamal-neko": zamalowane_neko,
}
