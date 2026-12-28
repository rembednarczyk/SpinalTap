"""Bryły bazowe modyfikacji: jawne wierzchołki i ściany w numpy, bez Blendera (z `modyfikacje/v2/bryly.py`).

Metry w osiach pliku VRM 0.x: y w górę, przód postaci w -z, lewa strona postaci w -x. Każda bryła jest zamknięta, a kierunek ścian
wynika z jej objętości, więc obrys można podać w dowolną stronę.
"""
import numpy as np

A = np.asarray


def unit(v):
    v = A(v, float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def odchyl(w, n, maks):
    """Normalna n obrócona ku wzorcowej w tak, żeby odchylała się od niej najwyżej o `maks` stopni."""
    c = np.clip((w * n).sum(1), -1, 1)
    bok = unit(n - w * c[:, None])
    k = np.minimum(np.arccos(c), np.radians(maks))[:, None]
    return unit(np.cos(k) * w + np.sin(k) * bok)


class Siatka:
    """Trójkąty z UV na każdym rogu. Wierzchołki i normalne powstają dopiero w `gotowa`."""

    def __init__(self, atlas, paleta, fazy=True):
        self.fazy = fazy
        self.atlas, self.paleta = atlas, paleta
        self.p, self.uv, self.cz, self.w, self.id, self.znak = [], [], [], [], [], []
        self.kier, self.wzor = [], None  # `wzor(punkty)` -> (normalna wzorcowa, największe odchylenie w stopniach): zob. `gotowa`

    def czesc(self, nazwa, waga, znak=False):
        """Następne bryły należą do części `nazwa`; `waga`: nazwa kości albo funkcja(punkty) -> [{kość: waga}]."""
        self.id.append(nazwa)
        self.znak.append(bool(znak))
        self.waga = waga

    def probka(self, rola):
        return A(self.atlas.probka(rola, self.paleta), float)

    def bryla(self, v, sciany, role, odwroc=None):
        """`sciany`: wielokąty z numerów punktów; `role`: jedna rola albo lista, element to nazwa roli albo tablica UV rogów.
        Rola None: ściana, której nikt nie zobaczy (schowana w ciele); liczy się do kierunku bryły, ale się jej nie rysuje."""
        v = A(v, float)
        lista = role if isinstance(role, list) else [role] * len(sciany)
        t, u, widac = [], [], []
        for f, r in zip(sciany, lista):
            q = np.zeros((len(f), 2)) if r is None else np.tile(self.probka(r), (len(f), 1)) if isinstance(r, str) else A(r, float)
            for i in range(1, len(f) - 1):
                widac.append(r is not None)
                t.append((f[0], f[i], f[i + 1]))
                u.append((q[0], q[i], q[i + 1]))
        t, u = A(t), A(u, float)
        x = v[t]
        pole = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1) > 1e-10
        if odwroc is None:
            c = x[pole].reshape(-1, 3).mean(0)
            odwroc = np.einsum('nc,nc->', x[pole, 0] - c, np.cross(x[pole, 1] - c, x[pole, 2] - c)) < 0
        pole &= A(widac)
        x, u = x[pole], u[pole]
        if odwroc:
            x, u = x[:, ::-1], u[:, ::-1]
        self.p.append(x)
        q = x.reshape(-1, 3)
        w, k = self.wzor(q) if self.wzor else (np.zeros((len(q), 3)), 180.)
        self.kier.append(np.column_stack([w, np.broadcast_to(k, len(q))]))
        self.uv.append(u)
        self.cz += [len(self.id) - 1] * len(x)
        if callable(self.waga):
            w = self.waga(x.reshape(-1, 3))
            self.w += [w[i:i + 3] for i in range(0, len(w), 3)]
        else:
            self.w += [[{self.waga: 1.}] * 3] * len(x)

    def przekroje(self, r, role, dna=(None, None), otwarte=False):
        """Bryła z przekrojów r (rzędy, punkty obwodu, 3); `role`: nazwa, lista na odcinek obwodu albo funkcja(rząd, kolumna).
        `dna`: rola denka na początku i końcu, None znaczy taka jak pierwsza ściana, False: denko schowane, więc go nie ma."""
        r = A(r, float)
        n, k = r.shape[:2]
        rola = role if callable(role) else (lambda i, j: role[j % len(role)]) if isinstance(role, list) else (lambda i, j: role)
        f = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)]
        rr = [rola(i, j) for i in range(n - 1) for j in range(k)]
        if otwarte:
            self.bryla(r.reshape(-1, 3), f, rr)
            return
        f += [tuple(range(k))[::-1], tuple(range((n - 1) * k, n * k))]
        rr += [None if d is False else d if d is not None else rola(0, 0) if isinstance(rola(0, 0), str) else 'rdzen' for d in dna]
        self.bryla(r.reshape(-1, 3), f, rr)

    def pierscien(self, r, role):
        """Zamknięty w kółko przekrój (rura skręcona w obręcz): r (kąty, punkty przekroju, 3)."""
        r = A(r, float)
        n, k = r.shape[:2]
        rola = role if callable(role) else (lambda i, j: role[j % len(role)]) if isinstance(role, list) else (lambda i, j: role)
        f = [(i * k + j, i * k + (j + 1) % k, (i + 1) % n * k + (j + 1) % k, (i + 1) % n * k + j) for i in range(n) for j in range(k)]
        self.bryla(r.reshape(-1, 3), f, [rola(i, j) for i in range(n) for j in range(k)])

    def klocek(self, o, e1, e2, e3, wym, rola, faza=0., gora=None, chudszy=0.):
        """Klocek o środku o i wymiarach `wym` wzdłuż e1, e2, e3; `faza` ścina cztery krawędzie przy +e3; `gora`: panel atlasu na +e3; `chudszy`: o tyle mniejszy w wersjach bez ścięć, żeby rogi nie odstawały dalej niż ścięte."""
        faza = faza if self.fazy else 0.
        o, e = A(o, float), unit(np.stack([A(e1, float), A(e2, float), A(e3, float)]))
        wym = A(wym, float) - (0 if self.fazy else chudszy)
        a, b, c = wym / 2
        dol = [(-a, -b), (a, -b), (a, b), (-a, b)]
        g = [(-a + faza, -b + faza), (a - faza, -b + faza), (a - faza, b - faza), (-a + faza, b - faza)]
        st = [(dol, -c)] + ([(dol, c - faza)] if faza else []) + [(g, c)]
        r = A([[o + e[0] * x + e[1] * y + e[2] * z for x, y in q] for q, z in st])
        n = len(r)
        f = [(i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j) for i in range(n - 1) for j in range(4)] + [(3, 2, 1, 0), tuple(range(n * 4 - 4, n * 4))]
        self.bryla(r.reshape(-1, 3), f, [rola] * (len(f) - 1) + [self.atlas.panel(gora) if gora else rola])

    def walec(self, a, b, r, n, rola, denko=None):
        a, b = A(a, float), A(b, float)
        e = unit(b - a)
        u = unit(np.cross(e, (.31, .52, .79)))
        k = np.arange(n) * 2 * np.pi / n
        ring = np.outer(np.cos(k), u) + np.outer(np.sin(k), np.cross(e, u))
        self.przekroje(np.stack([a + ring * r, b + ring * r]), rola, (denko or rola, denko or rola))

    def tri(self):
        return sum(map(len, self.p))

    def gotowa(self, kat=38.):
        """Wierzchołki z normalnymi: ściany tej samej części, które spotykają się pod kątem mniejszym niż `kat`, dzielą normalną."""
        p, uv, cz = np.concatenate(self.p), np.concatenate(self.uv), A(self.cz)
        n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
        nu, rog = unit(n), p.reshape(-1, 3)
        klucz = np.round(rog * 2e4).astype(np.int64)
        klucz = np.column_stack([klucz, np.repeat(cz, 3)])
        _, gr = np.unique(klucz, axis=0, return_inverse=True)
        gr = gr.ravel()
        kol = np.argsort(gr, kind='stable')
        kon = np.append(np.flatnonzero(np.diff(gr[kol])) + 1, len(kol))
        fn, out, pocz = np.repeat(n, 3, 0), np.zeros((len(rog), 3)), 0
        fu, prog = np.repeat(nu, 3, 0), np.cos(np.radians(kat))
        for k in kon:
            i = kol[pocz:k]
            blisko = fu[i] @ fu[i].T > prog
            out[i] = unit(blisko @ fn[i])
            pocz = k
        # Drobny szczegół dostaje normalną podłoża, najwyżej lekko odchyloną: kontur gry rysuje się na skoku normalnych, więc sznurki i paski nie zlewają się z daleka w czerń.
        w = np.concatenate(self.kier)
        on = w[:, 3] < 180
        o = odchyl(w[on, :3], out[on], w[on, 3])
        z = np.maximum(o[:, 2:], np.minimum(w[on, 2:3], .5))  # i nie patrzy w przód bardziej niż wzorcowa, bo inaczej tył łapie siny pas światła krawędziowego
        out[on] = np.concatenate([o[:, :2] / (np.linalg.norm(o[:, :2], axis=1, keepdims=True) + 1e-9) * np.sqrt(1 - z * z), z], 1)
        nn, uu = out, uv.reshape(-1, 2)
        kosci = sorted({k for t in self.w for r in t for k in r})
        wg = np.zeros((len(rog), len(kosci)))
        for i, r in enumerate(r for t in self.w for r in t):
            for k, x in r.items():
                wg[i, kosci.index(k)] = x
        cale = np.column_stack([np.round(rog * 1e6), np.round(nn * 100), np.round(uu * 1e5), np.repeat(cz, 3), np.round(wg * 255)]).astype(np.int64)
        _, gdzie, t = np.unique(cale, axis=0, return_index=True, return_inverse=True)
        # Kolejność z pierwszego wystąpienia, żeby plik nie zależał od sortowania.
        nowa = np.argsort(np.argsort(gdzie))
        g = np.sort(gdzie)
        return dict(P=rog[g], N=nn[g], U=uu[g], W=wg[g], kosci=kosci, T=nowa[t.ravel()].reshape(-1, 3), cz=np.repeat(cz, 3)[g], id=list(self.id), znak=list(self.znak))


def krzywa(p, n, styczne=None, od=0., do=1., zakret=0.):
    """n+1 punktów na gładkiej krzywej przez punkty p (Hermite); `styczne`: {numer: wektor}; `od`, `do`: ułamki długości.
    `zakret` > 0 zagęszcza punkty tam, gdzie krzywa skręca. Zwraca punkty, styczne i długość."""
    p = A(p, float)
    d = np.gradient(p, axis=0)
    for i, v in (styczne or {}).items():
        d[i] = v
    s = np.linspace(0, 1, 40, endpoint=False)[:, None]
    q = [(2 * s ** 3 - 3 * s ** 2 + 1) * p[i] + (s ** 3 - 2 * s ** 2 + s) * d[i] + (3 * s ** 2 - 2 * s ** 3) * p[i + 1] + (s ** 3 - s ** 2) * d[i + 1] for i in range(len(p) - 1)]
    q = np.concatenate([*q, p[-1:]])
    dl = np.append(0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1)))
    skret = np.append(0, np.cumsum(np.append(0, np.arccos(np.clip((unit(np.diff(q, axis=0))[1:] * unit(np.diff(q, axis=0))[:-1]).sum(1), -1, 1)))))
    m = dl / dl[-1] + zakret * skret / max(skret[-1], 1e-9)
    x = np.interp(np.linspace(np.interp(od * dl[-1], dl, m), np.interp(do * dl[-1], dl, m), n + 1), m, dl)
    out = np.stack([np.interp(x, dl, q[:, k]) for k in range(3)], 1)
    e = 1e-3 * dl[-1]
    t = np.stack([np.interp(np.minimum(x + e, dl[-1]), dl, q[:, k]) - np.interp(np.maximum(x - e, 0), dl, q[:, k]) for k in range(3)], 1)
    return out, unit(t), dl[-1]
