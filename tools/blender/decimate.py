"""Edge-collapse decimation and normals of triangle soups in Blender without a window (the Porsche's close-up, ADR-0058;
the user's decision of 17.12 to bake the cars' models through Blender). Run by `tools/city_vehicle_blender.py`:

  blender -b --factory-startup --python tools/blender/decimate.py -- IN.npz OUT.npz

IN holds jobs `P<i>` [T, 3, 3] (metres), `UV<i>` [T, 3, 2] and `target<i>` (triangles; 0 keeps them all) and the
scalars `angle` (degrees) and `count`. Each job is welded by position (1e-5 m), its UVs kept per corner, so a UV seam
is a seam of the loops' data, not a cut in the mesh: Blender's collapse (Decimate, `COLLAPSE`, triangulated) weighs
the seams and the open borders and interpolates the UVs on either side of a seam on its own (`USE_CUSTOMDATA` in
`bmesh_decimate_collapse.c`), where meshoptimizer's `Permissive` mode let a corner slide across one. The normals are
then the decimated surface's own, smooth across edges under `angle` and split over it (auto smooth, corner normals
weighted by angle), not the source's carried through the collapses: those were off their faces by over 60 degrees
on a fifth of the paint's triangles and half the plastics' (17.12), which the toon shader's bands drew as shreds.
OUT holds `P<i>`, `N<i>` and `UV<i>` of the same shapes. No randomness: the same input gives the same output.
"""
import math
import sys

import bpy
import numpy as np

WELD = 1e-5
# A triangle's least height kept (m): the file's rounding of its corners (`city_vehicle_skin.skin_model`).
SLIVER = 1e-4


def _mesh(P, UV):
    """A Blender mesh of the soup: vertices welded by position, UVs per corner; the faces left degenerate by the weld
    (two corners on one vertex) dropped."""
    keys = np.round(P.reshape(-1, 3) / WELD).astype(np.int64)
    _, first, ids = np.unique(keys, axis=0, return_index=True, return_inverse=True)
    ids = ids.reshape(-1, 3)
    ok = (ids[:, 0] != ids[:, 1]) & (ids[:, 1] != ids[:, 2]) & (ids[:, 2] != ids[:, 0])
    verts = P.reshape(-1, 3)[first]
    me = bpy.data.meshes.new('job')
    me.from_pydata(verts.tolist(), [], ids[ok].tolist())
    uv = me.uv_layers.new(name='uv')
    uv.data.foreach_set('uv', UV[ok].reshape(-1).astype(np.float32))
    me.validate(clean_customdata=False)
    # Smooth faces: auto smooth then splits only the edges over its angle (a flat face's corners take its normal).
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    return me


def _sides(P):
    """Each triangle's layer: 0, or k for the k-th repeat of the same three welded vertices (a two-sided sheet, a lamp's
    glass: welded by position, its back would be a duplicate face, which Blender's validation drops, the front with it
    for half of them, 17.12)."""
    keys = np.round(P.reshape(-1, 3) / WELD).astype(np.int64)
    ids = np.unique(keys, axis=0, return_inverse=True)[1].reshape(-1, 3)
    seen, out = {}, np.zeros(len(P), int)
    for t, k in enumerate(map(tuple, np.sort(ids, 1))):
        out[t] = seen.get(k, 0)
        seen[k] = out[t] + 1
    return out


def _run(P, UV, target, angle):
    """The job's layers (`_sides`) each decimated to its share of `target`, in turn (an empty job empty)."""
    if not len(P):
        return np.zeros((0, 3, 3), np.float32), np.zeros((0, 3, 3), np.float32), np.zeros((0, 3, 2), np.float32)
    side = _sides(P)
    parts = [_layer(P[side == k], UV[side == k], round(target * (side == k).sum() / len(P)) if target else 0, angle) for k in range(side.max() + 1)]
    return tuple(np.concatenate([q[i] for q in parts]) for i in range(3))


def _layer(P, UV, target, angle):
    me = _mesh(P, UV)
    ob = bpy.data.objects.new('job', me)
    bpy.context.scene.collection.objects.link(ob)
    n = len(me.polygons)
    if target and n > target:
        mod = ob.modifiers.new('decimate', 'DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.ratio = target / n
        mod.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get()
    out = ob.evaluated_get(dg).to_mesh()
    out.calc_loop_triangles()
    out.use_auto_smooth = True
    out.auto_smooth_angle = math.radians(angle)
    out.calc_normals_split()
    co = np.empty(len(out.vertices) * 3, np.float32)
    out.vertices.foreach_get('co', co)
    tri = np.empty(len(out.loop_triangles) * 3, np.int32)
    out.loop_triangles.foreach_get('loops', tri)
    lv = np.empty(len(out.loops), np.int32)
    out.loops.foreach_get('vertex_index', lv)
    ln = np.empty(len(out.loops) * 3, np.float32)
    out.loops.foreach_get('normal', ln)
    luv = np.empty(len(out.loops) * 2, np.float32)
    out.uv_layers.active.data.foreach_get('uv', luv)
    co, ln, luv = co.reshape(-1, 3), ln.reshape(-1, 3), luv.reshape(-1, 2)
    T = co[lv[tri]].reshape(-1, 3, 3)
    # Slivers lower than `SLIVER` left out: the file keeps its corners to 0.1 mm, which turns their faces any way (the
    # Datsun's sills: some 220 of them, 1 to 3 mm2 each, their normals off their faces, 17.12).
    area2 = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1)
    keep = area2 >= SLIVER * np.linalg.norm(T - np.roll(T, 1, 1), axis=-1).max(1)
    res = T[keep], ln[tri].reshape(-1, 3, 3)[keep], luv[tri].reshape(-1, 3, 2)[keep]
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return res


def main():
    src, dst = sys.argv[sys.argv.index('--') + 1:][:2]
    data = np.load(src)
    angle = float(data['angle'])
    out = {}
    for i in range(int(data['count'])):
        P, N, UV = _run(data[f'P{i}'].astype(np.float64), data[f'UV{i}'], int(data[f'target{i}']), angle)
        out[f'P{i}'], out[f'N{i}'], out[f'UV{i}'] = P, N, UV
    np.savez(dst, **out)
    print('DECIMATED', int(data['count']))


main()
