"""The six-view cube of ADR-0132 (pkt 2 and 5, etap E1) in Blender without a window.

    blender -b --factory-startup --python cube.py -- CONFIG.json     (views.py writes the config and runs this)

Blender's axes here: z up, the character's front towards -y, its left side (bones `_L_`) towards +x, feet on z = 0.
A VRM file faces +y after the glTF import; the tool turns it by 180 degrees (`turned` in the report). The cube has
the side S = 2.0 m and its centre at z = 0.95 m; each face is the frame of an orthographic camera, so a pixel has a
fixed size in millimetres and the floor a fixed row (1950 mm from the top of a side view).

Out (`out` of the config): `ref/<view>.png` (the reference, RGBA), `model/<view>.png` (the model's mask),
`report.json` and `views.png` (deterministic bytes), `scene.blend` (the cube, cameras, model and reference images on
the inner faces, for a person in Blender) and `times.json` (seconds of each stage; neither is deterministic).
"""
import json
import math
import os
import runpy
import shutil
import sys
import tempfile
import time

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import metrics  # noqa: E402
import pngio  # noqa: E402
import svgviews  # noqa: E402
from metrics import ORDER  # noqa: E402

S = 2.0
CZ = 0.95
CENTER = Vector((0.0, 0.0, CZ))
VIEWS = {  # view: (direction from the centre to the camera, the image's up)
    'front': ((0, -1, 0), (0, 0, 1)),
    'back': ((0, 1, 0), (0, 0, 1)),
    'left': ((1, 0, 0), (0, 0, 1)),   # the camera on the character's left side
    'right': ((-1, 0, 0), (0, 0, 1)),
    'top': ((0, 0, 1), (0, 1, 0)),    # the character's back at the top of the image
    'bottom': ((0, 0, -1), (0, -1, 0)),  # its front at the top
}
SVG_UNIT_M = 0.0254 / 90  # Blender's SVG import: one user unit is 1/90 inch (measured 19.12)
GREY = (0.5, 0.5, 0.5)


def look(d, up):
    """Rotation whose local -z looks along -d (towards the centre) with local y along `up`."""
    z = Vector(d).normalized()
    x = Vector(up).cross(z).normalized()
    return Matrix((x, z.cross(x), z)).transposed().to_4x4()


def setup(res, threads):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    r = scene.render
    r.engine = 'CYCLES'
    r.resolution_x = r.resolution_y = res
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    r.threads_mode, r.threads = 'FIXED', threads
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    c = scene.cycles
    c.device = 'CPU'
    c.samples = 1
    c.use_adaptive_sampling = False
    c.use_denoising = False
    c.pixel_filter_type = 'BOX'
    c.filter_width = 0.01  # one ray through the pixel's centre: a sharp mask, no antialiasing
    c.seed = 0
    c.max_bounces = 0
    scene.world = bpy.data.worlds.new('void')
    return scene


def camera(scene, name, matrix, scale=S):
    cd = bpy.data.cameras.new(name)
    cd.type = 'ORTHO'
    cd.ortho_scale = scale
    cd.clip_start, cd.clip_end = 0.01, 4 * S
    cam = bpy.data.objects.new(name, cd)
    scene.collection.objects.link(cam)
    cam.matrix_world = matrix
    return cam


def cube_cameras(scene):
    return {v: camera(scene, 'cam_' + v, Matrix.Translation(CENTER + Vector(d) * 1.5 * S) @ look(d, up))
            for v, (d, up) in VIEWS.items()}


def flat(name, rgb, image=None):
    """Emission material: the colour reaches the file as it is (view transform Standard, no light)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*rgb[:3], 1.0)
    if image is not None:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = image
        nt.links.new(tex.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], nt.nodes.new('ShaderNodeOutputMaterial').inputs['Surface'])
    return m


def render(scene, cam, tmp):
    """RGBA uint8 array of one render, first row at the top."""
    scene.camera = cam
    path = os.path.join(tmp, 'render.png')
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return np.rint(px.reshape(h, w, 4)[::-1] * 255).astype(np.uint8)


def import_model(scene, path, scale, shift, tmp, tag):
    """Objects of a glTF/VRM file or of a Python file's `build()` under one empty, turned to face -y, scaled about
    the floor's origin and moved by `shift` (metres in the axes above)."""
    before = set(bpy.data.objects)
    if path.endswith('.py'):
        runpy.run_path(path)['build']()
    else:
        link = os.path.join(tmp, tag + '.glb')  # the importer wants .glb, a VRM is one
        os.symlink(os.path.abspath(path), link)
        bpy.ops.import_scene.gltf(filepath=link)
    new = [o for o in bpy.data.objects if o not in before]
    shapes = {b.custom_shape for o in new if o.type == 'ARMATURE' for b in o.pose.bones if b.custom_shape}
    for o in shapes:  # the importer's bone display shape (an icosphere) is an object of the scene
        new.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)
    turned = False
    for arm in (o for o in new if o.type == 'ARMATURE'):
        foot, toe = arm.data.bones.get('J_Bip_L_Foot'), arm.data.bones.get('J_Bip_L_ToeBase')
        if foot and toe:
            turned = (arm.matrix_world @ toe.head_local).y > (arm.matrix_world @ foot.head_local).y
            break
    root = bpy.data.objects.new('model', None)
    scene.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
    root.rotation_euler.z = math.pi if turned else 0.0
    root.scale = (scale, scale, scale)
    root.location = shift
    meshes = [o for o in new if o.type == 'MESH']
    for o in meshes:
        o.data.calc_loop_triangles()
    info = {'name': os.path.basename(path), 'scale': scale, 'shift_m': list(shift), 'turned': turned,
            'meshes': len(meshes), 'triangles': sum(len(o.data.loop_triangles) for o in meshes)}
    return [root] + new, info


def masks_of(scene, cams, tmp):
    """The model's silhouette in each view, through one flat material over every object (transparent hair cards
    and lashes count as solid, as the game's outline draws them)."""
    scene.view_layers[0].material_override = flat('mask', GREY)
    out = {v: render(scene, cams[v], tmp) for v in ORDER}
    scene.view_layers[0].material_override = None
    return out


def svg_views(scene, path, tmp):
    """Each view's group imported as filled curves, scaled to metres of the frame and rendered straight down by a
    camera whose frame is the view's 2000 x 2000 mm square; later shapes lie above earlier ones."""
    cam = camera(scene, 'cam_svg', Matrix.Translation((S / 2, S / 2, 1.0)), S)
    f = 0.001 / SVG_UNIT_M
    out = {}
    with open(path, encoding='utf-8') as fh:
        views = svgviews.split(fh.read())
    for v in ORDER:
        file = os.path.join(tmp, v + '.svg')
        with open(file, 'w', encoding='utf-8') as fh:
            fh.write(views[v])
        before = set(bpy.data.collections)
        bpy.ops.import_curve.svg(filepath=file)
        coll = next(c for c in bpy.data.collections if c not in before)
        new = list(coll.objects)  # document order (bpy.data.objects is sorted by name)
        for i, o in enumerate(new):
            o.matrix_world = Matrix.Translation((0, 0, 1e-4 * i)) @ Matrix.Diagonal((f, f, f, 1)) @ o.matrix_world
            for slot in o.material_slots:
                if slot.material is not None:
                    slot.material = flat(slot.material.name, slot.material.diffuse_color)
        out[v] = render(scene, cam, tmp)
        for o in new:
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(coll)
    bpy.data.objects.remove(cam, do_unlink=True)
    return out


def png_views(folder, res):
    out = {}
    for v in ORDER:
        img = bpy.data.images.load(os.path.join(os.path.abspath(folder), v + '.png'), check_existing=False)
        w, h = img.size
        if (w, h) != (res, res):
            sys.exit(f'{v}.png: {w} x {h} px, oczekiwane {res} x {res}')
        px = np.empty(w * h * 4, np.float32)
        img.pixels.foreach_get(px)
        bpy.data.images.remove(img)
        out[v] = np.rint(px.reshape(h, w, 4)[::-1] * 255).astype(np.uint8)
    return out


def reference_planes(scene, out):
    """Each view's reference on the opposite inner face, facing the centre, back faces culled: from any camera of
    the cube the drawing is behind the model and the nearer face disappears. Invisible to render cameras."""
    h = S / 2
    for v, (d, up) in VIEWS.items():
        me = bpy.data.meshes.new('ref_' + v)
        me.from_pydata([(-h, -h, 0), (h, -h, 0), (h, h, 0), (-h, h, 0)], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new(name='UVMap')
        for loop, co in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))):
            loop.uv = co
        img = bpy.data.images.load(os.path.join(out, 'ref', v + '.png'))
        mat = flat('ref_' + v, GREY, img)
        mat.use_backface_culling = True
        me.materials.append(mat)
        ob = bpy.data.objects.new('ref_' + v, me)
        scene.collection.objects.link(ob)
        ob.matrix_world = Matrix.Translation(CENTER - Vector(d) * h) @ look(d, up)
        ob.visible_camera = False


def main():
    cfg = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))
    t0, times = time.perf_counter(), {}
    res, out = cfg['res'], cfg['out']
    for sub in ('ref', 'model'):
        os.makedirs(os.path.join(out, sub), exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='cube-')
    scene = setup(res, cfg['threads'])
    cams = cube_cameras(scene)
    ref = cfg['ref']
    if ref.endswith('.svg'):
        refs, ref_info = svg_views(scene, ref, tmp), {'kind': 'svg', 'name': os.path.basename(ref)}
    elif os.path.isdir(ref):
        refs, ref_info = png_views(ref, res), {'kind': 'png', 'name': os.path.basename(os.path.normpath(ref))}
    else:
        objs, ref_info = import_model(scene, ref, cfg['ref_scale'], cfg['ref_shift'], tmp, 'ref')
        refs, ref_info['kind'] = masks_of(scene, cams, tmp), 'model'
        for o in objs:
            bpy.data.objects.remove(o, do_unlink=True)
    times['ref_s'] = time.perf_counter() - t0
    _, model_info = import_model(scene, cfg['model'], cfg['scale'], cfg['shift'], tmp, 'model')
    t = time.perf_counter()
    gots = masks_of(scene, cams, tmp)
    times['model_6_views_s'] = time.perf_counter() - t
    ref_m = {v: refs[v][:, :, 3] >= 128 for v in ORDER}
    got_m = {v: gots[v][:, :, 3] >= 128 for v in ORDER}
    t = time.perf_counter()
    for v in ORDER:
        pngio.write_png(os.path.join(out, 'ref', v + '.png'), refs[v])
        pngio.write_png(os.path.join(out, 'model', v + '.png'), got_m[v].astype(np.uint8) * 255)
    times['png_s'] = time.perf_counter() - t
    t = time.perf_counter()
    px_mm = 1000.0 * S / res
    report = {'adr': 'ADR-0132 E1', 'res': res, 'px_mm': px_mm, 'cube_m': S, 'centre_z_m': CZ,
              'floor_row_mm': round(1000 * (CZ + S / 2), 2), 'sheet_order': list(ORDER),
              'ref': ref_info, 'model': model_info, **metrics.compare(ref_m, got_m, px_mm)}
    with open(os.path.join(out, 'report.json'), 'w', encoding='utf-8') as fh:
        json.dump(report, fh, indent=1, ensure_ascii=False)
        fh.write('\n')
    pngio.write_png(os.path.join(out, 'views.png'), metrics.sheet(ref_m, got_m))
    times['compare_s'] = time.perf_counter() - t
    t = time.perf_counter()
    if cfg.get('blend', True):
        reference_planes(scene, out)
        bpy.context.preferences.filepaths.save_version = 0  # no scene.blend1
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'scene.blend'))
        bpy.ops.file.make_paths_relative()
        bpy.ops.wm.save_mainfile()
    times['blend_s'] = time.perf_counter() - t
    shutil.rmtree(tmp)
    times['total_s'] = time.perf_counter() - t0
    with open(os.path.join(out, 'times.json'), 'w', encoding='utf-8') as fh:
        json.dump({k: round(v, 2) for k, v in times.items()}, fh, indent=1)
    print('CUBE', 'pass' if report['pass'] else 'fail', json.dumps({v: report['views'][v]['iou_pct'] for v in ORDER}))


main()
