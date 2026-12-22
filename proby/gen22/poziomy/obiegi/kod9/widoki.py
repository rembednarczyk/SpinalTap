"""blender -b --factory-startup -P widoki.py -- <poziom> <zestaw>[,zestaw]; kafle do tmp/kafle/<zestaw>-<poziom>-<widok>.png"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from cztery import *
t0 = time.time(); n = int(sys.argv[-2]); Z = sys.argv[-1].split(','); KF = TMP + 'kafle/'; os.makedirs(KF, exist_ok=True)
def S(at, az, d, w, h, f, el=4, **k): look(s, at, az, d, w, h, el, math.radians(f)); return shot(s, **k)
def K_(nm, a): save(a, KF + '%s-%d-%s.png' % (z, n, nm))
ST = Z[0] in ('stroj', 'samo'); SAMO = Z[0] == 'samo'   # samo: ubranie i postawa bez protezy
if ST: import stroje
s, arm, mods, rep, ob = nosiciel(0 if SAMO else n, stroje.STROJE[n] if ST else None, 512 if '512' in Z else 1024); print('REP', n, rep, 'budowa', round(time.time() - t0, 1)); AZ = 32
kosc = lambda k: arm.matrix_world @ arm.pose.bones[J + 'L_' + k].head
for z in Z:
    t1 = time.time(); pose(arm, neutralna())
    if z == 'szkic':
        K_('a', S((.17, -.02, 1.16), 45, 2.6, 420, 900, 17)); K_('b', S((.17, -.02, 1.16), 130, 2.6, 420, 900, 17))
    if z == 'glowny':
        K_('cala', S((0, 0, .85), AZ, 5, 480, 960, 21.5, 3)); K_('reka', S((.19, -.03, 1.12), 48, 2.6, 480, 760, 16))
    if z == 'zbliz':
        K_('pacha', S((.13, 0, 1.33), 5, 2.2, 460, 460, 6.5, -12)); K_('tyl', S((.19, -.0, 1.12), 160, 2.6, 480, 760, 16)); K_('styk', S((.13, 0, 1.36), 42, 2.2, 460, 460, 6.5)); K_('lokiec', S(kosc('LowerArm'), 58, 2.2, 460, 460, 6.5)); K_('dlon', S(kosc('Hand') + Vector((0, 0, -.045)), 62, 2.2, 460, 460, 6))
        pose(arm, stoi(l=62, ell=90)); K_('zgiety', S((.19, -.09, 1.19), 52, 2.2, 460, 460, 12, 8))
    if z == '512': K_('3m', S((0, 0, .85), AZ, 3, 380, 740, math.degrees(2 * math.atan(math.tan(VFOV / 2) * 740 / 1080)), math.degrees(math.asin(.25)), gra=True)); K_('reka', S((.19, -.03, 1.12), 48, 2.6, 480, 760, 16))
    if z == 'daleko':
        for d, w, h in ((3, 380, 740), (10, 114, 222), (25, 46, 89)):
            v = 2 * math.atan(math.tan(VFOV / 2) * h / 1080); K_('%dm' % d, S((0, 0, .85), AZ, d, w, h, math.degrees(v), math.degrees(math.asin((1.6 - .85) / d)), gra=True))
    if z in ('stroj', 'samo'):
        pose(arm, stroje.poz(n)); K_('cala', S((0, 0, .85), AZ, 5, 480, 960, 21.5, 3)); K_('tyl', S((0, 0, .85), 150, 5, 480, 960, 21.5, 3)) if '-t' in sys.argv else 0
        for d, w, h in ((3, 380, 740), (10, 114, 222), (25, 46, 89)):
            v = 2 * math.atan(math.tan(VFOV / 2) * h / 1080); K_('%dm' % d, S((0, 0, .85), AZ, d, w, h, math.degrees(v), math.degrees(math.asin((1.6 - .85) / d)), gra=True))
    if z == 'pomiar':
        import hashlib
        h = hashlib.sha256()
        for o in mods: a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); h.update(a.tobytes()); h.update(repr([[(g.group, round(g.weight, 6)) for g in v.groups] for v in o.data.vertices]).encode())
        cz = {}
        for o in mods:
            nm = list(o['czesci']); a = np.empty(len(o.data.vertices), np.int32); o.data.attributes['czesc'].data.foreach_get('value', a)
            for p in o.data.polygons: k = nm[a[p.vertices[0]] - 1]; cz[k] = cz.get(k, 0) + len(p.vertices) - 2
        mt = {m.name for o in mods for m in o.data.materials}; al = {m.name for o in bpy.data.objects if o.type == 'MESH' for m in o.data.materials}
        print('REPpomiar', n, 'hash', h.hexdigest()[:12], 'mat protezy', len(mt), 'mat postaci', len(al), 'png', os.path.getsize(TMP + 'atlas%d.png' % n), 'czesci', sorted(cz.items(), key=lambda q: -q[1])[:9])
        for m in {m for o in mods for m in o.data.materials}:
            nt = m.node_tree; b = nt.nodes.new('ShaderNodeBsdfPrincipled'); t = [k for k in nt.nodes if k.type == 'TEX_IMAGE'][0]; nt.links.new(t.outputs[0], b.inputs['Base Color']); nt.links.new(b.outputs[0], [k for k in nt.nodes if k.type == 'OUTPUT_MATERIAL'][0].inputs[0])
        pose(arm, {}); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in mods + [arm]]; bpy.ops.export_scene.gltf(filepath=TMP + 'p%d.glb' % n, use_selection=True, export_animations=False, export_apply=False); print('REPglb', os.path.getsize(TMP + 'p%d.glb' % n))
    if z == 'przenik':
        import przenik
        ps = {**({'stroj%d' % k: __import__('stroje').poz(k) for k in (min(n, 4),)}), 'stoi': neutralna(), **{'lokiec%d' % a: stoi(l=62, ell=a) for a in (45, 90, 110, 125)}, 'nadg40': stoi(l=66, ell=22, extra={J + 'L_Hand': [((1, 0, 0), 40)]}), 'reka75': stoi(l=75, ell=15)}
        b, o = przenik.check(arm, mods, ob, ps); print('PrzenBAZA', n, sorted(b.items(), key=lambda q: -q[1])[:40])
        if n == 4:
            def wlasne():
                V, T, _ = przenik.ev(mods[0]); U_ = {}; ix = [U_.setdefault(tuple(round(c, 5) for c in v), i) for i, v in enumerate(V)]; q = BVHTree.FromPolygons(V, T); return {(a, b) for a, b in q.overlap(q) if a < b and not {ix[i] for i in T[a]} & {ix[i] for i in T[b]}}
            pose(arm, {}); w0 = wlasne()
            for k in ps: pose(arm, ps[k]); print('PrzenWLASNE', k, 'nowe pary trójkątów rękawa', len(wlasne() - w0))
        for k, v in o.items(): print('Przen', n, k, sorted(v, key=lambda q: -q[3])[:8])
    print('CZAS', z, round(time.time() - t1, 1))
