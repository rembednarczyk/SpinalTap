"""Składa postacie próby: mężczyzna (ganger: ramię i głowa), kobieta (base-female: kręgosłup)."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bmesh
from scena import *
from mathutils.bvhtree import BVHTree
import atlas, czesci
J = 'J_Bip_'
_pose = pose
def addbone(arm, name, parent, h, t):
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); I = arm.matrix_world.inverted(); b = arm.data.edit_bones.new(name)
    b.head = I @ Vector(h); b.tail = I @ Vector(t); b.parent = arm.data.edit_bones[parent]; b.use_connect = False; bpy.ops.object.mode_set(mode='OBJECT'); arm.pose.bones[name].rotation_mode = 'QUATERNION'
def pose(arm, rot):
    """Poza, a po niej dwie kości siłownika celują w siebie (to samo dwie linijki kodu w grze)."""
    _pose(arm, rot); C, D_ = czesci.CYL, czesci.ROD
    if C in arm.pose.bones:
        W = arm.matrix_world; pb, rb = arm.pose.bones, arm.data.bones; r3 = lambda m: m.to_3x3().normalized(); s_, u_ = J + 'L_Shoulder', J + 'L_UpperArm'
        q = r3(pb[u_].matrix) @ (r3(pb[s_].matrix) @ r3(rb[s_].matrix_local).inverted() @ r3(rb[u_].matrix_local)).inverted(); b = pb[czesci.CAP]; h = Matrix.Translation(b.matrix.to_translation())
        b.matrix = h @ Quaternion().slerp(q.to_quaternion(), czesci.KCAP).to_matrix().to_4x4() @ h.inverted() @ b.matrix
        bc, bd = arm.pose.bones[C], arm.pose.bones[D_]; W = arm.matrix_world; a, d = (W @ bc.matrix).to_translation(), (W @ bd.matrix).to_translation(); pose.skok = (a - d).length * 1000
        for b, v in ((bc, d - a), (bd, a - d)):
            m = W @ b.matrix; q = m.to_3x3().col[1].rotation_difference(v); h = m.to_translation(); b.matrix = W.inverted() @ Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ m
        bpy.context.view_layer.update()
def cut(o, box, planes, dead):
    """Tnie tylko ściany w obszarze box(środek), potem usuwa dead(środek)."""
    bm = bmesh.new(); bm.from_mesh(o.data); W = o.matrix_world; I = W.inverted()
    for p, n in planes:
        f = [f for f in bm.faces if box(W @ f.calc_center_median())]; g = f + list({e for x in f for e in x.edges}) + list({v for x in f for v in x.verts})
        bmesh.ops.bisect_plane(bm, geom=g, dist=1e-5, plane_co=I @ Vector(p), plane_no=(W.to_3x3().transposed() @ Vector(n)))
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if box(W @ f.calc_center_median()) and dead(W @ f.calc_center_median())], context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(o.data); bm.free()
def shave(objs, tree, own, rays, alpha=True, col=(70, 62, 66), k=.35):
    """Wygolone pole: w miejscach trafień promieni tekstura włosów dostaje alfę 0, a skóra pod spodem ton odrostu."""
    from mathutils.geometry import barycentric_transform
    A_ = {o: [n for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0] for o in objs}; px = {}
    for o, n in A_.items(): w, h = n.image.size; a = np.empty(w * h * 4, np.float32); n.image.pixels.foreach_get(a); px[o] = a.reshape(h, w, 4)
    M_ = {o: np.zeros(px[o].shape[:2], bool) for o in objs}
    for p, d in rays:
        h, n, i, _ = tree.ray_cast(Vector(p), Vector(d).normalized())
        if h is None or own[i][0] not in A_: continue
        o = own[i][0]; pl = o.data.polygons[own[i][1]]; L = list(pl.loop_indices)[:3]; c = [o.matrix_world @ o.data.vertices[o.data.loops[l].vertex_index].co for l in L]; uvl = o.data.uv_layers[0].data
        u = barycentric_transform(h, *c, *[Vector((*uvl[l].uv, 0)) for l in L]); H_, W_ = M_[o].shape; x, y = int(u.x % 1 * W_), int(u.y % 1 * H_); M_[o][max(0, y - 1):y + 2, max(0, x - 1):x + 2] = True
    for o, n in A_.items():
        if not M_[o].any(): continue
        M = M_[o]
        for f_ in (np.logical_or, np.logical_and):   # domknięcie dziur między trafieniami
            for _ in range(4): M = f_.reduce([M, np.roll(M, 1, 0), np.roll(M, -1, 0), np.roll(M, 1, 1), np.roll(M, -1, 1)])
        M_[o] = M
        a = px[o]
        if alpha: a[M_[o], 3] = 0
        else: a[M_[o], :3] = a[M_[o], :3] * (1 - k) + np.array(col) / 255. * k
        h, w = M_[o].shape; g = bpy.data.images.new(n.image.name + '_gol', w, h, alpha=True); g.pixels.foreach_set(a.ravel()); g.pack(); n.image = g; print('golenie', o.name, int(M_[o].sum()))
def kolo(p, n, u, r, k=70, ell=1.):
    p, n = np.array(p), np.array(n); a = unit3(*(np.array(u) - n * np.dot(u, n))); b = np.cross(n, a); return [(p + a * x * r * ell + b * y * r + n * .05, -n) for x in np.linspace(-1, 1, k) for y in np.linspace(-1, 1, k) if x * x + y * y <= 1]
def rest(arm): return {b.name: np.array(arm.matrix_world @ b.head_local) for b in arm.data.bones}
def split(ms):
    """Rozdziela siatkę ciała na obiekty materiałów."""
    out = {}
    for o in ms:
        for i, mt in enumerate(o.data.materials):
            d = o.copy(); d.data = o.data.copy(); bpy.context.scene.collection.objects.link(d)
            keep(d, lambda c, f: f.material_index == i); mats = [mt]; d.data.materials.clear(); d.data.materials.append(mt)
            for p in d.data.polygons: p.material_index = 0
            n = mt.name.replace('cel_', ''); d.name = n; k = n
            while k in out: k += '+'
            out[k] = d
        bpy.data.objects.remove(o, do_unlink=True)
    return out
def keep(o, fn, planes=()):
    """Tnie płaszczyznami (świat) i zostawia ściany, dla których fn(środek świata, ściana)."""
    bm = bmesh.new(); bm.from_mesh(o.data); W = o.matrix_world; I = W.inverted()
    for p, n in planes:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=I @ Vector(p), plane_no=(W.to_3x3().transposed() @ Vector(n)))
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not fn(W @ f.calc_center_median(), f)], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(o.data); bm.free(); return o
def garment(body, name, color, planes, fn, off, grp):
    o = body.copy(); o.data = body.data.copy(); o.name = name; bpy.context.scene.collection.objects.link(o)
    keep(o, fn, planes); W = o.matrix_world; o.data.materials.clear(); o.data.materials.append(cel('cel_' + name, None, grp=grp, tint=tuple(lin(color))))
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bm.normal_update()
    for v, c in [(v, v.co + v.normal * off(W @ v.co)) for v in bm.verts]: v.co = c
    bm.to_mesh(o.data); bm.free(); o.data.use_auto_smooth = False
    for p in o.data.polygons: p.use_smooth = True
    return o
def bvh(objs):
    V, F, own = [], [], []; dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); b = len(V); V += [e.matrix_world @ v.co for v in me.vertices]
        for p in me.polygons: F.append([b + i for i in p.vertices]); own.append((o, p.index))
        e.to_mesh_clear()
    return BVHTree.FromPolygons(V, F), own
def reweight(o, src, dst):
    a = {g.name: g.index for g in o.vertex_groups}
    if dst not in a: a[dst] = o.vertex_groups.new(name=dst).index
    for v in o.data.vertices:
        w = sum(g.weight for g in v.groups if g.group in [a[s] for s in src if s in a])
        if w > 0:
            w0 = sum(g.weight for g in v.groups if g.group == a[dst])
            for s in src:
                if s in a: o.vertex_groups[a[s]].remove([v.index])
            o.vertex_groups[a[dst]].add([v.index], w + w0, 'REPLACE')
def smooth_weights(o, p, r):
    G = [g.name for g in o.vertex_groups]; acc = {}; W = o.matrix_world
    for v in o.data.vertices:
        d = (W @ v.co - Vector(p)).length
        if d < r:
            for g in v.groups: acc[G[g.group]] = acc.get(G[g.group], 0) + g.weight * (1 - d / r)
    t = sorted(((w, n) for n, w in acc.items() if n.startswith(J)), reverse=True)[:4]; s = sum(w for w, _ in t)
    return {n: w / s for w, n in t}
def mech(m, arm, name, mat):
    me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(m.V).tolist(), [], m.F); uv = np.concatenate(m.UV); ul = me.uv_layers.new(name='UVMap')
    vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', uv[vi].astype(np.float32).ravel())
    a = me.attributes.new('grp', 'FLOAT', 'POINT'); a.data.foreach_set('value', .6 + .35 * np.array(m.G, np.float32) / 90); me.attributes.new('glow', 'FLOAT', 'POINT')
    a = me.attributes.new('czesc', 'INT', 'POINT'); a.data.foreach_set('value', np.array(m.G, np.int32))
    bm = bmesh.new(); bm.from_mesh(me)   # spójne normalne: każda bryła osobno
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if False], dist=0); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
    for i, w in enumerate(m.W):
        for b, x in w.items():
            if x > 1e-4: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([i], x, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(38)
    md = o.modifiers.new('arm', 'ARMATURE'); md.object = arm; o['m'] = 1; o['czesci'] = list(m.names); return o
def mechmat():
    p = TMP + 'atlas.png'; atlas.build(p); im = bpy.data.images.load(p, check_existing=False); return cel('mech', im, grp=.6, mech=1, alpha=False, grpattr='grp')
def paint_seam(o, img_node, rays, tree, own, w=.0017, col=(24, 20, 28)):
    """Szew w teksturze: łamana rzutowana promieniami na siatkę, rysowana w UV."""
    from PIL import Image, ImageDraw
    from mathutils.geometry import barycentric_transform
    im = img_node.image; W, H = im.size; a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(H, W, 4)[::-1]
    pi = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((W * 2, H * 2), Image.LANCZOS); d = ImageDraw.Draw(pi)
    me = o.data; mw = o.matrix_world; uvl = me.uv_layers[0].data; hits = 0
    for ln in rays:
        prev = None
        for (p, q) in ln:
            h, n, i, _ = tree.ray_cast(Vector(p), (Vector(q) - Vector(p)).normalized())
            if h is None or own[i][0] != o: prev = None; continue
            pl = me.polygons[own[i][1]]; L = list(pl.loop_indices)[:3]; c = [mw @ me.vertices[me.loops[l].vertex_index].co for l in L]; t = [Vector((*uvl[l].uv, 0)) for l in L]
            u = barycentric_transform(h, *c, *t); x, y = u.x * W * 2, (1 - u.y) * H * 2; hits += 1
            if prev and (h - prev[2]).length > 1e-5:
                k = math.hypot(x - prev[0], y - prev[1]) / (h - prev[2]).length   # piksele na metr w tym miejscu
                if k < 4 * W * 2: d.line([prev[:2], (x, y)], fill=(*col, 255), width=max(2, int(k * w)))
            prev = (x, y, h)
    p = TMP + im.name.replace('/', '_') + '_szew.png'; pi.save(p); n = bpy.data.images.load(p); n.alpha_mode = im.alpha_mode; img_node.image = n; print('szew: trafienia', hits, o.name)
def ntri(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def hairtint(d, c):
    for k, o in d.items():
        if 'Hair' in k or 'Brow' in k: o.data.materials[0] = retint(o.data.materials[0], c)
def retint(m, c):
    nt = m.node_tree; img = [n for n in nt.nodes if n.type == 'TEX_IMAGE'][0].image; return cel(m.name + 't', img, grp=.5 if 'Hair' in m.name else .13, tint=c)

def belt(arm, t0, zc, yc, off, r=1.):
    from bryly import Mesh, grid, Frame, block; m = Mesh(); m.part('pas', J + 'C_Hips'); th = np.arange(36) * 2 * np.pi / 36; rg = []
    for z in (zc - .036, zc + .004):
        o = Vector((0, yc, z)); rg.append([np.array(t0.ray_cast(o + Vector((math.cos(x), math.sin(x), 0)) * .5, -Vector((math.cos(x), math.sin(x), 0)))[0]) + np.array((math.cos(x), math.sin(x), 0)) * off for x in th])
    rg = np.array(rg); rg[0] = np.maximum(np.abs(rg[0]), np.abs(rg[1])) * np.sign(rg[0]); rg[1, :, :2] = rg[0, :, :2]; rg[..., 2] = np.array([[zc - .036], [zc + .004]])
    grid(m, rg, 'dark', True); f = rg[:, 27].mean(0); m.part('klamra', J + 'C_Hips')
    mech(m, arm, 'pas', cel('cel_pas', None, grp=.35, tint=tuple(lin('#5b3b26'))))
    m = Mesh(); m.part('klamra', J + 'C_Hips'); block(m, Frame(f + np.array((-.024, -.002, 0)), (1, 0, 0), (0, -1, 0)), .048, .046, .008, .003, 'dark'); mech(m, arm, 'klamra', cel('cel_klamra', None, grp=.37, tint=tuple(lin('#7f8992'))))
def mezczyzna(modif=True):
    s = setup(); arm, ms = load('ganger.vrm'); B = rest(arm); D_ = split(ms); base = sum(map(ntri, D_.values()))
    for k in [k for k in D_ if 'Tops' in k or 'Tie' in k]: bpy.data.objects.remove(D_.pop(k), do_unlink=True)
    hairtint(D_, (.10, .13, .22)); skin = [o for k, o in D_.items() if 'Body_00_SKIN' in k]; face = [o for k, o in D_.items() if 'Face_00_SKIN' in k]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in skin]; bpy.context.view_layer.objects.active = skin[0]; bpy.ops.object.join(); body = skin[0]; body.name = 'cialo'
    rep = {'baza': base}
    P0, N0 = np.array((.120, 0, 1.392)), unit3(.97, 0, .243); sd = lambda c: (np.array(c) - P0) @ N0
    # koszulka z ciała
    AX = {1: .0995 if modif else .118, -1: .118}; AN = {1: N0 if modif else np.array((.92, 0, .25)), -1: np.array((-.92, 0, .25))}; ap = lambda x: [((x * AX[x], 0, 1.42), tuple(AN[x]))]
    neck = [((.066, 0, 0), (1, 0, 0)), ((-.066, 0, 0), (1, 0, 0)), ((0, 0, 1.36), (0, 0, 1)), ((0, 0, 1.415), (0, 0, 1)), ((.066, 0, 1.385), (.7, 0, -.7)), ((-.066, 0, 1.385), (-.7, 0, -.7))]
    def top(c, f, e=0.):
        if c.z < 1.0 + e or c.z > 1.6: return False
        for x in (1, -1):
            if (Vector(c) - Vector((x * AX[x], 0, 1.42))).dot(Vector(AN[x])) > -e: return False
        zn = 1.36 if c.y < .0 else 1.415
        if abs(c.x) < .066 + e and c.z > zn - e and (abs(c.x) < .066 + e - max(0, 1.385 - c.z) or c.y > 0): return False
        return True
    tank = garment(body, 'koszulka', '#34363f', [((0, 0, 1.0), (0, 0, 1))] + ap(1) + ap(-1) + neck, top, lambda c: .006 + .013 * max(0, min(1, (1.16 - c.z) / .12)), .2)
    t0, _ = bvh([body]); belt(arm, t0, 1.03, -.005, .024)
    keep(body, lambda c, f: not top(c, f, .02))
    for k in [k for k in D_ if 'Bottoms' in k]: D_[k].data.materials[0] = cel('spodnie', [n for n in D_[k].data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0].image, grp=.3, tint=(1.5, 1.7, 1.6))
    mods = []
    if modif:
        mat = mechmat(); t, own = bvh(face + [body])
        side = lambda y, z, x=.4: t.ray_cast(Vector((x, y, z)), Vector((-1, 0, 0)))
        body0 = body; keep(body, lambda c, f: not (c.x > .05 and 1.15 < c.z < 1.475 and sd(c) > 0), [(P0, N0)])
        # pierścień cięcia
        bm = bmesh.new(); bm.from_mesh(body.data); W = body.matrix_world; q = np.array([W @ v.co for v in bm.verts if abs(sd(W @ v.co)) < 2e-4 and (W @ v.co).x > .05 and 1.15 < (W @ v.co).z < 1.475]); bm.free()
        c = (q.max(0) + q.min(0)) / 2; c -= N0 * ((c - P0) @ N0); ey = np.array((0, 1., 0)); ez = np.cross(N0, ey); an = np.arctan2((q - c) @ ez, (q - c) @ ey); rr = np.linalg.norm(q - c, axis=1); i = np.argsort(an); an, rr = an[i], rr[i]
        th = np.arange(24) * 2 * np.pi / 24 - np.pi; r = np.interp(th, np.r_[an - 2 * np.pi, an, an + 2 * np.pi], np.r_[rr, rr, rr]); r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4; ring = c + np.outer(r * np.cos(th), ey) + np.outer(r * np.sin(th), ez); rep['ciecie'] = (c.round(3).tolist(), r.min().round(3), r.max().round(3), len(q))
        keep(body, lambda c, f: not (c.x > .05 and 1.15 < c.z < 1.475 and sd(c) > -.020), [(P0 - N0 * .020, N0)]); arms = [J + 'L_' + k for k in ('UpperArm', 'LowerArm', 'Hand')]; reweight(body, arms, J + 'L_Shoulder'); reweight(tank, arms, J + 'L_Shoulder')
        import czesci as cz; ka, kp, _ = cz.silownik(B); addbone(arm, cz.CYL, J + 'L_UpperArm', ka, ka + (kp - ka) * .7); addbone(arm, cz.CAP, J + 'L_Shoulder', B[J + 'L_UpperArm'], B[J + 'L_UpperArm'] + np.array((.05, 0, 0))); addbone(arm, cz.ROD, J + 'L_LowerArm', kp, kp + (ka - kp) * .7)
        m1 = cz.ramie(B, (c, N0, ring)); mods.append(mech(m1, arm, 'mod_ramie', mat))
        hair = [o for k, o in D_.items() if 'Hair' in k]; t2, own2 = bvh(face + [body] + hair); th, ownh = bvh(hair); hit = lambda y, z: t2.ray_cast(Vector((.4, y, z)), Vector((-1, 0, 0)))
        ox = lambda q: .094   # małżowina: usuwam to, co odstaje od głowy pod modułem
        ear = lambda q: q.x > .070 and -.024 < q.y < .028 and 1.558 < q.z < 1.648
        zdrowe = lambda y, z: np.array(hit(y, z)[0])
        yz = [(y, z) for y in (-.030, .034) for z in (1.57, 1.60, 1.63)]; pl = np.array([zdrowe(*q) for q in yz]); K_ = np.linalg.lstsq(np.c_[np.ones(len(pl)), pl[:, 1:]], pl[:, 0], rcond=None)[0]; pln = lambda y, z: K_ @ (1, y, z)
        cut(face[0], ear, [((K_[0], 0, 0) if False else (pln(0, 1.6) + .004, 0, 1.6), tuple(unit3(1, -K_[1], -K_[2])))], lambda q: q.x > pln(q.y, q.z) + .004)
        def rzut(y, z): q = zdrowe(y, z); return np.array((max(min(q[0], pln(y, z) + .006) if y > -.030 and z > 1.555 else q[0], 0), y, z))
        # gniazdo za uchem i wygolone pole; tylko lewa strona (promienie z lewej)
        g = hit(.060, 1.583); gn = np.array(g[1]); gn = gn if gn[0] > 0 else -gn; gn = unit3(gn[0], gn[1], gn[2] * .3); pole = kolo(g[0], gn, (0, 0, 1), .031); shave(hair, th, ownh, pole); tf, ownf = bvh(face + [body]); shave(face + [body], tf, ownf, pole, False)
        sy, sz = .012, 1.505; s0 = side(sy, sz); q_ = [np.array(side(sy + a_, sz + b_)[0]) for a_, b_ in ((.012, 0), (-.012, 0), (0, .016), (0, -.016))]; sn = np.cross(q_[0] - q_[1], q_[2] - q_[3]); sn = unit3(*(sn if sn[0] > 0 else -sn)); su_ = unit3(*(np.array((0, .12, 1)) - sn * (sn @ (0, .12, 1)))); sv_ = np.cross(sn, su_)
        def rzut_szyi(a_, b_): p_ = np.array(s0[0]) + su_ * a_ + sv_ * b_; h_ = t.ray_cast(Vector(p_ + sn * .03), Vector(-sn)); return np.array(h_[0]) if h_[0] else p_
        kn = side(.022, 1.452); kn0 = np.array(kn[0]); tt, _ = bvh([tank])
        kz = side(-.008, 1.449)[0]; koniec = np.array(kz) + (0, 0, .001); wk = smooth_weights(body, koniec, .03)
        def wagi_konca(t): r = {b_: v * t for b_, v in wk.items()}; r[J + 'C_Neck'] = r.get(J + 'C_Neck', 0) + 1 - t; return r
        up_ = unit3(-.0 - K_[2] * 0, .12, 1); pu = np.array((pln(.002, 1.601), .002, 1.601)); nu = unit3(1, .10, 0)
        E = dict(rzut=rzut, ucho=(pu, nu, up_), gniazdo=(np.array(g[0]) - gn * .003, gn, (0, 0, 1)), szyja=(np.array(s0[0]), sn, (0, .12, 1)), rzut_szyi=rzut_szyi, koniec=koniec, wagi_konca=wagi_konca, dol_ucha=pu + np.array((.004, .002, -.044)))
        m2 = cz.glowa(E); mods.append(mech(m2, arm, 'mod_glowa', mat))
    rep.update({o.name: ntri(o) for o in mods}); rep['razem'] = sum(ntri(o) for o in bpy.data.objects if o.type == 'MESH'); return s, arm, mods, rep, dict(cialo=body, koszulka=tank)
def EARS(): return dict(ucho=(.047, 1.588, J + 'C_Head', (0, 0, 1)), skron=(-.040, 1.624, J + 'C_Head', (0, 0, 1)), szyja=(.010, 1.492, J + 'C_Neck', (0, 0, 1)))
def SEAMS(): return [[(-.036, 1.645), (-.030, 1.606), (-.014, 1.594), (-.012, 1.556)], [(-.030, 1.606), (-.066, 1.592)], [(.010, 1.528), (.010, 1.44)], [(-.03, 1.512), (.010, 1.516)]]
def unit3(*v): v = np.array(v, float); return v / np.linalg.norm(v)

def tekstura(s, arm, m, o, mat, back, kop, HB):
    """Wariant: segmenty i łoże narysowane na pasie skóry, geometrią zostają kable, wtyki i złącze."""
    from bryly import Mesh; vis = [x for x in bpy.data.objects if x.type == 'MESH' and x != o]; q = Mesh(); ok = [n.startswith(('kabel', 'wtyk', 'zlacze')) for n in m.names]
    for x in vis: x.hide_render = True
    V = np.concatenate(m.V); U = np.concatenate(m.UV); q.names = m.names; o.hide_render = False
    def sub(p):
        r = Mesh(); r.names = m.names; ix = [i for i, g in enumerate(m.G) if p(g)]; mp = {i: j for j, i in enumerate(ix)}
        r.V = [V[ix]]; r.UV = [U[ix]]; r.G = [m.G[i] for i in ix]; r.W = [m.W[i] for i in ix]; r.F = [tuple(mp[i] for i in f) for f in m.F if f[0] in mp]; return r
    seg = mech(sub(lambda g: not ok[g - 1]), arm, 'seg', mat); cab = mech(sub(lambda g: ok[g - 1]), arm, 'mod_kable', mat); bpy.data.objects.remove(o, do_unlink=True); cab.hide_render = True
    z0, z1, hw = HB + .004, 1.372, .064; look(s, (0, 0, (z0 + z1) / 2), 180, 3, 256, 768, 0, ortho=(z1 - z0)); s.camera.data.ortho_scale = z1 - z0
    a = shot(s, sun=(-20, 50)); al = exr('Alpha')[::2, ::2, 0]; w = 768 * 2 * hw / (z1 - z0); x0 = int(128 - w / 2); x1 = int(128 + w / 2)
    im = np.dstack([a / 255., al])[:, x0:x1]; i = bpy.data.images.new('kregoslup_rys', x1 - x0, 768, alpha=True); i.pixels.foreach_set(im[::-1].astype(np.float32).ravel()); i.pack(); save(a[:, x0:x1], TMP + 'kregoslup_rys.png')
    bpy.data.objects.remove(seg, do_unlink=True); cab.hide_render = False
    for x in vis: x.hide_render = False
    r = Mesh(); r.part('rysunek', 'x'); zs = np.linspace(z0, z1, 25); xs = np.linspace(-hw, hw, 7); P = []; W = []; UV = []
    for z in zs:
        c = back(0, z)[0]
        for x in xs: h = back(x, z)[0]; h = np.array(h) if h else np.array((x, -9, z)); h[1] = np.clip(h[1], c.y - .03, c.y + .004) + .0045; P.append(h); W.append(smooth_weights(kop, h, .03)); UV.append((1 - (x + hw) / 2 / hw, (z - z0) / (z1 - z0)))
    F = [(i * 7 + j + 1, i * 7 + j, i * 7 + j + 7, i * 7 + j + 8) for i in range(24) for j in range(6)]; r.add(P, F, UV, W=W)
    for v in kop.data.vertices: pass
    return [cab, mech(r, arm, 'mod_rysunek', cel('rysunek', i, grp=.7, mech=1))]
def kobieta(modif=True):
    s = setup(); arm, ms = load('base-female.vrm'); B = rest(arm); D_ = split(ms); rep = {'baza': sum(map(ntri, D_.values()))}
    for k in [k for k in D_ if 'Tops' in k or 'Tie' in k or 'Bottoms' in k]: bpy.data.objects.remove(D_.pop(k), do_unlink=True)
    hairtint(D_, (.16, .085, .07)); skin = [o for k, o in D_.items() if 'Body_00_SKIN' in k]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in skin]; bpy.context.view_layer.objects.active = skin[0]; bpy.ops.object.join(); body = skin[0]; body.name = 'cialo'
    # bielizna z tekstury ciała na kolor skóry
    nd = [n for n in body.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]; im = nd.image; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)
    k = ((a[..., 0] - a[..., 2]) < .085) & (a[..., :3].min(-1) > .45)
    for _ in range(5): q = k.copy(); q[1:] |= k[:-1]; q[:-1] |= k[1:]; q[:, 1:] |= k[:, :-1]; q[:, :-1] |= k[:, 1:]; k = q
    a[k, :3] = (.975, .875, .80); n = bpy.data.images.new('cialo_f', w, h); n.pixels.foreach_set(a.ravel()); n.pack(); nd.image = n
    t0, own0 = bvh([body]); back = lambda x, z: t0.ray_cast(Vector((x, 1, z)), Vector((0, -1, 0)))
    HB = .98; ow = lambda z: .046 + .012 * max(0, min(1, (1.25 - z) / .25))
    ap = [((x * .098, 0, 1.285), (x * .93, 0, .22)) for x in (1, -1)]
    def top(c, f, e=0.):
        if c.z < HB - .012 + e or c.z > 1.318 - e: return False
        if any((Vector(c) - Vector(p)).dot(Vector(q)) > -e for p, q in ap): return False
        return not (c.y > 0.0 and abs(c.x) < .058 + e)
    vest = garment(body, 'kamizelka', '#3a3340', [((0, 0, HB - .012), (0, 0, 1)), ((0, 0, 1.318), (0, 0, 1)), ((.058, 0, 0), (1, 0, 0)), ((-.058, 0, 0), (1, 0, 0))] + ap, top, lambda c: .006, .2)
    leg = lambda c, f, e=0.: .075 + e < c.z < HB - e
    trs = garment(body, 'spodnie', '#4b5350', [((0, 0, .075), (0, 0, 1)), ((0, 0, HB), (0, 0, 1))], leg, lambda c: .005 + .003 * (c.z < .9) + .016 * max(0, min(1, (.75 - c.z) / .25)) * (1 if c.z < .75 else 0), .3)
    keep(body, lambda c, f: not (top(c, f, .015) or leg(c, f, .02)))
    belt(arm, t0, HB, -.012, .0125)
    mods = []
    if modif:   # skóra pod łożem kręgosłupa usunięta
        kop = body.copy(); kop.data = body.data.copy()
        GR = [('ledz', 4, .033, .094), ('piers', 5, .0248, .072), ('szyja', 3, .0215, .036)]; z = 1.042; seg0 = []
        for g_, n_, h_, w_ in GR:
            for _ in range(n_): seg0.append((g_, z + h_ / 2, h_, w_)); z += h_
        ZT = z; zz = np.linspace(.95, 1.40, 46); y0 = np.array([max(back(0, q)[0].y, (back(0, q)[0].y + back(.02, q)[0].y) / 2) if back(0, q)[0] else np.nan for q in zz]); y0 = np.where(np.isnan(y0), np.interp(zz, zz[~np.isnan(y0)], y0[~np.isnan(y0)]), y0)
        gl = lambda a_, b_, x: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a_) / (b_ - a_), 0, 1)); y0 = y0 - .0095 * gl(1.225, 1.325, zz) - .002
        for _ in range(4): y0[1:-1] = (y0[:-2] + 2 * y0[1:-1] + y0[2:]) / 4
        dy = np.gradient(y0, zz)
        def krzywa(q): t_ = unit3(0, np.interp(q, zz, dy), 1); return np.array((0, np.interp(q, zz, y0), q)), np.array((0, t_[2], -t_[1]))
        pol = lambda q: float(np.interp(q, [s_[1] for s_ in seg0], [s_[3] / 2 + .004 for s_ in seg0]))
        def skora(x, q): r = back(x, q)[0]; return np.array(r) if r else np.array((x, krzywa(q)[0][1] - .004, q))
        Z0, Z1 = 1.004, ZT + .012; zc = [Z0 + .010, 1.10, 1.17, 1.24, 1.30, Z1 - .004]; pl_ = [((0, 0, q), (0, 0, 1)) for q in zc]; sw = lambda q: pol(q) - .0045
        box = lambda c: c.y > -.01 and abs(c.x) < .075 and zc[0] - .03 < c.z < zc[-1] + .03; cut(body, box, pl_, lambda c: False)
        for u_, v_ in zip(zc, zc[1:]):
            k_ = (sw(v_) - sw(u_)) / (v_ - u_); cut(body, (lambda u_, v_: lambda c: c.y > -.01 and abs(c.x) < .075 and u_ < c.z < v_)(u_, v_), [((sg * sw(u_), 0, u_), (sg, 0, -k_)) for sg in (1, -1)], (lambda u_, k_: lambda c: abs(c.x) < sw(u_) + k_ * (c.z - u_) and c.y > krzywa(c.z)[0][1] - .016)(u_, k_))
        mat = mechmat(); wagi = lambda p: smooth_weights(kop, p, .035); seg = []
        for g_, z_, h_, w_ in seg0: p, nr = krzywa(z_); seg.append((p, np.array((0, -nr[2], nr[1])), nr, h_, w_, g_, smooth_weights(kop, skora(0, z_), .05)))
        a1, b1 = np.array(back(0, .968)[0]), np.array(back(0, 1.026)[0]); tk = unit3(*(b1 - a1)); nk = np.array((0, tk[2], -tk[1])); pk = (a1 + b1) / 2 + nk * .006
        a1, b1 = np.array(back(0, 1.374)[0]), np.array(back(0, 1.408)[0]); tc = unit3(*(b1 - a1)); nc = np.array((0, tc[2], -tc[1])); pc = (a1 + b1) / 2 - nc * .001
        hair = [o for k, o in D_.items() if 'Hair' in k]; th, ownh = bvh(hair); pole = [((x_, .3, q), (0, -1, 0)) for x_ in np.linspace(-.036, .036, 90) for q in np.linspace(1.33, 1.424, 110) if q < 1.424 - 9 * x_ * x_]; shave(hair, th, ownh, pole)
        fc = [o for k, o in D_.items() if 'Face_00_SKIN' in k]; tf, ownf = bvh(fc + [body]); shave(fc + [body], tf, ownf, [r_ for r_ in pole if r_[0][2] > 1.372], False)
        h = back(-.060, HB - .018)[0]; hp = np.array(h) + np.array((0, .016, 0))
        E = dict(seg=seg, krzywa=krzywa, skora=skora, pol=pol, wagi=wagi, z0=Z0, z1=Z1, kable=(3, 5, 7), krzyz=(pk, tk, nk, smooth_weights(kop, pk, .05)), kark=(pc, tc, nc, {J + 'C_Head': .7, J + 'C_Neck': .3}), hip=(hp, np.array((-.25, 1, 0.)), np.array((0, 0, 1.)), -1), hipw={J + 'C_Hips': 1.}, zpas=HB)
        m = czesci.kregoslup(E); rep['promien_kabli_mm'] = E['promien']; WG = [q[6] for q in seg]; o = mech(m, arm, 'mod_kregoslup', mat); mods.append(o)
        if modif == 'tekstura': mods = tekstura(s, arm, m, mods[0], mat, back, kop, HB)
        bpy.data.objects.remove(kop, do_unlink=True); rep['wagi'] = [{a: round(b, 2) for a, b in w.items()} for w in WG]
    rep.update({o.name: ntri(o) for o in mods}); rep['razem'] = sum(ntri(o) for o in bpy.data.objects if o.type == 'MESH'); return s, arm, mods, rep, dict(cialo=body, kamizelka=vest)
def Ry(d): a = math.radians(d); return Matrix.Rotation(a, 3, 'Y')
def stoi(l=70, r=70, ell=14, elr=10, extra=None):
    """Ręce opuszczone, łokcie lekko zgięte; ell: zgięcie lewego łokcia."""
    q = {J + 'L_Shoulder': [((0, 1, 0), 4)], J + 'R_Shoulder': [((0, 1, 0), -4)], J + 'L_UpperArm': [((0, 1, 0), l)], J + 'R_UpperArm': [((0, 1, 0), -r)],
         J + 'L_LowerArm': [(tuple(Ry(l + 4) @ Vector((0, 0, 1))), -ell)], J + 'R_LowerArm': [(tuple(Ry(-r - 4) @ Vector((0, 0, 1))), elr)]}
    for f, a in (('Index', 14), ('Middle', 18), ('Ring', 22), ('Little', 26)):
        for S, s, k in (('L', 1, l), ('R', -1, r)):
            for i in (1, 2, 3): q[J + '%s_%s%d' % (S, f, i)] = [((0, 1, 0), s * a)]
    q.update(extra or {}); return q
