"""A built figure with a tailor's dummy's plain head, for films and sheets of bodies (ADR-0132 E3d).

    python3 -I tools/blender/characters/manekin.py FILE.vrm OUT.vrm [--bez-ruchu]

The template's drawn face says nothing about the card's age (`bodysheet.py` leaves it out for the same reason). `--bez-ruchu`: the soft tissue stands still.
"""
import argparse
import copy
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import basewear  # noqa: E402
import bodysheet  # noqa: E402
from bodymeasure import BODY  # noqa: E402
from glb import CODES, Glb, pack  # noqa: E402


def plain_head(path, still):
    glb = Glb(path)
    tree, blob = glb.json, bytearray(glb.bin)

    def written(x, kind):
        x = np.ascontiguousarray(x)
        entry = {'bufferView': basewear._grow(blob, glb, x.tobytes()), 'componentType': CODES[x.dtype.str], 'count': len(x), 'type': kind}
        if kind == 'VEC3':
            entry.update(min=[float(v) for v in x.min(0)], max=[float(v) for v in x.max(0)])
        tree['accessors'].append(entry)
        return len(tree['accessors']) - 1
    skull, skins = [], {n['mesh']: n['skin'] for n in tree['nodes'] if 'mesh' in n}
    for number, mesh in enumerate(tree['meshes']):
        kept = []
        for q in mesh['primitives']:
            name, at = tree['materials'][q['material']]['name'], q['attributes']
            q.pop('targets', None)
            if 'HAIR' in name:
                continue
            bones = [tree['nodes'][j]['name'] for j in tree['skins'][skins[number]]['joints']]
            head = [i for i, n in enumerate(bones) if n == 'J_Bip_C_Head' or 'Face' in n or 'Hair' in n]
            t = glb.array(q['indices']).reshape(-1, 3).astype(int)
            of_head = (np.isin(glb.array(at['JOINTS_0']), head) * glb.array(at['WEIGHTS_0'])).sum(1) > .5
            gone = of_head[t].all(1)
            if gone.any():
                if 'SKIN' in name:
                    skull.append(glb.array(at['POSITION'])[t[gone]].reshape(-1, 3).astype(float))
                if gone.all():
                    continue
                q['indices'] = written(t[~gone].astype('<u4').reshape(-1, 1), 'SCALAR')
            kept.append(q)
        mesh['primitives'] = kept
        mesh.pop('weights', None)
    own = np.concatenate(skull)
    p = bodysheet.egg(own[:, 1].max(), own[own[:, 2] < np.median(own[:, 2]), 1].min(), (own[:, 2].min() + own[:, 2].max()) / 2 + .01)[0].reshape(-1, 3)
    faces = np.arange(len(p)).reshape(-1, 3)
    faces = faces[np.linalg.norm(np.cross(p[faces[:, 1]] - p[faces[:, 0]], p[faces[:, 2]] - p[faces[:, 0]]), axis=1) > 1e-12]
    if ((np.cross(p[faces[:, 1]] - p[faces[:, 0]], p[faces[:, 2]] - p[faces[:, 0]]) * (p[faces].mean(1) - p.mean(0))).sum(1) < 0).mean() > .5:
        faces = faces[:, ::-1]
    n = (p - (p.min(0) + p.max(0)) / 2) / np.ptp(p, axis=0) ** 2  # an egg's own
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    skin = next(q['material'] for q in tree['meshes'][BODY]['primitives'] if 'SKIN' in tree['materials'][q['material']]['name'])
    tree['materials'].append(copy.deepcopy(tree['materials'][skin]))
    basewear.plain(blob, glb, len(tree['materials']) - 1, bodysheet.DUMMY)
    bone = [tree['nodes'][j]['name'] for j in tree['skins'][BODY]['joints']].index('J_Bip_C_Head')
    at = {'POSITION': written(p.astype('<f4'), 'VEC3'), 'NORMAL': written(n.astype('<f4'), 'VEC3'), 'TEXCOORD_0': written(np.full((len(p), 2), .5, '<f4'), 'VEC2'),
          'JOINTS_0': written(np.tile(np.array([bone, 0, 0, 0], '<u2'), (len(p), 1)), 'VEC4'), 'WEIGHTS_0': written(np.tile(np.array([1, 0, 0, 0], '<f4'), (len(p), 1)), 'VEC4')}
    tree['meshes'].append({'name': 'Manekin', 'primitives': [{'attributes': at, 'indices': written(faces.astype('<u4').reshape(-1, 1), 'SCALAR'), 'material': len(tree['materials']) - 1}]})
    empty = {i for i, m in enumerate(tree['meshes']) if not m['primitives']}
    for node in tree['nodes']:
        if node.get('mesh') in empty:
            del node['mesh']
            node.pop('skin', None)
    keep = [i for i in range(len(tree['meshes'])) if i not in empty]
    tree['meshes'] = [tree['meshes'][i] for i in keep]
    for node in tree['nodes']:
        if 'mesh' in node:
            node['mesh'] = keep.index(node['mesh'])
    tree['nodes'].append({'name': 'Manekin', 'mesh': len(tree['meshes']) - 1, 'skin': BODY})
    tree['scenes'][tree.get('scene', 0)]['nodes'].append(len(tree['nodes']) - 1)
    master = tree.get('extensions', {}).get('VRM', {}).get('blendShapeMaster')
    if master:
        master['blendShapeGroups'] = []
    if still:
        tree.get('extras', {}).pop('tissue', None)
    blob += b'\0' * (-len(blob) % 4)
    tree['buffers'] = [{'byteLength': len(blob)}]
    return pack(tree, bytes(blob))


def main(argv):
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('file')
    args.add_argument('out')
    args.add_argument('--bez-ruchu', action='store_true')
    a = args.parse_args(argv)
    data = plain_head(a.file, a.bez_ruchu)
    with open(a.out, 'wb') as fh:
        fh.write(data)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
