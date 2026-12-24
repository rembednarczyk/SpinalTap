"""What a dressed file looks like and whether its layers keep their order in the game's poses (ADR-0132 E3e), read back from the disk.

    python3 -I tools/blender/garments/garmentcheck.py --pozy poses.json FILE.vrm ...

`poses.json`: `tools/character-preview/src/poses` with SEKI_POZY_SIAD=1. A place of a lower layer that has a higher one straight over it at rest is
out when, in a pose, it stands ahead of that cloth and an eye can see it. Prints for each file and clip the worst frame in cm and the widest seam.
"""
import argparse
import io
import json
import os
import re
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'characters')]
import raster  # noqa: E402
from clothcheck import facing, mirrored, signed  # noqa: E402
from glb import Glb  # noqa: E402
from panels import places  # noqa: E402

BODY = 1
UNDER = .06  # metres: cloth further off than this does not lie over the place
SHOWS = .001  # metres: less than this ahead of the cloth is under the picture's outline
SKIN, SHOES, HEAD = 'skora', 'buty', 'glowa'


class Ubrany:
    """Every mesh of the file as one: points, normals, UVs, triangles, and for each triangle the layer it belongs to."""

    def __init__(self, path):
        glb = self.glb = Glb(path)
        tree = glb.json
        skins = {n['mesh']: n['skin'] for n in tree['nodes'] if 'mesh' in n}
        skin = tree['skins'][BODY]
        self.names = [tree['nodes'][j]['name'] for j in skin['joints']]
        self.binds = glb.array(skin['inverseBindMatrices']).reshape(-1, 4, 4).astype(float)
        self.layers, self.order, rows, tris, seen, at = [], {SKIN: 0, SHOES: 1, HEAD: 100}, [], [], {}, 0
        for number, mesh in enumerate(tree['meshes']):
            names = [tree['nodes'][j]['name'] for j in tree['skins'][skins.get(number, BODY)]['joints']]
            to = np.array([self.names.index(n) if n in self.names else 0 for n in names])
            for q in mesh['primitives']:
                key = q['attributes']['POSITION']
                if key not in seen:
                    a = {k: glb.array(q['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'WEIGHTS_0', 'JOINTS_0')}
                    seen[key] = at
                    at += len(a['POSITION'])
                    rows.append((a['POSITION'], a['NORMAL'], a['TEXCOORD_0'], to[a['JOINTS_0'].astype(int)], a['WEIGHTS_0']))
                t = glb.array(q['indices']).reshape(-1, 3).astype(int) + seen[key]
                tris.append(t)
                self.layers += [(self.kind(mesh['name'], tree['materials'][q['material']]['name'], number), q['material'])] * len(t)
        self.p, self.n, self.uv, self.j, self.w = (np.concatenate(x) for x in zip(*rows))
        self.t, self.material = np.concatenate(tris), np.array([m for _, m in self.layers])
        self.layer = np.array([k for k, _ in self.layers])
        self.pictures = {}

    def kind(self, mesh, material, number):
        if got := re.fullmatch(r'Ubranie_(\d+)_(.+)', mesh):
            self.order[got[2]] = int(got[1])
            return got[2]
        if mesh == 'Ubranie':
            return 'ubranie'
        if number == 0 or 'HAIR' in material or 'Glass' in material or 'Mech' in material:
            return HEAD
        return SHOES if 'Shoes' in material else SKIN if 'SKIN' in material else material

    def posed(self, bones):
        """(points, the matrices' handedness) in the engine's pose; None is the file's own."""
        if bones is None:
            return self.p, 1
        m = np.stack([b @ np.array(bones[n]).reshape(4, 4) if n in bones else np.zeros((4, 4)) for n, b in zip(self.names, self.binds)])
        h = np.column_stack([self.p, np.ones(len(self.p))])
        flip = mirrored(self, bones)
        return np.einsum('ij,ijk->ik', self.w, np.einsum('ik,ijkl->ijl', h, m[self.j]))[:, :3] * [1, 1, flip], flip

    def picture(self, m):
        if m not in self.pictures:
            tex = self.glb.json['materials'][m]['pbrMetallicRoughness'].get('baseColorTexture')
            self.pictures[m] = np.asarray(Image.open(io.BytesIO(self.glb.image(m))).convert('RGBA'), float) if tex else np.full((1, 1, 4), 200.0)
        return self.pictures[m]

    def colour(self, own):
        """The function `raster.shaded` asks for the colours of the triangles `own`."""
        def of(k, share):
            tri = own[k]
            uv = np.einsum('nk,nkc->nc', share, self.uv[self.t[tri]])
            out = np.zeros((len(k), 3))
            for m in np.unique(self.material[tri]):
                on, pic = self.material[tri] == m, self.picture(m)
                h, w = pic.shape[:2]
                out[on] = pic[(uv[on, 1] * h).astype(int) % h, (uv[on, 0] * w).astype(int) % w, :3]
            return out
        return of


def dummy(body, p):
    """A smooth head in the place of the file's: (points, triangles) of an egg round the points the head's bone holds."""
    own = np.unique(body.t[body.layer == HEAD])
    own = own[(body.w[own] * (body.j[own] == body.names.index('J_Bip_C_Head'))).sum(1) > .6]
    q = p[own]
    low, high = q.min(0), q.max(0)
    mid, half = (low + high) / 2, (high - low) / 2 * [.86, .98, .86]
    u, v = (g.ravel() for g in np.meshgrid(np.linspace(0, np.pi, 17), np.linspace(0, 2 * np.pi, 32, endpoint=False), indexing='ij'))
    from pieces import net
    return mid + half * np.column_stack([np.sin(u) * np.cos(v), np.cos(u), np.sin(u) * np.sin(v)]), net(17, 32, True)


def view(body, bones, turn, middle, half, size, own=None, head=True, tilt=0):
    """An RGB picture of the triangles `own` (all but the head by default, which a dummy stands for)."""
    p, _ = body.posed(bones)
    keep = np.flatnonzero(body.layer != HEAD) if own is None else np.flatnonzero(own)
    if own is None:  # the face's skin that is not the neck goes with the head
        of_head = (body.w * (body.j == body.names.index('J_Bip_C_Head'))).sum(1) > .5
        neck = np.flatnonzero((body.layer == HEAD) & ~of_head[body.t].all(1))
        keep = np.concatenate([keep[~of_head[body.t[keep]].all(1)], neck])
    t, n = body.t[keep], smooth(body, p, keep)
    paint = body.colour(keep)
    if head and own is None:
        q, s = dummy(body, p)
        from panels import placed
        t, count, n = np.concatenate([t, s + len(p)]), len(t), np.concatenate([n, placed(q, s)])
        p, of = np.concatenate([p, q]), paint

        def paint(k, share):
            out = np.full((len(k), 3), (196.0, 170, 152))
            on = k < count
            out[on] = of(k[on], share[on])
            return out
    return raster.shaded(p, t, n, paint, turn, middle, half, size, tilt=tilt)


def smooth(body, p, own):
    """The file's normals in the pose: made again from the triangles that meet in a place, so an opened seam would show."""
    at, t = places(body.p), body.t[own]
    n, face = np.zeros((at.max() + 1, 3)), np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for i in range(3):
        np.add.at(n, at[t[:, i]], face)
    return n[at] / (np.linalg.norm(n[at], axis=1, keepdims=True) + 1e-12)
