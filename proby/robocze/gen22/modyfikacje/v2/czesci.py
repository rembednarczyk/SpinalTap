"""Trzy modyfikacje, wersja 2 po krytyce. Wejście: pozycje kości w spoczynku (świat, m), wynik: bryly.Mesh."""
import numpy as np
from bryly import *
J = 'J_Bip_'; CYL, ROD, CAP = 'J_Mod_L_Silownik', 'J_Mod_L_Tloczysko', 'J_Mod_L_Naramiennik'; KCAP = .82   # naramiennik obraca się o 82 % kąta ramienia
RP, FI0, KOT = .034, np.radians(140), (-.112, .037)   # dźwignia 34 mm od osi łokcia, kąt w spoczynku, kotwa cylindra względem łokcia
def silownik(B):
    """Dwa punkty zaczepu w spoczynku: kotwa na ramieniu i sworzeń na dźwigni piasty."""
    fu = Frame(B[J + 'L_LowerArm'], B[J + 'L_LowerArm'] - B[J + 'L_UpperArm'], (0, 0, 1)); fl = Frame(B[J + 'L_LowerArm'], B[J + 'L_Hand'] - B[J + 'L_LowerArm'], (0, 0, 1))
    return fu.p(KOT[0], KOT[1], 0), fl.p(RP * np.cos(FI0), RP * np.sin(FI0), 0), fu.e3
def ramie(B, cut):
    m = Mesh(); up = (0, 0, 1); S, U, L, H = (J + 'L_' + k for k in ('Shoulder', 'UpperArm', 'LowerArm', 'Hand')); D = np.degrees
    sin2 = lambda a: np.clip(np.sin(a), 0, 1) ** 2; fr_ = lambda a: np.clip(-np.cos(a), 0, 1); ty = lambda a: np.clip(np.cos(a), 0, 1); med = lambda a: np.clip(-np.sin(a), 0, 1)
    # --- kołnierz na ciele, pod pachą szerszy, i mieszek od kołnierza do ramienia (droga siły bez pustego miejsca)
    m.part('kolnierz', S); c, n, ring = cut; rad = ring - c; rad = rad / np.linalg.norm(rad, axis=1)[:, None]; dol = np.clip(-rad[:, 2:], 0, 1)
    def row(h, d, k=0., kd=0.): return ring + rad * (d + kd * dol) + n * (h - k * dol)
    grid(m, np.stack([row(-.018, .0030, .016, .003), row(-.013, .0078, .012, .006)]), 'ivory2', True); q = np.stack([row(-.013, .0078, .012, .006), row(.007, .0070)], 1); grid(m, np.concatenate([q, q[:1]]), 'collar', flip=True)
    grid(m, np.stack([row(.007, .0070), row(.010, .001), row(.010, -.007)]), 'ivory2', True)
    fu = Frame(B[U], B[L] - B[U], up); lu = np.linalg.norm(B[L] - B[U])
    m.part('mieszek', S); r0 = row(.009, -.007); k = 8; a = np.arctan2((r0 - fu.o) @ fu.e3, (r0 - fu.o) @ fu.e2); r1 = fu.p(np.full(len(a), .030), .030 * np.cos(a), .030 * np.sin(a)); R = []; W = []
    for i in range(k):
        t = i / (k - 1); p = r0 * (1 - t) + r1 * t; o = p.mean(0); v = p - o; v /= np.linalg.norm(v, axis=1)[:, None]; R.append(p + v * (.0045 if i % 2 else -.001) * (0 < i < k - 1)); W += [{S: 1 - t, U: t} if 0 < t < 1 else {(U if t else S): 1.}] * (len(a) + 1)
    b = len(m.W); grid(m, np.stack(R), 'dark', True); m.W[b:] = W
    # --- ramię
    m.part('naramiennik', CAP)
    shell2(m, fu, lambda a: -.026 - .022 * sin2(a), lambda a: .044 + .026 * sin2(a), (0, .10, .28, .55, .80, .94, 1), A([.044, .053, .059, .061, .058, .055, .051]), A([.040, .050, .058, .061, .057, .052, .048]), 4, 176, (124, 112), 2.6, (8, 5), thick=.005, q=.9, role='cap')
    m.part('rdzen_ramienia', U); fr = fu.at(0, -.009, 0); lathe(m, fr, [(.030, .022, 'rib'), (.060, .018, 'dark2'), (.064, .0165, 'core'), (lu - .062, .0165, 'dark2'), (lu - .046, .0165, 'dark')], 10)
    m.part('skorupa_ramienia', U)   # osłania zewnątrz i przód, tył zostaje otwarty dla siłownika
    shell2(m, fu, lambda a: .060 + .030 * med(a), lambda a: lu - .046 - .024 * fr_(a) + .013 * sin2(a), (0, .06, .4, .88, 1), A([.037, .041, .043, .038, .035]), A([.040, .044, .046, .041, .038]), 40, 226, (150, 138), 3.2, (8, 6), thick=.005, q=.85, role='upper')
    # --- łokieć: widelec i tarcze na ramieniu, piasta z rowkiem i dźwignią na przedramieniu, oś pionowa w pozie T
    m.part('jarzmo', U); block(m, fu.at(lu - .064, -.006, 0), .016, .028, .058, .004, 'dark2')
    for z in (-1, 1):
        m.part('widelec_lokcia', U); block(m, fu.at(lu - .054, -.003, z * .0265), .054, .040, .009, .003, 'dark2')
        lathe(m, fu.at(lu, 0, z * .022).axis((0, 0, z), (1, 0, 0)), [(0, .0285, 'dark2'), (.0085, .0285, 'dark2')], 14)
        m.sub(); lathe(m, fu.at(lu, 0, z * .0305).axis((0, 0, z), (1, 0, 0)), [(0, .0265, 'ivory2'), (.004, .0265, 'ivory2'), (.0075, .0225, 'ivory')], 14, cap=(0, 'disc'))
    fl = Frame(B[L], B[H] - B[L], up); ll = np.linalg.norm(B[H] - B[L]); ax = lambda z0: fl.at(0, 0, z0).axis((0, 0, 1), (1, 0, 0))
    m.part('piasta_lokcia', L); lathe(m, ax(-.021), [(0, .022, 'dark'), (.009, .022, 'dark'), (.009, .013, 'dark2'), (.033, .013, 'dark'), (.033, .022, 'dark'), (.042, .022, 'dark')], 12); block(m, fl.at(.010), .047, .030, .032, .005, 'dark')
    fd = fl.axis((np.cos(FI0), np.sin(FI0), 0), (0, 0, 1))
    m.part('dzwignia', L)
    for z in (-1, 1): block(m, fd.at(-.006, 0, z * .0088), RP + .014, .016, .005, .0015, 'steel', None, .8)
    lathe(m, fd.at(RP, 0, -.013).axis((0, 0, 1), (1, 0, 0)), [(0, .0048, 'copper'), (.026, .0048, 'copper')], 8)
    a, p, _ = silownik(B); fc = Frame(a, p - a, up)
    m.part('kotwa', U); block(m, Frame(fu.p(lu + KOT[0], .002, 0), fu.e2, up), KOT[1] + .004, .018, .026, .003, 'dark2'); lathe(m, Frame(a - np.array(fu.e3) * .015, fu.e3, fu.e1), [(0, .0055, 'copper'), (.030, .0055, 'copper')], 8)
    m.part('cylinder', CYL); lathe(m, fc, [(-.008, .0065, 'dark2'), (-.004, .0088, 'steel'), (.058, .0088, 'steel'), (.058, .0098, 'dark2'), (.068, .0098, 'dark2'), (.070, .0070, 'dark2')], 10)
    m.part('tloczysko', ROD); fp = Frame(p, a - p, up); lathe(m, fp, [(.004, .0042, 'copper'), (.080, .0042, 'copper')], 8); lathe(m, fp.at(0, 0, -.006).axis((0, 0, 1), (1, 0, 0)), [(0, .0085, 'steel'), (.012, .0085, 'steel')], 8)
    m.part('rdzen_przedramienia', L); lathe(m, fl, [(.052, .023, 'rib'), (.082, .023, 'dark'), (.085, .021, 'core'), (ll - .045, .019, 'dark'), (ll - .040, .023, 'dark2'), (ll - .020, .021, 'rib'), (ll - .012, .016, 'dark')], 12)
    m.part('skorupa_przedramienia', L)
    shell2(m, fl, lambda a: .048 - .018 * ty(a) ** 1.5 + .024 * fr_(a) - .012 * sin2(a), ll - .046, (0, .05, .25, .55, .94, 1), A([.037, .041, .045, .041, .030, .027]), A([.037, .041, .044, .039, .028, .025]), -58, 238, (106, 92), 2.9, (10, 9), thick=.005, q=.85, role='fore')
    m.part('mankiet', L); shell(m, fl, ll - .042, ll - .022, (0, .2, .8, 1), A([.026, .029, .028, .025]), A([.024, .027, .026, .023]), 0, 360, 14, .005, .9, 'ivory')
    # --- dłoń: zwężona przy nadgarstku, dwie płyty, bryła u nasady kciuka
    F = ('Index', 'Middle', 'Ring', 'Little'); K1 = A([B[J + 'L_' + f + '1'] for f in F]); kc = K1.mean(0); fh = Frame(B[H], kc - B[H], up); lh = np.linalg.norm(kc - B[H])
    y = (K1 - B[H]) @ fh.e2; yc = (y.max() + y.min()) / 2; w = (y.max() - y.min() + .020) / 2; wn = w * .74; g = .0012
    m.part('nadgarstek', H); s = np.linspace(-1.2, 1.2, 6); lathe(m, fh, [(.0185 * np.sin(t), .0185 * np.cos(t), 'dark2') for t in s], 12); lathe(m, fh.axis((0, 1, 0), (0, 0, 1)), [(-.022, .008, 'copper'), (.022, .008, 'copper')], 8)
    x0, x1 = .012, lh - .006; m.part('srodrecze', H); slab(m, fh, [(x0, yc - wn + .003), (x1, yc - w + .003), (x1, yc + w - .003), (x0, yc + wn - .003)], -.011, .010, .003, 'dark')
    m.part('oslona_dloni', H); x0, x1 = .014, lh - .007; i = .008
    slab(m, fh, [(x0, yc - wn + i), (x0 + i, yc - wn), (x1 - i, yc - w), (x1, yc - w + i * .6), (x1 + .003, yc - g), (x0, yc - g)], .006, .019, .004, 'ivory', 'hand'); m.sub()
    slab(m, fh, [(x0, yc + g), (x1 + .003, yc + g), (x1 - .003, yc + w - i * .6), (x1 - .003 - i, yc + w), (x0 + i, yc + wn), (x0, yc + wn - i)], .006, .017, .004, 'ivory', 'hand')
    m.part('poduszka', H); slab(m, fh.axis((1, 0, 0), (0, 0, -1)), [(.018, -yc - wn + .008), (lh - .014, -yc - w + .008), (lh - .014, -yc + w - .008), (.018, -yc + wn - .008)], .009, .016, .003, 'dark2')
    q0, q1 = B[J + 'L_Thumb1'], B[J + 'L_Thumb2']; m.part('nasada_kciuka', H); f = Frame(q0, q1 - q0, (0, -.6, .8)); block(m, f.at(-.020), .030, .024, .021, .004, 'ivory', None, .86)
    for f in F + ('Thumb',):
        q = [B[J + 'L_%s%s' % (f, k)] for k in ('1', '2', '3', '3_end')]; th = f == 'Thumb'; w = {'Little': .0148, 'Thumb': .0185}.get(f, .0166)
        for i in range(3):
            b = J + 'L_%s%d' % (f, i + 1); d = q[i + 1] - q[i]; ln = np.linalg.norm(d) + (.004 if i == 2 else 0); k = w * (1 - .08 * i)
            fr = Frame(q[i], d, (0, -.6, .8) if th else up)
            m.part('staw_' + f, b); lathe(m, fr.at(0, -k * .46).axis((0, 1, 0), (0, 0, 1)), [(0, k * .40, 'dark2'), (k * .92, k * .40, 'dark2')], 8)
            m.part('czlon_' + f, b); block(m, fr, ln - k * .42, k, k * .92, .003, 'ivory', 'fing' if i < 2 else None, .9, k * .26)
    return m
def kregoslup(E):
    """E: słownik z postac.py: seg [(P, T, NR, h, w, grupa, wagi)], krzywa(z) -> (środek, normalna), skora(x, z), wagi(p), hip, hipw."""
    m = Mesh(); seg = E['seg']; k = len(seg)
    # łoże: jasna ramka leży na skórze, środek poniżej skóry; wagi jak skóra
    zs = np.linspace(E['z0'], E['z1'], 27); rows = []; q = []
    for z in zs:
        p, nr = E['krzywa'](z); w = E['pol'](z); L = []
        for x, h, na in ((-w - .004, -.001, 1), (-w - .002, .0032, 1), (-w + .002, .0032, 1), (-w + .003, -.001, 1), (-w * .5, .001, 0), (0, .002, 0), (w * .5, .001, 0), (w - .003, -.001, 1), (w - .002, .0032, 1), (w + .002, .0032, 1), (w + .004, -.001, 1)):
            r = E['skora'](x, z) if na else A((x, p[1], z)); L.append(r + nr * h)
        rows.append(L); q.append(E['wagi'](p))
    R = A(rows)[:, ::-1]; m.part('loze', q[0])
    for a, b, role in ((0, 4, 'ivory2'), (3, 8, 'black'), (7, 11, 'ivory2')): n0 = len(m.W); grid(m, R[:, a:b], role); m.W[n0:] = [q[i] for i in range(len(R)) for _ in range(b - a)]
    C = {}
    for i, (p, t, nr, h, w, gr, wg) in enumerate(seg):
        fr = Frame(p, t, nr); hgt = h * .84; m.part('segment_%02d' % i, wg); d = {'szyja': .017, 'piers': .023, 'ledz': .027}[gr]
        block(m, fr.at(-hgt / 2, 0, .004), hgt, w * (.44 if gr != 'szyja' else .60), d, .005, 'dark', 'vert', .86)
        for sd in (-1, 1):
            m.sub(); e = fr.at(hgt * .06, sd * w * .18, .0055 if gr != 'szyja' else .003); g = Frame(e.o, fr.e2 * sd * .95 - fr.e1 * (.22 if gr != 'szyja' else .1) - fr.e3 * .13, nr)
            if gr == 'szyja': block(m, g, w * .30, hgt * .74, .007, .002, 'dark2', None, .75)
            else: block(m, g, w * .33, hgt * .84, .010, .0025, 'ivory', 'wing', .70)
        g = Frame(fr.p(0, 0, .004 + d / 2 - .001), nr - t * .22, t); r = {'szyja': .0062, 'piers': .0078, 'ledz': .0088}[gr]; kab = i in E['kable']; r *= 1.3 if kab else 1.
        m.part('gniazdo_%02d' % i, wg)
        if i % 2: lathe(m, g, [(0, r * 1.25, 'copper'), (.004, r * 1.25, 'copper'), (.0055, r, 'copper'), (.010, r, 'copper'), (.010, r * .62, 'black'), (.004, r * .58, 'black')], 10, cap=(0, 1))
        else: lathe(m, g, [(0, r, 'dark2'), (.003, r * .8, 'dark2')], 6, cap=(0, 1))
        C[i] = (g, r)
    # przeguby między segmentami i do płyt końcowych
    pk, tk, nk, wk = E['krzyz']; pc, tc, nc, wc = E['kark']; J_ = [(pk + tk * .018, nk, wk)] + [(s[0], s[2], s[6]) for s in seg] + [(pc - tc * .010, nc, wc)]; ws = [seg[0][4]] + [s[4] for s in seg] + [seg[-1][4]]
    for i, ((p0, n0, w0), (p1, n1, w1)) in enumerate(zip(J_, J_[1:])):
        w2 = {b: (w0.get(b, 0) + w1.get(b, 0)) / 2 for b in {**w0, **w1}}; r = min(ws[i], ws[i + 1]) * .15; m.part('przegub_%02d' % i, w2); tube(m, [p0 + n0 * .007, (p0 + p1) / 2 + (n0 + n1) * .004, p1 + n1 * .007], r, 8, 'rib')
    # końce: płyta krzyżowa schodząca pod pas, wtyk u podstawy czaszki
    f = Frame(pk, tk, nk); m.part('plyta_krzyzowa', wk); slab(m, f, [(.030, .046), (.010, .052), (-.044, .040), (-.044, -.040), (.010, -.052), (.030, -.046)][::-1], -.008, .008, .003, 'ivory', 'krzyz'); m.sub()
    block(m, f.at(-.012, 0, .010), .044, .034, .014, .004, 'dark', 'vert', .9)
    f = Frame(pc, tc, nc); m.part('wtyk_karku', wc); slab(m, f, oval(.036, .042, 12, .6), -.006, .009, .003, 'ivory', 'kark'); m.sub(); lathe(m, f.at(.001, 0, .008).axis((0, 0, 1), (1, 0, 0)), [(0, .0125, 'copper'), (.005, .0125, 'copper'), (.0065, .0105, 'copper'), (.0065, .0070, 'black'), (.002, .0065, 'black')], 12, cap=(0, 1))
    # złącze na pasie i trzy kable
    hip, hipw = E['hip'], E['hipw']; m.part('zlacze_pasa', hipw); fh = Frame(hip[0], hip[2], hip[1]); block(m, fh.at(-.022), .046, .072, .022, .004, 'ivory', 'conn'); E['promien'] = []
    for j, i in enumerate(E['kable'][::-1]):
        g, r = C[i]; wg = seg[i][6]; rk = .0078 if j == 0 else .0072
        m.part('wtyk_%d' % j, wg); lathe(m, g.at(.006), [(0, r * .9, 'dark2'), (.008, r * .9, 'dark2'), (.009, r * 1.12, 'orange'), (.018, r * 1.12, 'orange'), (.020, r * .92, 'dark2'), (.042, rk * 1.02, 'dark')], 10, cap=(0, 0))
        a = g.p(.046, 0, 0); b = fh.p(.040, (j - 1) * .022, .010); n = 16; out = (.050, .034, .020)[j]
        pts = bez(a, a + g.e1 * out - A([0, 0, .30]) * (a[2] - b[2]) * .8 + A([hip[3] * .012 * (j + 1), 0, 0]), b + A([hip[3] * (-.004 + .010 * j), out * .9, (a[2] - b[2]) * .42]), b, n)
        d1 = np.diff(pts, axis=0); l = np.linalg.norm(d1, axis=1); cs = np.clip((d1[1:] * d1[:-1]).sum(1) / l[1:] / l[:-1], -1, 1); E['promien'].append(round(float(np.min((l[1:] + l[:-1]) / 2 / np.maximum(1e-6, np.arccos(cs)))) * 1000))
        W = []   # wagi idą po grzbiecie przez wszystkie kości pośrednie, a nie prosto z gniazda na biodra
        for i_, t in enumerate(np.linspace(0, 1, n)):
            z = seg[i][0][2] * (1 - t) + E['zpas'] * t; w = dict(E['wagi'](E['krzywa'](max(z, E['z0']))[0])); e0 = max(0, 1 - t / .12); e1 = min(1, max(0, (t - .78) / .14)); s = {}
            for d_, v in ((w, 1 - e0 - e1), (wg, e0), (hipw, e1)):
                for b_, x in d_.items(): s[b_] = s.get(b_, 0) + x * v
            t4 = sorted(s.items(), key=lambda x: -x[1])[:4]; su = sum(v for _, v in t4); W.append({b_: v / su for b_, v in t4})
        m.part('kabel_%d' % j, wg); tube(m, pts, rk, 10, ('hose', 'rubber', 'rubber')[j], W)
        m.part('wtyk_dolny_%d' % j, hipw); lathe(m, Frame(b, -(pts[-1] - pts[-2]), (0, 1, 0)), [(-.018, .0100, 'copper'), (-.002, .0100, 'copper'), (0, .0092, 'dark2'), (.020, rk * 1.04, 'dark')], 10, cap=(0, 0))
    return m
def glowa(E):
    """E: rzut(y, z) -> punkt na powierzchni głowy (z włosami), ucho/gniazdo/szyja: (punkt, normalna, w górę), koniec przewodu."""
    m = Mesh(); HD, NK = J + 'C_Head', J + 'C_Neck'; X = E['rzut']
    # panel: skroń, przed uchem, kąt żuchwy; szczelina 2 mm dookoła
    s = np.linspace(0, 1, 11); C = bez((-.040, 1.634), (-.034, 1.612), (-.040, 1.580), (-.012, 1.549), 11); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; Nn = np.stack([-T[:, 1], T[:, 0]], -1)
    hw = np.interp(s, (0, .07, .16, .5, .8, .93, 1), (.007, .0115, .014, .0165, .0145, .011, .006)); U = (-1, -.62, -.2, .2, .62, 1)
    P = np.array([[X(*(c + n * u * w)) for u in U] for c, n, w in zip(C, Nn, hw)])
    for _ in range(3): Q = P.copy(); Q[1:-1, :, 0] = (P[:-2, :, 0] + 2 * P[1:-1, :, 0] + P[2:, :, 0]) / 4; Q[:, 1:-1, 0] = (Q[:, :-2, 0] + 2 * Q[:, 1:-1, 0] + Q[:, 2:, 0]) / 4; P = Q
    du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2)[..., None]; N *= np.sign(N[..., :1]); cen = P.mean((0, 1))
    def obwod(G): return np.concatenate([G[0], G[1:, -1], G[-1, -2::-1], G[-2:0:-1, 0]])
    e = obwod(P); ne = obwod(N); mid = obwod(np.repeat(P.mean(1, keepdims=True), len(U), 1)); o = e - mid; o /= np.linalg.norm(o, axis=1)[:, None]; k = len(e)
    def pier(d, h): return e + o * d + ne * h
    m.part('panel_szczelina', HD); grid(m, np.stack([pier(.0032, -.001), pier(.0028, .0016), pier(.0020, .0016)]), 'ivory2', True, flip=True); m.sub(); grid(m, np.stack([pier(.0020, .0010), pier(-.0005, .0010)]), 'black', True, flip=True)
    m.part('panel_skroni', HD); c = 5   # podział na dwie płyty w poprzek
    for a, b in ((0, c), (c, 10)):
        G = P[a:b + 1].copy(); M = N[a:b + 1]; d = np.gradient(P, axis=0)[a:b + 1]; d /= np.linalg.norm(d, axis=2)[..., None]
        if a: G[0] += d[0] * .0011
        else: G[-1] -= d[-1] * .0011
        def prz(s_, h): g = G + M * h; ce = G.mean((0, 1)); r = g - ce - M * h; return ce + r * (1 - s_) + M * h
        lo, mi, to = obwod(prz(0, -.002)), obwod(prz(0, .0036)), obwod(prz(.07, .0048)); grid(m, np.stack([lo, mi]), 'ivory2', True, flip=True); grid(m, np.stack([mi, to]), 'ivory', True, flip=True); grid(m, prz(.07, .0048), 'panel', flip=True); m.sub()
    p, n = X(-.036, 1.612), A((1, -.25, 0)); f = Frame(p + unit(n) * .0062, (0, -.1, 1), n); m.part('panel_lampka', HD); block(m, f.at(-.012), .024, .005, .0036, .0012, 'glow')
    # moduł słuchowy zamiast małżowiny
    p, n, u = E['ucho']; f = Frame(p, u, n); m.part('modul_ucha', HD); slab(m, f, oval(.090, .058, 18, .72), -.014, .005, .003, 'ivory2'); m.sub(); slab(m, f, oval(.078, .046, 18, .72), .004, .015, .004, 'ivory', 'ucho')
    m.sub(); lathe(m, f.at(.004, 0, .013).axis((0, 0, 1), (1, 0, 0)), [(0, .0145, 'copper'), (.005, .0145, 'copper'), (.0065, .0125, 'copper'), (.0065, .0080, 'black'), (.002, .0075, 'black')], 12, cap=(0, 1))
    # gniazdo za uchem na wygolonym polu
    p, n, u = E['gniazdo']; f = Frame(p, n, u); m.part('gniazdo_ucha', HD); lathe(m, f, [(-.008, .0185, 'ivory2'), (.004, .0185, 'ivory'), (.006, .0165, 'ivory'), (.006, .0135, 'copper'), (.0085, .0125, 'copper'), (.0085, .0080, 'black'), (.002, .0075, 'black')], 14, cap=(0, 1))
    # złącze szyi wpuszczone w skórę, przewód pod koszulkę i krótki przewód z modułu ucha
    p, n, u = E['szyja']; f = Frame(p, u - n * np.dot(u, n), n); m.part('zlacze_szyi', NK); O = [[E['rzut_szyi'](*q) + n * h for q in oval(.040 + 2 * d, .028 + 2 * d, 16, .6)] for d, h in ((.0046, -.0005), (.0042, .0014), (.0030, .0014))]; grid(m, A(O), 'ivory2', True); m.sub(); grid(m, A([O[2], [E['rzut_szyi'](*q) - n * .001 for q in oval(.038, .026, 16, .6)]]), 'black', True); m.sub(); slab(m, f, oval(.040, .028, 14, .6), -.010, .0050, .003, 'ivory', 'conn')
    a = f.p(-.017, 0, .001); b = E['koniec']; e1 = -f.e1; m.part('odgietka_szyi', NK); lathe(m, Frame(a, e1 + n * .35, n), [(-.004, .0068, 'copper'), (.005, .0068, 'copper'), (.006, .0060, 'dark2'), (.016, .0040, 'dark')], 8, cap=(1, 0))
    d = unit(e1 + n * .35); pts = bez(a + d * .013, a + d * .034 + n * .010, b + A((.004, -.004, .034)), b, 9); m.part('przewod_szyi', NK); tube(m, pts, .0037, 8, 'rubber', [E['wagi_konca'](t) for t in np.linspace(0, 1, 9)])
    a = f.p(.018, 0, .004); q = E['dol_ucha']; d = unit(f.e1 + n * .5); pts = bez(a, a + d * .016, q + A((.006, .002, -.016)), q, 8); m.part('przewod_ucha', NK); tube(m, pts, .0034, 8, 'rubber', [{NK: 1 - t, HD: t} if 0 < t < 1 else {(HD if t else NK): 1.} for t in np.linspace(0, 1, 8)])
    return m
