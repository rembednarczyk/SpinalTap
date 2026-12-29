"""Tests of a whole figure of the generator, Mori (ADR-0132 E4): his neck sewn to his head, his hands, his boots, one file; numpy, scipy, Pillow, Node.

    python3 -I tools/blender/garments/test/test_whole.py [Numbers|Steps|Files|Poses] [--zapisz]

`Numbers` in a second; `Steps`, the parts made in this process, in ten or so (four with SEKI_GLOWA=<file>, a head `head.py --hair A` has written);
`Files`, two whole builds, in a minute; `Poses`, the game's clips, in some three. The engine's own tests (`packages/engine/test/whole-figure*.test.ts`) take the
file as it is built, `whole-figure.glb`: `Steps` and `Files` say when it is no longer what is built here, and `--zapisz` writes it anew. What a build refuses: `test_built.py`.
"""
import copy
import json
import os
import shutil
import subprocess
import sys
import tempfile
import types
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
CHARACTERS = os.path.join(HERE, '..', '..', 'characters')
ENGINES = os.path.join(HERE, '..', '..', '..', '..', 'packages', 'engine', 'test', 'whole-figure.glb')
sys.path[:0] = [HERE, os.path.join(HERE, '..'), CHARACTERS, os.path.join(CHARACTERS, 'test')]
import numpy as np  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

import collar  # noqa: E402
import finish  # noqa: E402
import garmentbuild  # noqa: E402
import garmentcheck as gc  # noqa: E402
import gcard  # noqa: E402
import hands  # noqa: E402
import karta  # noqa: E402
import neckseam  # noqa: E402
import shoes  # noqa: E402
import tailor  # noqa: E402
from bodies import in_clips  # noqa: E402
from glb import Glb  # noqa: E402
from panels import lent, loops  # noqa: E402

CARD = os.path.join(CHARACTERS, 'chars', 'mori', 'karta.json')
WORN = 'koszula,buty,spodnie,fartuch'
SAME = 2e-6  # metres, and parts of a normal and of a weight: the file's numbers are of 32 bits
ORDER_CM, PATCH_CM2 = .9, 4.0  # as in `test_garments.py`: a lower layer ahead of a higher one, and its widest patch seen
OUT_CM = 1.0  # ADR-0132: the skin out of the clothes in the clips


def run(command):
    done = subprocess.run(command, capture_output=True, text=True)
    if done.returncode:
        raise AssertionError(done.stdout + done.stderr)


def head_in(folder):
    if os.environ.get('SEKI_GLOWA'):
        return os.environ['SEKI_GLOWA']
    out = os.path.join(folder, 'glowa.vrm')
    run([sys.executable, '-I', os.path.join(CHARACTERS, 'head.py'), '--card', CARD, '--hair', 'A', '--out', out])
    return out


def order(out, head, worn=WORN, *more):
    return [sys.executable, '-I', os.path.join(HERE, '..', 'garmentbuild.py'), '--card', CARD, '--ubrania', worn, '--out', out, '--baza', head, '--cale', *more]


def on_mesh(q, p, t):
    """(the nearest place of the mesh to each of the points q, its normal)."""
    return lent(q, p, t, np.zeros((len(p), 1)))[:2]


def kept_file():
    """What the engine's test has: {part: (points, normals, how many triangles)} of the skin, the head and the boots."""
    glb, out = Glb(ENGINES), {}
    for m in glb.json['meshes']:
        for q in m['primitives']:
            skin = '_Face_' in glb.json['materials'][q['material']]['name']  # the head's material is the skin's too (E6)
            key = 'buty' if m['name'].endswith('_buty') else {'Body': 'skora', 'Face': 'glowa'}.get(m['name']) if skin else None
            if key:
                out[key] = glb.array(q['attributes']['POSITION']), glb.array(q['attributes']['NORMAL']), glb.json['accessors'][q['indices']]['count'] // 3
    return out


def tube(x0, x1, rows, radius=.03, columns=12):
    """A tube along x: (points, triangles), open at both ends."""
    turn = np.linspace(0, 2 * np.pi, columns, endpoint=False)
    p = np.concatenate([np.column_stack([np.full(columns, x), np.cos(turn) * radius, np.sin(turn) * radius]) for x in np.linspace(x0, x1, rows)])
    t = [[a, b, c] for r in range(rows - 1) for i in range(columns) for j in [(i + 1) % columns]
         for a, b, c in ((r * columns + i, r * columns + j, (r + 1) * columns + i), (r * columns + j, (r + 1) * columns + j, (r + 1) * columns + i))]
    return p, np.array(t)


class Numbers(unittest.TestCase):
    """Every limit from both its sides, on points of our own."""

    def test_the_arm_passes_to_the_hands_size_between_the_wrist_and_the_knuckles(self):
        to = hands.Rescaled(np.array([-.6, 1.4, -.05]), 1.1, 1.2, .9)
        for side in (1, -1):
            for u, size in ((-.0301, 1), (-.0299, 1), (-.012, .95), (.0059, .9), (.0061, .9), (.0455, 1.05), (.0849, 1.2), (.0851, 1.2), (.15, 1.2)):  # 12 and 45.5 mm: half of each way
                q = to(np.array([[side * (.6 + u), 1.42, -.05]]))[0]
                with self.subTest(side=side, u=u):
                    self.assertAlmostEqual((q[1] - 1.4) / .02, size, 3)
                    self.assertAlmostEqual(side * q[0], .6 + (u * 1.1 if u > 0 else u), 9)
        aside = lambda u: to(np.array([[.6 + u, 1.4, -.05]]))[0, 2] + .05
        self.assertEqual((round(aside(.006), 6), round(aside(.0455), 6), round(aside(.085), 6), round(aside(.2), 6)), (0, .002, .004, .004))

    def test_a_hand_is_never_made_thicker_at_the_wrist_than_it_was(self):
        for forearm, thin in ((.027, True), (.0245, True), (.031, False), (.06, False)):  # 1.19 of the forearm's depth over the hand's: 25.2 mm is where they are one
            arm, hand = tube(.4, .599, 20, forearm), tube(.599, .8, 40)
            p, t = np.concatenate([arm[0], hand[0]]), np.concatenate([arm[1], hand[1] + len(arm[0])])
            body = types.SimpleNamespace(points=p, t=t, joints={'J_Bip_R_Hand': np.array([.6, 0, 0]), 'J_Bip_R_Middle1': np.array([.68, 0, 0])})
            _, long, broad, wrist = hands.sizes(body, 1.7)
            with self.subTest(forearm=forearm):
                self.assertAlmostEqual(wrist, min(forearm * 1.19 / .03, 1), 3)
                self.assertAlmostEqual(long, .108 * 1.7 / .2, 6)
                self.assertAlmostEqual(broad, .0453 * 1.7 / .06, 3)
        self.assertLess(hands.sizes(types.SimpleNamespace(points=(q := tube(.4, .8, 81))[0] * [1, .5, .5], t=q[1], joints=body.joints), 1.7)[3], 1.0001)

    def test_a_resting_hands_fingers_are_bent_a_little_and_the_little_one_most(self):
        names = [f'J_Bip_{s}_{f}{k}' for s in 'LR' for f in hands.FINGERS for k in (1, 2, 3)]
        side = np.repeat([-1.0, 1.0], 12)
        at = np.column_stack([side * (.7 + .03 * np.tile([0, 1, 2], 8)), np.full(24, 1.4), np.repeat(np.tile(np.arange(4), 2), 3) * -.02])
        p = at + np.column_stack([side * .02, np.zeros((24, 2))])
        q, n, place = hands.curled(p, np.tile([0, 1.0, 0], (24, 1)), np.eye(24), at, names)
        want = [k * d for k in (.7, 1, 1.15, 1.3) for d in (5, 14, 20)]
        way = q - place
        got = np.degrees(np.arctan2(-way[:, 1], np.abs(way[:, 0])))  # towards the palm, which looks down
        np.testing.assert_allclose(got, want * 2, atol=1e-6)
        np.testing.assert_allclose(np.degrees(np.arccos(n[:, 1])), want * 2, atol=1e-6)
        np.testing.assert_allclose(np.linalg.norm(way, axis=1), .02)

    def test_ends_a_centimetre_from_the_wrist_are_sewn_and_others_are_left(self):
        for off, sewn in ((.0119, True), (.0121, False)):
            both = []
            for side in (1, -1):
                a, b = tube(.4, .6 - off, 5), tube(.6, .8, 5, .031)
                both += [(a[0] * [side, 1, 1], a[1]), (b[0] * [side, 1, 1], b[1])]
            start = np.cumsum([0] + [len(p) for p, _ in both])
            p, t = np.concatenate([q for q, _ in both]), np.concatenate([s + k for (_, s), k in zip(both, start)])
            q, n = hands.welded(p, np.zeros_like(p), t, .6)
            with self.subTest(off=off):
                self.assertEqual(np.linalg.norm(q - p, axis=1).max() > 1e-6, sewn)
                ends = np.abs(np.abs(p[:, 0]) - .6)
                self.assertTrue((n[ends > .0241] == 0).all())
                self.assertTrue((np.linalg.norm(n[ends < .0239], axis=1) > .9).all())

    def test_the_neck_is_put_under_a_near_cloth_and_left_by_a_far_one(self):
        x, z = (g.ravel() for g in np.meshgrid(np.arange(9) / 4 - 1, np.arange(9) / 4 - 1))
        cloth = np.column_stack([x, 0 * x, z]), np.array([[k, k + 9, k + 1] if way else [k + 1, k + 9, k + 10] for i in range(8) for k in range(i * 9, i * 9 + 8) for way in (0, 1)]), np.ones((81, 1))
        for high, now in ((-.0051, -.0051), (-.0049, -.005), (0, -.005), (.0499, -.005), (.0501, .0501)):
            with self.subTest(high=high):
                self.assertAlmostEqual(neckseam.under(np.array([[.1, high, .2]]), cloth)[0, 1], now, 6)

    def test_the_throat_is_lit_as_a_round_neck_under_the_chin_and_in_front(self):
        axis, ways = np.zeros(3), {}
        for name, up, turn in (('low', .0459, 0), ('middle', .054625, 0), ('high', .0633, 0), ('side', 0, 82), ('aslant', 0, 56), ('inner', 0, 80)):
            a = np.radians(turn)
            n = neckseam.rounded(np.array([[np.sin(a) * .06, neckseam.TOP + up, -np.cos(a) * .06]]), np.array([[0, 1.0, 0]]), axis)[0]
            out = np.array([np.sin(a), -.12, -np.cos(a)])
            ways[name] = np.linalg.lstsq(np.column_stack([out, [0, 1, 0]]), n, rcond=None)[0]
        share = {k: v[0] / v.sum() for k, v in ways.items()}  # how far to the round neck's
        self.assertAlmostEqual(share['low'], .8, 3)
        self.assertAlmostEqual(share['middle'], .4, 3)
        self.assertEqual((round(share['high'], 6), round(share['side'], 6)), (0, 0))
        self.assertAlmostEqual(share['aslant'], .8, 3)
        self.assertTrue(0 < share['inner'] < .05, share['inner'])

    def test_the_boots_leather_is_smooth_but_not_flat(self):
        n = np.tile([0, 1.0, 0], (9 * 8, 1))
        n[4 * 8 + 3] = [1, 0, 0]
        got = shoes.calm(n, 9, 8).reshape(9, 8, 3)
        self.assertAlmostEqual(got[4, 3, 0] / got[4, 3, 1], .21875 / .78125, 6)  # what three rounds leave of one odd point
        self.assertEqual(got[4, 7, 0], 0)

    def test_the_foot_bends_at_the_ball_and_the_shaft_goes_with_the_shin(self):
        at = {'Foot': np.array([.05, .12, .03]), 'ToeBase': np.array([.05, .045, -.10])}
        share = lambda y, z: shoes.weights(np.array([[.05, y, z]]), at, np.eye(3))[0]
        for z, toes in ((-.0779, 0), (-.0781, 0), (-.098, .5), (-.1179, 1), (-.1181, 1)):
            self.assertAlmostEqual(share(.05, z)[2], toes, 3, z)
        for y, shin in ((.1079, 0), (.1081, 0), (.1365, .5), (.1649, 1), (.1651, 1)):
            self.assertAlmostEqual(share(y, .03)[0], shin, 3, y)
        self.assertAlmostEqual(share(.13, -.09).sum(), 1, 9)

    def test_the_last_has_a_mans_measures(self):
        at = {'Foot': np.array([.05, .12, .03]), 'ToeBase': np.array([.05, .045, -.10])}
        card = gcard.read('elements')['przyszwa']['kroj']
        grid, (_, z, lift, along) = shoes.last(at, card, .02)
        self.assertAlmostEqual(np.ptp(z), .270, 6)
        self.assertAlmostEqual(z.max(), .03 + .048, 6)
        top = grid[-1]
        np.testing.assert_allclose([top[:, 2].min(), top[:, 2].max(), np.ptp(top[:, 0]) / 2], [.03 - .0385, .0785, .0355], atol=5e-4)
        np.testing.assert_allclose(grid[:, 0, 1] * 1000, [r[0] + 20 for r in shoes.TOE], atol=.01)
        np.testing.assert_allclose(grid[:, 11, 1] * 1000, [r[0] + 20 for r in shoes.HEEL], atol=.01)
        # the ball's sides are off the ground by 2 mm, the tip and the heel stand on it
        self.assertAlmostEqual(lift.max(), .002, 6)
        self.assertEqual(lift[0], 0)
        self.assertEqual(np.abs(lift[along > .55]).max(), 0)
        self.assertTrue((lift[(along > .026) & (along < .34)] > .0019).all())
        self.assertTrue(((lift > .0002) & (lift < .0018))[(along > .38) & (along < .52)].all())

    def test_the_sole_climbs_onto_the_heel_between_its_two_marks(self):
        at = {'Foot': np.array([.05, .12, .03]), 'ToeBase': np.array([.05, .045, -.10])}
        along = np.concatenate([np.linspace(0, 1, 101), np.linspace(1, 0, 101)[1:-1]])
        x, z = np.concatenate([np.full(101, .1), np.full(99, .02)]), along * .285 - .2
        x[[0, 100]] = .06
        e = shoes.sole('podeszwa', gcard.read('elements')['podeszwa'], x, z, 0 * x, along, at, np.eye(3))
        under = e.p[4 * 200:5 * 200, 1] * 1000
        for share, high in ((.42, 3), (.45, 3.9), (.53, 11), (.61, 18.1), (.64, 19), (.9, 19)):
            with self.subTest(share=share):
                self.assertAlmostEqual(under[round(share * 100)], high, 0)
        self.assertEqual(under[41], 3)
        self.assertGreater(under[43], 3.01)
        self.assertLess(under[63], 18.99)
        block = e.p[5 * 200:]
        self.assertAlmostEqual(block[:, 1].min(), .003, 6)
        self.assertAlmostEqual((block[:, 2].min() + .2) / .285, .68, 6)  # the breast, 1 - .32
        self.assertAlmostEqual(e.p[250, 0] - e.p[50, 0], .007, 6)  # 3 mm in under the leather, 4 mm out as the ledge

    def test_a_file_over_the_limit_or_with_a_loose_point_is_refused(self):
        tree = {'meshes': [{'name': 'a', 'primitives': [{'attributes': {'WEIGHTS_0': 0}, 'indices': 1}]}, {'name': 'b', 'primitives': [{'attributes': {'WEIGHTS_0': 2}, 'indices': 3}]}],
                'accessors': [{}, {'count': 45000}, {}, {'count': 15000}]}
        whole = lambda w: (lambda i: np.array([[w, .5, 0, 0]]))
        self.assertEqual(finish.faults(tree, whole(.5), garmentbuild.WHOLE), ([], {'a': 15000, 'b': 5000, 'razem': 20000}))
        tree['accessors'][1]['count'] += 3
        self.assertEqual(len(finish.faults(tree, whole(.5), garmentbuild.WHOLE)[0]), 1)
        tree['accessors'][1]['count'] -= 3
        for off, faults in ((.00009, 0), (.00011, 2), (-.00009, 0), (-.00011, 2)):
            with self.subTest(off=off):
                self.assertEqual(len(finish.faults(tree, whole(.5 + off), garmentbuild.WHOLE)[0]), faults)

    def test_a_whole_figure_is_asked_for_whole(self):
        plain = ['--card', CARD, '--ubrania', WORN, '--out', 'x.vrm', '--cale']
        for args in (plain, [*plain[:3], 'koszula,spodnie,fartuch', *plain[4:], '--baza', 'g.vrm'], [*plain[:3], 'buty,spodnie', *plain[4:], '--baza', 'g.vrm'],
                     ['--card', os.path.join(CHARACTERS, 'chars', 'kaito', 'karta.json'), '--ubrania', 'koszula,buty,spodnie', '--out', 'x.vrm', '--cale', '--baza', 'g.vrm']):
            done = subprocess.run([sys.executable, '-I', os.path.join(HERE, '..', 'garmentbuild.py'), *args], capture_output=True, text=True)
            with self.subTest(args):
                self.assertNotEqual(done.returncode, 0)
                self.assertIn('--cale: cała postać', done.stdout + done.stderr)


class Seen(unittest.TestCase):
    """What an eye sees of the figure's numbers (E6), the limits from both sides."""

    def test_the_toe_is_round_and_the_boot_as_long_as_the_card_says(self):
        x, z = shoes.outline(22, .27)
        self.assertEqual((len(x), z.min(), round(z.max(), 9)), (22, 0, .27))
        way = np.unwrap(np.arctan2(*np.diff(np.column_stack([x, z])[np.r_[16:22, 0:7]], axis=0).T))  # round the tip, to 84 mm on both sides
        turns = np.degrees(np.abs(np.diff(way)))
        self.assertTrue(12 < turns.max() < 20, turns)
        self.assertTrue(.70 < (np.interp(.02, z[:6], x[:6]) + np.interp(.02, z[:16:-1], -x[:16:-1])) / (np.ptp(x)) < .78)  # 2 cm from the tip: half a circle has .71 of its width there
        np.testing.assert_allclose(shoes.outline(22, .30)[1], z / .9)
        for columns in (20, 24):
            with self.assertRaises(ValueError):
                shoes.outline(columns, .27)

    def test_the_shaft_ends_where_the_card_of_the_boot_has_its_edge(self):
        at = {'Foot': np.array([.1, .08, .05]), 'ToeBase': np.array([.1, .02, -.09])}
        grid = shoes.last(at, {**gcard.read('elements')['przyszwa']['kroj'], 'kolumny': 22}, .003)[0]
        np.testing.assert_allclose(grid[-1, :, 1], .166, atol=1e-9)
        self.assertEqual(gcard.read('garments')['buty']['miejsce'], 'nogi')

    def test_the_heels_breast_is_cut_straight_across(self):
        x, along_ = shoes.outline(22, .27)
        e = shoes.sole('podeszwa', gcard.read('elements')['podeszwa'], x, along_ - .2, 0 * x, along_ / .27, {'Foot': np.array([0, .1, 0]), 'ToeBase': np.array([0, .03, -.15])}, np.eye(3))
        low = e.p[np.abs(e.p[:, 1] - .003) < 1e-6]
        breast = low[np.abs(low[:, 2] - (.68 * .27 - .2)) < .001]
        self.assertGreaterEqual(len(breast), 2)
        self.assertGreater(np.ptp(breast[:, 0]), .07)

    def test_a_picture_only_a_shadow_uses_stays_in_the_file_and_one_nobody_uses_goes(self):
        tree = {'meshes': [], 'skins': [], 'accessors': [], 'buffers': [{}], 'bufferViews': [{'byteOffset': 4 * i, 'byteLength': 3} for i in range(4)],
                'images': [{'bufferView': i} for i in range(4)], 'textures': [{'source': 0}, {'source': 1}, {'source': 2}, {'extensions': {'EXT_texture_webp': {'source': 3}}}],
                'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 3}}, 'occlusionTexture': {'index': 1}}, {'pbrMetallicRoughness': {}, 'emissiveTexture': {'index': 2}}],
                'extensions': {'VRM': {'materialProperties': [], 'meta': {'texture': -1}}}}
        out, blob = finish.compacted(tree, b'aaa bbb ccc ddd ')
        self.assertEqual((blob, len(out['images'])), (b'bbb\0ccc\0ddd\0', 3))
        self.assertEqual([out['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index'], out['materials'][0]['occlusionTexture']['index'], out['materials'][1]['emissiveTexture']['index']], [2, 0, 1])
        self.assertEqual(out['textures'][2]['extensions']['EXT_texture_webp']['source'], 2)

    def test_a_leaf_of_a_collar_lies_three_millimetres_over_the_shirt_and_its_hem_is_lit_as_its_edge(self):
        rows, cols = 12, 9
        plane = lambda y, z: np.column_stack([np.tile(np.arange(cols) * .01, rows), np.repeat(y, cols), np.repeat(z, cols)])
        level = np.r_[np.full(10, .001), .0004, .0002]  # the fall a millimetre over the shirt; the last two rows are the hem turned in under it
        on = plane(level, np.r_[np.arange(10) * .005, .044, .038])
        t = np.concatenate([[[r * cols + c, (r + 1) * cols + c, r * cols + c + 1], [r * cols + c + 1, (r + 1) * cols + c, (r + 1) * cols + c + 1]] for r in range(rows - 1) for c in range(cols - 1)])
        row = np.repeat(np.arange(rows), cols)
        x, z = np.meshgrid(np.arange(-.01, .1, .004), np.arange(-.01, .06, .004))
        shirt = np.column_stack([x.ravel(), 0 * x.ravel(), z.ravel()])
        wide = x.shape[1]
        st = np.array([[r * wide + c, (r + 1) * wide + c, r * wide + c + 1] for r in range(len(x) - 1) for c in range(wide - 1)])
        for deep, moved in ((0, True), (-.0049, False), (.0015, False)):  # the shirt a millimetre under the leaf, 5.9 mm under it, and half a millimetre through it
            shirt[:, 1] = deep
            p, n = tailor.smoothed_leaf(on, t, row, shirt, st)
            fall, hem = p[(row > 4) & (row < 10), 1], np.flatnonzero(row >= 10)
            with self.subTest(deep=deep):
                np.testing.assert_allclose(np.median(fall), .003 if moved else .001, atol=.0004)
                np.testing.assert_allclose(n[hem], n[np.tile(np.arange(9 * cols, 10 * cols), 2)], atol=1e-12)
                np.testing.assert_allclose((p - on)[hem], np.tile((p - on)[9 * cols:10 * cols], (2, 1)), atol=1e-12)
        shirt[:, 1] = -.0025  # three and a half: far enough
        np.testing.assert_allclose(tailor.smoothed_leaf(on, t, row, shirt, st)[0], on, atol=1e-9)

    def test_the_collar_stands_off_the_throat_a_centimetre_on_mori_and_more_on_others(self):
        for front, want in ((collar.FRONT_MORI, 1.0), (collar.FRONT, 1.6)):
            for y in (-4, -1):
                self.assertAlmostEqual(float(collar.room(0, y, front) - collar.room(np.pi, y, front)), want, 9)
        self.assertEqual(collar.Fason().front, collar.FRONT_MORI)


class Steps(unittest.TestCase):
    """The neck, the hands and the boots of Mori's card, made in this process without the apron."""

    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        card, (elements, garments, materials) = karta.wczytaj(CARD), (gcard.read(k) for k in ('elements', 'garments', 'materials'))
        cls.glb, cls.body, cls.who = garmentbuild.figure(card, head_in(folder.name))
        cls.before = {'points': cls.body.points.copy(), 'joints': dict(cls.body.joints)}
        cls.said = hands.fitted(cls.glb, cls.body)
        cls.sewn, worn = [], []
        for name in ('koszula', 'buty', 'spodnie'):
            made = tailor.dress(cls.who, garments[name], elements, materials, cls.who.card, worn)
            cls.sewn.append((garments[name], made))
            worn += made.values()
        face = finish.face_of(cls.glb)
        cls.neck, cls.net = cls.glb.array(face['attributes']['POSITION']).astype(float), cls.glb.array(face['indices']).reshape(-1, 3).astype(int)
        cls.cloth = garmentbuild.over_neck(cls.sewn)
        cls.seam = neckseam.sewn(cls.glb, cls.body, face, cls.cloth)
        cls.skin = np.concatenate(garmentbuild.cut_away(cls.who, cls.sewn, cls.body, False)[1])
        cls.kept = kept_file()
        cls.boots = dict(cls.sewn[1][1])

    def agree(self, p, n, part):
        """The points `p` with normals `n` are in the engine's file, all of them, with the normals they have there."""
        kept, normals, _ = self.kept[part]
        far, k = cKDTree(kept).query(p, k=8)
        self.assertLess(far[:, 0].max(), SAME)
        same = np.where(far < SAME, np.abs(normals[k] - n[:, None]).max(2), np.inf)  # a place may have several normals
        self.assertLess(same.min(1).max(), 2e-5)

    def test_the_hands_the_neck_and_the_boots_lie_as_in_the_engines_file(self):
        used = np.unique(self.body.t)
        used = used[np.abs(self.body.points[used, 0]) > .6]
        n = self.glb.array(self.body.at['NORMAL'])
        self.assertGreater(len(used), 1000)
        self.agree(self.body.points[used], n[used], 'skora')
        rows = np.flatnonzero(self.seam['low'] & np.isin(np.arange(len(self.neck)), self.net))
        self.assertGreater(len(rows), 100)
        self.agree(self.seam['head'][0][rows], self.seam['head'][1][rows], 'glowa')
        throat = np.unique(self.net)
        self.agree(self.seam['head'][0][throat], self.seam['head'][1][throat], 'glowa')
        made = list(self.boots.values())
        self.agree(np.concatenate([e.p for e in made]), np.concatenate([e.n / np.linalg.norm(e.n, axis=1, keepdims=True) for e in made]), 'buty')
        self.assertEqual(sum(len(e.t) for e in made), self.kept['buty'][2])
        belt = self.seam['body']
        self.agree(belt[0][np.unique(belt[4])], belt[1][np.unique(belt[4])], 'skora')

    def test_his_hands_have_a_slim_mans_measures(self):
        high = max(self.glb.array(q['attributes']['POSITION'])[:, 1].max() for m in self.glb.json['meshes'] for q in m['primitives'])
        at, p = self.before['joints'], self.before['points']
        long = (p[self.body.t][:, :, 0].max() - at['J_Bip_R_Hand'][0]) * self.said['dlugosc_x'] / high
        self.assertTrue(.107 < long < .109, long)
        for key, want in {'dlugosc_x': 1.127, 'szerokosc_x': 1.111, 'nadgarstek_x': .978}.items():
            self.assertAlmostEqual(self.said[key], want, 2, key)
        for name, joint in self.body.joints.items():
            moves = any(f in name for f in (*hands.FINGERS, 'Thumb'))
            self.assertEqual(np.linalg.norm(joint - at[name]) > 1e-4, moves, name)

    def test_the_forearm_and_the_hand_have_the_same_points_at_the_wrist(self):
        _, one, net = neckseam.welded(self.body.points, self.body.t)
        wrist = self.body.joints['J_Bip_R_Hand'][0] - .02
        ends = [q for q in loops(net) if np.abs(np.abs(one[q, 0]) - wrist).max() < .03]
        self.assertEqual(ends, [])

    def test_the_boot_is_off_his_skin_and_only_there_moved_off_its_last(self):
        upper = [self.boots[f'{k}_R'] for k in ('przyszwa', 'cholewka', 'gumka')]
        p = np.concatenate([e.p for e in upper])
        t = np.concatenate([e.t + k for e, k in zip(upper, np.cumsum([0] + [len(e.p) for e in upper]))])
        skin = self.who.s.p
        near = skin[(skin[:, 0] > 0) & (skin[:, 1] > .101) & (skin[:, 1] < .165)]
        at, n = on_mesh(near, p, t)
        off = ((at - near) * n).sum(1)
        self.assertGreater(len(near), 30)
        self.assertGreater(off.min(), .0045)
        self.assertLess(off.min(), .0055)
        bones = {k: np.abs(self.who.s.at[k]) * [1, 1, 0] + self.who.s.at[k] * [0, 0, 1] for k in ('Foot', 'ToeBase')}
        grid = shoes.last(bones, gcard.read('elements')['przyszwa']['kroj'], gcard.read('elements')['podeszwa']['kroj']['nad_podloga_mm'] / 1000)[0].reshape(-1, 3)
        moved = cKDTree(grid).query(p)[0] > 1e-6
        self.assertTrue(moved.any())
        self.assertGreater(p[moved, 1].min(), .08)  # the foot in the shoe is left out of the file: its toes may not push the leather

    def test_the_elastic_has_no_shadow_of_a_seam(self):
        for side in 'LR':
            self.assertTrue((self.boots[f'gumka_{side}'].edge == .02).all())
            self.assertLess(self.boots[f'przyszwa_{side}'].edge.min(), .001)

    def test_the_collar_close_to_the_throat_is_moris_alone(self):
        fasons = []
        real = collar.leaf
        with mock.patch.object(collar, 'leaf', lambda *a: (fasons.append(a[-1]), real(*a))[1]):
            elements, garments, materials = (gcard.read(k) for k in ('elements', 'garments', 'materials'))
            for card in (self.who.card, {**self.who.card, 'kroj': {}}):
                tailor.dress(self.who, garments['koszula'], elements, materials, card, [])
        self.assertEqual([f.front for f in fasons], [collar.FRONT_MORI, collar.FRONT])

    def test_no_skin_is_left_in_the_boots(self):
        top = max(e.p[:, 1].max() for e in self.boots.values())
        legs = self.body.points[self.skin][:, :, 1]
        legs = legs[legs.min(1) < .4]
        self.assertGreater(len(legs), 10)
        self.assertGreater(legs.max(1).min(), top - .02)
        self.assertLess(legs.max(1).min(), top - .01)  # it goes a centimetre deeper than an eye that looks down the shaft

    def test_the_neck_moves_only_under_the_yoke(self):
        used = np.unique(self.net)
        moved, high = np.linalg.norm(self.seam['head'][0] - self.neck, axis=1)[used] > 1e-6, self.neck[used, 1]
        self.assertLess(high[moved].max(), 1.409)
        self.assertGreater(high[moved].max(), 1.4075)
        self.assertTrue(moved[high < 1.409].all())

    def test_the_spread_rows_lie_under_the_shirt(self):
        rows = self.seam['head'][0][self.seam['low']]
        at, n = on_mesh(rows, *self.cloth[:2])
        off = -((rows - at) * n).sum(1)[np.linalg.norm(rows - at, axis=1) < .045]
        self.assertGreater(off.min(), .0048)
        self.assertLess(off.min(), .0052)

    def test_the_belt_joins_the_neck_to_the_body_and_keeps_off_the_arms(self):
        p, _, w, _, t = self.seam['body']
        wide = np.abs(p[t][:, :, 0]).max(1)
        self.assertLess(wide.max(), .115)
        self.assertGreater(wide.max(), .108)
        ring = len(p) - len(self.seam['loop'])
        head = cKDTree(self.seam['head'][0]).query(p[:ring])
        self.assertLess(head[0].max(), SAME)
        self.assertLess(np.abs(self.seam['head'][2][head[1]] - w[:ring]).max(), 1e-9)
        self.assertLess(np.abs(w.sum(1) - 1).max(), 1e-6)
        out = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
        self.assertGreater(out[:, 1].sum(), 0)


class Files(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        cls.path, cls.again = (os.path.join(folder.name, n) for n in ('mori.vrm', 'drugi.vrm'))
        cls.head = head_in(folder.name)
        for out in (cls.path, cls.again):
            run(order(out, cls.head))
        cls.body = gc.Ubrany(cls.path)
        with open(cls.path[:-4] + '.json', encoding='utf-8') as fh:
            cls.said = json.load(fh)

    def test_two_processes_write_the_same_bytes(self):
        with open(self.path, 'rb') as a, open(self.again, 'rb') as b:
            self.assertEqual(a.read(), b.read())

    def test_the_engines_test_has_this_figure(self):
        with open(ENGINES, 'rb') as a, open(self.path, 'rb') as b:
            self.assertTrue(a.read() == b.read(), 'po zmianie, którą widać: test_whole.py --zapisz')

    def test_nothing_of_the_donors_clothes_is_left(self):
        tree = self.body.glb.json
        self.assertEqual([m['name'] for m in tree['meshes']], ['Face', 'Body', 'Ubranie_10_koszula', 'Ubranie_15_buty', 'Ubranie_20_spodnie', 'Ubranie_30_fartuch'])
        own = [tree['materials'][q['material']]['name'] for q in tree['meshes'][1]['primitives']]
        self.assertEqual([k for k in own if 'CLOTH' in k], [])
        self.assertEqual(self.said['materialy'], 5)

    def test_the_triangles_stay_in_the_cards_limits(self):
        total = self.said['trojkaty']
        self.assertEqual(total['razem'], len(self.body.t))
        self.assertLessEqual(total['razem'], 20000)
        for layer, v in self.said['warstwy'].items():
            self.assertLessEqual(v['bylo'], v['limit'], layer)

    def test_the_file_has_nothing_that_nothing_uses(self):
        tree, used = self.body.glb.json, set()
        for m in tree['meshes']:
            for q in m['primitives']:
                used |= {q['indices'], *q['attributes'].values(), *(i for x in q.get('targets', ()) for i in x.values())}
        used |= {s['inverseBindMatrices'] for s in tree['skins']}
        self.assertEqual(used, set(range(len(tree['accessors']))))
        self.assertEqual(sum(v['byteLength'] + 3 & ~3 for v in tree['bufferViews']), len(self.body.glb.bin))
        whole = copy.deepcopy(tree)
        again, blob = finish.compacted(whole, bytes(self.body.glb.bin))
        self.assertEqual((again, blob), (tree, bytes(self.body.glb.bin)))

    def test_the_seam_of_the_neck_has_one_place_one_normal_and_one_set_of_weights(self):
        body, whole = self.body, np.zeros((len(self.body.p), len(self.body.names)))
        np.add.at(whole, (np.arange(len(whole))[:, None], body.j), body.w)
        head, skin = (np.unique(body.t[body.layer == k]) for k in (gc.HEAD, gc.SKIN))
        far, k = cKDTree(body.p[head]).query(body.p[skin])
        a, b = skin[far < 1e-6], head[k[far < 1e-6]]
        self.assertGreater(len(a), 20)
        self.assertEqual(np.abs(body.n[a] - body.n[b]).max(), 0)
        self.assertLess(np.abs(whole[a] - whole[b]).max(), 1e-6)

    def test_the_boots_stand_where_the_donors_did(self):
        boots = self.body.p[np.unique(self.body.t[self.body.layer == gc.SHOES])]
        self.assertAlmostEqual(boots[:, 1].min(), .003, 4)  # the file's floor: the engine sets a figure on its soles
        for side in (1, -1):
            own = boots[boots[:, 0] * side > 0]
            self.assertAlmostEqual(np.ptp(own[:, 2]), .279, 3)
            self.assertTrue(.10 < np.ptp(own[:, 0]) < .11)


class Poses(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        cls.path = os.path.join(folder.name, 'mori.vrm')
        run(order(cls.path, head_in(folder.name)))
        os.environ['SEKI_POZY_SIAD'] = '1'
        cls.clips = in_clips([cls.path], folder.name)[cls.path]
        cls.body = gc.Ubrany(cls.path)

    def test_no_layer_and_no_skin_comes_through_a_higher_one(self):
        rows, wide = gc.report(self.path, self.clips)
        self.assertLess(wide, .001)
        for clip, low, high, cm, frame, at in rows:
            if cm > .1:
                print(f'{clip:8} {low} nad {high} {cm:.2f} cm, klatka {frame}, {at}')
            with self.subTest(clip=clip, low=low, high=high, frame=frame, at=at):
                self.assertLess(cm, OUT_CM if low == gc.SKIN else ORDER_CM)

    def test_no_lower_layer_shows_as_a_patch(self):
        for clip, low, high, cm2, frame, turn in gc.widest(self.body, self.clips, {'stanie': 10, 'chod': 4, 'bieg': 2, 'siad': 6, 'kucanie': 6}):
            if cm2 > 1:
                print(f'{clip:8} {low} przed {high} {cm2:.2f} cm2, klatka {frame}, obrót {turn}')
            with self.subTest(clip=clip, low=low, high=high, frame=frame, turn=turn):
                self.assertLess(cm2, PATCH_CM2)

    def test_the_neck_stays_sewn(self):
        head, skin = (np.unique(self.body.t[self.body.layer == k]) for k in (gc.HEAD, gc.SKIN))
        far, k = cKDTree(self.body.p[head]).query(self.body.p[skin])
        a, b = skin[far < 1e-6], head[k[far < 1e-6]]
        for clip, frames in self.clips.items():
            with self.subTest(clip):
                self.assertLess(max(np.linalg.norm(p[a] - p[b], axis=1).max() for p in (self.body.posed(f)[0] for f in frames[::3])), 1e-5)


if __name__ == '__main__':
    if '--zapisz' in sys.argv:
        with tempfile.TemporaryDirectory() as tmp:
            run(order(os.path.join(tmp, 'a.vrm'), head_in(tmp)))
            shutil.copyfile(os.path.join(tmp, 'a.vrm'), ENGINES)
    else:
        unittest.main()
