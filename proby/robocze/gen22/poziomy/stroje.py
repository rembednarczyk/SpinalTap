"""Ubranie i postawa pasujące do poziomu (arkusz 4). Części z siatki ciała nosiciela, bez cudzych modeli."""
from cztery import *
from bryly import Mesh, Frame, block, grid, tube, lathe
V3 = Vector; X, Y, Z_ = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def flat(n, c, g): return cel('cel_' + n, None, grp=g, tint=tuple(lin(c)))
def barwa(o, c, k=.4, grp=.3):
    """Kolor na istniejącej siatce z zachowaniem fałd z tekstury."""
    im = [x for x in o.data.materials[0].node_tree.nodes if x.type == 'TEX_IMAGE'][0].image; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, 4); l = a[:, :3].mean(1); m = a[:, 3] > .5; f = np.clip(l / np.median(l[m]), .2, 2.2) ** k
    a[:, :3] = np.clip(np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255. * f[:, None], 0, 1); n = bpy.data.images.new('barwa_' + o.name, w, h, alpha=True); n.pixels.foreach_set(a.ravel()); n.pack(); o.data.materials.clear(); o.data.materials.append(cel('cel_b' + o.name, n, grp=grp))
def strefa(c, z0, z1, rx, lx=.088, dek=.045, dekz=1.40, dekty=1.425, e=0.):
    """Tors z prawym rękawem do x = -rx i pachą po lewej na wysokości protezy."""
    if c.z < z0 or c.z > z1: return False
    if (c - V3((lx, 0, 1.42))).dot(V3((.92, 0, .25))) > 0: return False
    if c.x < -rx: return False
    if c.x < -.16 and c.z < 1.22: return False
    if c.y < 0 and c.z > dekz + abs(c.x) * 1.1 - .0: return False
    return not (c.y >= 0 and c.z > dekty)
def sciecia(z0, z1, rx, lx=.088, dekz=1.40, dekty=1.425):
    return [((0, 0, z0), Z_), ((0, 0, z1), Z_), ((-rx, 0, 0), X), ((lx, 0, 1.42), (.92, 0, .25)), ((0, 0, dekz), (-1.1, 0, 1)), ((0, 0, dekz), (1.1, 0, 1)), ((0, 0, dekty), Z_)]
def szata(x, nm, c, off, grp, z0, z1=1.6, rx=.118, extra=None, pl=(), **k):
    f = lambda p, q: strefa(p, z0, z1, rx, **k) and (extra is None or extra(p)); ks = {a: b for a, b in k.items() if a in ('lx', 'dekz', 'dekty')}
    o = garment(x['caly'], nm, c, sciecia(z0, z1, rx, **ks) + list(pl), f, off, grp)
    if 0 < x['n'] < 4: reweight(o, [J + 'L_' + b for b in ('UpperArm', 'LowerArm', 'Hand')], J + 'L_Shoulder')
    return o
def dol(x, nm, z0, z1, promien, a0, a1, c, grp, k=30, rz=9):
    """Poła albo spódnica: rzędy od talii w dół, kąt 0 = +x, 270 = przód; wagi biodra i uda."""
    a = np.radians(np.linspace(a0, a1, k)); P = []; W = []
    for i in range(rz):
        t = i / (rz - 1); z = z1 + (z0 - z1) * t
        for q in a:
            d = V3((math.cos(q), math.sin(q), 0)); h = x['t'].ray_cast(V3((0, -.005, max(z, z1 - .04))) + d * .6, -d)[0]; r = max((h - V3((0, -.005, h.z))).length if h else .14, .135) + promien(t, q); r += .006 * t * math.sin(q * 9)
            P.append(V3((0, -.005, z)) + d * r); s = max(0, t - .1) * .75; l = min(1, max(0, .5 + d.x * 1.2)); W.append({J + 'C_Hips': 1 - s, J + 'L_UpperLeg': s * l, J + 'R_UpperLeg': s * (1 - l)})
    P = np.array(P).reshape(rz, k, 3); m = Mesh(); m.part(nm, J + 'C_Hips'); grid(m, P, 'dark'); m.W = W; o = mech(m, x['arm'], nm, flat(nm, c, grp)); return o
def obrecz(x, nm, z0, z1, off, c, grp, lz=.0, n=48):
    a = np.linspace(0, 2 * np.pi, n + 1); P = []; W = []
    for z in (z0, z1):
        r = [];
        for q in a: d = V3((math.cos(q), math.sin(q), 0)); h = x['t'].ray_cast(V3((0, -.005, z)), d)[0]; r.append(min((h - V3((0, -.005, z))).length, .150) if h else .13)
        r = np.array(r)
        for _ in range(2): r = np.maximum(r, (np.r_[r[-2], r[:-1]] + r + np.r_[r[1:], r[1]]) / 3)
        for q, k in zip(a, r): P.append(np.array((math.cos(q) * (k + off), -.005 + math.sin(q) * (k + off), z)))
        w = smooth_weights(x['caly'], (0, -.10, z), .06); W += [w] * (n + 1)
    m = Mesh(); m.part(nm, J + 'C_Hips'); grid(m, np.array(P).reshape(2, n + 1, 3), 'dark'); m.W = W; return mech(m, x['arm'], nm, flat(nm, c, grp))
def bryla(x, nm, c, grp, f): m = Mesh(); f(m); return mech(m, x['arm'], nm, flat(nm, c, grp))
def usun(x, *n):
    for o in list(bpy.data.objects):
        if any(o.name.startswith(k) for k in n): bpy.data.objects.remove(o, do_unlink=True)
def front(x, px, pz): return np.array(x['t'].ray_cast(V3((px, -.5, pz)), V3((0, 1, 0)))[0])
def oslon(ob, *p):
    for k, o in p: ob[k] = o
def stroj1(x, ob):   # doker: brudna kamizelka robocza, czapka, łatane spodnie
    x['tank'].data.materials[0] = flat('koszulka_b', '#8a8268', .2); D = x['D']
    v = szata(x, 'kamizelka', '#5b4a37', lambda c: .015 + .020 * max(0, min(1, (1.2 - c.z) / .15)), .24, .985, rx=.128, lx=.082, dekz=1.30, extra=lambda c: not (c.y < .02 and abs(c.x) < .040 + .02 * (1.3 - c.z)) and c.z > .985 + .03 * abs(math.sin(c.x * 60)), pl=[((.044, 0, 0), X), ((-.044, 0, 0), X)]); ob['kamizelka'] = v
    b = [o for k, o in D.items() if 'Bottoms' in k][0]; barwa(b, '#5d553f', .55); s = [o for k, o in D.items() if 'Shoes' in k][0]; barwa(s, '#4a3c2c', .5, .4)
    lat = garment(b, 'lata', '#8a5a34', [((0, 0, .47), Z_), ((0, 0, .57), Z_), ((.03, 0, 0), X)], lambda c, f: .47 < c.z < .57 and c.x > .03 and c.y < .01, lambda c: .004, .33); h = [o for k, o in D.items() if 'Hair' in k][0]
    cz = garment(h, 'czapka', '#7d4a2b', [((0, 0, 1.655), (0, -.35, 1))], lambda c, f: (c - V3((0, 0, 1.655))).dot(V3((0, -.35, 1))) > 0, lambda c: .010, .55); keep(h, lambda c, f: (c - V3((0, 0, 1.662))).dot(V3((0, -.35, 1))) < 0)
    for o in x['belt']: 
        if o.name == 'pas': o.data.materials[0] = flat('pas_b', '#3b3a36', .35)
def stroj2(x, ob):   # pracownica kliniki: miętowy kitel, identyfikator
    usun(x, 'pas', 'klamra', 'koszulka'); ob.pop('koszulka')
    k = szata(x, 'kitel', '#79b3a2', lambda c: .009 + .022 * max(0, min(1, (1.2 - c.z) / .2)) + .010 * max(0, min(1, (-c.x - .11) / .1)), .22, 1.0, rx=.215, dekz=1.345); ob['kitel'] = k
    D = x['D']; barwa([o for q, o in D.items() if 'Bottoms' in q][0], '#5f8f86', .35); barwa([o for q, o in D.items() if 'Shoes' in q][0], '#d9dcdc', .3, .4)
    p = front(x, .055, 1.235); q = Frame(p + np.array((0, -.016, .03)), (0, 0, -1), (0, -1, 0)); bryla(x, 'karta', '#eef0ec', .27, lambda m: (m.part('karta', J + 'C_UpperChest'), block(m, q, .062, .044, .004, .001, 'dark'))); bryla(x, 'karta2', '#d9622b', .29, lambda m: (m.part('karta', J + 'C_UpperChest'), block(m, q.at(.004, 0, .002), .014, .040, .003, .001, 'dark')))
    dol(x, 'dol_kitla', .885, 1.012, lambda t, q: .033 + .012 * t, -90, 270, '#79b3a2', .22, 37, 4)
    r = front(x, -.05, 1.0); bryla(x, 'kieszen', '#669e8e', .28, lambda m: (m.part('kieszen', J + 'C_Hips'), block(m, Frame(np.array((-.062, r[1] - .046, .985)), (0, 0, -1), (0, -1, 0)), .075, .070, .004, .001, 'dark')))
def stroj3(x, ob):   # ochrona Tessen: mundur, kamizelka z pasem, buty wysokie
    usun(x, 'koszulka'); ob.pop('koszulka'); D = x['D']
    g = szata(x, 'golf', '#1d2636', lambda c: .007 + .012 * max(0, min(1, (1.16 - c.z) / .12)), .22, 1.0, z1=1.475, rx=.535, lx=.092, dekz=1.6, dekty=1.6); ob['golf'] = g; keep(x['body'], lambda c, f: not (c.x < -.10 and c.x > -.52 and c.z > 1.2) and not (1.40 < c.z < 1.462 and abs(c.x) < .08))
    k = szata(x, 'kamizelka', '#3a4c66', lambda c: .024 + .006 * max(0, min(1, (1.2 - c.z) / .1)), .24, 1.075, z1=1.42, rx=.108, lx=.080, dekz=1.355, dekty=1.40); ob['kamizelka'] = k
    obrecz(x, 'pasek', 1.215, 1.243, .034, '#d5dbe0', .26); obrecz(x, 'dol_kam', 1.062, 1.092, .036, '#2b3a50', .24)
    n = garment(x['caly'], 'naszywka', '#45e8ff', [((-.20, 0, 0), X), ((-.215, 0, 0), X)], lambda c, f: -.215 < c.x < -.20 and c.z > 1.25, lambda c: .0095, .28)
    barwa([o for q, o in D.items() if 'Bottoms' in q][0], '#26303f', .4); barwa([o for q, o in D.items() if 'Shoes' in q][0], '#14181f', .4, .4)
    b = garment([o for q, o in D.items() if 'Bottoms' in q][0], 'cholewy', '#161b24', [((0, 0, .30), Z_)], lambda c, f: c.z < .30, lambda c: .005, .42)
    for o in x['belt']: o.data.materials[0] = flat(o.name + '_c', '#14181f' if o.name == 'pas' else '#7f8992', .35 if o.name == 'pas' else .37)
    def kies(m):
        for i, (px, w) in enumerate(((-.095, .045), (-.042, .040), (.075, .050))): p = front(x, px, 1.0); m.part('k%d' % i, J + 'C_Hips'); m.sub(); block(m, Frame(np.array((px, p[1] - .034, 1.040)), (0, 0, -1), (px * 1.2, -1, 0)), .068, w, .030, .004, 'dark')
    bryla(x, 'ladownice', '#2b3647', .38, kies)
def stroj4(x, ob):   # zamożna osoba z Kagami: kremowa góra ze stójką, długa kamizela, złota linia
    usun(x, 'pas', 'klamra', 'koszulka'); ob.pop('koszulka'); D = x['D']
    g = szata(x, 'gora', '#efe7d8', lambda c: .005 + .008 * max(0, min(1, (1.16 - c.z) / .12)), .22, .99, z1=1.468, rx=.112, lx=.094, dekz=1.6, dekty=1.6); ob['gora'] = g; keep(x['body'], lambda c, f: not (1.40 < c.z < 1.458 and abs(c.x) < .08))
    otw = lambda c: not (c.y < .03 and abs(c.x) < .046)
    p = szata(x, 'plaszcz', '#1d1a2b', lambda c: .017 + .012 * max(0, min(1, (1.18 - c.z) / .12)), .24, .985, rx=.106, lx=.080, dekz=1.6, dekty=1.43, extra=otw, pl=[((.046, 0, 0), X), ((-.046, 0, 0), X)]); ob['plaszcz'] = p
    dol(x, 'poly', .36, 1.02, lambda t, q: .027 + .077 * t ** 1.2, -68, 248, '#1d1a2b', .245)
    def lam(m):
        for s in (-1, 1):
            z = np.linspace(1.405, 1.0, 14); q = np.stack([front(x, s * .046, k) + np.array((0, -.019 - .012 * max(0, min(1, (1.18 - k) / .12)), 0)) for k in z]); m.part('lam', J + 'C_UpperChest'); w = [smooth_weights(x['caly'], a, .03) for a in q]; tube(m, q, .0032, 5, 'dark', w)
        th = np.linspace(0, 2 * np.pi, 25); c0 = np.array((0, .012, 1.466)); m.part('stojka', J + 'C_Neck'); tube(m, [np.array(x['t'].ray_cast(V3((math.cos(k) * .2, .012 + math.sin(k) * .2, 1.462)), V3((-math.cos(k), -math.sin(k), 0)))[0]) + np.array((math.cos(k), math.sin(k), 0)) * .011 for k in th], .003, 5, 'dark')
    bryla(x, 'lamowka', '#c79a4b', .27, lam)
    barwa([o for q, o in D.items() if 'Bottoms' in q][0], '#d8cdb9', .3); barwa([o for q, o in D.items() if 'Shoes' in q][0], '#1a1822', .4, .4)
STROJE = {1: stroj1, 2: stroj2, 3: stroj3, 4: stroj4}
def poz(n):
    if n == 1: return stoi(l=60, r=62, ell=30, elr=26, extra={J + 'C_Spine': [(X, 7)], J + 'C_Chest': [(X, 7)], J + 'C_UpperChest': [(X, 6)], J + 'C_Neck': [(X, 6)], J + 'C_Head': [(X, 3)], J + 'L_UpperArm': [((0, 1, 0), 60), (X, -10)], J + 'R_UpperArm': [((0, 1, 0), -62), (X, -10)], J + 'L_UpperLeg': [(X, -5)], J + 'L_LowerLeg': [(X, 9)], J + 'L_Foot': [(X, -4)]})
    if n == 2: return stoi(l=62, r=64, ell=26, elr=40, extra={J + 'C_Head': [((0, 1, 0), 4)], J + 'R_UpperLeg': [((0, 1, 0), 3)], J + 'R_Foot': [((0, 1, 0), -3)]})
    if n == 3: return stoi(l=54, r=56, ell=30, elr=26, extra={J + 'C_Chest': [(X, -4)], J + 'C_UpperChest': [(X, -3)], J + 'C_Neck': [(X, 4)], J + 'L_UpperLeg': [((0, 1, 0), -7)], J + 'R_UpperLeg': [((0, 1, 0), 7)], J + 'L_Foot': [((0, 1, 0), 7)], J + 'R_Foot': [((0, 1, 0), -7)]})
    return stoi(l=58, r=60, ell=24, elr=38, extra={J + 'C_Chest': [(X, -3), ((0, 1, 0), 2)], J + 'C_UpperChest': [(X, -3)], J + 'C_Neck': [((0, 0, 1), 8)], J + 'C_Head': [(X, -5), ((0, 0, 1), 8)], J + 'R_UpperLeg': [((0, 1, 0), 5)], J + 'R_Foot': [((0, 1, 0), -5)], J + 'L_UpperLeg': [(X, -7)], J + 'L_LowerLeg': [(X, 7)]})
