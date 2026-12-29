"""Tests of the apron's sheet on chains of bones (ADR-0132 E3f), read back from the files; numpy, scipy, Pillow, Node; a few minutes.

    python3 -I tools/blender/garments/test/test_chains.py [Numbers|Files]

`Files` builds Mori with the still sheet and twice on chains, once without a word of the sheet. How the chains move is the engine's:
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
from scipy.spatial import cKDTree  # noqa: E402

import apron  # noqa: E402
import chains  # noqa: E402
import garmentbuild  # noqa: E402
import garmentcheck as gc  # noqa: E402
import gcard  # noqa: E402
import layers  # noqa: E402
import pieces  # noqa: E402
import ruch  # noqa: E402
from headmesh import grid  # noqa: E402
from panels import Element  # noqa: E402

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
    def test_a_point_hangs_on_the_joints_beside_it(self):
        at = net()
        rows = ((.14, .95, {0: 1}), (0, .95, {0: .0625, 4: .875, 8: .0625}), (.07, .95, {0: .5, 4: .5}), (.14, .9, {0: .5, 1: .5}), (0, .85, {1: .125, 5: .75, 9: .125}), (-.035, .6, {3: .03125, 7: .6875, 11: .28125}), (.3, .6, {3: 1}))
        got = chains.shares(at, np.array([[x, y, -.1] for x, y, _ in rows]))
        for (x, y, own), row in zip(rows, got):
            with self.subTest(x=x, y=y):
                self.assertEqual({int(i): round(float(row[i]), 6) for i in np.flatnonzero(row > 1e-9)}, own)

    def test_the_middle_fold_is_a_curve_below_the_belt_only(self):
        for s, r, want in ((1, 0, (0, 1, 0)), (1, .5, (.0625, .875, .0625)), (1, .9, (.1125, .775, .1125)), (1, 1, (.125, .75, .125)), (1, 3, (.125, .75, .125)), (1.5, 2, (0, .5, .5)), (.75, 2, (.28125, .6875, .03125))):
            with self.subTest(s=s, r=r):
                self.assertTrue(np.allclose(chains.rounded_over(s, r), want), chains.rounded_over(s, r))
        at, p = net(), np.array([[x, .65, -.1] for x in np.linspace(.14, -.14, 29)])
        curve = chains.shares(at, p).reshape(29, CHAINS, -1).sum(2)
        s = np.linspace(0, 2, 29)[:, None]
        straight = np.maximum(0, 1 - np.abs(s - np.arange(3)))
        self.assertTrue(np.allclose(curve.sum(1), 1))
        away = np.array([.3, 0, .3])  # the middle chain hangs 30 cm behind the two beside it
        bend = lambda w: np.abs(np.diff(w @ away, 2)).max()
        self.assertLess(bend(curve), bend(straight) / 5)
        self.assertTrue(np.allclose(curve[:7], straight[:7]) and np.allclose(curve[-7:], straight[-7:]))

    def test_a_notched_hem_is_drawn_over_in_one_curve_with_its_turned_in_edge(self):
        rows, cols = apron.BIB
        x, y = np.meshgrid(np.linspace(.16, -.16, cols), np.linspace(1.4, .6, rows))
        p = np.stack([x, y, -.15 - x ** 2], 2)
        p[-3:, cols // 2, 1:] += [.01, .02]  # the notch
        flat = p.copy()
        p = np.concatenate([p.reshape(-1, 3), p[-1] + [0, .004, .003]])
        sheet = SimpleNamespace(p=p.copy())
        chains.even(sheet)
        net = sheet.p[:rows * cols].reshape(rows, cols, 3)
        bend = lambda q: np.abs(np.diff(q[..., 1:], 2, axis=-2)).max()
        for row in (-1, -2):  # drawn over whole
            self.assertLess(bend(net[row]), bend(flat[row]) / 5)
        self.assertTrue(np.array_equal(net[:-len(chains.EVEN)], flat[:-len(chains.EVEN)]) and np.array_equal(net[..., 0], flat[..., 0]))
        self.assertTrue(np.allclose(sheet.p[-cols:] - net[-1], [0, .004, .003]))

    def test_a_leg_is_so_thick_that_the_asked_share_of_its_front_stays_inside(self):
        turn = np.linspace(0, 2 * np.pi, 49)[:-1]
        thick = np.where(np.cos(turn) > .96, .08, .06)  # a ridge down its front, a third of what the sheet can touch
        ring = lambda y: np.column_stack([.1 + thick * np.sin(turn), np.full(48, y), -thick * np.cos(turn)])
        p = np.concatenate([ring(y) for y in np.linspace(1, .6, 21)])
        k = np.arange(48)
        t = np.concatenate([np.column_stack(q) + 48 * r for r in range(20) for q in ((k, (k + 1) % 48, k + 48), ((k + 1) % 48, (k + 1) % 48 + 48, k + 48))])
        a, b = np.array([.1, 1, 0]), np.array([.1, .6, 0])
        half, most = (chains.thick(p, t, a, b, (share, share)) for share in (50, 90))
        self.assertTrue(np.allclose(half, .06, atol=.002), half)
        self.assertTrue(np.allclose(most, .078, atol=.002), most)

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

    def test_the_net_gets_no_point_between_columns_two_centimetres_apart(self):
        for apart, finer in ((.019, False), (.021, True)):
            x, y = (k.ravel() for k in np.meshgrid(np.arange(-2, 3) * apart, [.7, .6]))
            t = np.concatenate([[[i, i + 6, i + 1], [i, i + 5, i + 6]] for i in range(4)])
            e = SimpleNamespace(p=np.column_stack([x, y, 0 * x]), t=t, n=np.tile([0, 0, 1.0], (10, 1)), w=np.eye(10), edge=x.copy(), shade=y.copy())
            self.assertEqual(len(chains.denser(e).t) > len(t), finer, apart)

    def test_a_pocket_lies_two_millimetres_at_most_over_the_sheets_own_points(self):
        x, y = (k.ravel() for k in np.meshgrid(np.linspace(-.2, .2, 9), np.linspace(1.2, .8, 9)))
        for thick, over in ((1, .001), (1.9, .0019), (2.1, .002), (5, .002)):
            sheet = Element('przod', 'fartuch', np.column_stack([x, y, 0 * x]), np.tile([0, 0, -1.0], (81, 1)), np.eye(81), grid(9, 9))
            e = pieces.on_net('kieszen', 'fartuch', sheet, 9, 9, {'srodek_mm': [0, 1000], 'rozmiar_mm': [200, 200], 'grubosc_mm': thick, 'luz_mm': 3})
            with self.subTest(thick=thick):
                net = e.p[:25]
                self.assertAlmostEqual(-net[0, 2], over, 9)
                self.assertAlmostEqual(-net[12, 2], over + .003, 9)
                np.testing.assert_allclose(sheet.p[e.on][:, :2], e.p[:, :2], atol=1e-9)
                np.testing.assert_array_equal(e.w, sheet.w[e.on])

    def test_the_triangles_before_the_sheet_are_counted_anew_when_some_are_cut(self):
        e = Element('troczek', 'pasek', np.zeros((9, 3)), np.zeros((9, 3)), np.ones((9, 1)), grid(3, 3))
        self.assertEqual(e.ahead, 0)
        e.ahead = 3
        gone = np.isin(np.arange(8), (0, 6))
        self.assertEqual((layers.compact(e, gone).ahead, len(e.t)), (2, 6))
        self.assertEqual((layers.compact(e, np.arange(6) >= 4).ahead, len(e.t)), (0, 4))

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
        for more in ((), ('--plachta', garmentbuild.CHAINS), ('--polaczone',), ('--plachta', garmentbuild.STILL, '--polaczone')):
            self.assertEqual(faults('--ubrania', 'koszula,fartuch', *more), [], more)
        for more in (('--ubrania', 'koszula', '--plachta', garmentbuild.CHAINS), ('--ubrania', 'koszula,fartuch', '--plachta', garmentbuild.CHAINS, '--polaczone')):
            self.assertEqual(len(faults(*more)), 1, more)

    def test_an_apron_hangs_on_chains_unless_it_cannot(self):
        def cloth(*more):
            return garmentbuild.asked(['--card', CARD, '--out', 'x.vrm', *more])[0].plachta
        self.assertEqual(cloth('--ubrania', 'koszula,fartuch'), garmentbuild.CHAINS)
        for more in (('--ubrania', 'koszula'), ('--ubrania', 'koszula,fartuch', '--polaczone'), ('--ubrania', 'koszula,fartuch', '--plachta', garmentbuild.STILL)):
            self.assertEqual(cloth(*more), garmentbuild.STILL, more)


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

    def test_without_a_word_the_sheet_hangs_on_chains_and_the_still_file_knows_none(self):
        blob = {}
        for kind, path in self.path.items():
            with open(path, 'rb') as fh:
                blob[kind] = fh.read()
        self.assertEqual(blob['dzis'], blob[garmentbuild.CHAINS])
        self.assertNotIn(b'J_Sheet', blob[garmentbuild.STILL])
        self.assertNotIn(b'"sheets"', blob[garmentbuild.STILL])

    def test_the_waist_straps_stitched_squares_go_where_the_sheet_hangs(self):
        count = {k: dict(next(q['extras']['elementy'] for m in b.glb.json['meshes'] for q in m['primitives'] if m['name'].endswith('_fartuch') and 'troczek' in dict(q['extras']['elementy']))) for k, b in self.body.items()}
        self.assertEqual(count[garmentbuild.STILL]['troczek'] - count[garmentbuild.CHAINS]['troczek'], 48)  # two of 24 triangles: a corner of one stood out of the sheet like a tear
        self.assertEqual(count[garmentbuild.STILL]['szelka_L'], count[garmentbuild.CHAINS]['szelka_L'])

    def test_the_copies_alone_are_the_still_sheet_and_the_joints_as_much_again(self):
        still, moved = self.body[garmentbuild.STILL], self.body[garmentbuild.CHAINS]
        # the net's own points; the finer net adds its points after them
        own, there = self.sheet(garmentbuild.STILL), self.sheet(garmentbuild.CHAINS)
        off = np.linalg.norm(still.p[own] - moved.p[there], axis=1)
        self.assertLess(off.max(), .02)
        self.assertEqual(off[:-len(chains.EVEN) * apron.BIB[1]].max(), 0)
        a, b = whole(still, own), whole(moved, there)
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
        for kind in (garmentbuild.CHAINS,):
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
        entry = sheet_of(self.body[garmentbuild.CHAINS])
        radii = np.array([leg['radius'] for leg in entry['legs']])
        self.assertTrue(((radii > .05) & (radii < .13)).all(), radii)
        self.assertTrue(.0185 < entry['room'] < .022 and entry['grip'] == .1 and entry['fold'] == .75, entry)

    def test_a_raised_thigh_is_flat_over_its_bone_and_broad_beside_it(self):
        entry = sheet_of(self.body[garmentbuild.CHAINS])
        for leg in entry['legs']:
            bent, name = leg['bent'], leg['bone']
            low = np.subtract([bent['from'], bent['to']], [leg['from'], leg['to']])
            self.assertTrue(np.allclose(low[:, :2], 0), name)  # straight behind the bone
            top = np.array(bent['radius']) - low[:, 2]  # over the bone, where the sheet lies
            with self.subTest(name):
                if name.endswith('UpperLeg'):
                    self.assertEqual(leg['over'], 'J_Bip_C_Hips')
                    # four and a half centimetres over the bone near the hip, seven and a half near the knee; about the bone itself it was 7.7 and 8.7, and the sheet stood off like a roof with a horn
                    self.assertTrue(.04 < top[0] < .051 and .071 < top[1] < .083, top)
                    self.assertTrue(.10 < bent['radius'][0] < .125 and .10 < bent['radius'][1] < .115, bent)
                else:
                    self.assertTrue(np.allclose(low, 0) and np.abs(np.subtract(leg['radius'], bent['radius'])).max() < .006, name)

    def test_the_hem_turned_in_lies_close_behind_the_sheet_where_it_folds_over_a_thigh(self):
        b = self.body[garmentbuild.CHAINS]
        face = np.unique(b.t[gc.sheet(b)])
        hem = np.setdiff1d(np.unique(b.t[(b.layer == 'fartuch') & (b.piece == 'przod')]), face)
        far = cKDTree(b.p[face]).query(b.p[hem])[0] * 1000
        belt = np.array(sheet_of(b)['rest'])[:, chains.HELD - 1, 1]
        fold = (b.p[hem, 1] > belt.min() - .01) & (b.p[hem, 1] < belt.max() + .01)
        self.assertTrue(.4 < far[fold].min() < far[fold].max() < 2.5, far[fold])  # millimetres: with the whole 5.0 it came before the sheet of one who crouches, 0.45 cm2
        self.assertGreater(far[~fold].max(), 4.5)

    def test_a_row_more_stays_in_the_aprons_limit_and_its_hem_has_no_corner(self):
        count = {k: int((b.layer == 'fartuch').sum()) for k, b in self.body.items()}
        still, moved = count[garmentbuild.STILL], count[garmentbuild.CHAINS]
        self.assertEqual([len(ruch.hem(self.body[k])) for k in (garmentbuild.STILL, garmentbuild.CHAINS)], [7, 9])  # two more of the middle than the still one: eleven, with those between columns 11 mm apart, took Mori over the figure's limit
        self.assertTrue(still + 40 < moved + 48 <= LIMIT, count)  # the net's finer middle, against the strap's two squares left out
        corner = {k: ruch.corner(b.p[ruch.hem(b)]) for k, b in self.body.items()}
        self.assertLess(corner[garmentbuild.CHAINS], 5, corner)  # measured 3; with the notch it learnt 27
        self.assertGreater(corner[garmentbuild.STILL], 20, corner)


if __name__ == '__main__':
    unittest.main()
