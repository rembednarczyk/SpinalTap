"""Klapa plecaka i dwie kieszenie z klapkami."""
import numpy as np

from bryly import unit
from plecy import promien
from worek import gladko, plat, ramka, rura, st, tasma, wzdluz, zwezony

A = np.asarray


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
