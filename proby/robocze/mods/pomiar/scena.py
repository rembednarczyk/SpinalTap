"""Osoba z pliku (z modyfikacją albo bez) w pozie i w kadrze: łączy tablice, tekstury i macierze kości z rasteryzatorem."""
import numpy as np

import raster as R

POMIN = ('EyeExtra',)
PRZED = {'EyeHighlight': .006, 'EyeIris': .005, 'Eyeline': .004, 'Eyelash': .004, 'Brow': .004, 'EyeWhite': .001}


class Scena:
    def __init__(self, osoba, bez=()):
        self.p, self.n, self.u, self.t, self.m, self.tex, self.skory, self.cz = [], [], [], [], [], [], {}, []
        self.j, self.w, self.sk, self.mat, nv = [], [], [], [], 0
        obr = {}
        for q in osoba.prym:
            if any(k in q['mat'] for k in (*POMIN, *bez)) or not len(q['T']):
                continue
            i, im = osoba.obraz(q['imat'])
            if i not in obr:
                a = np.asarray(im).astype(np.uint8)
                obr[i] = len(self.tex)
                self.tex.append(a)
            u, inv = np.unique(q['T'], return_inverse=True)
            self.p.append(q['P'][u].astype(float) - next((np.array([0, 0, d]) for k, d in PRZED.items() if k in q['mat']), 0))
            self.n.append(q['N'][u].astype(float))
            self.u.append(q['U'][u].astype(float))
            self.j.append(q['J'][u].astype(int))
            self.w.append(q['W'][u].astype(float))
            self.sk += [q['skora']] * len(u)
            self.t.append(inv.reshape(-1, 3) + nv)
            self.m += [obr[i]] * len(q['T'])
            self.mat += [q['mat']] * len(q['T'])
            self.cz.append(q['cz'][u][inv.reshape(-1, 3)[:, 0]] if 'cz' in q else np.full(len(q['T']), -1))
            nv += len(u)
        self.p, self.n, self.u, self.t, self.j, self.w, self.cz = (np.concatenate(x) for x in (self.p, self.n, self.u, self.t, self.j, self.w, self.cz))
        self.m, self.sk, self.mat, self.osoba = np.array(self.m), np.array(self.sk), np.array(self.mat), osoba
        self.nakladka = np.array(['EyeHigh' in k or 'Brow' in k or 'lash' in k or 'line' in k or 'HAIR' in k or 'CLOTH' in k or 'Iris' in k for k in self.mat])

    def poza(self, kosci=None):
        """(położenia, normalne) w pozie; `kosci`: {nazwa: 16 liczb macierzy silnika} albo None na pozę pliku. Wynik w osiach pliku."""
        if kosci is None:
            return self.p, self.n
        p, n = np.zeros_like(self.p), np.zeros_like(self.n)
        for s in np.unique(self.sk):
            ib = self.osoba.odwrotne(s)
            m = np.stack([b @ np.array(kosci[k]).reshape(4, 4) if k in kosci else np.eye(4) for k, b in zip(self.osoba.kosci(s), ib)])
            on = self.sk == s
            mm = np.einsum('vk,vkab->vab', self.w[on], m[self.j[on]])
            p[on] = np.einsum('va,vab->vb', np.column_stack([self.p[on], np.ones(on.sum())]), mm)[:, :3]
            n[on] = np.einsum('va,vab->vb', self.n[on], mm[:, :3, :3])
        return p * OSIE, n * OSIE

    def kolor(self, k, s):
        u = np.einsum('nk,nkc->nc', s, self.u[self.t[k]]) % 1
        return self._probka(k, u)[:, :3].astype(float)

    def _probka(self, k, u):
        out = np.zeros((len(k), 4), np.uint8)
        for i in np.unique(self.m[k]):
            a, on = self.tex[i], self.m[k] == i
            out[on] = a[(u[on, 1] * a.shape[0]).astype(int) % a.shape[0], (u[on, 0] * a.shape[1]).astype(int) % a.shape[1]]
        return out

    def alfa(self, k, s):
        on = np.ones(len(k), bool)
        c = self.nakladka[k]
        if c.any():
            u = np.einsum('nk,nkc->nc', s[c], self.u[self.t[k[c]]]) % 1
            on[c] = self._probka(k[c], u)[:, 3] > 127
        return on

    def obraz(self, kam, kosci=None, pora='dzien', gotowe=None, **k):
        p, n = gotowe or self.poza(kosci)
        return R.obraz(p, self.t, n, self.kolor, kam, pora, alfa=self.alfa, **{**dict(kreska=.6, gladko=2), **k})


# Silnik jest lewoskrętny: przód postaci w +z świata, a lewa strona dalej w -x (sprawdzone na kościach stania).
OSIE = np.array([1., 1., -1.])
