"""Plain clothes on a template (ADR-0132 E3c), for the sheet of bodies: a one-colour shirt, trousers or shorts, no tie.

Where the template's lower garment ends over the knee (the skirt of `base-female.vrm`), its points and triangles give way to
shorts: the skin's own triangles from the waist to mid-thigh, `EASE` further out, on the skin's own weights. They never take
more points or triangles than the garment they replace. A card without `ubranie` keeps the template's clothes.
"""
import numpy as np

from pngio import png_bytes

EASE = .010  # metres from the skin to the shorts
SHIRT, SHORTS = (112, 124, 138), (52, 57, 70)


def _grow(blob, glb, data):
    """The bytes added at the buffer's end as a view; its index."""
    blob += b'\0' * (-len(blob) % 4)
    glb.json['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)})
    blob += data
    return len(glb.json['bufferViews']) - 1


def plain(blob, glb, material, colour):
    """The material in one colour."""
    tree = glb.json
    picture = np.full((8, 8, 3), colour, np.uint8)
    tree['images'].append({'name': f'gladki-{material}', 'mimeType': 'image/png', 'bufferView': _grow(blob, glb, png_bytes(picture))})
    tree['textures'].append({'source': len(tree['images']) - 1, 'sampler': 0})
    texture = len(tree['textures']) - 1
    tree['materials'][material]['pbrMetallicRoughness']['baseColorTexture'] = {'index': texture, 'texCoord': 0}
    for m in tree['extensions']['VRM']['materialProperties']:
        if m['name'] == tree['materials'][material]['name']:
            m['textureProperties'].update({k: texture for k in ('_MainTex', '_ShadeTexture') if k in m['textureProperties']})


def _place(glb, accessor):
    a = glb.json['accessors'][accessor]
    return a, glb.json['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0), glb.array(accessor)


def shorts(blob, glb, prim, skin, uklad):
    """The lower garment's points and triangles taken by the skin's from the waist to mid-thigh."""
    at = {k: _place(glb, i) for k, i in prim['attributes'].items()}
    p, n = at['POSITION'][2], at['NORMAL'][2]
    t = np.concatenate([glb.array(q['indices']).reshape(-1, 3) for q in skin]).astype(int)
    hip, knee = uklad.at['UpperLeg'][1], uklad.at['LowerLeg'][1]
    y = p[t][:, :, 1]
    t = t[(y.max(1) < uklad.at['Hips'][1] + .06) & (y.min(1) > hip - .52 * (hip - knee)) & (np.abs(p[t][:, :, 0]).max(1) < .25)]
    used, back = np.unique(t, return_inverse=True)
    old = np.unique(glb.array(prim['indices']))
    index = glb.json['accessors'][prim['indices']]
    if len(used) > len(old) or t.size > index['count']:
        raise ValueError(f'spodenki: {len(used)} punktów i {len(t)} trójkątów, miejsca na {len(old)} i {index["count"] // 3}')
    new = {k: v[2][used] for k, v in at.items()}
    new['POSITION'] = (p[used] + n[used] * EASE).astype(np.float32)
    for k, (a, start, rows) in at.items():
        size = rows.dtype.itemsize * rows.shape[1]
        for row, value in zip(old[:len(used)], new[k].astype(rows.dtype)):
            blob[start + row * size:start + (row + 1) * size] = value.tobytes()
    _, start, was = _place(glb, prim['indices'])
    data = old[back.reshape(-1)].astype(was.dtype).tobytes()
    blob[start:start + len(data)] = data
    index['count'] = t.size


def wear(glb, uklad):
    """The buffer of the file in plain clothes; the JSON is changed in place."""
    blob, tree = bytearray(glb.bin), glb.json
    name = lambda q: tree['materials'][q['material']]['name']
    for number, mesh in enumerate(tree['meshes']):
        mesh['primitives'] = [q for q in mesh['primitives'] if 'Tie' not in name(q)]
        for q in mesh['primitives']:
            if 'Tops' in name(q):
                plain(blob, glb, q['material'], SHIRT)
            if 'Bottoms' in name(q) and glb.array(q['attributes']['POSITION'])[np.unique(glb.array(q['indices'])), 1].min() > uklad.at['LowerLeg'][1]:
                shorts(blob, glb, q, [s for s in mesh['primitives'] if 'SKIN' in name(s) and s['attributes'] == q['attributes']], uklad)
                plain(blob, glb, q['material'], SHORTS)
    tree['buffers'] = [{'byteLength': len(blob) + -len(blob) % 4}]
    return bytes(blob) + b'\0' * (-len(blob) % 4)
