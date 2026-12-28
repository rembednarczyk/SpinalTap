"""Obraz bez Blendera i przeglądarki: rzut perspektywiczny z buforem głębi w numpy, dwa tony cienia i kreska z głębi i normalnych.

Ten sam sposób co `tools/blender/garments/raster.py` (piksel pyta, który trójkąt jest z przodu), z perspektywą, bo pomiary są z 3, 10 i 25 m.
Metry w osiach pliku: y w górę, przód postaci w -z, lewa strona w -x. Azymut 0 patrzy na przód, 90 na lewy bok, 180 na tył.
"""
import numpy as np

SZER_GRY, POLE = 1920, np.radians(80)
F_GRY = SZER_GRY / 2 / np.tan(POLE / 2)


class Kamera:
    def __init__(self, cel, azymut, odl, rozmiar, f=F_GRY, el=0., oko_y=None):
        """`f`: ogniskowa w pikselach (domyślnie kadr gry 1920 px i 80 stopni); `oko_y`: wysokość oka zamiast kąta `el`."""
        cel = np.asarray(cel, float)
        e = np.arcsin(np.clip((oko_y - cel[1]) / odl, -1, 1)) if oko_y is not None else np.radians(el)
        a = np.radians(azymut)
        self.do = np.array([-np.sin(a) * np.cos(e), np.sin(e), -np.cos(a) * np.cos(e)])
        self.oko, self.rozmiar, self.f = cel + self.do * odl, rozmiar, f
        self.prawo = np.cross([0, 1, 0], self.do)
        self.prawo /= np.linalg.norm(self.prawo)
        self.gora = np.cross(self.do, self.prawo)

    def rzut(self, p):
        q = p - self.oko
        z = -(q @ self.do)
        w, h = self.rozmiar
        return np.stack([w / 2 + (q @ self.prawo) / z * self.f, h / 2 - (q @ self.gora) / z * self.f, z], -1)


def przod(p, t, kam, alfa=None):
    """(numer trójkąta z przodu albo -1, udziały rogów z poprawką perspektywy, głębokość); `alfa(numery, udziały)` -> maska widocznych."""
    w, h = kam.rozmiar
    s = kam.rzut(p)
    x, y, z = (s[:, k][t] for k in range(3))
    pole = (x[:, 1] - x[:, 0]) * (y[:, 2] - y[:, 0]) - (x[:, 2] - x[:, 0]) * (y[:, 1] - y[:, 0])
    x0, y0 = (np.clip(np.ceil(v.min(1) - .5), 0, n).astype(int) for v, n in ((x, w), (y, h)))
    x1, y1 = (np.clip(np.floor(v.max(1) - .5) + 1, 0, n).astype(int) for v, n in ((x, w), (y, h)))
    sz, ile = np.maximum(x1 - x0, 0), np.maximum(x1 - x0, 0) * np.maximum(y1 - y0, 0)
    ile[(np.abs(pole) < 1e-9) | (z.min(1) < .02)] = 0
    f, ud, gl = np.full(w * h, -1), np.zeros((w * h, 3)), np.full(w * h, np.inf)
    pocz = 0
    suma = np.cumsum(ile)
    while pocz < len(t):  # paczki, żeby zbliżenia nie zjadły pamięci
        kon = max(pocz + 1, int(np.searchsorted(suma, (suma[pocz - 1] if pocz else 0) + 4_000_000)))
        c = ile[pocz:kon]
        tri = np.repeat(np.arange(pocz, min(kon, len(t))), c)
        wl = np.arange(len(tri)) - np.repeat(np.cumsum(c) - c, c)
        kol, wie = x0[tri] + wl % np.maximum(sz[tri], 1), y0[tri] + wl // np.maximum(sz[tri], 1)
        gx, gy = kol + .5 - x[tri, 0], wie + .5 - y[tri, 0]
        b = (gx * (y[tri, 2] - y[tri, 0]) - (x[tri, 2] - x[tri, 0]) * gy) / pole[tri]
        g = ((x[tri, 1] - x[tri, 0]) * gy - gx * (y[tri, 1] - y[tri, 0])) / pole[tri]
        on = (b >= 0) & (g >= 0) & (b + g <= 1)
        tri, b, g, at = tri[on], b[on], g[on], (wie * w + kol)[on]
        q = np.stack([1 - b - g, b, g], 1) / z[tri]
        d = 1 / q.sum(1)
        q *= d[:, None]
        if alfa is not None:
            on = alfa(tri, q)
            tri, q, d, at = tri[on], q[on], d[on], at[on]
        o = np.lexsort((tri, d, at))
        if len(o):
            o = o[np.concatenate([[True], at[o][1:] != at[o][:-1]])]
            o = o[d[o] < gl[at[o]] - 1e-7]
            f[at[o]], ud[at[o]], gl[at[o]] = tri[o], q[o], d[o]
        pocz = kon
    return f.reshape(h, w), ud.reshape(h, w, 3), gl.reshape(h, w)


def lab(a):
    c = np.asarray(a, float) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / np.array([.9505, 1, 1.089])
    f = np.where(c > .008856, np.cbrt(c), 7.787 * c + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def rozne(a, b, prog=10.):
    """Maska pikseli, których kolor różni się o ponad `prog` w Lab."""
    return np.linalg.norm(lab(a) - lab(b), axis=-1) > prog


SWIATLO = {'dzien': ((1., 1., 1.), (.66, .66, .78), (232, 233, 236)), 'noc': ((.50, .54, .74), (.25, .28, .46), (34, 38, 58))}


def obraz(p, t, n, kolor, kam, pora='dzien', kreska=1., alfa=None, gladko=1, tlo=None):
    """RGB; `n`: normalne wierzchołków, `kolor(numery, udziały)` -> RGB 0-255; `gladko`: ile razy większy obraz się uśrednia."""
    if gladko > 1:
        kam.rozmiar, kam.f = (kam.rozmiar[0] * gladko, kam.rozmiar[1] * gladko), kam.f * gladko
    f, u, gl = przod(p, t, kam, alfa)
    jasny, ciemny, papier = (np.array(v) for v in SWIATLO[pora])
    out = np.empty((*f.shape, 3))
    out[:] = papier if tlo is None else tlo
    on = f >= 0
    k, s = f[on], u[on]
    nn = np.einsum('nk,nkc->nc', s, n[t[k]])
    nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
    nn = np.where(((nn @ kam.do) < -.05)[:, None], -nn, nn)
    sw = -.5 * kam.prawo + [0, .62, 0] + .6 * kam.do
    ton = nn @ (sw / np.linalg.norm(sw))
    m = np.clip((ton - .30) / .06, 0, 1)[:, None]
    out[on] = kolor(k, s) * (m * jasny + (1 - m) * ciemny)
    if kreska:
        nor = np.zeros((*f.shape, 3))
        nor[on] = nn
        g = np.where(np.isinf(gl), 60., gl)
        kr = np.zeros(f.shape, bool)
        for os in (0, 1):
            for d in (1, -1):
                q = np.roll(g, d, os)
                kr |= (q - g) > np.maximum(.012, g * .004)
            kr |= (np.einsum('ijk,ijk->ij', nor, np.roll(nor, 1, os)) < .5) & on & np.roll(on, 1, os) & (np.abs(np.roll(g, 1, os) - g) < .05)
        out[kr & on] = out[kr & on] * (1 - .78 * kreska) + np.array([14, 12, 22]) * .78 * kreska
    if gladko > 1:
        h, w = out.shape[:2]
        out = out.reshape(h // gladko, gladko, w // gladko, gladko, 3).mean((1, 3))
    return out.clip(0, 255).round().astype(np.uint8)
