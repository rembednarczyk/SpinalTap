"""Tests of the built head (ADR-0132 E3b): numpy, scipy and Pillow, no Blender.

    python3 -I tools/blender/characters/test/test_head.py     (all of it, about 3.5 min)

Vitest (`tools/blender/test/characters.test.ts`) runs only `Parts` and `Lips`, a few seconds, in CI too (the job "Models in Python").
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest

import numpy as np
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
import cableplay  # noqa: E402
import card as cards  # noqa: E402
import collar  # noqa: E402
import hair  # noqa: E402
import head  # noqa: E402
import headmesh  # noqa: E402
import openings  # noqa: E402
import paint  # noqa: E402
from face import LID, SHAPES, VOWELS, Face  # noqa: E402
from glb import Glb  # noqa: E402
from sculpt import Sculpt  # noqa: E402

CARD = os.path.join(HERE, 'chars', 'mori', 'karta.json')
with open(CARD, encoding='utf-8') as fh:
    MORI = json.load(fh)
G = MORI['glowa']
OWN = ('canvas', 'cableplay', 'collar', 'donor', 'face', 'glb', 'hair', 'hairpaint', 'head', 'headmesh', 'mech', 'openings', 'paint', 'sculpt')
LEAF = .12  # how far the leaf's weights may stand off the shirt's
STRETCH = .24  # the cable's longest pull in the clips, measured .222


def run(out, hair='A', card=CARD):
    return subprocess.run([sys.executable, '-I', os.path.join(HERE, 'head.py'), '--out', out, '--hair', hair, '--card', card], capture_output=True, text=True)


def spots(t, p, n=8):
    """Points spread over the triangles of a piece."""
    k = np.array([(a / n, b / n, 1 - (a + b) / n) for a in range(n + 1) for b in range(n + 1 - a)])
    return np.einsum('kb,tbc->tkc', k, p[t]).reshape(-1, 3)


def hits(start, way, p, t):
    """For rays from `start` along `way`: the distance to the first triangle, inf when a ray meets none."""
    a, e1, e2 = p[t[:, 0]], p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    h = np.cross(way, e2)
    det = (e1 * h).sum(1)
    a, e1, e2, h, det = (v[np.abs(det) > 1e-9] for v in (a, e1, e2, h, det))
    f, s = 1 / det, start[:, None] - a
    u = np.einsum('ijk,jk->ij', s, h) * f
    v = np.einsum('ijk,jk->ij', s, np.cross(e1, way)) * f  # way . (s x e1)
    far = np.einsum('ijk,jk->ij', s, np.cross(e1, e2)) * f  # e2 . (s x e1)
    return np.where((u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (far > -1e-6), far, np.inf).min(1)


def over(q, p, t):
    """How far ahead (cm along z) of the points `q` the nearest triangle over them lies; nan with none over a point."""
    tri = p[t]
    lo, hi = q[:, :2].min(0), q[:, :2].max(0)
    tri = tri[(tri[:, :, 2] > 4).all(1) & (tri[:, :, :2].max(1) > lo).all(1) & (tri[:, :, :2].min(1) < hi).all(1)]
    best = np.full(len(q), np.nan)
    for a, b, c in tri:
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9:
            continue
        u = ((q[:, 0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (q[:, 1] - a[1])) / d
        v = ((b[0] - a[0]) * (q[:, 1] - a[1]) - (q[:, 0] - a[0]) * (b[1] - a[1])) / d
        i = (u >= 0) & (v >= 0) & (u + v <= 1)
        best[i] = np.fmin(best[i], (a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]) - q[:, 2])[i])
    return best


class Built(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.TemporaryDirectory()
        cls.files, cls.said = {}, {}
        for name, hair in (('one', 'A'), ('two', 'A'), ('B', 'B'), ('C', 'C')):
            path = os.path.join(cls.dir.name, name + '.vrm')
            done = run(path, hair)
            assert done.returncode == 0, done.stdout + done.stderr
            with open(path, 'rb') as fh:
                cls.files[name] = fh.read()
            with open(path[:-4] + '.json', encoding='utf-8') as fh:
                cls.said[name] = json.load(fh)
        cls.glb = Glb(os.path.join(cls.dir.name, 'one.vrm'))
        _, cls.pieces, _ = head.build(MORI, 'A')
        cls.skin = next(q for q in cls.pieces if q.name == 'twarz')
        cls.face = Face(Sculpt(G), paint.Atlas(MORI))

    @classmethod
    def tearDownClass(cls):
        cls.dir.cleanup()

    def test_two_fresh_processes_write_the_same_bytes(self):
        self.assertEqual(self.files['one'], self.files['two'])
        self.assertEqual(len({self.files[k] for k in ('one', 'B', 'C')}), 3)

    def test_triangles_stay_under_the_cards_limits_in_every_cut(self):
        for name, said in self.said.items():
            for part, v in said['trojkaty'].items():
                self.assertGreater(v['jest'], 0, part)
                if v['limit']:
                    self.assertLessEqual(v['jest'], v['limit'], f'{name}: {part}')
            self.assertLessEqual(said['trojkaty_razem'], 20000)

    def test_the_crown_stands_as_high_as_the_card_says(self):
        top = {}
        for name in ('one', 'B', 'C'):
            glb = Glb(os.path.join(self.dir.name, name + '.vrm'))
            prim = next(p for p in glb.json['meshes'][1]['primitives'] if 'HAIR' in glb.json['materials'][p['material']]['name'])
            top[name] = head.Placing(G).local(glb.array(prim['attributes']['POSITION'])[np.unique(glb.array(prim['indices']))].astype(float))[:, 1].max()
        self.assertAlmostEqual(top['one'], G['proporcje']['wysokosc_z_wlosami_cm'], delta=.15)
        self.assertLess(top['B'], top['one'] - .8)
        self.assertGreater(top['C'], top['one'] + .3)

    def test_the_file_names_what_the_engine_reads(self):
        names = [m['name'] for m in self.glb.json['materials']]
        for part in ('Face_00_SKIN', 'Lock_HAIR', 'Tops', 'Bottoms', 'Shoes'):
            self.assertTrue(any(part in n for n in names), part)
        self.assertFalse(any('Tie' in n for n in names))
        self.assertEqual([n for m in self.glb.json['meshes'] for n in m.get('extras', {}).get('targetNames', [])], list(SHAPES))
        groups = self.glb.json['extensions']['VRM']['blendShapeMaster']['blendShapeGroups']
        self.assertEqual({g['presetName'] for g in groups if g['binds']}, set(SHAPES))

    def test_the_body_and_the_hair_share_one_buffer(self):
        # the engine measures the figure by the shirt's buffer: with the shirt alone in it the apron is a badge
        prims = {self.glb.json['materials'][p['material']]['name']: p for p in self.glb.json['meshes'][1]['primitives']}
        tops = next(p for n, p in prims.items() if 'Tops' in n)
        y = self.glb.array(tops['attributes']['POSITION'])[:, 1]
        self.assertLess(y.min(), .05)
        self.assertGreater(y.max(), 1.68)

    def test_the_file_keeps_the_way_every_triangle_is_turned(self):
        """Mirrored only: turned by its normals, which look ahead, a wall of the mouth would show its back."""
        for slot in ('skora', 'detal'):
            own = [q for q in self.pieces if q.slot == slot]
            at = np.cumsum([0] + [len(q.p) for q in own])
            prim = next(p for m in self.glb.json['meshes'] for p in m['primitives'] if self.glb.json['materials'][p['material']]['name'] == head.SLOTS[slot][0])
            t = self.glb.array(prim['indices']).reshape(-1, 3)
            self.assertTrue((t == np.concatenate([q.t + o for q, o in zip(own, at)])[:, ::-1]).all(), slot)

    def test_the_normals_of_the_module_the_glasses_and_the_hair_look_out_in_the_file(self):
        """As the file has them: each on the outer side of its triangles, and those round a body, not into it."""
        outer = {'modul', 'plytka', 'oprawka', 'mostek', 'zausznik', 'kabel'}  # bodies or tubes: the triangles hold a volume
        bad = {}
        for slot in ('detal', 'szklo', 'wlosy'):
            prim, _, _, own = self.in_file(slot)
            p, n = (self.glb.array(prim['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL'))
            p, n, t = head.Placing(G).local(p), n * [1, 1, -1], self.glb.array(prim['indices']).reshape(-1, 3)[:, ::-1].astype(int)
            self.assertLess(np.abs(np.linalg.norm(n[np.unique(t)], axis=1) - 1).max(), 1e-3)
            side = headmesh.unit(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]))
            agree, at = (side * n[t].mean(1)).sum(1), 0
            for q in own:
                rows = slice(at, at + len(q.t))
                at += len(q.t)
                bad[q.name] = bad.get(q.name, 0) + int((agree[rows] < 0).sum())
                x = p[t[rows]]
                if q.name in outer:
                    x = x - x.mean((0, 1))
                    self.assertGreater((x[:, 0] * np.cross(x[:, 1], x[:, 2])).sum() / 6, .02, q.name)
                elif slot != 'detal':  # the hair and the lenses: away from the middle of the head
                    self.assertGreater((n[t[rows]] * (x - [0, 10, 0])).sum(-1).min(), 0, q.name)
            self.assertEqual(at, len(t))
        self.assertLessEqual(outer | {'szklo', 'pasmo', 'czepiec'}, set(bad))
        self.assertEqual({k: v for k, v in bad.items() if v}, {'pasmo': 3})  # three slivers at one strand's tip

    def in_file(self, slot):
        """(the file's primitive, its mesh, the skin's joints by name, the slot's pieces as they stand one after another)."""
        for number, mesh in enumerate(self.glb.json['meshes']):
            for prim in mesh['primitives']:
                if self.glb.json['materials'][prim['material']]['name'] == head.SLOTS[slot][0]:
                    node = next(n for n in self.glb.json['nodes'] if n.get('mesh') == number)
                    joints = [self.glb.json['nodes'][j]['name'] for j in self.glb.json['skins'][node['skin']]['joints']]
                    return prim, number, joints, [q for q in self.pieces if q.slot == slot]

    def test_every_expression_of_the_file_moves_its_own_shape(self):
        """By way of VRM: the preset's bind, its target in the mesh, the points it moves."""
        place = head.Placing(G)
        groups = {g['presetName']: g['binds'] for g in self.glb.json['extensions']['VRM']['blendShapeMaster']['blendShapeGroups']}
        for slot in ('skora', 'detal'):
            prim, mesh, _, own = self.in_file(slot)
            rest = place.local(self.glb.array(prim['attributes']['POSITION']).astype(float))
            self.assertLess(np.abs(rest - np.concatenate([q.p for q in own])).max(), 1e-4)
            for name in SHAPES:
                bind, = groups[name]
                self.assertEqual((bind['mesh'], bind['weight']), (mesh, 100), name)
                moved = place.local((self.glb.array(prim['attributes']['POSITION']) + self.glb.array(prim['targets'][bind['index']]['POSITION'])).astype(float))
                want = np.concatenate([q.morphs.get(name, q.p) for q in own])
                self.assertLess(np.abs(moved - want).max(), 1e-4, (slot, name))
                self.assertGreater(np.abs(want - rest).max(), .02, (slot, name))

    def test_every_point_of_the_file_hangs_on_the_bones_the_card_names(self):
        """The card's `szew_szyi` written out again: head 1 from y = .8, 0 at -5.5; the chest from -6, whole at -9.5; the neck the rest."""
        skins = {n['mesh']: n['skin'] for n in self.glb.json['nodes'] if 'mesh' in n}
        self.assertEqual(skins[0], skins[1])  # the neck and the shirt round it on one
        smooth = lambda a, b, y: (lambda k: k * k * (3 - 2 * k))(((y - a) / (b - a)).clip(0, 1))
        for slot in head.SLOTS:
            prim, _, joints, own = self.in_file(slot)
            at, share = (self.glb.array(prim['attributes'][k]) for k in ('JOINTS_0', 'WEIGHTS_0'))
            got = {n: np.where(np.take(np.array(joints), at.astype(int)) == n, share, 0).sum(1) for n in (head.HEAD, head.NECK, head.CHEST)}
            if slot == 'wlosy':  # the body's buffer: the hair stands first in it
                got = {n: v[:sum(len(q.p) for q in own)] for n, v in got.items()}
            top, y = [], np.concatenate([q.p[:, 1] for q in own])
            for q in own:
                top.append(np.asarray(q.bone, float) if not isinstance(q.bone, str) else np.ones(len(q.p)) if q.bone == 'head' else smooth(-5.5, .8, q.p[:, 1]))
            top = np.concatenate(top)
            low = np.concatenate([np.full(len(q.p), q.bone == 'skin' if isinstance(q.bone, str) else False) for q in own]) * smooth(-6., -9.5, y) * (1 - top)
            for name, want in ((head.HEAD, top), (head.CHEST, low), (head.NECK, 1 - top - low)):
                self.assertLess(np.abs(got[name] - want).max(), 1e-3, (slot, name))
        cables = [q for q in self.pieces if q.name == 'kabel']  # and the cable's own numbers run from the housing to the skin
        self.assertGreater(cables[0].bone[:4].min(), .99)
        for cable, port in zip(cables[1:], G['kabel']['do']):
            self.assertAlmostEqual(cable.bone[-1], float(smooth(-5.5, .8, np.array(G['porty'][port][1]))), places=6)
            self.assertLess(cable.bone[-1], .3)

    def test_the_heads_parts_name_the_bones_the_card_gives_them(self):
        """What the test above takes from the pieces: all but the neck's skin, the ports and the cables ride on the head."""
        whole = {'pasmo', 'czepiec', 'ucho', 'jama', 'zeby', 'oko', 'oczodol', 'oprawka', 'szklo', 'mostek', 'zausznik', 'modul', 'plytka', 'gniazdo', 'dlawik'}
        self.assertEqual({q.name: q.bone for q in self.pieces if isinstance(q.bone, str)}, {**dict.fromkeys(whole, 'head'), 'twarz': 'skin'})
        ports = [q for q in self.pieces if q.name == 'port']
        for q, name in zip(ports, G['kabel']['do'], strict=True):  # one weight for the whole port, that of the skin at its middle
            self.assertLess(np.abs(q.bone - head.head_share(np.array([G['porty'][name]]))).max(), 1e-9, name)
        cables = [q for q in self.pieces if q.name == 'kabel']
        self.assertEqual({q.name for q in self.pieces}, whole | {'twarz', 'port', 'kabel'})
        for q in cables:  # letting go of the head all the way down, each branch from where the trunk stops
            self.assertLessEqual(np.diff(q.bone).max(), 1e-9)
            self.assertLess(-np.diff(q.bone).min(), .25)
        for q in cables[1:]:
            self.assertAlmostEqual(q.bone[0], cables[0].bone[-1], places=6)

    def test_the_clothes_and_the_body_of_the_file_hang_on_the_right_bones(self):
        """Each point the donor has too on the donor's bones; what `collar.py` adds never more on the head than the skin at its height."""
        src, place = Glb(os.path.join(head.MODELS, MORI['postac']['cialo'])), head.Placing(G)

        def clothes(glb):
            names, out = [glb.json['nodes'][j]['name'] for j in glb.json['skins'][1]['joints']], {}
            for prim in glb.json['meshes'][1]['primitives']:
                at = {k: glb.array(i).astype(float) for k, i in prim['attributes'].items()}
                w = np.zeros((len(at['POSITION']), len(names)))
                np.add.at(w, (np.arange(len(w))[:, None], at['JOINTS_0'].astype(int)), at['WEIGHTS_0'])
                used = np.unique(glb.array(prim['indices']))
                name = glb.json['materials'][prim['material']]['name']
                p = place.local(at['POSITION'])
                p = collar.drop_shoulders(p) if glb is src and re.search('Tops|SKIN', name) else p
                out.setdefault(name, []).append((np.column_stack([p, at['TEXCOORD_0'] * 50])[used], w[used]))
            return names, {k: [np.concatenate(v) for v in zip(*rows)] for k, rows in out.items()}
        names, ours = clothes(self.glb)
        theirs_names, theirs = clothes(src)
        self.assertEqual(names, theirs_names)
        shared = set(ours) & set(theirs)
        self.assertEqual(len(shared), 4)  # the skin, the shirt, the trousers and the shoes
        for name, (at, w) in ours.items():
            self.assertLess(np.abs(w.sum(1) - 1).max(), 1e-5, name)
            self.assertGreaterEqual(w.min(), 0, name)
            spot = np.unique(at[:, :3].round(3), axis=0, return_inverse=True)[1].ravel()  # points at one place go together: no seam opens
            first = np.unique(spot, return_index=True)[1]
            self.assertLess(np.abs(w - w[first][spot]).max(), 1e-3, name)
            if name not in shared:
                continue
            far, i = cKDTree(theirs[name][0]).query(at)
            old = far < 1e-3
            self.assertLess(np.abs(w[old] - theirs[name][1][i[old]]).max(), 1e-3, name)
            if 'Tops' not in name:
                self.assertTrue(old.all(), name)
                continue
            self.assertGreater(old.sum(), 1000)
            new, p, n = w[~old], at[~old, :3], collar.COLUMNS + 2
            start = len(new) - (12 * n - 3)  # the collar stands last
            above = new[:, names.index(head.HEAD)] - head.head_share(p)
            self.assertLess(above[:start].max(), 1e-3)
            self.assertLess(above[start:].max(), .05)
            # its stand hangs on the chest alone, the leaf passes from the chest to the shirt under it, row by row, and
            # from row 8 on, with the hem turned in (10 and 11), goes as the shirt
            chest = np.eye(len(names))[names.index(head.CHEST)]
            self.assertGreater(new[start:start + 4 * n, names.index(head.CHEST)].min(), .999)
            shirt, cloth = np.concatenate([w[old], new[:start]]), cKDTree(np.concatenate([at[old, :3], p[:start]]))
            for row, part in ((4, .1), (5, .3), (6, .6), (7, .85), (8, 1), (9, 1), (10, 1), (11, 1)):
                edge = slice(start + row * n, start + (row + 1) * n)  # three points of the last row end in no triangle
                far, i = cloth.query(p[edge], k=6)
                near = np.einsum('ij,ijk->ik', 1 / (far + .3), shirt[i]) / (1 / (far + .3)).sum(1, keepdims=True)
                self.assertLess(np.abs(new[edge] - chest * (1 - part) - near * part).max(), LEAF, row)
                if row > 6:  # and the shirt is not all chest there, or the row would prove nothing
                    self.assertGreater(np.abs(near - chest).max(), 3 * LEAF, row)

    def test_the_teeth_stand_just_behind_the_upper_lip(self):
        place = head.Placing(G)
        lip = self.face.lips[0][1:-1]
        prim, _, _, own = self.in_file('detal')
        first = sum(len(q.p) for q in own[:next(i for i, q in enumerate(own) if q.name == 'zeby')])
        teeth, skin = prim, self.in_file('skora')[0]
        for name in (None, *VOWELS):
            q = []
            for p in (teeth, skin):
                v = self.glb.array(p['attributes']['POSITION']).astype(float)
                q.append(place.local(v if name is None else v + self.glb.array(p['targets'][SHAPES.index(name)]['POSITION'])))
            back = q[1][lip][:, 2] - q[0][first:first + 2 * len(lip)][:, 2].reshape(2, -1)
            self.assertGreater(back.min(), .2, name)
            self.assertLess(back[:, len(lip) // 2].max(), .4, name)
            low = (q[1][lip][:, 1] - q[0][first:first + 2 * len(lip)][:, 1].reshape(2, -1)[1])[len(lip) // 2]
            self.assertAlmostEqual(low, -.14 if name in ('u', 'o') else .36, 3, name)  # their edge under the lip's; behind round lips over it: they are not seen

    def at(self, piece, shape, k):
        """The piece's points at `k` of a shape, as the engine blends them."""
        return piece.p + k * (piece.morphs.get(shape, piece.p) - piece.p)

    def seen_through(self, ring, behind):
        """How many rays from ahead, up to 75 degrees aside and 25 from below or above, enter an opening and meet nothing.

        A film over the opening says where a ray enters; one that leaves through it again passes ahead of the lips.
        """
        p, t = behind
        n = len(ring)
        other = ring[(n - np.arange(n)) % n]
        half = n // 2 + 1
        film = np.concatenate([ring[:half], other[:half]])
        cloth = headmesh.grid(2, half)
        k = np.array([(a, b, 1 - a - b) for a, b in ((1 / 3, 1 / 3), (.1, .1), (.8, .1), (.1, .8), (.45, .45), (.1, .45))])
        start = np.einsum('kb,tbc->tkc', k, film[cloth]).reshape(-1, 3)
        out = np.repeat(np.cross(film[cloth[:, 1]] - film[cloth[:, 0]], film[cloth[:, 2]] - film[cloth[:, 0]]), len(k), 0)
        size = np.linalg.norm(out, axis=1)
        out *= np.sign(out[:, 2].sum())
        lost, seen = 0, 0
        full, every = np.concatenate([p, film]), np.concatenate([t, cloth + len(p)])
        for turn in np.radians([-75, -60, -40, -25, 0, 25, 40, 60, 75]):
            for up in np.radians([-25, 0, 25]):
                way = -np.array([np.sin(turn) * np.cos(up), np.sin(up), np.cos(turn) * np.cos(up)])
                facing = (size > 1e-6) & (out @ way < -.05 * size)
                seen += facing.sum()
                lost += int(np.isinf(hits(start[facing] + way * 1e-4, way, full, every)).sum())
        self.assertGreater(seen, 800)
        return lost

    def whole(self, names, shape, k, near=None):
        own = [q for q in self.pieces if q.name in names and (near is None or q.p[:, 0].mean() * near > 0)]
        at = np.cumsum([0] + [len(q.p) for q in own])
        return np.concatenate([self.at(q, shape, k) for q in own]), np.concatenate([q.t + o for q, o in zip(own, at)])

    def test_no_sky_through_the_open_mouth_from_any_side(self):
        ring = openings.mouth_loop(self.face)
        for shape, k in (('a', .3), ('a', .6), *((s, 1) for s in VOWELS)):
            skin = self.at(self.skin, shape, k)[ring]
            self.assertEqual(self.seen_through(skin, self.whole(('jama',), shape, k)), 0, (shape, k))
        back = next(q for q in self.pieces if q.name == 'jama' and len(q.p) == len(ring) + 1)  # its far end is seen from ahead
        a = back.morphs['a'][back.t]
        self.assertGreater(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])[:, 2].min(), 0)
        # and the bag is closed by its own: without its floor the sky shows
        p, t = self.whole(('jama',), 'a', 1)
        self.assertGreater(self.seen_through(self.skin.morphs['a'][ring], (p, t[p[t][:, :, 2].min(1) > p[:, 2].min() + 1.4])), 0)

    def test_no_sky_through_the_corner_of_an_eye(self):
        for sg in (-1, 1):
            ring = self.face.eyes[sg][0]
            ring = np.concatenate([ring[:LID], ring[LID:][::-1]])
            for k in (0, .25, .5, .75):
                skin = self.at(self.skin, 'blink', k)[ring]
                self.assertEqual(self.seen_through(skin, self.whole(('oko', 'oczodol'), 'blink', k, sg)), 0, (sg, k))
            self.assertGreater(self.seen_through(self.skin.p[ring], self.whole(('oko',), 'blink', 0, sg)), 0)  # the wall does it

    def test_a_blink_shuts_the_eye(self):
        for sg in (-1, 1):
            ring = self.face.eyes[sg][0]
            up, low = (self.skin.morphs['blink'][i][:, 1] for i in (ring[1:LID - 1], ring[LID:]))
            self.assertLess((up - low).max(), .03)
            self.assertGreater((up - low).min(), 0)
            self.assertGreater((self.skin.p[ring[1:LID - 1]][:, 1] - self.skin.p[ring[LID:]][:, 1]).max(), .6)  # and open it is open

    def test_the_eyeball_stays_behind_the_skin_all_through_a_blink(self):
        least = {}
        for eye in (q for q in self.pieces if q.name == 'oko'):
            side = 'P' if eye.p[:, 0].mean() > 0 else 'L'
            for k in (0, .25, .5, .75, 1):
                gap = over(spots(eye.t, self.at(eye, 'blink', k)), self.at(self.skin, 'blink', k), self.skin.t)
                least[side, k] = round(float(np.nanmin(gap)), 3)
                self.assertGreater(np.nanmin(gap), .01, (side, k))
            self.assertLess(np.nanmin(gap), .5, side)  # drawn back no further than the lid needs
            back = eye.p[:, 2] - eye.morphs['blink'][:, 2]
            self.assertAlmostEqual(back.min(), G['oko']['galka']['cofniecie_przy_mrugnieciu_cm'])
            self.assertAlmostEqual(back.max(), G['oko']['galka']['cofniecie_przy_mrugnieciu_cm'])
        print('galka za skora (strona, mrugniecie):', least, file=sys.stderr)

    def test_no_triangle_of_the_skin_is_empty_or_turned_by_a_shape(self):
        p, t = self.skin.p, self.skin.t
        face = lambda q: np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]])
        self.assertGreater(np.linalg.norm(face(p), axis=1).min(), 1e-6)
        for name in SHAPES[1:]:
            self.assertGreater((face(p) * face(self.skin.morphs[name])).sum(1).min(), 0, name)

    def test_the_neck_turns_by_its_own_bone(self):
        joints = {n: i for i, n in enumerate((head.HEAD, head.NECK, head.CHEST))}
        w, y = head.weights(self.skin, joints), self.skin.p[:, 1]
        self.assertLess(np.abs(w.sum(1) - 1).max(), 1e-9)
        self.assertGreater(w[(y < -5.2) & (y > -6.3)][:, joints[head.NECK]].min(), .9)
        self.assertGreater(w[y > .8][:, joints[head.HEAD]].min(), .99)
        self.assertGreater(w[y < -9.5][:, joints[head.CHEST]].min(), .99)
        half = w[np.abs(y + 2.35) < .3]  # half way down the neck both share it
        self.assertTrue(((half[:, joints[head.HEAD]] > .35) & (half[:, joints[head.HEAD]] < .65) & (half[:, joints[head.NECK]] > .35)).all())

    def test_the_ports_stand_clear_of_the_collar(self):
        place = head.Placing(G)
        prims = {self.glb.json['materials'][p['material']]['name']: p for p in self.glb.json['meshes'][1]['primitives']}
        tops = next(p for n, p in prims.items() if 'Tops' in n)
        p = place.local(self.glb.array(tops['attributes']['POSITION']).astype(float))
        p = p[np.unique(self.glb.array(tops['indices']))]
        for name in G['kabel']['do']:
            port = np.array(G['porty'][name])
            self.assertGreater(np.linalg.norm(p - port, axis=1).min(), G['porty']['promien'], name)

    def test_the_cable_keeps_out_of_the_skin_and_the_collar_in_the_clips(self):
        place = head.Placing(G)
        runs = [(q, 4) for q in self.pieces if q.name == 'kabel']
        tops = next(p for p in self.glb.json['meshes'][1]['primitives'] if 'Tops' in self.glb.json['materials'][p['material']]['name'])
        p, n = place.local(self.glb.array(tops['attributes']['POSITION']).astype(float)), self.glb.array(tops['attributes']['NORMAL']) * [1, 1, -1]
        t = self.glb.array(tops['indices']).reshape(-1, 3).astype(int)
        t = t[p[t].mean(1)[:, 1] > -14]
        turns, found = cards.cable_clips(G)
        self.assertEqual(found, [])
        got = cableplay.play(runs, self.skin, head.head_share(self.skin.p), (p, t, cableplay.outward(p, n, t)), np.array(G['uklad']['kosc_glowy']), turns, 3)
        print('kabel w klipach:', got, file=sys.stderr)
        self.assertLess(got['w_skorze'][0], .3)
        self.assertLess(got['w_kolnierzu'][0], .3)
        self.assertLess(got['rozciagniecie'][0], STRETCH)
        self.assertGreater(got['rozciagniecie'][0], .2)  # it does play the clips


class Lips(unittest.TestCase):
    """The shapes of a blink and of the vowels on the face as it is computed, before any file: two seconds."""

    @classmethod
    def setUpClass(cls):
        cls.face = Face(Sculpt(G), paint.Atlas(MORI))
        cls.skin = cls.face.skin()

    def test_expressions_leave_the_brows_and_the_mouths_corners(self):
        p = self.skin.p
        brow = (p[:, 1] > 13.4) & (p[:, 2] > 3)
        self.assertGreater(brow.sum(), 40)
        for name in SHAPES:
            self.assertLess(np.abs(self.skin.morphs[name] - p)[brow].max(), 1e-9, name)
        upper, lower = self.face.lips
        self.assertEqual([upper[0], upper[-1]], [lower[0], lower[-1]])  # one point a corner: no gap can open there
        middle = len(upper) // 2
        opening = {k: self.skin.morphs[k][upper[middle], 1] - self.skin.morphs[k][lower[middle], 1] for k in SHAPES[1:]}
        for name, open_ in opening.items():
            self.assertGreater(open_, .3, name)
            self.assertLess(np.linalg.norm(self.skin.morphs[name][upper] - p[upper], axis=1).max(), .75, name)
        self.assertGreater(opening['a'], 1.2)
        self.assertLess(opening['a'], 1.9)  # a word, not a yawn
        self.assertEqual(max(opening, key=opening.get), 'a')
        self.assertGreater(opening['e'], 1.5 * opening['i'])  # and the two do not look the same
        self.assertGreater(opening['o'], 2 * opening['u'])
        wide = {k: np.ptp(self.skin.morphs[k][upper][:, 0]) / np.ptp(p[upper][:, 0]) for k in SHAPES[1:]}
        self.assertTrue(wide['o'] < .80 and wide['u'] < .76 and min(wide[k] for k in 'aie') > .9, wide)
        smile = lambda q: q[upper[[0, -1]], 1].mean() - q[upper[middle], 1]
        drop = {k: smile(self.skin.morphs[k]) - smile(p) for k in SHAPES[1:]}
        self.assertTrue(-.45 < drop['o'] < -.3 < drop['u'] < -.2 and max(abs(drop[k]) for k in 'aie') < .02, drop)  # round lips do not smile

    def test_round_lips_cover_the_teeth_and_the_others_show_them(self):
        """Their edge under the middle of the upper lip: 3.6 mm at rest and in a word; in "u" and "o" they go up behind it."""
        teeth, lip = openings.teeth(self.face, self.skin), self.face.lips[0][1:-1]
        for name in SHAPES[1:]:
            low = self.skin.morphs[name][lip][:, 1] - teeth.morphs[name].reshape(2, -1, 3)[1, :, 1]
            with self.subTest(name):
                self.assertAlmostEqual(low[len(lip) // 2], -.14 if name in ('u', 'o') else .36, 3)


class Parts(unittest.TestCase):
    def test_one_triangle_over_a_limit_fails_the_run(self):
        said = lambda n: {'trojkaty': {'wlosy': {'jest': n, 'limit': 3000}, 'usta': {'jest': 64, 'limit': None}}}
        self.assertEqual([head.over(said(n)) for n in (2999, 3000, 3001)], [[], [], ['wlosy']])

    def test_play_sees_stretch_and_depth(self):
        # a plate at x = 0 facing +x, and a straight cable along y whose lower half hangs still
        y, z = np.meshgrid(np.linspace(-6, 6, 13), np.linspace(-6, 6, 13))
        wall = headmesh.Piece('twarz', 'skora', np.stack([0 * y.ravel(), y.ravel(), z.ravel()], 1), headmesh.grid(13, 13), (0, 0), np.tile([1., 0, 0], (169, 1)))
        still = np.zeros(169)
        ys = np.linspace(-3, 3, 9)
        ring = lambda x: np.concatenate([[[x + .2, v, 0], [x, v, .2], [x - .2, v, 0], [x, v, -.2]] for v in ys])
        for x, inside in ((.25, False), (.15, True)):
            cable = headmesh.Piece('kabel', 'detal', ring(x), headmesh.grid(9, 4), (0, 0), np.tile([1., 0, 0], (36, 1)), np.repeat(np.linspace(0, 1, 9), 4))
            far = (wall.p + [50, 0, 0], wall.t, np.ones(len(wall.t)))
            sign = cableplay.outward(wall.p, wall.n, wall.t)
            rest = cableplay.play([(cable, 4)], wall, still, far, np.zeros(3), {'rest': [[0, 0, 0, 1]]})
            self.assertEqual(rest['w_skorze'][0] > 0, inside)
            self.assertEqual(rest['rozciagniecie'][0], 0)
            self.assertTrue((sign == sign[0]).all())
        # over a hem turned in under itself the cable is outside, whichever of its two sides lies a hair nearer
        hem = np.array([[0, y, z] for y in (-6., 0.) for z in (-6., 0., 6.)] + [[-.4, -.05, z] for z in (-6., 0., 6.)])
        sides = headmesh.grid(3, 3)
        way = np.concatenate([np.tile([1., 0, 0], (4, 1)), np.tile([0, 1., 0], (4, 1))])
        flat = np.cross(hem[sides[:, 1]] - hem[sides[:, 0]], hem[sides[:, 2]] - hem[sides[:, 0]])
        sign = np.sign((flat * way).sum(1))
        above, below = np.array([[-.05, .5, 0.], [.3, .01, 0.]]), np.array([[-.3, -.5, 0.]])
        for order in (slice(None), slice(None, None, -1)):
            self.assertLess(cableplay.depths(above, hem, sides[order], sign[order]).max(), 0)
            self.assertGreater(cableplay.depths(below, hem, sides[order], sign[order]).min(), 0)
        s = np.sin(np.radians(20))
        turned = cableplay.play([(cable, 4)], wall, still, far, np.array([0, -9., 0]), {'nod': [[s, 0, 0, np.cos(np.radians(20))]]})
        self.assertGreater(turned['rozciagniecie'][0], .1)

    def test_the_hash_is_the_generators(self):
        with open(os.path.join(os.path.dirname(HERE), 'shapes.py'), encoding='utf-8') as fh:  # it needs Blender to import
            text = re.search(r'^def hashf.*?(?=^\S)', fh.read(), re.S | re.M)[0]
        theirs = {}
        exec(text, theirs)
        for a in ((1,), (3, 4), (7, 0, 2)):
            self.assertEqual(headmesh.hashf(*a), theirs['hashf'](*a))

    def test_nothing_is_drawn_at_random(self):
        for name in OWN:
            with open(os.path.join(HERE, name + '.py'), encoding='utf-8') as fh:
                self.assertIsNone(re.search(r'\brandom\b|\btime\b|datetime|uvsphere', fh.read()), name)

    def test_the_files_colours_are_the_ones_the_game_shows_as_the_cards(self):
        grey = lambda v: np.full((1, 1, 3), v, np.uint8)
        for channel in range(3):  # the measured pairs, there and back
            for seen, file in list(zip(paint.SEEN[channel], paint.FILE))[:-1]:
                self.assertEqual(paint.film(grey(seen))[0, 0, channel], file)
        skin = np.array([headmesh.rgb(MORI['paleta']['skin'])], np.uint8)
        got = paint.film(skin)[0]
        self.assertTrue((got[1:] > skin[0][1:] + 5).all())  # green and blue lifted: the orange of the first sheet
        self.assertLess(np.ptp(got.astype(int)), np.ptp(skin.astype(int)))

    def test_the_hairline_is_ragged_and_never_steps_far(self):
        lam = np.linspace(-66, 66, 200)
        a, b = hair.ragged(lam, 65), hair.ragged(lam, 66)
        self.assertGreater(np.ptp(a), 2)
        self.assertLess(np.abs(a).max(), 3.21)
        self.assertGreater(np.abs(a - b).max(), .5)
        self.assertGreater(np.abs(a - a[::-1]).max(), .5)  # his left is not his right
        self.assertEqual(hair.ragged(np.array([0.]), 65)[0], 0)

    def test_every_vowel_opens_or_moves_the_lips(self):
        self.assertEqual(set(SHAPES), {'blink', *VOWELS})


if __name__ == '__main__':
    unittest.main(verbosity=1)
