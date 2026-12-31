"""Murale na ściany szczytowe: karp pod prąd (コイ) i żuraw nad dachami."""

from scipy.spatial import cKDTree

from ksztalty import *
from wzorki import *
from duze import TUSZ, mieszaj


def pole_farby(pl, x0, y0, x1, y1, ziarno):
    """Podkład z wałka: krawędź postrzępiona, na dole niedomalowana."""
    g = drzaca(wielokat([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), 1.6, 30, ziarno)
    m = pl.maska(g)
    X, Y = pl.siatka()
    pasma = szum((1, pl.W), 9 * pl.s, ziarno + 1, 2)[0][None, :]
    dol = krok(0, 3, Y - (y0 + 22 * pasma))
    runo = szum(pl.ksztalt, 1.2 * pl.s, ziarno + 2, 2)
    brzeg = 1 - krok(0, 4, pl.glebia(m * dol))
    return m * dol * (1 - krok(0.45, 0.58, runo) * brzeg)


def kreska(pl, m, p, w, kolor=TUSZ):
    pl.poloz(pl.maska(pas(p) if len(p[0]) == 3 else lin(p, w)) * m, kolor)


def fala(pl, m, x, y, r, ile, barwy):
    """Seigaiha: łuki fali jeden w drugim, tuszem."""
    for k in range(ile):
        q = r * (1 - k / ile)
        pl.poloz(pl.maska(Point(x, y).buffer(q)) * m, TUSZ)
        pl.poloz(pl.maska(Point(x, y).buffer(q - 0.9)) * m, barwy[k % len(barwy)])


def pletwa(pl, m, punkty, nasada, barwy, promieni=9):
    """Płetwa: plama z promieniami od nasady i rastrem na końcu."""
    g = plama(punkty)
    pl.poloz(pl.maska(g.buffer(1.7)) * m, TUSZ)
    gm = pl.maska(g) * m
    pl.poloz(gm, barwy[0])
    X, Y = pl.siatka()
    d = np.hypot(X - nasada[0], Y - nasada[1])
    R = max(np.hypot(a - nasada[0], b - nasada[1]) for a, b in punkty)
    pl.poloz(gm * krok(0.35, 0.95, d / R) * 0.9, barwy[1])
    b = np.array(g.exterior.coords)
    daleko = b[np.hypot(b[:, 0] - nasada[0], b[:, 1] - nasada[1]) > R * 0.45]
    pr = [pas([(*nasada, 1.5), (*(np.array(nasada) * 0.4 + q * 0.6 + np.array([1.2, 0])), 1.1), (*q, 0.4)]) for q in daleko[:: max(1, len(daleko) // promieni)]]
    pl.poloz(pl.maska(unary_union(pr)) * gm, TUSZ)


def karp():
    """Karp koi płynie w górę ściany, w łuskach ma obwody. コイ: karp, ale i miłość. Kwadrat: wolne szczyty nad dachami są niskie."""
    pl = Plotno(768, 768, 81, (-160, -160, 160, 160))
    m = pole_farby(pl, -154, -156, 154, 152, 81)
    X, Y = pl.siatka()
    tlo = przejscie(pl, ["#0c1f5c", "#1546a0", "#1f86c4", "#5fd0d6"], -130, 150, 0.12)
    pl.poloz(m, tlo)
    pl.poloz(m * raster_y(pl, -40, 90, 6), "#0f3a8c")
    # Księżyc za głową.
    kol = pl.maska(Point(-10, 64).buffer(78)) * m
    pl.poloz(kol, "#ffe9b0")
    pl.poloz(kol * raster(pl, 50, 10, 95, 5.5), "#ff9d5c")
    # Prąd wody: długie wąskie wstęgi.
    los = np.random.default_rng(5)
    for _ in range(42):
        x, y, l = -160 + 320 * los.random(), -120 + 230 * los.random(), 18 + 34 * los.random()
        kreska(pl, m * (1 - kol), [(x, y, 0.4), (x + 5, y + l / 2, 2.2), (x - 2, y + l, 0.4)], 0, "#a8f0ee" if los.random() < 0.6 else "#0c1f5c")
    # Ciało: kręgosłup od ogona do pyska.
    G = lambda q: (q[0] * 0.92 - 4, 100 + (q[1] - 100) * 0.84)
    os_ = krzywa([G(q) for q in [(38, -112), (52, -84), (40, -50), (4, -24), (-28, 8), (-30, 46), (-8, 80), (14, 106)]], 30)
    n = len(os_)
    t = np.linspace(0, 1, n)
    grub = np.interp(t, [0, 0.12, 0.35, 0.62, 0.8, 0.92, 1], [9, 13, 29, 41, 39, 28, 9])
    grub = nd.gaussian_filter1d(grub, 7)
    cialo = pas([(a, b, w) for (a, b), w in zip(os_, grub)], False)
    nr = lambda q: tuple(os_[int(q * (n - 1))])
    ogn = ("#ff7a3c", "#ffe2b8")
    pletwa(pl, m, [G(q) for q in [(32, -104), (54, -116), (82, -106), (96, -124), (74, -140), (50, -132), (40, -146), (12, -152), (-2, -136), (18, -122)]], G((40, -100)), ogn, 18)
    x, y = nr(0.52)
    pletwa(pl, m, [(x + 10, y + 6), (x + 36, y + 22), (x + 60, y + 16), (x + 54, y - 2), (x + 62, y - 16), (x + 36, y - 22), (x + 16, y - 14)], (x + 10, y - 2), ogn, 13)
    x, y = nr(0.78)
    pletwa(pl, m, [(x - 10, y), (x - 34, y + 14), (x - 62, y + 6), (x - 54, y - 6), (x - 62, y - 22), (x - 34, y - 26), (x - 14, y - 14)], (x - 8, y - 6), ogn, 12)
    pletwa(pl, m, [(x + 16, y - 6), (x + 44, y - 2), (x + 66, y - 20), (x + 54, y - 26), (x + 54, y - 40), (x + 30, y - 34), (x + 14, y - 22)], (x + 14, y - 12), ogn, 11)
    pl.poloz(pl.maska(cialo.buffer(2.1)) * m, TUSZ)
    cm = pl.maska(cialo) * m
    # Współrzędne ciała: u wzdłuż, v w poprzek (-1..1).
    d, i = cKDTree(os_).query(np.stack([X[cm > 0], Y[cm > 0]], 1))
    st = np.gradient(os_, axis=0)
    st /= np.hypot(st[:, 0], st[:, 1])[:, None]
    dl = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(os_, axis=0).T))])
    U, V, S = (np.zeros(pl.ksztalt, np.float32) for _ in range(3))
    wx, wy = X[cm > 0] - os_[i, 0], Y[cm > 0] - os_[i, 1]
    U[cm > 0] = dl[i] + wx * st[i, 0] + wy * st[i, 1]
    S[cm > 0] = np.interp(U[cm > 0], dl, t)
    V[cm > 0] = (wx * -st[i, 1] + wy * st[i, 0]) / (grub[i] / 2)
    plam = krok(0.5, 0.52, szum(pl.ksztalt, 34 * pl.s, 402, 2) + 0.05)
    skora = mieszaj(np.broadcast_to(barwa("#fff6e6"), (*pl.ksztalt, 3)), przejscie(pl, ["#e8242f", "#ff5a2a", "#ff8a2a"], -100, 110, 0.1), plam)
    skora = mieszaj(skora, "#2b1c4e", krok(0.6, 0.98, V) * raster_y(pl, 900, -900, 3.4) * 0.9 + krok(0.78, 0.8, V) * 0.35)
    pl.poloz(cm, skora)
    # Łuski: rzędy przesunięte o pół, tuszem; co któraś to pole lutownicze.
    a, b = U / 8.6, V * 2.6
    rz = np.floor(a)
    bb = b + 0.5 * (rz % 2)
    fa, fb = a - rz, bb - np.round(bb)
    luk = np.abs(np.hypot((fa - 0.05) * 0.95, fb) - 0.5)
    lusk = krok(0.085, 0.045, luk) * (fa > 0.05) * krok(0.86, 0.80, S) * krok(0.03, 0.06, S)
    pl.poloz(cm * lusk, TUSZ)
    los2 = np.random.default_rng(8).random((64, 9))
    wyb = los2[np.clip(rz, 0, 63).astype(int), np.clip(np.round(bb) + 4, 0, 8).astype(int)] > 0.8
    kr = np.hypot((fa - 0.3) * 0.95, fb)
    pl.poloz(cm * wyb * krok(0.2, 0.15, kr) * krok(0.86, 0.80, S), "#39f0dc")
    pl.poloz(cm * wyb * krok(0.09, 0.05, kr) * krok(0.86, 0.80, S), TUSZ)
    # Głowa: pokrywa skrzelowa, oko z przesłoną, wąsy, nit.
    skrz = krok(0.012, 0.006, np.abs(S - 0.815 - 0.03 * V * V))
    pl.poloz(cm * skrz, TUSZ)
    hx, hy = os_[int(0.9 * n)]
    kat = np.degrees(np.arctan2(st[int(0.9 * n), 1], st[int(0.9 * n), 0]))
    O = lambda q, dx, dy: prz(rot(prz(q, dx, dy), kat, origin=(0, 0)), hx, hy)
    for dy in (9.5, -9.5):
        pl.poloz(pl.maska(O(Point(0, 0).buffer(6), 4, dy)) * m, TUSZ)
        pl.poloz(pl.maska(O(Point(0, 0).buffer(4.6), 4, dy)) * m, "#ffd83a")
        pl.poloz(pl.maska(O(wielokat([(2.6 * np.cos(k), 2.6 * np.sin(k)) for k in np.linspace(0, 6.283, 7)[:-1]]), 4, dy)) * m, TUSZ)
        pl.poloz(pl.maska(O(Point(0, 0).buffer(1.1), 2.6, dy + 1.8)) * m, "#ffffff")
    for sg in (1, -1):
        pl.poloz(pl.maska(O(pas([(16, 5 * sg, 3), (26, 12 * sg, 2.4), (24, 22 * sg, 1.8), (32, 27 * sg, 1)]), 0, 0)) * m, TUSZ)
    pl.poloz(pl.maska(O(pas([(20, -4, 2.2), (24, 0, 2.6), (20, 4, 2.2)]), 0, 0)) * m, TUSZ)
    # Fale przy ziemi, przed ogonem.
    for rz_, (y, r) in enumerate([(-138, 19), (-149, 19), (-160, 19)]):
        for k in range(-5, 6):
            x = k * 36 + (18 if rz_ % 2 else 0)
            fala(pl, m, x, y, r, 5, ["#eafcff", "#1546a0", "#5fd0d6", "#1546a0", "#eafcff"])
    pl.kropki([(64, -116), (-60, -112), (-20, -116), (84, -112), (-120, -114), (128, -110)], "#eafcff", 1.5, 10, 16)
    # コイ przy krawędzi, pionowo, jak podpis.
    ko = unary_union([lin([(0, 76), (66, 76)], 15, "ostre"), lin([(62, 83), (62, 6)], 15, "ostre"), lin([(-6, 12), (70, 12)], 15, "ostre")])
    ii = unary_union([pas([(62, 98, 14), (38, 66, 14), (0, 42, 7)]), lin([(38, 66), (38, -6)], 14, "ostre")])
    pod = unary_union([prz(ska(ko, 0.42, 0.42, origin=(0, 0)), 113, 100), prz(ska(ii, 0.42, 0.42, origin=(0, 0)), 113, 52)])
    pl.poloz(pl.maska(wielokat([(103, 43), (149, 44), (148, 142), (104, 141)])) * m, "#e2304c")
    pl.poloz(pl.maska(pod) * m, "#fff6e6")
    pl.zacieki(m, "#0c1f5c", 9, 14, 1.3, (Y < -138).astype(np.float32))
    return pl


def dachy(pl, m, y0, kolor, okna, ziarno, wys, pol=110.0):
    """Kamienice z trójkątnymi szczytami i masztami, okna świecą."""
    los = np.random.default_rng(ziarno)
    x, g, ok = -pol, [], []
    while x < pol - 5:
        w, h = 20 + 16 * los.random(), wys * (0.6 + 0.5 * los.random())
        t = los.random()
        sz = 12 + 10 * los.random()
        dach = [(x + w, y0 + h), (x + w / 2, y0 + h + sz), (x, y0 + h)] if t < 0.55 else [(x + w, y0 + h), (x + w - 3, y0 + h + sz * 0.6), (x + 3, y0 + h + sz * 0.6), (x, y0 + h)]
        g.append(wielokat([(x, y0 - 90), (x + w, y0 - 90), *dach]))
        g.append(wielokat([(x + w * 0.7, y0 + h), (x + w * 0.7 + 4, y0 + h), (x + w * 0.7 + 4, y0 + h + sz), (x + w * 0.7, y0 + h + sz)]))
        if los.random() < 0.5:
            g.append(lin([(x + w * 0.3, y0 + h), (x + w * 0.3, y0 + h + 30)], 1.2))
            for d in (0, 5, 10):
                g.append(lin([(x + w * 0.3 - 7 + d * 0.3, y0 + h + 29 - d), (x + w * 0.3 + 3, y0 + h + 31 - d)], 0.9))
        for a in np.arange(x + 4, x + w - 5, 7.5):
            for b in np.arange(y0 + h - 12, y0 - 70, -12):
                if los.random() < 0.42:
                    ok.append(wielokat([(a, b), (a + 3.8, b), (a + 3.8, b + 6.5), (a, b + 6.5)]))
        x += w
    u = drzaca(unary_union(g), 0.4, 20, ziarno)
    pl.poloz(pl.maska(u.buffer(1.3)) * m, TUSZ)
    pl.poloz(pl.maska(u) * m, kolor)
    pl.poloz(pl.maska(unary_union(ok)) * m, okna)


def zuraw_mural():
    """Żuraw nad dachami, w stawach ma łożyska. Słońce z rastra. Szeroki: szczyty w mieście są niskie, a mural bierze ich większość."""
    pl = Plotno(1280, 1024, 82, (-200, -160, 200, 160))
    m = pole_farby(pl, -192, -156, 192, 152, 91)
    pl.poloz(m, przejscie(pl, ["#5a1f7a", "#c2306f", "#ff6a4a", "#ffb35c", "#ffe3a8"], -120, 150, 0.1))
    X, Y = pl.siatka()
    sl = pl.maska(Point(14, 34).buffer(62)) * m
    pl.poloz(sl, "#fff4d6")
    pl.poloz(sl * raster_y(pl, -34, 40, 6), "#ff5a5a")
    # Chmury jak w drzeworycie: płaskie jęzory z tuszem.
    for x, y, s in ((-66, 118, 1.0), (62, 128, 0.8), (-70, 0, 0.9), (78, -26, 0.9), (-150, 62, 1.1), (142, 74, 1.2), (150, -8, 0.8), (-146, -40, 0.8), (-160, 132, 0.7), (166, 134, 0.7)):
        c = unary_union([pas([(x - 34 * s, y, 6), (x, y + 1, 12 * s), (x + 34 * s, y, 6)]), pas([(x - 14 * s, y + 7, 5), (x + 8 * s, y + 9, 11 * s), (x + 24 * s, y + 7, 4)]), pas([(x - 10 * s, y - 7, 3), (x + 6 * s, y - 7, 7 * s), (x + 40 * s, y - 7, 3)])])
        pl.poloz(pl.maska(c.buffer(1.4)) * m, TUSZ)
        pl.poloz(pl.maska(c) * m, "#ffd9c2")
    dachy(pl, m, -96, "#4b2a80", "#ff8a5c", 5, 34, 215.0)
    dachy(pl, m, -128, "#241650", "#ffe07a", 9, 34, 215.0)
    z = zuraw()
    T = lambda g: prz(rot(ska(g, 0.82, 0.82, origin=(0, 0)), 22, origin=(0, 0)), -20, 20)
    z = {k: T(v) for k, v in z.items()}
    pl.poloz(pl.maska(z["nogi"].buffer(1.3)) * m, TUSZ)
    pl.poloz(pl.maska(z["nogi"]) * m, "#ff7a3c")

    def pioro(nazwa, nasada, ile, czarne, kolor="#fffaf0", cien="#b9c7ea"):
        g = z[nazwa]
        nas = np.array(T(Point(*nasada)).coords[0])
        pl.poloz(pl.maska(g.buffer(1.8)) * m, TUSZ)
        gm = pl.maska(g) * m
        pl.poloz(gm, kolor)
        d = np.hypot(X - nas[0], Y - nas[1])
        b = np.array(g.exterior.coords)
        R = np.hypot(*(b - nas).T).max()
        pl.poloz(gm * krok(0.3, 0.36, d / R) * krok(0.62, 0.56, d / R) * raster_y(pl, -400, 400, 3.8), cien)
        pl.poloz(gm * krok(czarne, czarne + 0.02, d / R + 0.05 * np.sin(np.arctan2(Y - nas[1], X - nas[0]) * 24)), "#2a1c56")
        dal = b[np.hypot(*(b - nas).T) > 0.5 * R]
        pr = [pas([(*(nas * 0.72 + q * 0.28), 0.5), (*(nas * 0.4 + q * 0.6 + np.array([1.6, -1.2])), 1.5), (*q, 0.5)]) for q in dal[:: max(1, len(dal) // ile)]]
        pl.poloz(pl.maska(unary_union(pr)) * gm, TUSZ)
        pr2 = [pas([(*(nas * 0.75 + q * 0.25), 0.4), (*(nas * 0.6 + q * 0.4), 1.2)]) for q in dal[2 :: max(1, len(dal) // ile)]]
        pl.poloz(pl.maska(unary_union(pr2)) * gm, TUSZ)

    pioro("s2", (12, 4), 12, 0.72)
    pioro("ogon", (-26, -8), 6, 0.62)
    for k in ("tulow", "szyja", "glowa"):
        pl.poloz(pl.maska(z[k].buffer(1.8)) * m, TUSZ)
    pl.poloz(pl.maska(unary_union([z["tulow"], z["szyja"], z["glowa"]])) * m, "#fffaf0")
    pl.poloz(pl.maska(T(pas([(52, -14, 5), (74, -11, 5), (92, 6, 5), (104, 11, 5)]))) * pl.maska(unary_union([z["szyja"], z["glowa"]])) * m, "#2a1c56")
    pl.poloz(pl.maska(z["dziob"].buffer(1.2)) * m, TUSZ)
    pl.poloz(pl.maska(z["dziob"]) * m, "#ffd83a")
    pl.poloz(pl.maska(T(plama([(101, 19), (108, 23), (117, 19), (110, 16)]))) * m, "#e8242f")
    pl.poloz(pl.maska(T(Point(111, 14.5).buffer(1.7))) * m, TUSZ)
    pioro("s1", (-10, 8), 15, 0.72)
    # Łożyska w barku i na nogach.
    for x, y, r in ((-6, 6, 6.5), (-70, -27, 3), (-68, -32, 3)):
        c = T(Point(x, y))
        for q, k in ((r + 1.5, TUSZ), (r, "#39f0dc"), (r * 0.62, TUSZ), (r * 0.3, "#fffaf0")):
            pl.poloz(pl.maska(c.buffer(q)) * m, k)
    pl.zacieki(m, "#241650", 9, 14, 1.3, (Y < -138).astype(np.float32))
    return pl


WZORY = {"karp": karp, "zuraw": zuraw_mural}
