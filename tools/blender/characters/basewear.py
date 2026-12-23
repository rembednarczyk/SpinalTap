"""Plain clothes on a template (ADR-0132 E3c), for the sheet of bodies: a one-colour shirt, trousers or shorts, no tie.

Where the template's lower garment ends over the knee (the skirt of `base-female.vrm`), its points and triangles give way to
shorts: the skin's own triangles from the waist to mid-thigh, `EASE` further out, on the skin's own weights. They never take
more points or triangles than the garment they replace. The skin under the shirt takes the shirt's weights, so the two bend
as one where the template weights them apart (the armpit). A card without `ubranie` keeps the template as it is.
"""
import numpy as np
from scipy.spatial import cKDTree

from pngio import png_bytes

EASE = .006  # metres from the skin to the shorts
FORK = .014  # and this much lower between the legs, where a step pinches them
HEM = .02  # metres inside the shirt's edge over which the skin passes from its own weights to the shirt's
PIT, SPREAD = .08, .02  # metres round the armpit in which the shirt's weights are spread, and how wide
UNDER = .05  # a garment further off than this does not lead the skin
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
    low = p[used] + n[used] * EASE
    fork = .945 * hip
    middle = (1 - np.abs(low[:, 0]) / .06).clip(0, 1) * (1 - np.abs(low[:, 1] - fork) / .06).clip(0, 1)
    low[:, 1] -= FORK * middle
    new['POSITION'] = low.astype(np.float32)
    for k, (a, start, rows) in at.items():
        size = rows.dtype.itemsize * rows.shape[1]
        for row, value in zip(old[:len(used)], new[k].astype(rows.dtype)):
            blob[start + row * size:start + (row + 1) * size] = value.tobytes()
    _, start, was = _place(glb, prim['indices'])
    data = old[back.reshape(-1)].astype(was.dtype).tobytes()
    blob[start:start + len(data)] = data
    index['count'] = t.size


def spread(p, full, uklad):
    """The shirt's weights smoothed round the armpits, and by how much each point's were: spread wider, a swing folds the cloth less."""
    pits = np.array([[side * (abs(uklad.at['UpperArm'][0]) + .01), uklad.at['UpperArm'][1] - .06, uklad.at['UpperArm'][2]] for side in (-1, 1)])
    soft = 1 - (np.linalg.norm(p[:, None] - pits, axis=-1).min(1) / PIT).clip(0, 1) ** 2
    blur = np.exp(-(np.linalg.norm(p[:, None] - p[None], axis=-1) / SPREAD) ** 2 / 2)
    blur /= blur.sum(1, keepdims=True)
    return full * (1 - soft[:, None]) + blur @ full * soft[:, None], soft


def follow(blob, glb, garment, skin, uklad):
    """The skin under the shirt on the shirt's weights, passing to its own towards the cuffs, the collar and the trousers."""
    at = garment['attributes']
    p, n = (glb.array(at[k]).astype(float) for k in ('POSITION', 'NORMAL'))
    (_, start_j, j), (_, start_w, w) = _place(glb, at['JOINTS_0']), _place(glb, at['WEIGHTS_0'])
    j, w = (np.frombuffer(blob, a.dtype, a.size, start).reshape(a.shape).copy() for start, a in ((start_j, j), (start_w, w)))
    t = glb.array(garment['indices']).reshape(-1, 3).astype(int)
    cloth, own = np.unique(t), np.unique(np.concatenate([glb.array(s['indices']) for s in skin]))
    tree = cKDTree(p[cloth])
    spot = p[own] + n[own] * tree.query(p[own])[0][:, None]  # where the skin's normal meets the cloth, not the cloth's nearest point
    far, near = tree.query(spot, k=8)
    same = np.einsum('nkc,nc->nk', n[cloth][near], n[own]) > .2  # over it: not the sleeve's far side, nor the shirt across the armpit
    share = same / (far + 1e-3) ** 2
    over = same.any(1) & (np.where(same, far, np.inf).min(1) < UNDER)
    cuff, hips, neck = np.abs(p[cloth][:, 0]).max(), uklad.at['Hips'][1], uklad.at['Neck'][1]
    lead = over * ((cuff - np.abs(p[own][:, 0])) / HEM).clip(0, 1) * ((p[own][:, 1] - hips - .05) / .05).clip(0, 1) * ((neck - p[own][:, 1]) / HEM).clip(0, 1)
    joints = int(j.max()) + 1
    full = np.zeros((len(p), joints))
    np.add.at(full, (np.arange(len(p))[:, None], j.astype(int)), w)
    full[cloth], soft = spread(p[cloth], full[cloth], uklad)
    theirs = np.einsum('nk,nkc->nc', share, full[cloth][near]) / np.maximum(share.sum(1, keepdims=True), 1e-12)
    full[own] = full[own] * (1 - lead[:, None]) + theirs * lead[:, None]
    moved = np.concatenate([own[lead > 0], cloth[soft > 0]])
    mix = full[moved]
    order = np.argsort(-mix, axis=1, kind='stable')[:, :4]
    best = np.take_along_axis(mix, order, 1)
    best /= best.sum(1, keepdims=True)
    j[moved], w[moved] = np.where(best > 0, order, 0).astype(j.dtype), best.astype(w.dtype)
    blob[start_j:start_j + j.nbytes], blob[start_w:start_w + w.nbytes] = j.tobytes(), w.tobytes()


def wear(glb, uklad):
    """The buffer of the file in plain clothes; the JSON is changed in place."""
    blob, tree = bytearray(glb.bin), glb.json
    name = lambda q: tree['materials'][q['material']]['name']
    for number, mesh in enumerate(tree['meshes']):
        mesh['primitives'] = [q for q in mesh['primitives'] if 'Tie' not in name(q)]
        for q in mesh['primitives']:
            skin = [s for s in mesh['primitives'] if 'SKIN' in name(s) and s['attributes'] == q['attributes']]
            if 'Tops' in name(q):
                plain(blob, glb, q['material'], SHIRT)
                follow(blob, glb, q, skin, uklad)
                glb.bin = bytes(blob)
            if 'Bottoms' in name(q):
                if glb.array(q['attributes']['POSITION'])[np.unique(glb.array(q['indices'])), 1].min() > uklad.at['LowerLeg'][1]:
                    shorts(blob, glb, q, skin, uklad)
                    plain(blob, glb, q['material'], SHORTS)
                glb.bin = bytes(blob)
    tree['buffers'] = [{'byteLength': len(blob) + -len(blob) % 4}]
    return bytes(blob) + b'\0' * (-len(blob) % 4)
