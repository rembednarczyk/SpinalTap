"""Pasek klapy, sznurek, uchwyt, szelki i ich klamerki."""
import numpy as np

from bryly import unit
from worek import gladko, ramka, rura, st, tasma, wzdluz

A = np.asarray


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


def przekroj(w, g):
    """Przekrój szelki: wypukły wierzch i cieńsze brzegi."""
    return A([(-w * .5, -g * .38), (-w * .36, g * .5), (w * .36, g * .5), (w * .5, -g * .38), (0, -g * .5)])


def tor(b, p):
    """Punkty szelki, styczne, wektor w poprzek i na zewnątrz."""
    G = b.G
    xs = [p['bok'] * p['pas'][k] * G.szer for k in ('x_gora', 'x_dol')]
    konce = [b.belki[k](x) for k, x in zip(p['kotwy'], xs)]
    ile = p['odcinki'] if b.g > .3 else p['najdalej'] if b.g < .1 else p['odcinki_pasa_dal']
    x, st, nor = G.pas(p['bok'], dict(p['pas'], szerokosc=p['szerokosc']), ile, konce)
    # Nad ubraniem środek szelki, a przy worku dokładnie miejsce, z którego wychodzi: tam idzie za workiem, dalej za ubraniem.
    od_konca = lambda q: np.minimum(*(np.linalg.norm(q - x[i], axis=1) for i in (0, -1)))
    udzial = gladko(1 - od_konca(x) / .045)
    x = x + nor * ((p['grubosc'] / 2 + p['odsuniecie']) * (1 - udzial))[:, None]

    def waga(q):
        sztywno = gladko(1.25 - od_konca(q) / .07)
        return [{k: w.get(k, 0.) * (1 - s) + r.get(k, 0.) * s for k in {**w, **r}} for w, r, s in zip(G.waga(q), b.nosna(q), sztywno)]
    b.m.waga = waga
    return x, st, np.cross(st, nor), nor


def szelka(b, p):
    """Szelka od góry worka przez bark, przodem do pachy i bokiem do dna: szeroka wyściółka, za klamerką wąska taśma."""
    x, st, bok, nor = tor(b, p)
    k = len(x)
    s = np.linspace(0., 1., k)
    szer, gr = (p[a] * np.interp(s, *p[z]) for a, z in (('szerokosc', 'zwezenie'), ('grubosc', 'grubienie')))
    if b.g > .5:
        q = [przekroj(szer[i], gr[i]) for i in range(k)]
        r = np.stack([x[i] + np.outer(v[:, 0], bok[i]) + np.outer(v[:, 1], nor[i]) for i, v in enumerate(q)])
        szew = wzdluz(b, x, p['panel'], .080)
        b.m.przekroje(r, lambda i, j: szew(i, j) if j == 1 else p['rola'])
    else:
        v = np.stack([x + bok * z * szer[:, None] / 2 + nor * gr[:, None] / 2 for z in (-1, 1)], 1).reshape(-1, 3)
        b.m.bryla(v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k - 1)], p['rola'], np.cross(v[1] - v[0], v[3] - v[0]) @ nor[0] < 0)
    b.wezly[p['id']] = dict(x=x, st=st, bok=bok, nor=nor)
