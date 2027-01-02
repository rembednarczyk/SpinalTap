"""Seki's whole body and the layer that belongs to it (ADR-0132 E14a): every measure of the pattern, the zones and the net from both sides.

Run: python3 -I tools/blender/characters/test/test_base_layer.py            (the quick cases, as the workspace's test runs them)
     python3 -I tools/blender/characters/test/test_base_layer.py File       (a fresh build, 40 s: the game's file byte for byte)
"""
import os
import subprocess
import sys
import tempfile
import types
import unittest

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.join(HERE, '..', '..')
sys.path[:0] = [os.path.join(HERE, '..', 'seki'), os.path.join(HERE, '..'), os.path.join(TOOLS, 'garments')]

import baselayer  # noqa: E402
import wholebody  # noqa: E402
import zones  # noqa: E402
from baselayer import BLACK, NAVY, PLUM  # noqa: E402

SKIN = 0
FRONT, BACK = -.09, .09  # metres ahead of the middle and behind it


def colour(x, y, z):
    """The colour's number at a place, the same on both sides of the body."""
    one, other = baselayer.kind(baselayer.borders(np.array([(x, y, z), (-x, y, z)], float)))
    assert one == other, (x, y, z)
    return one


def tube(radius, low, high, middle=(0, 0), step=.01, round_=48):
    """An upright pipe, its normals outward: (points, triangles)."""
    at, turn = np.arange(low, high + 1e-9, step), np.linspace(0, 2 * np.pi, round_, endpoint=False)
    p = np.array([(middle[0] + radius * np.sin(a), y, middle[1] + radius * np.cos(a)) for y in at for a in turn])
    i, k = np.meshgrid(np.arange(len(at) - 1), np.arange(round_), indexing='ij')
    a, b = (i * round_ + k).ravel(), (i * round_ + (k + 1) % round_).ravel()
    return p, np.concatenate([np.stack([a, b, a + round_], 1), np.stack([b, b + round_, a + round_], 1)])


def both(*nets):
    first = np.cumsum([0] + [len(p) for p, _t in nets])
    return np.concatenate([p for p, _t in nets]), np.concatenate([t + o for (_p, t), o in zip(nets, first)])


def net_of(p, t):
    """A net as `split` takes it, hung on one bone."""
    return p, np.full((len(p), 4), 'b'), np.tile([1., 0, 0, 0], (len(p), 1)), t, np.zeros((len(t), 3, 2)), np.zeros((len(p), 1))


class Pattern(unittest.TestCase):
    def same(self, *rows):
        for x, y, z, want in rows:
            self.assertEqual(colour(x, y, z), want, (x, y, z))

    def test_lower_part(self):
        # its top edge and the black belt under it, before and behind
        self.same((0, .875, FRONT, SKIN), (0, .8675, FRONT, BLACK), (0, .864, FRONT, PLUM), (0, .924, BACK, SKIN), (0, .9165, BACK, BLACK), (0, .913, BACK, NAVY))
        # the front's low edge: narrow at the middle, an arc to the side; the back's goes slantwise from the middle up to the hip, as on the sheet
        self.same((.004, .773, FRONT, PLUM), (.022, .778, FRONT, SKIN), (.022, .790, FRONT, PLUM), (.04, .795, FRONT, SKIN), (.04, .803, FRONT, PLUM))
        self.same((.004, .774, BACK, NAVY), (.032, .799, BACK, SKIN), (.032, .808, BACK, NAVY), (.064, .836, BACK, SKIN), (.064, .846, BACK, NAVY), (.1, .862, BACK, SKIN), (.1, .872, BACK, NAVY))

    def test_strap_over_the_hip(self):
        across = np.array([-(.913 - .892), .100 - .061]) / np.hypot(.039, .021)
        for off, want in ((.0036, BLACK), (-.0036, BLACK), (.0068, SKIN), (-.0068, SKIN)):
            x, y = np.array([.085, .892 + .021 * .024 / .039]) + across * off
            self.assertEqual(colour(x, y, FRONT), want, off)

    def test_straps_of_the_upper_part(self):
        for side, line in ((FRONT, baselayer.STRAP_FRONT), (BACK, baselayer.STRAP_BACK[:2])):
            (x0, y0), (x1, y1) = line
            y = 1.28
            x = x0 + (x1 - x0) * (y - y0) / (y1 - y0)
            for off, want in ((.0048, BLACK), (-.0048, BLACK), (.0090, SKIN), (-.0090, SKIN)):
                self.assertEqual(colour(x + off, y, side), want, (side, off))

    def test_cup_ends_where_the_strap_begins(self):
        self.same((.097, 1.226, FRONT, NAVY), (.0965, 1.236, FRONT, BLACK), (.084, 1.236, FRONT, SKIN), (.110, 1.236, FRONT, SKIN))

    def test_bridge_and_band(self):
        self.same((0, 1.149, FRONT, SKIN), (0, 1.145, FRONT, BLACK), (0, 1.120, FRONT, BLACK), (0, 1.114, FRONT, SKIN))
        # the low edge runs down to the band in one slope, without a step
        x = np.linspace(0, .1, 101)
        low = np.interp(x, *baselayer.LOW.T)
        self.assertLess(np.abs(np.diff(low)).max(), .9e-3)

    def test_frame_on_the_back(self):
        self.same((0, 1.110, BACK, BLACK), (0, 1.114, BACK, SKIN), (.066, 1.114, BACK, SKIN), (.0765, 1.1145, BACK, BLACK))
        # as wide at its foot as the sheet's
        self.same((.068, 1.13, BACK, SKIN), (.079, 1.13, BACK, BLACK), (.068, 1.15, BACK, BLACK), (.083, 1.15, BACK, SKIN))

    def test_front_measure_runs_round_the_side(self):
        p = np.array([(.1, 1.1, -.050), (.1, 1.1, -.060), (.1, 1.1, -.020)])
        np.testing.assert_allclose(baselayer._round(p), [.105, .1, .135], atol=1e-9)

    def test_net_is_fine_by_a_border_only(self):
        y = .873  # the top edge: 6 mm off it, and 10
        got = baselayer.fine(np.array([(0, y + .006, FRONT), (0, y + .010, FRONT), (0, y - .0072 - .006, FRONT), (0, y - .0072 - .010, FRONT), (.061, .900, FRONT), (.061, .900, BACK)]))
        self.assertEqual(got[:5].tolist(), [.018, 1, .018, 1, .009])

    def test_crossing_lies_on_the_line(self):
        a, b = np.array([[0, .860, FRONT]]), np.array([[0, .880, FRONT]])
        self.assertAlmostEqual(baselayer.crossing(a, b, 0)[0], (.873 - .860) / .020, 2)

    def test_under(self):
        low, high = baselayer.under(np.array([(0, .84, FRONT), (0, 1.02, FRONT), (.07, 1.15, FRONT)]))
        self.assertEqual([low.tolist(), high.tolist()], [[1, 0, 0], [0, 0, 1]])
        # bare skin round it is evened only for some 3 cm
        near, far = baselayer.under(np.array([(0, .883, FRONT), (0, .913, FRONT)]))[0]
        self.assertTrue(.1 < near < .9, near)
        self.assertEqual(far, 0)


class Zones(unittest.TestCase):
    def at(self, *p):
        return zones.NAMES[zones.of(np.array([p], float))[0]]

    def test_every_border_from_both_sides(self):
        for a, b, over, below in (
                ((0, 1.302, -.1), (0, 1.298, -.1), 'szyja', 'klatka'), ((0, 1.087, -.1), (0, 1.083, -.1), 'klatka', 'brzuch'),
                ((0, .947, -.1), (0, .943, -.1), 'brzuch', 'biodra-przod'), ((-.08, .802, -.1), (-.08, .798, -.1), 'biodra-przod', 'udo-L'),
                ((.08, .577, 0), (.08, .573, 0), 'udo-P', 'kolano-P'), ((.08, .457, 0), (.08, .453, 0), 'kolano-P', 'lydka-P'),
                ((-.08, .127, 0), (-.08, .123, 0), 'lydka-L', 'stopa-L'), ((.106, 1.25, 0), (.110, 1.25, 0), 'klatka', 'bark-P'),
                ((-.173, 1.25, 0), (-.177, 1.25, 0), 'bark-L', 'ramie-L'), ((.338, 1.25, 0), (.342, 1.25, 0), 'ramie-P', 'przedramie-P'),
                ((-.548, 1.25, 0), (-.552, 1.25, 0), 'przedramie-L', 'dlon-L'), ((.12, 1.202, 0), (.12, 1.198, 0), 'bark-P', 'klatka'),
                ((0, 1.2, .007), (0, 1.2, .003), 'plecy', 'klatka')):
            self.assertEqual((self.at(*a), self.at(*b)), (over, below))

    def test_twenty_four_and_runs(self):
        self.assertEqual((len(zones.NAMES), len(set(zones.NAMES))), (24, 24))
        self.assertEqual(zones.runs(np.array([0, 0, 3, 3, 3, 23])), {'szyja': [0, 2], 'plecy': [2, 3], 'stopa-P': [5, 1]})


class Net(unittest.TestCase):
    def test_split_opens_no_hole(self):
        p, t = tube(.05, 0, .1, round_=12)
        e, n = wholebody.edges_of(t)
        rim = (n == 1).sum()
        net = wholebody.finer(net_of(p, t), lambda q: np.where(q[:, 1] > .05, .008, 1.))
        e, n = wholebody.edges_of(net[3])
        self.assertEqual(n.max(), 2)
        self.assertGreater((n == 1).sum(), rim)
        ends = net[0][e[n == 1]]
        self.assertTrue(np.isin(np.round(ends[..., 1], 6), (0, .1)).all())
        long = np.linalg.norm(net[0][e[:, 0]] - net[0][e[:, 1]], axis=1)
        self.assertLess(long[net[0][e, 1].min(1) > .05].max(), .014)
        self.assertGreater(long.max(), .025)
        np.testing.assert_allclose(net[2].sum(1), 1)

    def test_crotch_and_fork_go_down_between_the_legs_only(self):
        p = np.array([(0, .805, 0), (.06, .805, 0), (0, .66, 0), (0, .93, 0), (0, .805, .1)])
        np.testing.assert_allclose((p - wholebody.lowered(p))[:4, 1], [.020, 0, 0, 0], atol=5e-5)
        np.testing.assert_allclose((p - wholebody.forked(p))[:, 1], [.031, 0, 0, 0, 0], atol=5e-5)

    def legs(self, gap, width=.14):
        r = width / 2
        return both(*(tube(r, .60, .80, (s * (gap / 2 + r), 0)) for s in (-1, 1)))

    def gap(self, p, t, y):
        c = wholebody.slice_at(p, t, y)
        return 2 * np.abs(c[:, 0]).min(), np.abs(c[:, 0]).max()

    def test_thighs_stand_no_wider_apart_than_the_table(self):
        p, t = self.legs(.050)
        q = wholebody.closed(p, t)
        for y, most in ((.71, .0368), (.73, .0345), (.75, .0300), (.77, .0211)):
            self.assertAlmostEqual(self.gap(q, t, y)[0], most, delta=.002)
            self.assertAlmostEqual(self.gap(q, t, y)[1], self.gap(p, t, y)[1], 6)
        self.assertAlmostEqual(self.gap(q, t, .68)[0], .050, 6)
        self.assertAlmostEqual(self.gap(q, t, .79)[0], .050, 6)
        near, t = self.legs(.015)
        np.testing.assert_array_equal(wholebody.closed(near, t), near)


class Cloth(unittest.TestCase):
    """A pipe of a body in a pipe of cloth."""
    R = .060

    def pushed(self, out, low, high, leg=False):
        x = .0 if not leg else .085
        cloth = types.SimpleNamespace(**dict(zip('pt', tube(self.R, low - .05, high + .05, (x, -.02 if not leg else 0), round_=96))))
        arms = {'L_UpperArm': np.array([-.1, 1.25, 0]), 'L_LowerArm': np.array([-.3, 1.25, 0]), 'L_Hand': np.array([-.55, 1.25, 0])}
        figure = types.SimpleNamespace(part=lambda k: cloth, where=lambda k: arms[k])
        field = types.SimpleNamespace(axis_now=lambda y: (np.full(len(y), .085), np.zeros(len(y))))
        p, t = tube(self.R + out, low, high, (x, -.02 if not leg else 0), round_=96)
        q, much = wholebody.inside(p, t, figure, field)
        middle = np.array([x, 0, -.02 if not leg else 0])
        return p[:, 1], np.linalg.norm((q - middle)[:, [0, 2]], axis=1) - self.R, much

    def test_skin_keeps_under_the_cloth(self):
        _y, r, much = self.pushed(.0060, 1.02, 1.10)
        np.testing.assert_allclose(r, -.0012, atol=.0001)
        np.testing.assert_allclose(much, .0072, atol=.0001)
        _y, r, _m = self.pushed(-.0030, 1.02, 1.10)
        np.testing.assert_allclose(r, -.0030, atol=.0001)

    def test_what_stands_beside_the_cloth_stays(self):
        _y, r, much = self.pushed(.0075, 1.02, 1.10)
        self.assertEqual(much.max(), 0)
        np.testing.assert_allclose(r, .0075, atol=.0001)

    def test_in_the_boot_it_stays(self):
        y, r, _m = self.pushed(.003, .10, .30, leg=True)
        np.testing.assert_allclose(r[y < .205 - 1e-6], .003, atol=.0008)
        np.testing.assert_allclose(r[y > .245], -.0012, atol=.0002)

    def test_neck_is_her_own_from_the_collarbones_up(self):
        own = types.SimpleNamespace(**dict(zip('pt', tube(.050, 1.25, 1.40, round_=96))))
        figure = types.SimpleNamespace(part=lambda k: own, where=lambda k: np.zeros(3))
        p, _t = tube(.055, 1.27, 1.36, round_=96)
        r = np.linalg.norm(wholebody.own_neck(p, figure)[:, [0, 2]], axis=1)
        np.testing.assert_allclose(r[p[:, 1] < 1.295], .055, atol=1e-6)
        np.testing.assert_allclose(r[p[:, 1] > 1.3195], .0496, atol=.00006)
        between = r[np.abs(p[:, 1] - 1.31) < 1e-6]
        self.assertTrue(((between > .0505) & (between < .0545)).all(), between[:3])


class Body(unittest.TestCase):
    """The two figures of the game's files the body is made of."""
    @classmethod
    def setUpClass(cls):
        cls.foot = wholebody.taken('mori.vrm', (1,))
        cls.body = wholebody.joined(wholebody.taken('base-female.vrm', (0,)), wholebody.taken('base-female.vrm', (2,)))
        cls.whole = wholebody.with_feet(cls.body, cls.foot)

    def test_closed_but_for_the_neck(self):
        _e, n = wholebody.edges_of(self.whole[3])
        self.assertEqual(((n == 1).sum(), n.max()), (18, 2))

    def test_foot_stands_in_the_boot(self):
        p = self.whole[0]
        self.assertAlmostEqual(p[:, 1].min(), .019, delta=.0005)
        size = lambda q, top: np.ptp(q[(q[:, 0] > 0) & (q[:, 1] < top)], axis=0)
        foot = wholebody.joined(self.foot)[0]
        now, was = size(p, foot[:, 1].max() - .02), size(foot, foot[:, 1].max() - .02)
        np.testing.assert_allclose(now[[0, 2]] / was[[0, 2]], 1.06, atol=.012)

    def test_outline_is_the_tables(self):
        p, t = self.whole[0], self.whole[3]
        q = wholebody.drawn(wholebody.lowered(p), t)
        # half the width, front, back in millimetres, as her outline is under the clothes of today (#2262)
        for y, want in {.90: (151, -98, 97), .96: (128, -115, 62), 1.05: (113, -132, 51), 1.11: (117, -144, 50)}.items():
            c = wholebody.slice_at(q, t, y)
            c = c[np.abs(c[:, 0]) < .2]
            np.testing.assert_allclose([np.abs(c[:, 0]).max(), c[:, 1].min(), c[:, 1].max()], np.array(want) / 1000, atol=.004)
        # and a leg's middle, width, front, back
        for y, want in {.24: (82, 84, -10, 86), .34: (87, 105, -15, 102), .54: (80, 106, -50, 75), .69: (90, 143, -90, 81)}.items():
            c = wholebody.slice_at(q, t, y)
            x = np.abs(c[:, 0])
            np.testing.assert_allclose([(x.max() + x.min()) / 2, np.ptp(x), c[:, 1].min(), c[:, 1].max()], np.array(want) / 1000, atol=.004)

    def test_seat_is_as_round_as_on_the_sheet(self):
        # the front and the back in millimetres, where the trunk's table and the legs' meet (E14a2)
        p, t = self.whole[0], self.whole[3]
        q = wholebody.drawn(wholebody.lowered(p), t)
        for y, want in {.74: (-92.7, 87.5), .765: (-92.4, 94.1), .79: (-93.0, 101.7), .815: (-94.3, 110.2)}.items():
            c = wholebody.slice_at(q, t, y)
            np.testing.assert_allclose(np.array([c[:, 1].min(), c[:, 1].max()]) * 1000, want, atol=.8, err_msg=str(y))

    def test_picture_keeps_its_distance(self):
        from PIL import Image
        from model import Part
        q = Part(np.zeros((3, 3)), np.zeros((3, 3)), np.array([(0, 0), (.3, 0), (0, .3)], float), None, None, np.array([[0, 1, 2]]), Image.new('RGBA', (256, 256)), 'kolor')
        x, y, side = wholebody.corner(types.SimpleNamespace(parts={'a': q}), 'kolor', (48,))
        self.assertEqual(side, 48)
        gap = (x + y - .3 * 256) / 2 ** .5
        self.assertGreater(gap, 111)   # 112 px is the most of `AWAY` that leaves room here
        with self.assertRaises(ValueError):
            wholebody.corner(types.SimpleNamespace(parts={'a': q}), 'kolor', (250,))


class File(unittest.TestCase):
    def test_game_file_is_this_build(self):
        with tempfile.TemporaryDirectory() as at:
            out = os.path.join(at, 'seki.vrm')
            subprocess.run([sys.executable, '-I', os.path.join(HERE, '..', 'seki', 'build.py'), '--out', out], check=True, stdout=subprocess.DEVNULL)
            with open(out, 'rb') as a, open(os.path.join(wholebody.MODELS, 'seki.vrm'), 'rb') as b:
                self.assertEqual(a.read(), b.read())


if __name__ == '__main__':
    unittest.main(argv=sys.argv if len(sys.argv) > 1 else [sys.argv[0], 'Pattern', 'Zones', 'Net', 'Cloth', 'Body'])
