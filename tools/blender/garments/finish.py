"""The last steps of a whole figure's file (ADR-0132 E4): the skin as one sewn mesh, and nothing in the file that nothing uses."""
import copy

import numpy as np

import basewear


def face_of(glb):
    """The primitive of the head's skin."""
    return next(q for q in glb.json['meshes'][0]['primitives'] if 'SKIN' in glb.json['materials'][q['material']]['name'])


def head(blob, glb, sewn):
    """The head's rows under the yoke written where `neckseam.sewn` put them."""
    at, (p, n, w), low = face_of(glb)['attributes'], sewn['head'], np.flatnonzero(sewn['low'])
    own = np.arange(len(p))
    basewear.put(blob, glb, at['POSITION'], own, p)
    basewear.put(blob, glb, at['NORMAL'], own, n)
    for name, rows in zip(('JOINTS_0', 'WEIGHTS_0'), basewear.four(w[low])):
        basewear.put(blob, glb, at[name], low, rows)
    glb.bin = bytes(blob)
    glb.limit(at['POSITION'])


def skin(glb, body, skins, left, sewn):
    """(points, normals, uv, bones, weights, triangles) of the body's skin with the belt to the head sewn on: its own arrays, its loop's points the belt's."""
    rows = [glb.array(body.at[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')]
    p, n, uv, bones, w = (r.astype(float) for r in rows)
    for own, normal in zip(sewn['loop'], sewn['normal']):
        n[own] = normal
    q, m, weights, place, belt = sewn['body']
    first = [own[0] for own in sewn['loop']]
    top = len(q) - len(first)
    four = basewear.four(weights[:top])
    out = [np.concatenate([a, b]) for a, b in ((p, q[:top]), (n, m[:top]), (uv, place[:top]), (bones, four[0]), (w, four[1]))]
    number = np.concatenate([len(p) + np.arange(top), first]).astype(int)
    t = np.concatenate([*left, number[belt]])
    used, t = np.unique(t, return_inverse=True)
    return (*(a[used] for a in out), t.reshape(-1, 3))


def compacted(tree, blob):
    """(the JSON, the buffer) without the accessors, the pictures and the bytes nothing refers to."""
    tree = copy.deepcopy(tree)
    holders = []  # (dict, key) of every reference to an accessor
    for m in tree['meshes']:
        for q in m['primitives']:
            holders += [(q, 'indices')] + [(d, k) for d in (q['attributes'], *q.get('targets', ())) for k in d]
    holders += [(s, 'inverseBindMatrices') for s in tree['skins']]
    renumber(tree, 'accessors', holders)
    slots = [(m['pbrMetallicRoughness']['baseColorTexture'], 'index') for m in tree['materials'] if 'baseColorTexture' in m['pbrMetallicRoughness']]
    slots += [(m[k], 'index') for m in tree['materials'] for k in ('occlusionTexture', 'normalTexture', 'emissiveTexture') if m.get(k)]
    vrm = tree['extensions']['VRM']
    slots += [(m['textureProperties'], k) for m in vrm['materialProperties'] for k in m['textureProperties']]
    slots += [(vrm['meta'], 'texture')] if vrm['meta'].get('texture', -1) >= 0 else []
    renumber(tree, 'textures', slots)
    renumber(tree, 'images', [(x.get('extensions', {}).get('EXT_texture_webp', x), 'source') for x in tree['textures']])
    views = [(x, 'bufferView') for x in (*tree['accessors'], *tree['images']) if 'bufferView' in x]
    views += [(x['sparse'][k], 'bufferView') for x in tree['accessors'] if 'sparse' in x for k in ('indices', 'values')]
    renumber(tree, 'bufferViews', views)
    out = bytearray()
    for v in tree['bufferViews']:
        out += b'\0' * (-len(out) % 4)
        data = blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        v['byteOffset'] = len(out)
        out += data
    out += b'\0' * (-len(out) % 4)
    tree['buffers'] = [{'byteLength': len(out)}]
    return tree, bytes(out)


def renumber(tree, key, holders):
    """The list `key` of the file cut to what the `holders` (dict, key) name, in the old order."""
    used = sorted({d[k] for d, k in holders})
    new = {old: i for i, old in enumerate(used)}
    tree[key] = [tree[key][i] for i in used]
    for d, k in holders:
        d[k] = new[d[k]]


def faults(tree, array, limits):
    """What is wrong with a whole figure's file: `array(i)` reads an accessor; `limits` {name: triangles}."""
    out, sums = [], {}
    for m in tree['meshes']:
        for q in m['primitives']:
            w = array(q['attributes']['WEIGHTS_0']).astype(float)
            w = w / 255 if tree['accessors'][q['attributes']['WEIGHTS_0']].get('normalized') else w
            if 'WEIGHTS_1' not in q['attributes'] and np.abs(w.sum(1) - 1).max() > 1e-4:
                out.append(f"{m['name']}: suma wag {w.sum(1).min():.4f} do {w.sum(1).max():.4f}")
            sums[m['name']] = sums.get(m['name'], 0) + tree['accessors'][q['indices']]['count'] // 3
    total = sum(sums.values())
    if total > limits['razem']:
        out.append(f"{total} trójkątów, limit {limits['razem']}")
    return out, {**sums, 'razem': total}
