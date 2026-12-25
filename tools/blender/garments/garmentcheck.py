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
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'characters')]
import raster  # noqa: E402
from clothcheck import mirrored, signed  # noqa: E402
from glb import Glb  # noqa: E402
from layers import UPON, covered  # noqa: E402
from panels import places  # noqa: E402
from pieces import unit  # noqa: E402
from wearcut import nearest  # noqa: E402

BODY = 1
UNDER = .06  # metres: cloth further off than this does not lie over the place
SHOWS = .001  # metres: less than this ahead of the cloth is under the picture's outline
LOOKS = (0, 0), (30, 0), (60, 0), (100, 0), (180, 0), (260, 0), (300, 0), (330, 0), (0, 40), (180, 40)  # degrees round the figure and from above `patches` looks from
PIXEL = .003  # metres of a pixel there
TRIED = 60  # places of a pair looked at in a frame, deepest first
_K = np.arange(96) + .5
SPHERE = np.column_stack([np.sin(np.arccos(1 - _K / 48)) * np.cos(np.pi * (1 + 5 ** .5) * _K), 1 - _K / 48, np.sin(np.arccos(1 - _K / 48)) * np.sin(np.pi * (1 + 5 ** .5) * _K)])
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
        self.pieces = []
        for number, mesh in enumerate(tree['meshes']):
            names = [tree['nodes'][j]['name'] for j in tree['skins'][skins.get(number, BODY)]['joints']]
            to = np.array([self.names.index(n) if n in self.names else 0 for n in names])
            for q in mesh['primitives']:
                key = q['attributes']['POSITION']
                if key not in seen:
                    a = {k: glb.array(q['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'WEIGHTS_0', 'JOINTS_0')}
                    seen[key] = at
                    at += len(a['POSITION'])
                    j, w = (np.concatenate([a[f'{k}_0'], glb.array(q['attributes'][f'{k}_1']).astype(float) if f'{k}_1' in q['attributes'] else 0 * a[f'{k}_0']], 1) for k in ('JOINTS', 'WEIGHTS'))
                    rows.append((a['POSITION'], a['NORMAL'], a['TEXCOORD_0'], to[j.astype(int)], w))  # eight bones a point where a sheet hangs on chains
                t = glb.array(q['indices']).reshape(-1, 3).astype(int) + seen[key]
                tris.append(t)
                self.pieces += [name for name, count in q.get('extras', {}).get('elementy', [['', len(t)]]) for _ in range(count)]
                self.layers += [(self.kind(mesh['name'], tree['materials'][q['material']]['name'], number), q['material'])] * len(t)
        self.p, self.n, self.uv, self.j, self.w = (np.concatenate(x) for x in zip(*rows))
        self.t, self.material = np.concatenate(tris), np.array([m for _, m in self.layers])
        self.layer = np.array([k for k, _ in self.layers])
        self.piece = np.array(self.pieces)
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
                y, x = uv[on, 1] * h - .5, uv[on, 0] * w - .5  # between four pixels, as the engine reads it
                i, j, v, u = np.floor(y).astype(int), np.floor(x).astype(int), (y % 1)[:, None], (x % 1)[:, None]
                row = lambda k: pic[k % h, j % w, :3] * (1 - u) + pic[k % h, (j + 1) % w, :3] * u
                out[on] = row(i) * (1 - v) + row(i + 1) * v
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
        of_head = (body.w * np.isin(body.j, [i for i, n in enumerate(body.names) if 'Head' in n or 'Eye' in n])).sum(1) > .5
        neck = np.flatnonzero((body.layer == HEAD) & ~of_head[body.t].any(1))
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


class Rzad:
    """The order of the layers at rest: for each pair of them the places of the lower one that lie under the higher, and the cloth over each."""

    def __init__(self, body):
        self.body, self.pairs = body, []
        names = sorted(set(body.layer) - {HEAD, SHOES}, key=body.order.get)
        for i, low in enumerate(names):
            for high in names[i + 1:]:
                t, over = body.t[body.layer == low], body.t[body.layer == high]
                used = np.unique(t)
                spots = np.concatenate([np.repeat(used[:, None], 3, 1), t])
                q, n = body.p[spots].mean(1), body.n[spots].mean(1)
                near, inside = under(q, n, body.p[over])
                self.pairs.append((low, high, spots[inside], over[near[inside]]))

    def worst(self, bones):
        """[(low, high, metres a place under `high` that an eye can see stands ahead of it, the place at rest)] in the engine's pose."""
        p, out = self.body.posed(bones)[0], []
        n = smooth(self.body, p, slice(None))
        for low, high, spots, over in self.pairs:
            if not len(spots):
                continue
            q = p[spots].mean(1)
            off, square = signed(q, p[over])
            off = np.where(square, off, -1)
            for k in np.argsort(-off, kind='stable')[:TRIED]:
                if off[k] <= SHOWS:
                    break
                a, b, c = p[over[k, 0]]
                away = unit(np.cross(b - a, c - a))
                ways = np.stack([away, unit(n[spots[k]].mean(0))])
                again = covered(q[k] + .003 * ways, ways, p, self.body.t[self.body.layer == high], 2 * UNDER).any()
                if not again and seen(q[k], ways[1], away, p[self.body.t]):  # in a fold the same cloth lies over the place once more
                    out.append((low, high, float(off[k]), self.body.p[spots[k]].mean(0).round(3).tolist()))
                    break
        return out


def seen(q, n, out, x):
    """Whether a straight line runs from the point into the open past all the triangles `x`, some 10 degrees off its surface or more and on
    the outer side `out` of the cloth over it: under an apron's skirt one may well see the trousers."""
    ways = SPHERE[(SPHERE @ (n / (np.linalg.norm(n) + 1e-12)) > .17) & (SPHERE @ (out / (np.linalg.norm(out) + 1e-12)) > .17)]
    if not len(ways):
        return False
    a, e1, e2 = x[:, 0], x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]
    s = q + n * SHOWS / 2 - a
    c = np.cross(s, e1)
    with np.errstate(divide='ignore', invalid='ignore'):
        f = 1 / (ways @ np.cross(e2, e1).T)
        u, v, far = (ways @ np.cross(e2, s).T) * f, (ways @ c.T) * f, (c * e2).sum(1) * f
        met = (u >= 0) & (v >= 0) & (u + v <= 1) & (far > 0)
    return bool((~met.any(1)).any())


def under(q, n, x):
    """(the nearest triangles, whether the point lies under them) of the points `q` with normals `n` and the cloth `x` (triangles' corners)."""
    tree, away = cKDTree(x.mean(1)), np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0])
    away /= 2 * np.linalg.norm(away, axis=1, keepdims=True) + 1e-12  # the cloth over a place looks its way within 60 degrees: not a cuff's rim
    facing = lambda near: alike(near, away, n)
    near, _ = facing(tree.query(q, k=min(32, len(x)))[1])
    off, square = signed(q, x[near])
    near, same = facing(tree.query(q + n * np.abs(off)[:, None], k=min(14, len(x)))[1])
    again, _ = signed(q, x[near])
    return near, (off <= .0005) & (again <= .0005) & (off > -UNDER) & square & same.any(1)


def alike(near, away, n):
    """The triangles `near` that look the way `n` does, the rest replaced by the first of those; and which they were. `away`: half as long as one."""
    same = np.einsum('nkc,nc->nk', away[near], n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)) > .25
    return np.where(same, near, near[np.arange(len(near)), np.argmax(same, 1)][:, None]), same


def patches(body, bones, looks=LOOKS):
    """{(low, high): (cm2, (turn, height))}: the widest patch of a lower layer, or of a garment's lower element, an eye sees in front of the cloth that lay over it
    at rest. A pixel counts when the outer side of the higher one stands straight behind it, no further than `UNDER`; of the trousers before an apron's sheet
    also where nothing lay over them at rest: a knee that comes through does it below the hem."""
    p, _ = body.posed(bones)
    own = np.unique(body.t[~np.isin(body.layer, (SKIN, SHOES, HEAD))])
    middle, half = (p[own].max(0) + p[own].min(0)) / 2, np.linalg.norm(np.ptp(p[own], axis=0)) / 2
    side = int(2 * half / PIXEL)
    away = np.cross(p[body.t[:, 1]] - p[body.t[:, 0]], p[body.t[:, 2]] - p[body.t[:, 0]])
    rank = np.array([body.order[k] if k != HEAD else 5 for k in body.layer]) * 100 + np.array([UPON.get(k, 0) for k in body.piece])
    label = np.array([f'{a}.{b}' if b in UPON else a for a, b in zip(body.layer, body.piece)])
    skirt, strap, best = sheet(body), np.array([UPON.get(k, 0) < 0 for k in body.piece]), {}
    hem = (body.layer == 'fartuch') & (body.piece == 'przod') & ~skirt  # turned in behind the sheet: its inner side may not come before it
    rank[hem], label = rank[hem] - 1, np.where(hem, 'fartuch.brzeg', label)
    for look in looks:
        toward = raster.axes(*look)[2]
        front, share = raster.shot(p, body.t, look[0], middle, half, (side, side), look[1])
        depth = lambda k, s: np.einsum('nk,nkc->nc', s, p[body.t[k]]) @ toward
        for level in np.unique(rank[rank >= 1000]):
            lid = np.flatnonzero((rank == level) & (away @ toward > 0))
            back, part = raster.shot(p, body.t[lid], look[0], middle, half, (side, side), look[1])
            on = (front >= 0) & (back >= 0)
            on[on] = rank[front[on]] < level
            if not on.any():
                continue
            low, high, s = front[on], lid[back[on]], share[on]
            ahead = depth(low, s) - depth(high, part[on])
            low, high, s = (x[(ahead > SHOWS) & (ahead < UNDER)] for x in (low, high, s))
            if not len(low):
                continue
            q, n = (np.einsum('nk,nkc->nc', s, x[body.t[low]]) for x in (body.p, body.n))
            part, lay = np.where(body.piece == 'plecy', 'przod', body.piece), np.zeros(len(low), bool)
            for k in np.unique(part[high]):  # the very piece that is behind it now: a forearm out of its sleeve may well cross the shirt's front
                own = part[high] == k
                # `covered` looks from 2 mm behind a place: for a strap before the apron's sheet not, or its end sewn on the sheet would count as under it
                sewn = (strap[low[own]] & skirt[high[own]])[:, None]
                lay[own] = covered(q[own] + .002 * sewn * unit(n[own]), unit(n[own]), body.p, body.t[(rank == level) & (part == k)], UNDER)
            lay = np.where(hem[low], skirt[high] & (away[low] @ toward < 0), lay | skirt[high] & (body.piece[low] == 'nogawki'))
            for k in np.unique(label[low[lay]]):
                key, cm2 = (k, label[high[0]]), float((label[low[lay]] == k).sum() * PIXEL ** 2 * 1e4)
                if cm2 > best.get(key, (0, 0))[0]:
                    best[key] = round(cm2, 2), look
    return best


def sheet(body):
    """Which triangles are the front of an apron's sheet: not its hem turned in."""
    out = np.cross(body.p[body.t[:, 1]] - body.p[body.t[:, 0]], body.p[body.t[:, 2]] - body.p[body.t[:, 0]])
    return (body.layer == 'fartuch') & (body.piece == 'przod') & (out[:, 2] < 0)


def inside(body, bones):
    """The cm2 of an apron's sheet that lie within the trousers, whichever way one looks."""
    p = body.posed(bones)[0]
    return within(p, body.t[sheet(body)], p, body.t[body.piece == 'nogawki'])


def within(q, lid, p, legs, cuts=3):
    """The cm2 of a sheet (points, triangles) that lie within a body (points, triangles): a place is in it when the body stands round more than half of it.
    `cuts`: each triangle is looked at in the middles of its cuts * cuts equal parts."""
    if not len(lid):
        return 0.0
    x = q[lid]
    share = np.array([(i + k / 3, j + k / 3) for k in (1, 2) for i in range(cuts) for j in range(cuts + 1 - k - i)]) / cuts
    spots = (x[:, None, 0] + share[None, :, :1] * (x[:, None, 1] - x[:, None, 0]) + share[None, :, 1:] * (x[:, None, 2] - x[:, None, 0])).reshape(-1, 3)
    round_ = np.zeros(len(spots))
    for i in range(0, len(spots), 500):  # the solid angle of each triangle (Van Oosterom and Strackee)
        a, b, c = (p[legs[:, k]] - spots[i:i + 500, None] for k in range(3))
        la, lb, lc = (np.linalg.norm(v, axis=2) for v in (a, b, c))
        round_[i:i + 500] = np.arctan2((a * np.cross(b, c)).sum(2), la * lb * lc + (a * b).sum(2) * lc + (b * c).sum(2) * la + (c * a).sum(2) * lb).sum(1) / (2 * np.pi)
    area = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1) / 2 * 1e4
    return float(((np.abs(round_).reshape(-1, len(share)) > .5).mean(1) * area).sum())


def lining(body, bones, looks=((0, 0), (30, 0), (330, 0), (0, 40), (0, -20))):
    """The largest part of the trousers' inner side seen round their fork, in cm2: a gap a stride opens there."""
    p, flip = body.posed(bones)
    middle = (np.array(bones['J_Bip_C_Hips']).reshape(4, 4)[3, :3] if bones else -body.binds[body.names.index('J_Bip_C_Hips')][3, :3]) * [1, 1, flip] - [0, .08, 0]
    out = np.cross(p[body.t[:, 1]] - p[body.t[:, 0]], p[body.t[:, 2]] - p[body.t[:, 0]])
    most = 0
    for turn, tilt in looks:
        front = raster.shot(p, body.t, turn, middle, .2, (200, 200), tilt)[0]
        k = front[front >= 0]
        most = max(most, int(((body.piece[k] == 'nogawki') & (out[k] @ raster.axes(turn, tilt)[2] < 0)).sum()) * .04)
    return most


def cloth_rank(body):
    """How high each triangle's element is meant to lie: the garment's layer, then its place in the garment. What is no cloth lies above it all."""
    return np.array([body.order[k] if k not in (SKIN, SHOES, HEAD) else 1000 for k in body.layer]) * 100 + np.array([UPON.get(k, 0) for k in body.piece])


def standing_out(body, names, turns=None, near=False):
    """{(layer, element): the share of its own outline that is it and not cloth meant to lie under it, of any garment}: a pocket sunk into a shirt has none, nor a
    belt with the shirt over it. It asks the order the cards give, not what lies where at rest. Seen from the front or from behind, whichever side the element
    is on, or the least from all the `turns`; `near`: only the front half of the figure from the front and its back half
    from behind, for a strap's other end is hidden by the chest, not by a shirt laid over it, and one that floats off the back shows past the chest."""
    out, rank = {}, cloth_rank(body)
    away = np.cross(body.p[body.t[:, 1]] - body.p[body.t[:, 0]], body.p[body.t[:, 2]] - body.p[body.t[:, 0]])
    for layer, name in sorted({k for k in zip(body.layer.tolist(), body.piece.tolist()) if k[1] in names}):
        it = (body.layer == layer) & (body.piece == name)
        lid, own = np.flatnonzero(it), np.flatnonzero(it | (rank < rank[it][0]))
        x, shares = body.p[body.t[lid]].reshape(-1, 3), []
        for turn in turns or [0 if x[:, 2].mean() < 0 else 180]:
            look = turn, (x.max(0) + x.min(0)) / 2, np.ptp(x, axis=0).max() / 2 * 1.05, (300, 300)
            alone, among = raster.shot(body.p, body.t[lid], *look)[0], raster.shot(body.p, body.t[own], *look)[0]
            on = alone >= 0
            toward = raster.axes(turn, 0)[2]
            on[on] = (away[lid[alone[on]]] @ toward > 0) & (not near or body.p[body.t[lid[alone[on]]]][..., 2].mean(1) * toward[2] > 0)  # not the far side of a belt, which one sees into
            shares.append(it[own[among[on]]].mean())
        out[layer, name] = float(min(shares))
    return out


def collar_off(body):
    """(the least, the greatest) metres from the shirt up to the lower rim of the collar's leaf, a point in every 30 degrees: under nought it is sunk."""
    shirt = body.t[(body.layer == 'koszula') & np.isin(body.piece, ('przod', 'plecy', 'karczek'))]
    leaf = np.unique(body.t[body.piece == 'kolnierz'])
    x, middle = body.p[leaf], body.p[leaf].mean(0)
    turn = np.arctan2(x[:, 0] - middle[0], x[:, 2] - middle[2])
    low = np.array([leaf[own][np.argmin(body.p[leaf[own], 1])] for k in np.arange(-6, 6) if (own := np.abs((turn - k * np.pi / 6 + np.pi) % (2 * np.pi) - np.pi) < np.pi / 12).any()])
    far = over(body, low, shirt)
    return float(far.min()), float(far.max())


def wave(body):
    """How many millimetres the lower edge of the collar at the back, seen from behind, bends off a straight line within 12 mm to each side."""
    t = body.t[body.piece == 'kolnierz']
    x = body.p[np.unique(t)]
    middle, half = (x.max(0) + x.min(0)) / 2, np.ptp(x[:, 0]) / 2 * 1.02
    on = raster.shot(body.p, t[body.p[t][:, :, 2].mean(1) > middle[2] + .01], 180, middle, half, (400, 400))[0] >= 0
    low = 399 - np.argmax(on[::-1, 80:320], axis=0)  # the outermost fifths turn away
    g = int(.012 / half * 200)
    return float(np.abs(low[:-2 * g] + low[2 * g:] - 2 * low[g:-g]).max() * half * 5)


def hem_level(body):
    """How many metres the apron's hem, seen from the front at rest, goes up and down between its corners."""
    t = body.t[sheet(body)]
    x = body.p[np.unique(t)]
    middle, half = (x.max(0) + x.min(0)) / 2, np.ptp(x[:, 1]) / 2 * 1.05
    on = raster.shot(body.p, t, 0, middle, half, (400, 400))[0][200:] >= 0
    low = 199 - np.argmax(on[::-1, on.any(0)], axis=0)
    return float(np.ptp(low[10:-10]) * half / 200)


def over(body, points, cloth, upright=False):
    """Metres from the triangles `cloth` out to each of the points, less than nought behind them; `upright`: along the cloth's normal only."""
    k, share = nearest(body.p[points], body.p, cloth)
    at, n = (np.einsum('nk,nkc->nc', share, x[cloth[k]]) for x in (body.p, body.n))
    d = body.p[points] - at
    if upright:
        return (d * unit(n)).sum(1)
    return np.linalg.norm(d, axis=1) * np.where((d * n).sum(1) < 0, -1, 1)


def lying_off(body, names):
    """{(layer, element): the most metres a point of it stands off the cloth it lies on}: a pocket that floats before its shirt, a strap that bridges the back's
    hollow. An apron's sheet is cut out under its pocket: there the metres are counted along the normal of the sheet at the cut, as the way to the cut itself
    says how wide the pocket is."""
    out, order = {}, cloth_rank(body)
    for layer, name in sorted({k for k in zip(body.layer.tolist(), body.piece.tolist()) if k[1] in names}):
        own = (body.layer == layer) & (body.piece == name)
        used = np.unique(body.t[own])
        cut_out = (layer, name) == ('fartuch', 'kieszen')
        out[layer, name] = float(over(body, used, body.t[sheet(body) if cut_out else order < order[own][0]], cut_out).max())
    return out


def seams(body):
    """The pairs of points that lie in one place but are not one point: where elements of a garment are sewn."""
    cloth = np.unique(body.t[~np.isin(body.layer, (SKIN, SHOES, HEAD))])
    at = places(body.p[cloth])
    order = np.argsort(at, kind='stable')
    same = np.flatnonzero(at[order][1:] == at[order][:-1])
    return np.column_stack([cloth[order[same]], cloth[order[same + 1]]])


def gone(whole, cut):
    """Which triangles of the uncut file the cut one is without."""
    def key(b):
        x = np.round(b.p[b.t], 5).reshape(len(b.t), 9)
        return [(k, *row) for k, row in zip(b.layer, x.tolist())]
    left = set(key(cut))
    return np.array([k not in left for k in key(whole)])


def holes(whole, cut, bones, turns=18, tilts=(-20, 0, 25), size=(220, 330), near=None):
    """[(pixels, turn, tilt)] in which a triangle the cut file is without is the one to be seen and the cut file shows the inner side of
    something in its place; widest first. Skin that came through the cloth before the cut makes no hole: there the cloth is seen now.
    `near`: (a bone, metres over its joint, half the picture's height) to look at instead of the whole figure."""
    lost = gone(whole, cut)
    (p, _), (q, _) = whole.posed(bones), cut.posed(bones)
    middle, half = (p.max(0) + p.min(0)) / 2, np.ptp(p, axis=0).max() / 2 * 1.02
    if near:
        middle, half = -whole.binds[whole.names.index(near[0])][3, :3] + [0, near[1], 0], near[2]
    away, out = np.cross(q[cut.t[:, 1]] - q[cut.t[:, 0]], q[cut.t[:, 2]] - q[cut.t[:, 0]]), []
    for tilt in tilts:
        for turn in np.arange(turns) * 360 / turns:
            before, after = raster.shot(p, whole.t, turn, middle, half, size, tilt)[0], raster.shot(q, cut.t, turn, middle, half, size, tilt)[0]
            open_ = (after >= 0) & (away[after] @ raster.axes(turn, tilt)[2] < 0)
            out.append((int(((before >= 0) & lost[before] & open_).sum()), float(turn), tilt))
    return sorted(out, reverse=True)


def widest(body, clips, steps=None):
    """[(clip, low, high, cm2, frame, turn)]: `patches` of each clip's worst frame; `steps` {clip: every which frame}."""
    best = {}
    for clip, frames in [('spoczynek', [None]), *clips.items()]:
        for i in range(0, len(frames), (steps or {}).get(clip, 1)):
            for (low, high), (cm2, turn) in patches(body, frames[i]).items():
                if cm2 > best.get((clip, low, high), (0,))[0]:
                    best[clip, low, high] = cm2, i, turn
    return [(*key, *row) for key, row in best.items()]


def report(path, clips):
    """[(clip, low, high, cm, frame, the place at rest)] of the worst frame, and the widest seam in cm."""
    body = Ubrany(path)
    order, pairs, rows, wide = Rzad(body), seams(body), [], 0.0
    for clip, frames in clips.items():
        best = {}
        for i, bones in enumerate(frames):
            for low, high, off, at in order.worst(bones):
                if off > best.get((low, high), (0, 0, 0))[0]:
                    best[low, high] = off, i, at
            p = body.posed(bones)[0]
            wide = max(wide, float(np.linalg.norm(p[pairs[:, 0]] - p[pairs[:, 1]], axis=1).max()))
        rows += [(clip, low, high, round(off * 100, 2), i, at) for (low, high), (off, i, at) in best.items()]
    return rows, wide * 100


def main():
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('--pozy', required=True)
    args.add_argument('files', nargs='+')
    a = args.parse_args()
    with open(a.pozy, encoding='utf-8') as fh:
        poses = json.load(fh)
    for path in a.files:
        rows, wide = report(path, poses[path])
        print(f'{os.path.basename(path)}: najszerszy szew {wide:.4f} cm')
        for clip, low, high, cm, i, at in rows:
            if cm > SHOWS * 100:
                print(f'  {clip:<9} {low} nad {high}: {cm:.2f} cm, klatka {i}, {at}')
        body = Ubrany(path)
        for clip, frames in poses[path].items() if 'fartuch' in body.layer else ():
            cm2, i = max((inside(body, bones), i) for i, bones in enumerate(frames))
            print(f'  {clip:<9} fartuch w spodniach: {cm2:.1f} cm2, klatka {i}')
        for clip, low, high, cm2, i, turn in sorted(widest(body, poses[path]), key=lambda r: -r[3])[:8]:
            print(f'  {clip:<9} {low} przed {high}: {cm2:.2f} cm2, klatka {i}, obrót {turn}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
