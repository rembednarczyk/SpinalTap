"""How the soft tissue of built figures moves in the engine's own clips (ADR-0132 E3d), in numbers.

    SEKI_POZY="a.vrm,b.vrm" SEKI_POZY_PLACHTA=1 SEKI_POZY_SKOK=1 [SEKI_POZY_KLATEK=60] SEKI_POZY_OUT=poses.json \\
        pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts
    python3 -I tools/blender/characters/tkankicheck.py poses30.json [poses60.json]

For each file and clip: the farthest any point of the skin or the clothes is from where it would be with the tissue still (mm), the farthest a point of the skin comes
out before the cloth over it more than with the tissue still (mm), and how much farther or nearer a point goes at 30 pictures a second than at 60 (mm).
"""
import json
import os
import sys

import numpy as np
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from bodymeasure import BODY  # noqa: E402
from glb import Glb  # noqa: E402

NEAR = .05  # metres: cloth further than this from a point of the skin does not cover it


class Figura:
    def __init__(self, path):
        glb = Glb(path)
        self.tissue = {b['bone'] for b in glb.json.get('extras', {}).get('tissue', {}).get('bones', [])}
        skin = glb.json['skins'][BODY]
        self.names = [glb.json['nodes'][j]['name'] for j in skin['joints']]
        self.binds = glb.array(skin['inverseBindMatrices']).reshape(-1, 4, 4).astype(float)
        self.parent = {c: i for i, n in enumerate(glb.json['nodes']) for c in n.get('children', ())}
        self.nodes, self.joints = glb.json['nodes'], skin['joints']
        own = [i for i, n in enumerate(self.names) if n in self.tissue]
        self.p, self.j, self.w, self.t, self.cloth = [], [], [], [], []
        at, seen = 0, {}
        for n in glb.json['nodes']:
            if n.get('skin') != BODY:
                continue
            for q in glb.json['meshes'][n['mesh']]['primitives']:
                a = q['attributes']
                key = a['POSITION']
                if key not in seen:
                    p = glb.array(a['POSITION']).astype(float)
                    seen[key] = at
                    at += len(p)
                    self.p.append(p)
                    self.j.append(glb.array(a['JOINTS_0']).astype(int))
                    self.w.append(glb.array(a['WEIGHTS_0']).astype(float))
                    self.cloth.append(np.full(len(p), 'SKIN' not in glb.json['materials'][q['material']]['name']))
                self.t.append(glb.array(q['indices']).reshape(-1, 3).astype(int) + seen[key])
        self.p, self.j, self.w, self.t, self.cloth = (np.concatenate(x) for x in (self.p, self.j, self.w, self.t, self.cloth))
        share = (np.isin(self.j, own) * self.w).sum(1)
        used = np.zeros(len(self.p), bool)
        used[self.t] = True
        near = used & (share > 1e-3)
        self.skin = np.flatnonzero(near & ~self.cloth)
        self.cover = self.t[self.cloth[self.t].all(1) & (share[self.t] > 0).any(1)]
        self.moved = np.flatnonzero(near)

    def put(self, pose, still):
        """The points in a pose; `still`: each bone of the tissue as its parent holds it."""
        m = np.empty((len(self.names), 4, 4))
        by = {n: np.array(v).reshape(4, 4) for n, v in pose.items()}
        for i, n in enumerate(self.names):
            m[i] = by[n] if n in by else np.eye(4)
            if still and n in self.tissue:
                a = np.eye(4)
                a[3, :3] = self.nodes[self.joints[i]]['translation']
                m[i] = a @ by[self.nodes[self.parent[self.joints[i]]]['name']]
        full = self.binds @ m
        one = np.column_stack([self.p, np.ones(len(self.p))])
        out = np.zeros((len(self.p), 3))
        for k in range(4):
            out += self.w[:, k:k + 1] * np.einsum('ni,nij->nj', one, full[self.j[:, k]])[:, :3]
        return out

    def out(self, p):
        """How far (m) each point of the moving skin is before the nearest cloth over it; less than nought under it."""
        a, b, c = (p[self.cover[:, k]] for k in range(3))
        n = np.cross(b - a, c - a)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        tree = cKDTree((a + b + c) / 3)
        q = p[self.skin]
        far, near = tree.query(q)
        rows = ((q - ((a + b + c) / 3)[near]) * n[near]).sum(1)
        return np.where(far < NEAR, rows, -NEAR)


def main(argv):
    runs = [json.load(open(p, encoding='utf-8')) for p in argv]
    print(f"{'ciało':18}{'ruch':16}{'najdalej mm':>12}{'skóra przed ubranie mm':>24}{'30 a 60 mm':>12}")
    for path, clips in runs[0].items():
        fig = Figura(path)
        if not fig.tissue:
            print(f'{os.path.basename(path)[:-4]:18}bez kości tkanek')
            continue
        side = np.sign(np.median(fig.out(fig.p))) if len(fig.skin) and len(fig.cover) else 1  # the engine mirrors the file, so the cloth's faces may look inwards
        for name, poses in clips.items():
            most, bare, apart = 0.0, 0.0, 0.0
            for i, pose in enumerate(poses):
                p, q = fig.put(pose, False), fig.put(pose, True)
                most = max(most, float(np.linalg.norm(p - q, axis=1)[fig.moved].max()))
                if i % 2 == 0 and len(fig.skin):
                    now, then = -side * fig.out(p), -side * fig.out(q)
                    bare = max(bare, float((np.maximum(now, 0) - np.maximum(then, 0)).max()))
                if len(runs) > 1:
                    other = runs[1][path][name][i]  # the clips themselves ease a little otherwise, so only the tissue's own way is compared
                    apart = max(apart, float(np.abs(np.linalg.norm(p - q, axis=1) - np.linalg.norm(fig.put(other, False) - fig.put(other, True), axis=1))[fig.moved].max()))
            print(f'{os.path.basename(path)[:-4]:18}{name:16}{most * 1000:12.1f}{bare * 1000:24.1f}{apart * 1000:12.1f}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
