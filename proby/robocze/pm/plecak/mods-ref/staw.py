"""Łokieć: gniazdo w osi zgięcia i części stawu (kołnierze na skórze, bęben z trzech tarcz, łączniki, zaślepki, śruby).

Bęben obraca się naprawdę: dwie zewnętrzne tarcze idą z ramieniem, środkowa z przedramieniem, wszystkie na jednej osi, więc przy zgięciu
nic się nie rozciąga i nic nie wchodzi w sąsiada. d to odległość od osi wzdłuż ręki: minus ku barkowi, plus ku dłoni.
"""
import numpy as np

from bryly import unit
from gniazda import bez_dziur, promien, trojkaty

A = np.asarray


class Lokiec:
    """Gniazdo `lokiec`: oś zgięcia i obwód skóry nad i pod łokciem. Kąt na obwodzie: 0 góra, 90 tył, 180 dół, 270 przód (tam idzie zgięcie)."""
    # Średnia oś zgięcia z klatek gry (pięć ciał, wszystkie ruchy powyżej 15 stopni): prawie pion, lekko pochylona w tył.
    OS = unit(A([0., .99, .13]))

    def __init__(self, osoba, strona='L'):
        k = 'J_Bip_%s_' % strona
        self.gora, self.dol = k + 'UpperArm', k + 'LowerArm'
        self.kosc, self.znak = self.gora, -1 if strona == 'L' else 1
        self.o = osoba.poz[self.dol]
        self.ku_dloni = {-1: unit(self.o - osoba.poz[self.gora]), 1: unit(osoba.poz[k + 'Hand'] - self.o)}
        s = trojkaty(osoba, 'Body_00_SKIN')
        self.skora = s[(np.abs(s[:, :, 0] - self.o[0]) < .13).all(1)]
        self.pamiec = {}

    def baza(self, d):
        """(kierunek ku dłoni, góra, tył) dla strony, po której leży d."""
        a = self.ku_dloni[1 if d > 0 else -1]
        g = unit(self.OS - a * (self.OS @ a))
        t = np.cross(a, g)
        return a, g, t * np.sign(t[2])

    def kosc_dla(self, d):
        return self.dol if d > 0 else self.gora

    def kier(self, d, kat):
        _, g, t = self.baza(d)
        k = np.radians(A(kat, float))[..., None]
        return np.cos(k) * g + np.sin(k) * t

    def r(self, d, katy):
        kl = round(float(d), 5)
        if kl not in self.pamiec:
            self.pamiec[kl] = bez_dziur(promien(self.o + self.baza(d)[0] * d, self.kier(d, np.arange(0, 360, 10.)), self.skora))
        w = self.pamiec[kl]
        return np.interp(A(katy, float) % 360, np.arange(0, 361, 10.), np.append(w, w[0]))

    def r_nad(self, d, katy):
        """Promień rogów wielokąta, którego boki nie schodzą pod skórę."""
        q = 180 / len(katy)
        return self.r(d, A(katy)[:, None] + np.linspace(-q, q, 7)).max(1) / np.cos(np.radians(q * .5))

    def punkt(self, d, kat, r):
        a = self.baza(np.ravel(d)[0])[0]
        return self.o + a * A(d, float)[..., None] + self.kier(np.ravel(d)[0], kat) * A(r, float)[..., None]


def _okrag(G, n, r, h, obrot=0.):
    """Obwód tarczy bębna na wysokości h wzdłuż osi."""
    a, g = G.ku_dloni[-1], G.OS
    e = unit(a - g * (a @ g))
    f = np.cross(g, e)
    k = np.arange(n) * 2 * np.pi / n + np.radians(obrot)
    return G.o + g * h + r * (np.outer(np.cos(k), e) + np.outer(np.sin(k), f))


def kolnierz(b, p):
    """Obejma na skórze: krawędź cięcia siedzi w środku, czoło zamyka przekrój. Po stronie zgięcia cieńsza, żeby staw zgiął się dalej."""
    G, d, s = b.G, p['ciecie'], np.sign(p['ciecie'])
    n = b.n(p['boki'], 5) if b.g > .1 else 4
    kat = np.arange(n) * 360 / n + (0 if b.g > .1 else 45)
    przod = np.clip(-np.sin(np.radians(kat)), 0, 1) ** 2
    wys = p['wystep'] * (1 - przod) + p['wystep_z_przodu'] * przod
    m, w = p['szerokosc'], G.r_nad
    # Z daleka nie ma łączników, więc czoło obejmy zwęża się aż do bębna: nic nie wisi w powietrzu.
    czolo, zw, rola_czola = (p['czolo'], p['zwezenie_czola'], p['rola_czola']) if b.g > .3 else (abs(d) - p['do_bebna'], .5, p['rola_z_daleka'])
    rs, rz = np.minimum(G.r(d + s * m, kat), G.r(d + s * m * .6, kat)) - .0015, np.maximum(w(d, kat), w(d + s * m, kat)) + wys
    sciete = d + s * p['sciecie'] * przod  # z przodu brzeg jest ścięty ukośnie, a skóra kończy się głębiej, pod obejmą
    prof = [(d + s * m, rs), (d + s * (m - .002), rz), (sciete, rz), (d - s * czolo, rz * zw)]
    prof = prof if b.g > .3 else [prof[0], prof[2], prof[3]] if b.g > .1 else [(d + s * m, rz * 1.04), prof[3]]
    b.m.waga = G.kosc_dla(d)
    b.m.przekroje(np.stack([G.punkt(x, kat, r) for x, r in prof]), lambda i, j: p['rola'] if i < len(prof) - 2 or b.g < .1 else rola_czola, (False, rola_czola))
    b.ciecia.append(dict(co='lokiec', d=d + s * p['sciecie'], sztywne=p['sztywne']))
    b.wezly[p['id']] = dict(d=d, r=rz)
    if b.g > .5:
        for i in range(p['srub']):
            k = p['kat0'] + 360 / p['srub'] * i
            r = float(np.interp(k % 360, np.append(kat, 360), np.append(rz, rz[0]))) * np.cos(np.pi / n) - .001
            b.m.walec(G.punkt(d + s * m * .5, k, r - .003), G.punkt(d + s * m * .5, k, r + .0045), .0045, 6, p['rola_srub'])


def tarcza(b, p):
    """Tarcza bębna wzdłuż osi zgięcia, z łącznikiem do swojego kołnierza; środkowa idzie z przedramieniem."""
    G, (h0, h1), r = b.G, p['odcinek'], p['srednica'] / 2
    n = max(b.n(p['boki'], 6), 6) if b.g > .1 else 5
    r = r * (2 * np.pi / n / np.sin(2 * np.pi / n)) ** .5 if n < p['boki'] else r
    b.m.waga = G.dol if p['idzie_z'] == 'dol' else G.gora
    h = np.array([h0, h1]) if b.g > .3 or p['idzie_z'] == 'dol' else np.array([-abs(h1), abs(h1)])  # z daleka bęben jest jednym walcem
    f = p.get('faza', 0.) if b.g > .5 else 0.
    if p['idzie_z'] == 'dol':
        rz, dna = [(h[0], r), (h[1], r)], (False, False)
    elif b.g > .3:
        z = np.sign(h[1])
        rz, dna = [(h[0], r), (h[1] - z * f, r)] + ([(h[1], r - f)] if f else []), (p['rola'], p['rola'])
    else:
        rz, dna = [(h[0], r), (h[1], r)], (p['rola'], p['rola'])
    b.m.przekroje(np.stack([_okrag(G, n, q, x) for x, q in rz]), p['rola'], dna)
    b.wezly[p['id']] = dict(r=r, h=h)
    if b.g > .3:
        _lacznik(b, p, h)


def _lacznik(b, p, h):
    """Płaskownik od tarczy do kołnierza, schowany oboma końcami."""
    G, d = b.G, p['do_kolnierza']
    a, g, t = G.baza(d)
    s, k0, k1 = np.sign(d), .010, abs(d) - .001
    o = G.o + a * s * (k0 + k1) / 2 + G.OS * h.mean()
    b.m.bryla(*_pret(o, a, G.OS, np.cross(a, G.OS), (k1 - k0, abs(h[1] - h[0]) - .004, p['lacznik'])), [None, None] + [p['rola']] * 4)


def _pret(o, e1, e2, e3, w):
    x, y, z = A(w) / 2
    v = [o + e1 * i * x + e2 * j * y + e3 * k * z for i in (-1, 1) for j, k in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return A(v), [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def zaslepka(b, p):
    """Barwny środek tarczy: sworzeń, na którym obraca się staw."""
    G, k = b.G, b.wezly[p['na']]
    n = max(b.n(p['boki'], 5), 5)
    b.m.waga = G.gora
    for z in ((np.sign(k['h'][1]),) if b.g > .3 else (-1, 1)):
        h = z * abs(k['h'][1])
        rz = [(h - z * .002, p['srednica'] / 2), (h + z * p['wystaje'], p['srednica'] / 2 - (.002 if b.g > .5 else 0))]
        b.m.przekroje(np.stack([_okrag(G, n, r, x) for x, r in rz]), p['rola'], (False, p['rola']))


TYPY = {'kolnierz': kolnierz, 'tarcza': tarcza, 'zaslepka': zaslepka}


def staw(b, p):
    TYPY[p['typ']](b, p)


def zaloz(osoba, G, ciecia):
    """Wycina skórę między cięciami, a pas przy każdym z nich usztywnia: obejma i skóra pod nią ruszają się razem."""
    d0, d1 = sorted(c['d'] for c in ciecia)
    s = {c['d']: c['sztywne'] for c in ciecia}
    a0, a1 = G.ku_dloni[-1], G.ku_dloni[1]
    blisko = lambda q: (np.linalg.norm(q - G.o, axis=1) < .16)
    osoba.tnij(lambda n: 'Body_00_SKIN' in n, [(-a0, float(-a0 @ G.o - d0)), (a1, float(a1 @ G.o + d1))], blisko)
    for q in osoba.prym:
        if not any(k in q['mat'] for k in ('Body_00_SKIN', 'CLOTH')):
            continue
        kosci = osoba.kosci(q['skora'])
        if G.gora not in kosci or G.dol not in kosci:
            continue
        ig, id_ = kosci.index(G.gora), kosci.index(G.dol)
        x = q['P'] - G.o
        for d, kosc, a in ((d0, ig, a0), (d1, id_, a1)):
            t = np.abs(x @ a) - abs(d)
            po = (np.sign(x @ a) == np.sign(d)) & (np.linalg.norm(x - np.outer(x @ a, a), axis=1) < .09)
            on = np.flatnonzero(po & (t < s[d]) & np.isin(q['J'], (ig, id_)).any(1))
            if not len(on):
                continue
            u = np.clip((t[on] - .02) / (s[d] - .02), 0, 1)
            u = (u * u * (3 - 2 * u))[:, None]  # przy cięciu 0: cała waga na jednej kości
            j, w = q['J'][on].astype(int), q['W'][on].astype(float)
            # Waga drugiej kości stawu przechodzi na tę, z którą idzie obejma.
            druga = j == (id_ if kosc == ig else ig)
            oddane = (w * druga * (1 - u)).sum(1)
            w = np.where(druga, w * u, w)
            gdzie = np.where((j == kosc).any(1), (j == kosc).argmax(1), np.where(druga.any(1), druga.argmax(1), w.argmin(1)))
            i = np.arange(len(on))
            zamiana = j[i, gdzie] != kosc
            # Miejsce po drugiej kości: gdy obejma nie miała jeszcze wagi, zajmuje najsłabszy wpis.
            wolny = np.where(zamiana, w.argmin(1), gdzie)
            w[i, wolny] = np.where(zamiana, oddane, w[i, wolny] + oddane)
            j[i, wolny] = np.where(zamiana, kosc, j[i, wolny])
            q['J'] = q['J'].copy()
            q['W'] = q['W'].copy()
            q['J'][on], q['W'][on] = j.astype(q['J'].dtype), (w / w.sum(1, keepdims=True)).astype(q['W'].dtype)
