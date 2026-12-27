"""Nosiciel próby (ganger.vrm) z protezą w jednym z czterech poziomów. Ciało, cięcie, koszulka i spodnie wspólne."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); sys.dont_write_bytecode = True
from postac import *
import atlas, parametry, proteza
from bryly import Mesh, Frame
SZARY = '#8b8d92'
def mech4(m, arm, name, mat, polysk, porc=0):
    o = mech(m, arm, name, mat); G = np.array(m.G); sk = np.array([n.startswith('skora') for n in m.names]); me = o.data
    g = .6 + .35 * G / 110.; g = np.where(sk[G - 1], .1 if not porc else .58, g).astype(np.float32); me.attributes['grp'].data.foreach_set('value', g)
    a = me.attributes.new('mechv', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.where(sk[G - 1], 0 if not porc else .6 + .4 * polysk, .6 + .4 * polysk).astype(np.float32))
    if sk.any():   # skóra: spójne normalne
        for p in me.polygons: p.use_smooth = True
    return o
def nosiciel(n, stroj=None, atl=1024):
    """n: 0 zdrowa ręka, 1–4 poziom protezy. stroj: funkcja dodająca ubranie (wariant z zamożnością)."""
    s = setup(); arm, ms = load('ganger.vrm'); B = rest(arm); D_ = split(ms); rep = dict(baza=sum(map(ntri, D_.values())))
    for k in [k for k in D_ if 'Tops' in k or 'Tie' in k]: bpy.data.objects.remove(D_.pop(k), do_unlink=True)
    hairtint(D_, (.10, .13, .22)); skin = [o for k, o in D_.items() if 'Body_00_SKIN' in k]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in skin]; bpy.context.view_layer.objects.active = skin[0]; bpy.ops.object.join(); body = skin[0]; body.name = 'cialo'
    P0, N0 = np.array((.120, 0, 1.392)), unit3(.94, 0, .34); sd = lambda c: (np.array(c) - P0) @ N0
    za = lambda c: c.x > .05 and 1.15 < c.z < 1.475 and sd(c) > 0
    caly = body.copy(); caly.data = body.data.copy(); caly.name = 'caly'; bpy.context.scene.collection.objects.link(caly); t, _ = bvh([caly])
    AX = {1: .092, -1: .100}; ap = lambda x: [((x * AX[x], 0, 1.42), (x * .92, 0, .25))]
    neck = [((.066, 0, 0), (1, 0, 0)), ((-.066, 0, 0), (1, 0, 0)), ((0, 0, 1.36), (0, 0, 1)), ((0, 0, 1.415), (0, 0, 1)), ((.066, 0, 1.385), (.7, 0, -.7)), ((-.066, 0, 1.385), (-.7, 0, -.7))]
    def top(c, f, e=0.):
        if c.z < 1.0 + e or c.z > 1.6: return False
        for x in (1, -1):
            if (Vector(c) - Vector((x * AX[x], 0, 1.42))).dot(Vector((x * .92, 0, .25))) > -e: return False
        zn = 1.36 if c.y < .0 else 1.415
        return not (abs(c.x) < .066 + e and c.z > zn - e and (abs(c.x) < .066 + e - max(0, 1.385 - c.z) or c.y > 0))
    tank = garment(body, 'koszulka', SZARY, [((0, 0, 1.0), (0, 0, 1))] + ap(1) + ap(-1) + neck, top, lambda c: .006 + .013 * max(0, min(1, (1.16 - c.z) / .12)), .2)
    belt(arm, t, 1.03, -.005, .024); keep(body, lambda c, f: not top(c, f, .02))
    for k in [k for k in D_ if 'Bottoms' in k]: D_[k].data.materials[0] = cel('spodnie', [x for x in D_[k].data.materials[0].node_tree.nodes if x.type == 'TEX_IMAGE'][0].image, grp=.3, tint=(1.5, 1.7, 1.6))
    ob = dict(cialo=body, koszulka=tank); mods = []; ctx = dict(D=D_, body=body, caly=caly, tank=tank, arm=arm, B=B, t=t, za=za, P0=P0, N0=N0, belt=[o for o in bpy.data.objects if o.name in ('pas', 'klamra')], s=s, n=n)
    if n:
        P = parametry.poziom(n); p = TMP + 'atlas%d.png' % n; atlas.build(p, P)
        if atl != 1024:
            from PIL import Image; Image.open(p).resize((atl, atl), Image.LANCZOS).save(p)
        mat = cel('mech%d' % n, bpy.data.images.load(p), grp=.6, mech=1, alpha=False, grpattr='grp')
        rek = body.copy(); rek.data = body.data.copy(); bpy.context.scene.collection.objects.link(rek)
        keep(body, lambda c, f: not za(c), [(P0, N0)]); keep(rek, lambda c, f: za(c), [(P0, N0)])
        bm = bmesh.new(); bm.from_mesh(body.data); W = body.matrix_world; q = np.array([W @ v.co for v in bm.verts if abs(sd(W @ v.co)) < 2e-4 and (W @ v.co).x > .05 and 1.15 < (W @ v.co).z < 1.475]); bm.free()
        c = (q.max(0) + q.min(0)) / 2; c -= N0 * ((c - P0) @ N0); ey = np.array((0, 1., 0)); ez = np.cross(N0, ey); an = np.arctan2((q - c) @ ez, (q - c) @ ey); rr = np.linalg.norm(q - c, axis=1); i = np.argsort(an); an, rr = an[i], rr[i]
        th = np.arange(24) * 2 * np.pi / 24 - np.pi; r = np.interp(th, np.r_[an - 2 * np.pi, an, an + 2 * np.pi], np.r_[rr, rr, rr]); r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4
        for _ in range(3): r = np.maximum(r, (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4 * 1.004)
        ring = c + np.outer(r * np.cos(th), ey) + np.outer(r * np.sin(th), ez)
        rd = (ring - c) / np.linalg.norm(ring - c, axis=1)[:, None]
        def naskora(h, d):
            """h: odległość od płaszczyzny cięcia, liczba albo 24 wartości na obwodzie."""
            H = c + np.outer(np.broadcast_to(h, 24), N0); o = []
            for k in range(24):
                hit = t.ray_cast(Vector(H[k]), Vector(rd[k]))[0]; x = np.array(hit) if hit else H[k] + ring[k] - c
                if np.linalg.norm(x - H[k]) > 1.35 * r[k]: x = H[k] + ring[k] - c
                o.append(x)
            l = np.linalg.norm(np.array(o) - H, axis=1)
            for _ in range((8 if np.ndim(h) else 4) * (d > 0)): l = np.maximum(l, (np.roll(l, 1) + 2 * l + np.roll(l, -1)) / 4)
            return H + rd * (l + d)[:, None]
        cast = lambda o, d: (lambda h: h[3])(t.ray_cast(Vector(o), Vector(d)))
        J_ = lambda k: J + 'L_' + k; fu = Frame(B[J_('UpperArm')], B[J_('LowerArm')] - B[J_('UpperArm')], (0, 0, 1)); fl = Frame(B[J_('LowerArm')], B[J_('Hand')] - B[J_('LowerArm')], (0, 0, 1))
        Ru = proteza.Obrys(cast, fu, .0, .235, .052); Rl = proteza.Obrys(cast, fl, -.03, .25, .055); wagi = lambda p, r=.02: smooth_weights(caly, p, r)
        if P['skorny']:
            m = Mesh(); bm = bmesh.new(); bm.from_mesh(rek.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bm.verts.ensure_lookup_table(); W = rek.matrix_world; dl = bm.verts.layers.deform.active; gn = [g.name for g in rek.vertex_groups]
            V = [np.array(W @ v.co) for v in bm.verts]; F_ = [tuple(v.index for v in f.verts) for f in bm.faces]; WW = [{gn[k]: x for k, x in v[dl].items() if x > 1e-4 and gn[k].startswith(J)} for v in bm.verts]; WW = [{k: x / sum(w.values()) for k, x in w.items()} for w in WW]; bm.free()
            proteza.rekaw_skorny(m, V, F_, WW, B, rzezba=P['rzezba']); b = proteza.proteza(B, (c, N0, ring), P, Ru, Rl, naskora, wagi)
            o1 = mech4(m, arm, 'rekaw', mat, P['polysk'], P['porcelana']); o2 = mech4(b, arm, 'bizuteria', mat, P['polysk']); mods = [o1, o2]
        else:
            if P['silownik']: ka, kp = proteza.silownik(B); addbone(arm, CYL, J_('UpperArm'), ka, ka + (kp - ka) * .7); addbone(arm, ROD, J_('LowerArm'), kp, kp + (ka - kp) * .7)
            arms = [J_(k) for k in ('UpperArm', 'LowerArm', 'Hand')]; reweight(body, arms, J_('Shoulder')); reweight(tank, arms, J_('Shoulder'))
            mods = [mech4(proteza.proteza(B, (c, N0, ring), P, Ru, Rl, naskora, wagi), arm, 'proteza', mat, P['polysk'])]
        bpy.data.objects.remove(rek, do_unlink=True); rep['luz'] = [round(float(Ru(x, a) * 1000), 1) for x in (.06, .12, .2) for a in (0, 90, 180, 270)] + [round(float(Rl(x, a) * 1000), 1) for x in (.0, .05, .12, .22) for a in (0, 90, 180, 270)]
    if stroj: stroj(ctx, ob)
    bpy.data.objects.remove(caly, do_unlink=True)
    rep['proteza'] = sum(map(ntri, mods)); rep['razem'] = sum(ntri(o) for o in bpy.data.objects if o.type == 'MESH'); return s, arm, mods, rep, ob
def neutralna(): return stoi(l=62, r=66, ell=24, elr=12, extra={J + 'L_UpperArm': [((0, 1, 0), 62), ((1, 0, 0), 4)]})
