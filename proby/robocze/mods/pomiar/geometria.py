"""Pomiary na siatce: trójkąty, różnica bryły, przenikanie, szczelina, chód, stopień i pochylnia. Wynik w słownikach, bez progów z powietrza: progi w `PROGI`."""
import numpy as np
from scipy.spatial import cKDTree

import scena
from bryly import unit
from gniazda import promien

A = np.asarray
PROGI = dict(widok_mm=3., zasloniete_mm=8., glowa_mm=1., szczelina_mm=1., podloga_mm=20., bryla_mm=26., pas_mm=1.)
NOGA_L = ('J_Bip_L_LowerLeg', 'J_Bip_L_Foot', 'J_Bip_L_ToeBase')
RECE = tuple('J_Bip_%s_%s' % (s, k) for s in 'LR' for k in ('UpperArm', 'LowerArm', 'Hand', 'Index1', 'Index2', 'Index3', 'Little1', 'Little2', 'Little3', 'Middle1', 'Middle2', 'Middle3', 'Ring1', 'Ring2', 'Ring3', 'Thumb1', 'Thumb2', 'Thumb3'))
# Części, na których mogą kończyć się pasy stelaża.
RAMA = ('rama', 'szyny', 'poprzeczka', 'prozek', 'listwa-plecow')


def kosc_glowna(s):
    """Nazwa kości o największej wadze dla każdego wierzchołka sceny."""
    out = np.empty(len(s.p), object)
    for sk in np.unique(s.sk):
        on = s.sk == sk
        out[on] = A(s.osoba.kosci(sk), object)[s.j[on][np.arange(on.sum()), s.w[on].argmax(1)]]
    return out


def gestosc(p, t, krok=.006):
    """Punkty i normalne ścian gęsto na trójkątach."""
    x = p[t]
    n = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0])
    pole = np.linalg.norm(n, axis=1) / 2
    ile = np.clip(np.ceil(pole / krok ** 2), 1, 400).astype(int)
    nr = np.repeat(np.arange(len(t)), ile)
    i = np.arange(len(nr)) - np.repeat(np.cumsum(ile) - ile, ile)
    a, b = np.sqrt((i + .5) / ile[nr]), (i * .6180339887) % 1  # rozkład równy, bez losowania
    q = x[nr, 0] * (1 - a)[:, None] + x[nr, 1] * (a * (1 - b))[:, None] + x[nr, 2] * (a * b)[:, None]
    return q, unit(n)[nr], nr


def zanurzenie(pkt, cel_p, cel_t, siegaj=.05):
    """Głębokość punktów pod powierzchnią celu (metry, 0 gdy na zewnątrz): najbliższe próbki celu, znak z normalnej."""
    if not len(pkt) or not len(cel_t):
        return np.zeros(len(pkt))
    q, n, _ = gestosc(cel_p, cel_t)
    d, i = cKDTree(q).query(pkt, k=5, distance_upper_bound=siegaj)
    ok = np.isfinite(d)
    i = np.where(ok, i, 0)
    zn = ((pkt[:, None] - q[i]) * n[i]).sum(-1)
    pod = np.where(ok, zn < 0, False)
    return np.where(ok[:, 0] & (pod.sum(1) >= 4), np.abs(zn[:, 0]), 0.)


def obroc_kolano(osoba, kat, strona='L'):
    """Macierze kości w osiach pliku: samo kolano zgięte o `kat` stopni, reszta w pozie pliku."""
    c, s = np.cos(np.radians(kat)), np.sin(np.radians(kat))
    R = np.eye(4)
    R[:3, :3] = [[1, 0, 0], [0, c, s], [0, -s, c]]  # wierszowo; stopa idzie do tyłu (+z)
    k = osoba.poz['J_Bip_%s_LowerLeg' % strona]
    T, Tm = np.eye(4), np.eye(4)
    T[3, :3], Tm[3, :3] = k, -k
    M = Tm @ R @ T
    out = {}
    for n, p in osoba.poz.items():
        b = np.eye(4)
        b[3, :3] = p
        out[n] = b @ M if n in tuple(x.replace('_L_', '_%s_' % strona) for x in NOGA_L) else b
    return {n: (m * [[1, 1, -1, 1]]).ravel().tolist() for n, m in out.items()}


def obroc_kosc(osoba, kosci, os, kat, srodek):
    """Jak wyżej dla dowolnych kości: obrót o `kat` stopni wokół osi 0, 1 albo 2 przez punkt `srodek`."""
    c, s = np.cos(np.radians(kat)), np.sin(np.radians(kat))
    i, j = [(1, 2), (2, 0), (0, 1)][os]
    R = np.eye(4)
    R[i, i] = R[j, j] = c
    R[i, j], R[j, i] = s, -s
    T, Tm = np.eye(4), np.eye(4)
    T[3, :3], Tm[3, :3] = srodek, -A(srodek)
    M, out = Tm @ R @ T, {}
    for n, p in osoba.poz.items():
        b = np.eye(4)
        b[3, :3] = p
        out[n] = ((b @ M if n in kosci else b) * [[1, 1, -1, 1]]).ravel().tolist()
    return out


def _mod(s):
    return A(['Mech' in m for m in s.mat])


def przeciecia(p, ta, tb):
    """Które trójkąty `ta` są przebite krawędzią `tb` albo odwrotnie (otwarta tkanina nie ma wnętrza, więc głębokość nic nie mówi)."""
    def krawedzie(t, cel):
        e = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0)
        a, b, x = p[e[:, 0]], p[e[:, 1]], p[cel]
        lo, hi = x.min((0, 1)) - .001, x.max((0, 1)) + .001
        on = ((np.maximum(a, b) > lo) & (np.minimum(a, b) < hi)).all(1)
        ile = 0
        for q, d in zip(a[on], (b - a)[on]):
            r = promien(q[None], unit(d)[None], x)[0]
            ile += bool(r < np.linalg.norm(d))
        return ile
    return krawedzie(ta, tb) + krawedzie(tb, ta) if len(ta) and len(tb) else 0


def _do_trojkatow(p, a, b, c):
    """Odległość punktu p od każdego z trójkątów abc."""
    ab, ac, ap = b - a, c - a, p - a
    n = np.cross(ab, ac)
    nn = np.maximum((n * n).sum(1), 1e-18)
    v, w = (np.cross(ap, ac) * n).sum(1) / nn, (np.cross(ab, ap) * n).sum(1) / nn
    d = np.where((v >= 0) & (w >= 0) & (v + w <= 1), np.abs((ap * n).sum(1)) / np.sqrt(nn), np.inf)
    for s, e in ((a, ab), (a, ac), (b, c - b)):
        t = np.clip(((p - s) * e).sum(1) / np.maximum((e * e).sum(1), 1e-18), 0, 1)
        d = np.minimum(d, np.linalg.norm(p - s - e * t[:, None], axis=1))
    return d


def konce_pasow(m):
    """Szczelina między końcem każdej taśmy a ramą, w mm. Koniec to trójkąty przy rogu taśmy wysuniętym najdalej do tyłu, osobno u góry i u dołu.

    Klamra się nie liczy: sama wisiałaby w powietrzu razem z taśmą."""
    v, cz = m['P'].astype(float), m['cz'][m['T'][:, 0]]
    rama = v[m['T'][np.isin(cz, [i for i, n in enumerate(m['id']) if n.startswith(RAMA)])]]
    out = {}
    for i, n in enumerate(m['id']):
        t = m['T'][cz == i]
        if not n.startswith('pas-') or not len(t):
            continue
        pkt = np.unique(t)
        pol = (v[pkt, 1].max() + v[pkt, 1].min()) / 2
        for nz, k in (('gora', pkt[v[pkt, 1] > pol]), ('dol', pkt[v[pkt, 1] <= pol])):
            rog = k[v[k, 2].argmax()]
            q, _, _ = gestosc(v, t[(np.linalg.norm(v[t] - v[rog], axis=2) < .01).any(1)], .002)
            q = q[np.linalg.norm(q - v[rog], axis=1) < .045]
            out['%s %s' % (n, nz)] = round(min(float(_do_trojkatow(x, rama[:, 0], rama[:, 1], rama[:, 2]).min()) for x in q) * 1e3, 2)
    return out


def ploza_przenikanie(zdrowa, ze, pozy, od_u, G):
    """Najgłębiej wchodząca część płozy i tej samej okolicy zdrowej nogi w pozostałe ciało, w kolejnych pozach."""
    kz, km = kosc_glowna(zdrowa), kosc_glowna(ze)
    noga_z = np.isin(kz[zdrowa.t], NOGA_L).all(1)
    sp_z, sp_m = (A([k is not None and 'Skirt' in k for k in kk[s.t[:, 0]]]) for kk, s in ((kz, zdrowa), (km, ze)))
    cel_z = ~np.isin(kz[zdrowa.t], NOGA_L).any(1) & A(['HAIR' not in m for m in zdrowa.mat]) & ~sp_z
    cel_m = ~np.isin(km[ze.t], NOGA_L).any(1) & ~_mod(ze) & A(['HAIR' not in m for m in ze.mat]) & ~sp_m
    pz, pm = np.unique(zdrowa.t[noga_z]), np.unique(ze.t[_mod(ze)])
    u = (zdrowa.p[pz] - G.kolano) @ G.os / G.dl
    pz = pz[u > od_u]
    tm = ze.t[_mod(ze)]
    out = {}
    for nazwa, kosci in pozy:
        a, b = zdrowa.poza(kosci)[0], ze.poza(kosci)[0]
        ka = zanurzenie(a[pz], a, zdrowa.t[cel_z]).max()
        q, _, _ = gestosc(b, tm, .012)
        pkt = np.concatenate([b[pm], q])
        gl = zanurzenie(pkt, b, ze.t[cel_m])
        kb, i = gl.max(), gl.argmax()
        blisko = ze.t[cel_m][np.linalg.norm(b[ze.t[cel_m]].mean(1) - pkt[i], axis=1).argmin(), 0]
        out[nazwa] = dict(zdrowa_mm=round(float(ka) * 1e3, 1), z_ploza_mm=round(float(kb) * 1e3, 1), ponad_mm=round(float(max(0, kb - ka)) * 1e3, 1), w_co=str(km[blisko]) if kb else '')
        if sp_m.any():
            out[nazwa]['przebicia_spodnicy'] = [przeciecia(a, zdrowa.t[noga_z], zdrowa.t[sp_z]), przeciecia(b, tm, ze.t[sp_m])]
    return out


def reka_i_ladunek(ze, pozy, co=lambda n: not n.startswith(('pas', 'poduszk'))):
    """Ręce w ładunku i ramie, i odwrotnie."""
    k = kosc_glowna(ze)
    mod = _mod(ze)
    # Pasy ruszają się z ubraniem, a poduszki mają na nim leżeć: osobno liczy się rama z ładunkiem i osobno poduszki.
    reka = np.isin(k[ze.t], RECE).all(1) & ~mod
    sztywne = mod & np.isin(ze.cz, [i for i, n in enumerate(ze.osoba.prym[-1]['id']) if co(n)])
    out = {}
    for nazwa, kosci in pozy:
        p = ze.poza(kosci)[0]
        a = zanurzenie(p[np.unique(ze.t[reka])], p, ze.t[sztywne]).max()
        q, _, _ = gestosc(p, ze.t[sztywne], .015)
        b = zanurzenie(q, p, ze.t[reka]).max()
        out[nazwa] = round(max(a, b) * 1e3, 1)
    return out


def glowa_wystaje(osoba_cieta, m, G, n=33):
    """Pokrywa: o ile skóra albo włosy wystają ponad płytę wewnątrz jej obrysu (mm)."""
    x, y = np.meshgrid(np.linspace(-.062, .062, n), np.linspace(-.062, .062, n))
    k = G.kier(x.ravel(), y.ravel())
    kl = m['cz'][m['T'][:, 0]] == m['id'].index('klapa')
    rp = promien(G.srodek, k, m['P'][m['T'][kl]].astype(float), True)
    tr = np.concatenate([q['P'][q['T']] for q in osoba_cieta.prym if any(s in q['mat'] for s in ('Body_00_SKIN', 'Face_00_SKIN', '_HAIR'))]).astype(float)
    tr = tr[np.linalg.norm(tr.mean(1) - G.srodek, axis=1) < .16]
    rg = promien(G.srodek, k, tr, True)
    on = ~np.isnan(rp)
    d = np.nan_to_num((rg - rp)[on], nan=-1.)
    # Skraj płyty schodzi w skórę celowo, więc liczy się wnętrze: punkty, których sąsiedzi też trafiają w płytę.
    on2 = on.reshape(n, n)
    w = on2 & np.roll(on2, 1, 0) & np.roll(on2, -1, 0) & np.roll(on2, 1, 1) & np.roll(on2, -1, 1)
    wn = w.ravel()[on]
    return round(float(max(0, d[wn].max())) * 1e3, 2), int(w.sum()), round(float(np.median(-d[wn])) * 1e3, 1)


def szczelina_nogi(m, G, id_='kolnierz', ile=180):
    """Kołnierz płozy: największy prześwit między skórą a ścianą kołnierza po obwodzie (mm); dziura jest tam, gdzie kołnierz na żadnej wysokości nie dochodzi do skóry."""
    tr = m['P'][m['T'][m['cz'][m['T'][:, 0]] == m['id'].index(id_)]].astype(float)
    k = np.arange(0, 360, 360 / ile)
    u = (tr.reshape(-1, 3) - G.kolano) @ G.os / G.dl
    brzegi = np.unique(np.round(u, 4))  # przy samych krawędziach kołnierz schodzi w skórę
    d = [promien(G.osiowy(x), G.kier(k), tr) - G.r(x, k) for x in np.concatenate([np.linspace(u.min(), u.max(), 24)[1:-1], brzegi + 1e-4, brzegi - 1e-4])]
    return round(max(0, float(np.nanmax(np.nanmin(d, 0)))) * 1e3, 2)


def szczelina_pokrywy(m, G, nad=.001, ile=72):
    """Płyta: ile z 72 kierunków wychodzi spod niej 1 mm nad skórą, nie trafiając w ścianę boku (0 = brak dziury powyżej 1 mm)."""
    tr = m['P'][m['T'][m['cz'][m['T'][:, 0]] == m['id'].index('klapa')]].astype(float)
    s, wolne = np.arange(0, .0801, .002), 0
    for a in np.arange(ile) * 2 * np.pi / ile:
        k = G.kier(s * np.cos(a), s * np.sin(a))
        x = G.srodek + k * (promien(G.srodek, k, G.czaszka, True) + nad)[:, None]
        d = np.diff(x, axis=0)
        r = promien(x[:-1], unit(d), tr)
        wolne += not (r <= np.linalg.norm(d, axis=1) + 1e-5).any()
    return wolne


def _fazy(y, prog):
    """Najdłuższe ciągłe odcinki klatek, w których stopa stoi (y poniżej progu)."""
    on, out, a = y < prog, [], None
    for i, v in enumerate(np.append(on, False)):
        if v and a is None:
            a = i
        if not v and a is not None:
            if i - a >= 3:
                out.append((a, i))
            a = None
    return out


def chod(zdrowa, ze, klatki, fps=30, klatki_zdrowej=None):
    """Styk i poślizg w podparciu. Prędkość podłoża bierze się ze zdrowej prawej stopy, bo ruch do przodu jest odjęty w pliku klatek.
    `klatki_zdrowej`: ten sam ruch osoby z dwiema zdrowymi nogami, gdy silnik ustawia nogę z płozą inaczej niż zdrową."""
    kz = kosc_glowna(zdrowa)
    stopa = lambda s: np.unique(zdrowa.t[np.isin(kz[zdrowa.t], ('J_Bip_%s_Foot' % s, 'J_Bip_%s_ToeBase' % s)).all(1)])
    prym = ze.osoba.prym[-1]
    dol = [prym['id'].index(n) for n in ('guma', 'listwa')]
    g = np.unique(ze.t[_mod(ze) & np.isin(ze.cz, dol)])
    zl, zr, pg = [], [], []
    il, ir = stopa('L'), stopa('R')
    for k, kz_ in zip(klatki, klatki_zdrowej or klatki):
        p = zdrowa.poza(kz_)[0]
        zl.append(p[il])
        zr.append(p[ir])
        pg.append(ze.poza(k)[0][g])
    zl, zr, pg = A(zl), A(zr), A(pg)
    # W biegu gry nawet zdrowy but nie schodzi do podłogi, więc podparcie to klatki blisko najniższego położenia zdrowej stopy.
    hl, hr = zl[..., 1].min(1), zr[..., 1].min(1)
    baza = max(0., float(min(hl.min(), hr.min())))
    tol = next(t for t in (.012, .025, .04, .08) if _fazy(hl, baza + t) and _fazy(hr, baza + t))
    fl, fr = _fazy(hl, baza + tol), _fazy(hr, baza + tol)
    v = float(np.median([zr[i + 1, zr[i, :, 1].argmin(), 2] - zr[i, zr[i, :, 1].argmin(), 2] for a, b in fr for i in range(a, b - 1)]))

    def slizg(x, faza):
        s = []
        for a, b in faza:
            d = [np.linalg.norm((x[i + 1, x[i, :, 1].argmin()] - x[i, x[i, :, 1].argmin()] - [0, 0, v])[[0, 2]]) for i in range(a, b - 1)]
            s.append(sum(d))
        return max(s, default=0.) * 1e3
    i = [i for a, b in fl for i in range(a, b)]
    hp = pg[..., 1].min(1)
    mm = lambda v: round(float(v) * 1e3, 1)
    return dict(tolerancja_podparcia_mm=mm(tol), predkosc_m_s=round(abs(v) * fps, 2), klatek_podparcia=len(i), zdrowa_najnizej_mm=mm(baza), styk_od_podlogi_mm=mm(np.abs(hp[i]).max()), zdrowa_od_podlogi_mm=mm(np.abs(hl[i]).max()), styk_srodek_podparcia_mm=mm(np.median(np.abs(hp[i]))), styk_nad_zdrowa_mm=mm(np.abs(hp[i] - hl[i]).max()),
                najglebiej_w_podlodze_mm=mm(-min(0, hp.min())), poslizg_mm=round(float(slizg(pg, fl)), 1), poslizg_zdrowej_lewej_mm=round(float(slizg(zl, fl)), 1), poslizg_zdrowej_prawej_mm=round(float(slizg(zr, fr)), 1))


def podloze(v, kostka, kat=0., pion=True):
    """Najniższy punkt względem płaszczyzny pochylonej o `kat` stopni i przechodzącej przez podłogę pod kostką (mm, minus = w podłodze)."""
    t = np.tan(np.radians(kat))
    d = v[:, 1] + (v[:, 2] - kostka[2]) * t
    return round(float(d.min()) * 1e3, 1)


def stopien(v, kostka, glebokosc=.29, za_krawedzia=.10):
    """Stopnica głęboka na `glebokosc`, jej krawędź `za_krawedzia` za kostką. Czy styk leży na stopnicy i czy coś wchodzi w następny podstopień (mm)."""
    z = v[:, 2] - kostka[2]
    przod, tyl = -(glebokosc - za_krawedzia), za_krawedzia
    dol = v[:, 1] < .012
    return dict(styk_na_stopnicy=bool(((z[dol] > przod) & (z[dol] < tyl)).all()), w_podstopien_mm=round(float(max(0, przod - z[v[:, 1] < .17].min())) * 1e3, 1), za_krawedz_mm=round(float(max(0, z[v[:, 1] < .05].max() - tyl)) * 1e3, 1))


def wymiar(par, G, parametr, m):
    """Wymiar z `roznica_bryly` zmierzony na siatce (mm)."""
    czesc = {'druga_blacha_mm': 'druga-blacha', 'szerokosc_mm': 'listwa', 'dlugosc_mm': 'klapa', 'wysokosc_mm': 'klapa', 'ladunek_wysokosc_mm': 'ladunek'}[parametr]
    if czesc not in m['id']:
        return 0.
    v = m['P'][np.unique(m['T'][m['cz'][m['T'][:, 0]] == m['id'].index(czesc)])].astype(float)
    if parametr == 'druga_blacha_mm':
        d = np.linalg.norm(v[:, None] - v[None], axis=-1)
        return float(d.max()) * 1e3
    if parametr == 'szerokosc_mm':
        return float(np.ptp(v @ unit(G.zewn * [1, 0, 1]))) * 1e3
    if parametr == 'ladunek_wysokosc_mm':
        return float(np.ptp(v[np.abs(v[:, 0]) > .93 * np.abs(v[:, 0]).max(), 1])) * 1e3  # ściany, bez uchwytu i wystającej zawartości
    k = unit(v - G.srodek)
    kat = np.arccos(np.clip(k @ G.k0, -1, 1))
    x, y = (kat * (k @ e) / np.maximum(np.sin(kat), 1e-9) * G.PROMIEN for e in (G.przod, G.gora))
    a = np.radians(next(c for c in par['czesci'] if c['id'] == czesc).get('obrot', 0.))  # płyta z odzysku siedzi krzywo
    return min(float(np.ptp(x * np.cos(a) + z * y * np.sin(a) if parametr == 'dlugosc_mm' else y * np.cos(a) - z * x * np.sin(a))) for z in (1, -1)) * 1e3
