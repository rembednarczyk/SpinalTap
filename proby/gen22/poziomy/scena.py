"""Scena próby: wczytanie VRM, poza, przebiegi Cycles (1 próbka) i złożenie kreskówkowe w numpy."""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Matrix, Vector, Quaternion
D = os.path.dirname(os.path.abspath(__file__)) + '/'
MODELS = '/home/user/SpinalTap/packages/app/public/models/'
TMP = D + 'tmp/'
VFOV = 2 * math.atan(math.tan(math.radians(80) / 2) * 9 / 16)  # gra: 80 stopni w poziomie przy 16:9
SS = 2

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; r = s.render
    r.engine = 'CYCLES'; r.film_transparent = True; r.threads_mode, r.threads = 'FIXED', 2
    r.use_persistent_data = True
    s.view_settings.view_transform = 'Raw'
    c = s.cycles; c.device = 'CPU'; c.samples = 1; c.use_adaptive_sampling = False; c.use_denoising = False
    c.pixel_filter_type = 'BOX'; c.filter_width = .01; c.seed = 0; c.max_bounces = 0; c.transparent_max_bounces = 24
    s.world = bpy.data.worlds.new('void'); s.world.color = (0, 0, 0)
    v = s.view_layers[0]; v.use_pass_z = True; v.use_pass_normal = True; v.use_pass_diffuse_direct = True
    v.pass_alpha_threshold = .4
    a = v.aovs.add(); a.name = 'col'; a.type = 'COLOR'
    a = v.aovs.add(); a.name = 'dat'; a.type = 'COLOR'   # r: grupa linii, g: mechanika, b: świecenie
    s.use_nodes = True; nt = s.node_tree; nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers'); fo = nt.nodes.new('CompositorNodeOutputFile')
    fo.base_path = TMP; fo.format.file_format = 'OPEN_EXR'; fo.format.color_depth = '32'; fo.format.exr_codec = 'NONE'
    fo.format.color_mode = 'RGBA'; fo.file_slots.clear()
    for n in ('Alpha', 'Depth', 'Normal', 'DiffDir', 'col', 'dat'):
        fo.file_slots.new(n); nt.links.new(rl.outputs[n], fo.inputs[n])
    nt.links.new(rl.outputs['Image'], nt.nodes.new('CompositorNodeComposite').inputs[0])
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = math.pi; sun.data.angle = 0
    s.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam
    cam.data.sensor_fit = 'VERTICAL'
    return s

def cel(name, image=None, vcol=None, grp=0., mech=0., alpha=True, tint=(1, 1, 1), glow=0., grpattr=None, glowalpha=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); dif = N('ShaderNodeBsdfDiffuse'); dif.inputs[0].default_value = (1, 1, 1, 1)
    surf = dif.outputs[0]; col = None; a = None
    if image:
        t = N('ShaderNodeTexImage'); t.image = image; t.interpolation = 'Linear'; col = t.outputs[0]; a = t.outputs[1]
    if vcol:
        v = N('ShaderNodeVertexColor'); v.layer_name = vcol
        if col:
            x = N('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; L(col, x.inputs[0]); L(v.outputs[0], x.inputs[1]); col = x.outputs[0]
        else: col = v.outputs[0]
    if tint != (1, 1, 1):
        x = N('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = tint
        if col: L(col, x.inputs[0])
        else: x.inputs[0].default_value = (1, 1, 1)
        col = x.outputs[0]
    ac = N('ShaderNodeOutputAOV'); ac.name = 'col'
    if col: L(col, ac.inputs[0])
    else: ac.inputs[0].default_value = (*tint, 1)
    ad = N('ShaderNodeOutputAOV'); ad.name = 'dat'; cb = N('ShaderNodeCombineXYZ')
    cb.inputs[0].default_value = grp; cb.inputs[1].default_value = mech; cb.inputs[2].default_value = glow
    if grpattr:
        v = N('ShaderNodeAttribute'); v.attribute_name = grpattr; L(v.outputs['Fac'], cb.inputs[0]); v = N('ShaderNodeAttribute'); v.attribute_name = 'mechv'; L(v.outputs['Fac'], cb.inputs[1])
        v = N('ShaderNodeNewGeometry'); L(v.outputs['Backfacing'], cb.inputs[2])
    L(cb.outputs[0], ad.inputs[0])
    if alpha and a:
        g = N('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .5; L(a, g.inputs[0])
        tr = N('ShaderNodeBsdfTransparent'); mx = N('ShaderNodeMixShader'); L(g.outputs[0], mx.inputs[0])
        L(tr.outputs[0], mx.inputs[1]); L(surf, mx.inputs[2]); surf = mx.outputs[0]
        for ao in (ac, ad): pass
        x = N('ShaderNodeVectorMath'); x.operation = 'SCALE'; L(col, x.inputs[0]); L(g.outputs[0], x.inputs['Scale']); L(x.outputs[0], ac.inputs[0])
        x = N('ShaderNodeVectorMath'); x.operation = 'SCALE'; L(cb.outputs[0], x.inputs[0]); L(g.outputs[0], x.inputs['Scale']); L(x.outputs[0], ad.inputs[0])
    L(surf, out.inputs[0]); return m

GRP = (('SKIN', .1), ('Tops', .2), ('Tie', .25), ('Bottoms', .3), ('Shoes', .4), ('Hair', .5), ('FaceMouth', .12), ('Eye', .15), ('Brow', .13), ('Eyelash', .15), ('Eyeline', .15))
def load(f, tints=None):
    """Zwraca (armatura, siatki). Postać patrzy w -y, stopy na z=0."""
    link = TMP + f.replace('.vrm', '.glb')
    if not os.path.exists(link): os.symlink(MODELS + f, link)
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=link)
    new = [o for o in bpy.data.objects if o not in before]
    arm = [o for o in new if o.type == 'ARMATURE'][0]
    sh = {b.custom_shape for b in arm.pose.bones if b.custom_shape}
    for o in sh: new.remove(o); bpy.data.objects.remove(o, do_unlink=True)
    for b in arm.pose.bones: b.rotation_mode = 'QUATERNION'
    ms = [o for o in new if o.type == 'MESH']
    for o in ms:
        for i, sl in enumerate(o.material_slots):
            m = sl.material; img = None
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    ln = n.inputs['Base Color'].links or n.inputs['Emission Color'].links
                    q = [ln[0].from_node] if ln else []
                    while q:
                        k = q.pop()
                        if k.type == 'TEX_IMAGE': img = k.image; break
                        q += [l.from_node for p in k.inputs for l in p.links]
            if img is None:
                c = [n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and 'nml' not in n.image.name and 'Matcap' not in n.image.name]
                img = c[0] if c else None
            g = [v for k, v in GRP if k in m.name]; t = (1, 1, 1)
            for k, v in (tints or {}).items():
                if k in m.name: t = v
            nm = m.name; o.data.materials[i] = cel('cel_' + nm, img, grp=g[-1] if g else .1, tint=t)
    turn = arm.matrix_world @ arm.data.bones['J_Bip_L_ToeBase'].head_local
    foot = arm.matrix_world @ arm.data.bones['J_Bip_L_Foot'].head_local
    if turn.y > foot.y:
        top = arm
        while top.parent: top = top.parent
        top.rotation_mode = 'XYZ'; top.rotation_euler.z += math.pi
    bpy.context.view_layer.update(); return arm, ms

def pose(arm, rot):
    """rot: {kość: [(oś świata, stopnie), ...]} liczone od kości nadrzędnych; oś w układzie sceny."""
    for b in arm.pose.bones: b.rotation_quaternion = (1, 0, 0, 0)
    order = [b.name for b in arm.data.bones]
    for n in sorted(rot, key=order.index):
        bpy.context.view_layer.update(); b = arm.pose.bones[n]; W = arm.matrix_world
        for ax, deg in rot[n]:
            bpy.context.view_layer.update()
            m = W @ b.matrix; h = m.to_translation()
            r = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, Vector(ax)) @ Matrix.Translation(-h)
            b.matrix = W.inverted() @ r @ m
    bpy.context.view_layer.update()

def look(scene, at, az, dist, w, h, el=0., vfov=None, ortho=None):
    """az: 0 przód, 90 lewy bok postaci (+x), 180 tył."""
    a, e = math.radians(az), math.radians(el); at = Vector(at)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam = scene.camera; cam.location = at + d * dist; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    if ortho: cam.data.type = 'ORTHO'; cam.data.ortho_scale = ortho
    else: cam.data.type = 'PERSP'; cam.data.angle_y = vfov or math.radians(24)
    cam.data.clip_start = .02; cam.data.clip_end = 100
    scene.render.resolution_x, scene.render.resolution_y = w * SS, h * SS

def exr(n):
    p = TMP + n + '0001.exr'; i = bpy.data.images.load(p); i.colorspace_settings.name = 'Non-Color'
    w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i)
    return a.reshape(h, w, 4)[::-1]

def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
TOPBG, BOTBG = lin('#1d4a55'), lin('#17203f')
def shot(scene, sun=(-35, 40), bg=None, line=1., inner=1., gra=False, szkic=None):
    """sun: (azymut względem kamery, wysokość) w stopniach."""
    cam = scene.camera; q = cam.matrix_world.to_quaternion(); bpy.context.view_layer.update(); q = cam.matrix_world.to_quaternion()
    vz = q @ Vector((0, 0, 1)); az = math.atan2(vz.x, -vz.y) + math.radians(sun[0]); e = math.radians(sun[1])
    d = Vector((math.sin(az) * math.cos(e), -math.cos(az) * math.cos(e), math.sin(e)))
    bpy.data.objects['sun'].rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    scene.frame_set(1); bpy.ops.render.render()
    A = exr('Alpha')[..., 0] > .5; Z = exr('Depth')[..., 0]; N = exr('Normal')[..., :3]; L = exr('DiffDir')[..., 0]
    C = exr('col')[..., :3]; G = exr('dat')
    h, w = A.shape; mech = (G[..., 1] > .5) & A; pol = np.clip((G[..., 1] - .6) / .4, 0, 1); shot.tyl = (int((mech & (G[..., 2] > .5)).sum()), int(mech.sum())); glow = (mech & (np.minimum(np.abs(C - lin('#7dffe4')).max(-1), np.abs(C - lin('#45e8ff')).max(-1)) < .10)).astype(float)
    Z = np.where(A, Z, 1e3)
    V = np.array(vz); H = np.array(d) + V; H /= np.linalg.norm(H); nh = (N * H).sum(-1)
    s1 = L > .30; deep = (N @ np.array(q @ Vector((0, 1, 0))) < -.35) & ~s1
    shade = np.ones((h, w, 3)); skin = (np.abs(G[..., 0] - .1) < .04)
    cs = np.where(skin[..., None], (.50, .30, .30), (.30, .33, .46)); cd = np.where(skin[..., None], (.30, .17, .21), (.15, .17, .27))
    cm = np.array([.325, .343, .617]); cs = np.where(mech[..., None], cm, cs); cd = np.where(mech[..., None], cm * .5, cd)   # cień mechaniki z v2: chłodny fiolet
    shade = np.where(s1[..., None], 1., cs); shade = np.where(deep[..., None], cd, shade)
    hi = s1 & mech & (nh > 1 - .046 * pol) & (pol > .12); col = C * shade
    col = np.where(hi[..., None], np.minimum(1, C * 1.4 + .25 * pol[..., None]), col)
    col = np.where((glow > .3)[..., None], C, col)
    # odblask boczny morskiej zieleni od strony cienia
    rim = A & ~s1 & (np.abs(N @ V) < .32) & (N @ np.array(q @ Vector((1, 0, 0))) > .5)
    col = np.where(rim[..., None], col + np.array([.03, .16, .18]) * (.6 - .4 * mech[..., None]), col)
    y = np.linspace(0, 1, h)[:, None, None]; back = (TOPBG * (1 - y) + BOTBG * y) if bg is None else np.array(bg) * np.ones((1, 1, 1))
    img = np.where(A[..., None], col, back)
    # kontur: sylwetka gruba, wewnętrzny z nieciągłości głębi, grupy i normalnej
    def dil(m, r):
        m = m.copy()
        for _ in range(r):
            p = m.copy(); p[1:] |= m[:-1]; p[:-1] |= m[1:]; p[:, 1:] |= m[:, :-1]; p[:, :-1] |= m[:, 1:]; m = p
        return m
    e_s = np.zeros((h, w), bool); e_i = e_s.copy(); e_m = e_s.copy()
    for ax in (0, 1):
        a = [slice(None)] * 2; b = [slice(None)] * 2; a[ax] = slice(1, None); b[ax] = slice(None, -1); a, b = tuple(a), tuple(b)
        both = A[a] & A[b]; dz = np.abs(Z[a] - Z[b]); g = np.abs(G[..., 0][a] - G[..., 0][b]); near = np.minimum(Z[a], Z[b])
        px = near * PX(scene, h); nd = (N[a] * N[b]).sum(-1); m2 = mech[a] & mech[b]
        graz = np.clip(np.abs((N[a] @ V)), .12, 1)
        e_s[a] |= A[a] != A[b]
        e_i[a] |= both & ((dz > .012 + 5 * px / graz) & ~m2 | (np.abs(g) > .035) & (~m2) & (dz > .0015))
        e_i[a] |= both & (mech[a] != mech[b])
        e_m[a] |= m2 & ((g > .003) | (dz > .0025 + 4 * px / graz) | (nd < .55))
    ink = np.array(lin('#07080c')); scale = line
    k = dil(e_s, max(1, round(2 * scale)))
    k |= dil(e_i, max(0, round(1 * scale)))
    k |= dil(e_m, max(0, round(1 * inner)))
    if gra: img = np.where(A[..., None], col, back); img = linie_gry(img, A, Z, N, scene, h, ink)
    else: img = np.where(k[..., None], ink, img)
    img = img.reshape(h // SS, SS, w // SS, SS, 3).mean((1, 3))
    gl = glow[..., None] * C; gl = gl.reshape(h // SS, SS, w // SS, SS, 3).mean((1, 3))
    if gl.max() > 0:
        for r in (1, 2, 4):
            for ax in (0, 1): gl = (np.roll(gl, r, ax) + np.roll(gl, -r, ax) + 2 * gl) / 4
        img = img + gl * .7
    return (srgb(img) * 255 + .5).astype(np.uint8)
def linie_gry(img, A, Z, N, scene, h, ink):
    """Przybliżenie gry: łuska 6 mm poza sylwetkę i kreska z głębi i normalnych jak w line-art.ts (progi stamtąd)."""
    r = .006 / (np.where(A, Z, 1e3).min() * PX(scene, h)); R = int(np.ceil(r)); D_ = A.copy()
    q = np.pad(A.astype(np.float32), R)
    cov = np.zeros(A.shape, np.float32)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            w = np.clip(r + .5 - math.hypot(dx, dy), 0, 1)
            if w > 0: cov = np.maximum(cov, w * q[R + dy:R + dy + A.shape[0], R + dx:R + dx + A.shape[1]])
    img = np.where(A[..., None], img, img * (1 - cov[..., None]) + ink * cov[..., None])
    st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    o = max(1, round(GRA['thickness'] * 1080 / 720 * SS)); de = np.zeros(A.shape); ne = np.zeros(A.shape); Nn = N / np.maximum(1e-6, np.linalg.norm(N, axis=-1))[..., None]
    for ax, s in ((0, o), (0, -o), (1, o), (1, -o)):
        dn = np.roll(Z, s, ax); de = np.maximum(de, np.where(dn > 900, 1, np.maximum(0, dn - Z) / Z)); ne = np.maximum(ne, np.where(dn > 900, 0, 1 - (Nn * np.roll(Nn, s, (ax,))).sum(-1)))
    a, b, W = GRA['depth'], GRA['normal'], GRA['fade']; l = np.maximum(st(a, 2 * a, de), st(b, 1.6 * b, ne)) * (1 - st(W * .55, W, Z)) * GRA['strength'] * A
    return img * (1 - l[..., None]) + (ink * img + ink * .15) * l[..., None]
GRA = dict(thickness=1., depth=.035, normal=.35, fade=70., strength=.92)  # wartości domyślne z line-art.ts
def PX(scene, h):
    c = scene.camera.data
    return c.ortho_scale / h if c.type == 'ORTHO' else 2 * math.tan(c.angle_y / 2) / h

def save(a, p):
    from PIL import Image; Image.fromarray(a).save(p)
def sheet(rows, p, titles=None, pad=6):
    from PIL import Image, ImageDraw, ImageFont
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17)
    W = max(sum(i.shape[1] + pad for i in r) for r in rows); H = sum(max(i.shape[0] for i in r) + pad for r in rows)
    im = Image.new('RGB', (W, H), (8, 9, 14)); dr = ImageDraw.Draw(im); y = 0; k = 0
    for r in rows:
        x = 0
        for i in r:
            im.paste(Image.fromarray(i), (x, y))
            if titles and k < len(titles) and titles[k]:
                b = dr.textbbox((x + 8, y + 6), titles[k], font=f); dr.rectangle((b[0] - 4, b[1] - 3, b[2] + 4, b[3] + 3), fill=(8, 9, 14)); dr.text((x + 8, y + 6), titles[k], font=f, fill=(230, 226, 205))
            k += 1; x += i.shape[1] + pad
        y += max(i.shape[0] for i in r) + pad
    im.save(p); print('zapis', p, im.size)
