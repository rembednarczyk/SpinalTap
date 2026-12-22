"""blender -b --factory-startup -P widoki.py -- <poziom> <zestaw>[,zestaw]; kafle do tmp/kafle/<zestaw>-<poziom>-<widok>.png"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from cztery import *
t0 = time.time(); n = int(sys.argv[-2]); Z = sys.argv[-1].split(','); KF = TMP + 'kafle/'; os.makedirs(KF, exist_ok=True)
def S(at, az, d, w, h, f, el=4, **k): look(s, at, az, d, w, h, el, math.radians(f)); return shot(s, **k)
def K_(nm, a): save(a, KF + '%s-%d-%s.png' % (z, n, nm))
ST = Z[0] == 'stroj'
if ST: import stroje
s, arm, mods, rep, ob = nosiciel(n, stroje.STROJE[n] if ST else None); print('REP', n, rep, 'budowa', round(time.time() - t0, 1)); AZ = 32
kosc = lambda k: arm.matrix_world @ arm.pose.bones[J + 'L_' + k].head
for z in Z:
    t1 = time.time(); pose(arm, neutralna())
    if z == 'szkic':
        K_('a', S((.17, -.02, 1.16), 45, 2.6, 420, 900, 17)); K_('b', S((.17, -.02, 1.16), 130, 2.6, 420, 900, 17))
    if z == 'glowny':
        K_('cala', S((0, 0, .85), AZ, 5, 480, 960, 21.5, 3)); K_('reka', S((.19, -.03, 1.12), 48, 2.6, 480, 760, 16))
    if z == 'zbliz':
        K_('styk', S((.13, 0, 1.36), 42, 2.2, 460, 460, 6.5)); K_('lokiec', S(kosc('LowerArm'), 58, 2.2, 460, 460, 6.5)); K_('dlon', S(kosc('Hand') + Vector((0, 0, -.045)), 62, 2.2, 460, 460, 6))
        pose(arm, stoi(l=62, ell=90)); K_('zgiety', S((.19, -.09, 1.19), 52, 2.2, 460, 460, 12, 8))
    if z == 'daleko':
        for d, w, h in ((3, 380, 740), (10, 114, 222), (25, 46, 89)):
            v = 2 * math.atan(math.tan(VFOV / 2) * h / 1080); K_('%dm' % d, S((0, 0, .85), AZ, d, w, h, math.degrees(v), math.degrees(math.asin((1.6 - .85) / d)), gra=True))
    if z == 'stroj':
        pose(arm, stroje.poz(n)); K_('cala', S((0, 0, .85), AZ, 5, 480, 960, 21.5, 3)); K_('tyl', S((0, 0, .85), 150, 5, 480, 960, 21.5, 3)) if '-t' in sys.argv else 0
        for d, w, h in ((3, 380, 740), (10, 114, 222), (25, 46, 89)):
            v = 2 * math.atan(math.tan(VFOV / 2) * h / 1080); K_('%dm' % d, S((0, 0, .85), AZ, d, w, h, math.degrees(v), math.degrees(math.asin((1.6 - .85) / d)), gra=True))
    if z == 'przenik':
        import przenik
        ps = {'stoi': neutralna(), **{'lokiec%d' % a: stoi(l=62, ell=a) for a in (45, 90, 110, 125)}, 'nadg40': stoi(l=66, ell=22, extra={J + 'L_Hand': [((1, 0, 0), 40)]}), 'reka75': stoi(l=75, ell=15)}
        b, o = przenik.check(arm, mods, ob, ps); print('PrzenBAZA', n, sorted(b.items(), key=lambda q: -q[1])[:40])
        if n == 4:
            def wlasne():
                V, T, _ = przenik.ev(mods[0]); U_ = {}; ix = [U_.setdefault(tuple(round(c, 5) for c in v), i) for i, v in enumerate(V)]; q = BVHTree.FromPolygons(V, T); return {(a, b) for a, b in q.overlap(q) if a < b and not {ix[i] for i in T[a]} & {ix[i] for i in T[b]}}
            pose(arm, {}); w0 = wlasne()
            for k in ps: pose(arm, ps[k]); print('PrzenWLASNE', k, 'nowe pary trójkątów rękawa', len(wlasne() - w0))
        for k, v in o.items(): print('Przen', n, k, sorted(v, key=lambda q: -q[3])[:8])
    print('CZAS', z, round(time.time() - t1, 1))
