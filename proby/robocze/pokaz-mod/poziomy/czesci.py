"""Trzy modyfikacje z zestawu brył. Wejście: pozycje kości w spoczynku (świat, m), wynik: bryly.Mesh."""
import numpy as np
from bryly import *
J = 'J_Bip_'
def ramie(B, cut):
    """Proteza lewego ramienia. B: kość -> głowa; cut: (środek, normalna, pierścień Nx3) cięcia barku."""
    m = Mesh(); up = (0, 0, 1); S, U, L, H = (J + 'L_' + k for k in ('Shoulder', 'UpperArm', 'LowerArm', 'Hand')); C = {}
    # --- kołnierz barku na ciele (kość obojczyka)
    m.part('kolnierz', S); c, n, ring = cut; rad = ring - c; ln = np.linalg.norm(rad, axis=1)[:, None]; rad = rad / ln
    def row(h, d): return ring + rad * d + n * h
    grid(m, np.stack([row(-.016, .0005), row(-.012, .0055)]), 'ivory2', True); q = np.stack([row(-.012, .0055), row(.006, .0055)], 1); grid(m, np.concatenate([q, q[:1]]), 'collar', flip=True)
    grid(m, np.stack([row(.006, .0055), row(.009, .001), row(.009, -.010)]), 'ivory2', True); m.sub()
    grid(m, np.stack([row(.009, -.010), row(-.002, -.013), c + (ring - c) * .35 - n * .004]), 'dark', True)
    # --- ramię
    fu = Frame(B[U], B[L] - B[U], up); lu = np.linalg.norm(B[L] - B[U]); a90 = np.pi / 2
    m.part('kula_barku', U); s = np.linspace(-1.25, 1.1, 7); lathe(m, fu, [(.037 * np.sin(t), .037 * np.cos(t), 'dark2') for t in s], 14)
    m.part('os_barku', U); lathe(m, fu.at(0, 0, 0).axis((0, 1, 0), (0, 0, 1)), [(-.052, .013, 'copper'), (-.049, .017, 'copper'), (.049, .017, 'copper'), (.052, .013, 'copper')], 10)
    m.part('naramiennik', U)
    shell(m, fu, lambda a: -.030 - .012 * np.sin(a), lambda a: .046 + .022 * np.sin(a) ** 2, (0, .12, .35, .65, .92, 1), A([.040, .052, .060, .060, .055, .051]), A([.036, .050, .060, .060, .054, .050]), 8, 172, 12, .005, .9, 'cap')
    m.part('rdzen_ramienia', U); lathe(m, fu, [(.030, .017, 'rib'), (.074, .020, 'dark2'), (.078, .020, 'core'), (lu - .060, .020, 'dark2'), (lu - .056, .025, 'dark2'), (lu - .048, .025, 'dark2'), (lu - .044, .018, 'dark2')], 12)
    m.part('skorupa_ramienia', U)
    shell(m, fu, lambda a: .066 + .010 * np.cos(2 * a), lambda a: lu - .044 - .020 * np.clip(-np.cos(a), 0, 1), (0, .06, .4, .92, 1), A([.036, .040, .042, .036, .033]), A([.038, .042, .044, .037, .034]), -35, 215, 16, .005, .85, 'upper')
    for i, y in enumerate((-.013, .013)):
        m.part('silownik_ramienia', U); f = fu.at(.082, y, -.027); lathe(m, f, [(0, .0085, 'dark'), (.046, .0085, 'dark2'), (.048, .0045, 'copper'), (lu - .140, .0045, 'copper')], 8)
    # --- łokieć: widelec na ramieniu, piasta na przedramieniu, oś pionowa w pozie T
    for z in (-1, 1):
        m.part('widelec_lokcia', U); block(m, fu.at(lu - .052, 0, z * .0265), .054, .036, .009, .003, 'dark2')
        lathe(m, fu.at(lu, 0, z * .022).axis((0, 0, z), (1, 0, 0)), [(0, .026, 'dark2'), (.0085, .026, 'dark2')], 14)
        m.sub(); lathe(m, fu.at(lu, 0, z * .0305).axis((0, 0, z), (1, 0, 0)), [(0, .0235, 'ivory2'), (.003, .0235, 'ivory2'), (.006, .020, 'ivory')], 14, cap=(0, 'disc'))
    fl = Frame(B[L], B[H] - B[L], up); ll = np.linalg.norm(B[H] - B[L])
    m.part('piasta_lokcia', L); lathe(m, fl.at(0, 0, -.021).axis((0, 0, 1), (1, 0, 0)), [(0, .021, 'dark'), (.042, .021, 'dark')], 14); block(m, fl.at(.012), .045, .026, .030, .005, 'dark')
    m.part('rdzen_przedramienia', L); lathe(m, fl, [(.056, .023, 'rib'), (.082, .023, 'dark'), (.085, .021, 'core'), (ll - .045, .019, 'dark'), (ll - .040, .023, 'dark2'), (ll - .020, .021, 'rib'), (ll - .012, .016, 'dark')], 12)
    m.part('skorupa_przedramienia', L)
    # strona zgięcia (a = 0, przód) cofnięta, żeby łokieć miał miejsce; strona zewnętrzna osłania łokieć
    shell(m, fl, lambda a: .048 - .020 * np.clip(np.cos(a), 0, 1) ** 1.5 + .020 * np.clip(-np.cos(a), 0, 1), ll - .046, (0, .05, .25, .55, .94, 1), A([.036, .040, .044, .040, .029, .026]), A([.036, .040, .043, .038, .027, .024]), -42, 222, 18, .005, .85, 'fore')
    m.part('mankiet', L); shell(m, fl, ll - .042, ll - .022, (0, .2, .8, 1), A([.026, .029, .028, .025]), A([.024, .027, .026, .023]), 0, 360, 14, .005, .9, 'ivory')
    for y in (-.012, .012):
        m.part('silownik_przedramienia', L); lathe(m, fl.at(.050, y, -.029), [(0, .008, 'dark'), (.070, .008, 'dark2'), (.072, .004, 'copper'), (ll - .092, .004, 'copper')], 8)
    # --- dłoń
    F = ('Index', 'Middle', 'Ring', 'Little'); K1 = A([B[J + 'L_' + f + '1'] for f in F]); kc = K1.mean(0); fh = Frame(B[H], kc - B[H], up); lh = np.linalg.norm(kc - B[H])
    y = (K1 - B[H]) @ fh.e2; yc = (y.max() + y.min()) / 2; wd = y.max() - y.min() + .020
    m.part('nadgarstek', H); s = np.linspace(-1.2, 1.2, 6); lathe(m, fh, [(.0185 * np.sin(t), .0185 * np.cos(t), 'dark2') for t in s], 12)
    lathe(m, fh.axis((0, 1, 0), (0, 0, 1)), [(-.022, .008, 'copper'), (.022, .008, 'copper')], 8)
    m.part('srodrecze', H); block(m, fh.at(.012, yc), lh - .018, wd - .006, .022, .005, 'dark')
    m.part('oslona_dloni', H); block(m, fh.at(.016, yc, .0125), lh - .022, wd, .010, .003, 'ivory', 'hand')
    m.part('poduszka', H); block(m, fh.at(.018, yc, -.0125), lh - .030, wd - .018, .007, .003, 'dark2')
    for f in F + ('Thumb',):
        q = [B[J + 'L_%s%s' % (f, k)] for k in ('1', '2', '3', '3_end')]; th = f == 'Thumb'; w = {'Little': .0135, 'Thumb': .0165}.get(f, .0150)
        for i in range(3):
            b = J + 'L_%s%d' % (f, i + 1); d = q[i + 1] - q[i]; ln = np.linalg.norm(d) + (.004 if i == 2 else 0); k = w * (1 - .1 * i)
            fr = Frame(q[i], d, (0, -.6, .8) if th else up)
            m.part('staw_' + f, b); lathe(m, fr.at(0, -k * .52).axis((0, 1, 0), (0, 0, 1)), [(0, k * .40, 'dark2'), (k * 1.04, k * .40, 'dark2')], 8)
            m.part('czlon_' + f, b); block(m, fr, ln - k * .45, k, k * .92, .003, 'dark' if i == 2 else 'ivory', None if i == 2 else 'fing', .9, k * .30)
            if i == 2: m.sub(); block(m, fr.at(0, 0, k * .22), ln - k * .75, k * .9, k * .62, .0028, 'ivory', None, .82, k * .42)
    return m
def kregoslup(P, T, NR, WG, back, wagi, hip, hipw):
    """Segmenty na linii grzbietu: P punkty na skórze, T styczne w górę, NR normalne na zewnątrz, WG wagi (jedne na segment)."""
    m = Mesh(); k = len(P); C = []; sz = lambda s: .086 - .042 * s ** 1.1
    # łoże: ciemny pas wpuszczony w skórę, wagi jak skóra (miękkie), jasna ramka po bokach
    rows = []; W = []; q = []
    for i in range(2 * k - 1):
        j = i // 2; p, nr = (P[j], NR[j]) if i % 2 == 0 else ((P[j] + P[j + 1]) / 2, (NR[j] + NR[j + 1]) / 2); w = sz(i / (2 * k - 2)) * .5 + .003
        L = []
        for x, h in ((-w - .004, .0005), (-w - .002, .0035), (-w + .002, .0035), (-w + .003, .0025), (0, .0055), (w - .003, .0025), (w - .002, .0035), (w + .002, .0035), (w + .004, .0005)):
            r = back(x, p[2])[0]; r = A(r) if r is not None else A((x, -9, p[2])); r[1] = np.clip(r[1], p[1] - .016, p[1] + .004); L.append(r + nr * (h + .001))
        rows.append(L); q.append(wagi(p))
    R = A(rows)[:, ::-1]; m.part('loze', q[0])
    for a, b, role in ((0, 4, 'ivory2'), (3, 6, 'black'), (5, 9, 'ivory2')):
        n0 = len(m.W); a = {3: 3, 5: 5}.get(a, a); grid(m, R[:, a:b], role); m.W[n0:] = [q[i] for i in range(len(R)) for _ in range(b - a)]
    for i in range(k):
        s = i / (k - 1); w = sz(s); sp = np.linalg.norm(P[min(i + 1, k - 1)] - P[max(i - 1, 0)]) / (1 if i in (0, k - 1) else 2)
        fr = Frame(P[i], T[i], NR[i]); hgt = sp * .86
        m.part('segment_%02d' % i, WG[i])
        block(m, fr.at(-hgt / 2, 0, .008), hgt, w * .44, .024, .005, 'dark', 'vert', .86)
        for sd in (-1, 1):   # wyrostki: jasne łopatki po bokach, dachówkowo w dół
            m.sub(); e = fr.at(hgt * .06, sd * w * .19, .0095); g = Frame(e.o, fr.e2 * sd * .95 - fr.e1 * .22 - fr.e3 * .16, NR[i]); block(m, g, w * .33, hgt * .80, .0085, .0022, 'ivory', 'wing', .70)
        m.part('gniazdo_%02d' % i, WG[i]); g = Frame(fr.p(0, 0, .018), NR[i] - T[i] * .25, T[i]); r = .0088 - .002 * s
        lathe(m, g, [(0, r * 1.25, 'copper'), (.004, r * 1.25, 'copper'), (.0055, r, 'copper'), (.010, r, 'copper'), (.010, r * .62, 'black'), (.004, r * .58, 'black')], 10, cap=(0, 1))
        C.append((g, r))
        if i < k - 1:   # łącznik: przegub między segmentami, waga średnia
            u = (P[i] + P[i + 1]) / 2; w2 = {b: (WG[i].get(b, 0) + WG[i + 1].get(b, 0)) / 2 for b in {**WG[i], **WG[i + 1]}}
            m.part('przegub_%02d' % i, w2); tube(m, [P[i] + NR[i] * .010, u + (NR[i] + NR[i + 1]) * .0055, P[i + 1] + NR[i + 1] * .010], w * .15, 8, 'rib')
    # złącze na pasie i trzy kable
    m.part('zlacze_pasa', hipw); fh = Frame(hip[0], hip[2], hip[1]); block(m, fh.at(-.022), .044, .062, .022, .004, 'ivory', 'conn')
    for j, i in enumerate((k - 5, k - 7, k - 9)):
        g, r = C[i]; m.part('wtyk_%d' % j, WG[i]); lathe(m, g.at(.006), [(0, r * .9, 'dark2'), (.010, r * .9, 'dark2'), (.011, r * 1.15, 'orange'), (.022, r * 1.15, 'orange'), (.023, r * .8, 'dark'), (.036, r * .62, 'dark')], 8)
        a = g.p(.038, 0, 0); b = fh.p(.022, (j - 1) * .018, .012); n = 14; out = .085 - .012 * j
        pts = bez(a, a + g.e1 * out * 1.1 + A([hip[3] * .02 * j, 0, .0]), b + A([hip[3] * (.02 + .012 * j), out * .9, .13 - .02 * j]), b + A([0, .0, .0]), n)
        W = []
        for t in np.linspace(0, 1, n) ** 1.0:
            t = t * t * (3 - 2 * t); w = {b_: v * (1 - t) for b_, v in WG[i].items()}
            for b_, v in hipw.items(): w[b_] = w.get(b_, 0) + v * t
            W.append(w)
        m.part('kabel_%d' % j, WG[i]); tube(m, pts, .0052 if j else .0065, 6, ('hose', 'rubber', 'rubber')[j], W)
        m.part('wtyk_dolny_%d' % j, hipw); lathe(m, Frame(b, (0, .35, 1), (0, 1, 0)), [(-.010, .0085, 'copper'), (.006, .0085, 'copper'), (.012, .006, 'dark')], 8)
    return m
def glowa(ear, skr, szyja, sides=1):
    """ear/skr/szyja: (punkt, normalna, w górę, kość). Gniazdo za uchem, płytka skroni, złącze szyi."""
    m = Mesh(); p, n, u, b = ear; f = Frame(p, n, u)
    m.part('gniazdo_ucha', b); lathe(m, f.at(-.001), [(-.006, .0125, 'ivory2'), (.006, .0125, 'ivory'), (.0075, .011, 'copper'), (.0085, .0085, 'copper'), (.0085, .0055, 'black'), (.003, .0055, 'black')], 12, cap=(0, 1))
    p, n, u, b = skr; f = Frame(p - n * .0015, u - n * np.dot(u, n), n); m.part('plytka_skroni', b); block(m, f.at(-.011), .022, .010, .0055, .0022, 'ivory')
    m.sub(); block(m, f.at(-.0055, 0, .0032), .011, .0040, .0016, .0006, 'glow')
    p, n, u, b = szyja; f = Frame(p - n * .0005, u - n * np.dot(u, n), n); m.part('zlacze_szyi', b); block(m, f.at(-.012), .024, .018, .009, .003, 'ivory', 'conn')
    for s in (-1, 1): m.sub(); lathe(m, Frame(f.p(s * .0165, 0, -.001), n, u), [(0, .0045, 'copper'), (.004, .0045, 'copper')], 8, cap=(0, 1))
    return m
