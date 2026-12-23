"""People for the crowd trial (T0, `?tlum=`): two CC0 bodies cut to four levels of detail, one file for the game.

    python3 tools/crowd_trial.py

In: `packages/app/public/models/base-female.vrm` and `ganger.vrm` (Base_Female and Base_Male of VRoid Project, CC0),
and the people's points on the Rynek, `tools/crowd_trial_places.json`.
Out: `packages/app/public/crowd-trial/crowd-trial.bin`, read by `packages/engine/src/renderer/trial/library.ts` only
with the parameter in the address. The trial asks what a telephone can draw, not how the people look: they stand in for
the generator's (ADR-0132), at its budgets (10, 4, 1.2 and 0.4 thousand triangles) and 48 bytes a vertex.

What it does to each body: the brows, the eye lines and the irises are painted into the face's and the eyes' textures
(nothing transparent is left); the skin under the clothes goes; the joints are folded into 24 bones (60 on L0, with the
fingers); every level is simplified from the full mesh (`tools/mesh-tools`, meshoptimizer), normals and UVs kept; the
clothes and the hair go grey, so the colour of each person's vertices dyes them.

File: `TLUM`, u32 length of the JSON, the JSON (padded to 4), then the blocks it points at. A vertex: position 3f, normal
3f, uv 2f, colour 4 bytes (the slot of the dye in the alpha), bones 4 u16, weights 4 bytes.
"""
import io
import json
import os
import struct

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

from city_qem import qem_simplify_attributes

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..', 'packages', 'app', 'public')
OUT = os.path.join(APP, 'crowd-trial', 'crowd-trial.bin')

BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'clavicleL', 'upperL', 'foreL', 'handL', 'thighL', 'shinL', 'footL',
         'clavicleR', 'upperR', 'foreR', 'handR', 'thighR', 'shinR', 'footR', 'skirtFront', 'skirtBack', 'hair', 'bag', 'prop']
FINGERS = [f'{f}{k}{s}' for s in 'LR' for f in ('thumb', 'index', 'middle', 'ring', 'little') for k in range(3)]
BONES_L0 = BONES + FINGERS + ['eyeL', 'eyeR', 'jaw', 'toeL', 'toeR', 'bust']
LEVELS = [10_000, 4_000, 1_200, 400]
HALF = 1024

# The dyes: 0 as painted, 1 skin, 2 hair, 3 top, 4 bottom, 5 shoes. By the material's name: slot, box in the half of the atlas.
PARTS = {
    'Body_00_SKIN': (1, (0, 0, 512, 512)),
    'Tops_01': (3, (512, 0, 512, 512)),
    'Face_00_SKIN': (1, (0, 512, 512, 512)),
    'HairBack': (2, (512, 512, 256, 256)),
    'Bottoms_01': (4, (768, 512, 256, 256)),
    'Shoes_01': (5, (512, 768, 256, 256)),
    'EyeWhite': (0, (768, 768, 128, 128)),
    'FaceMouth': (0, (896, 768, 128, 128)),
    'Tie_01': (3, (768, 896, 128, 128)),
}
# Painted onto the surface under them, in this order.
DECALS = [('EyeIris', 'EyeWhite'), ('EyeHighlight', 'EyeWhite'), ('FaceEyeline', 'Face_00_SKIN'), ('FaceBrow', 'Face_00_SKIN')]
TYPES = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}


class Vrm:
    """The parts of a VRM 0 file this tool reads, in Babylon's axes: left-handed, facing +Z, the left hand at -X."""

    def __init__(self, path):
        raw = open(path, 'rb').read()
        n = struct.unpack('<I', raw[12:16])[0]
        self.json = json.loads(raw[20:20 + n])
        self.bin = raw[28 + n:]
        nodes = self.json['nodes']
        self.parent = {c: i for i, x in enumerate(nodes) for c in x.get('children', [])}
        self.humanoid = {b['bone']: b['node'] for b in self.json['extensions']['VRM']['humanoid']['humanBones']}

    def accessor(self, i):
        a = self.json['accessors'][i]
        v = self.json['bufferViews'][a['bufferView']]
        k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(self.bin, TYPES[a['componentType']], a['count'] * k, off).reshape(-1, k)

    def joint(self, bone):
        p, i = np.zeros(3), self.humanoid[bone]
        while i is not None:
            p, i = p + self.json['nodes'][i].get('translation', [0, 0, 0]), self.parent.get(i)
        return p * [1, 1, -1]

    def image(self, material):
        i = self.json['materials'][material]['pbrMetallicRoughness']['baseColorTexture']['index']
        v = self.json['bufferViews'][self.json['images'][self.json['textures'][i]['source']]['bufferView']]
        o = v.get('byteOffset', 0)
        return Image.open(io.BytesIO(self.bin[o:o + v['byteLength']])).convert('RGBA')

    def parts(self):
        """Each material's triangles: positions, normals, uv [T,3,k], joints and weights [T,3,4]; one entry per name."""
        out = {}
        for mesh, skin in ((0, 0), (1, 1)):
            for p in self.json['meshes'][mesh]['primitives']:
                a, I = p['attributes'], self.accessor(p['indices']).reshape(-1, 3).astype(np.int64)
                flip = np.array([1, 1, -1], np.float64)
                soup = [self.accessor(a['POSITION'])[I] * flip, self.accessor(a['NORMAL'])[I] * flip, self.accessor(a['TEXCOORD_0'])[I].astype(np.float64)]
                joints = np.array(self.json['skins'][skin]['joints'])[self.accessor(a['JOINTS_0'])[I]]
                soup += [joints, self.accessor(a['WEIGHTS_0'])[I].astype(np.float64)]
                name = self.json['materials'][p['material']]['name']
                old = out.get(name)
                out[name] = (p['material'], [np.concatenate([x, y]) for x, y in zip(old[1], soup)] if old else soup)
        return out

    def bone_of(self, names):
        """Each node's bone of `names`: its own, or its nearest ancestor's that has one."""
        idx = {b: i for i, b in enumerate(names)}
        own = {'hips': 'pelvis', 'spine': 'spine', 'chest': 'chest', 'upperChest': 'chest', 'neck': 'neck', 'head': 'head', 'jaw': 'jaw'}
        for side, s in (('left', 'L'), ('right', 'R')):
            own.update({f'{side}Shoulder': f'clavicle{s}', f'{side}UpperArm': f'upper{s}', f'{side}LowerArm': f'fore{s}', f'{side}Hand': f'hand{s}',
                        f'{side}UpperLeg': f'thigh{s}', f'{side}LowerLeg': f'shin{s}', f'{side}Foot': f'foot{s}', f'{side}Toes': f'toe{s}', f'{side}Eye': f'eye{s}'})
            for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Little'):
                for k, seg in enumerate(('Proximal', 'Intermediate', 'Distal')):
                    own[f'{side}{f}{seg}'] = f'{f.lower()}{k}{s}'
        at = {self.humanoid[h]: idx[b] for h, b in own.items() if h in self.humanoid and b in idx}
        for i, node in enumerate(self.json['nodes']):
            if 'Skirt' in node.get('name', ''):
                at[i] = idx['skirtBack' if 'Back' in node['name'] else 'skirtFront']
        out = np.zeros(len(self.json['nodes']), np.int64)
        for i in range(len(out)):
            j = i
            while j is not None and j not in at:
                j = self.parent.get(j)
            out[i] = at.get(j, 0)
        return out


def samples(P, U, step):
    """Points on the triangles `P`, about `step` m apart, with their uv."""
    e = np.linalg.norm(P - np.roll(P, 1, 1), axis=2).max(1)
    pts, uvs = [], []
    for k in range(len(P)):
        n = int(np.clip(np.ceil(e[k] / step), 1, 200))
        i, j = np.meshgrid(np.arange(n + 1), np.arange(n + 1))
        keep = i + j <= n
        b = np.stack([i[keep], j[keep], n - i[keep] - j[keep]], 1) / n
        pts.append(b @ P[k])
        uvs.append(b @ U[k])
    return np.concatenate(pts), np.concatenate(uvs)


def texel(uv, img):
    h, w = img.shape[:2]
    return (np.floor(uv[:, 1] % 1 * h).astype(int) % h, np.floor(uv[:, 0] % 1 * w).astype(int) % w)


def paint_decals(vrm, parts, images):
    """The decals' texels onto the nearest texel of the surface under them, alpha over."""
    for decal, under in DECALS:
        for name, (material, soup) in parts.items():
            if decal not in name:
                continue
            base = next(n for n in parts if under in n)
            tint = np.array(vrm.json['materials'][material]['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1]))
            src = np.asarray(vrm.image(material), np.float64) / 255
            src = src * np.append(np.power(tint[:3], 1 / 2.2), tint[3])
            pts, uv = samples(soup[0], soup[2], 0.00012)
            at, on = samples(parts[base][1][0], parts[base][1][2], 0.0002 if 'Eye' in under else 0.0004)
            # The iris floats a centimetre before the hollow of the eye: straight back onto it, not to its rim, the nearest.
            flat = [1, 1, 0.02 if 'Eye' in under else 1]
            near = on[cKDTree(at * flat).query(pts * flat)[1]]
            col = src[texel(uv, src)]
            col = col[order := np.argsort(col[:, 3])]
            row, column = texel(near[order], images[base])
            a = col[:, 3:]
            images[base][row, column, :3] = images[base][row, column, :3] * (1 - a) + col[:, :3] * a


def drop_hidden(parts):
    """The skin and the clothes' insides under cloth: gone when every corner has cloth within 25 mm outside it."""
    cloth = [n for n in parts if 'CLOTH' in n]
    pts = np.concatenate([samples(parts[n][1][0], parts[n][1][2], 0.006)[0] for n in cloth])
    tree = cKDTree(pts)
    for name, (material, soup) in parts.items():
        if 'Body_00_SKIN' not in name:
            continue
        P, N = soup[0].reshape(-1, 3), soup[1].reshape(-1, 3)
        d, i = tree.query(P + N * 0.006)
        out = ((pts[i] - P) * N).sum(1)
        hidden = ((d < 0.022) & (out > -0.002)).reshape(-1, 3).all(1)
        parts[name] = (material, [x[~hidden] for x in soup])


def grey(img, target=0.72):
    lum = img[..., :3] @ [0.3, 0.59, 0.11]
    solid = lum[img[..., 3] > 0.5]
    img[..., :3] = np.clip(lum * target / max(solid.mean(), 0.05), 0.12, 1)[..., None]


def body_of(path, half):
    """One body: its soup over all the parts with uv in the atlas, its half of the atlas, its joints."""
    vrm = Vrm(path)
    parts = vrm.parts()
    images = {n: np.asarray(vrm.image(m), np.float64).copy() / 255 for n, (m, _) in parts.items() if any(k in n for k in PARTS)}
    paint_decals(vrm, parts, images)
    drop_hidden(parts)
    atlas = Image.new('RGB', (HALF, HALF))
    soups = []
    for name, (_, soup) in parts.items():
        key = next((k for k in PARTS if k in name), None)
        if key is None:
            continue
        slot, (x, y, w, h) = PARTS[key]
        if slot >= 2:
            grey(images[name])
        atlas.paste(Image.fromarray((images[name][..., :3] * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS), (x, y))
        uv = np.clip(soup[2], 0.004, 0.996) * [w, h] + [x, y]
        uv = (uv + [half * HALF, 0]) / [2 * HALF, HALF]
        soups.append([soup[0], soup[1], uv, soup[3], soup[4], np.full(soup[0].shape[:2], slot)])
    joints = {k: [round(float(v), 4) for v in vrm.joint(k)] for k in vrm.humanoid}
    return vrm, [np.concatenate(x) for x in zip(*soups)], atlas, joints


def level_of(vrm, soup, target, names, influences):
    """The soup down to `target` triangles, indexed, as vertices of 48 bytes."""
    P, N, U, J, W, slot = soup
    corner = np.arange(P.shape[0] * 3, dtype=np.float64).reshape(-1, 3, 1)
    A = np.concatenate([N, U, slot[..., None]], 2)
    # The corner's number would keep corners apart: it is found again by position and attributes.
    Q, B = qem_simplify_attributes(P, A, target, [0.012, 0.012, 0.012, 0.05, 0.05, 0.0], error=0.2, flags=() if target > 2000 else ('Permissive',))
    if len(Q) > target * 1.1:
        Q, B = qem_simplify_attributes(P, A, target, [0.0] * 6, error=1, sloppy=True)
    tree = cKDTree(np.concatenate([P.reshape(-1, 3) * 10, N.reshape(-1, 3) * 0.05, U.reshape(-1, 2)], 1))
    q, b = Q.reshape(-1, 3), B.reshape(-1, 6)
    src = corner.reshape(-1)[tree.query(np.concatenate([q * 10, b[:, :3] * 0.05, b[:, 3:5]], 1))[1]].astype(int)
    keep, index = np.unique(np.round(np.concatenate([q, b], 1), 5), axis=0, return_inverse=True)
    first = np.zeros(len(keep), int)
    first[index.reshape(-1)] = np.arange(len(q))
    bones = vrm.bone_of(names)[J.reshape(-1, 4)[src]][first]
    weights = W.reshape(-1, 4)[src][first]
    v = np.zeros(len(keep), np.dtype([('p', '<f4', 3), ('n', '<f4', 3), ('uv', '<f4', 2), ('c', 'u1', 4), ('b', '<u2', 4), ('w', 'u1', 4)]))
    n = b[first, :3]
    v['p'], v['n'], v['uv'] = q[first], n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9), b[first, 3:5]
    v['c'] = 255
    v['c'][:, 3] = b[first, 5]
    for k in range(len(keep)):
        merged = {}
        for bone, w in zip(bones[k], weights[k]):
            merged[bone] = merged.get(bone, 0) + w
        top = sorted(merged.items(), key=lambda t: -t[1])[:influences]
        total = sum(w for _, w in top) or 1
        bytes_ = [round(255 * w / total) for _, w in top]
        bytes_[0] += 255 - sum(bytes_)
        for i, (bone, _) in enumerate(top):
            v['b'][k, i], v['w'][k, i] = bone, bytes_[i]
    return v, index.reshape(-1).astype('<u2')


def main():
    blocks, at = [], 0

    def block(data):
        nonlocal at
        data = data + b'\0' * (-len(data) % 4)
        blocks.append(data)
        at += len(data)
        return at - len(data)

    atlas = Image.new('RGB', (2 * HALF, HALF))
    head = {'bones': [len(BONES_L0), len(BONES)], 'bodies': []}
    for half, name in enumerate(('base-female', 'ganger')):
        vrm, soup, img, joints = body_of(os.path.join(APP, 'models', f'{name}.vrm'), half)
        atlas.paste(img, (half * HALF, 0))
        levels = []
        for k, target in enumerate(LEVELS):
            v, i = level_of(vrm, soup, target, BONES_L0 if k == 0 else BONES, 4 if k < 2 else 2)
            levels.append({'vertices': [block(v.tobytes()), len(v)], 'indices': [block(i.tobytes()), len(i)]})
            print(f'{name} L{k}: {len(i) // 3} trójkątów, {len(v)} wierzchołków z {len(soup[0])}')
        head['bodies'].append({'name': name, 'joints': joints, 'levels': levels})
    png = io.BytesIO()
    atlas.save(png, 'WEBP', quality=88)
    head['atlas'] = {'at': block(png.getvalue()), 'bytes': len(png.getvalue()), 'type': 'image/webp', 'width': 2 * HALF, 'height': HALF}
    head['places'] = json.load(open(os.path.join(HERE, 'crowd_trial_places.json'), encoding='utf8'))
    text = json.dumps(head, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'wb') as f:
        f.write(b'TLUM' + struct.pack('<I', len(text)) + text + b''.join(blocks))
    print(f'{OUT}: {os.path.getsize(OUT)} B, atlas {len(png.getvalue())} B')


if __name__ == '__main__':
    main()
