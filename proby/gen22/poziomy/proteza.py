"""Proteza lewej ręki z jednego zestawu parametrów (parametry.py). Rdzeń, osie i mocowanie do kości wspólne, reszta z poziomu."""
import numpy as np
from bryly import *
J = 'J_Bip_'; rad = np.radians; CYL, ROD = 'J_Mod_L_Silownik', 'J_Mod_L_Tloczysko'
RP, FI0, KOT = .034, np.radians(140), (-.112, .037)   # z v2: dźwignia 34 mm od osi łokcia, jej kąt w spoczynku, kotwa cylindra względem łokcia
def silownik(B):
    fu = Frame(B[J + 'L_LowerArm'], B[J + 'L_LowerArm'] - B[J + 'L_UpperArm'], (0, 0, 1)); fl = Frame(B[J + 'L_LowerArm'], B[J + 'L_Hand'] - B[J + 'L_LowerArm'], (0, 0, 1))
    return fu.p(KOT[0], KOT[1], 0), fl.p(RP * np.cos(FI0), RP * np.sin(FI0), 0)
class Obrys:
    """Promień zdrowej ręki od osi kości: r(x, kąt) z promieni na siatkę modelu, wygładzony."""
    def __init__(s, cast, fr, x0, x1, rmax):
        s.x = np.linspace(x0, x1, 28); s.a = np.arange(36) * 10.; R = np.array([[min(cast(fr.p(x, 0, 0), fr.p(0, np.cos(rad(a)), np.sin(rad(a))) - fr.o) or rmax, rmax) for a in s.a] for x in s.x])
        for _ in range(2): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
        s.R = R
    def __call__(s, x, a):
        x, a = np.broadcast_arrays(A(x, float), A(a, float)); i = np.clip((x - s.x[0]) / (s.x[1] - s.x[0]), 0, len(s.x) - 1.001); j = (a % 360) / 10; i0 = i.astype(int); j0 = j.astype(int); u, v = i - i0, j - j0; g = lambda p, q: s.R[p, q % 36]
        return (1 - u) * ((1 - v) * g(i0, j0) + v * g(i0, j0 + 1)) + u * ((1 - v) * g(i0 + 1, j0) + v * g(i0 + 1, j0 + 1))
def oslona(m, fr, R, x0, x1, off, n, role, edge, katy=None, panel=None, ts=(0, .035, .3, .65, .965, 1), gr=.0045, faza=.0035, przes=0., obrot=0.):
    """Powłoka na obrysie zdrowej ręki. x0, x1: funkcje kąta albo liczby. panel: (początek, długość) w atlasie."""
    zam = katy is None; a0, a1 = katy or (-90, 270); a = np.linspace(a0, a1, n + 1); X0 = x0(a) if callable(x0) else np.full(n + 1, x0); X1 = x1(a) if callable(x1) else np.full(n + 1, x1); k = 1 / np.cos(np.pi * (a1 - a0) / 360 / n) if n < 12 else 1.
    def rzad(t, d): x = X0 + (X1 - X0) * t; r = (R(x - przes, a - obrot) + .004 + off) * k - d; return fr.p(x, r * np.cos(rad(a)), r * np.sin(rad(a))), x
    q = [rzad(t, faza if i in (0, len(ts) - 1) else 0) for i, t in enumerate(ts)]; O = np.stack([z[0] for z in q]); b = len(m.UV); grid(m, O, role)
    if panel:
        import atlas; u0, v0, u1, v1 = atlas.rect(role); l, c0, c1 = atlas.MM[role]; x = np.stack([z[1] for z in q]).ravel(); aa = np.tile(a, len(ts)); m.UV[b] = np.stack([u0 + (u1 - u0) * np.clip((x - panel) * 1000 / l, 0, 1), v0 + (v1 - v0) * np.clip((aa - c0) / (c1 - c0), 0, 1)], -1)
    if zam: rz = [(0, .10), (1, .90)]
    else: rz = []; I = np.stack([rzad(t, gr + faza * .4)[0] for t in ts[::1]]); grid(m, I, 'dark', flip=True); grid(m, np.stack([I[:, 0], O[:, 0]], 1), edge); grid(m, np.stack([O[:, -1], I[:, -1]], 1), edge); grid(m, np.stack([I[0], O[0]]), edge); grid(m, np.stack([O[-1], I[-1]]), edge)
    for t, t2 in rz:
        w, g = rzad(t, gr + faza)[0], rzad(t2, gr + faza)[0]; o = O[0] if t == 0 else O[-1]; s = [o, w, g]; rg = np.stack(s if t else s[::-1]); grid(m, np.stack([rg[0], rg[1]]), edge if t else 'dark'); grid(m, np.stack([rg[1], rg[2]]), 'dark' if t else edge)
def pierscien(m, fr, R, x0, x1, d, n, role, przes=0., obrot=0.):
    a = np.linspace(-90, 270, n + 1); f = lambda x, e: fr.p(np.full(n + 1, x), *[(R(x - przes, a - obrot) + .004 + e) * t(rad(a)) for t in (np.cos, np.sin)]); grid(m, np.stack([f(x0, d - .0035), f(x0 + .0008, d), f(x1 - .0008, d), f(x1, d - .0035)]), role)
def tasma(m, fr, R, x0, x1, d, n, role, przes=0., obrot=0.):
    """Pierścień z panelem atlasu rozwiniętym na cały obwód (rząd perforacji, taśma z rozdarciami)."""
    a = np.linspace(-90, 270, n + 1); f = lambda x, e: fr.p(np.full(n + 1, x), *[(R(x - przes, a - obrot) + .004 + e) * t(rad(a)) for t in (np.cos, np.sin)]); grid(m, np.stack([f(x0, d), f(x1, d)], 1), role, flip=True)
def proteza(B, cut, P, Ru, Rl, naskora, wagi):
    """B: kość -> początek; cut: (środek, normalna, pierścień); Ru, Rl: obrysy; naskora(h, d): rząd na skórze przy cięciu; wagi(p): wagi skóry."""
    m = Mesh(); up = (0, 0, 1); S, U, L, H = (J + 'L_' + k for k in ('Shoulder', 'UpperArm', 'LowerArm', 'Hand')); lv = P['n']; g = P['styk_szpara']; sz = P['opaska_szer']; c, n, ring = cut
    fu = Frame(B[U], B[L] - B[U], up); lu = np.linalg.norm(B[L] - B[U]); fl = Frame(B[L], B[H] - B[L], up); ll = np.linalg.norm(B[H] - B[L]); fas = P['fasety']
    # --- styk ze skórą: wspólna płaszczyzna cięcia, różne wykończenie
    if P['skorny']:
        rd = (ring - c) / np.linalg.norm(ring - c, axis=1)[:, None]; hk = sz * (1 - .62 * np.clip(-rd[:, 2] * 1.25, 0, 1) ** 1.5); hd = -.004 * np.clip(-rd[:, 2], 0, 1)   # pod pachą węższa
        Q = naskora(hd + hk / 2, .001); W = [wagi(q, .05) for q in Q]; k = len(W); W = [{b: sum(W[(i + e) % k].get(b, 0) for e in (-1, 0, 1)) / 3 for b in sorted({b for e in (-1, 0, 1) for b in W[(i + e) % k]})} for i in range(k)]
        def pas(h0, h1, d, role):
            b = len(m.W); grid(m, np.stack([naskora(h0, .0004), naskora(h0 + .0005, d), naskora(h1 - .0005, d), naskora(h1, .0004)]), role, True); m.W[b:] = [W[i % k] for _ in range(4) for i in range(k + 1)]
        m.part('bizuteria', W[0]); b = len(m.W); q = np.stack([naskora(hd + .0005, .0045), naskora(hd + hk - .0005, .0045)], 1); grid(m, np.concatenate([q, q[:1]]), 'collar', flip=True); m.W[b:] = [W[i % k] for i in range(k + 1) for _ in range(2)]
        for h0, h1 in ((hd, hd + .0045), (hd + hk - .0045, hd + hk)): m.sub(); pas(h0, h1, .0062, 'copper')
        if P['mankiet']:   # obręcz na przedramieniu, sztywna
            x1 = ll - .020; x0 = x1 - P['mankiet']; m.part('mankiet', L); tasma(m, fl, Rl, x0, x1, -.0014, 20, 'collar')
            m.part('os_lokcia_zlota', L); r = Rl(0., 90) + .0035; lathe(m, fl.at(.002, 0, r).axis((0, 0, 1), (1, 0, 0)), [(-.014, .0125, 'copper'), (.0010, .0125, 'copper'), (.0022, .0108, 'copper'), (.0022, .0085, 'black'), (.0012, .0080, 'black'), (.0012, .0050, 'copper'), (.0030, .0040, 'copper')], 14, cap=(0, 1)); m.part('mankiet_brzeg', L)
            for a_, b_ in ((x0 - .001, x0 + .0045), (x1 - .0045, x1 + .001)): m.sub(); pierscien(m, fl, Rl, a_, b_, .0002, 18, 'copper')
        return m
    m.part('kolnierz', S); rd = ring - c; ln = np.linalg.norm(rd, axis=1)[:, None]; rd = rd / ln; row = lambda h, d: ring + rd * d + n * h; w0 = -sz * .55; w1 = w0 + sz; gr = .0055 if lv != 3 else .0045
    grid(m, np.stack([row(w0 - .002, .0005), row(w0, gr)]), 'ivory2' if lv != 3 else 'black', True); q = np.stack([row(w0, gr), row(w1, gr)], 1); grid(m, np.concatenate([q, q[:1]]), 'collar', flip=True)
    grid(m, np.stack([row(w1, gr), row(w1 + .002, .001), row(w1 + .002, -.010)]), 'ivory2' if lv != 3 else 'black', True); m.sub(); grid(m, np.stack([row(w1 + .002, -.010), row(-.002, -.013), c + (ring - c) * .06 - n * .004]), 'dark', True)
    if P['styk'] != 'opaska': m.part('uszczelka', S); grid(m, np.stack([row(w0 - .002 - g, .0010), row(w0 - .0015, .0016)]), 'black', True)   # szpara między skórą a kołnierzem
    if P['blizna'] > .5:
        m.part('skora_blizna', S); b = len(m.UV); f = lambda h, d: (lambda r: np.concatenate([r, r[:1]]))(naskora(h, d)); an = np.arange(25); gb = .0012 * np.sin(an * 2.4)[:, None]
        R3 = np.stack([f(w0 - .020, .0004), f(w0 - .016, .0022), f(w0 - .009, .0016), f(w0 - .003, .0040), f(w0 + .004, gr + .0045), f(w0 + .008, gr + .0004)]); R3 += gb * (R3 - c) / np.linalg.norm(R3 - c, axis=2)[..., None]; grid(m, R3, 'blizna')
        for i, ad in enumerate((1, 4, 7, 10, 22)):
            m.part('klamra', S); o = f(w0 - .010, .003)[ad]; e = row(w1 - .004, gr + .001)[ad]; t = np.cross(n, rd[ad]); block(m, Frame(o, e - o, rd[ad]), np.linalg.norm(e - o), .0055, .005, .0012, 'steel')
    elif P['blizna'] > 0:
        m.part('skora_brzeg', S); grid(m, np.stack([naskora(w0 - .006, .0006), naskora(w0 - .001, .0008)]), 'scar', True)
    # --- rdzeń wspólny (wymiary z projekt.md)
    m.part('kula_barku', U); s = np.linspace(-1.25, 1.1, 7); lathe(m, fu, [(.029 * np.sin(t), .029 * np.cos(t), 'dark2') for t in s], 14)
    m.part('rdzen_ramienia', U); lathe(m, fu, [(.026, .017, 'rib'), (.034, .022, 'dark2'), (.076, .022, 'dark'), (.080, .019, 'core'), (lu - .100, .019, 'core'), (lu - .052, .019, 'dark2'), (lu - .048, .021, 'dark2'), (lu - .038, .021, 'dark2')], 12)
    if P['silownik']:   # z v2: cylinder na ramieniu, tłoczysko na dźwigni za osią łokcia; kości celują w siebie
        fd = fl.axis((np.cos(FI0), np.sin(FI0), 0), (0, 0, 1)); m.part('dzwignia', L)
        for z in (-1, 1): block(m, fd.at(-.006, 0, z * .0085), RP + .014, .016, .005, .0015, 'steel', None, .8)
        lathe(m, fd.at(RP, 0, -.012).axis((0, 0, 1), (1, 0, 0)), [(0, .0048, 'copper'), (.024, .0048, 'copper')], 8); a, p = silownik(B); fc = Frame(a, p - a, up)
        m.part('kotwa', U); block(m, Frame(fu.p(lu + KOT[0], .002, 0), fu.e2, up), KOT[1] + .004, .018, .022, .003, 'dark2')
        m.part('cylinder', CYL); lathe(m, fc, [(-.008, .0065, 'dark2'), (-.004, .0088, 'steel'), (.058, .0088, 'steel'), (.058, .0098, 'dark2'), (.068, .0098, 'dark2'), (.070, .0070, 'dark2')], 10)
        m.part('tloczysko', ROD); fp = Frame(p, a - p, up); lathe(m, fp, [(.004, .0042, 'copper'), (.080, .0042, 'copper')], 8); lathe(m, fp.at(0, 0, -.0055).axis((0, 0, 1), (1, 0, 0)), [(0, .0085, 'steel'), (.011, .0085, 'steel')], 8)
    for z in (-1, 1): m.part('widelec_lokcia', U); block(m, fu.at(lu - .046, 0, z * .0165), .058, .020, .007, .0025, 'dark2')
    m.part('piasta_lokcia', L); lathe(m, fl.at(0, 0, -.012).axis((0, 0, 1), (1, 0, 0)), [(0, .022, 'dark'), (.024, .022, 'dark')], 14); block(m, fl.at(.012), .036, .024, .022, .004, 'dark')
    m.part('rdzen_przedramienia', L); lathe(m, fl, [(.045, .022, 'rib'), (.078, .022, 'dark'), (.082, .013, 'core'), (.150, .013, 'dark2'), (.170, .010, 'dark2'), (.205, .010, 'dark'), (ll - .020, .011, 'dark')], 12)
    # --- osłony ramienia
    G = P['szczelina_lokcia'] / 2; ci = lambda a: np.clip(-np.cos(rad(a)), 0, 1)   # 1 od strony zgięcia
    if P['naramiennik'] is not None:
        m.part('naramiennik', U); d = P['naramiennik'] - .001 * (lv == 3)
        B3 = P['beben_lokcia']   # zamknięty bark: większy zasięg w stronę ciała i ramienia
        shell(m, fu, lambda a: -.026 - .010 * np.sin(a) - .008 * B3, lambda a: .040 + .024 * np.sin(a) ** 2 + .010 * B3, (0, .12, .35, .65, .92, 1), A([.040, .047, .052, .051, .047, .043]) + d, A([.036, .046, .053, .053, .049, .045]) + d, 8 - 22 * B3, 172 + 22 * B3, 12 if fas > 10 else 8, .0045, .95, 'cap')
    if P['oslona_ramienia'] is not None:
        m.part('skorupa_ramienia', U); sp = P['szczelina_plyt']; xa = lambda a: .056 + .034 * np.clip(-np.sin(rad(a)), 0, 1) ** 1.5; xb = (lambda a: lu - G * (.62 + .90 * ci(a))) if lv == 2 else (lambda a: lu - G - .039 * ci(a))
        for kt, k_ in (((34, 196), 8), ((196 + sp, 326), 6)) if sp else ((None, fas),): oslona(m, fu, Ru, xa, xb, P['oslona_ramienia'], k_, 'upper', 'ivory2', kt, panel=.056); m.sub()   # z tyłu otwarta dla siłownika
    # --- łokieć
    if P['beben_lokcia']:
        m.part('beben_lokcia', L); f = fl.axis((0, 0, 1), (1, 0, 0)); lathe(m, f.at(-.027), [(0, .024, 'black'), (.004, .028, 'black'), (.050, .028, 'black'), (.054, .024, 'black')], 14)
        ze = Rl(.004, 90) + .004; m.part('nakladka_lokcia', L); lathe(m, f.at(.024), [(0, .014, 'dark'), (ze - .026, .014, 'dark'), (ze - .026, .029, 'ivory2'), (ze - .022, .032, 'ivory'), (ze - .018, .032, 'ivory2'), (ze - .015, .027, 'ivory'), (ze - .015, .015, 'black'), (ze - .013, .015, 'black'), (ze - .013, .010, 'steel'), (ze - .009, .010, 'steel')], 6, cap=(0, 1), phase=np.pi / 6)
        t = rad(np.linspace(14, 106, 6)); r = Ru(lu - .012, 0) + .0085; m.sub(); pt = lambda r_, z: np.stack([fl.p(r_ * np.cos(q), r_ * np.sin(q), z) for q in t])
        grid(m, np.stack([pt(r - .001, -.024), pt(r + .0045, -.018), pt(r + .0045, .018), pt(r - .001, .024)]), 'ivory'); grid(m, np.stack([pt(r - .004, .024), pt(r - .004, -.024)]), 'dark')
        for z in (-1, 1): grid(m, np.stack([pt(r - .001, z * .024), pt(r - .004, z * .024)])[::z], 'ivory2')
        for q in (0, -1): grid(m, np.stack([np.stack([pt(r - .001, -.024)[q], pt(r + .0045, -.018)[q], pt(r + .0045, .018)[q], pt(r - .001, .024)[q]]), np.stack([pt(r - .004, z)[q] for z in (-.024, -.018, .018, .024)])]), 'ivory2', flip=q == 0)
    else:
        for z in (-1, 1): m.part('os_lokcia', U); lathe(m, fu.at(lu, 0, z * .013).axis((0, 0, z), (1, 0, 0)), [(0, .0185, 'dark2'), (.007, .0185, 'dark2'), (.007, .017, 'copper' if lv == 2 else 'dark2'), (.012, .017, 'copper' if lv == 2 else 'steel'), (.0135, .0150, 'copper')], 14, cap=(0, 'disc'))
    # --- przedramię
    d = P['przedr_przesuw']; o_ = P['przedr_obrot']; gw = P['szczelina_nadg']; x0 = (lambda a: G * (.62 + .90 * ci(a))) if lv == 2 else (lambda a: G + .039 * ci(a)) if lv == 3 else (lambda a: .046 + .014 * ci(a)); x1 = ll - .012 - gw + d * 1.3
    m.part('skorupa_przedramienia', L)
    for kt, k_ in (((P['przedr_katy'], fas),) if not P['szczelina_plyt'] else (((-90, 118), 9), ((118 + P['szczelina_plyt'], 270), 7))): oslona(m, fl, Rl, x0, x1, P['oslona_przedr'], k_, 'fore', 'fore2' if lv != 2 else 'ivory2', kt, panel=.020 if lv != 1 else .046, przes=d, obrot=o_); m.sub()
    if P['opaski']:
        e = P['oslona_przedr'] + .0022
        for x, b, role in ((.078, .012, 'black'), (.128, .024, 'tasma'), (.196, .012, 'black')):
            m.part('opaska', L); (tasma if role == 'tasma' else pierscien)(m, fl, Rl, x, x + b, e, 16, role, d, o_)
            if b < .02: m.sub(); q = Rl(x - d, 118 - o_) + .004 + e; t = rad(118); block(m, Frame(fl.p(x - .002, q * np.cos(t), q * np.sin(t)), fl.e1, fl.p(0, np.cos(t), np.sin(t)) - fl.o), .016, .014, .007, .0015, 'steel')
    # --- kable przez łokieć, wagi mieszane
    for i in range(P['kable_n']):
        pe = P['kable_petla']; t = rad((62, 95, 28)[i] if lv == 1 else 40); r = P['kable_sr'] / 2; y, z = np.cos(t), np.sin(t); r0 = .023 if lv == 1 else .0215; dl = 1 if lv == 1 else .5; a = fu.p(lu - .105 * dl + .012 * i, r0 * y, r0 * z); b = fl.p(.075 * dl + .006 * i, (r0 + .004 * (lv == 1)) * y, (r0 + .004 * (lv == 1)) * z); out = fu.p(0, y, z) - fu.o; nn = 12
        pts = bez(a, a + fu.e1 * .030 * dl + out * pe * (1.25 - .2 * i), b - fl.e1 * .030 * dl + out * pe * (1.25 - .2 * i), b, nn); W = [{U: 1 - v, L: v} for v in (lambda q: q * q * (3 - 2 * q))(np.linspace(0, 1, nn))]
        m.part('kabel', U); tube(m, pts, r, 7, ('rubber', 'red', 'rubber')[i], W)
        if i == 1: tube(m, pts[5:8], r * 1.45, 7, 'orange', W[5:8])   # taśma na przewodzie
        for q, w, fr_, sg in ((a, U, fu, 1), (b, L, fl, -1)): m.part('wtyk', w); lathe(m, Frame(q - fr_.e1 * sg * .006, fr_.e1 * sg + out * .25, out), [(0, r * 1.5, 'copper'), (.013, r * 1.5, 'copper'), (.016, r * 1.1, 'dark')], 8)
    # --- dłoń
    F = ('Index', 'Middle', 'Ring', 'Little'); K1 = A([B[J + 'L_' + f + '1'] for f in F]); kc = K1.mean(0); fh = Frame(B[H], kc - B[H], up); lh = np.linalg.norm(kc - B[H]); y = (K1 - B[H]) @ fh.e2; yc = (y.max() + y.min()) / 2; wd = y.max() - y.min() + .020; e = P['oslona_dloni'] + .001
    m.part('nadgarstek', H); s = np.linspace(-1.2, 1.2, 6); rn = .012 if lv != 3 else .019; lathe(m, fh, [(rn * np.sin(t), rn * np.cos(t), 'dark2') for t in s], 12); lathe(m, fh.axis((0, 1, 0), (0, 0, 1)), [(-.020, .005, 'copper'), (.020, .005, 'copper')], 8)
    w = wd / 2 * P['dlon_szer']; wn = w * .72; gd = .0012; x0, x1 = .010, lh - .006; i = .008; zt = .016 + e   # zwężona do nadgarstka, dwie płyty, nasada kciuka (z v2)
    m.part('srodrecze', H); slab(m, fh, [(x0, yc - wn + .003), (x1, yc - w + .003), (x1, yc + w - .003), (x0, yc + wn - .003)], -.011, .010, .003, 'dark')
    m.part('oslona_dloni', H); x0 = .012 if lv != 3 else .004
    if lv != 3:
        slab(m, fh, [(x0, yc - wn + i), (x0 + i, yc - wn), (x1 - i, yc - w), (x1, yc - w + i * .6), (x1 + .003, yc - gd), (x0, yc - gd)], .006, zt + .002, .004, 'ivory', 'hand'); m.sub()
        slab(m, fh, [(x0, yc + gd), (x1 + .003, yc + gd), (x1 - .003, yc + w - i * .6), (x1 - .003 - i, yc + w), (x0 + i, yc + wn), (x0, yc + wn - i)], .006, zt, .004, 'fore' if lv == 1 else 'ivory', None if lv == 1 else 'hand')
    else: slab(m, fh, [(x0, yc - wn + i), (x0 + i, yc - wn), (x1 - i, yc - w), (x1, yc - w + i), (x1, yc + w - i), (x1 - i, yc + w), (x0 + i, yc + wn), (x0, yc + wn - i)], .006, zt + .002, .004, 'ivory', 'hand')
    if P['oslona_klykci']: m.part('oslona_klykci', H); slab(m, fh, [(x1 - .014, yc - w * .98), (x1 + .008, yc - w * .90), (x1 + .008, yc + w * .90), (x1 - .014, yc + w * .98)], .010, .0235, .004, 'ivory2')
    m.part('poduszka', H); slab(m, fh.axis((1, 0, 0), (0, 0, -1)), [(.016, -yc - wn + .008), (lh - .014, -yc - w + .008), (lh - .014, -yc + w - .008), (.016, -yc + wn - .008)], .009, .016, .003, 'dark2' if lv != 3 else 'ivory')
    q0, q1 = B[J + 'L_Thumb1'], B[J + 'L_Thumb2']; m.part('nasada_kciuka', H); f = Frame(q0, q1 - q0, (0, -.6, .8)); block(m, f.at(-.018), .028, .022, .020, .004, 'ivory', None, .86)
    for k_ in range(P['ciegna']):   # cięgno: gniazdo w przedramieniu, prowadzenie nad nadgarstkiem, kłykieć gołego palca
        f_ = ('Middle', 'Ring')[k_]; b = B[J + 'L_%s1' % f_] + fh.e3 * .012; yk = (k_ - .5) * .012; p_ = [fl.p(ll - .062, yk, .017), fl.p(ll - .020, yk, .020), fh.p(.004, yc * .3 + yk, .0235), fh.p(.030, yc + yk * 1.3, .0235), b - fh.e1 * .010 + fh.e3 * .003, b]
        m.part('ciegno', H); tube(m, p_, .0028, 5, ('steel', 'red')[k_], [{L: 1.}, {L: .8, H: .2}, {H: .9, L: .1}, {H: 1.}, {H: 1.}, {H: 1.}])
    for f in F + ('Thumb',):
        q = [B[J + 'L_%s%s' % (f, k)] for k in ('1', '2', '3', '3_end')]; th = f == 'Thumb'; gola = f in P['palce_bez_oslon']; w = {'Little': .0135, 'Thumb': .0165}.get(f, .0150) * (.62 if gola else 1.06 if lv == 3 else 1.)
        for i in range(3 if f not in P['palce_brak'] else 1):
            b = J + 'L_%s%d' % (f, i + 1); dd = q[i + 1] - q[i]; ln = np.linalg.norm(dd) + (.004 if i == 2 else 0); k = w * (1 - .1 * i); fr = Frame(q[i], dd, (0, -.6, .8) if th else up); js = .56 if gola else .36 if lv == 3 else .40
            m.part('staw_' + f, b); lathe(m, fr.at(0, -k * .52).axis((0, 1, 0), (0, 0, 1)), [(0, k * js, 'dark2'), (k * 1.04, k * js, 'steel' if gola else 'dark2')], 7)
            x0_ = k * (.12 if lv == 3 else .30); ob_ = 'red' if lv == 1 and f == 'Thumb' and i == 1 else 'ivory'
            m.part('czlon_' + f, b); block(m, fr, ln - k * (.20 if lv == 3 else .45), k, k * .92, .003, 'dark2' if gola else 'dark' if i == 2 else ob_, None if gola or i == 2 or ob_ == 'red' else 'fing', .9, x0_)
            if i == 2 and not gola: m.sub(); block(m, fr.at(0, 0, k * .22), ln - k * (.55 if lv == 3 else .75), k * .96, k * .66, .0028, 'ivory', None, .82, k * (.2 if lv == 3 else .42))
    return m
def disc(m, a, b, r, role):
    f = Frame(a, b - a, (.3, .4, .8)); lathe(m, f, [(-.002, r * .7, role), (0, r, role)], 8, cap=(1, 0)); l = np.linalg.norm(b - a); lathe(m, f.at(l), [(0, r, role), (.004, r * .55, role)], 8, cap=(0, 1))
def rekaw_skorny(m, V, F_, W, B, blysk=128., rzezba=0.):
    """Poziom 4: siatka zdrowej ręki jako powłoka, nowe UV: droga od barku do opuszek i kąt względem błysku."""
    import atlas; U, L, H = (J + 'L_' + k for k in ('UpperArm', 'LowerArm', 'Hand')); up = (0, 0, 1); fu = Frame(B[U], B[L] - B[U], up); fl = Frame(B[L], B[H] - B[L], up); lu = np.linalg.norm(B[L] - B[U]); ll = np.linalg.norm(B[H] - B[L])
    V = A(V); s = np.zeros(len(V)); a = np.zeros(len(V)); xl = (V - fl.o) @ fl.e1; xu = (V - fu.o) @ fu.e1; ang = lambda f: np.degrees(np.arctan2((V - f.o) @ f.e3, (V - f.o) @ f.e2)); gora = xl < 0; s = np.where(gora, .4 * np.clip(xu / lu, 0, 1), .4 + .4 * xl / ll); a = np.where(gora, ang(fu), ang(fl))
    for i, w in enumerate(W):
        b = max(w, key=w.get)
        if xl[i] > ll + .004: s[i] = .87
        if b[-1] == '3' and '_L_' in b:
            q0, q1 = B[b], B[b + '_end']; d = q1 - q0; s[i] = .87 + .13 * np.clip((V[i] - q0) @ d / (d @ d), 0, 1.0)
    if rzezba:   # bark, brzusiec przedramienia; przy opasce, łokciu i nadgarstku zero
        c = lambda k: np.clip(np.cos(rad(a - k)), 0, 1); h = rzezba * (.0030 * np.exp(-((s - .17) / .055) ** 2) * c(100) + .0045 * np.exp(-((s - .50) / .055) ** 2) * c(95) + .0025 * np.exp(-((s - .53) / .06) ** 2) * c(200))
        o = np.where(gora[:, None], fu.o + np.outer(xu, fu.e1), fl.o + np.outer(xl, fl.e1)); q = V - o; V = V + q / np.maximum(1e-6, np.linalg.norm(q, axis=1))[:, None] * h[:, None]
    d = (a - blysk + 180) % 360 / 360; u0, v0, u1, v1 = atlas.rect('skora'); N = len(V); V2 = [*V]; W2 = [*W]; D2 = [*d]; S2 = [*s]; mp = {}; G = []
    for f in F_:
        if max(d[i] for i in f) - min(d[i] for i in f) > .5:
            g = []
            for i in f:
                if d[i] < .5:
                    if i not in mp: mp[i] = len(V2); V2.append(V[i]); W2.append(W[i]); D2.append(1.); S2.append(s[i])
                    i = mp[i]
                g.append(i)
            f = g
        G.append(f)
    m.part('skora_rekaw', U); m.add(np.array(V2), G, np.stack([u0 + (u1 - u0) * A(S2), v0 + (v1 - v0) * A(D2)], -1), W=W2)
