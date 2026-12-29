"""Worek plecaka, jego fałdy, dno i ściana od pleców, oraz bryły wspólne wszystkim częściom (płat, wałek, pas, sprzączka).

Układ pleców: x w poprzek, y w górę od osi barków, h od płaszczyzny pleców w tył. Każda część pyta worek o położenie
(`Kadlub.tyl`), więc kieszenie, paski i klapa leżą na nim w każdym rozmiarze.
"""
import numpy as np

from bryly import unit

A = np.asarray


def st(b):
    return 3 if b.g > .5 else 2 if b.g > .3 else 1 if b.g > .1 else 0


def gladko(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


# Światło krawędziowe gry zapala się, gdy normalna jest o ponad 70 stopni od patrzącego: bok odwrócony w tył świecił od przodu cały, a zwykła normalna
# rogu dawała siny pas od tyłu. Dlatego ściana boczna patrzy prosto w bok (`SCIANA`), jest lekko podcięta ku plecom, więc od tyłu jej nie widać,
# a róg za nią od razu odwraca się w tył (`BOK`: kąt ściany -> kąt normalnej, 0 bok, 90 tył).
SCIANA = -3.
BOK = A([[0, 14.], [12, 25.], [28, 38.], [45, 52.], [90, 90.]])


def z_boku(beta):
    """Normalna w poziomie dla kąta ściany `beta` w stopniach (0 bok, 90 tył): kąt, na jaki się ją odwraca."""
    return np.interp(beta, BOK[:, 0], BOK[:, 1])


def w_tyl(v, ile=.62):
    """Normalna, której składowa w tył ma co najmniej `ile` (liczba albo wartość na punkt)."""
    v = unit(v)
    z = np.maximum(v[:, 2], ile)
    xy = v[:, :2] / (np.linalg.norm(v[:, :2], axis=1, keepdims=True) + 1e-9)
    return np.column_stack([xy * np.sqrt(1 - z * z)[:, None], z])


class Kadlub:
    """Bryła worka: przód z pomiaru pleców, szeroki dół, wąska góra, pełne dno, fałdy od ściągniętej góry w dół."""

    def __init__(self, G, p):
        self.G, self.p = G, p
        self.y0, self.y1, self.H = p['dol'], p['dol'] + p['wysokosc'], p['wysokosc']
        y = np.linspace(self.y0, self.y1, 24)
        x = np.linspace(-1, 1, 7) * p['styk_szer'] / 2
        s = np.stack([G.powierzchnia(np.full(len(y), v), y) for v in x]).max(0) - G.z
        g = np.array([max(s[i] + (s[j] - s[i]) * (k - i) / (j - i) if j > i else s[k] for i in range(k + 1) for j in range(k, len(y))) for k in range(len(y))])
        s = np.convolve(np.pad(s, 2, 'edge'), np.ones(5) / 5, 'valid')
        self.y, self.f = y, np.maximum(g - p['wypelnienie'] * np.maximum(g - s, 0), s) + p['luz']
        # Tył worka idzie za prostą plecaka, a nie za każdym wgłębieniem pleców.
        k = np.polyfit(y, self.f, 2)
        self.f_gladki = np.polyval(k, y)

    def przod(self, y):
        return np.interp(y, self.y, self.f)

    def t(self, y):
        return np.clip((A(y, float) - self.y0) / self.H, 0, 1)

    def pol(self, y):
        """Połowa szerokości: najszerszy tuż nad dnem, u góry `gora` szerokości dołu."""
        t = self.t(y)
        return self.p['szerokosc'] / 2 * (1 - (1 - self.p['gora']) * np.clip((t - .12) / .88, 0, 1) ** 1.15)

    def glebokosc(self, y):
        t = self.t(y)
        return self.p['glebokosc'] * (1 - (1 - self.p['glebokosc_gory']) * np.clip((t - .10) / .90, 0, 1) ** self.p['glebokosc_wykladnik'])

    def tyl0(self, y):
        """Tył na środku, bez fałd."""
        return np.interp(y, self.y, self.f_gladki) + self.glebokosc(y)

    def polowa_boku(self, y):
        f = self.przod(y)
        return f + self.p['bok'] * (self.tyl0(y) - f)

    def tyl(self, x, y, na=0., szerzej=0.):
        """Tył w punkcie (x, y): przekrój to nadelipsa, więc boki zaokrąglają się bez krawędzi."""
        a, m = self.pol(y) + szerzej, self.polowa_boku(y)
        n = self.p['nadelipsa']
        return m + (self.tyl0(y) + na - m) * (1 - np.clip(np.abs(x) / a, 0, 1) ** n) ** (1 / n)

    def falda(self, q, y):
        """Głębokość doliny fałdy (m) w miejscu q (0 środek, 1 bok) na wysokości y; ku dołowi fałdy gasną."""
        return self.p['falda'] * gladko((self.t(y) - self.p['falda_od']) / (self.p['falda_do'] - self.p['falda_od'])) * (.5 + .5 * np.cos(2 * np.pi * (q - self.p['faldy'][0]) / (self.p['faldy'][1] - self.p['faldy'][0])))

    def punkt(self, x, y, h):
        return self.G.punkt(x, y, h)

    def normalna(self, q, sciana=None):
        """Normalna gładkiego worka w punktach q i to, jak nisko leżą (0 nad łukiem dna, 1 na spodzie). Tył i spód patrzą wyraźnie w tył, bok
        prawie prosto w bok (`BOK`): światło krawędziowe gry nie kładzie wtedy sinego pasa od tyłu ani nie bieli boku od przodu."""
        p, n = self.p, self.p['nadelipsa']
        x, y, h = q[:, 0], q[:, 1] - self.G.bark[1], q[:, 2] - self.G.z
        yy = np.clip(y, self.y0 + .002, self.y1)
        a, m, t = self.pol(yy), self.polowa_boku(yy), self.tyl0(yy)
        nx = np.sign(x) * np.abs(x / a) ** (n - 1) / a
        nz = np.clip((h - m) / (t - m), 0, 2) ** (n - 1) / (t - m) + 1e-6
        s = (self.tyl0(np.clip(yy - .01, self.y0, None)) - self.tyl0(np.clip(yy + .01, None, self.y1))) / .02
        beta = np.degrees(np.arctan2(nz, np.abs(nx) + 1e-9))
        self.kat = beta
        k = np.radians(z_boku(beta) if sciana is None else np.where(sciana, SCIANA, z_boku(beta)))
        tyl = np.clip(beta / 25, 0, 1)  # 0 na ścianie bocznej, 1 na tyle
        nz = np.sin(k)
        v = unit(np.stack([np.sign(x) * np.cos(k), nz * s, nz], 1))
        d = np.clip((self.y0 + p['luk_dolu'] - y) / p['luk_dolu'], 0, 1) ** 1.6
        g = np.clip((y - self.y1 + p['luk_gory']) / p['luk_gory'], 0, 1) ** 1.6
        v = v * (1 - .55 * np.maximum(d, g))[:, None] + np.stack([0 * d, .85 * (g - d) * (.3 + .7 * tyl), 0 * d], 1)
        return w_tyl(v, .10 + .52 * tyl if sciana is None else np.where(sciana, -.1, .10 + .52 * tyl)), d, h < m

    def wzor(self, maks):
        return lambda q: (self.normalna(q)[0], maks)

    def wzor_paska(self, x, szer, ile=.45):
        """Pas skóry lekko zaokrąglony w poprzek: z boku jego wierzch nie świeci całą szerokością."""
        return lambda q: (unit(self.normalna(q)[0] + np.outer(np.clip((q[:, 0] - x) / (szer / 2), -1, 1), [ile, 0, 0])), 16.)


def plat(b, v, role, srodek):
    """Otwarty płat z siatki punktów v (rzędy, kolumny, 3), odwrócony od punktu `srodek`; `role`: nazwa albo funkcja(rząd, kolumna)."""
    n, k = v.shape[:2]
    f = [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(n - 1) for j in range(k - 1)]
    r = [role(i, j) if callable(role) else role for i in range(n - 1) for j in range(k - 1)]
    q = v.reshape(-1, 3)
    x = q[A(f)]
    s = np.einsum('nc,nc->', np.cross(x[:, 2] - x[:, 0], x[:, 3] - x[:, 1]), x.mean(1) - srodek)
    b.m.bryla(q, f, r, bool(s < 0))


def rura(b, x, r, n, rola, nor=None, konce=(False, False), otwarta=False):
    """Wałek o promieniu r (liczba albo lista) wzdłuż punktów x; pierwszy bok przekroju patrzy wzdłuż `nor`."""
    s = unit(np.gradient(x, axis=0))
    nor = np.tile([0, 0, 1.], (len(x), 1)) if nor is None else nor
    nor = unit(nor - s * (nor * s).sum(1, keepdims=True))
    bok = np.cross(s, nor)
    k = (np.arange(n) + .5) * 2 * np.pi / n
    r = np.broadcast_to(r, len(x))
    v = np.stack([x + r[:, None] * (np.cos(a) * nor + np.sin(a) * bok) for a in k], 1)
    b.m.przekroje(v, rola, konce, otwarte=otwarta)


def zwezony(x, r, na=.012):
    """Promień wałka wzdłuż x: na ostatnich `na` metrach schodzi do zera, więc koniec nie sterczy."""
    d = np.append(0, np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1)))
    return r * np.clip(np.minimum(d, d[-1] - d) / na, .08, 1)


def wzdluz(b, x, panel, dl, boki=None):
    """Rola taśmy z rysunkiem: na każdy odcinek toru przypada tyle panelu, ile ma długości (panel to `dl` metrów)."""
    d = np.linalg.norm(np.diff(x, axis=0), axis=1)
    ile = np.clip(np.round(d / dl * 10) / 10, .1, 1.)  # co dziesiątą panelu mieści się całkowita liczba ściegów
    at, pal = b.m.atlas, b.m.paleta

    def rola(i, j):
        v = (0, 1, 1, 0) if boki is None else boki(j)
        return at.uv(panel, pal, (0, 0, ile[i], ile[i]), v)
    return rola


def tasma(b, x, nor, w, grub, brzeg='brzeg', panel='pasek', okragly=0., poprzek=(1., 0, 0), bez_spodu=True):
    """Pas skóry o torze x, szerokości w i grubości wzdłuż `nor`; `okragly`: na tylu metrach od końca zwęża się w łuk."""
    s = unit(np.gradient(x, axis=0))
    bok = np.tile(poprzek, (len(x), 1))
    n = unit(nor - s * (nor * s).sum(1, keepdims=True))
    od = np.append(np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1)[::-1])[::-1], 0.)
    k = np.ones(len(x)) if not okragly else np.sqrt(np.clip(1 - (1 - np.clip(od / okragly, 0, 1)) ** 2, .10, 1))
    r = np.stack([x + bok * (a * w / 2 * k)[:, None] + n * h * grub / 2 for a, h in ((-1, 1), (1, 1), (1, -1), (-1, -1))], 1)
    gora = wzdluz(b, x, panel, .080)
    b.m.przekroje(r, lambda i, j: gora(i, 0) if j == 0 else None if j == 2 and bez_spodu else brzeg, (brzeg, brzeg))


def ramka(b, o, e1, e2, n, w, h, g, rola='metal', plaski=False):
    """Sprzączka: ramka z pręta o grubości g i trzpień; `plaski`: trzpień to sama ścianka."""
    rogi = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    e1, e2, n = (unit(A(v, float)) for v in (e1, e2, n))
    v = [[o + e1 * a * (w / 2 + d) + e2 * c * (h / 2 + d) + n * z for d, z in ((g / 2, -g / 2), (g / 2, g / 2), (-g / 2, g / 2), (-g / 2, -g / 2))] for a, c in rogi]
    b.m.pierscien(v, ['metal-ciemny', rola, 'metal-ciemny', None])
    if plaski:
        c = o + n * g * .75 - e2 * h * .06
        b.m.bryla([c + e1 * x * g * .4 + e2 * y * h * .52 for x, y in rogi], [(0, 1, 2, 3)], rola, bool(np.cross(e1, e2) @ n < 0))
        return
    b.m.klocek(o + n * g * .35 - e2 * h * .06, e1, e2, n, (g * .8, h * 1.05, g * .8), rola)


def korpus(b, p):
    K = b.kadlub = Kadlub(b.G, p)
    s = st(b)
    r, dno = p['luk_dolu'], p['luk_dna']
    # (wysokość, o ile węższy, o ile płytszy)
    kat = np.radians({3: [0, 30, 60, 90], 2: [0, 45, 90], 1: [20, 90], 0: [25]}[s])
    dol = [(K.y0 + r * (1 - np.sin(a)), dno * (1 - np.cos(a)), r * .9 * (1 - np.cos(a))) for a in kat[::-1]]
    lg = p['luk_gory']
    gora = {3: [(K.y1 - lg, 0., 0.), (K.y1 - lg * .3, lg * .32, lg * .32), (K.y1, lg, lg)], 2: [(K.y1 - lg, 0., 0.), (K.y1 - .004, lg * .8, lg * .8)], 1: [(K.y1 - lg * .4, lg * .25, lg * .25)], 0: [(K.y1 - lg * .3, lg * .2, lg * .2)]}[s]
    sr = K.y0 + K.H * A({3: [.27, .40, .52, .66], 2: [.36, .58], 1: [.30, .50, .72], 0: []}[s])
    rz = dol + [(y, 0., 0.) for y in sr] + gora
    f0, okres = K.p['faldy']
    okres -= f0
    # Kolumny połowy obwodu: grzbiety i doliny fałd, potem bok i przedni róg.
    n = p['nadelipsa']
    kol = {3: np.arange(0, 4) * okres * .5 + f0, 2: A([.12, .42]), 1: A([.30]), 0: A([])}[s]
    if s == 3:
        # Same doliny i grzbiety, za to aż po bok: fałdy widać wtedy także skosem i z boku.
        kol = np.append(f0 + np.arange(8) * okres * .5, [.87, 1.])
    elif s == 2:
        kol = A([f0 * 1., f0 + okres * .5, f0 + okres, f0 + 1.5 * okres, f0 + 2 * okres, .72, 1.])
    elif s == 1:
        kol = A([.45, .80])
    else:
        kol = A([.62])
    srodek = s == 3
    q = np.concatenate([-kol[::-1], [0.] if srodek else [], kol])
    v, prz = [], []
    for y, wez, plyc in rz:
        yy = float(np.clip(y, K.y0 + .002, K.y1))
        a, m, t = K.pol(yy) - wez, K.polowa_boku(yy), K.tyl0(yy) - plyc
        fi = np.abs(q) * np.pi / 2
        x = a * np.sin(fi) ** (2 / n) if s else a * .97 * np.ones_like(fi)
        c = np.cos(fi).clip(0) ** (2 / n) if s else np.full(len(fi), .82 if s == 0 else 1.)
        fl = K.falda(np.abs(q), yy) * (s > 1) * (.62 if s == 2 else 1.)
        h = m + (t - m) * c - fl * np.where(np.abs(q) < .75, 1, .5)
        x = np.sign(q) * (x - fl * np.abs(q) * .5)
        x[np.abs(q) == 1] *= 1 - p['podciecie']  # przednia krawędź boku jest węższa niż tył
        fr = float(K.przod(yy)) + plyc * .35
        rp = min(p['rog_przodu'], a * .5)
        # Przód: róg nie wchodzi w ubranie, bo pyta je o własne miejsce, a nie tylko o środek pleców.
        xp = A([a * (1 - p['podciecie']), a - rp]) if s > 1 else A([a * .93])
        hp = A([fr + rp * .55, fr]) if s > 1 else A([fr + .006])
        cialo = b.G.powierzchnia(xp * b.G.szer, np.full(len(xp), yy)) - b.G.z
        hp = np.maximum(hp, np.minimum(cialo + p['luz_rogu'], m))
        # Środek ściany od pleców wchodzi w rowek kręgosłupa: klin światła jest tam, gdzie worek go omija.
        srod = np.zeros((0, 2))
        if s > 1:
            c0, cm = b.G.powierzchnia(A([0., (a - rp) / 2 * b.G.szer]), np.full(2, yy)) - b.G.z
            srod = [[0., np.clip(max(c0 + p['luz'], 2 * cm - hp[1] - .001), fr - .012, fr + .004)]]
        v.append(np.concatenate([np.stack([-xp, hp], 1)[::-1], np.stack([x, h], 1), np.stack([xp, hp], 1), srod]))
        prz.append(y)
    v = A(v)
    k, np_, tylne = v.shape[1], 2 if s > 1 else 1, 2 if s > 1 else 1
    bok = [.82, .98][-np_:]
    u = np.concatenate([bok[::-1], np.interp(np.abs(q), [0, .65, 1], [0, .533, .78]), bok, [.98]])
    W = np.stack([K.punkt(r_[:, 0], y, r_[:, 1]) for r_, y in zip(v, prz)])
    wys = [(K.y1 - y) / K.H for y in prz]
    gorny = lambda i: s < 2 and i == len(prz) - 2

    def rola(i, j):
        if j >= k - tylne:
            return 'tyl'
        if s < 2:
            return 'sr-plecionka' if gorny(i) else 'sr-worek'
        return b.m.atlas.uv('worek', b.m.paleta, (u[j], u[j + 1], u[j + 1], u[j]), [np.interp(wys[z], [0, .30, 1], [0, .0, 1]) for z in (i, i, i + 1, i + 1)])
    def wzor(q):
        K.normalna(q)
        sciana = np.repeat((K.kat.reshape(-1, 3) < 3).any(1), 3) if s > 1 else None  # trójkąt ściany bocznej ma róg na jej przedniej krawędzi
        n, d, przod = K.normalna(q, sciana)
        # Ku bokom fałdy odchylają normalną coraz mniej: na samym boku ich grzbiet łapałby światło krawędziowe i dawał jasną nitkę.
        return n, np.where(przod | (d > .5), 6., 5 + 21 * np.clip((n[:, 2] - .80) / .15, 0, 1))
    b.m.wzor = wzor
    b.m.przekroje(W, rola, ('spod', 'worek-cien' if s > 1 else 'sr-plecionka'))
    b.belki['korpus-gora'] = lambda x: b.G.punkt(x, p['szelki_gora'], K.przod(p['szelki_gora']) + p['szelki_wglab'])
    b.belki['korpus-dol'] = lambda x: b.G.punkt(x, p['szelki_dol'], K.przod(p['szelki_dol']) + p['szelki_wglab_dol'])
    if s == 3:  # lamówka dna: wałek dookoła tyłu i boków
        y = K.y0 + r * .42
        # Punkty tam, gdzie kolumny worka, i 1,5 mm nad nim: inaczej wałek na przemian tonie w worku i z niego wychodzi.
        t = kol[[0, 2, 4, 5, 6, 7, 8, 9]]
        t = np.concatenate([-t[::-1], t])
        fi = np.abs(t) * np.pi / 2
        nad = .0015
        a, m, tt = K.pol(y) - dno * .215 + nad, K.polowa_boku(y), K.tyl0(y) - r * .9 * .18 + nad
        px, ph = np.sign(t) * a * np.sin(fi) ** (2 / n) * np.where(np.abs(t) == 1, 1 - p['podciecie'], 1), m + (tt - m) * np.cos(fi).clip(0) ** (2 / n)
        fr, rp = float(K.przod(y)) + r * .06, p['rog_przodu']
        # Przedni róg na trzech punktach, tak jak idzie ściana worka; prosty skok dawał ząb w obrysie.
        sx, sh = -a * p['podciecie'] + A([-rp * .55, -rp * .18, -nad * .5]), A([fr + rp * .16, fr + rp * .34, fr + rp * .60])
        sh = np.minimum(sh, m - .004)
        px, ph = np.concatenate([-(a + sx), px, (a + sx)[::-1]]), np.concatenate([sh, ph, sh[::-1]])
        x = K.punkt(px, y, ph)
        nor = unit(x - K.punkt(0, y, m))
        b.m.wzor = lambda q: (K.normalna(np.column_stack([q[:, 0], np.full(len(q), b.G.bark[1] + K.y0 + r * 1.2), q[:, 2]]))[0], 8.)
        rura(b, x, zwezony(x, p['lamowka_dna'], .14), 4, wzdluz(b, x, 'lamowka', .080, lambda j: (0, .5, .5, 0) if j % 2 == 0 else (.5, 1, 1, .5)), nor)


class WagaPlecow:
    """Wagi plecaka zależą tylko od wysokości: miękki worek pochyla się w pasie i na barkach tak jak plecy, a jego przekrój się nie skręca."""

    def __init__(self, G, dol, gora, miekkosc):
        self.G, self.y = G, np.linspace(dol, gora, 25)
        w = G.waga(G.punkt(np.zeros(25), self.y, np.zeros(25)))
        self.kosci = [k for k in ('J_Bip_C_Hips', 'J_Bip_C_Spine', 'J_Bip_C_Chest', 'J_Bip_C_UpperChest') if any(k in r for r in w)]
        t = A([[r.get(k, 0.) for k in self.kosci] for r in w]) + 1e-9
        t /= t.sum(1, keepdims=True)
        j = np.exp(-.5 * ((self.y[:, None] - self.y) / .035) ** 2)
        t = j / j.sum(1, keepdims=True) @ t
        self.t = miekkosc * t + (1 - miekkosc) * t.mean(0)

    def __call__(self, q):
        y = np.clip(A(q)[:, 1] - self.G.bark[1], self.y[0], self.y[-1])
        w = np.stack([np.interp(y, self.y, self.t[:, i]) for i in range(len(self.kosci))], 1)
        return [{k: float(v) for k, v in zip(self.kosci, r) if v > .002} for r in w]
