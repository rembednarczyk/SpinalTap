"""Napis z bryłą: kolejność z ulicy, czyli wypełnienie, wzór na nim, kontur, drugi kontur, błyski."""

from farba import *


def ulozone(litery, odstepy, pochyl=0.0, wysokosci=None, dol=None):
    """Litery jedna przy drugiej; `odstepy` ujemne to nakładanie. Zwraca listę kształtów."""
    out, x = [], 0.0
    for i, g in enumerate(litery):
        x0, _, x1, _ = g.bounds
        sy = wysokosci[i] if wysokosci else 1
        g = affinity.scale(g, 1, sy, origin=(0, 0))
        g = affinity.translate(g, x - x0, dol[i] if dol else 0)
        out.append(affinity.skew(g, xs=pochyl, origin=(0, 0)))
        x += x1 - x0 + (odstepy[i] if i < len(odstepy) else 0)
    return out


def _krawedzie(g, kierunek):
    """Odcinki brzegu zwrócone w stronę bryły, z normalną, i ostre rogi."""
    boki, rogi = [], []
    for p in poligony(g):
        for nr, r in enumerate([p.exterior, *p.interiors]):
            c = np.array(r.coords)[:-1]
            if len(c) < 3:
                continue
            pole = 0.5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1])
            obr = 1 if (pole > 0) == (nr == 0) else -1
            d = np.roll(c, -1, 0) - c
            l = np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6)
            n = np.stack([d[:, 1] / l, -d[:, 0] / l], 1) * obr
            for i in range(len(c)):
                if n[i] @ kierunek > 0:
                    boki.append((c[i], c[(i + 1) % len(c)], n[i]))
                if n[i] @ n[i - 1] < 0.8:
                    rogi.append(c[i])
    return boki, rogi


def bryla(pl, g, wektor, jasna, ciemna, kreska, gruba=1.6, warstw=26):
    """Boki wyciągnięte wzdłuż `wektor`, jasne w dół i ciemne w bok, z kreską z każdego rogu."""
    v = np.array(wektor, float)
    boki, rogi = _krawedzie(g.simplify(0.25), v / np.hypot(*v))
    im = Image.new("RGBA", (pl.W, pl.H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    b0, b1, k = barwa(jasna), barwa(ciemna), tuple(int(c * 255) for c in barwa(kreska)) + (255,)
    dol = np.array([0.0, -1.0])
    P = lambda q: tuple(float(c) for c in pl.px(*q))
    for w in range(warstw, 0, -1):
        t0, t1 = (w - 1) / warstw, w / warstw
        for a, b, n in boki:
            m = max(0.0, float(n @ dol))
            kol = (b1 + (b0 - b1) * (1 if m > 0.62 else 0)) * (1 - 0.25 * t1)
            kol = tuple(int(c * 255) for c in kol) + (255,)
            d.polygon([P(a + v * t0), P(b + v * t0), P(b + v * t1), P(a + v * t1)], fill=kol, outline=kol)
        for r in rogi:
            d.line([P(r + v * t0), P(r + v * t1)], fill=k, width=max(1, int(gruba * pl.s)))
    o = np.asarray(im, np.float32) / 255
    return o[..., :3], o[..., 3]


def napis(pl, litery, wypelnienie, *, wektor=(9, -9), boki=("#7a2bd0", "#3a1070"), tusz="#120d1c", kontur=3.0, drugi=None, chmura=None, kolejnosc=None, blask="#ffffff", polysk=0.9, zaciek=0.0, po_literze=None, trzeci=None, splyw=None):
    """Rysuje cały napis. `wypelnienie(pl, i, maska)` oddaje obraz barw litery i. `drugi`, `trzeci`: (barwa, grubość). `splyw`: (barwa, ile, od, do) długich zacieków."""
    suma = unary_union(litery)
    M = pl.maska(suma)
    boki_rgb, boki_a = bryla(pl, suma, wektor, *boki, tusz, gruba=kontur * 0.5)
    calosc = np.maximum(M, boki_a)
    if chmura:
        chmura(pl, calosc)
    obrys = pl.pogrub(calosc, kontur, 0.18)
    if trzeci:
        t = pl.pogrub(obrys, trzeci[1] + (drugi[1] if drugi else 0), 0.25)
        pl.mgielka(t, trzeci[0], 5, 0.7)
        pl.poloz(pl.miekko(t, 1.0), trzeci[0])
    if drugi:
        dr = pl.pogrub(obrys, drugi[1], 0.3)
        pl.mgielka(dr, drugi[0], 5, 0.7)
        pl.poloz(dr if trzeci or chmura else pl.miekko(dr, 0.7), drugi[0])
        if zaciek:
            pl.zacieki(dr, drugi[0], 5, zaciek, 1.4)
        if splyw:
            pl.splyw(dr, *splyw)
    pl.poloz(obrys, tusz)
    pl.poloz(boki_a, boki_rgb)
    swiatlo = np.array([-0.55, 0.83])
    for i in kolejnosc or range(len(litery)):
        m = pl.maska(litery[i])
        pl.poloz(pl.pogrub(m, kontur * 0.85, 0.2), tusz)
        pl.poloz(m, wypelnienie(pl, i, m))
        if po_literze:
            po_literze(pl, i, m)
        gl = pl.glebia(m)
        # Światło wzdłuż krawędzi od strony lampy, kreską odsuniętą od konturu, przerywaną.
        gy, gx = np.gradient(nd.gaussian_filter(gl, 1.5 * NAD))
        dl = np.hypot(gx, gy) + 1e-6
        zwrot = (-gx * swiatlo[0] + gy * swiatlo[1]) / dl
        pasek = krok(0.55, 0.8, zwrot) * krok(1.7, 2.1, gl) * (1 - krok(3.2, 3.6, gl))
        przerwa = krok(0.44, 0.5, szum(pl.ksztalt, 20 * pl.s, pl.nowe(), 1))
        pl.poloz(pasek * przerwa * m, blask, polysk)
    return M, calosc


def blysk(pl, x, y, r, kolor="#ffffff", obrys="#120d1c"):
    """Gwiazdka światła na rogu: cztery cienkie ramiona."""
    p = []
    for k in range(8):
        a, q = k * np.pi / 4 + 0.12, r if k % 2 == 0 else r * 0.14
        if k % 4 == 2:
            q *= 1.35
        p.append((x + q * np.cos(a), y + q * np.sin(a)))
    g = wielokat(p)
    if obrys:
        pl.poloz(pl.maska(g.buffer(1.1)), obrys)
    pl.poloz(pl.maska(g), kolor)


__all__ = [n for n in dir() if not n.startswith("_")]
