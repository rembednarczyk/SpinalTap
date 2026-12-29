"""Plecy postaci zmierzone na jej pliku: gdzie leży ubranie, za którymi kośćmi idzie i którędy biegnie szelka."""
import numpy as np
from scipy.spatial import ConvexHull, cKDTree

from bryly import krzywa, unit

A = np.asarray


def promien(o, d, tri, daleko=False):
    """Odległość promieni (o, d) do trójkątów (T, 3, 3): najbliższa albo najdalsza; nan, gdy nie trafia w nic."""
    o, d = np.broadcast_to(A(o, float), A(d).shape), A(d, float)
    e1, e2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    out = np.full(len(d), np.nan)
    for i in range(len(d)):
        h = np.cross(d[i], e2)
        a = (e1 * h).sum(1)
        ok = np.abs(a) > 1e-14
        f = np.where(ok, 1 / np.where(ok, a, 1), 0)
        s = o[i] - tri[:, 0]
        u = f * (s * h).sum(1)
        q = np.cross(s, e1)
        v = f * (q @ d[i])
        t = f * (e2 * q).sum(1)
        t = t[ok & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 1e-5)]
        if len(t):
            out[i] = t.max() if daleko else t.min()
    return out


def trojkaty(osoba, *slowa):
    q = [x['P'][x['T']] for x in osoba.prym if any(s in x['mat'] for s in slowa)]
    return np.concatenate(q).astype(float)


class Plecy:
    """Płaszczyzna styczna do ubrania na plecach; x w poprzek, y w górę od osi barków, z od pleców w tył."""

    def __init__(self, osoba):
        self.bark = osoba.poz['J_Bip_L_UpperArm']
        # Wąskie barki dostają węższą ramę, bo łokieć w biegu cofa się tuż przy boku tułowia.
        self.szer = float(np.clip(2 * abs(self.bark[0]) / .25, .82, 1))
        q = [x for x in osoba.prym if any(s in x['mat'] for s in ('Tops', 'Tie', 'Bottoms', 'Onepi'))]
        reka = lambda x: np.array(['Arm' in k or 'Hand' in k for k in osoba.kosci(x['skora'])])
        T = []
        for x in q:
            w = (x['W'] * reka(x)[x['J'].astype(int)]).sum(1)
            T.append(x['P'][x['T'][(w[x['T']] < .55).all(1)]])
        self.tulow = np.concatenate(T).astype(float)
        self.punkty = self.tulow.reshape(-1, 3)
        # Pod barkiem szelka leży częściowo na rękawie, więc przymiarka pasa widzi także jego początek.
        c = np.concatenate([x['P'][x['T']] for x in q]).astype(float)
        self.z_rekawem = c[np.abs(c[:, :, 0]).min(1) < abs(self.bark[0]) + .04]
        p = self.punkty
        on = (np.abs(p[:, 0]) < .13) & (p[:, 1] < self.bark[1] + .02) & (p[:, 1] > self.bark[1] - .36)
        self.z = float(p[on, 2].max())
        v = np.concatenate([x['P'][np.unique(x['T'])] for x in q]).astype(float)
        n = max(len(osoba.kosci(x['skora'])) for x in q)
        w = np.zeros((len(v), n))
        i = 0
        for x in q:
            for k in np.unique(x['T']):
                np.add.at(w[i], x['J'][k].astype(int), x['W'][k])
                i += 1
        self.wagi, self.nazwy, self.drzewo = w, osoba.kosci(q[0]['skora']), cKDTree(v)

    def punkt(self, x, y, h):
        """y od osi barków w górę, h od płaszczyzny pleców w tył."""
        return np.stack(np.broadcast_arrays(np.asarray(x, float), self.bark[1] + np.asarray(y, float), self.z + np.asarray(h, float)), -1)

    def powierzchnia(self, x, y):
        """Ubranie na plecach w punkcie (x, y): jego z."""
        o = np.stack(np.broadcast_arrays(np.asarray(x, float), self.bark[1] + np.asarray(y, float), 0.), -1).reshape(-1, 3)
        t = promien(o, np.tile([0, 0, 1.], (len(o), 1)), self.tulow, True)
        return np.where(np.isnan(t), self.z, t).reshape(np.shape(np.broadcast_arrays(x, y)[0]))

    def waga(self, p):
        """Wagi ubrania pod punktami: pas idzie za barkiem tak jak materiał."""
        d, i = self.drzewo.query(p, k=4)
        w = 1 / (d + .004)
        w = np.einsum('nk,nkb->nb', w / w.sum(1, keepdims=True), self.wagi[i])
        out = []
        for r in w:
            k = np.argsort(-r, kind='stable')[:4]
            out.append({self.nazwy[j]: float(r[j] / r[k].sum()) for j in k if r[j] > .004})
        return out

    def _otoczka(self, q):
        return q[ConvexHull(q).vertices]

    def pas(self, strona, p, n, konce):
        """Tor szelki: od góry worka przez bark, przodem do pachy i bokiem do dna. `konce`: punkty na worku, w których się kończy. Zwraca punkty na ubraniu i normalne."""
        gora, dol = konce
        x0, t = strona * p['x'], self.tulow
        hs = {}

        def przekroj(xx):
            a = np.concatenate([t[(t[:, :, 0].min(1) < xx) & (t[:, :, 0].max(1) > xx)]])
            q = []
            for tr in a:
                for i in range(3):
                    u, v = tr[i], tr[(i + 1) % 3]
                    if (u[0] - xx) * (v[0] - xx) < 0:
                        q.append(u + (v - u) * (xx - u[0]) / (v[0] - u[0]))
            return A(q)[:, 1:]

        def poziom(y):
            if y not in hs:
                a = t[(t[:, :, 1].min(1) < y) & (t[:, :, 1].max(1) > y)]
                q = A([u + (v - u) * (y - u[1]) / (v[1] - u[1]) for tr in a for u, v in zip(tr, np.roll(tr, -1, 0)) if (u[1] - y) * (v[1] - y) < 0])[:, [0, 2]]
                q = q[np.abs(q[:, 0]) < abs(self.bark[0]) + p['pacha']]
                hs[y] = self._otoczka(q)
            return hs[y]

        yd = self.bark[1] - p['skret']
        # Napięty pas: otoczka przekroju barku razem z punktem na ramie. Sam wybiera miejsce, w którym odrywa się od pleców, i nigdzie się nie łamie.
        h = self._otoczka(np.concatenate([przekroj(x0), [gora[1:]]]))
        # Od tyłu ku przodowi górą: kąt wokół punktu pod barkiem.
        c = A([self.bark[1] - .07, self.bark[2]])
        g, a0 = [gora], np.degrees(np.arctan2(*(gora[1:] - c)))
        for a in np.linspace(a0, 180, 13)[1:]:
            d = A([np.sin(np.radians(a)), np.cos(np.radians(a))])
            q = c + d * na_otoczce(h, c, d)
            g.append([x0 + (gora[0] - x0) * max(0., 1 - np.linalg.norm(q - gora[1:]) / .09), *q])
        g += [[x0, y, h_przod(h, y)] for y in (self.bark[1] - .11, yd + .02)]
        w = poziom(round(yd, 4))
        # Bok zaczyna się tam, gdzie kończy się przód, żeby pas nie cofał się do mostka.
        a0 = 180 + np.degrees(np.arctan2(p['x'] * 1.12, w[:, 1].mean() - w[:, 1].min()))
        for i, a in enumerate(np.radians(np.linspace(a0 + 6, 312, 5))):
            y = yd - (i + 1) / 5 * p['opad']
            w = poziom(round(y, 4))
            s = A([0, w[:, 1].mean()])
            d = A([-np.sin(a) * strona, np.cos(a)])
            r = na_otoczce(w, s, d)
            g.append([s[0] + d[0] * r, y, s[1] + d[1] * r])
        g.append(dol)
        x = krzywa(A(g), n, zakret=.7)
        st = unit(np.gradient(x, axis=0))
        # Normalna: od osi tułowia, prostopadle do toru.
        o = np.stack([x0 * .35 * np.ones(len(x)), np.minimum(x[:, 1], self.bark[1] - .07), np.full(len(x), self.bark[2])], 1)
        nn = unit(x - o)
        nn = unit(nn - st * (nn * st).sum(1, keepdims=True))
        return self._na_ubraniu(x, st, nn, p['szerokosc'] / 2, p['nad_barkiem'])

    def _na_ubraniu(self, x, st, nn, pol, bark=0.):
        """Kładzie pas na ubraniu: odsuwa przekrój tyle, żeby ani środek, ani brzegi nie wchodziły w materiał, i pochyla go za krzywizną."""
        bok = np.cross(st, nn)
        h = np.stack([.08 - np.nan_to_num(promien(x + bok * pol * s + nn * .08, -nn, self.z_rekawem), nan=.08) for s in (-1, 0, 1)], 1)
        # Za barkiem pas jest napięty w powietrzu, z przodu i pod pachą leży na ubraniu: wygładzony, ale nigdzie nie pod nim.
        s = np.append(0, np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1)))
        lezy = np.clip((self.bark[2] + .035 - x[:, 2]) / .03, 0, 1)
        lezy = np.maximum(lezy, np.clip((self.bark[1] - .12 - x[:, 1]) / .03, 0, 1))[:, None] * np.clip(np.minimum(s, s[-1] - s) / .06, 0, 1)[:, None]
        nap = np.where(h < -.03, 0, np.clip(h, -.015, .03))
        bl = np.clip(h, -.022, .03)
        j = np.exp(-.5 * ((s[:, None] - s) / .025) ** 2)
        bl = np.maximum(j / j.sum(1, keepdims=True) @ bl, bl)
        h = nap * (1 - lezy) + bl * lezy
        h += bark * np.clip((x[:, 1] - self.bark[1] + .10) / .05, 0, 1)[:, None]  # na barku materiał rusza się pod pasem najmocniej
        h[0] = h[-1] = 0  # końce trzyma rama
        pochyl = np.clip((h[:, 2] - h[:, 0]) / (2 * pol), -.62, .62)[:, None]
        # Pas pochyla się za krzywizną najwyżej o 32 stopnie; czego pochylenie nie dogoni, o tyle podnosi się cały.
        srodek = np.maximum(h[:, 1], (h[:, 0] + h[:, 2]) / 2)
        brzeg = np.maximum(h[:, 0] + pochyl[:, 0] * pol, h[:, 2] - pochyl[:, 0] * pol)
        srodek = np.where(s * (s[-1] - s) > 0, np.maximum(srodek, np.minimum(brzeg - .001, srodek + .008)), srodek)
        nn2 = unit(nn - bok * pochyl)
        return x + nn * srodek[:, None], st, nn2


def na_otoczce(h, o, d):
    """Odległość z punktu o wzdłuż d do brzegu wypukłego wielokąta h."""
    a, b = h, np.roll(h, -1, 0)
    e = b - a
    m = d[0] * e[:, 1] - d[1] * e[:, 0]
    q = a - o
    with np.errstate(divide='ignore', invalid='ignore'):
        t = (q[:, 0] * e[:, 1] - q[:, 1] * e[:, 0]) / m
        s = (q[:, 0] * d[1] - q[:, 1] * d[0]) / m
    ok = (t > 0) & (s >= -1e-9) & (s <= 1 + 1e-9)
    return float(t[ok].max())


def h_przod(h, y):
    """z przodu otoczki (y, z) na wysokości y: najmniejsze."""
    a, b = h, np.roll(h, -1, 0)
    on = (a[:, 0] - y) * (b[:, 0] - y) <= 0
    a, b = a[on], b[on]
    return float((a[:, 1] + (b[:, 1] - a[:, 1]) * (y - a[:, 0]) / np.where(np.abs(b[:, 0] - a[:, 0]) < 1e-9, 1, b[:, 0] - a[:, 0])).min())
