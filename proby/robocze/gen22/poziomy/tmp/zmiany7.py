import re
D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy/'
def ed(f,*p):
    s=open(D+f).read()
    for a,b in p:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+f,'w').write(s)
# --- bryly: płyta z v2
v=open(D+'../modyfikacje/v2/bryly.py').read(); slab=v[v.index('def slab('):v.index('def oval(')]
s=open(D+'bryly.py').read(); s=s.replace('def tube(',slab+'def tube(',1); open(D+'bryly.py','w').write(s)
# --- scena: cień mechaniki z v2
ed('scena.py',("    shade = np.where(s1[..., None], 1., cs); shade","    cm = np.array([.325, .343, .617]); cs = np.where(mech[..., None], cm, cs); cd = np.where(mech[..., None], cm * .5, cd)   # cień mechaniki z v2: chłodny fiolet\n    shade = np.where(s1[..., None], 1., cs); shade"))
# --- postac: kości pomocnicze siłownika i celowanie po pozie (z v2)
a=v2=open(D+'../modyfikacje/v2/postac.py').read(); add=a[a.index('def addbone('):a.index('def pose(')]
ed('postac.py',("J = 'J_Bip_'\n","J = 'J_Bip_'; CYL, ROD = 'J_Mod_L_Silownik', 'J_Mod_L_Tloczysko'\n_pose = pose\n"+add+'''def pose(arm, rot):
    """Poza, a po niej dwie kości siłownika celują w siebie (z próby modyfikacje v2)."""
    _pose(arm, rot)
    if CYL in arm.pose.bones:
        bc, bd = arm.pose.bones[CYL], arm.pose.bones[ROD]; W = arm.matrix_world; a, d = (W @ bc.matrix).to_translation(), (W @ bd.matrix).to_translation(); pose.skok = (a - d).length * 1000
        for b, v in ((bc, d - a), (bd, a - d)):
            m = W @ b.matrix; q = m.to_3x3().col[1].rotation_difference(v); h = m.to_translation(); b.matrix = W.inverted() @ Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ m
        bpy.context.view_layer.update()
'''))
# --- parametry
ed('parametry.py',
("dod('naramiennik',       None,           .002,       .000,        None)","dod('naramiennik',       None,           .002,       .007,        None)"),
("dod('oslona_ramienia',   None,           .000,      -.001,       -.004)","dod('oslona_ramienia',   None,          -.001,       .002,       -.004)"),
("dod('oslona_przedr',     .009,           .000,      -.001,       -.004)","dod('oslona_przedr',     .009,          -.001,       .001,       -.004)"),
("dod('szczelina_lokcia',  .160,           .062,       .024,        0.)","dod('szczelina_lokcia',  .160,           .084,       .016,        0.)"),
("dod('szczelina_nadg',    .032,           .014,       .005,        0.)","dod('szczelina_nadg',    .032,           .030,       .003,        0.)"),
("dod('polysk',            .1,             .35,        .2,          .6)","dod('polysk',            0.,             0.,         .25,         .75)"),
("dod('zuzycie',           .8,             .2,         .3,          0.)","dod('zuzycie',           1.,             .6,         .3,          0.)"),
("dod('opaska_szer',       .022,           .022,       .014,        .024)","""dod('opaska_szer',       .022,           .022,       .014,        .040)
# dodane po ocenie na ślepo
dod('silownik',          1,              1,          0,           0)          # widoczny siłownik przez łokieć (kości J_Mod_L_*)
dod('szczelina_plyt',    0.,             5.,         0.,          0.)         # stopnie; prawdziwa szczelina między dwiema płytami osłony
dod('ciegna',            2,              0,          0,           0)          # stalowe cięgna z przedramienia do gołych palców
dod('palce_brak',        ('Little',),    (),         (),          ())         # zostaje tylko nasada
dod('dlon_szer',         1.,             1.,         .92,         1.)
dod('oslona_klykci',     0,              0,          1,           0)
dod('mankiet',           0.,             0.,         0.,          .038)       # druga złota obręcz, na przedramieniu
dod('porcelana',         0,              0,          0,           1)          # powłoka w innym odcieniu niż skóra; 0 = kolor skóry
dod('rzezba',            0.,             0.,         0.,          1.)         # wysklepienie mięśni powłoki"""),
("ivory=('#c9b98a', '#e2d8bb', '#2f4a6b', '#f4d6c2'), ivory2=('#8f8257', '#b9ae92', '#5b7a9c', '#e3ab93')","ivory=('#c9b98a', '#bcc0bb', '#3b618f', '#e6e9f0'), ivory2=('#8f8257', '#8d928e', '#86abd4', '#b9a06a')"),
("dark2=('#41474f', '#41474f', '#223650', '#41474f')","dark2=('#41474f', '#41474f', '#24405f', '#41474f')"),
("copper=('#8a4b32', '#c8783a', '#14181f', '#c79a4b')","copper=('#8a4b32', '#c8783a', '#14181f', '#d2a045')"),
("amber=('#5f7f78', '#d9622b', '#d5dbe0', '#efe6dc')","amber=('#5f7f78', '#d9622b', '#d5dbe0', '#d2a045')"),
("orange=('#d9622b', '#d9622b', '#d5dbe0', '#c79a4b')","orange=('#c96a3a', '#d9622b', '#e4e9ee', '#c79a4b')"),
("skin=('#eec3a8', '#f6d2b6', '#f6d2b6', '#f4d6c2'), fore=('#5f7f78', '#e2d8bb', '#2f4a6b', '#f4d6c2'), fore2=('#43605a', '#b9ae92', '#5b7a9c', '#e3ab93')","skin=('#eec3a8', '#f6d2b6', '#f6d2b6', '#e6e9f0'), fore=('#5f7f78', '#bcc0bb', '#3b618f', '#e6e9f0'), fore2=('#43605a', '#cdbd86', '#86abd4', '#b9a06a')"),
("def poziom(n):\n    p =","""WARIANT = {5: (4, dict(porcelana=0, polysk=.6, opaska_szer=.024, mankiet=0., rzezba=0.), dict(skin='#f4d6c2', ivory='#f4d6c2', ivory2='#e3ab93', copper='#c79a4b', amber='#efe6dc'))}   # 5 = poziom 4 w kolorze skóry
def poziom(n):
    if n in WARIANT: b, zm, kol = WARIANT[n]; p = poziom(b); p.update(zm); p['kol'].update(kol); return p
    p ="""),
("4: 'na miarę'}","4: 'na miarę', 5: 'na miarę, kolor skóry'}"))
# --- proteza
ed('proteza.py',
("J = 'J_Bip_'; rad = np.radians\n","""J = 'J_Bip_'; rad = np.radians; CYL, ROD = 'J_Mod_L_Silownik', 'J_Mod_L_Tloczysko'
RP, FI0, KOT = .034, np.radians(140), (-.112, .037)   # z v2: dźwignia 34 mm od osi łokcia, jej kąt w spoczynku, kotwa cylindra względem łokcia
def silownik(B):
    fu = Frame(B[J + 'L_LowerArm'], B[J + 'L_LowerArm'] - B[J + 'L_UpperArm'], (0, 0, 1)); fl = Frame(B[J + 'L_LowerArm'], B[J + 'L_Hand'] - B[J + 'L_LowerArm'], (0, 0, 1))
    return fu.p(KOT[0], KOT[1], 0), fl.p(RP * np.cos(FI0), RP * np.sin(FI0), 0)
"""),
("v0 + (v1 - v0) * (aa - c0) / (c1 - c0)]","v0 + (v1 - v0) * np.clip((aa - c0) / (c1 - c0), 0, 1)]"),
("""        for h0, h1 in ((0, .0045), (sz - .0045, sz)): m.sub(); pas(h0, h1, .0044, 'copper')
        return m""","""        for h0, h1 in ((0, .0045), (sz - .0045, sz)): m.sub(); pas(h0, h1, .0044, 'copper')
        if P['mankiet']:   # obręcz na przedramieniu, sztywna
            x1 = ll - .020; x0 = x1 - P['mankiet']; m.part('mankiet', L); pierscien(m, fl, Rl, x0, x1, -.0018, 18, 'collar')
            for a_, b_ in ((x0 - .001, x0 + .0045), (x1 - .0045, x1 + .001)): m.sub(); pierscien(m, fl, Rl, a_, b_, .0002, 18, 'copper')
        return m"""),
("    m.sub(); grid(m, np.stack([row(w1 + .002, -.010)","    if g > .001: m.sub(); grid(m, np.stack([row(w0 - .002 - g, .0008), row(w0 - .0018, .0012)]), 'black', True)   # szpara między skórą a kołnierzem\n    m.sub(); grid(m, np.stack([row(w1 + .002, -.010)") if False else ("    if P['blizna'] > .5:\n","    if P['styk'] != 'opaska': m.part('uszczelka', S); grid(m, np.stack([row(w0 - .002 - g, .0010), row(w0 - .0015, .0016)]), 'black', True)   # szpara między skórą a kołnierzem\n    if P['blizna'] > .5:\n"),
("(.076, .022, 'dark'), (.080, .019, 'core'), (lu - .052, .019, 'dark2')","(.076, .022, 'dark'), (.080, .019, 'core'), (lu - .100, .019, 'core'), (lu - .052, .019, 'dark2')"),
("    for z in (-1, 1): m.part('widelec_lokcia', U)","""    if P['silownik']:   # z v2: cylinder na ramieniu, tłoczysko na dźwigni za osią łokcia; kości celują w siebie
        fd = fl.axis((np.cos(FI0), np.sin(FI0), 0), (0, 0, 1)); m.part('dzwignia', L)
        for z in (-1, 1): block(m, fd.at(-.006, 0, z * .0085), RP + .014, .016, .005, .0015, 'steel', None, .8)
        lathe(m, fd.at(RP, 0, -.012).axis((0, 0, 1), (1, 0, 0)), [(0, .0048, 'copper'), (.024, .0048, 'copper')], 8); a, p = silownik(B); fc = Frame(a, p - a, up)
        m.part('kotwa', U); block(m, Frame(fu.p(lu + KOT[0], .002, 0), fu.e2, up), KOT[1] + .004, .018, .022, .003, 'dark2')
        m.part('cylinder', CYL); lathe(m, fc, [(-.008, .0065, 'dark2'), (-.004, .0088, 'steel'), (.058, .0088, 'steel'), (.058, .0098, 'dark2'), (.068, .0098, 'dark2'), (.070, .0070, 'dark2')], 10)
        m.part('tloczysko', ROD); fp = Frame(p, a - p, up); lathe(m, fp, [(.004, .0042, 'copper'), (.080, .0042, 'copper')], 8); lathe(m, fp.at(0, 0, -.0055).axis((0, 0, 1), (1, 0, 0)), [(0, .0085, 'steel'), (.011, .0085, 'steel')], 8)
    for z in (-1, 1): m.part('widelec_lokcia', U)"""),
("""        shell(m, fu, lambda a: -.026 - .010 * np.sin(a), lambda a: .040 + .024 * np.sin(a) ** 2,""","""        B3 = P['beben_lokcia']   # zamknięty bark: większy zasięg w stronę ciała i ramienia
        shell(m, fu, lambda a: -.026 - .010 * np.sin(a) - .008 * B3, lambda a: .040 + .024 * np.sin(a) ** 2 + .010 * B3,"""),
(", 8, 172, fas if fas > 10 else 6, .0045, .95, 'cap')",", 8 - 22 * B3, 172 + 22 * B3, 12 if fas > 10 else 8, .0045, .95, 'cap')"),
("P['oslona_ramienia'], fas, 'upper', 'ivory2', panel=.056)","P['oslona_ramienia'], fas, 'upper', 'ivory2', panel=.056) if False else [oslona(m, fu, Ru, X0_, X1_, P['oslona_ramienia'], k_, 'upper', 'ivory2', kt, panel=.056) for X0_, X1_ in [(lambda a: .056 + .034 * np.clip(-np.sin(rad(a)), 0, 1) ** 1.5, (lambda a: lu - G * (.62 + .90 * ci(a))) if lv == 2 else (lambda a: lu - G - .034 * ci(a)))] for kt, k_ in (((None, fas),) if not P['szczelina_plyt'] else (((34, 196), 8), ((196 + P['szczelina_plyt'], 326), 6)))]"),
("""x1 = ll - .012 - gw + d * 1.3
    m.part('skorupa_przedramienia', L); oslona(m, fl, Rl, x0, x1, P['oslona_przedr'], fas, 'fore', 'fore2', P['przedr_katy'], panel=.020 if lv != 1 else .046, przes=d, obrot=o_)""","""x1 = ll - .012 - gw + d * 1.3
    m.part('skorupa_przedramienia', L)
    for kt, k_ in (((P['przedr_katy'], fas),) if not P['szczelina_plyt'] else (((-90, 118), 9), ((118 + P['szczelina_plyt'], 270), 7))): oslona(m, fl, Rl, x0, x1, P['oslona_przedr'], k_, 'fore', 'fore2' if lv != 2 else 'ivory2', kt, panel=.020 if lv != 1 else .046, przes=d, obrot=o_); m.sub()"""),
("(ze - .018, .032, 'ivory2'), (ze - .015, .027, 'ivory')], 6, cap=(0, 1), phase=np.pi / 6)","(ze - .018, .032, 'ivory2'), (ze - .015, .027, 'ivory'), (ze - .015, .015, 'black'), (ze - .013, .015, 'black'), (ze - .013, .010, 'steel'), (ze - .009, .010, 'steel')], 6, cap=(0, 1), phase=np.pi / 6)"),
("        for q, w, fr_, sg in ((a, U, fu, 1), (b, L, fl, -1))","        if i == 1: tube(m, pts[5:8], r * 1.45, 7, 'orange', W[5:8])   # taśma na przewodzie\n        for q, w, fr_, sg in ((a, U, fu, 1), (b, L, fl, -1))"))
s=open(D+'proteza.py').read()
# stare siłowniki, które niczego nie poruszają, usunięte
i=s.index("    for i, y in enumerate((-1, 1)):\n        m.part('silownik_ramienia'"); j=s.index("    if P['silownik']:"); s=s[:i]+s[j:]
i=s.index("    for y in (-1, 1): m.part('silownik_przedramienia'"); j=s.index("    # --- osłony ramienia"); s=s[:i]+s[j:]
s=s.replace("(lambda a: lu - G - .034 * ci(a)), P['oslona_ramienia'], fas, 'upper', 'ivory2', panel=.056) if False else [","(0)) if False else [")
i=s.index("        m.part('skorupa_ramienia', U); oslona("); j=s.index("    # --- łokieć\n")
s=s[:i]+"""        m.part('skorupa_ramienia', U); sp = P['szczelina_plyt']; xa = lambda a: .056 + .034 * np.clip(-np.sin(rad(a)), 0, 1) ** 1.5; xb = (lambda a: lu - G * (.62 + .90 * ci(a))) if lv == 2 else (lambda a: lu - G - .034 * ci(a))
        for kt, k_ in (((34, 196), 8), ((196 + sp, 326), 6)) if sp else ((None, fas),): oslona(m, fu, Ru, xa, xb, P['oslona_ramienia'], k_, 'upper', 'ivory2', kt, panel=.056); m.sub()   # z tyłu otwarta dla siłownika
"""+s[j:]
# dłoń z v2
i=s.index("    m.part('nadgarstek', H)"); j=s.index("    for f in F + ('Thumb',):")
s=s[:i]+"""    m.part('nadgarstek', H); s = np.linspace(-1.2, 1.2, 6); rn = .012 if lv != 3 else .019; lathe(m, fh, [(rn * np.sin(t), rn * np.cos(t), 'dark2') for t in s], 12); lathe(m, fh.axis((0, 1, 0), (0, 0, 1)), [(-.020, .005, 'copper'), (.020, .005, 'copper')], 8)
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
"""+s[j:]
s=s.replace("        for i in range(3):\n            b = J + 'L_%s%d' % (f, i + 1); dd","        for i in range(3 if f not in P['palce_brak'] else 1):\n            b = J + 'L_%s%d' % (f, i + 1); dd")
# powłoka na miarę: wysklepienie
s=s.replace("def rekaw_skorny(m, V, F_, W, B, blysk=128.):","def rekaw_skorny(m, V, F_, W, B, blysk=128., rzezba=0.):")
s=s.replace("    d = (a - blysk + 180) % 360 / 360; u0","""    if rzezba:   # bark, brzusiec przedramienia; przy opasce, łokciu i nadgarstku zero
        c = lambda k: np.clip(np.cos(rad(a - k)), 0, 1); h = rzezba * (.0030 * np.exp(-((s - .17) / .055) ** 2) * c(100) + .0045 * np.exp(-((s - .50) / .055) ** 2) * c(95) + .0025 * np.exp(-((s - .53) / .06) ** 2) * c(200))
        o = np.where(gora[:, None], fu.o + np.outer(xu, fu.e1), fl.o + np.outer(xl, fl.e1)); q = V - o; V = V + q / np.maximum(1e-6, np.linalg.norm(q, axis=1))[:, None] * h[:, None]
    d = (a - blysk + 180) % 360 / 360; u0""")
s=s.replace("(0, k * js, 'dark2'), (k * 1.04, k * js, 'steel' if gola else 'dark2')], 8)","(0, k * js, 'dark2'), (k * 1.04, k * js, 'steel' if gola else 'dark2')], 7)")
open(D+'proteza.py','w').write(s)
ed('cztery.py',
("np.where(sk[G - 1], 0, .6 + .4 * polysk)","np.where(sk[G - 1], 0 if not porc else .6 + .4 * polysk, .6 + .4 * polysk)"),
("def mech4(m, arm, name, mat, polysk):","def mech4(m, arm, name, mat, polysk, porc=0):"),
("np.where(sk[G - 1], .1, g)","np.where(sk[G - 1], .1 if not porc else .58, g)"),
("WW, B); b =","WW, B, rzezba=P['rzezba']); b ="),
("o1 = mech4(m, arm, 'rekaw', mat, 0)","o1 = mech4(m, arm, 'rekaw', mat, P['polysk'], P['porcelana'])"),
("            arms = [J_(k)","            if P['silownik']: ka, kp = proteza.silownik(B); addbone(arm, CYL, J_('UpperArm'), ka, ka + (kp - ka) * .7); addbone(arm, ROD, J_('LowerArm'), kp, kp + (ka - kp) * .7)\n            arms = [J_(k)"))
# --- atlas
ed('atlas.py',
("text('fore', 128, 128, '214 zł', 15, '#e9e6da', sx=.62, bold=False)","text('fore', 126, 137, '214 zł', 15, '#e9e6da', sx=.42, bold=False)"),
("fill('fore', 'fore'); wear('fore', 2, 46, 'fore2', 9, 'copper')","""fill('fore', 'fore'); wear('fore', 2, 46, 'fore2', 9, 'copper'); r = random.Random(21); x0, y0, x1, y1 = P['fore']
        def plama(n, x, a, g, c, c2=None):   # zdarta farba albo smar: nieregularny płat, środek goły metal
            t = T(n); q = [(x + g * r.uniform(.6, 1.2) * math.cos(k * .57), a + g * 1.35 * r.uniform(.6, 1.1) * math.sin(k * .57)) for k in range(11)]; d.polygon([t(*k) for k in q], fill=c_(c)); d.polygon([t((u - x) * .62 + x, (v - a) * .62 + a) for u, v in q], fill=c_(c2)) if c2 else 0
        for a in range(-85, 270, 17): plama('fore', r.uniform(28, 34) + 20 * (a > 60 and a < 200) * 0, a, r.uniform(4, 9), 'copper', 'steel') ; plama('fore', r.uniform(176, 186), a, r.uniform(4, 10), '#2a2723')
        [plama('fore', x, a, g, 'copper', 'steel') for x, a, g in ((42, 172, 12), (112, 185, 9), (150, 150, 11), (160, 90, 12), (95, 95, 7))]; [plama('fore', x, a, g, '#2a2723') for x, a, g in ((36, 120, 9), (30, 205, 12), (160, 200, 12))]"""),
("    if lv == 1:\n        fill('fore'","    if lv == 1:\n        r = random.Random(8); x0, y0, x1, y1 = P['core']; [d.ellipse([(u := r.uniform(x0, x1 - 40)) * K, (v := r.uniform(y0, y1 - 40)) * K, (u + r.uniform(18, 44)) * K, (v + r.uniform(12, 34)) * K], fill=c_(('copper', '#5e3424')[i % 2])) for i in range(16)]\n        fill('fore'"),
("fill('hand', 'ivory'); wear('hand', 4, 24, 'ivory2', 3, 'copper'); line('hand', [(0, .62), (.4, .62), (.55, .3), (1, .3)]); line('hand', [(.2, .62), (.32, .95)], 3); [screw('hand', *q, 10, f) for q, f in (((.12, .14), 'steel'), ((.85, .8), 'copper'))]","fill('hand', 'ivory'); [plama('hand', x, a, g / 100, c, c2) for x, a, g, c, c2 in ((.86, .3, 15, 'copper', 'steel'), (.5, .75, 13, 'copper', 'steel'), (.06, .3, 12, '#2a2723', None), (.04, .7, 15, '#2a2723', None))]; wear('hand', 4, 40, 'ivory2', 3, 'copper'); line('hand', [(.62, 0), (.62, 1)]); screw('hand', .2, .5, 12, 'steel')"),
("fill('tasma', 'orange'); [line('tasma', [(0, v), (1, v + .03)], 2, '#8f3d1a') for v in (.3, .62)]","fill('tasma', 'orange'); [line('tasma', [(0, v), (1, v + .03)], 2, '#8f3d1a') for v in (.3, .62)]; r = random.Random(3); t = T('tasma'); [d.polygon([t(u, v), t(u + r.uniform(.05, .09), v), t(u + r.uniform(0, .06), v + (.5 - v) * r.uniform(.5, 1.1))], fill=H['fore']) for u in [i / 11 for i in range(11)] for v in (0, 1) if r.random() < .75]; [line('tasma', [(u, r.uniform(.1, .5)), (u + r.uniform(.02, .06), r.uniform(.5, .9))], 6, '#dca27c') for u in [i / 14 for i in range(14)]]"),
("[full('upper', a) for a in (-30, 210)]; line('upper', [(0, 55), (34, 55), (46, 80), (90, 80), (102, 55), (130, 55)]); line('upper', [(46, 80), (46, 135), (90, 135), (90, 80)]); ring('upper', 116, 9, 'ivory2'); ring('upper', 112); text('upper', 68, 108, 'NR-3', 12)","ring('upper', 5, 14, 'fore2'); ring('upper', 14); text('upper', 56, 145, 'NR-3', 17)"),
("fill('fore', 'ivory'); wear('fore', 2, 18); [full('fore', a) for a in (-30, 205)]; line('fore', [(0, 70), (34, 70), (46, 95), (150, 95), (162, 70), (200, 70)]); line('fore', [(46, 95), (46, 160), (150, 160), (150, 95)]); ring('fore', 176, 9, 'ivory2'); ring('fore', 171); ring('fore', 14)\n        text('fore', 98, 135, 'NEUROTEK', 11); box('fore', (118, 102), (134, 114), 3, 'black'); line('fore', [(121, 108), (131, 108)], 8, 'glow')","fill('fore', 'ivory'); box('fore', (0, -90), (200, 120), 0, 'fore2'); wear('fore', 2, 30, '#e6e8e4'); ring('fore', 172)\n        text('fore', 100, 160, 'NEUROTEK', 12); box('fore', (32, 146), (48, 160), 3, 'black'); line('fore', [(35, 153), (45, 153)], 8, 'glow'); odprysk('fore', 5, 12); odprysk('upper', 6, 9)"),
("fill('cap', 'ivory'); wear('cap', 3, 8); line('cap', [(74, 8), (74, 172)]); line('cap', [(16, 8), (16, 172)]); box('cap', (26, 78), (64, 122), 3, 'orange'); text('cap', 45, 100, 'N', 22, 'ivory')","fill('cap', 'ivory'); box('cap', (20, 8), (74, 172), 0, 'orange'); line('cap', [(74, 8), (74, 172)]); line('cap', [(20, 8), (20, 172)]); wear('cap', 3, 14, '#efa07a'); odprysk('cap', 9, 7); text('cap', 46, 112, 'N', 30, '#eceee9')"),
("fill('hand', 'ivory'); wear('hand', 4, 6); line('hand', [(0, .5), (.35, .5), (.5, .3), (1, .3)]); line('hand', [(.5, .3), (.6, .72), (1, .72)]); [screw('hand', *q) for q in ((.12, .14), (.12, .86))]","fill('hand', 'ivory'); wear('hand', 4, 12, '#e6e8e4'); line('hand', [(.70, 0), (.70, 1)]); screw('hand', .2, .5, 12); odprysk('hand', 3, 5)"),
("    if lv == 2:\n","""    def odprysk(n, seed, k):   # odpryski plastiku przy krawędziach panelu
        r = random.Random(seed); l, a0, a1 = MM.get(n, (1, 0, 1)); t = T(n)
        for i in range(k): x = l * (r.uniform(0, .06) if i % 2 else r.uniform(.90, .98)); a = r.uniform(a0, a1); g = r.uniform(.012, .035); d.polygon([t(x + l * g * r.uniform(.5, 1.2) * math.cos(j * .9), a + (a1 - a0) * g * .7 * r.uniform(.5, 1.2) * math.sin(j * .9)) for j in range(7)], fill=H['dark2'])
    if lv == 2:\n"""),
("x0, x1 = 38, 83;","x0, x1 = 30, 92;"),
("144, 'T-0417', 34, 'black', False, sx=.48)","150, 'T-0417', 40, 'black', False, sx=.34)"),
("line('upper', [(83, 30), (130, 30)], 2.2); line('upper', [(83, 200), (130, 200)], 2.2)","line('upper', [(92, 30), (130, 30)], 2.2)"),
("box('fore', (56, 114), (134, 132), 0, 'black'); box('fore', (60, 117.5), (130, 128.5), 0, 'glow')","box('fore', (38, 126), (142, 160), 0, 'black'); box('fore', (43, 131), (137, 155), 0, 'glow')"),
("line('fore', [(0, 60), (150, 60), (164, 80), (200, 80)], 2.2); line('fore', [(0, 190), (150, 190), (164, 170), (200, 170)], 2.2)","line('fore', [(0, 60), (150, 60), (164, 80), (200, 80)], 2.2)"),
("box('fore', (184, -90), (194, 270), 0, 'orange'); ring('fore', 184, 2.2)","box('fore', (178, -90), (194, 270), 0, 'orange'); ring('fore', 178, 2.2)"),
("box('fore', (146, 92), (164, 122), 0, 'orange')","box('fore', (150, 128), (168, 158), 0, 'orange')"),
("box('fore', (147 + i * 2.7, 94 + j * 4.4), (149.7 + i * 2.7, 98.4 + j * 4.4), 0, 'black')","box('fore', (151 + i * 2.7, 130 + j * 4.4), (153.7 + i * 2.7, 134.4 + j * 4.4), 0, 'black')"),
("line('hand', [(0, .25), (.7, .25), (.8, .4), (1, .4)], 2.2); line('hand', [(0, .75), (.7, .75), (.8, .6), (1, .6)], 2.2)","line('hand', [(.45, 0), (.45, 1)], 2.2)"),
("fill('skora', 'skin'); t = T('skora')","""fill('skora', 'skin'); t = T('skora')
        if p['porcelana']:   # inkrustacja: cienkie złote łuki, bez rysowanego błysku (odblask liczy render z krzywizny)
            def luk(q, w):
                n = 24; e = [q[0]] + q + [q[-1]]; o = []
                for i in range(1, len(e) - 2):
                    for j in range(n): u = j / n; o.append(tuple(.5 * (2 * e[i][k] + (e[i + 1][k] - e[i - 1][k]) * u + (2 * e[i - 1][k] - 5 * e[i][k] + 4 * e[i + 1][k] - e[i + 2][k]) * u * u + (3 * e[i][k] - e[i - 1][k] - 3 * e[i + 1][k] + e[i + 2][k]) * u ** 3) for k in (0, 1)))
                d.line([t(*k) for k in o + [q[-1]]], fill=H['copper'], width=int(w * K), joint='curve')
            def kropka(u, v, r): x, y = t(u, v); d.ellipse([x - r * K, y - r * K, x + r * K, y + r * K], fill=H['copper'])
            luk([(.07, .40), (.16, .47), (.25, .60), (.33, .60), (.397, .52)], 7); luk([(.16, .47), (.22, .45), (.29, .47), (.335, .43)], 5); luk([(.25, .60), (.28, .69), (.33, .73)], 4)
            luk([(.402, .52), (.47, .42), (.56, .42), (.65, .52), (.71, .54)], 7); luk([(.47, .42), (.53, .33), (.60, .31)], 5); luk([(.56, .42), (.60, .50), (.60, .60), (.645, .66)], 4); luk([(.84, .52), (.865, .50)], 5)
            [kropka(*k) for k in ((.335, .43, 8), (.33, .73, 7), (.60, .31, 8), (.645, .66, 7))]; box('skora', (.392, 0), (.4035, 1), 0, 'copper'); box('skora', (.3965, 0), (.399, 1), 0, '#5b4a2a'); box('skora', (.803, 0), (.818, 1), 0, 'copper'); box('skora', (.8005, 0), (.803, 1), 0, '#5b4a2a'); box('skora', (.917, 0), (.932, 1), 0, 'copper')
        t = T('skora')"""),
)
s=open(D+'atlas.py').read()
i=s.index("; wd = lambda x: .022"); j=s.index("fill('collar', 'copper'); [(lambda t, u")
stary=s[i+2:j]; s=s[:i]+"\n        if not p['porcelana']:\n            "+stary.rstrip('; ')+"\n        "+s[j:]; open(D+'atlas.py','w').write(s)
