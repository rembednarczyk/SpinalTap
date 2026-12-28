"""Rodzaje części: `kolnierz`, `skorupa`, `kabel` (tu) oraz `plyta` i `oprawa` (`osprzet.py`). Każdy dostaje gotowe wartości z `polacz.py`.

Gęstość jest liczbą 0-1: z niej wynika podział obwodu, liczba przekrojów i to, które drobiazgi w ogóle powstają. Znak rozpoznawczy zostaje zawsze.
"""
import numpy as np

import osprzet
import plecak
import staw
from bryly import Siatka, unit
from gniazda import GNIAZDA

A = np.asarray


class Budowa:
    """Siatka jednej modyfikacji w trakcie budowy: gniazdo, gęstość, węzły części, na których wiszą następne, i cięcia ciała."""

    def __init__(self, siatka, gniazdo, gestosc):
        self.m, self.G, self.g = siatka, gniazdo, gestosc
        self.wezly, self.ciecia, self.na, self.pomin = {}, [], {}, []
        self.nosna = gniazdo.kosc  # waga tego, co niesie końce pasów: kość ramy albo funkcja wysokości miękkiego plecaka
        self.belki = {}  # osie belek ramy po zwężeniu: x -> punkt, do którego dochodzi pas

    def n(self, pelna, najmniej):
        """Liczba podziałów przy tej gęstości: pole siatki spada z kwadratem podziału."""
        return max(najmniej, int(round(pelna * self.g ** .5)))


def wielokat(n, pelne):
    """O ile większy promień ma mieć obwód z `n` boków, żeby jego pole zostało takie jak przy pełnej liczbie boków: kontur nie skacze przy zmianie wersji."""
    s = lambda k: (2 * np.pi / k / np.sin(2 * np.pi / k)) ** .5
    return min(s(n) / s(pelne), 1.12) if n < pelne else 1.


def gladko(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def kolnierz(b, p):
    """Pierścień na granicy skóry i metalu: wchodzi 1,5 mm w skórę, więc szczeliny nie ma z żadnej strony."""
    n = b.n(p.get('boki', 16), 4) if b.g > .5 else p.get('boki', 16)
    kat = np.arange(n) * 360 / n
    h = p['szerokosc'] / b.G.dl / 2
    if b.g < .3:
        return
    r = b.G.r_nad(p['u'], kat)
    wej, wyj = b.G.r(p['u'], kat) - .0015, r + p['wystep']
    f = min(.3, .002 / p['szerokosc'])
    prof = [(-h, wej), (-h * (1 - 2 * f), wyj), (h * (1 - 2 * f), wyj), (h, wej)][:4 if b.g > .5 else 3]
    b.m.pierscien(np.stack([b.G.punkt(p['u'] + du, kat, q) for du, q in prof], 1), [p['rola']] * (len(prof) - 1) + [None])
    b.wezly[p['id']] = dict(u=p['u'], r=wyj, kat=kat)
    if p['blizna'] and b.g > .5:
        s = p['blizna'] / b.G.dl
        u = p['u'] - h - s / 2
        q = b.G.r_nad(u, kat)
        b.m.pierscien(np.stack([b.G.punkt(u - s / 2, kat, q - .003), b.G.punkt(u, kat, q + .0022), b.G.punkt(u + s / 2, kat, q - .003)], 1), ['styk-skory', 'styk-skory', None])
    if b.g > .5 or p['styk'] == 'klamry':
        STYKI[p['styk']](b, p, h)


def _klamry(b, p, h):
    """Klamry ściągające lej: płaskownik przechodzi z leja przez kołnierz na skórę."""
    for i in range(p['ile']):
        kat = p.get('kat0', 25.) + 360 / p['ile'] * i + (7 if i % 2 else 0)
        r = float(b.G.r(p['u'], kat)) + p['wystep']
        o = b.G.punkt(p['u'] + h * .9, kat, r + .001)
        b.m.klocek(o, b.G.os, np.cross(b.G.os, b.G.kier(kat)), b.G.kier(kat), (.046, .015, .008), p['rola_styku'], .0025)


def _sruby(b, p, h):
    for i in range(p['ile']):
        kat = p.get('kat0', 45.) + 360 / p['ile'] * i
        r = float(b.G.r(p['u'], kat)) + p['wystep']
        d = b.G.kier(kat)
        b.m.walec(b.G.punkt(p['u'], kat, r - .003), b.G.punkt(p['u'], kat, r + .004), .006, 6, p['rola_styku'])


STYKI = {'klamry': _klamry, 'sruby': _sruby, 'opaska': lambda b, p, h: None, 'bizuteria': lambda b, p, h: None}


def narozniki(p, n):
    """Kąty rogów leja. Z `polka` trzy z nich wyznaczają płaską półkę z tyłu (listwa przylega do niej całą szerokością), reszta idzie równo dookoła."""
    if not p.get('polka'):
        return np.arange(n) * 360 / n + p.get('obrot', 0.)
    a = np.degrees(np.arctan2(p['polka'], p['tyl_do']))
    m = max(n - 3, 1)
    boki = a + (360 - 2 * a) * (np.arange(m) + 1) / (m + 1) + p.get('obrot', 0.)
    return np.concatenate([[0., a] if n > 4 else [a], boki, [360 - a]])


def skorupa(b, p):
    """Lej: do cięcia skóry idzie po jej obrysie, niżej zwęża się do `dol`, a z tyłu najwyżej do `tyl_do` od osi."""
    G, (u0, u1), uc = b.G, p['odcinek'], p['ciecie']
    kat = narozniki(p, b.n(p['fasety'], 4) if b.g > .5 or b.g < .3 else int(round(p['fasety'] * .8)))
    n = len(kat)
    polka = np.degrees(np.arctan2(p.get('polka', 0.), p['tyl_do'])) + .1

    def promien(u, k):
        k = A(k, float)
        w = gladko((u - uc) / (u1 - uc)) if u > uc else 0.
        r = (1 - w) * (G.r(min(u, uc + .03), k) + p['odsuniecie']) + w * p['dol']
        c = np.cos(np.radians(k))
        tyl = gladko((c + .25) / .7)
        z = gladko((u - uc) / p['tyl_na'])
        kres = p['tyl_do'] + (G.r(uc, 0.) + p['odsuniecie'] - p['tyl_do']) * (1 - z)
        r = r * (1 - tyl) + np.minimum(r, kres) * tyl
        # Tył jest płaską półką dla listwy: stała odległość `tyl_do` od osi aż do dna.
        if u > uc:
            r = np.where(np.minimum(k % 360, -k % 360) <= polka, (1 - z) * (G.r(uc, k) + p['odsuniecie']) + z * p['tyl_do'] / np.maximum(c, .5), r)
        return r * (1 + p['krzywizna'] * np.sin(np.radians(k + 60)) * gladko((u - u0) / (u1 - u0)) * (1 - tyl))

    def sciana(u, k):
        """Promień płaskiej ściany między rogami wielokąta: na niej leży naklejka."""
        k = (A(k, float) - kat[0]) % 360 + kat[0]
        i = np.clip(np.searchsorted(kat, k, 'right') - 1, 0, n - 1)
        k0, k1 = kat[i], np.append(kat, kat[0] + 360)[i + 1]
        a, c = promien(u, k0), promien(u, k1)
        return a * c * np.sin(np.radians(k1 - k0)) / (a * np.sin(np.radians(k - k0)) + c * np.sin(np.radians(k1 - k)) + 1e-12)

    b.wezly[p['id']] = dict(promien=promien, sciana=sciana, rogi=kat, odcinek=(u0, u1))
    stopien = 0 if b.g > .5 else 1 if b.g > .3 else 2 if b.g > .1 else 3
    us = {0: [u0, uc, uc + p['tyl_na'] * .5, uc + p['tyl_na'], (uc + p['tyl_na'] + u1) / 2, u1], 1: [u0, uc + .02, uc + p['tyl_na'], u1], 2: [u0, uc + p['tyl_na'], u1], 3: [u0, u1]}[stopien]
    if p.get('splyw'):
        us = [u0, uc, p['splyw']['od']][::1 if stopien < 2 else 2]
    # Z daleka mniej boków, ale to samo pole przekroju, a kołnierz, którego już nie ma, zastępuje szerszy brzeg leja.
    szerzej = np.where(np.minimum(kat % 360, -kat % 360) <= polka, 1., wielokat(n, p['fasety']))
    rz = [G.punkt(u, kat, promien(u, kat) * szerzej) for u in us]
    if b.g < .3:
        rz[0] = G.punkt(u0 - .012, kat, promien(u0, kat) * wielokat(n, p['fasety']) + p['brzeg_z_daleka'])
    if b.g > .3:
        rz = [G.punkt(u0 + .02, kat, promien(u0, kat) - p['grubosc'])] + rz
        if not p.get('splyw'):
            rz += [G.punkt(u1 + .012, kat, promien(u1, kat) * .8)]
    if p.get('splyw'):
        rz += splyw(b, p, kat, promien, {0: 5, 1: 3, 2: 2, 3: 1}[stopien])
    # Wewnętrzna warga i denko u góry siedzą w skórze pod kołnierzem: są tylko punktami, bez ścian.
    warga, k = b.g > .3, len(rz)
    pas, dol = p.get('rola_brzegu'), p.get('splyw', {}).get('rola_konca')
    szwy = szew_boczny(p, kat) if b.g > .1 else ()  # cztery ściany z daleka: pas zakryłby pół łydki

    def rola(i, j):
        if warga and i == 0:
            return None
        if dol and i == k - 2 and b.g > .3:
            return dol
        if j in szwy:
            return b.m.atlas.panel(p['szew']['panel'], (0, 1, 1, 0), (0, 0, 1, 1))
        return pas if pas and b.g > .5 and i == 1 else p['rola']
    b.m.przekroje(np.stack(rz), rola, (False, False if dol and b.g < .3 else dol or 'rdzen2'))
    b.ciecia.append(dict(co='noga', u=p['ciecie_skory']))


def szew_boczny(p, rogi):
    """Numery ścian leja pod pasem wyrobu: po jednej z każdego boku, tej, której środek leży najbliżej podanych kątów."""
    if not p.get('szew'):
        return ()
    srodki = rogi + (np.append(rogi[1:], rogi[0] + 360) - rogi) / 2
    return {int(np.abs((srodki - k + 180) % 360 - 180).argmin()) for k in p['szew']['katy']}


def splyw(b, p, kat, promien, ile):
    """Lej na miarę nie kończy się dnem: jego przekrój przechodzi płynnie w przekrój listwy i zamyka się na niej."""
    q, G = p['splyw'], b.G
    x, st, bok, _ = G.resor(q['resor'], 60, 0., q['do'])
    nor = unit(np.cross(st, bok))
    nor *= np.sign(nor[0] @ G.tyl)
    c, s = np.cos(np.radians(kat)), np.sin(np.radians(kat))
    ks = lambda v: np.sign(v) * np.abs(v) ** .55
    out = []
    for t in np.append((np.arange(ile - 1) + 1) / ile * .94, 1.)[-ile:]:
        i, m = min(60, int(round(t * 60))), gladko(t ** .8)
        u = q['od'] + (q['lej_do'] - q['od']) * t
        a, z = q['pol_szer'] + q['zapas'], q['pol_grub'] + q['zapas']
        lej = G.punkt(u, kat, promien(min(u, p['odcinek'][1]), kat) * (1 - .25 * t))
        out.append(lej * (1 - m) + (x[i] + np.outer(ks(c) * z, nor[i]) + np.outer(ks(s) * a, bok[i])) * m)
    return out


def przekroj_listwy(w, g, f, boki):
    """Prostokąt w x g ze ściętymi rogami (boki 8) albo bez (4); kolejność: strona tylna, brzeg, strona przednia, brzeg."""
    if boki == 2:  # z daleka sama wstęga, widoczna z obu stron
        return A([(-w / 2, 0), (w / 2, 0)])
    if boki == 3:  # taśma: płaski wierzch, a spód schodzi się w ubraniu, gdzie nikt go nie widzi
        return A([(-w / 2, g / 2), (w / 2, g / 2), (0, -g / 2)])
    if boki == 5:  # szelka z wyściółką: wypukły wierzch i cieńsze brzegi
        return A([(-w * .5, -g * .38), (-w * .36, g * .5), (w * .36, g * .5), (w * .5, -g * .38), (0, -g * .5)])
    if boki == 4:
        return A([(-w, g), (w, g), (w, -g), (-w, -g)]) / 2
    a, c = w / 2, g / 2
    return A([(-a + f, c), (a - f, c), (a, c - f), (a, -c + f), (a - f, -c), (-a + f, -c), (-a, -c + f), (-a, c - f)])


def _tor(b, p):
    """Punkty, styczne, wektor w poprzek i na zewnątrz toru kabla."""
    G, t = b.G, p['tor']
    if t == 'resor':
        r = dict(p['resor'])
        n = p['odcinki_dal'] if 'odcinki_dal' in p and b.g < .3 else b.n(p['odcinki'], p.get('najmniej', 3))
        x, st, bok, dl = G.resor(r, n, p.get('od', 0.), p.get('do', 1.))
        nor = unit(np.cross(st, bok))
        nor *= np.sign(nor[0] @ G.tyl)
        return x + nor * p.get('odsuniecie', 0.), st, bok, nor, dl
    if t == 'pas':
        xs = [p['bok'] * p['pas'][k] * G.szer for k in ('x_gora', 'x_dol')]
        konce = [b.belki[k](x) if k in b.belki else None for k, x in zip(p['kotwy'], xs)]
        x, st, nor, dl = G.pas(p['bok'], dict(p['pas'], szerokosc=p['szerokosc']), p['odcinki'] if b.g > .3 else p['najdalej'] if b.g < .1 and 'najdalej' in p else p.get('odcinki_pasa_dal', 15), konce)
        # Nad ubraniem środek taśmy, a na ramie dokładnie oś belki: tam trzyma go klamra i kość ramy, dalej ubranie.
        od_konca = lambda q: np.minimum(*(np.linalg.norm(q - x[i], axis=1) for i in (0, -1)))
        udzial = gladko(1 - od_konca(x) / .045)
        x = x + nor * ((p['grubosc'] / 2 + p.get('odsuniecie', 0.)) * (1 - udzial))[:, None]

        def waga(q):
            sztywno = gladko(1.25 - od_konca(q) / .07)
            na = b.nosna(q) if callable(b.nosna) else [{b.nosna: 1.}] * len(q)
            return [{k: w.get(k, 0.) * (1 - s) + r.get(k, 0.) * s for k in {**w, **r}} for w, r, s in zip(G.waga(q), na, sztywno)]
        b.m.waga = waga
        return x, st, np.cross(st, nor), nor, dl
    q = A(p['punkty'], float)
    if p.get('rzadziej') and b.g < .3:
        q = q[p['rzadziej']]
    o = p.get('obrot', 0.)
    c, s = np.cos(np.radians(o)), np.sin(np.radians(o))
    x = G.punkt(q[:, 0] * c - q[:, 1] * s, q[:, 0] * s + q[:, 1] * c, q[:, 2])
    e = unit(np.diff(x, axis=0))
    st = unit(np.concatenate([e[:1], e[:-1] + e[1:], e[-1:]]))
    nor = np.tile([0, 0, 1.], (len(x), 1))
    nor = unit(nor - st * (nor * st).sum(1, keepdims=True))
    b.belki[p['id']] = lambda xx: A([xx, *(np.interp(xx, x[:, 0] * G.szer, x[:, i]) for i in (1, 2))])
    return x, st, np.cross(st, nor), nor, float(np.linalg.norm(np.diff(x, axis=0), axis=1).sum())


def kabel(b, p):
    if b.g < p.get('od_gestosci', 0):
        return
    x, st, bok, nor, dl = _tor(b, p)
    k = len(x)
    s = np.linspace(0., .9, k) if p.get('od') == 'styk' else np.linspace(p.get('od', 0.), p.get('do', 1.), k)
    if p['przekroj'] == 'okragly':
        n = b.n(p['boki'], 3) if b.g > .1 else 2
        a = np.arange(n) * 2 * np.pi / n + (np.pi / n if n > 2 else 0)
        kos = np.ones(k)
        kos[1:-1] = 1 / np.clip((unit(np.diff(x, axis=0))[:-1] * st[1:-1]).sum(1), .5, 1)
        r = np.stack([x[i] + p['srednica'] / 2 * (np.outer(np.cos(a), bok[i]) + np.outer(np.sin(a), nor[i])) * kos[i] for i in range(k)])
        b.m.przekroje(r, p['rola'], otwarte=n == 2)
        return
    boki = p.get('boki_listwy', 8) if b.g > .5 and p.get('faza') else (p.get('boki_tasmy', 3) if b.g > .5 else 2) if p['przekroj'] == 'tasma' else 4
    szer = p['szerokosc'] * (np.interp(s, *p['zwezenie']) if 'zwezenie' in p else np.ones(k))
    gr = p['grubosc'] * (np.interp(s, *p['grubienie']) if 'grubienie' in p else np.ones(k))
    brzeg = p.get('rola_brzegu', p['rola'])
    rola = [p['rola']] * boki if boki in (3, 5) else [p['rola'], *([brzeg] * 3), p['rola'], *([brzeg] * 3)] if boki == 8 else [p['rola'], brzeg, p['rola'], brzeg][:boki] if boki > 2 else [p['rola']]
    if p.get('panel') and b.g > .3:
        szew = plecak.wzdluz(b, x, p['panel'], .080)
        gorna = lambda i, j: szew(i, j) if j == (1 if boki == 5 else 0) else rola[j]
    else:
        gorna = rola

    def pasmo(i0, i1, lewy, prawy, role):
        if boki == 2 and p['przekroj'] == 'tasma':  # taśma z daleka: tylko wierzch, za to dwa razy gęściej
            v = np.stack([x + bok * lewy[:, None] + nor * gr[:, None] / 2, x + bok * prawy[:, None] + nor * gr[:, None] / 2], 1).reshape(-1, 3)
            f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k - 1)]
            b.m.bryla(v, f, p['rola'], np.cross(v[1] - v[0], v[3] - v[0]) @ nor[0] < 0)
            return
        r = []
        for i in range(i0, i1 + 1):
            q = przekroj_listwy(prawy[i] - lewy[i], gr[i], p.get('faza', 0.), boki)
            r.append(x[i] + np.outer(q[:, 0] + (lewy[i] + prawy[i]) / 2, bok[i]) + np.outer(q[:, 1], nor[i]))
        dna = (False if i0 == 0 and p.get('konce_schowane') else None, False if b.g < .1 and p.get('konce_schowane') else None)
        b.m.przekroje(np.stack(r), role if callable(role) else list(role), dna, otwarte=boki == 2)
    ot = p.get('otwor')
    if ot and ot['szerokosc'] and b.g > .1:
        i0, i1 = (int(np.clip(round((v - s[0]) / (s[-1] - s[0]) * (k - 1)), 1, k - 2)) for v in ot['odcinek'])
        m = ot['szerokosc'] / 2
        gesto = dict(zip(('x', 'st', 'bok', 'nor'), _tor(b, dict(p, odcinki=200, odcinki_dal=200, najmniej=200))))
        for i, v in ((i0, ot['odcinek'][0]), (i1, ot['odcinek'][1])):  # końce otworu w tym samym miejscu w każdej wersji
            x[i], nor[i], st[i], bok[i] = osprzet.na_torze(dict(gesto, s=np.linspace(s[0], s[-1], len(gesto['x']))), v)
        pasmo(0, i0, -szer / 2, szer / 2, gorna)
        pasmo(i0, i1, -szer / 2, np.full(k, -m), rola)
        pasmo(i0, i1, np.full(k, m), szer / 2, rola)
        pasmo(i1, k - 1, -szer / 2, szer / 2, gorna)
    else:
        pasmo(0, k - 1, -szer / 2, szer / 2, gorna)
    b.wezly[p['id']] = dict(x=x, st=st, bok=bok, nor=nor, s=s, dl=dl)


RODZAJE = {'kolnierz': kolnierz, 'skorupa': skorupa, 'kabel': kabel, 'plyta': osprzet.plyta, 'oprawa': osprzet.oprawa, 'plecak': plecak.plecak, 'staw': staw.staw}


def zbuduj(par, osoba, atlas, nazwa_osoby, gestosc=1., gniazdo=None):
    """Siatka modyfikacji z połączonych parametrów; zwraca (tablice, cięcia ciała, gniazdo, węzły)."""
    G = gniazdo or {**GNIAZDA, 'lokiec': staw.Lokiec}[par['gniazdo']](osoba, *([par['strona']] if par['strona'] != 'S' else []))
    m = Siatka(atlas, (par['paleta'], nazwa_osoby), gestosc > .5)
    b = Budowa(m, G, gestosc)
    znane = {'cialo'}
    for p in par['czesci']:
        # Każda część ma nośnik: ciało albo część zbudowaną wcześniej.
        if p['na'] not in znane:
            raise ValueError('%s: część %s wisi na nieznanym %s' % (par['id'], p['id'], p['na']))
        znane.add(p['id'])
        if gestosc < p.get('od_gestosci', 0) and not p.get('znak'):
            continue
        b.na[p['id']] = p['na']
        if p.get('waga') == 'plecy' and not callable(b.nosna):
            b.nosna = plecak.WagaPlecow(G, *p['zakres_wag'], p['miekkosc'])
        m.czesc(p['id'], {'ubranie': G.waga, 'plecy': b.nosna}[p['waga']] if 'waga' in p else G.kosc, p.get('znak'))
        ile = len(m.p)
        RODZAJE[p['rodzaj']](b, p)
        if getattr(G, 'szer', 1) < 1 and p.get('waga') != 'ubranie':
            m.p[ile:] = [q * [G.szer, 1, 1] for q in m.p[ile:]]
    return m.gotowa(52. if par['id'].startswith('plecak') else 38.), b.ciecia, G, b
