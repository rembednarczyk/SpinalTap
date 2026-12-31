"""Wypełnienia liter: przejścia puszką, raster, obwody, bąble, odłamki, pasy."""

from farba import *


def przejscie(pl, barwy, y0=0, y1=100, fala=0.22, ziarno=0, kat=0.0):
    """Miękkie przejście kilku barw z góry na dół, brzegi pasów pofalowane ręką."""
    X, Y = pl.siatka()
    t = (Y + kat * X - y0) / (y1 - y0) + fala * 2 * (szum(pl.ksztalt, 34 * pl.s, pl.ziarno * 77 + ziarno, 2) - 0.5)
    t = np.clip(t, 0, 1) * (len(barwy) - 1)
    k = np.stack([barwa(b) for b in barwy])
    i = np.minimum(t.astype(int), len(barwy) - 2)
    f = krok(0.15, 0.85, t - i)[..., None]
    return k[i] * (1 - f) + k[i + 1] * f


def raster(pl, x, y, r, oczko=5.0, kat=0.5):
    """Maska kropek rastra, coraz mniejszych od środka (x, y) do promienia r."""
    X, Y = pl.siatka()
    moc = 1 - np.hypot(X - x, Y - y) / r
    return _kropki(pl, X, Y, moc, oczko, kat)


def raster_y(pl, y0, y1, oczko=5.0, kat=0.5):
    """Raster gęstniejący od y1 do y0."""
    X, Y = pl.siatka()
    return _kropki(pl, X, Y, (Y - y1) / (y0 - y1), oczko, kat)


def _kropki(pl, X, Y, moc, oczko, kat):
    c, s = np.cos(kat), np.sin(kat)
    u, v = (X * c - Y * s) / oczko, (X * s + Y * c) / oczko
    d = np.hypot(u - np.round(u), v - np.round(v))
    m = 1.2 / (pl.s * oczko)
    return krok(-m, m, np.clip(moc, 0, 1.1) * 0.62 - d) * (moc > 0.02)


def obwody(pole, ziarno, krok_=8.0, ile=26, grub=1.5):
    """Ścieżki układu scalonego pod kątem 45 i 90 stopni, zakończone punktem lutowniczym."""
    los = np.random.default_rng(ziarno)
    x0, y0, x1, y1 = pole
    zajete, g = set(), []
    for _ in range(ile):
        i, j = int(los.integers(0, (x1 - x0) / krok_)), int(los.integers(0, (y1 - y0) / krok_))
        k = int(los.integers(0, 4)) * 2
        slad = [(i, j)]
        for _ in range(int(los.integers(3, 9))):
            if los.random() < 0.35:
                k = (k + (1 if los.random() < 0.5 else -1)) % 8
            i += (1, 1, 0, -1, -1, -1, 0, 1)[k]
            j += (0, 1, 1, 1, 0, -1, -1, -1)[k]
            if (i, j) in zajete:
                break
            slad.append((i, j))
        if len(slad) < 3:
            continue
        zajete.update(slad)
        p = [(x0 + a * krok_, y0 + b * krok_) for a, b in slad]
        g.append(LineString(p).buffer(grub / 2, join_style=2, cap_style=2))
        for a in (p[0], p[-1]):
            g.append(Point(a).buffer(grub * 1.35).difference(Point(a).buffer(grub * 0.55)))
    return unary_union(g)


def bable(pole, ziarno, ile=30, r=(1.5, 7)):
    los = np.random.default_rng(ziarno)
    x0, y0, x1, y1 = pole
    out = []
    for _ in range(ile * 6):
        q = r[0] + (r[1] - r[0]) * los.random() ** 2.4
        x, y = x0 + (x1 - x0) * los.random(), y0 + (y1 - y0) * los.random()
        if all(np.hypot(x - a, y - b) > q + c + 1.2 for a, b, c in out):
            out.append((x, y, q))
        if len(out) >= ile:
            break
    return out


def pecherzyki(pl, m, lista, kolor, blik="#ffffff"):
    """Bąble farby: pierścień z blikiem."""
    g = unary_union([Point(x, y).buffer(q).difference(Point(x + q * 0.1, y + q * 0.1).buffer(q * 0.72)) for x, y, q in lista])
    pl.poloz(pl.maska(g) * m, kolor)
    pl.poloz(pl.maska(unary_union([Point(x - q * 0.35, y + q * 0.4).buffer(q * 0.2) for x, y, q in lista])) * m, blik)


def odlamki(pole, ziarno, ile=14, r=22):
    """Ostre kliny, jak pęknięte szkło."""
    los = np.random.default_rng(ziarno)
    x0, y0, x1, y1 = pole
    g = []
    for _ in range(ile):
        x, y, a = x0 + (x1 - x0) * los.random(), y0 + (y1 - y0) * los.random(), los.random() * 0.8 + 0.4
        l, w = r * (0.5 + los.random()), r * (0.1 + 0.22 * los.random())
        c, s = np.cos(a), np.sin(a)
        g.append(wielokat([(x - c * l, y - s * l), (x - s * w, y + c * w), (x + c * l, y + s * l), (x + s * w * 0.3, y - c * w * 0.3)]))
    return unary_union(g)


def pasy_ukosne(pl, szer, kat=0.6, faza=0.0, wyp=0.5):
    X, Y = pl.siatka()
    u = (X * np.cos(kat) + Y * np.sin(kat)) / szer + faza
    d = np.abs(u - np.round(u))
    m = 1.0 / (pl.s * szer)
    return krok(-m, m, wyp / 2 - d)


__all__ = [n for n in dir() if not n.startswith("_")]
