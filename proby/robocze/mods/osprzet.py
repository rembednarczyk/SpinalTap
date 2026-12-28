"""Rodzaje części `plyta` (płat w układzie gniazda) i `oprawa` (trzyma coś: listwę, zawias, zamek, śrubę, ładunek)."""
import numpy as np

from atlas import PANELE
from bryly import unit

A = np.asarray


def obrys(p, n):
    """Punkty wypukłego obrysu płyty (x do przodu, y w górę), środek w (0, 0), wysokość schodząca w dół o `zejscie`."""
    a, h, k = p['dlugosc'] / 2, p['szer'] / 2, p['obrys']
    if k == 'owal':
        t = np.arange(n) * 2 * np.pi / n
        q = np.stack([a * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .8, h * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .8], 1)
    elif k == 'szesciokat':
        q = A([(a, h * .28), (a * .52, h), (-a * .52, h), (-a, h * .28), (-a * .55, -h), (a * .55, -h)])
    elif k == 'prostokat':
        c = .012
        q = A([(a, -h + c), (a, h - c), (a - c, h), (-a + c, h), (-a, h - c), (-a, -h + c), (-a + c, -h), (a - c, -h)])
        if n < 8:
            q = A([(a, -h), (a, h), (-a, h), (-a, -h)])
    else:  # łezka wzdłuż pasm włosów, węższa ku tyłowi
        t = np.arange(n) * 2 * np.pi / n
        q = np.stack([a * np.cos(t), h * np.sin(t) * (1 + .22 * np.cos(t))], 1)
    if k == 'szesciokat' and n > 6:  # środek boku pozwala płycie iść za krzywizną głowy
        q = np.stack([q, (q + np.roll(q, -1, 0)) / 2], 1).reshape(-1, 2)
    o = np.radians(p.get('obrot', 0.))
    q = q @ A([[np.cos(o), np.sin(o)], [-np.sin(o), np.cos(o)]])
    return q + [p.get('dx', 0.), p.get('dy', 0.)]


def gladka(G, q, co):
    """Promień głowy pod obrysem wygładzony kwadratowo i podniesiony tak, że nigdzie nie schodzi pod powierzchnię."""
    x0, y0, x1, y1 = *q.min(0), *q.max(0)
    x, y = (v.ravel() for v in np.meshgrid(np.linspace(x0, x1, 7), np.linspace(y0, y1, 7)))
    c = q.mean(0)
    baza = lambda x, y: np.stack([np.ones_like(x), x - c[0], y - c[1], (x - c[0]) ** 2, (x - c[0]) * (y - c[1]), (y - c[1]) ** 2], -1)
    r = G.r(x, y, co)
    w = np.linalg.lstsq(baza(x, y), r, rcond=None)[0]
    nad = max(0., float((r - baza(x, y) @ w).max()))
    return lambda x, y: baza(A(x, float), A(y, float)) @ w + nad


def klapa(b, p):
    """Pokrywa na czaszce: ściana od skóry, faza, wierzch, jedna szczelina i wieko."""
    G = b.G
    q = obrys(p, b.n(p['boki'], 4))
    c, r = q.mean(0), gladka(G, q, 'glowa')
    pkt = lambda k, h: G.srodek + G.kier(*(c + (q - c) * k).T) * (r(*(c + (q - c) * k).T) + h)[:, None]
    dol = lambda k: G.srodek + G.kier(*(c + (q - c) * k).T) * (np.minimum(G.r(*(c + (q - c) * k).T, 'czaszka'), r(*(c + (q - c) * k).T)) - .002)[:, None]
    h, f = p['wysokosc'], p['faza']
    kf = 1 - f / (p['szer'] / 2)
    if b.g > .5 and p['szczelina']:
        ks = p['wieko']
        kw = ks - p['szczelina'] / (p['szer'] / 2)
        rzedy = [dol(1.), pkt(1., h - f), pkt(kf, h), pkt(ks, h), pkt(ks - .004, h - .0035), pkt(kw + .004, h - .0035), pkt(kw, h)]
        role, k_wieka = ['boczna', 'boczna', 'rama', 'czern', 'czern', 'wieko'], kw
    elif b.g > .3 and p['szczelina']:  # szczelina jako płaska kreska
        k_wieka = p['wieko'] - .05
        rzedy, role = [dol(1.), pkt(1., h), pkt(p['wieko'], h), pkt(k_wieka, h)], ['boczna', 'rama', 'czern']
    elif b.g > .5:
        rzedy, role, k_wieka = [dol(1.), pkt(1., h - f), pkt(kf, h)], ['boczna', 'boczna'], kf
    else:
        rzedy, role, k_wieka = [dol(1.), pkt(1., h)], ['boczna'], 1.
    nazwy = {'boczna': p['rola_boku'], 'rama': p['rola'], 'czern': 'czern', 'wieko': p['rola']}
    n = len(q)
    v = [x for w in rzedy for x in w]
    f_, rr = [], []
    for i, rola in enumerate(role):
        for j in range(n):
            f_.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
            rr.append(nazwy[rola])
    # Spód klapy leży w czaszce i nikt go nie widzi, więc go nie ma.
    # Wierzch wieka: pierścień pośredni i środek, żeby szedł za krzywizną.
    ost, hw = len(rzedy) - 1, h
    lo, hi = q.min(0), q.max(0)
    uv = lambda P: b.m.atlas.panel(b.m.atlas.zlobki(b.m.paleta[1]) if p['panel'] == 'zlobki' else p['panel'], (P[:, 0] - lo[0]) / (hi[0] - lo[0]), 1 - (P[:, 1] - lo[1]) / (hi[1] - lo[1]))
    ks_ = [k_wieka] + ([k_wieka * .5] if b.g > .5 else [])
    poz = [c + (q - c) * k for k in ks_] + [c[None]]
    if len(ks_) > 1:
        v += list(pkt(ks_[1], hw))
    v.append((G.srodek + G.kier(*c) * (r(*c) + hw)))
    for i in range(len(ks_)):
        a0 = (ost + i) * n
        for j in range(n):
            J = (j + 1) % n
            if i + 1 < len(ks_):
                f_.append((a0 + j, a0 + J, a0 + n + J, a0 + n + j))
                rr.append(uv(A([poz[i][j], poz[i][J], poz[i + 1][J], poz[i + 1][j]])) if p.get('panel') else p.get('rola_wieka', p['rola']))
            else:
                f_.append((a0 + j, a0 + J, len(v) - 1))
                rr.append(uv(A([poz[i][j], poz[i][J], poz[-1][0]])) if p.get('panel') else p.get('rola_wieka', p['rola']))
    if b.g < .1:  # wierzch bez środka
        f_, rr, v = [*f_[:n], tuple(range(n, 2 * n))], [*rr[:n], p.get('rola_wieka', p['rola'])], v[:-1]
    b.m.bryla(A(v), f_, rr)
    b.wezly[p['id']] = dict(q=q, c=c, r=r, h=h, lo=lo, hi=hi)
    m = p['luz_wlosow']
    d = q - c
    b.ciecia.append(dict(co='wlosy', plaszczyzny=G.plaszczyzny(c + d * (1 + m / np.linalg.norm(d, axis=1, keepdims=True)))))


def szrama(b, p):
    """Blizna przez włosy: wygolony pas i płaska kreska na skórze."""
    G, k = b.G, b.wezly[p['przy']]
    x0, y0 = k['lo'][0] + p['dx'], k['hi'][1] - .004
    a = np.radians(p['kat'])
    e, w = A([np.cos(a), np.sin(a)]), A([-np.sin(a), np.cos(a)])
    s = np.linspace(0, p['dlugosc'], b.n(5, 2))
    os = A([x0, y0]) + np.outer(s, e) + np.outer(np.sin(s / p['dlugosc'] * np.pi) * .004, w)
    rz = []
    for i, o in enumerate(os):
        z = p['szer'] / 2 * (1 if i < len(os) - 1 else .4)
        l, r = o + w * z, o - w * z
        q = A([l, o, r])
        rz.append(G.srodek + G.kier(*q.T) * (G.r(*q.T, 'czaszka') + [.0002, .0032, .0002])[:, None])
    b.m.przekroje(np.stack(rz), 'styk-skory')
    m = p['szer'] / 2 + p['luz_wlosow']
    b.ciecia.append(dict(co='wlosy', plaszczyzny=G.plaszczyzny([os[0] - e * .01 + w * m, os[0] - e * .01 - w * m, os[-1] + e * .004 - w * m * .5, os[-1] + e * .004 + w * m * .5])))


def naklejka(b, p):
    """Numer albo tabliczka na leju: płat 0,8 mm nad jego powierzchnią."""
    if b.g < .3:
        return
    G, pr = b.G, b.wezly[p['przy']]['sciana']
    rogi, us = b.wezly[p['przy']]['rogi'] % 360, p['odcinek']
    ka = np.sort(np.concatenate([p['katy'], rogi[(rogi > p['katy'][0] + 4) & (rogi < p['katy'][1] - 4)]]))
    n = len(ka)
    g = np.stack([G.punkt(u, ka, pr(u, ka) + .0012) for u in us])
    d = np.stack([G.punkt(u, ka, pr(u, ka) - .001) for u in us])
    r = np.stack([d[0], g[0], g[1], d[1]], 1)
    lu = lambda i: ((ka[i] - ka[0]) / (ka[-1] - ka[0]), (ka[i + 1] - ka[0]) / (ka[-1] - ka[0]))

    def rola(i, j):
        if j != 1:
            return p['rola']
        # Napis czyta się z zewnątrz: u rośnie w prawo patrzącego.
        a, c = (1 - t for t in lu(i)) if G.znak < 0 else lu(i)
        return b.m.atlas.panel(p['panel'], (a, a, c, c), (0, 1, 1, 0))
    b.m.przekroje(r, rola)


def tabliczka(b, p):
    """Pole z numerem na wieku klapy, 1,6 mm nad nim, wygięte razem z nim."""
    G, k = b.G, b.wezly[p['przy']]
    a, w, y = p['szer'] / 2, p['wys'] / 2, k['c'][1] + p['y'] * (k['hi'][1] - k['lo'][1]) / 2
    xs = np.linspace(-a, a, b.n(5, 2)) + k['c'][0]
    n = len(xs)
    rz = [[(x, y - w, -.001) for x in xs], [(x, y - w, .0016) for x in xs], [(x, y + w, .0016) for x in xs], [(x, y + w, -.001) for x in xs]]
    q = A(rz).transpose(1, 0, 2)
    v = G.srodek + G.kier(q[..., 0], q[..., 1]) * (k['r'](q[..., 0], q[..., 1]) + k['h'] + q[..., 2])[..., None]

    def rola(i, j):
        if j != 1:
            return p['rola']
        # Oś x gniazda biegnie do przodu; z prawej strony głowy czyta się ją od prawej do lewej.
        u = [(1 - t if G.znak < 0 else t) for t in (i / (n - 1), i / (n - 1), (i + 1) / (n - 1), (i + 1) / (n - 1))]
        return b.m.atlas.panel(p['panel'], u, (1, 0, 0, 1))
    b.m.przekroje(v, rola)


def poduszka(b, p):
    """Poduszka między ubraniem a ramą: spód leży na ubraniu, wierzch dotyka ramy."""
    G, (a, h) = b.G, (p['szer'] / 2, p['wys'] / 2)
    for x in p['x'] if b.g > .1 else [0.]:  # z 45 m para poduszek z boku to jedna
        X, Y = A([-a, a, a, -a]) + x, A([-h, -h, h, h]) + p['y']
        z = G.powierzchnia(X, Y) - .003
        d = np.stack([X, G.bark[1] + Y, z], 1)
        g = G.punkt(X * 1., Y, p['do'])
        zw = lambda q, k: q.mean(0) + (q - q.mean(0)) * k
        if b.g > p.get('pelna_od', .3):  # miękka poduszka na ubraniu i węższy wspornik do ramy
            t = d + [0, 0, p['grubosc']]
            b.m.przekroje(np.stack([d, t, zw(t, .5), zw(g, .5)]), lambda i, j: p['rola'] if i < 2 else p['rola_wspornika'], (False, False))
        else:
            b.m.przekroje(np.stack([zw(d, .75), zw(g, .5)]), p['rola'], otwarte=True)


PLYTY = {'klapa': klapa, 'szrama': szrama, 'naklejka': naklejka, 'tabliczka': tabliczka, 'poduszka': poduszka}


def plyta(b, p):
    PLYTY[p['typ']](b, p)


def _na_klapie(b, k, x, y):
    """Punkt na wierzchu klapy i osie: normalna, do przodu, w górę."""
    G = b.G
    o = G.srodek + G.kier(x, y) * (float(k['r'](x, y)) + k['h'])
    n = G.kier(x, y)
    gora = unit(G.gora - n * (G.gora @ n))
    return o, n, np.cross(n, gora), gora


def zawias(b, p):
    k = b.wezly[p['przy']]
    o, n, e, g = _na_klapie(b, k, k['c'][0], k['hi'][1] - p['srednica'] * p.get('wciecie', .8))
    dl, r = p['dlugosc'], p['srednica'] / 2
    for i, (a, c) in enumerate(((-.5, -.18), (-.14, .14), (.18, .5)) if b.g > .5 else ((-.5, .5),)):
        b.m.walec(o + e * dl * a + n * r * .2, o + e * dl * c + n * r * .2, r, b.n(8, 5), p['rola'] if i != 1 else p['rola2'])


def zamek(b, p):
    k = b.wezly[p['przy']]
    o, n, e, g = _na_klapie(b, k, k['c'][0] + p.get('dx', 0.), k['lo'][1] + p.get('od_dolu', .008))
    a = np.radians(p.get('obrot', 0.))
    e, g = e * np.cos(a) + g * np.sin(a), g * np.cos(a) - e * np.sin(a)
    b.m.klocek(o + n * p['wys'] * .25, e, g, n, (p['dlugosc'], p['szer'], p['wys'] * 1.5), p['rola'], p['wys'] * .4)
    if p.get('szpara') and b.g > .5:
        b.m.klocek(o + n * p['wys'], e, g, n, (p['dlugosc'] * .5, p['szer'] * .22, p['wys'] * .1), 'czern')


def klamry(b, p):
    """Klamry na rogach klapy: jedna noga na płycie, druga na czaszce."""
    k, G = b.wezly[p['przy']], b.G
    a = (k['hi'] - k['lo']) / 2
    for i, (sx, sy) in enumerate(((.62, 1), (-.62, 1), (-.62, -1), (.62, -1))[:p['ile']]):
        x, y = k['c'][0] + a[0] * sx, k['c'][1] + a[1] * sy
        o, n, e, g = _na_klapie(b, k, x, y)
        skos = np.radians(p.get('skos', 0.) * (1 if i % 2 else -1))
        g2 = g * np.cos(skos) + e * np.sin(skos)
        b.m.klocek(o + n * .0015, np.cross(g2, n), g2, n, (p['szer'], p['dlugosc'], .005), p['rola'], .0015)
        if b.g < .5:
            continue
        d = o + g2 * sy * (p['dlugosc'] / 2 - .003)
        gl = float(np.linalg.norm(d - G.srodek)) - float(G.r(x, y, 'czaszka')) + .001
        b.m.klocek(d - n * gl / 2, np.cross(g2, n), g2, n, (p['szer'], .005, gl), p['rola'])


def na_torze(k, u):
    """Punkt i osie w miejscu `u` listwy, także między jej przekrojami: element nie przeskakuje, gdy wersja z daleka ma ich mniej."""
    return tuple(A([np.interp(u, k['s'], k[q][:, i]) for i in range(3)]) for q in ('x', 'nor', 'st', 'bok'))


def miejsca(b, p, k):
    """Miejsca na listwie: `u` to ułamek jej długości, `na_leju` ułamek podudzia tam, gdzie listwa leży na leju."""
    return p['u'] if 'u' in p else [(u - p['od_gory']) * b.G.dl / k['dl'] for u in p['na_leju']]


def sruby(b, p):
    """Łby śrub na klapie, zacisku albo listwie; `gdzie`: ułamki połowy wymiaru (klapa) albo (s, w poprzek) na listwie."""
    k = b.wezly[p['przy']]
    gdzie = [(u, w) for u in miejsca(b, p, k) for w in p['w_poprzek']] if 'w_poprzek' in p else p['gdzie']
    for u, w in gdzie:
        if 'q' in k:
            a = (k['hi'] - k['lo']) / 2
            o, n, *_ = _na_klapie(b, k, k['c'][0] + a[0] * u, k['c'][1] + a[1] * w)
        else:
            o, n, _, e = na_torze(k, u)
            o = o + e * w + n * p['nad']
        b.m.walec(o - n * p.get('glebiej', .003), o + n * p['wys'], p['srednica'] / 2, b.n(6, 4), p['rola'])


def zacisk(b, p):
    """Obejma: trzyma listwę przy leju; sięga od osi leja za listwę."""
    k, G = b.wezly[p['przy']], b.G
    for u in miejsca(b, p, k):
        o, n, t, e = na_torze(k, u)
        gl = p['do_osi'] + p['za']
        b.m.klocek(o + n * (p['za'] - gl / 2), e, t, n, (p['szer'], p['wys'], gl), p['rola'], .003, chudszy=.0018)


def ladunek(b, p):
    """To, co wisi na ramie: skrzynka, torba, kontener albo futerał, zawsze oparte o zaczep na dole ramy."""
    LADUNKI[p['wklad']](b, p)
    if b.g > .3:
        d = p['y0'] - .006
        b.m.klocek(b.G.punkt(0, d, p['od'] + p['glebokosc'] * .42), (1, 0, 0), (0, 1, 0), (0, 0, 1), (p['szer'] * .7, .012, p['glebokosc'] * .84 + .02), p['rola_zaczepu'])


def _pudlo(b, p, rog, brzuch=0., role=None):
    """Pudło ze ściętymi pionowymi rogami: rzędy w górę, panele z tyłu i na bokach."""
    G, a, c = b.G, p['szer'] / 2, p['glebokosc'] / 2
    H, o = p['wysokosc_ladunku'], p['od'] + c
    q = A([(-a + rog, c), (a - rog, c), (a, c - rog), (a, -c), (-a, -c), (-a, c - rog)]) if rog and b.g > .1 else A([(-a, c), (a, c), (a, -c), (-a, -c)])
    y = [0, .02, .5, .98, 1] if b.g > .5 else [0, 1]
    k = [.965, 1, 1 + brzuch, 1, .965] if b.g > .5 else [1, 1]
    rz = np.stack([G.punkt(q[:, 0] * s, p['y0'] + H * w, o + q[:, 1] * s) for w, s in zip(y, k)])
    n = len(q)
    tyl, prawy, lewy = (0, 2, 4) if n == 6 else (0, 1, 3)
    bok = p['panel'] + '-bok' if p['panel'] + '-bok' in PANELE else p['panel']

    def rola(i, j):
        v0, v1 = 1 - y[i], 1 - y[i + 1]
        if j == tyl:
            return b.m.atlas.panel(p['panel'], (0, 1, 1, 0), (v0, v0, v1, v1))
        if j in (prawy, lewy):
            return b.m.atlas.panel(bok, (0, 1, 1, 0), (v0, v0, v1, v1))
        return p['rola']
    b.m.przekroje(rz, rola, (p['rola'], p['rola_gory']))
    return o


def skrzynka(b, p):
    # Z daleka burta jest częścią pudła, a z towaru zostaje to, co najbardziej wystaje.
    o = _pudlo(b, p if b.g > .3 else dict(p, wysokosc_ladunku=p['wysokosc_ladunku'] + .025), 0.)
    if b.g < .3:
        for x, z, r, h in ((.10, .03, .038, .085), (-.07, .02, .066, .05))[:2 if b.g > .1 else 1]:
            b.m.klocek(b.G.punkt(x, p['y0'] + p['wysokosc_ladunku'] + h / 2, o + z), (1, 0, 0), (0, 1, 0), (0, 0, 1), (r, h, r), 'oslona2')
    G, a, c, y = b.G, p['szer'] / 2, p['glebokosc'] / 2, p['y0'] + p['wysokosc_ladunku']
    if b.g > .3:  # burta nad wnętrzem i towar
        for x, z, dx, dz in ((0, c - .007, 2 * a, .014), (0, -c + .007, 2 * a, .014), (a - .007, 0, .014, 2 * c - .028), (-a + .007, 0, .014, 2 * c - .028)):
            b.m.klocek(G.punkt(x, y + .012, o + z), (1, 0, 0), (0, 1, 0), (0, 0, 1), (dx, .026, dz), p['rola'])
        for i, (x, z, r, h, rola) in enumerate(((-.07, .02, .038, .05, 'oslona'), (.03, -.02, .045, .035, 'wymiana'), (.10, .03, .022, .085, 'oslona2'))):
            b.m.walec(G.punkt(x, y - .01, o + z), G.punkt(x + .004, y + h, o + z), r, b.n(8, 5), rola)


def torba(b, p):
    o = _pudlo(b, p if b.g > .3 else dict(p, wysokosc_ladunku=p['wysokosc_ladunku'] + .006), .03, .03)
    if .1 < b.g < .3:  # uchwyt z daleka: jeden klocek
        b.m.klocek(b.G.punkt(0, p['y0'] + p['wysokosc_ladunku'] + .02, o), (1, 0, 0), (0, 1, 0), (0, 0, 1), (.10, .034, .022), 'tasma')
    G, y = b.G, p['y0'] + p['wysokosc_ladunku']
    if b.g > .3:
        b.m.klocek(G.punkt(0, y + .004, o), (1, 0, 0), (0, 0, 1), (0, 1, 0), (p['szer'] * .8, p['glebokosc'] * .7, .012), p['rola'], .004)
        u = A([(-.05, 0), (-.045, .03), (.045, .03), (.05, 0)])
        x = G.punkt(u[:, 0], y + .006 + u[:, 1], o)
        for i in range(3):
            d = unit(x[i + 1] - x[i])
            b.m.klocek((x[i] + x[i + 1]) / 2, d, (0, 0, 1), np.cross(d, (0, 0, 1)), (np.linalg.norm(x[i + 1] - x[i]) + .004, .022, .006), 'tasma')


def kontener(b, p):
    o = _pudlo(b, p, .016)
    G, a, c = b.G, p['szer'] / 2, p['glebokosc'] / 2
    if b.g > .3:
        for y in (p['y0'] + .012, p['y0'] + p['wysokosc_ladunku'] - .012):
            for s in (-1, 1):
                b.m.klocek(G.punkt(s * (a - .014), y, o + c - .010), (1, 0, 0), (0, 1, 0), (0, 0, 1), (.036, .030, .030), 'stal', .005)


def futeral(b, p):
    """Futerał instrumentu: dwa brzuśce i talia, zwężenie ku górze."""
    G, a, c, H = b.G, p['szer'] / 2, p['glebokosc'] / 2, p['wysokosc_ladunku']
    t = A([0, .03, .12, .24, .35, .45, .56, .66, .76, .88, 1])
    w = A([.50, .82, 1., .96, .70, .66, .78, .74, .40, .33, .27])
    k = [*range(11)] if b.g > .3 else [0, 2, 7, 10] if b.g > .1 else [1, 9]
    t, w = t[k] * 1., w[k]
    t[0], t[-1] = 0, 1
    lewa = np.stack([w * a, t * H], 1)
    q = np.concatenate([lewa, (lewa * [-1, 1])[::-1]])
    o, s = p['od'] + c, A([0, H * .45])
    rz, ks = [], ((-c, .93), (-c + .014, 1.), (c - .02, 1.), (c, .86)) if b.g > .5 else ((-c, 1.), (c, .95))
    for z, k in ks:
        r = s + (q - s) * k
        rz.append(G.punkt(r[:, 0], p['y0'] + r[:, 1], o + z))
    v = np.concatenate(rz)
    m = len(q)
    f = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(rz) - 1) for j in range(m)]
    rr = [p['rola']] * len(f)
    # Przód futerału jest przy ramie: z daleka zasłaniają go plecy.
    v = np.concatenate([v, G.punkt(A([0., 0.]), p['y0'] + s[1], A([o - c, o + c]))])
    u = lambda x: b.m.atlas.panel(p['panel'], .5 + x[:, 0] / a / 2.1, 1 - (x[:, 1] / H) * .96 - .02)
    for j in range(m):
        J = (j + 1) % m
        f += [(J, j, len(v) - 2)] * (b.g > .3) + [((len(rz) - 1) * m + j, (len(rz) - 1) * m + J, len(v) - 1)]
        rr += [p['rola']] * (b.g > .3) + [u(A([q[j], q[J], s]))]
    b.m.bryla(v, f, rr)
    if b.g > .5:
        for y, x in ((.18, .99), (.61, .76)):
            for z in (-1, 1):
                b.m.klocek(G.punkt(z * a * x * .97, p['y0'] + H * y, o), (0, 1, 0), (0, 0, 1), (z, 0, 0), (.030, .034, .012), 'zloto')


LADUNKI = {'skrzynka-z-targu': skrzynka, 'torba-termiczna': torba, 'kontener-z-numerem': kontener, 'futeral-instrumentu': futeral}


def spawy(b, p):
    """Zgrubienia spawu w miejscach, gdzie poprzeczka wchodzi w szynę."""
    for x, y in A(p['gdzie'])[:p['ile']]:
        o = b.G.punkt(x, y, p['h'])
        b.m.walec(o - [p['srednica'] * .45, 0, 0], o + [p['srednica'] * .45, 0, 0], p['srednica'] / 2, b.n(6, 4), p['rola'])


def belka(b, p):
    """Prosta belka ramy: `srodek` (x, y, h), wymiary wzdłuż x, y i w tył."""
    b.belki[p['id']] = lambda xx: b.G.punkt(xx, p['y'], p['h'])
    for x in p.get('x', [0.]):
        o = b.G.punkt(x, p['y'], p['h'])
        a = np.radians(p.get('obrot', 0.))
        if b.g > .1:
            b.m.klocek(o, (np.cos(a), np.sin(a), 0), (-np.sin(a), np.cos(a), 0), (0, 0, 1), p['wym'], p['rola'], p.get('faza', 0.), chudszy=min(p.get('faza', 0.), .0018))
        else:  # z 45 m bez końców
            w = A(p['wym']) / 2
            k = int(np.argmax(w))
            i, j = [q for q in range(3) if q != k]
            e = np.eye(3) * w
            rg = A([e[i] + e[j], e[j] - e[i], -e[i] - e[j], e[i] - e[j]])
            b.m.przekroje(np.stack([o - e[k] + rg, o + e[k] + rg]), p['rola'], otwarte=True)


def klamra(b, p):
    """Klamra na końcu pasa: obejmuje belkę ramy razem z taśmą."""
    G, k = b.G, b.wezly[p['przy']]
    for i in (0, -1):
        o = k['x'][i] / [G.szer, 1, 1]
        b.m.klocek(o, (1, 0, 0), (0, 1, 0), (0, 0, 1), p['wym'], p['rola'])


OPRAWY = {'klamra': klamra, 'zawias': zawias, 'zamek': zamek, 'klamry': klamry, 'sruba': sruby, 'zacisk': zacisk, 'ladunek': ladunek, 'spaw': spawy, 'belka': belka}


def oprawa(b, p):
    OPRAWY[p['typ']](b, p)
