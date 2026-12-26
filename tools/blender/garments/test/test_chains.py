"""Tests of the apron's sheet on chains of bones (ADR-0132 E3f), read back from the files; numpy, scipy, Pillow, Node; a few minutes.

    python3 -I tools/blender/garments/test/test_chains.py [Numbers|Files]

`Files` builds Mori three times: with the still sheet of today, with chains, and with chains and a row of points more. How the chains move is the engine's:
`packages/engine/test/sheet-chains.test.ts`.
"""
import contextlib
import io
import os
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace

HERE = os.path.dirname(os.path.abspath(__file__))
CHARACTERS = os.path.join(HERE, '..', '..', 'characters')
sys.path[:0] = [os.path.join(HERE, '..'), CHARACTERS]
import numpy as np  # noqa: E402

import apron  # noqa: E402
import chains  # noqa: E402
import garmentbuild  # noqa: E402
import garmentcheck as gc  # noqa: E402
import gcard  # noqa: E402
import ruch  # noqa: E402

CARD = os.path.join(CHARACTERS, 'chars', 'mori', 'karta.json')
CHAINS, JOINTS = 3, 4
LIMIT = gcard.read('garments')['fartuch']['limit_trojkatow']


def sheet_of(body):
    return body.glb.json['extras']['sheets'][0]


def whole(body, own):
    """The weights of some points over all the bones: a file has the four or eight heaviest."""
    out = np.zeros((len(own), len(body.names)))
    np.add.at(out, (np.arange(len(own))[:, None], body.j[own]), body.w[own])
    return out


def net():
    """Three chains of six points, 10 cm down and 14 cm across, and the first of them on his left."""
    return np.array([[[x, 1.1 - .1 * r, -.15] for r in range(6)] for x in (.14, 0, -.14)])


class Numbers(unittest.TestCase):
    def test_a_point_hangs_whole_on_the_joints_beside_it(self):
        at = net()
        rows = ((.14, .95, {0: 1}), (0, .95, {4: 1}), (.07, .95, {0: .5, 4: .5}), (0, .9, {4: .5, 5: .5}), (0, .85, {5: 1}), (-.035, .6, {7: .75, 11: .25}), (.3, .6, {3: 1}))
        got = chains.shares(at, np.array([[x, y, -.1] for x, y, _ in rows]))
        for (x, y, own), row in zip(rows, got):
            with self.subTest(x=x, y=y):
                self.assertEqual({int(i): round(float(row[i]), 6) for i in np.flatnonzero(row > 1e-9)}, own)

    def test_the_middle_fold_is_a_curve_below_the_belt_only(self):
        for s, r, want in ((1, 0, (0, 1, 0)), (1, .5, (.0625, .875, .0625)), (1, .9, (.1125, .775, .1125)), (1, 1, (.125, .75, .125)), (1, 3, (.125, .75, .125)), (1.5, 2, (0, .5, .5)), (.75, 2, (.28125, .6875, .03125))):
            with self.subTest(s=s, r=r):
                self.assertTrue(np.allclose(chains.rounded_over(s, r), want), chains.rounded_over(s, r))
        at, p = net(), np.array([[x, .65, -.1] for x in np.linspace(.14, -.14, 29)])
        straight, curve = (chains.shares(at, p, more).reshape(29, CHAINS, -1).sum(2) for more in (False, True))
        self.assertTrue(np.allclose(curve.sum(1), 1))
        away = np.array([.3, 0, .3])  # the middle chain hangs 30 cm behind the two beside it
        bend = lambda w: np.abs(np.diff(w @ away, 2)).max()
        self.assertLess(bend(curve), bend(straight) / 5)
        self.assertTrue(np.allclose(curve[:7], straight[:7]) and np.allclose(curve[-7:], straight[-7:]))

    def test_the_middle_chain_ends_as_high_as_the_hem_beside_it(self):
        flat, low = net(), net()
        low[1, 2:, 1] -= np.array([.005, .01, .015, .02])
        beside = np.zeros((2, 6, 3))
        beside[:, -1, 1] = -(low[0, -1, 1] + low[1, -1, 1]) / 2 + flat[0, -1, 1]  # the hem half-way lies as high as at the sides
        self.assertTrue(np.allclose(chains.level(low, beside), flat))
        beside[:, -1, 1] -= .05  # lower than the middle's own end: a chain is never let down
        self.assertTrue(np.array_equal(chains.level(low, beside), low))

    def test_only_what_is_under_the_belts_points_hangs(self):
        p = np.array([[0, y, 0] for y in (1.1, 1.0, .998, .996, .7)])
        self.assertEqual(chains.loose(net(), p).tolist(), [False, False, False, True, True])

    def test_the_finer_net_leaves_the_cloth_where_it_is_and_has_no_gap(self):
        x, y = (k.ravel() for k in np.meshgrid(np.linspace(-.18, .18, 13), np.linspace(1.0, .6, 9)))
        k = np.arange(117).reshape(9, 13)
        t = np.concatenate([np.column_stack([a.ravel() for a in q]) for q in ((k[:-1, :-1], k[1:, 1:], k[:-1, 1:]), (k[:-1, :-1], k[1:, :-1], k[1:, 1:]))])
        p = np.column_stack([x, y, 0 * x])
        e = SimpleNamespace(p=p, t=t, n=np.tile([0, 0, 1.0], (117, 1)), w=np.eye(117), edge=x.copy(), shade=y.copy())
        turned = lambda p, t: np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])[:, 2]
        before = turned(p, t)
        chains.denser(e)
        after = turned(e.p, e.t)
        self.assertGreater(len(e.t), len(t) + 40)
        self.assertAlmostEqual(after.sum(), before.sum())
        self.assertGreater((after * np.sign(before[0])).min(), 0)
        self.assertTrue(np.allclose(e.w @ p, e.p))
        # new points only in the low middle, and each edge inside the sheet has two triangles: an edge with one point more on one side would gape
        new = e.p[117:]
        self.assertTrue((new[:, 1] < chains.LOW).all() and (np.abs(new[:, 0]) < chains.NARROW).all())
        edges, count = np.unique(np.sort(np.concatenate([e.t[:, [0, 1]], e.t[:, [1, 2]], e.t[:, [2, 0]]]), axis=1), axis=0, return_counts=True)
        rim = np.array([any(np.ptp(e.p[pair][:, c]) < 1e-9 and np.isclose(abs(e.p[pair][0, c] - m), h) for c, m, h in ((0, 0, .18), (1, .8, .2))) for pair in edges])
        self.assertEqual(set(count[rim]), {1})
        self.assertEqual(set(count[~rim]), {2})

    def test_a_shake_is_a_change_of_the_way_not_the_way(self):
        even = np.array([[[k * .01, 0, 0]] for k in range(5)])
        self.assertAlmostEqual(ruch.shaken(even).max(), 0)
        even[2] += [0, .003, 0]
        self.assertAlmostEqual(ruch.shaken(even).max(), 6)

    def test_a_hems_corner_is_its_sharpest_one(self):
        line = np.array([[0, 0, 0], [1, 0, 0], [2, 0, 1], [3, 0, 1], [3, 1, 1.0]])
        self.assertAlmostEqual(ruch.corner(line), 90)
        self.assertAlmostEqual(ruch.corner(line[:4]), 45)
        self.assertAlmostEqual(ruch.corner(line[:2].tolist() + [[5, 0, 0]]), 0)

    def test_chains_are_refused_without_an_apron_and_in_one_mesh(self):
        def faults(*more):
            with contextlib.redirect_stderr(io.StringIO()):
                return garmentbuild.asked(['--card', CARD, '--out', 'x.vrm', *more])[3]
        self.assertEqual(faults('--ubrania', 'koszula,fartuch', '--plachta', 'lancuszki'), [])
        self.assertEqual(faults('--ubrania', 'koszula,fartuch', '--polaczone'), [])
        for more in (('--ubrania', 'koszula', '--plachta', 'lancuszki'), ('--ubrania', 'koszula,fartuch', '--plachta', 'lancuszki-rzad', '--polaczone')):
            self.assertEqual(len(faults(*more)), 1, more)


class Files(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        run = lambda *command: subprocess.run([sys.executable, '-I', *command], check=True, capture_output=True)
        head = os.path.join(folder.name, 'glowa.vrm')
        run(os.path.join(CHARACTERS, 'head.py'), '--card', CARD, '--out', head)
        cls.path = {k: os.path.join(folder.name, f'{k}.vrm') for k in ('dzis', *garmentbuild.PLACHTY)}
        with ThreadPoolExecutor(2) as pool:
            list(pool.map(lambda kind: run(os.path.join(HERE, '..', 'garmentbuild.py'), '--card', CARD, '--ubrania', 'koszula,spodnie,fartuch', '--baza', head, '--out', cls.path[kind],
                                           *(() if kind == 'dzis' else ('--plachta', kind))), cls.path))
        cls.body = {k: gc.Ubrany(v) for k, v in cls.path.items()}

    def sheet(self, kind):
        return ruch.front(self.body[kind])

    def test_without_a_word_the_sheet_is_the_still_one_and_the_file_knows_no_chains(self):
        with open(self.path['dzis'], 'rb') as a, open(self.path['stala'], 'rb') as b:
            same = a.read()
            self.assertEqual(same, b.read())
        self.assertNotIn(b'J_Sheet', same)
        self.assertNotIn(b'"sheets"', same)

    def test_the_copies_alone_are_the_still_sheet_and_the_joints_as_much_again(self):
        still, moved = self.body['stala'], self.body['lancuszki']
        own = self.sheet('stala')
        self.assertTrue(np.allclose(still.p[own], moved.p[own], atol=1e-6))
        a, b = whole(still, own), whole(moved, own)
        joints = b[:, [n.startswith('J_Sheet_przod_') and 'Bip' not in n for n in moved.names]]
        self.assertEqual(joints.shape[1], CHAINS * JOINTS)
        hangs = joints.sum(1)
        self.assertTrue(np.all((np.abs(hangs - .5) < 1e-6) | (hangs == 0)))
        self.assertGreater((hangs > 0).sum(), 100)
        for k, name in enumerate(moved.names):
            if 'J_Sheet_przod_J_' in name:
                bone = name.removeprefix('J_Sheet_przod_')
                twice = np.where(hangs > 0, 2 * b[:, k], b[:, moved.names.index(bone)])
                self.assertTrue(np.allclose(twice, a[:, still.names.index(bone)], atol=1e-5), name)

    def test_a_joint_and_a_copy_stand_where_the_file_says(self):
        for kind in garmentbuild.PLACHTY[1:]:
            body = self.body[kind]
            entry = sheet_of(body)
            place = {n: -b[3, :3] for n, b in zip(body.names, body.binds)}
            with self.subTest(kind):
                self.assertEqual(np.array(entry['rest']).shape, (CHAINS, JOINTS + chains.HELD, 3))
                for chain, rest in zip(entry['joints'], entry['rest']):
                    long = [np.linalg.norm(np.diff(x, axis=0), axis=1).sum() for x in (rest[chains.HELD - 1:-1], [place[name] for name in chain])]
                    self.assertAlmostEqual(long[0] / long[1], 1, delta=.03)  # the middle one is drawn up
                    self.assertTrue(np.allclose(place[chain[0]], rest[chains.HELD - 1], atol=2e-6), chain)
                for node, bone in entry['copies']:
                    self.assertTrue(np.allclose(place[node], place[bone], atol=2e-6), node)
                # what holds a point gives its own place back in the file's pose
                for chain, hold in zip(entry['joints'], entry['hold']):
                    for name, parts in zip(chain, hold[chains.HELD - 1:]):
                        self.assertAlmostEqual(sum(h['share'] for h in parts), 1, places=5)
                        self.assertTrue(np.allclose(sum(h['share'] * (place[h['bone']] + h['at']) for h in parts), place[name], atol=1e-5), name)

    def test_the_legs_are_as_thick_as_legs_and_the_sheet_hangs_outside_them(self):
        entry = sheet_of(self.body['lancuszki'])
        radii = np.array([leg['radius'] for leg in entry['legs']])
        self.assertTrue(((radii > .05) & (radii < .13)).all(), radii)
        self.assertTrue(.022 < entry['room'] < .026 and 0 < entry['grip'] < 1 and .3 < entry['fold'] < .9, entry)

    def test_a_row_more_stays_in_the_aprons_limit(self):
        count = {k: int((b.layer == 'fartuch').sum()) for k, b in self.body.items()}
        self.assertEqual(count['lancuszki'], count['stala'])
        self.assertEqual([len(ruch.hem(self.body[k])) for k in ('stala', 'lancuszki', 'lancuszki-rzad')], [7, 7, 11])
        self.assertTrue(count['stala'] + 40 < count['lancuszki-rzad'] <= LIMIT, count)


if __name__ == '__main__':
    unittest.main()
