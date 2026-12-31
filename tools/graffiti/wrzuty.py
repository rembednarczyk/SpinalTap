"""Wrzuty (throw-up): bąble w dwóch barwach robione w minutę, oraz wałek pod dachem."""

from bryla import *
from wzorki import *
from kosci import babel, klocek
from duze import TUSZ, mieszaj, nierowne, plotno


def zamalowane(pl, m, kolor, kierunek=0.5, luz=0.55, szer=5.5):
    """Szybkie wypełnienie zygzakiem: pasy jeden przy drugim, miejscami prześwit ściany."""
    X, Y = pl.siatka()
    c, s = np.cos(kierunek), np.sin(kierunek)
    fala = 7 * (szum(pl.ksztalt, 45 * pl.s, pl.nowe(), 2) - 0.5)
    u = (X * c + Y * s + fala) / szer
    d = np.abs(u - np.round(u))
    przerwa = krok(0.36, 0.5, d) * krok(luz, luz + 0.1, szum(pl.ksztalt, 24 * pl.s, pl.nowe(), 2))
    pl.poloz(m * (1 - przerwa), kolor)
    ciemniej = krok(0.18, 0.5, d) * 0.1
    pl.poloz(m * ciemniej * (1 - przerwa), "#000000")


def wrzut(lit, szer, ziarno, wyp, obrys, *, drugi=None, cien=None, blask="#ffffff", kontur=3.2, luz=0.55, kolejnosc=None, zapas=(12, 26, 14, 12), zaciek=20, tlo=None, kierunek=0.5):
    """Bąble: cień przesunięty, wypełnienie zygzakiem, kontur jednym pociągnięciem, blik łukiem."""
    pl = plotno(lit, szer, zapas, ziarno)
    calosc = pl.maska(unary_union(lit))
    if tlo:
        tlo(pl, calosc)
    if drugi:
        d = pl.pogrub(calosc, kontur + 2.6, 0.45)
        pl.mgielka(d, drugi, 6, 0.8)
        pl.poloz(pl.miekko(d, 0.7), drugi)
    if cien:
        c = pl.maska(unary_union([affinity.translate(unary_union(lit).buffer(kontur * 0.6), 6 * t, -7 * t) for t in np.linspace(0.2, 1, 9)]))
        pl.poloz(c, cien)
    pl.mgielka(calosc, wyp, 7, 0.6)
    for i in kolejnosc or range(len(lit)):
        m = pl.maska(lit[i])
        zamalowane(pl, m, wyp, kierunek + 0.12 * i, luz)
        gl = pl.glebia(m)
        linia = pl.pogrub(m, kontur * 0.6, 0.35) * (1 - krok(kontur * 0.55, kontur * 0.55 + 0.5, gl + 1.2 * (szum(pl.ksztalt, 18 * pl.s, pl.nowe(), 2) - 0.5)))
        pl.poloz(linia, obrys)
        gy, gx = np.gradient(nd.gaussian_filter(gl, 3 * NAD))
        zw = (gx * 0.6 + gy * 0.8) / (np.hypot(gx, gy) + 1e-6)
        luk = krok(0.72, 0.86, zw) * krok(5.2, 5.8, gl) * (1 - krok(8.2, 8.8, gl)) * (gl > 0)
        pl.poloz(luk * m, blask)
    pl.zacieki(calosc, obrys, 6, zaciek, 1.5)
    return pl


def _uloz(litery, odst, katy, wys, dol, pochyl, ziarno):
    lit = ulozone(litery, odst, pochyl=pochyl, wysokosci=wys, dol=dol)
    return nierowne([affinity.rotate(g, k) for g, k in zip(lit, katy)], 1.1, ziarno)


def kleks():
    """KLEKS: srebro z czarnym konturem, najszybszy wrzut z torów."""
    lit = _uloz([babel(z, 26, 33) for z in "KLEKS"], [-16, -10, -15, -15], (4, -5, 3, -4, 6), [1.05, 0.92, 1, 0.95, 1.08], [0, 3, -2, 2, -1], 5, 41)
    return wrzut(lit, 704, 21, "#c9d3da", TUSZ, drugi="#ff3b5c", kierunek=0.9)


def bzik():
    """BZIK: żółty z fioletem, oczy w brzuchach B."""
    lit = _uloz([babel(z, 27, 35) for z in "BZIK"], [-16, -10, -8], (-5, 6, -3, 5), [1.06, 0.96, 1.02, 1.05], [0, 3, -3, 0], -4, 42)
    return wrzut(lit, 640, 22, "#ffd21f", "#3a1490", cien="#ff5aa8", kierunek=2.4)


def pyk():
    """PYK: turkus z błyskiem, trzy litery jak dymek z komiksu."""
    lit = _uloz([babel(z, 28, 36) for z in "PYK"], [-20, -15], (6, -6, 5), [1.08, 1.0, 1.05], [2, -4, 1], 8, 43)

    def tlo(pl, c):
        x0, y0, x1, y1 = unary_union(lit).bounds
        mx, my, n = (x0 + x1) / 2, (y0 + y1) / 2, 15
        r = [(mx + (x1 - x0) * (0.62 if k % 2 else 0.5) * np.cos(k * np.pi / n), my + (y1 - y0) * (0.68 if k % 2 else 0.52) * np.sin(k * np.pi / n)) for k in range(2 * n)]
        g = drzaca(wielokat(r), 1.4, 50, 5)
        pl.mgielka(pl.maska(g), "#ff6a2a", 8, 0.8)
        zamalowane(pl, pl.maska(g), "#ff6a2a", 1.9, 0.5, 6)

    return wrzut(lit, 576, 23, "#37e0d0", "#12203f", drugi="#fff8e6", tlo=tlo, zapas=(26, 34, 26, 26), kierunek=1.2)


def mgla():
    """MGŁA: różowy szron, kontur granatem, litery przytulone."""
    lit = _uloz([babel(z, 26, 34) for z in "MGŁA"], [-14, -6, -13], (3, -5, 4, -5), [1.0, 1.06, 1.0, 1.08], [0, -3, 3, 0], 3, 44)
    return wrzut(lit, 704, 24, "#ff86b8", "#1c1650", cien="#3ad0f0", kierunek=0.3, luz=0.6)


def neko():
    """ネコ (kot) z uszami i wąsami."""
    ne = unary_union([pas([(38, 104, 24), (44, 94, 24)]), pas([(8, 76, 24), (70, 78, 26), (44, 48, 24), (4, 30, 26)], False), pas([(46, 48, 26), (45, 0, 32)]), pas([(58, 44, 24), (76, 28, 27)])])
    ko = unary_union([pas([(8, 82, 27), (74, 82, 29)]), pas([(74, 82, 29), (72, 10, 33)]), pas([(4, 8, 33), (76, 8, 34)])])
    ucho = [wielokat([(6, 88), (8, 124), (36, 98)]), wielokat([(50, 98), (80, 124), (84, 88)])]
    ko = unary_union([ko, *[u.buffer(3) for u in ucho]])
    lit = [g.buffer(4).buffer(-5).buffer(2) for g in (ne, ko)]
    lit = _uloz(lit, [-7], (4, -4), [1, 1], [0, 0], 4, 45)
    pl = wrzut(lit, 512, 25, "#ff9a2e", TUSZ, drugi="#f2f6ee", zapas=(14, 26, 34, 12), kierunek=1.0)
    x0, y0, x1, y1 = lit[1].bounds
    oczy = [pas([(x, y1 - 41, 3), (x + 5, y1 - 39, 7), (x + 11, y1 - 41, 3)]) for x in (x0 + 40, x0 + 68)]
    wasy = [pas([(x1 - 8, y1 - 55 - d, 2.4), (x1 + 12, y1 - 52 - 2.2 * d, 1.2)]) for d in (0, 7, 14)]
    pl.poloz(pl.maska(unary_union(oczy + wasy)), TUSZ)
    return pl


# -- wałek -------------------------------------------------------------------


def plachta(pl, m, kolor, szer=26):
    """Pole pomalowane wałkiem: pionowe pasy, na zakładkach gęściej, na końcach sucho."""
    X, Y = pl.siatka()
    los = np.random.default_rng(pl.nowe())
    nr = np.floor(X / szer).astype(int)
    nr -= nr.min()
    ton = (los.random(nr.max() + 1) - 0.5)[nr].astype(np.float32)
    zakl = krok(0.42, 0.5, np.abs(X / szer - np.floor(X / szer) - 0.5))
    runo = szum(pl.ksztalt, 1.1 * pl.s, pl.nowe(), 2)
    suche = krok(0.55, 0.8, szum(pl.ksztalt, 22 * pl.s, pl.nowe(), 2) + 0.12 * ton) + 0.6 * (1 - krok(0, 3, pl.glebia(m)))
    k = barwa(kolor) * (1 + 0.09 * ton - 0.07 * zakl)[..., None]
    pl.poloz(m * (1 - krok(0.46, 0.58, runo) * np.clip(suche, 0, 0.9)), k)


def walek(napis_, szer, ziarno, farba, *, w=15, przerwa=9, wys=1.0, tlo=None, zaciek=24):
    """Wielkie proste litery farbą fasadową: pionowe i poziome pasy wałka, suchy brzeg, zacieki."""
    lit, x = [], 0
    los = np.random.default_rng(ziarno)
    for z in napis_:
        if z == " ":
            x += 30
            continue
        g = zaokraglij(affinity.scale(klocek(z, w, 1.0), 1.0, wys, origin=(0, 0)), 1.0, 0.2)
        g = affinity.rotate(g, (los.random() - 0.5) * 3.4)
        x0, _, x1, _ = g.bounds
        lit.append(drzaca(affinity.translate(g, x - x0, (los.random() - 0.5) * 5), 0.8, 40, ziarno + len(lit)))
        x += x1 - x0 + przerwa
    pl = plotno(lit, szer, (10, 30, 10, 8), ziarno)
    m = pl.maska(unary_union(lit))
    if tlo:
        x0, y0, x1, y1 = unary_union(lit).bounds
        t = pl.maska(drzaca(wielokat([(x0 - 7, y0 - 6), (x1 + 6, y0 - 8), (x1 + 7, y1 + 5), (x0 - 6, y1 + 6)]), 2.2, 36, ziarno))
        plachta(pl, t, tlo)
    # Runo wałka: drobne grudki, suchsze na końcu każdego pociągnięcia i na brzegach.
    runo = szum(pl.ksztalt, 1.1 * pl.s, pl.nowe(), 2)
    suche = krok(0.52, 0.78, szum(pl.ksztalt, 26 * pl.s, pl.nowe(), 2))
    gl = pl.glebia(m)
    brzeg = 1 - krok(0, 2.4, gl)
    kryje = 1 - krok(0.5, 0.62, runo) * np.clip(suche * 0.85 + brzeg * 0.45, 0, 1)
    pl.poloz(m * kryje, farba)
    szew = krok(0.1, 0.0, np.abs(gl - w * 0.36)) * 0.10
    pl.poloz(m * szew, "#000000")
    pl.zacieki(m, farba, 13, zaciek, 1.8)
    pl.kropki([((i + 0.5) * x / 9, -6) for i in range(9)], farba, 0.9, 16, 5)
    return pl


def gzyms():
    """GZYMS: wałkiem na kiju tuż pod gzymsem, wapno na ścianie."""
    return walek("GZYMS", 896, 26, "#eef0ea", w=21, przerwa=8, wys=1.0, zaciek=34)


def jutro():
    """JUTRO ODWOŁANE: żart wałkiem, czerń na resztce kremowej farby."""
    return walek("JUTRO ODWOŁANE", 1024, 27, "#17141c", w=15, przerwa=9, wys=1.25, tlo="#d9c89a", zaciek=30)


WZORY = {"kleks": kleks, "bzik": bzik, "pyk": pyk, "mgla": mgla, "neko": neko, "gzyms": gzyms, "jutro": jutro}
