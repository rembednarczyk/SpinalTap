"""The cloth of Blender for `wzor.py` (ADR-0132 E3f): runs inside Blender 4.0, without a window.

    blender -b --factory-startup -t THREADS --python-exit-code 1 --python clothsim.py -- IN.npz OUT.npz

IN: a sheet (points of every key, triangles, how firmly each point is held) over a body (points of every key, triangles); the keys lie `gap` frames
apart, after them the sheet has `still` frames to come to rest. OUT: where its points lie then, and how far they still went in the last frame; with `keep`
also where they lay at each of the last `keep` keys. `fps`: the frames of a second, 24 without it.
"""
import sys

import bpy
import numpy as np


def keyed(name, keys, t, gap):
    """A mesh that goes through the shapes `keys`, one every `gap` frames."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(keys[0].tolist(), [], t.tolist())
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(thing)
    for i, p in enumerate(keys):
        thing.shape_key_add(name=str(i)).data.foreach_set('co', p.astype(np.float32).ravel())
    shape = mesh.shape_keys
    shape.use_relative = False
    for frame, at in ((1, shape.key_blocks[0].frame), (1 + gap * (len(keys) - 1), shape.key_blocks[-1].frame)):
        shape.eval_time = at
        shape.keyframe_insert('eval_time', frame=frame)
    for curve in shape.animation_data.action.fcurves:
        for point in curve.keyframe_points:
            point.interpolation = 'LINEAR'
    return thing


def main(source, target):
    given = np.load(source)
    up = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)  # the file's y is Blender's z
    scene, gap = bpy.context.scene, int(given['gap'])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = int(given['fps']) if 'fps' in given else 24
    body = keyed('cialo', up(given['body']), given['body_t'], gap)
    body.modifiers.new('zderzenie', 'COLLISION')
    body.collision.thickness_outer, body.collision.cloth_friction, body.collision.use_culling = .001, float(given['friction']), True
    sheet = keyed('plachta', up(given['sheet']), given['sheet_t'], gap)
    group = sheet.vertex_groups.new(name='trzyma')
    for i, share in enumerate(given['held'].tolist()):
        group.add([i], share, 'REPLACE')
    cloth = sheet.modifiers.new('tkanina', 'CLOTH')
    s, c = cloth.settings, cloth.collision_settings
    s.quality, s.mass, s.bending_model, s.vertex_group_mass, s.pin_stiffness = 12, float(given['mass']), 'ANGULAR', 'trzyma', 50
    s.tension_stiffness = s.compression_stiffness = s.shear_stiffness = float(given['tension'])
    s.bending_stiffness = float(given['bending'])
    s.tension_damping = s.compression_damping = s.shear_damping = 25
    c.collision_quality, c.distance_min, c.use_self_collision = 5, float(given['room']), False
    last = 1 + gap * (len(given['sheet']) - 1) + int(given['still'])
    scene.frame_start, scene.frame_end, cloth.point_cache.frame_end = 1, last, last
    count, seen, kept = len(given['held']), [], []
    keys = {1 + gap * k for k in range(len(given['sheet']) - int(given['keep']), len(given['sheet']))} if 'keep' in given else set()
    for frame in range(1, last + 1):
        scene.frame_set(frame)
        if frame >= last - 1 or frame in keys:
            mesh = sheet.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            p = np.empty(count * 3, np.float32)
            mesh.vertices.foreach_get('co', p)
            p = p.reshape(-1, 3)[:, [0, 2, 1]] * [1, 1, -1]
            seen = [*seen[-1:], p] if frame >= last - 1 else seen
            kept += [p] if frame in keys else []
    np.savez(target, p=seen[-1], went=np.linalg.norm(seen[-1] - seen[0], axis=1), **({'kept': kept} if keys else {}))


main(*sys.argv[sys.argv.index('--') + 1:])
