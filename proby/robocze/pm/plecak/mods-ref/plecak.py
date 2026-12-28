"""Plecak, wersja 2: miękki worek ściągnięty sznurkiem, klapa z plecionki z lamówką, dwie kieszenie i paski ze sprzączkami.

Układ gniazda `lopatka` jak w wersji 1: x w poprzek, y w górę od osi barków, h od płaszczyzny pleców w tył. Dopasowanie do pleców i wagi też z wersji 1.
Każda część pyta worek o położenie (`Kadlub.tyl`), więc kieszenie, paski i klapa leżą na nim w każdym rozmiarze.
"""
import numpy as np

from bryly import unit
from gniazda import promien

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


class Klapa:
    """Płat od pleców przez wierzch na tył; kolumny idą wzdłuż ciała plecaka, a ich końce leżą na jednym łuku."""

    def __init__(self, K, p):
        self.K, self.p = K, p
        self.fi = np.radians(p['obejmuje'])
        self.gora = K.y1 + p['nad']
        self.najnizej = K.y1 - p['zasieg'] * K.H
        n = K.p['nadelipsa']
        self.sx, self.sc = np.sin(self.fi) ** (2 / n), np.cos(self.fi) ** (2 / n)

    def kolumna(self, u):
        """(udział szerokości, udział głębokości) dla u od -1 do 1."""
        n = self.K.p['nadelipsa']
        f = np.abs(u) * self.fi
        return np.sign(u) * np.sin(f) ** (2 / n) / self.sx, np.cos(f) ** (2 / n)

    def pol(self, y):
        return self.K.pol(np.clip(y, self.najnizej - .02, self.K.y1 - .02)) + self.p['wystaje']

    def brzeg(self, w):
        """Dolny brzeg w miejscu w (udział szerokości): spłaszczone półkole."""
        e = self.p['luk_wykladnik']
        return self.najnizej + self.p['luk'] * (1 - (1 - np.clip(np.abs(w), 0, 1) ** e) ** (1 / e))

    def powierzchnia(self, u, y):
        """Punkt płata (x, h) na tyle klapy."""
        w, c = self.kolumna(u)
        m = self.K.polowa_boku(y)
        return w * self.pol(y), m + (self.K.tyl0(y) + self.p['grubosc'] - m) * c

    def h(self, x, y):
        """Wierzch klapy nad punktem (x, y)."""
        n = self.K.p['nadelipsa']
        w = np.clip(np.abs(x) / self.pol(y), 0, 1) * self.sx
        m = self.K.polowa_boku(y)
        return m + (self.K.tyl0(y) + self.p['grubosc'] - m) * (1 - w ** n) ** (1 / n)

    def tor(self, u, w_dol, luk):
        """Punkty jednej kolumny od karku do brzegu: (x, y, h) i droga."""
        p, K = self.p, self.K
        w, c = self.kolumna(u)
        opad = p['opad_boku'] * (1 - c)
        yt, r = self.gora - opad, p['luk_gory']
        x, ht = self.powierzchnia(u, yt - r)
        hs = K.przod(K.y1) + p['od_plecow'] + p['cofniecie_boku'] * (1 - c)
        x0 = x * (1 - p['rog_gory'] * np.abs(u) ** 3)  # górny róg cofnięty: prosty sterczał obok szelki
        out = [(x0, yt - .004 * (1 - np.abs(u) ** 3), hs + .004 * np.abs(u) ** 3), (x * .25 + x0 * .75, yt, max(ht - r, hs + .006))]
        for a in np.radians(luk):
            out.append((x, yt - r * (1 - np.cos(a)), ht - r * (1 - np.sin(a))))
        yb = min(float(self.brzeg(w)), yt - r - .004)
        for t in w_dol:
            y = yt - r + (yb - yt + r) * t
            x1, h1 = self.powierzchnia(u, y)
            out.append((x1, y, h1))
        q = A(out, float)
        return q


def klapa(b, p):
    s, K = st(b), b.kadlub
    Q = b.klapa = Klapa(K, p)
    if s < 1:
        return
    kol = {3: np.sin(np.linspace(-1, 1, 15) * np.pi / 2 * .92) / np.sin(np.pi / 2 * .92), 2: np.linspace(-1, 1, 8), 1: np.linspace(-1, 1, 4)}[s]
    w_dol = {3: [.30, .55, .78, 1.], 2: [.5, 1.], 1: [1.]}[s]
    luk = {3: [30, 62, 90], 2: [45, 90], 1: [60]}[s]
    v = np.stack([Q.tor(u, w_dol, luk) for u in kol], 1)
    P = K.punkt(v[..., 0], v[..., 1], v[..., 2])
    srodek = K.punkt(0, (K.y0 + K.y1) / 2, K.polowa_boku(K.y1))
    n, k = v.shape[:2]
    # Droga po skórze: v wzdłuż kolumny, u w poprzek; z niej plecionka bez rozciągania.
    dv = np.concatenate([np.zeros((1, k)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)])
    dv = dv - dv[2:3] + dv[2].mean()
    du = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1)
    du = du - du[:, -1:] / 2
    du = np.broadcast_to(du[min(5, n - 1)], (n, k))
    st_ = np.stack([du, dv], -1)
    rola = (lambda i, j: b.m.atlas.splot(b.m.paleta, [st_[i, j], st_[i, j + 1], st_[i + 1, j + 1], st_[i + 1, j]], s < 3)) if s > 1 else 'sr-plecionka'
    b.m.wzor = K.wzor(30.)
    plat(b, P, rola, srodek)
    lewy, dolny, prawy = P[:-1, 0], P[-1], P[:-1, -1][::-1]
    obw = np.concatenate([lewy, dolny, prawy])
    if s > 1:  # spód przy brzegu: widać go z dołu i z boku
        wg = np.concatenate([P[:-1, 1], P[-2] if s == 3 else P[-2] * .3 + P[-1] * .7, P[:-1, -2][::-1]])
        wg = wg - [0, 0, .004]
        q = np.concatenate([obw - [0, 0, .002], wg])
        m = len(obw)
        f = [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)]
        x = q[A(f)]
        z = np.einsum('nc,nc->', np.cross(x[:, 2] - x[:, 0], x[:, 3] - x[:, 1]), x.mean(1) - srodek)
        def wzor_spodu(q):
            """Spód klapy przy bokach widać tylko od przodu, więc patrzy w bok; pod łukiem w dół i w tył."""
            nn, u = K.normalna(q)[0], q[:, 0] / K.p['szerokosc'] * 2
            ile = gladko((np.abs(u) / K.p['gora'] - .70) / .25)[:, None]
            return unit(nn * (1 - ile) + np.stack([np.sign(u), 0 * u, 0 * u - .05], 1) * ile), 8.
        b.m.wzor = wzor_spodu
        b.m.bryla(q, f, 'spod', bool(z > 0))
        nor = unit(obw - srodek)
        b.m.wzor = K.wzor(16.)
        # Wałek zaczyna się dopiero za górnym rogiem i rośnie od zera po brzegu klapy, więc nic nie zawija się na zewnątrz.
        obw, nor = (obw[1:-1], nor[1:-1]) if s == 3 else (obw, nor)
        r = zwezony(obw, p['lamowka'], .045 if s == 3 else .020)
        if s == 3:
            rura(b, obw, r, 4, wzdluz(b, obw, 'lamowka', .080, lambda j: (0, .5, .5, 0) if j % 2 == 0 else (.5, 1, 1, .5)), nor, (False, False))
        else:
            rura(b, obw, r, 3, 'sr-lamowka', nor)


def _kratka(x0, x1, kol):
    return np.linspace(x0, x1, kol)


def kieszenie(b, p):
    """Dwie wypukłe kieszenie z klapkami: obrys to zaokrąglony prostokąt na tyle worka, wypukłość rośnie od brzegu do środka."""
    s, K = st(b), b.kadlub
    if s < 1:
        return
    a, h, r0, gl = p['szerokosc'] / 2, p['wysokosc'] / 2, p['rog'], p['glebokosc']
    for z in (-1, 1):
        cx, cy = z * p['x'], p['y']
        ka = np.radians({3: [0, 45, 90], 2: [45], 1: [45]}[s])

        def rog(d, rr):
            x, y, q = a - d, h - d, max(rr - d * .6, .008)
            c = [(x - q, y - q * .5, 0.), (-x + q, y - q * .5, 90.), (-x + q, -y + q, 180.), (x - q, -y + q, 270.)]
            if s < 2:
                return A([(x, -y), (x, y), (-x, y), (-x, -y)])
            if s == 2:
                f = q * .3
                return A([(x, -y + q - f), (x, y - f), (x - f, y), (-x + f, y), (-x, y - f), (-x, -y + q - f), (-x + q - f, -y), (x - q + f, -y)])
            return A([(px + q * np.cos(np.radians(o) + t), py + q * np.sin(np.radians(o) + t) * (.5 if o < 170 else 1)) for px, py, o in c for t in ka])
        pr = {3: [(0., -.010), (.0, gl * .50), (.16 * a, gl * .84), (.46 * a, gl)], 2: [(0., -.010), (.05 * a, gl * .70), (.34 * a, gl)], 1: [(0., -.004), (.22 * a, gl)]}[s]
        v, uv = [], []
        for d, wy in pr:
            q = rog(d, r0)
            x, y = cx + q[:, 0], cy + q[:, 1]
            v.append(K.punkt(x, y, K.tyl(x, y) + wy * p.get('dol_pelniej', 1.) ** (-(q[:, 1] / h))))
            uv.append(np.stack([.5 + q[:, 0] / a / 2, .5 - q[:, 1] / h / 2], 1))
        o = K.punkt(cx, cy - h * .1, float(K.tyl(cx, cy)) + gl * 1.06)
        v, uv = A(v), A(uv)
        n = v.shape[1]
        F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(pr) - 1) for j in range(n)]
        pt = v.reshape(-1, 3)
        kol = lambda *ij: b.m.atlas.uv('kieszen', b.m.paleta, [uv[i, j][0] for i, j in ij], [uv[i, j][1] for i, j in ij])
        if s > 1:
            R = [kol((i, j), (i, (j + 1) % n), (i + 1, (j + 1) % n), (i + 1, j)) if i else 'kieszen-bok' for i in range(len(pr) - 1) for j in range(n)]
        else:
            R = ['sr-kieszen'] * len(F)
        def wzor(q):
            """Ściana kieszeni po zewnętrznej stronie ma normalne boku worka, wierzch patrzy w tył jak worek pod nim."""
            nn = K.normalna(q)[0]
            wys = np.clip((q[:, 2] - b.G.z - K.tyl(q[:, 0], q[:, 1] - b.G.bark[1])) / gl, 0, 1)
            k = np.radians(np.interp(wys, [0, .5, .84, 1.], [-3., 8., 15., 55.]))
            y = q[:, 1] - b.G.bark[1] - cy
            bok = np.stack([z * np.cos(k), .25 * np.clip(y / h, -1, 1) * np.sin(k), np.sin(k)], 1)
            ile = gladko(((q[:, 0] - cx) * z / a - .70) / .22)[:, None]
            return unit(nn * (1 - ile) + unit(bok) * ile), 46 - 30 * ile[:, 0]
        w = len(pr) - 1
        if s == 3:
            pt = np.concatenate([pt, o[None]])
            F += [(w * n + j, w * n + (j + 1) % n, len(pt) - 1) for j in range(n)]
            R += [b.m.atlas.uv('kieszen', b.m.paleta, [uv[w, j][0], uv[w, (j + 1) % n][0], .5], [uv[w, j][1], uv[w, (j + 1) % n][1], .55]) for j in range(n)]
        else:
            F += [tuple(range(w * n, w * n + n))]
            R += [b.m.atlas.uv('kieszen', b.m.paleta, uv[w][:, 0], uv[w][:, 1]) if s > 1 else 'sr-kieszen']
        b.m.wzor = wzor
        x = [pt[list(f)] for f in F]
        z0 = sum(np.cross(q[1] - q[0], q[2] - q[0]) @ (q.mean(0) - K.punkt(cx, cy, float(K.tyl(cx, cy)) - .02)) for q in x)
        b.m.bryla(pt, F, R, bool(z0 < 0))
        tr = np.stack([pt[[f[0], f[i], f[i + 1]]] for f in F for i in range(1, len(f) - 1)])
        _klapka(b, p, K, cx, cy, a, h, gl, s, tr)


def _klapka(b, p, K, cx, cy, a, h, gl, s, tr):
    """Mała klapa kieszeni: plecionka, lamówka, pasek ze sprzączką."""
    q = p['klapka']
    aa, gora, dl = a + q['wystaje'], cy + h + .004, q['dlugosc']
    if s < 2:
        if s == 1:
            x = cx + A([-aa, aa])
            y = A([gora, gora - dl * .8])
            P = np.stack([K.punkt(x, yy, K.tyl(x, yy) + w) for yy, w in zip(y, (.004, gl * 1.12))])
            plat(b, P, 'sr-plecionka', K.punkt(cx, cy, 0.))
        return
    b.m.wzor = K.wzor(26.)
    m = 9 if s == 3 else 4
    # Punkty gęsto tam, gdzie łuk skręca, więc lamówka nie łamie się w rogu.
    t = A([-1, -.92, -.75, -.44, 0, .44, .75, .92, 1]) if s == 3 else np.linspace(-1, 1, m)
    # Wypukłość klapki idzie za kieszenią, z zapasem na jej grubość.
    def wyp(tx, y):
        d = np.minimum(a * 1.02 - np.abs(tx) * aa, cy + h - y).clip(0) / a
        return gl * np.interp(d, [0, .08, .16, .46, 1], [.50, .74, .88, 1.02, 1.08]) * .92 + q['nad']

    def nad_kieszenia(x, y):
        """Wysokość wierzchu kieszeni nad workiem, zmierzona na jej siatce; poza kieszenią nan."""
        x, y = np.broadcast_arrays(A(x, float), A(y, float))
        o = K.punkt(cx + np.clip(x - cx, -a * .97, a * .97), y, 0.).reshape(-1, 3)
        z = promien(o, np.tile([0, 0, 1.], (len(o), 1)), tr, True).reshape(x.shape)
        return z - K.tyl(x, y)
    yb = gora - dl + q['luk'] * (1 - np.sqrt(1 - t ** 2))
    rz = []
    for w in ([0., .16, .52, 1.] if s == 3 else [0., .18, .5, 1.]):
        y = gora + (yb - gora) * w
        # Górne rogi zaokrąglone i bliżej worka: prosty róg sterczał z boku jak kolec.
        x = cx + t * aa * (1 if w > .3 else .97 if w else .86)
        na = nad_kieszenia(x, y) + q['nad']
        if s == 3 and w:  # między punktami kieszeń bywa wyżej niż prosta klapki: punkt idzie w górę o tyle, ile jej brakuje
            for f in (.33, .67):
                xs, ys = x[:-1] + np.diff(x) * f, y[:-1] + np.diff(y) * f
                brak = np.nan_to_num(nad_kieszenia(xs, ys) + .0025 - (na[:-1] + np.diff(na) * f)).clip(0)
                na += np.maximum(np.append(brak, 0), np.append(0, brak))
        rz.append(np.stack([x, y, K.tyl(x, y) + (np.where(np.isnan(na), wyp(t, y), na) if w else wyp(t, y) * .6)], 1))
    v = A(rz)
    P = K.punkt(v[..., 0], v[..., 1], v[..., 2])
    sr = K.punkt(cx, cy, 0.)
    dv = np.concatenate([np.zeros((1, m)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)])
    dx = np.append(0, np.cumsum(np.linalg.norm(np.diff(P[-2], axis=0), axis=1)))  # droga po skórze, więc splot nie rozciąga się na zawiniętych bokach
    S = np.stack([np.broadcast_to(dx - dx[-1] / 2, dv.shape), dv], -1)
    plat(b, P, lambda i, j: b.m.atlas.splot(b.m.paleta, [S[i, j], S[i, j + 1], S[i + 1, j + 1], S[i + 1, j]], s < 3, True), sr)
    obw = np.concatenate([P[:-1, 0], P[-1], P[:-1, -1][::-1]])
    nor = np.tile([0, 0, 1.], (len(obw), 1))
    r = zwezony(obw, q['lamowka'], .009)
    b.m.wzor = K.wzor(16.)
    if s == 3:
        rura(b, obw, r, 3, 'sr-lamowka', nor, ('sr-lamowka', 'sr-lamowka'))
    else:
        rura(b, obw, r, 2, 'sr-lamowka', nor, otwarta=True)
        y = A([gora - dl * .42, gora - dl * .95])  # pasek ze sprzączką jednym garbem
        hh = K.tyl(cx, y) + A([wyp(0, v_) for v_ in y])
        plat(b, np.stack([K.punkt(np.full(3, cx) + e * q['pasek'] * .6, [y[0], y.mean() - .004, y[1] - .004], [hh[0], hh.mean() + .007, hh[1] + .006]) for e in (-1, 1)], 1), 'sr-pasek', sr)
        return
    y = A([gora - dl * .30, gora - dl * .72, gora - dl - q['lamowka'] * .5, gora - dl - q['koniec'] * .55, gora - dl - q['koniec']])
    # Pasek leży na klapce (1,5 mm nad nią), a za jej brzegiem schodzi na kieszeń, zamiast nad nią wisieć.
    kl = lambda v_: np.interp(-v_, -v[:, m // 2, 1], v[:, m // 2, 2] - K.tyl(cx, v[:, m // 2, 1])) if m % 2 else wyp(0, v_)
    na = np.where(y > gora - dl, kl(y), nad_kieszenia(np.full(len(y), cx), y))
    hh = K.tyl(cx, y) + np.where(y > gora - dl, na + .0030, np.where(y > gora - dl - .006, na + q['lamowka'] + .003, na + .0026))
    b.m.wzor = K.wzor_paska(cx, q['pasek'])
    x = K.punkt(np.full(len(y), cx), y, hh)
    nn = np.tile([0, 0, 1.], (len(y), 1))
    tasma(b, x, nn, q['pasek'], .003, okragly=.012)
    yk = gora - dl * .86
    b.m.wzor = K.wzor(22.)
    ramka(b, K.punkt(cx, yk, float(np.interp(-yk, -y, hh)) + .0024), (1, 0, 0), (0, 1, 0), (0, 0, 1), q['pasek'] + .003, q['pasek'] * .85, .0030, 'metal-maly', True)


def pasek(b, p):
    """Środkowy pas klapy: naszywka z X, sprzączka, szlufka i zaokrąglony koniec z dziurką poniżej klapy."""
    s, K, Q = st(b), b.kadlub, b.klapa
    if s < 2:
        return
    yb, w = Q.najnizej, p['szerokosc']
    b.m.wzor = K.wzor_paska(0., w, .3)
    gora, konc = K.y1 - p['od_gory'], yb - p['zwis']
    y = A([gora, gora - .035, (gora + yb) / 2, yb + .030, yb + .004, yb - .3 * p['zwis'], konc + .45 * p['zwis'], konc + .15 * p['zwis'], konc]) if s == 3 else A([gora, yb + .02, yb - .008, konc])
    nad = np.interp(-y, [-yb - .004, -yb + .014, -konc], [.0028, .0055, .003])
    h = np.where(y >= yb - .001, Q.h(0., np.maximum(y, yb)) + nad, 0.)
    h = np.where(y < yb - .001, np.maximum(K.tyl0(y) + .0035, Q.h(0., yb) + .0055 - .6 * (yb - y)), h)
    x = K.punkt(np.zeros(len(y)), y, h)
    nn = np.tile([0, 0, 1.], (len(y), 1))
    tasma(b, x, nn, w, .004, okragly=.016 if s == 3 else 0.)
    na = lambda yy: float(np.interp(-yy, -y, h))
    if s == 3:
        c = gora - .024
        yy = A([c + .024, c - .024])
        z = A([na(v) for v in yy]) + .0035
        f = np.stack([K.punkt(A([-1, 1.]) * (w / 2 + .006), v, zz) for v, zz in zip(yy, z)])
        d = f - [0, 0, .006]
        q = np.concatenate([d[0], f[0], f[1][::-1], d[1][::-1]])  # dół góry 0 1, wierzch 2 3 | 4 5, dół 6 7
        b.m.bryla(q, [(0, 1, 3, 2), (2, 3, 4, 5), (5, 4, 6, 7), (0, 2, 5, 7), (1, 6, 4, 3)], ['brzeg', b.m.atlas.uv('naszywka', b.m.paleta, (0, 1, 1, 0), (0, 0, 1, 1)), 'brzeg', 'brzeg', 'brzeg'],
                  bool(np.cross(q[3] - q[2], q[4] - q[2])[2] < 0))
        ys = yb + p['sprzaczka_nad']
        b.m.wzor = K.wzor(22.)
        ramka(b, K.punkt(0, ys, na(ys) + .0028), (1, 0, 0), (0, 1, 0), (0, 0, 1), w + .006, w * .92, .0040)
        yl = yb - .42 * p['zwis']
        b.m.klocek(K.punkt(0, yl, na(yl) + .001), (1, 0, 0), (0, 1, 0), (0, 0, 1), (w + .007, .010, .007), 'sr-szelka')
        yo = konc + .30 * p['zwis']
        o, e = K.punkt(0, yo, na(yo) + .0032), .0032
        b.m.bryla(np.stack([o + [x_ * e, y_ * e, 0] for x_, y_ in ((1, 0), (0, 1), (-1, 0), (0, -1))]), [(0, 1, 2, 3)], 'czern', False)
    else:
        ys = yb + p['sprzaczka_nad']
        b.m.klocek(K.punkt(0, ys, na(ys) + .003), (1, 0, 0), (0, 1, 0), (0, 0, 1), (w + .010, w * .9, .008), 'metal')


def sznurek(b, p):
    """Dwa końce sznurka spod klapy, każdy z węzłem i skórzaną końcówką."""
    s, K, Q = st(b), b.kadlub, b.klapa
    if s < 2:
        return
    b.m.wzor = K.wzor(22.)
    for z, dl in ((-1, p['dlugosc']), (1, p['dlugosc'] * p['krotszy'])):
        x0 = z * p['x']
        y0 = float(Q.brzeg(p['x'] / Q.pol(Q.najnizej))) + .012
        t = A([0, .5, 1.]) if s == 3 else A([0, 1.])
        y = y0 - dl * t
        x = x0 + z * (p['rozejscie'] * t ** 1.4)
        h = K.tyl(x, y) + p['srednica'] * .5 + .0015
        v = K.punkt(x, y, h)
        rura(b, v, p['srednica'] / 2, 4 if s == 3 else 3, 'sznurek', otwarta=s == 3)
        e, kier = v[-1], unit(v[-1] - v[-2])
        if s == 3:
            b.m.przekroje(np.stack([e + kier * d + np.stack([A([c, 0, -g]) * r for c, g in ((1, 0), (0, 1), (-1, 0), (0, -1))]) + [0, 0, .0015] for d, r in ((-.003, .0045), (.003, .0075), (.009, .0045))]), 'sznurek', (False, False))
            b.m.przekroje(np.stack([e + kier * d + np.stack([A([c, 0, -g]) * r for c, g in ((1, 0), (0, 1), (-1, 0), (0, -1))]) + [0, 0, .001] for d, r in ((.009, .0035), (.030, .0058))]), 'koncowka', (False, 'koncowka'))
        else:
            b.m.klocek(e + kier * .012, (1, 0, 0), kier, (0, 0, 1), (.012, .034, .010), 'koncowka')


def uchwyt(b, p):
    """Jedna pętla z szerokiego paska na środku góry, na naszywkach."""
    s, K, Q = st(b), b.kadlub, b.klapa
    if s < 2:
        return
    b.m.wzor = K.wzor(40.)
    a, h = p['szerokosc'] / 2, p['wysokosc']
    q = A([(-a - .014, 0.), (-a, .004), (-a * .92, h * .55), (-a * .55, h * .95), (0, h), (a * .55, h * .95), (a * .92, h * .55), (a, .004), (a + .014, 0.)]) if s == 3 else A([(-a, 0), (-a * .8, h * .97), (a * .8, h * .97), (a, 0)])
    z = K.przod(K.y1) + p['od_plecow']
    x = K.punkt(q[:, 0], Q.gora + .0025 + q[:, 1], z - q[:, 1] * p['pochyl'])
    t = unit(np.gradient(x, axis=0))
    n = np.cross([0, 0, 1.], t)
    w, g = p['tasma'] / 2, p['grubosc'] / 2
    r = np.stack([x + A([0, 0, s2]) * w + n * s1 * g for s1, s2 in ((1, 1), (1, -1), (-1, -1), (-1, 1))], 1)
    gora = wzdluz(b, x, 'pasek', .080)
    b.m.przekroje(r, (lambda i, j: gora(i, 0) if j in (0, 2) else 'brzeg') if s == 3 else 'sr-pasek', ('brzeg', 'brzeg'))


def regulator(b, p):
    """Klamerka na szelce w miejscu, gdzie wyściółka przechodzi w wąską taśmę."""
    k = b.wezly[p['przy']]
    i = int(round(p['gdzie'] * (len(k['x']) - 1)))
    o, s, bok, nor = (k[q][i] for q in ('x', 'st', 'bok', 'nor'))
    b.m.klocek(o + nor * .003, bok, s, nor, p['wym'], p['rola'], .003)


TYPY = {'korpus': korpus, 'klapa': klapa, 'kieszenie': kieszenie, 'pasek': pasek, 'sznurek': sznurek, 'uchwyt': uchwyt, 'regulator': regulator}


def plecak(b, p):
    TYPY[p['typ']](b, p)
    b.m.wzor = None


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
