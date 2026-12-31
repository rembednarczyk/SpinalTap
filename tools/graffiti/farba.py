"""Farba: płótno, maski kształtów, szum, kontur, bryła, mgiełka, zacieki. Współrzędne w jednostkach wzoru, y w górę."""

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from shapely import affinity, make_valid
from shapely.geometry import LineString, MultiPolygon, Point, Polygon
from shapely.ops import unary_union

NAD = 2  # nadpróbkowanie płótna; maski rysuje się jeszcze dwa razy gęściej


def barwa(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def krok(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def szum(ksztalt, oczko, ziarno, oktawy=3):
    """Gładki szum 0..1 (średnio 0,5) o oczku `oczko` pikseli."""
    h, w = ksztalt
    suma, waga, moc = np.zeros((h, w), np.float32), 0.0, 1.0
    for k in range(oktawy):
        o = max(oczko / 2**k, 1.0)
        los = np.random.default_rng([ziarno, k])
        siatka = los.random((int(h / o) + 4, int(w / o) + 4), np.float32)
        im = Image.fromarray(siatka).resize((int(siatka.shape[1] * o) + 1, int(siatka.shape[0] * o) + 1), Image.BICUBIC)
        suma += moc * np.asarray(im)[:h, :w]
        waga += moc
        moc *= 0.5
    return np.clip(suma / waga, 0, 1)


def poligony(g):
    if g.is_empty:
        return []
    if isinstance(g, Polygon):
        return [g]
    return [p for q in getattr(g, "geoms", ()) for p in poligony(q)]


def wielokat(punkty):
    p = Polygon(punkty)
    return p if p.is_valid else p.buffer(0)


def krzywa(punkty, gestosc=14):
    """Gładka linia przez punkty (Catmull-Rom); punkt może mieć więcej liczb, np. grubość."""
    p = np.array(punkty, float)
    if len(p) < 3:
        t = np.linspace(0, 1, gestosc)[:, None]
        return p[0] * (1 - t) + p[-1] * t
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1 : i + 3]
        t = np.linspace(0, 1, gestosc, endpoint=False)[:, None]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.vstack(out + [q[-2][None]])


def pas(punkty, gladko=True, konce="okragle"):
    """Pociągnięcie o zmiennej grubości: punkty (x, y, grubość)."""
    p = krzywa(punkty) if gladko else np.array(punkty, float)
    czesci = []
    for (x0, y0, w0), (x1, y1, w1) in zip(p[:-1], p[1:]):
        l = np.hypot(x1 - x0, y1 - y0) or 1
        nx, ny = -(y1 - y0) / l / 2, (x1 - x0) / l / 2
        czesci.append(wielokat([(x0 + nx * w0, y0 + ny * w0), (x0 - nx * w0, y0 - ny * w0), (x1 - nx * w1, y1 - ny * w1), (x1 + nx * w1, y1 + ny * w1)]))
    od, do = (0, len(p)) if konce == "okragle" else (1, len(p) - 1)
    czesci += [Point(x, y).buffer(w / 2) for x, y, w in p[od:do] if w > 0]
    return unary_union(czesci)


def zaokraglij(g, r, wklesle=None):
    """Zaokrągla rogi wypukłe promieniem r i wklęsłe `wklesle`."""
    g = g.buffer(-r).buffer(r)
    w = r if wklesle is None else wklesle
    return g.buffer(w).buffer(-w)


def drzaca(g, sila, dlugosc, ziarno):
    """Ręka nie prowadzi równo: punkty brzegu przesunięte wolną falą."""
    los = np.random.default_rng(ziarno)
    fazy, kier = los.random((4, 2)) * 6.28, los.normal(size=(4, 2, 2))

    def f(x, y):
        x, y = np.asarray(x), np.asarray(y)
        d = [sum(np.sin((kier[k, o, 0] * x + kier[k, o, 1] * y) * 6.28 / dlugosc + fazy[k, o]) for k in range(4)) / 2 for o in (0, 1)]
        return x + sila * d[0], y + sila * d[1]

    from shapely.ops import transform

    return unary_union(poligony(make_valid(transform(f, make_valid(g).buffer(0.01).segmentize(dlugosc / 12)))))


class Plotno:
    """Obraz w budowie: barwa przemnożona przez krycie, w `NAD` razy większej rozdzielczości."""

    def __init__(self, w, h, ziarno, pole):
        """`pole` (x0, y0, x1, y1) w jednostkach wzoru mieści się w całości, wyśrodkowane."""
        self.w, self.h, self.ziarno = w, h, ziarno
        self.W, self.H = w * NAD, h * NAD
        x0, y0, x1, y1 = pole
        self.s = min(self.W / (x1 - x0), self.H / (y1 - y0))
        self.ox = self.W / 2 - self.s * (x0 + x1) / 2
        self.oy = self.H / 2 + self.s * (y0 + y1) / 2
        self.rgb = np.zeros((self.H, self.W, 3), np.float32)
        self.a = np.zeros((self.H, self.W), np.float32)
        self._n = 0
        self.pory = (0.55, 0.76)  # ile farby ubywa w porze tynku i od jakiej wysokości szumu jest pora

    @property
    def ksztalt(self):
        return (self.H, self.W)

    def nowe(self):
        self._n += 1
        return self.ziarno * 1000 + self._n

    def px(self, x, y):
        return self.ox + self.s * np.asarray(x), self.oy - self.s * np.asarray(y)

    def siatka(self):
        """Współrzędne wzoru każdego piksela (x, y)."""
        y, x = np.mgrid[0 : self.H, 0 : self.W].astype(np.float32)
        return (x - self.ox) / self.s, (self.oy - y) / self.s

    def maska(self, g):
        im = Image.new("L", (self.W * 2, self.H * 2), 0)
        d = ImageDraw.Draw(im)
        # Od największego obrysu: dziura zdejmuje farbę, a wyspa w dziurze kładzie ją znowu.
        obrysy = [(Polygon(r).area, r, 0 if k else 255) for p in poligony(g) for k, r in enumerate([p.exterior, *p.interiors])]
        for _, r, wart in sorted(obrysy, key=lambda q: -q[0]):
            xy = np.array(r.coords)
            x, y = self.px(xy[:, 0], xy[:, 1])
            d.polygon(list(zip((x * 2).tolist(), (y * 2).tolist())), fill=wart)
        return np.asarray(im.reduce(2), np.float32) / 255

    def poloz(self, maska, kolor, krycie=1.0):
        """Nakłada farbę: `kolor` to barwa albo obraz tej wielkości."""
        m = np.clip(maska * krycie, 0, 1)
        k = barwa(kolor) if isinstance(kolor, str) else kolor
        self.rgb = self.rgb * (1 - m[..., None]) + k * m[..., None]
        self.a = self.a * (1 - m) + m

    def zdejmij(self, maska):
        self.rgb *= (1 - maska)[..., None]
        self.a *= 1 - maska

    def pogrub(self, maska, r, nierowno=0.0, miekko=1.2):
        """Maska powiększona o r jednostek; `nierowno` waha grubość jak ręka na puszce."""
        d = nd.distance_transform_edt(maska < 0.5).astype(np.float32)
        rr = r * self.s
        if nierowno:
            rr = rr * (1 + nierowno * 2 * (szum(self.ksztalt, 26 * self.s, self.nowe(), 2) - 0.5))
        return np.maximum(krok(-miekko, miekko, rr - d), maska)

    def glebia(self, maska):
        """Odległość od brzegu do środka maski, w jednostkach."""
        return nd.distance_transform_edt(maska > 0.5).astype(np.float32) / self.s

    # -- farba z puszki ----------------------------------------------------

    def miekko(self, maska, r):
        """Brzeg strumienia: maska przechodzi w ścianę na ok. dwóch r jednostek, środek zostaje kryjący."""
        return np.clip(nd.gaussian_filter(maska, r * self.s) * 1.25, 0, 1)

    def mgielka(self, maska, kolor, zasieg, gestosc=0.5, krycie=0.8, pyl=0.6):
        """Rozpylenie za brzegiem kształtu: gasnący pył, a w nim i dalej drobne kropki."""
        d = nd.distance_transform_edt(maska < 0.5).astype(np.float32) / self.s
        los = np.random.default_rng(self.nowe())
        self.poloz(gestosc * pyl * np.exp(-((2.2 * d / zasieg) ** 1.3)) * (d > 0), kolor, krycie)
        szansa = gestosc * (np.exp(-3 * d / zasieg) + 0.05 * krok(3, 0, d / zasieg)) * (d > 0)
        ziarna = (los.random(self.ksztalt, np.float32) < szansa * 0.16).astype(np.float32)
        ziarna = np.clip(nd.gaussian_filter(ziarna, 0.75) * 3.2, 0, 1)
        self.poloz(ziarna, kolor, krycie)

    def kropki(self, punkty, kolor, r, rozrzut, ile):
        """Pryśnięcia: małe plamy wokół punktów, gęściej blisko."""
        los = np.random.default_rng(self.nowe())
        g = []
        for x, y in punkty:
            for _ in range(ile):
                k, d = los.random() * 6.283, abs(los.normal()) * rozrzut
                g.append(Point(x + d * np.cos(k), y + d * np.sin(k)).buffer(r * (0.25 + los.random() ** 3 * 1.3), 8))
        self.poloz(self.maska(unary_union(g)), kolor)

    def zacieki(self, maska, kolor, ile, dlugosc, grubosc, gdzie=None):
        """Farba spływa z dolnych brzegów maski."""
        los = np.random.default_rng(self.nowe())
        dol = (maska[:-1] > 0.5) & (maska[1:] <= 0.5)
        if gdzie is not None:
            dol &= gdzie[:-1] > 0.5
        ys, xs = np.nonzero(dol)
        if not len(xs):
            return
        g = []
        for i in los.choice(len(xs), min(ile, len(xs)), replace=False):
            x, y = (xs[i] - self.ox) / self.s, (self.oy - ys[i]) / self.s
            l, w = dlugosc * (0.25 + los.random() ** 2 * 0.95), grubosc * (0.6 + 0.6 * los.random())
            chw = (los.random() - 0.5) * w * 0.8
            g.append(pas([(x, y + w * 0.8, w * 1.7), (x, y - l * 0.18, w), (x + chw, y - l * 0.7, w * 0.8), (x + chw, y - l, w * 1.15)]))
        self.poloz(self.maska(unary_union(g)), kolor)

    def splyw(self, maska, kolor, ile, od, do, grubosc=1.6):
        """Długie zacieki spod dolnej krawędzi całości, po jednym na równy kawałek szerokości, `od`..`do` jednostek."""
        los = np.random.default_rng([self.ziarno, 77])
        pelna = maska > 0.5
        kol = np.nonzero(pelna.any(0))[0]
        dol = (self.oy - (self.H - 1 - np.argmax(pelna[::-1], axis=0))) / self.s
        luz = dol - (self.oy - self.H) / self.s - do - grubosc  # tyle zostaje pod najdłuższym do końca płótna
        g = []
        for czesc in np.array_split(kol, ile):
            wolne = czesc[luz[czesc] > 0]
            i = wolne[int(len(wolne) * (0.15 + 0.7 * los.random()))] if len(wolne) else czesc[np.argmax(luz[czesc])]
            x, y = (i - self.ox) / self.s, dol[i]
            l, w = od + (do - od) * los.random(), grubosc * (0.75 + 0.5 * los.random())
            g.append(pas([(x, y + w, w * 1.9), (x, y - l * 0.15, w), (x, y - l * 0.75, w * 0.75), (x, y - l, w * 1.25)]))
        self.poloz(self.maska(unary_union(g)), kolor)

    # -- wynik ---------------------------------------------------------------

    def oddaj(self, krycie=0.1):
        """Pory tynku i nierówne krycie, potem pomniejszenie; obraz RGBA bez przemnożenia."""
        duzy = szum(self.ksztalt, 70 * NAD, self.nowe(), 3)
        drobny = szum(self.ksztalt, 2.6 * NAD, self.nowe(), 2)
        skupiska = krok(0.5, 0.72, szum(self.ksztalt, 34 * NAD, self.nowe(), 3))
        ile, prog = self.pory
        ubytek = ile * krok(prog, prog + 0.1, drobny + 0.14 * skupiska - 0.04)
        moc = np.clip(1 - krycie * krok(0.4, 0.8, duzy) - ubytek, 0, 1)
        w4 = np.dstack([self.rgb * moc[..., None], self.a * moc])
        w4 = w4.reshape(self.h, NAD, self.w, NAD, 4).mean((1, 3))
        a = w4[..., 3:]
        rgb = np.where(a > 1e-4, w4[..., :3] / np.maximum(a, 1e-4), 0)
        return np.dstack([rgb, a[..., 0]])


__all__ = [n for n in dir() if not n.startswith("_")]
