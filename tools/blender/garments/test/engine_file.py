"""A whole figure's file cut down for the engine's tests (ADR-0132 E4): its points, normals, weights, triangles, bones and chains, without a picture, a UV or
a movement of the face. `packages/engine/test/whole-figure.glb` is Mori's; `test_whole.py --zapisz` writes it, and that test says when the two have parted."""
import copy
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'characters'))
from glb import Glb, Writer  # noqa: E402

KEPT = {'POSITION': 'VEC3', 'NORMAL': 'VEC3', 'JOINTS_0': 'VEC4', 'WEIGHTS_0': 'VEC4', 'JOINTS_1': 'VEC4', 'WEIGHTS_1': 'VEC4'}


def cut_down(path):
    """The bytes for the engine's tests."""
    glb = Glb(path)
    tree = copy.deepcopy(glb.json)
    out = Writer({k: v for k, v in tree.items() if k not in ('accessors', 'bufferViews', 'buffers', 'images', 'textures', 'samplers', 'materials')})
    for m in out.json['meshes']:
        for q in m['primitives']:
            used, t = np.unique(glb.array(q['indices']).ravel(), return_inverse=True)
            rows = {k: glb.array(q['attributes'][k])[used] for k in KEPT if k in q['attributes']}
            q['attributes'] = {k: out.array(x.astype(np.uint8 if k.startswith('JOINTS') else '<f4'), KEPT[k]) for k, x in rows.items()}
            q['indices'] = out.array(t.astype('<u2').reshape(-1, 1), 'SCALAR')
            q.pop('targets', None)
        m.pop('weights', None)
        m.pop('extras', None)
    for s in out.json['skins']:
        s['inverseBindMatrices'] = out.array(glb.array(s['inverseBindMatrices']).astype('<f4'), 'MAT4')
    out.json['materials'] = [{'name': m['name'], 'pbrMetallicRoughness': {'metallicFactor': 0.0}} for m in tree['materials']]
    vrm = out.json['extensions']['VRM']
    out.json['extensions']['VRM'] = {k: vrm[k] for k in ('specVersion', 'humanoid', 'secondaryAnimation')}
    for k in ('images', 'textures'):
        del out.json[k]
    return out.bytes()
