"""A whole figure's meshes written anew for one picture and five materials (ADR-0132 E6), in the smallest numbers that draw the same.

The roles the game reads from the names: `_SKIN` (the face's and the body's), `_HAIR`, `Tops` (the shirt, which `dress.top` dyes), `Bottoms` (the trousers with their belt) and one
without a role: the eyes, the mechanics, the glasses, the boots and the apron keep their colours whatever the figure is dressed in.
"""
import io

import numpy as np
from PIL import Image

import atlas
import basewear
import chains

MATERIALS = {'skora': ('M00_B_Face_00_SKIN', False), 'wlosy': ('M00_B_Lock_HAIR', False), 'gora': ('M00_001_01_Tops_01_CLOTH', True),
             'dol': ('M00_001_01_Bottoms_01_CLOTH', True), 'reszta': ('M00_B_Eye_Mech', True)}  # role: (name, both sides)
GLARE = (.45, .53), (.58, .61)  # the bands of light on a lens, as `x + .28 y` of its own picture
STILL = 2e-6  # metres a point of an expression moves at the least to be written down


class Out:
    """Writes compact accessors at the buffer's end."""

    def __init__(self, tree, blob):
        self.tree, self.blob, self.wrong = tree, blob, []

    def array(self, x, kind, normalized=False, limits=False, target=True):
        x = np.ascontiguousarray(x)
        self.blob += b'\0' * (-len(self.blob) % 4)
        view = {'buffer': 0, 'byteOffset': len(self.blob), 'byteLength': x.nbytes}
        self.blob += x.tobytes()
        self.tree['bufferViews'].append(view)
        entry = {'bufferView': len(self.tree['bufferViews']) - 1, 'componentType': {'<f4': 5126, '<u2': 5123, '|u1': 5121, '<u4': 5125}[x.dtype.str], 'count': len(x), 'type': kind}
        if normalized:
            entry['normalized'] = True
        if limits:
            entry.update(min=[float(v) for v in x.min(0)], max=[float(v) for v in x.max(0)])
        if target:
            self.tree['accessors'].append(entry)
            return len(self.tree['accessors']) - 1
        return entry['bufferView']

    def moved(self, d):
        """An expression's steps, only of the points that move (a sparse accessor)."""
        on = np.flatnonzero(np.abs(d).max(1) > STILL)
        on = on if len(on) else np.array([0])
        rows, values = self.array(on.astype('<u2'), 'SCALAR', target=False), self.array(d[on].astype('<f4'), 'VEC3', target=False)
        full = np.where((np.abs(d).max(1) > STILL)[:, None], d, 0).astype('<f4')
        self.tree['accessors'].append({'componentType': 5126, 'count': len(d), 'type': 'VEC3', 'min': [float(v) for v in full.min(0)], 'max': [float(v) for v in full.max(0)],
                                       'sparse': {'count': len(on), 'indices': {'bufferView': rows, 'componentType': 5123}, 'values': {'bufferView': values}}})
        return len(self.tree['accessors']) - 1

    def primitive(self, name, m, material, extras=None):
        """`m`: {'p', 'n', 'uv' in shares, 'j', 'w', 't'} and, where there are, 'more' (four further bones, weights) and 'moves' [steps]."""
        at = {'POSITION': self.array(m['p'].astype('<f4'), 'VEC3', limits=True), 'NORMAL': self.array(unit(m['n']).astype('<f4'), 'VEC3'),
              'TEXCOORD_0': self.array((m['uv'].clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', True), 'JOINTS_0': self.array(m['j'].astype('u1'), 'VEC4')}
        w = np.column_stack([m['w'], m['more'][1]]) if 'more' in m else m['w']
        if np.abs(w.sum(1) - 1).max() > 1e-4:  # the bytes would hide it
            self.wrong.append(f'{name}: suma wag {w.sum(1).min():.4f} do {w.sum(1).max():.4f}')
        w = bytes_of(w)
        at['WEIGHTS_0'] = self.array(w[:, :4], 'VEC4', True)
        if 'more' in m:
            at['JOINTS_1'], at['WEIGHTS_1'] = self.array(m['more'][0].astype('u1'), 'VEC4'), self.array(w[:, 4:], 'VEC4', True)
        out = {'attributes': at, 'indices': self.array(m['t'].astype('<u2').reshape(-1, 1), 'SCALAR'), 'material': material}
        if 'moves' in m:
            out['targets'] = [{'POSITION': self.moved(d)} for d in m['moves']]
        return {**out, **({'extras': extras} if extras else {})}


def unit(n):
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def bytes_of(w):
    """Weights as 1/255ths that sum to 255 in every row: what the rounding leaves goes to the largest."""
    w = w / w.sum(1, keepdims=True)
    out = np.floor(w * 255 + .5).astype(int)
    out[np.arange(len(w)), w.argmax(1)] += 255 - out.sum(1)
    return out.astype('u1')


def read(array, q):
    """A primitive of the file as `Out.primitive` takes it, without the points no triangle uses."""
    at, t = q['attributes'], array(q['indices']).ravel().astype(int)
    used, t = np.unique(t, return_inverse=True)
    m = {k: array(at[a])[used].astype(float) for k, a in (('p', 'POSITION'), ('n', 'NORMAL'), ('uv', 'TEXCOORD_0'), ('j', 'JOINTS_0'), ('w', 'WEIGHTS_0'))}
    if q.get('targets'):
        m['moves'] = [array(x['POSITION'])[used].astype(float) for x in q['targets']]
    return {**m, 't': t.reshape(-1, 3)}


def joined(a, b):
    """Two meshes as one; `b` without expressions of its own stands still in `a`'s."""
    out = {k: np.concatenate([a[k], b[k]]) for k in ('p', 'n', 'uv', 'j', 'w')}
    out['t'] = np.concatenate([a['t'], b['t'] + len(a['p'])])
    if 'moves' in a:
        out['moves'] = [np.concatenate([d, np.zeros((len(b['p']), 3))]) for d in a['moves']]
    return out


def bands(m, uv):
    """The light on the lenses `m` as solid slips of the lens: its triangles cut to `GLARE`, all with the texel `uv`."""
    rows = np.column_stack([m['p'], m['n'], m['j'], m['w']])
    s = m['uv'][:, 0] + .28 * m['uv'][:, 1]
    points, tris = [], []
    for low, high in GLARE:
        for t in m['t']:
            poly = [(rows[i], s[i]) for i in t]
            for level, sign in ((low, 1), (high, -1)):
                poly = clipped(poly, level, sign)
            if len(poly) > 2:
                first = len(points)
                points += [r for r, _ in poly]
                tris += [[first, first + i, first + i + 1] for i in range(1, len(poly) - 1)]
    r = np.array(points)
    return {'p': r[:, :3], 'n': r[:, 3:6], 'uv': np.tile(uv, (len(r), 1)), 'j': r[:, 6:10].round(), 'w': r[:, 10:], 't': np.array(tris)}


def clipped(poly, level, sign):
    out = []
    for (a, sa), (b, sb) in zip(poly, poly[1:] + poly[:1]):
        da, db = sign * (sa - level), sign * (sb - level)
        if da >= 0:
            out.append((a, sa))
        if da * db < 0:
            k = da / (da - db)
            out.append((a + (b - a) * k, level))
    return out


def picture(tree, blob, material):
    """The base colour picture of a material as an array."""
    source = tree['textures'][tree['materials'][material]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    v = tree['bufferViews'][tree['images'][source]['bufferView']]
    return np.asarray(Image.open(io.BytesIO(bytes(blob[v['byteOffset']:v['byteOffset'] + v['byteLength']]))).convert('RGB'))


def written(tree, blob, array, who, sewn, stitches, layer_name, loose, joints):
    """Writes the figure's meshes, its picture and its materials into the file; the old ones fall out in `finish.compacted`. Returns the numbers for the report."""
    kind = lambda q: tree['materials'][q['material']]['name']
    old = [q for m in tree['meshes'][:2] for q in m['primitives']]
    face, mech, skin, hair, glass = (next(q for q in old if k in kind(q) and not (k == 'Body_00_SKIN' and 'targets' in q)) for k in ('Face_00_SKIN', 'Eye_Mech', 'Body_00_SKIN', 'HAIR', 'Glass'))
    size, im = atlas.SIZE, np.zeros((atlas.SIZE, atlas.SIZE, 3), np.uint8)
    meshes = {}
    for name, q, (x, y) in (('face', face, atlas.FACE), ('mech', mech, atlas.DETAIL), ('hair', hair, atlas.HAIR)):
        own, m = picture(tree, blob, q['material']), read(array, q)
        im[y:y + own.shape[0], x:x + own.shape[1]] = own
        m['uv'] = (m['uv'] * own.shape[1::-1] + (x, y)) / size
        meshes[name] = m
    m = read(array, skin)
    rooms, px = atlas.islands(m['uv'], m['t'], picture(tree, blob, skin['material']))
    m['uv'], meshes['skin'] = px / size, m
    im[atlas.TOP:], k = atlas.cloth(who, sewn, stitches)
    for (x, y, w, h), own in rooms:
        im[y:y + h, x:x + w] = own
    im[-4:, -4:] = atlas.GLARE
    meshes['mech'] = joined(meshes['mech'], bands(read(array, glass), (1 - 2 / size,) * 2))
    out = Out(tree, blob)
    blob += b'\0' * (-len(blob) % 4)
    data = atlas.webp(im)
    tree['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)})
    blob += data
    tree['images'] = [{'name': 'atlas', 'mimeType': 'image/webp', 'bufferView': len(tree['bufferViews']) - 1}]
    tree['textures'] = [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}]
    for k_ in ('extensionsUsed', 'extensionsRequired'):
        tree[k_] = sorted({*tree.get(k_, []), 'EXT_texture_webp'})
    tree['materials'] = [{'name': n, 'alphaMode': 'OPAQUE', 'doubleSided': two, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.0, 'roughnessFactor': 0.9}} for n, two in MATERIALS.values()]
    vrm = tree['extensions']['VRM']
    vrm['materialProperties'] = [{**vrm['materialProperties'][0], 'name': n, 'textureProperties': {}} for n, _ in MATERIALS.values()]
    vrm['meta']['texture'] = -1
    number = {k_: i for i, k_ in enumerate(MATERIALS)}
    tree['meshes'][0]['primitives'] = [out.primitive('Face', meshes['face'], number['skora']), out.primitive('Face', meshes['mech'], number['reszta'])]
    tree['meshes'][1]['primitives'] = [out.primitive('Body', meshes['skin'], number['skora']), out.primitive('Body', meshes['hair'], number['wlosy'])]
    layers = []
    for g, made in sewn:
        groups = {}
        for n, e in made.items():
            if len(e.t):
                groups.setdefault('gora' if g['klucz'] == 'koszula' else 'dol' if g['klucz'] == 'spodnie' else 'reszta', []).append((n, e))
        prims = [out.primitive(layer_name(g), cloth(own, loose if g['klucz'] == 'fartuch' else None, joints), number[role], {'elementy': [[n, len(e.t)] for n, e in own]}) for role, own in groups.items()]
        layers.append((layer_name(g), prims))
    return layers, {'tekseli_na_metr': round(k), 'obraz_bajty': len(data)}, out.wrong


def cloth(own, loose, joints):
    """The elements of a layer in one material as one mesh."""
    elements = [e for _, e in own]
    bones, weights = basewear.four(np.concatenate([e.w for e in elements]))
    at = np.cumsum([0] + [len(e.p) for e in elements])
    m = {'p': np.concatenate([e.p for e in elements]), 'n': np.concatenate([e.n for e in elements]), 'uv': np.concatenate([e.uv for e in elements]), 'j': bones, 'w': weights,
         't': np.concatenate([e.t + o for e, o in zip(elements, at)])}
    if loose:
        loose = {id(e): (loose[id(e)][0][e.point], loose[id(e)][1][e.point]) for e in elements if id(e) in loose}  # the charts have split the points
        rows = chains.eight(elements, loose, bones, weights, joints)
        m['j'], m['w'], m['more'] = rows['JOINTS_0'][0], rows['WEIGHTS_0'][0], (rows['JOINTS_1'][0], rows['WEIGHTS_1'][0])
    return m
