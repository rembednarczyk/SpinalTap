"""Ambient occlusion of a source car's materials baked in their own UVs by Cycles without a window (the Porsche's
close-up, 17.12). Run by `tools/city_vehicle_blender.py`:

  blender -b --factory-startup --python tools/blender/bake_ao.py -- IN.npz OUT.npz

IN: `P` [T, 3, 3] every triangle that shades (the source as fitted to its body, metres, y up, the rebuilt wheels
too), `UV` [T, 3, 2] (glTF's, v down), `group` [T] (k >= 0 bakes into map k, -1 only shades), and the scalars
`maps`, `side` (texels), `samples` and `distance` (m). A ground plane at y = 0 shades the sills and the arches as the
street does. OUT: `ao<k>` [side, side] in 0..1, rows as glTF's v (row 0 at v = 0). Cycles' sampling has a fixed seed:
the same input gives the same maps.
"""
import sys

import bpy
import numpy as np


def _object(name, P, UV=None):
    """A mesh object of triangles P [T, 3, 3] (glTF's frame turned to Blender's: z up), its UVs per corner."""
    v = P.reshape(-1, 3)
    verts = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts.tolist(), [], np.arange(len(verts)).reshape(-1, 3).tolist())
    if UV is not None:
        # Blender's v is up: glTF's v as it is puts glTF's row 0 at Blender's first (bottom) row, as read back.
        me.uv_layers.new(name='uv').data.foreach_set('uv', UV.reshape(-1).astype(np.float32))
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _target(ob, side, k):
    """A material whose active image node is the map Cycles bakes into."""
    img = bpy.data.images.new(f'ao{k}', side, side, alpha=False, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    mat = bpy.data.materials.new(f'ao{k}')
    mat.use_nodes = True
    node = mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = img
    mat.node_tree.nodes.active = node
    ob.data.materials.append(mat)
    return img


def main():
    src, dst = sys.argv[sys.argv.index('--') + 1:][:2]
    d = np.load(src)
    P, UV, group = d['P'], d['UV'], d['group']
    side, maps = int(d['side']), int(d['maps'])
    scene = bpy.context.scene
    for ob in list(scene.collection.all_objects):
        bpy.data.objects.remove(ob)
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = int(d['samples'])
    scene.cycles.seed = 0
    scene.cycles.use_denoising = False
    scene.world = scene.world or bpy.data.worlds.new('world')
    scene.world.light_settings.distance = float(d['distance'])
    _object('shade', P[group < 0])
    g = 20.0
    _object('ground', np.array([[[-g, 0, -g], [g, 0, g], [g, 0, -g]], [[-g, 0, -g], [-g, 0, g], [g, 0, g]]]))
    # Every map's object first: each shades the others' bakes.
    targets = []
    for k in range(maps):
        sel = group == k
        ob = _object(f'map{k}', P[sel], UV[sel])
        targets.append((ob, _target(ob, side, k)))
    out = {}
    for k, (ob, img) in enumerate(targets):
        for o in scene.objects:
            o.select_set(o is ob)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type='AO', margin=16, margin_type='EXTEND', use_clear=True)
        px = np.empty(side * side * 4, np.float32)
        img.pixels.foreach_get(px)
        out[f'ao{k}'] = px.reshape(side, side, 4)[..., 0]
    np.savez(dst, **out)
    print('BAKED', maps)


main()
