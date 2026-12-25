"""Skin against cloth and against itself in a finished file (ADR-0132 E3c), at rest and in the game's own poses.

    python3 -I tools/blender/characters/clothcheck.py --pozy poses.json FILE.vrm ...

`poses.json` comes from `tools/character-preview/src/poses/poses.run.ts`: the matrices the engine gives the file's bones in standing,
walking and running. A point of the skin (or the middle of a triangle) under cloth at rest is out when, in a pose, it is ahead of every garment over it;
the garment is looked for among the triangles next to the point at rest, so an arm swung into the shirt is not the shirt's fault.
Only a point a ray leaves the body from counts: the skin folded away in the armpit of a hanging arm shows to nobody.
"""
import argparse
import json
import os
import sys

import numpy as np
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from bodymeasure import BODY  # noqa: E402
from glb import Glb  # noqa: E402

UNDER = .10  # metres: a garment further off the skin than this does not cover it
SHOWS = .001  # metres: skin less than this over the cloth is under the picture's outline
SQUARE = .8  # the least share of the way to the cloth that is straight up from it
WAYS = 64
FOREARM = ('LowerArm', 'Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little')
REACH = .30  # metres over the shirt's hem and under it in which the trousers may come through
SLIVER = .006  # metres: a triangle lower than this has no side to speak of, and no fold is read off it
PLACES = ('biust', 'przod', 'tyl')  # where a T-shirt used to crumple: under the bust, the hem's front, the middle of its back
UNDER_BUST, OVER_HIP, MIDDLE = .15, .10, .10  # metres of those places: under the bust, over the hip's joint, each side of the back's middle
NEAR, PATCH = 32, 14  # triangles of a garment looked at for a point at rest, and kept over it for the poses


class Ciuch:
    """A file's body: points, normals, weights, and the triangles of the skin and of each garment."""

    def __init__(self, path):
        glb = Glb(path)
        skin = glb.json['skins'][BODY]
        self.names = [glb.json['nodes'][j]['name'] for j in skin['joints']]
        self.binds = glb.array(skin['inverseBindMatrices']).reshape(-1, 4, 4).astype(float)
        self.tris, at = {}, None
        for q in glb.json['meshes'][BODY]['primitives']:
            name = glb.json['materials'][q['material']]['name']
            kind = next((k for k in ('SKIN', 'Tops', 'Bottoms', 'Shoes') if k in name), None)
            if kind:
                at = at or q['attributes']
                assert q['attributes'] == at
                t = glb.array(q['indices']).reshape(-1, 3).astype(int)
                self.tris[kind] = np.concatenate([self.tris[kind], t]) if kind in self.tris else t
        self.p, self.n = (glb.array(at[k]).astype(float) for k in ('POSITION', 'NORMAL'))
        self.j, self.w = glb.array(at['JOINTS_0']).astype(int), glb.array(at['WEIGHTS_0']).astype(float)
        self.cover()

    def spots(self, x):
        """The values x of the points at the places looked at: every point of the skin and the middle of each of its triangles."""
        t = self.tris['SKIN']
        return np.concatenate([x[np.unique(t)], x[t].mean(1)])

    def cover(self):
        """{garment: (numbers of the skin's places under it, their nearest triangles)}."""
        skin, n = self.spots(self.p), self.spots(self.n)
        self.under = {}
        for kind, t in self.tris.items():
            if kind == 'SKIN':
                continue
            x = self.p[t]
            tree = cKDTree(x.mean(1))
            near, away = tree.query(skin, k=min(NEAR, len(t)))[1], np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0])
            near, same = facing(near, away, n)  # not the other leg's trousers, nor the sleeve across the armpit
            off, square = signed(skin, x[near])
            # the patch of cloth straight over the point, and not another panel beside it (the vest by the sleeve)
            over = skin + n * np.abs(off)[:, None]
            near, _ = facing(tree.query(over, k=min(PATCH, len(t)))[1], away, n)
            neck = [i for i, n in enumerate(self.names) if n in ('J_Bip_C_Neck', 'J_Bip_C_Head')]
            throat = self.spots((np.isin(self.j, neck) * self.w).sum(1)) > .5  # it leans over the collar's open front, in the template too
            again, _ = signed(skin, x[near])
            inside = ~throat & (off <= .0005) & (again <= .0005) & (off > -UNDER) & square & same.any(1)
            self.under[kind] = np.flatnonzero(inside), near[inside]

    def posed(self, bones):
        """The points under the engine's matrices (row vectors, metres, y up)."""
        m = np.stack([b @ np.array(bones[n]).reshape(4, 4) if n in bones else np.zeros((4, 4)) for n, b in zip(self.names, self.binds)])
        h = np.column_stack([self.p, np.ones(len(self.p))])
        return np.einsum('ij,ijk->ik', self.w, np.einsum('ik,ijkl->ijl', h, m[self.j]))[:, :3]

    def out(self, p, flip=1):
        """How far (m) each covered place of the skin (`spots`) stands ahead of all the cloth over it: (places, metres)."""
        q = self.spots(p)
        best = np.full(len(q), np.inf)
        for kind, (own, near) in self.under.items():
            off, square = signed(q[own], p[self.tris[kind]][near], flip)
            best[own] = np.minimum(best[own], np.where(square, off, 0))  # past the hem is not through the cloth
        own = np.flatnonzero(np.isfinite(best))
        return own, best[own]


def arm_inside(body, frames):
    """(cm deep, frame) of the forearm's and the hand's skin inside the cloth of the trunk and the legs, its worst over the frames:
    the way back to the nearest cloth. `worst` leaves this out: there the cloth is not at fault, the arm swings through the body."""
    arms, whole = (np.isin(body.j, [i for i, n in enumerate(body.names) if any(k in n for k in own)]) for own in (FOREARM, FOREARM + ('UpperArm', 'Shoulder')))
    skin = np.unique(body.tris['SKIN'])
    skin = skin[(arms * body.w).sum(1)[skin] > .9]
    cloth = np.concatenate([body.tris[k] for k in ('Tops', 'Bottoms')])
    cloth = cloth[((whole * body.w).sum(1)[cloth] < .1).all(1)]
    best = 0.0, None
    for i, bones in enumerate(frames):
        p = body.posed(bones)
        x = p[cloth]
        near = cKDTree(x.mean(1)).query(p[skin], k=min(NEAR, len(x)))[1]
        off, square = signed(p[skin], x[near], mirrored(body, bones))
        best = max(best, (float(np.where(square, -off, 0).max() * 100), i), key=lambda b: b[0])
    return best


def pierced(p, edges, t):
    """Where the edges (pairs of points) go through the triangles t: (edge, how far along it, triangle, the shares of its corners)."""
    a, e1, e2 = p[t[:, 0]], p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    o, d = p[edges[:, 0]], p[edges[:, 1]] - p[edges[:, 0]]
    n = np.cross(e1, e2)
    s = o[:, None] - a
    side = np.cross(s, d[:, None])
    with np.errstate(divide='ignore', invalid='ignore'):
        f = -1 / (d @ n.T)
        along = (s * n).sum(-1) * f
        u, v = (side * e2).sum(-1) * f, -(side * e1).sum(-1) * f
        i, k = np.nonzero((along >= 0) & (along <= 1) & (u >= 0) & (v >= 0) & (u + v <= 1))
    u, v = u[i, k], v[i, k]
    return i, along[i, k], k, np.column_stack([1 - u - v, u, v])


def trousers_out(body, frames):
    """(cm over the hem, frame, the place at rest) where the trousers come through the shirt, highest in the frames: from there down to the
    hem they show ahead of it. A lifted thigh brings them up from under the hem, so all of their upper part is asked, not only what the shirt covers at rest."""
    arms = np.isin(body.j, [i for i, n in enumerate(body.names) if any(k in n for k in FOREARM + ('UpperArm', 'Shoulder'))])
    shirt, legs = body.tris['Tops'], body.tris['Bottoms']
    shirt = shirt[((arms * body.w).sum(1)[shirt] < .1).all(1)]
    y = body.p[:, 1]
    hem = y[shirt].min()
    shirt, legs = shirt[y[shirt].min(1) < hem + REACH], legs[y[legs].max(1) > hem - REACH]
    rims = [np.unique(np.sort(t[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1), axis=0) for t in (shirt, legs)]
    best = 0.0, None, None
    for i, bones in enumerate(frames):
        p = body.posed(bones)
        e, along, _, _ = pierced(p, rims[0], legs)
        _, _, k, share = pierced(p, rims[1], shirt)
        a, b = body.p[rims[0][e]].transpose(1, 0, 2)
        at = np.concatenate([a + along[:, None] * (b - a), np.einsum('nk,nkc->nc', share, body.p[shirt[k]])])
        if len(at) and (at[:, 1].max() - hem) * 100 > best[0]:
            k = at[:, 1].argmax()
            best = float((at[k, 1] - hem) * 100), i, at[k].round(3).tolist()
    return best


def bends(body, kind, poses):
    """{place: (degrees, frame, where at rest)}: the sharpest turn between two neighbouring triangles of a garment over the `poses`
    (points of the body, or None for those of the file), in each of `PLACES`. Flat cloth reads 0, a sheet folded on itself 180."""
    t, y = body.tris[kind], {n: -b[3, 1] for n, b in zip(body.names, body.binds)}
    place = np.unique(body.p.round(5), axis=0, return_inverse=True)[1].ravel()[t]
    ends = np.sort(np.concatenate([place[:, [0, 1]], place[:, [1, 2]], place[:, [2, 0]]]), 1)
    order = np.lexsort(ends.T)
    twice = np.flatnonzero((ends[order][1:] == ends[order][:-1]).all(1))
    a, b = order[twice], order[twice + 1]
    corner = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    mid = body.p[corner[a]].mean(1)
    a, b = a % len(t), b % len(t)
    hip, chest, neck = (y['J_Bip_' + k] for k in ('L_UpperLeg', 'C_Chest', 'C_Neck'))
    bust, front = chest + .41 * (neck - chest), mid[:, 2] < np.median(body.p[t][:, :, 2])
    inner = np.abs(mid[:, 0]) < np.abs(body.binds[body.names.index('J_Bip_L_UpperArm')][3, 0])
    own = {
        'biust': front & inner & (mid[:, 1] < bust + .02) & (mid[:, 1] > bust - UNDER_BUST),
        'przod': front & (mid[:, 1] < hip + OVER_HIP), 'tyl': ~front & (np.abs(mid[:, 0]) < MIDDLE) & (mid[:, 1] < hip + OVER_HIP)}
    best = {k: (0.0, None, None) for k in PLACES}
    for i, p in enumerate(poses):
        x = (body.p if p is None else p)[t]
        n = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0])
        slim = np.linalg.norm(n, axis=1) < SLIVER * np.linalg.norm(x - x[:, [1, 2, 0]], axis=2).max(1)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        turn = np.degrees(np.arccos((n[a] * n[b]).sum(1).clip(-1, 1))) * ~(slim[a] | slim[b])
        for k, there in own.items():
            j = np.flatnonzero(there)[turn[there].argmax()]
            best[k] = max(best[k], (float(turn[j]), i, mid[j].round(3).tolist()), key=lambda v: v[0])
    return best


def mirrored(body, bones):
    """-1 when the engine's matrices turn the file into its mirror image, 1 when not."""
    return np.sign(np.linalg.det(np.array(bones[body.names[1]]).reshape(4, 4)[:3, :3]))


def facing(near, away, n):
    """The triangles `near` that look the way the skin does (`n`), the rest replaced by the first of those; and which they were."""
    same = np.einsum('nkc,nc->nk', away[near], n) > 0
    first = near[np.arange(len(near)), np.argmax(same, 1)]
    return np.where(same, near, first[:, None]), same


def signed(q, tri, flip=1):
    """Distance of points q (N,3) to the nearest of their triangles (N,K,3,3), above nought on the side the
    triangle looks to; and whether the point is over or under its cloth, not beside a hem."""
    a, b, c = tri[:, :, 0], tri[:, :, 1], tri[:, :, 2]
    n = np.cross(b - a, c - a) * flip
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12
    e0, e1, v = b - a, c - a, q[:, None] - a
    d00, d01, d11 = (e0 * e0).sum(-1), (e0 * e1).sum(-1), (e1 * e1).sum(-1)
    d20, d21 = (v * e0).sum(-1), (v * e1).sum(-1)
    den = d00 * d11 - d01 * d01 + 1e-18
    s, t = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
    inside = (s >= 0) & (t >= 0) & (s + t <= 1)
    spots = [a + s[..., None] * e0 + t[..., None] * e1]
    for o, w in ((a, b), (b, c), (c, a)):
        k = (((q[:, None] - o) * (w - o)).sum(-1) / (((w - o) ** 2).sum(-1) + 1e-18)).clip(0, 1)
        spots.append(o + k[..., None] * (w - o))
    far = np.stack([np.linalg.norm(q[:, None] - x, axis=-1) for x in spots], -1)
    far[..., 0] = np.where(inside, far[..., 0], np.inf)
    flat = far.min(-1)
    # of triangles met at one edge the one that looks at the point most squarely decides the side
    side = (v * n).sum(-1)
    tie = flat <= flat.min(1, keepdims=True) + 1e-7
    k = np.argmax(np.where(tie, np.abs(side), -1), 1)
    i = np.arange(len(q))
    side, flat = side[i, k], flat[i, k]
    return np.sign(side) * flat, np.abs(side) >= SQUARE * flat - 1e-6


def crossings(p, t):
    """Pairs (edge of one triangle, another triangle) of a mesh that cut each other and share no point's place."""
    place = np.unique(p.round(6), axis=0, return_inverse=True)[1].ravel()
    x = p[t]
    mid, size = x.mean(1), np.linalg.norm(x - x.mean(1, keepdims=True), axis=-1).max(1)
    tree, found = cKDTree(mid), set()
    pairs = tree.query_pairs(2 * np.percentile(size, 99.5), output_type='ndarray')
    pairs = pairs[np.linalg.norm(mid[pairs[:, 0]] - mid[pairs[:, 1]], axis=1) < size[pairs].sum(1)]
    for i, j in (pairs.T, pairs[:, ::-1].T):
        apart = ~(place[t[i]][:, :, None] == place[t[j]][:, None]).any((1, 2))
        i, j = i[apart], j[apart]
        a, e1, e2 = x[j, 0], x[j, 1] - x[j, 0], x[j, 2] - x[j, 0]
        for k in range(3):
            o, d = x[i, k], x[i, (k + 1) % 3] - x[i, k]
            h = np.cross(d, e2)
            det = (e1 * h).sum(1)
            with np.errstate(all='ignore'):
                f = 1 / det
                u = f * ((o - a) * h).sum(1)
                q = np.cross(o - a, e1)
                v, far = f * (d * q).sum(1), f * (e2 * q).sum(1)
            hit = (np.abs(det) > 1e-14) & (u > 1e-4) & (v > 1e-4) & (u + v < 1 - 1e-4) & (far > 1e-4) & (far < 1 - 1e-4)
            found |= {(min(a, b), max(a, b)) for a, b in zip(i[hit].tolist(), j[hit].tolist())}
    return found


def _ways(count):
    """Directions spread over a ball (a golden spiral)."""
    k = np.arange(count) + .5
    up, turn = 1 - 2 * k / count, np.pi * (1 + 5 ** .5) * k
    flat = np.sqrt(1 - up ** 2)
    return np.column_stack([flat * np.cos(turn), up, flat * np.sin(turn)])


WAY = _ways(WAYS)


def seen(q, n, tri, mid):
    """Whether any ray from the point `q` over its skin (normal `n`) leaves without meeting a triangle; the near ones asked first."""
    ways = WAY[WAY @ n > .15]
    q = q + n * 5e-4
    near = ((mid - q) ** 2).sum(1) < .2 ** 2
    for own in (near, ~near):
        x = tri[own]
        s, e1, e2 = q - x[:, 0], x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]
        c, side = np.cross(s, e1), np.cross(e2, e1)
        with np.errstate(divide='ignore', invalid='ignore'):  # d . (e2 x e1) is -e1 . (d x e2) turned about
            f = 1 / (ways @ side.T)
            u, v, far = f * (ways @ np.cross(e2, s).T), f * (ways @ c.T), f * (e2 * c).sum(1)
        ways = ways[~((u >= 0) & (v >= 0) & (u + v <= 1) & (far > 0)).any(1)]
        if not len(ways):
            return False
    return True


def showing(body, p, flip, least):
    """(metres, place) of the furthest skin over cloth that shows, or None; points under `least` metres are not asked."""
    own, off = body.out(p, flip)
    order = [k for k in np.argsort(-off) if off[k] > max(least, SHOWS)]
    if not order:
        return None
    every = np.concatenate(list(body.tris.values()))
    skin, tri = body.tris['SKIN'], p[every]
    face = np.cross(p[skin[:, 1]] - p[skin[:, 0]], p[skin[:, 2]] - p[skin[:, 0]]) * flip
    n = np.zeros_like(p)
    for i in range(3):
        np.add.at(n, skin[:, i], face)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    mid, at, n = tri.mean(1), body.spots(p), body.spots(n)
    for k in order:
        if seen(at[own[k]], n[own[k]] / np.linalg.norm(n[own[k]]), tri, mid):
            return float(off[k]), int(own[k])
    return None


def worst(body, frames):
    """(cm out, frame, its point at rest) of the skin that shows over cloth in the frames of a clip; (0, None, None) with none over `SHOWS`."""
    best = 0.0, None, None
    for i, bones in enumerate(frames):
        p = body.posed(bones)
        got = showing(body, p, mirrored(body, bones), best[0] / 100)
        if got:
            best = got[0] * 100, i, body.spots(body.p)[got[1]].round(3).tolist()
    return best


def floor(body, frames):
    """The lowest point of the shoes over a clip's frames, cm: [frame's]."""
    shoes = np.unique(body.tris['Shoes'])
    return [float(body.posed(b)[shoes, 1].min() * 100) for b in frames]


def main(argv):
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('--pozy', required=True)
    args.add_argument('files', nargs='+')
    a = args.parse_args(argv)
    with open(a.pozy, encoding='utf-8') as fh:
        poses = json.load(fh)
    for path in a.files:
        body = Ciuch(path)
        rest = body.out(body.p)[1].max() * 100
        print(f"{os.path.basename(path)}: spoczynek {rest:+.2f} cm, skóra w skórze {len(crossings(body.p, body.tris['SKIN']))}")
        for clip, frames in poses[path].items():
            cm, i, at = worst(body, frames)
            low, legs = floor(body, frames), trousers_out(body, frames)
            print(f'  {clip:7} skóra nad ubraniem {cm:.2f} cm (klatka {i}, punkt {at}), spodnie przez koszulkę {legs[0]:.1f} cm nad rąbkiem (klatka {legs[1]}, punkt {legs[2]}), ręka w tułowiu {arm_inside(body, frames)[0]:.1f} cm, stopy {min(low):+.2f} do {max(low):+.2f} cm')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
