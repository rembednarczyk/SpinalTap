"""Seki's file as arrays and back (ADR-0132 E8s): parts by name, joints as places, everything else of the file untouched.

A part has its own points, so a step may move, cut or replace one part without knowing the others.
Metres in the file's axes: y up, the front at -z, her left hand at -x.
"""
import copy
import io
import os
import sys
from dataclasses import dataclass, field

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial.transform import Rotation

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.dirname(HERE), os.path.join(HERE, '..', '..', 'garments')]

import glb  # noqa: E402

FACE, BODY, HAIR = 'Face.baked', 'Body.baked', 'Hair001.baked'


@dataclass
class Part:
    p: np.ndarray
    n: np.ndarray
    uv: np.ndarray
    j: np.ndarray
    w: np.ndarray
    t: np.ndarray
    image: Image.Image | None = None
    name: str = ''
    mesh: str = BODY
    alpha: str = 'OPAQUE'
    two: bool = False
    targets: list = field(default_factory=list)
    extras: dict = field(default_factory=dict)
    shade: Image.Image | None = None  # its shade map (`bodylines.py`), for the sheet shading

    def compact(self):
        """The same part without points no triangle uses."""
        used, t = np.unique(self.t, return_inverse=True)
        for k in ('p', 'n', 'uv', 'j', 'w'):
            setattr(self, k, getattr(self, k)[used])
        self.targets = [d[used] for d in self.targets]
        self.t = t.reshape(-1, 3)
        return self


def png(image):
    out = io.BytesIO()
    image.save(out, 'PNG', optimize=True)
    return out.getvalue()


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def normals(p, t, weld=1e-5):
    """Smooth normals; points in one place share theirs, so a seam of the picture is not a seam of the light."""
    _, own = np.unique(np.round(p / weld).astype(np.int64), axis=0, return_inverse=True)
    own = own.ravel()
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    total = np.zeros((own.max() + 1, 3))
    for k in range(3):
        np.add.at(total, own[t[:, k]], face)
    return unit(total)[own]


def pieces(part):
    """The number of the loose piece each triangle belongs to."""
    _, own = np.unique(np.round(part.p / 2e-5).astype(np.int64), axis=0, return_inverse=True)
    e = own.ravel()[part.t]
    n = e.max() + 1
    _, label = connected_components(coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), (n, n)), False)
    return label[e[:, 0]]


def without_small(part, over, least):
    """Takes away the loose pieces that lie wholly over a height and have at most `least` triangles."""
    k = pieces(part)
    count = np.bincount(k)
    low = np.full(len(count), np.inf)
    np.minimum.at(low, k, part.p[part.t][:, :, 1].min(1))
    part.t = part.t[(count[k] > least) | (low[k] < over)]
    part.compact()


class Figure:
    def __init__(self, path):
        g = glb.Glb(path)
        tree = self.tree = g.json
        self.up = {c: i for i, node in enumerate(tree['nodes']) for c in node.get('children', [])}
        self.names = [node.get('name', '') for node in tree['nodes']]
        self.joints = tree['skins'][0]['joints']
        self.at = np.array([self._place(i) for i in range(len(self.names))])  # every node's place at rest; nothing is turned
        self.parts = {}
        self.unseen = []  # parts the file carries in a mesh of their own no node uses: the game does not draw them yet
        self.plain = None  # the whole body's net before the layer's borders are cut into it
        for node in tree['nodes']:
            if 'mesh' not in node:
                continue
            assert tree['skins'][node['skin']]['joints'] == self.joints
            mesh = tree['meshes'][node['mesh']]
            for q in mesh['primitives']:
                m, a = tree['materials'][q['material']], q['attributes']
                rows = [g.array(a[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')]
                p, n, uv, j, w = (r.astype(int if k == 3 else float) for k, r in enumerate(rows))
                self.parts[m['name']] = Part(p, n, uv, j, w, g.array(q['indices']).reshape(-1, 3).astype(int), Image.open(io.BytesIO(g.image(q['material']))).convert('RGBA'),
                                             m['name'], mesh['name'], m.get('alphaMode', 'OPAQUE'), m.get('doubleSided', False), [g.array(d['POSITION']).astype(float) for d in q.get('targets', [])]).compact()

    def _place(self, i):
        p = np.zeros(3)
        while i is not None:
            p, i = p + np.array(self.tree['nodes'][i].get('translation', [0, 0, 0]), float), self.up.get(i)
        return p

    def part(self, key):
        """The part whose material's name holds `key`."""
        return next(p for name, p in self.parts.items() if key in name)

    def bone(self, name):
        """A joint's number in the skin, by the end of its name."""
        return next(k for k, i in enumerate(self.joints) if self.names[i].endswith(name))

    def where(self, name):
        return self.at[self.joints[self.bone(name)]]

    def spot(self, name, bone, at, along, out_):
        """An empty node of its own under a bone: a place the game hangs something on, its up `along` and its depth `out_`."""
        y = unit(np.asarray(along, float))
        z = unit(out_ - y * np.dot(out_, y))
        i, above = len(self.names), self.joints[self.bone(bone)]
        self.tree['nodes'].append({'name': name, 'rotation': [float(v) for v in Rotation.from_matrix(np.stack([np.cross(y, z), y, z], 1)).as_quat()]})
        self.tree['nodes'][above].setdefault('children', []).append(i)
        self.names.append(name)
        self.up[i] = above
        self.at = np.concatenate([self.at, [at]])

    def save(self, path):
        tree = copy.deepcopy(self.tree)
        out = glb.Writer({k: v for k, v in tree.items() if k not in ('meshes', 'accessors', 'bufferViews', 'images', 'textures', 'materials', 'buffers')})
        for i, node in enumerate(out.json['nodes']):
            above = self.up.get(i)
            node['translation'] = [float(v) for v in self.at[i] - (self.at[above] if above is not None else 0)]
        for skin in out.json['skins']:
            back = np.tile(np.eye(4, dtype=np.float32), (len(self.joints), 1, 1))
            back[:, 3, :3] = -self.at[self.joints]
            skin['inverseBindMatrices'] = out.array(back.reshape(-1, 16), 'MAT4')
        out.json['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]
        old = [m['name'] for m in tree['meshes']]
        old += [name for name in dict.fromkeys(q.mesh for q in self.unseen)]
        meshes, pictures, numbers = {name: [] for name in old}, {}, {}
        for part in [*self.parts.values(), *self.unseen]:
            key = id(part.image)
            if key not in pictures:
                pictures[key] = out.texture(part.name, png(part.image if part.alpha != 'OPAQUE' else part.image.convert('RGB')))
            if part.name not in numbers:
                shade = None if part.shade is None else out.texture(f'{part.name}_cien', png(part.shade.convert('RGB')))
                numbers[part.name] = out.material(part.name, pictures[key], shade, part.alpha, part.two)
            q = {'attributes': {'POSITION': out.array(part.p.astype('<f4'), 'VEC3'), 'NORMAL': out.array(unit(part.n).astype('<f4'), 'VEC3'), 'TEXCOORD_0': out.array(part.uv.astype('<f4'), 'VEC2'),
                                'JOINTS_0': out.array(part.j.astype('<u2'), 'VEC4'), 'WEIGHTS_0': out.array((part.w / part.w.sum(1, keepdims=True)).astype('<f4'), 'VEC4')},
                 'indices': out.array(part.t.ravel().astype('<u4'), 'SCALAR'), 'material': numbers[part.name]}
            if part.targets:
                q['targets'] = [{'POSITION': out.array(d.astype('<f4'), 'VEC3')} for d in part.targets]
                q['extras'] = {'targetNames': self.expressions}
            if part.extras:
                q['extras'] = {**q.get('extras', {}), **part.extras}
            meshes[part.mesh].append(q)
        out.json['meshes'] = [{'name': name, 'primitives': meshes[name]} for name in old]
        vrm = out.json['extensions']['VRM']
        vrm['materialProperties'] = [{**vrm['materialProperties'][0], 'name': m['name'], 'textureProperties': {}} for m in out.json['materials']]
        vrm['meta']['texture'] = -1
        data = out.bytes()
        with open(path, 'wb') as fh:
            fh.write(data)
        return len(data)

    @property
    def expressions(self):
        return next(q['extras']['targetNames'] for m in self.tree['meshes'] for q in m['primitives'] if q.get('extras', {}).get('targetNames'))

    def triangles(self):
        return {name: len(p.t) for name, p in self.parts.items()}
