"""The drawing on Seki's body (ADR-0132 E14a2): what each frame sees, where every patch and line lies, the shade's edges, from both sides of each number.

Run: python3 -I tools/blender/characters/test/test_body_lines.py
"""
import io
import os
import sys
import unittest
from unittest import mock

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'seki'), os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'garments')]

import baselayer  # noqa: E402
import bodylines  # noqa: E402
import glb  # noqa: E402
import wholebody  # noqa: E402
from model import Part, unit  # noqa: E402

AXES = {'x': (0, 0), 'y': (0, 1), 'z': (0, 2), 'nx': (1, 0), 'ny': (1, 1), 'nz': (1, 2)}
AHEAD, BEHIND, OUT, IN, UP, DOWN = (0, 0, -1), (0, 0, 1), (1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0)
ARM = ('x', .150, 1), ('x', .60, -1), ('y', 1.15, 1)
ANKLE = ('x', .070, 1), ('nx', .2, 1), ('y', .2, -1)
# frame: its two axes, a place on the right half it sees and the normal there, and every limit: (what, where, 1 if it sees what is over it).
SEES = {
    'front': ('xy', (.10, 1.0, -.09), AHEAD, (('nz', .25, -1), ('x', .175, -1))),
    'back': ('xy', (.05, 1.0, .09), BEHIND, (('nz', 0, 1), ('x', .175, -1))),
    'pit': ('xy', (.20, 1.25, -.04), AHEAD, (('nz', .25, -1), ('x', .30, -1), ('y', 1.1, 1))),
    'middle': ('xy', (.01, 1.0, -.09), AHEAD, (('nz', .25, -1), ('x', .03, -1))),
    'middleback': ('xy', (.01, 1.0, .09), BEHIND, (('nz', 0, 1), ('x', .03, -1))),
    'side': ('zy', (.10, .1, .05), OUT, ANKLE),
    'ankle': ('zy', (.10, .1, .05), OUT, ANKLE),
    'inner': ('zy', (.05, .1, .05), IN, (('x', .060, -1), ('y', .2, -1))),
    'hollow': ('xy', (.10, .45, .09), BEHIND, (('nz', .6, 1), ('x', .175, -1))),
    'flank': ('zy', (.14, 1.0, 0), OUT, (('nx', .5, 1), ('y', .9, 1), ('x', .15, -1))),
    'toes': ('xz', (.08, .04, -.11), UP, (('ny', -.6, 1), ('y', .021, 1), ('y', .07, -1))),
    'heel': ('xy', (.07, .05, .09), BEHIND, (('nz', .35, 1), ('y', .2, -1))),
    'tendon': ('xy', (.07, .05, .09), BEHIND, (('nz', .55, 1), ('nx', .6, -1), ('y', .2, -1))),
    'arm': ('xo', (.30, 1.26, -.03), AHEAD, (('nz', .25, -1), *ARM)),
    'armback': ('xo', (.30, 1.26, .03), BEHIND, (('nz', 0, 1), *ARM)),
    'muscle': ('xz', (.20, 1.30, .01), UP, (('nz', .62, -1), ('ny', 0, 1), *ARM)),
    'over': ('xz', (.20, 1.30, .01), UP, (('ny', .1, 1), ('x', .13, 1), ('y', 1.15, 1))),
    'under': ('xz', (.65, 1.25, -.02), DOWN, (('ny', -.1, -1), ('x', .6, 1), ('y', 1.15, 1))),
}
STEP = .001
GAME = os.path.join(wholebody.MODELS, 'seki.vrm')
OTHER = np.array([-1., 1, 1])   # a place or a normal on the other half of the body


def spots(frame, u, v):
    """Places a frame sees at (u, v), and their normals."""
    axes, place, normal, _limits = SEES[frame]
    p = np.tile(np.array(place, float), (len(u), 1))
    for axis, k in zip(axes, (u, v)):
        p[:, 'xyzo'.index(axis) % 3 if axis != 'o' else 1] = k + (1.261 if axis == 'o' else 0)
    return p, np.tile(np.array(normal, float), (len(u), 1))


def grid(points, by=.012):
    q = np.array(points, float)
    u, v = np.meshgrid(*(np.arange(a, b, STEP) for a, b in zip(q.min(0) - by, q.max(0) + by)), indexing='ij')
    return u.ravel(), v.ravel()


def only(**tables):
    """The drawing with nothing but these tables, and nothing always turned away."""
    none = {'PATCHES': (), 'LINES': (), 'WARMER': (), 'PINS': (), 'strips': lambda p: (np.full(len(p), -1.), np.zeros(len(p))), 'ribs': lambda p: np.full(len(p), -1.)}
    return mock.patch.multiple(bodylines, **{**none, **tables})


def box(u, v, on):
    """(from, to) across and up, millimetres."""
    return tuple(round(float(k) * 1000, 1) for k in (u[on].min(), u[on].max(), v[on].min(), v[on].max()))


def body():
    """The body's skin and its layer in the game's file: (places, normals, which are skin)."""
    g = glb.Glb(GAME)
    skin, layer = next(m for m in g.json['meshes'] if m['name'] == wholebody.MESH)['primitives']
    p, n = (np.concatenate([g.array(q['attributes'][k]).astype(float) for q in (skin, layer)]) for k in ('POSITION', 'NORMAL'))
    return p, unit(n), np.arange(len(p)) < len(g.array(skin['attributes']['POSITION']))


class Frames(unittest.TestCase):
    def test_every_limit_of_every_frame(self):
        self.assertEqual(set(SEES), set(bodylines.seen(np.zeros((1, 3)), np.zeros((1, 3)))))
        for frame, (_axes, place, normal, limits) in SEES.items():
            self.assertTrue(bodylines.seen(np.array([place], float), np.array([normal], float))[frame][2][0], frame)
            for what, where, side in limits:
                both = np.array([(place, normal)] * 2, float)
                row, k = AXES[what]
                both[:, row, k] = where - .0005, where + .0005
                got = bodylines.seen(both[:, 0], both[:, 1])[frame][2]
                self.assertEqual(got.tolist(), [side < 0, side > 0], (frame, what, where))

    def test_where_a_frame_puts_a_place(self):
        p = np.array([(.11, 1.22, .03)])
        want = {'xy': (.11, 1.22), 'zy': (.03, 1.22), 'xz': (.11, .03), 'xo': (.11, 1.22 - 1.261)}
        for frame, (axes, *_rest) in SEES.items():
            for side in (1, -1):
                u, v, _which = bodylines.seen(p * [side, 1, 1], np.array([UP], float))[frame]
                signed = side if frame.startswith('middle') else 1   # the two that run over the body's middle
                np.testing.assert_allclose([u[0], v[0]], [want[axes][0] * signed, want[axes][1]], atol=1e-12, err_msg=frame)

    def test_the_other_half_sees_the_same(self):
        for frame, (_axes, place, normal, _limits) in SEES.items():
            self.assertTrue(bodylines.seen(place * OTHER[None], normal * OTHER[None])[frame][2][0], frame)


class Shapes(unittest.TestCase):
    SQUARE = ((0, 0), (.04, 0), (.04, .04), (0, .04))

    def test_distance_from_a_line_and_the_place_on_it(self):
        line = np.array([(0, 0), (.03, 0), (.03, .01)])
        u, v = np.array([(-.003, 0), (.015, .002), (.015, -.002), (.033, -.004), (.032, .005), (.03, .014)]).T
        far, at = bodylines.beside(u, v, line)
        np.testing.assert_allclose(far, [.003, .002, .002, .005, .002, .004], atol=1e-12)
        np.testing.assert_allclose(at, [0, .375, .375, .75, .875, 1], atol=1e-12)

    def test_inside_of_an_outline_is_positive(self):
        u, v = np.array([(.02, .003), (.02, -.003), (.037, .02), (.043, .02), (.02, .02), (-.01, .02), (.0395, .0395)]).T
        np.testing.assert_allclose(bodylines.within(u, v, self.SQUARE)[:6], [.003, -.003, .003, -.003, .02, -.01], atol=.0004)
        self.assertLess(bodylines.within(u, v, self.SQUARE)[6], 0)   # a corner is rounded

    def test_rounded_corners_keep_the_ends(self):
        q = bodylines.bent(((0, 0), (.01, .01), (.02, 0)))
        np.testing.assert_allclose(q[[0, -1]], [(0, 0), (.02, 0)], atol=1e-12)
        self.assertAlmostEqual(q[:, 1].max(), .0075, delta=.0005)
        self.assertGreater(len(q), 7)

    def test_only_what_is_near_and_seen(self):
        u, v, which = np.array([-.009, -.011, .049, .051, .02, .02, .02]), np.array([.02, .02, .02, .02, .049, .051, .02]), np.array([1, 1, 1, 1, 1, 1, 0], bool)
        self.assertEqual(bodylines.near(u, v, which, self.SQUARE, .01).tolist(), [0, 2, 4])


class Drawing(unittest.TestCase):
    # Every patch as the user took it on 2.01: frame, from and to across and up, millimetres.
    PATCHES = (('front', 39, 117, 407, 505), ('pit', 146, 214, 1166, 1265), ('front', 13, 45, 1273, 1283), ('back', -12, 12, 947, 1206), ('hollow', 98.5, 120.5, 419, 516), ('back', 45, 63, 439, 517),
               ('back', 103, 157, 1137, 1215), ('back', 10, 122, 654, 773), ('flank', -63, -3, 993, 1094), ('muscle', 151, 249, 3, 29), ('armback', 151, 211, -55, -12), ('arm', 151, 344, -59, 10),
               ('arm', 356, 386, -25, 2), ('armback', 362, 408, -31, 3), ('over', 342, 387, 29, 40), ('side', 34, 58, 59, 145), ('under', 636, 689, -60, 29))
    # And every line's ink, the same.
    LINES = (('front', 9, 76, 1271.5, 1287.5), ('front', 92, 123, 1291, 1296), ('front', 71, 100, 1014, 1056), ('front', 42, 56, 1029, 1049), ('middle', -1, 1, 1009, 1081),
             ('middle', -2, 2, 939, 985), ('middle', -2, 2, 946, 965), ('front', 52, 63, 421, 455), ('front', 93, 104, 420, 454), ('middleback', -1, 1, 1101, 1180),
             ('middleback', -1, 1, 1031, 1080), ('middleback', -1, 1, 959, 1013), ('back', 62, 93, 462, 465), ('hollow', 103, 109, 449, 500), ('back', 49, 57, 448, 499),
             ('back', 46, 58, 925, 945), ('back', 92, 121, 941, 955), ('back', 17, 103, 748, 766), ('back', 131, 142, 1149, 1190), ('back', 68, 113, 1178, 1212),
             ('back', 74, 109, 1219, 1234), ('pit', 149, 161, 1221, 1253), ('tendon', 82, 85, 66, 121), ('tendon', 56, 60, 68, 115), ('ankle', 23.5, 49.5, 64, 115),
             ('inner', 40, 54, 72, 105), ('armback', 349, 365, -6, 4), ('armback', 356, 375, -26.5, -21.5), ('muscle', 157, 255, -1, 21), ('over', 344, 369, 22, 29),
             ('toes', 59, 63, -133, -88), ('toes', 72.2, 77.2, -133, -87), ('toes', 81.2, 89.2, -133, -87), ('toes', 90.5, 99.5, -133, -88), ('over', 612, 668, -32.5, -26.5),
             ('over', 613, 667, -11.8, -9.8), ('over', 613, 667, 6, 8), ('under', 612, 668, -32.5, -26.5), ('under', 613, 667, -11.8, -9.8), ('under', 613, 667, 6, 8),
             ('over', 616.5, 622.5, -39.5, -33.5), ('over', 616.5, 622.5, -21.6, -15.6), ('over', 616.5, 622.5, -4.8, 1.2), ('over', 616.5, 622.5, 11.5, 17.5),
             ('over', 552, 557, -19, 0))

    def test_every_patch_lies_where_it_was_taken(self):
        got = []
        for frame, points in bodylines.PATCHES:
            with only(PATCHES=((frame, points),)):
                u, v = grid(points)
                got.append((frame, *box(u, v, bodylines.painted(*spots(frame, u, v), STEP) > .5)))
        self.assertEqual([g[0] for g in got], [w[0] for w in self.PATCHES])
        for have, want in zip(got, self.PATCHES):
            np.testing.assert_allclose(have[1:], want[1:], atol=1.1, err_msg=str(have))

    def test_every_line_lies_where_it_was_taken(self):
        self.assertEqual([line[0] for line in bodylines.LINES], [w[0] for w in self.LINES])
        for line, want in zip(bodylines.LINES, self.LINES):
            with only(LINES=(line,)):
                u, v = grid(line[1])
                got = box(u, v, bodylines.colours(*spots(line[0], u, v), STEP)[:, 0] < .95)
            np.testing.assert_allclose(got, want[1:], atol=1.6, err_msg=str((line[0], got)))

    def test_a_patch_has_one_tone_in_the_map_and_in_the_colour(self):
        for frame, points in bodylines.PATCHES:
            with only(PATCHES=((frame, points),)):
                u, v = grid(points)
                p, n = spots(frame, u, v)
                u, v, which = bodylines.seen(p, n)[frame]
                k = np.where(which, bodylines.within(u, v, points), 0)
                level, colour = bodylines.levels(p, n, .0005), bodylines.colours(p, n, .0005)
            self.assertTrue((k > .001).any(), frame)
            np.testing.assert_array_equal(level[k > .001], 255, frame)
            np.testing.assert_allclose(colour[k > .001], np.tile([.615, .61, .60], ((k > .001).sum(), 1)), err_msg=frame)
            np.testing.assert_array_equal(colour[k < -.0005], 1, frame)
            self.assertLess(level[k < -.0005].max(), 255, frame)   # it stops where the colour does

    def test_the_map_s_patch_is_half_a_millimetre_narrower(self):
        frame, points = 'front', ((.05, .8), (.09, .8), (.09, .84), (.05, .84))
        v = .8 + np.arange(-.0010, .0016, .0001)
        p, n = spots(frame, np.full(len(v), .07), v)
        with only(PATCHES=((frame, points),)):
            out = bodylines.painted(p, n, .0001), bodylines.painted(p, n, .0001, bodylines.NARROWER)
        self.assertAlmostEqual(v[out[1] > .5].min() - v[out[0] > .5].min(), .0005, delta=.00011)

    def test_a_line_is_as_wide_as_the_table_in_the_middle_and_thin_at_its_ends(self):
        line = 'front', ((.02, .9), (.06, .9)), .0026, bodylines.SOFT

        def wide(at):
            v = .9 + np.arange(-.004, .004, .00005)
            return (bodylines.colours(*spots('front', np.full(len(v), at), v), .0001)[:, 0] < .8).sum() * .05
        with only(LINES=(line,)):
            self.assertAlmostEqual(wide(.04), 2.6, delta=.1)
            self.assertAlmostEqual(wide(.031), 2.6, delta=.1)    # full from a quarter of its length on
            self.assertAlmostEqual(wide(.025), 1.6, delta=.15)
            self.assertLess(wide(.0205), .5)
            self.assertEqual(wide(.0190), 0)
            p, n = spots('front', np.array([.04]), np.array([.9]))
            np.testing.assert_allclose(bodylines.colours(p, n, .0001)[0], bodylines.SOFT)

    def test_a_line_is_drawn_over_a_patch(self):
        both = only(PATCHES=(('front', ((.03, .88), (.09, .88), (.09, .92), (.03, .92))),), LINES=(('front', ((.02, .9), (.10, .9)), .0026, bodylines.DARK),))
        with both:
            got = bodylines.colours(*spots('front', np.array([.06]), np.array([.9])), .0005)[0]
        np.testing.assert_allclose(got, np.array([.615, .61, .60]) * bodylines.DARK)

    def test_lines_are_of_the_width_of_a_pen(self):
        for frame, points, wide, colour in bodylines.LINES:
            self.assertTrue(.0019 <= wide <= .0050, (frame, points))
            self.assertIn(colour, ((.60, .57, .53), (.32, .27, .25), (.46, .41, .39)))

    def test_warm_places(self):
        self.assertEqual([(w[0], w[1]) for w in bodylines.WARMER[-4:]], [('heel', (.0720, .040)), ('front', (.078, .482)), ('armback', (.356, .000)), ('over', (.165, .004))])
        for frame, (a, b), (wide, high), warm in bodylines.WARMER:
            self.assertEqual(warm[0], 1)
            self.assertTrue(all(.94 < c < .97 for c in warm[1:]), frame)   # hardly seen
            u, v = a + np.array([0, .9, 1.1, 0, 0]) * wide, b + np.array([0, 0, 0, .9, -1.1]) * high
            with only(WARMER=((frame, (a, b), (wide, high), warm),)):
                got = bodylines.colours(*spots(frame, u, v), .0002)
            np.testing.assert_allclose(got, [warm, warm, (1, 1, 1), warm, (1, 1, 1)], atol=1e-9, err_msg=frame)

    def test_rims_of_the_nails(self):
        rims = np.array([(.07, .9, -.09)])
        p, n = spots('front', np.array([.07, .0704, .0708]), np.full(3, .9))
        with only():
            got = bodylines.colours(p, n, .0001, rims)
        np.testing.assert_allclose(got, [bodylines.SOFT, bodylines.SOFT, (1, 1, 1)])


class Turned(unittest.TestCase):
    """What the sheet has in the shade or in the light whatever the net says."""

    def test_strip_under_the_arm_and_inside_the_leg(self):
        # the arm's low edge at .20 m out is at 1.236 m, the leg's inner one at .19 m up 40.5 mm from the middle
        p = np.array([(.20, 1.235, 0), (.20, 1.237, 0), (.0395, .19, 0), (.0415, .19, 0), (.149, 1.20, 0), (.151, 1.20, 0), (.565, 1.20, 0), (.567, 1.20, 0), (.01, .129, 0), (.01, .131, 0), (.0, .769, 0), (.0, .771, 0)])
        far, level = bodylines.strips(p)
        self.assertEqual((far > 0).tolist(), [True, False, True, False, False, True, True, False, False, True, True, False])
        np.testing.assert_allclose(far[:4], [.001, -.001, .001, -.001], atol=1e-9)
        self.assertEqual(level[[0, 2]].tolist(), [255, -34])

    def test_side_of_the_trunk_under_the_band(self):
        # at .96 m it begins 22 mm behind the middle and 124 mm to the side
        rows = np.array([(.13, .96, .030), (.13, .96, .018), (.122, .96, .05), (.126, .96, .05), (.149, 1.0, .05), (.151, 1.0, .05), (.14, .899, .07), (.155, .905, .07), (.11, 1.114, .05), (.11, 1.116, .05)])
        self.assertEqual((bodylines.ribs(rows) > 0).tolist(), [True, False, False, True, True, False, False, False, True, False])

    def test_levels_of_plain_places(self):
        at = lambda *place, n: bodylines.levels(np.array([place], float), np.array([n], float), .001)[0]
        with only():
            self.assertAlmostEqual(at(.14, 1.05, -.05, n=AHEAD), 141)          # all the body a little longer in the light
            self.assertAlmostEqual(at(.05, 1.0, -.05, n=AHEAD), 155)           # the belly more
            self.assertAlmostEqual(at(.05, 1.0, .05, n=BEHIND), 141)
            self.assertAlmostEqual(at(.05, .909, -.05, n=AHEAD), 141)
            self.assertAlmostEqual(at(.05, 1.101, -.05, n=AHEAD), 141)
            self.assertAlmostEqual(at(.086, 1.0, -.05, n=AHEAD), 141)
            self.assertAlmostEqual(at(.529, 1.26, 0, n=UP), 141)               # the palm's side
            self.assertAlmostEqual(at(.551, 1.26, 0, n=UP), 171)
            self.assertAlmostEqual(at(.07, .05, .05, n=(0, -.5, .87)), 251)    # the heel, but for a strip by the floor
            self.assertAlmostEqual(at(.07, .0265, .05, n=(0, -.5, .87)), 141)
            self.assertAlmostEqual(at(.07, .0315, .05, n=(0, -.5, .87)), 251)
            self.assertAlmostEqual(at(.07, .086, .05, n=BEHIND), 141)
            self.assertAlmostEqual(at(.07, .05, .019, n=AHEAD), 141)

    def test_levels_of_what_is_turned_away(self):
        at = lambda *place, n: bodylines.levels(np.array([place], float), np.array([n], float), .001)[0]
        with mock.patch.multiple(bodylines, PINS=()):
            self.assertAlmostEqual(at(.20, 1.22, 0, n=DOWN), 255)
            self.assertAlmostEqual(at(.02, .4, .03, n=IN), 128 - 34)
            self.assertAlmostEqual(at(.65, 1.264, -.030, n=BEHIND), 128 - 40)       # between two fingers

    def test_between_the_fingers(self):
        rows = [((.650, 1.26, z), n) for z, n in ((-.030, BEHIND), (-.030, AHEAD), (-.030, UP), (-.039, BEHIND), (-.0415, BEHIND), (.014, BEHIND), (.016, BEHIND))]
        rows += [((.6275, 1.26, -.030), BEHIND), ((.6345, 1.26, -.030), BEHIND), ((.65, .5, -.030), BEHIND), ((.65, 1.26, -.030), (0, .6, .8)), ((.65, 1.26, -.030), (0, -.6, .8)),
                 ((.65, 1.26, -.030), (.9, 0, .45)), ((.65, 1.26, -.030), (.85, 0, .53))]
        got = bodylines.between_fingers(*(np.array(k, float) for k in zip(*rows)))
        np.testing.assert_allclose(got, [1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1], atol=1e-9)


class Leg(unittest.TestCase):
    """A smooth leg about the table's middle line."""
    ROUND, UP = np.arange(-180, 180, 2.5), np.arange(.05, .93, .005)

    @classmethod
    def setUpClass(cls):
        turn, y = (k.ravel() for k in np.meshgrid(np.radians(cls.ROUND), cls.UP))
        up, across, deep = np.transpose(bodylines.LEG)
        cls.n = np.stack([np.sin(turn), 0 * y, -np.cos(turn)], 1)
        cls.p = np.stack([np.interp(y, up, across), y, np.interp(y, up, deep)], 1) + .045 * cls.n
        cls.turn, cls.y = np.degrees(turn), y

    def row(self, out, y):
        return dict(zip(self.ROUND.tolist(), out[np.abs(self.y - y) < 1e-6]))

    def test_degrees_round_it(self):
        got = bodylines.about_the_leg(self.p[:, 0], self.p[:, 2], self.y)
        np.testing.assert_allclose((got - self.turn + 180) % 360 - 180, 0, atol=1e-6)

    def test_the_middle_line_at_the_shin_and_the_thigh(self):
        x, z, y = np.array([(.087, -.01, .30), (.137, .042, .30), (.091, -.05, .75), (.041, -.004, .75), (.092, .05, .85)]).T
        got = bodylines.about_the_leg(x, z, y)
        np.testing.assert_allclose(np.abs(got), [0, 90, 0, 90, 180], atol=1)
        self.assertLess(got[3], 0)   # the inner side

    def test_what_a_place_round_it_gains_and_loses(self):
        out = bodylines.round_the_leg(self.p, self.n)
        low, high = self.row(out, .30), self.row(out, .65)
        for at, want in ((90, -16), (62.5, -16), (117.5, -16), (55, -8), (125, -8), (47.5, 0), (132.5, 0), (-180, 0), (-90, 0), (-120, 0)):
            self.assertAlmostEqual(low[at], want, delta=.6, msg=at)
        # the front and the inner side before the strip; under the knee only past the shin
        for at, thigh, shin in ((-80, 0, 0), (-75, 6.8, 6.8), (-67.5, 18, 18), (-35, 18, 18), (-27.5, 18, 9), (-20, 18, 0), (0, 18, 0), (30, 18, 0), (37.5, 9, 0), (45, 0, 0)):
            self.assertAlmostEqual(high[at], thigh, delta=.6, msg=at)
            self.assertAlmostEqual(low[at], shin, delta=.6, msg=at)
        for y, want in ((.495, 0), (.53, 9), (.565, 18)):
            self.assertAlmostEqual(self.row(out, y)[0], want, delta=.6, msg=y)
        for y, want in ((.115, 0), (.15, -8), (.185, -16), (.79, -16), (.83, -8), (.865, 0)):
            self.assertAlmostEqual(self.row(out, y)[90], want, delta=.6, msg=y)

    def test_a_net_with_corners_has_the_shade_s_edge_of_a_smooth_one(self):
        # every centimetre of the net is turned off by four degrees, in turns
        odd = np.where(np.round(self.y / .005).astype(int) // 2 % 2, 1, -1)
        rough = self.off(4 * odd)
        which = (self.y > .2) & (self.y < .75)

        def teeth(more, light):
            """How far the light's turn strays from a smooth leg's, where it goes into the shade."""
            light = np.array(light) / np.linalg.norm(light)
            smooth = self.n @ light
            edge = which & (np.abs(smooth - .1) < .06) & (self.turn * light[0] < 0)   # a place is evened for the light from the leg's other side
            return np.std((rough @ light + more / 80 - smooth)[edge])
        plain = bodylines.round_the_leg(self.p, self.n)
        gain = bodylines.round_the_leg(self.p, rough) - plain
        # the light of the sheet from the front on both sides, and from behind
        for light in ((.5, .42, -.64), (-.5, .42, -.64), (.5, .42, .64), (-.5, .42, .64)):
            self.assertLess(teeth(gain, light), .1 * teeth(0 * gain, light), light)
        # and turned up and down by turns, which the light from above reads
        rough = unit(self.n + np.outer(.1 * odd, UP))
        gain = bodylines.round_the_leg(self.p, rough) - plain
        for light in ((.5, .42, -.64), (-.5, .42, .64)):
            self.assertLess(teeth(gain, light), .1 * teeth(0 * gain, light), light)

    def off(self, degrees):
        """The leg's normals turned round it by so much."""
        c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
        return np.stack([c * self.n[:, 0] + s * self.n[:, 2], 0 * c, -s * self.n[:, 0] + c * self.n[:, 2]], 1)

    def test_a_slow_bend_of_the_leg_stays(self):
        # one wave over half a metre, and two round the leg: the leg's own shape, not the net's corners
        plain = bodylines.round_the_leg(self.p, self.n)
        which = (self.y > .25) & (self.y < .70)
        for name, wave, most in (('down it', np.sin(self.y / .5 * 2 * np.pi), .25), ('round it', np.sin(np.radians(2 * self.turn)), .15)):
            gain = bodylines.round_the_leg(self.p, self.off(4 * wave)) - plain
            self.assertLess(np.abs(gain[which]).max(), most * 80 * .9 * np.sin(np.radians(4)), name)


class Pins(unittest.TestCase):
    """The edges of shade held to the lines measured on the sheet."""
    LIGHT = .64, .60 * .83, .42

    def at(self, pin, k, off, turn=0.):
        """A place `off` metres in the shade past the line of a pin at its row `k`, looking at the eye, and the light the game has for that view."""
        limb, eye, side, across, _reach, rows = pin
        along, outline, wide = rows[k]
        eye, side, across = (np.array(v, float) for v in (eye, side, across))
        up = np.array([0., 1, 0]) if limb == 'leg' else np.array([-.848, .530, 0])
        # the place with that height (or that far out along the arm) and that much across, on the limb's own side of the body
        first = np.array([0., 1, 0]) if limb == 'leg' else np.array([1., 0, 0])
        third = np.cross(first, across)
        p = np.linalg.solve(np.array([first, across, third]), [along, outline - wide + off, .12 if limb == 'leg' else -1.28 * abs(third[1])])
        n = np.cos(turn) * eye + np.sin(turn) * side
        light = self.LIGHT[0] * eye + self.LIGHT[1] * side + self.LIGHT[2] * up
        return p, n / np.linalg.norm(n), light / np.linalg.norm(light)

    def lit(self, pin, k, off, level, turn=0.):
        """How far the place is from the shade, in the light's turn: the game draws shade under 0."""
        p, n, light = self.at(pin, k, off, turn)
        with mock.patch.object(bodylines, 'PINS', (pin,)):
            out = bodylines.pinned(p[None], n[None], np.array([float(level)]))[0]
        return n @ light + (out - 128) / 80 - .1, out

    def test_the_shade_begins_on_the_line_of_the_table(self):
        for number, pin in enumerate(bodylines.PINS):
            for k in range(1, len(pin[5]) - 1):
                for turn in (0, -.6, .6):
                    on, before, behind = (self.lit(pin, k, off, 128, turn)[0] for off in (1e-9, -.002, .002))
                    self.assertAlmostEqual(on if on < .001 else 0, 0, delta=.001, msg=(number, k))   # or it was in the shade before
                    self.assertGreater(before, .03, (number, k, turn))
                    self.assertLess(behind, -.03, (number, k, turn))

    def test_where_the_lines_were_measured(self):
        # the row's place along the limb, and how far across the shade begins
        for pin, along, edge in zip(bodylines.PINS, (.30, .30, .70, .28, .22), (.0794, .0073, .1470, .0122, 1.2977)):
            rows = np.array(pin[5])
            self.assertAlmostEqual(np.interp(along, rows[:, 0], rows[:, 1] - rows[:, 2]), edge, delta=.0005)
        self.assertEqual([pin[4] for pin in bodylines.PINS], [.035, .020, .045, .030, .034])   # how far before it the light is held

    def test_it_is_steep_over_nine_millimetres_and_level_after(self):
        pin = bodylines.PINS[0]
        behind = [self.lit(pin, 10, off, 255)[0] * 80 for off in (.00225, .0045, .010)]
        np.testing.assert_allclose(behind, [-3, -6, -6], atol=.01)
        before = [self.lit(pin, 10, off, -200)[0] * 80 for off in (-.00225, -.0045, -.010)]
        np.testing.assert_allclose(before, [3, 6, 6], atol=.01)

    def test_deeper_shade_and_brighter_light_stay(self):
        pin = bodylines.PINS[0]
        self.assertEqual(self.lit(pin, 10, .01, -40)[1], -40)
        self.assertEqual(self.lit(pin, 10, -.01, 250)[1], 250)

    def test_its_reach_and_its_ends(self):
        for pin in bodylines.PINS:
            for off, moved in ((-pin[4] + .0005, True), (-pin[4] - .0005, False)):
                self.assertEqual(self.lit(pin, 3, off, -300)[1] != -300, moved, off)
        # not past its first and last rows, not on what looks away, not on the other limb
        pin = bodylines.PINS[0]
        p, n, _light = self.at(pin, 10, .01)
        rows = [(p, n), (p * [1, 0, 1] + [0, .077, 0], n), (p * [1, 0, 1] + [0, .836, 0], n), (p, n * [-1, 1, 1]), (p * OTHER, n * OTHER), (p * [1, 0, 1] + [.1, .4, 0], n)]
        out = bodylines.pinned(*(np.array(k) for k in zip(*rows)), np.full(len(rows), 255.))
        self.assertEqual((out < 255).tolist(), [True, False, False, False, True, True])
        arm = bodylines.PINS[3]
        p, n, _light = self.at(arm, 5, .01)
        moved = lambda q: bodylines.pinned(np.array([q]), n[None], np.array([255.]))[0] < 255
        self.assertEqual([moved(p), moved(p * [1, 0, 1] + [0, 1.14, 0])], [True, False])

    def test_the_level_given_is_not_touched(self):
        p, n, _light = self.at(bodylines.PINS[0], 10, .01)
        level = np.array([255.])
        bodylines.pinned(p[None], n[None], level)
        self.assertEqual(level[0], 255)


class Normals(unittest.TestCase):
    """Those the game draws her lines by."""

    def test_only_toes_and_fingers_change_and_no_place_does(self):
        p, n, _skin = body()
        was = p.copy(), n.copy()
        out = bodylines.unlined(p, n)
        np.testing.assert_array_equal(p, was[0])
        np.testing.assert_array_equal(n, was[1])
        np.testing.assert_allclose(np.linalg.norm(out, axis=1), 1, atol=1e-9)
        moved = np.abs(out - n).max(1) > 1e-6
        toe = (p[:, 2] < -.082) & (p[:, 1] < .05)
        finger = (p[:, 1] > 1.15) & (np.abs(p[:, 0]) > .62) & (p[:, 2] > -.062)
        self.assertFalse((moved & ~toe & ~finger).any())
        self.assertGreater((moved & toe).sum(), 100)
        self.assertGreater((moved & finger).sum(), 300)
        one = bodylines.unlined(p[:200] * OTHER, n[:200] * OTHER)
        np.testing.assert_allclose(one, out[:200] * OTHER, atol=1e-12)

    def test_limits_of_the_toes(self):
        rows = [((x, y, z), BEHIND) for x, y, z in ((.07, .03, -.0815), (.07, .03, -.101), (.07, .0495, -.101), (.07, .0505, -.101))]
        out = bodylines.unlined(*(np.array(k, float) for k in zip(*rows)))
        self.assertEqual((np.abs(out - [BEHIND]).max(1) > 1e-6).tolist(), [False, True, True, False])
        half = bodylines.unlined(np.array([(.074, .03, -.091)]), np.array([BEHIND], float))[0]   # between the two numbers half of each
        np.testing.assert_allclose(half, unit(np.array([(0, .7, -.7)]) / (2 * .98 ** .5) + [(0, 0, .5)])[0], atol=1e-9)
        # one rounded edge: up and ahead in its middle, aside at its ends
        across = np.array([(.042, .03, -.101), (.074, .03, -.101), (.106, .03, -.101)])
        want = unit(np.array([(-1, .7, -.35), (0, .7, -.7), (1, .7, -.35)]))
        np.testing.assert_allclose(bodylines.unlined(across, np.tile([BEHIND], (3, 1)).astype(float)), want, atol=1e-9)

    def test_limits_of_the_fingers(self):
        rows = [(.6195, 1.2655, 0), (.6345, 1.2655, 0), (.65, 1.2655, -.0615), (.65, 1.2655, -.0625), (.65, 1.14, 0)]
        out = bodylines.unlined(np.array(rows), np.tile([UP], (5, 1)).astype(float))
        self.assertEqual((np.abs(out - [UP]).max(1) > 1e-6).tolist(), [False, True, True, False, False])
        half = bodylines.unlined(np.array([(.627, 1.2655, 0)]), np.array([UP], float))[0]
        np.testing.assert_allclose(half, [np.cos(np.radians(62.5)), np.sin(np.radians(62.5)), 0], atol=1e-9)   # half way from straight up to 35 degrees
        # a plain round edge: the normal looks along the finger in its middle, up over it, down under it
        high = np.array([(.65, 1.2655 + k, 0) for k in (-.007, -.0035, 0, .0042)])
        got = np.degrees(np.arcsin(bodylines.unlined(high, np.tile([UP], (4, 1)).astype(float))[:, 1]))
        np.testing.assert_allclose(got, [-75, -30, 35, 80], atol=1e-6)

    def test_rims_are_the_open_edges_of_the_nails_islands(self):
        # two triangles of one island of the layout, a third far off in it
        p = np.array([(0, 0, 0), (.01, 0, 0), (.01, .01, 0), (0, .01, 0), (.5, 0, 0), (.5, .01, 0), (.51, 0, 0)])
        t = np.array([(0, 1, 2), (0, 2, 3), (4, 5, 6)])
        islands = lambda x, y: np.array([*[(x / 1024, y / 1024)] * 4, *[(.1, .1)] * 3])
        q = bodylines.nails(p, t, islands(350, 900))
        self.assertEqual(len(q), 4 * 5)
        self.assertTrue((np.minimum.reduce([q[:, 0], q[:, 1], .01 - q[:, 0], .01 - q[:, 1]]) < 1e-9).all())   # not the edge between the two
        for x, y, seen in ((321, 900, True), (319, 900, False), (381, 900, True), (383, 900, False), (1024 - 350, 900, True), (350, 809, True), (350, 807, False)):
            self.assertEqual(len(bodylines.nails(p, t, islands(x, y))) > 0, seen, (x, y))


class Figure_(unittest.TestCase):
    """The drawing on her own net, as the game's file has it."""

    @classmethod
    def setUpClass(cls):
        cls.p, cls.n, cls.skin = body()
        cls.colour = bodylines.colours(cls.p, cls.n, .0007)
        cls.level = bodylines.levels(cls.p, cls.n, .0013)

    def test_both_halves_have_the_same_drawing(self):
        np.testing.assert_allclose(bodylines.colours(self.p * OTHER, self.n * OTHER, .0007), self.colour, atol=1e-9)
        np.testing.assert_allclose(bodylines.levels(self.p * OTHER, self.n * OTHER, .0013), self.level, atol=1e-6)

    def test_pictures_are_as_large_and_as_fine_as_the_drawing_thinks(self):
        g = glb.Glb(GAME)
        q = next(m for m in g.json['meshes'] if m['name'] == wholebody.MESH)['primitives'][0]
        size = lambda of: Image.open(io.BytesIO(g.view(g.json['images'][g.json['textures'][of]['source']]['bufferView'])[0])).size
        own = g.json['materials'][q['material']]
        self.assertEqual(size(own['pbrMetallicRoughness']['baseColorTexture']['index']), (wholebody.SIZE,) * 2)
        self.assertEqual(size(own['occlusionTexture']['index']), (wholebody.MAP,) * 2)
        p, uv, t = g.array(q['attributes']['POSITION']).astype(float), g.array(q['attributes']['TEXCOORD_0']).astype(float), g.array(q['indices']).reshape(-1, 3).astype(int)
        long = lambda v: np.linalg.norm(v[t[:, 0]] - v[t[:, 1]], axis=1)
        t = t[p[t[:, 0], 1] < 1.1]   # but for the arms, whose hands have the scale of the game's
        self.assertAlmostEqual(np.median(long(p) / long(uv).clip(1e-6)), wholebody.METRES, delta=.08)

    def test_every_patch_and_line_finds_its_place_on_the_net(self):
        for table, by in ((bodylines.PATCHES, .0), (bodylines.LINES, .006)):
            for frame, points, *_rest in table:
                u, v, which = bodylines.seen(self.p, self.n)[frame]
                k = bodylines.near(u, v, which & self.skin, points, by)
                self.assertGreater(len(k), 0, (frame, points[0]))

    def test_nothing_is_drawn_on_the_bust_and_the_front_of_the_hips(self):
        x, y, z = np.abs(self.p[:, 0]), self.p[:, 1], self.p[:, 2]
        ahead = self.n[:, 2] < 0
        for name, which in {'hips': ahead & (x < .14) & (y > .775) & (y < .925), 'bust': ahead & (x < .135) & (y > 1.115) & (y < 1.262)}.items():
            self.assertGreater(which.sum(), 300, name)
            np.testing.assert_array_equal(self.colour[which], 1, name)
            self.assertEqual(bodylines.painted(self.p, self.n, .0013)[which].max(), 0, name)
        # and no place of them, whatever the net there
        u, v = (k.ravel() for k in np.meshgrid(np.arange(0, .14, .002), np.r_[np.arange(.775, .925, .002), np.arange(1.115, 1.262, .002)]))
        for turn in (-50, 0, 50):
            n = np.tile([np.sin(np.radians(turn)), 0, -np.cos(np.radians(turn))], (len(u), 1))
            np.testing.assert_array_equal(bodylines.colours(np.stack([u, v, 0 * u - .08], 1), n, .0013), 1)


class Layer(unittest.TestCase):
    """The calm light of the navy behind (`baselayer.tone`), and where its patch of the picture lies."""

    def test_its_lighter_middle_and_darker_edge(self):
        at = lambda *rows: baselayer.tone(np.array(rows, float))
        np.testing.assert_allclose(at((.070, .868, .09), (-.070, .868, .09)), 1.08)
        np.testing.assert_allclose(at((.070, .868 + .25 * .078, .09), (.070 + .25 * .088, .868, .09)), 1.08, atol=1e-9)
        np.testing.assert_allclose(at((.070, .868 - 1.25 * .078, .09), (.070 + 1.25 * .088, .868, .09)), .84, atol=1e-9)
        np.testing.assert_allclose(at((.070, .868 + .75 * .078, .09)), .96, atol=1e-9)

    def test_only_the_lower_part_behind(self):
        out = baselayer.tone(np.array([(.070, .868, 0), (.070, .868, -.09), (.070, .868, .031), (.070, .991, .09), (.14, 1.13, .09)]))
        np.testing.assert_allclose(out, [1, 1, 1.08, 1, 1], atol=1e-9)
        self.assertLess(baselayer.tone(np.array([(.070, .959, .09)]))[0], .9)

    def test_patch_runs_from_darker_to_lighter_and_the_others_are_one_colour(self):
        navy = baselayer.patch((100, 50, 200), baselayer.NAVY).astype(float)
        self.assertEqual(navy.shape, (24, 24, 3))
        np.testing.assert_array_equal(navy[0], navy[-1])
        np.testing.assert_allclose(navy[0, [0, 3, 20, 23]], [(78, 39, 156)] * 2 + [(110, 55, 220)] * 2, atol=2.2)
        self.assertLess(navy[0, 3, 2], navy[0, 5, 2])
        for k in (baselayer.PLUM, baselayer.BLACK):
            np.testing.assert_array_equal(baselayer.patch((74, 40, 70), k), np.tile([74, 40, 70], (24, 24, 1)))

    def test_a_place_takes_the_colour_of_its_tone(self):
        p = np.array([(.070, .868, .09), (.070 + 1.25 * .088, .868, .09), (.070, .868, -.09), (.070, .868 + .75 * .078, .09)])
        row = baselayer.patch((200, 200, 200), baselayer.NAVY)[0, :, 0].astype(float)
        got = np.interp(baselayer.along(p) * 24 - .5, np.arange(24), row)
        np.testing.assert_allclose(got, 200 * baselayer.tone(p), atol=1.5)
        self.assertTrue((baselayer.along(p) > 3.9 / 24).all() and (baselayer.along(p) < 20.1 / 24).all())   # never by the patch's edge


class Sheet(unittest.TestCase):
    """The body's two pictures (`wholebody.sheet`)."""

    def test_hands_keep_the_game_s_picture_and_the_rest_is_drawn(self):
        # two plates before the belly, side by side: the left one is laid on the hands' place
        x, y, z = .02, .90, -.09
        square = np.array([(0, 0), (.1, 0), (.1, .1), (0, .1)])
        p = np.concatenate([np.c_[x + square[:, 0], y + square[:, 1], np.full(4, z)] for _ in range(2)])
        uv = np.concatenate([(square * 3 + (.1, .1)), (square * 3 + (.55, .1))])
        t = np.array([(0, 1, 2), (0, 2, 3), (4, 5, 6), (4, 6, 7)])
        skin = Image.new('RGB', (64, 64), (10, 200, 30))
        line = ('front', ((.03, .95), (.11, .95)), .01, (.5, .5, .5))
        part = Part(p, np.tile([0., 0, -2], (8, 1)), uv, None, None, t, Image.new('RGBA', (8, 8)))
        with only(LINES=(line,)), mock.patch.multiple(wholebody, SIZE=256, MAP=128):
            colour, shade = wholebody.sheet(part, (200., 160., 120.), np.array([True, True, False, False]), skin, None)
        self.assertEqual((colour.size, shade.size), ((256, 256), (128, 128)))
        at = lambda image, u, v: image.getpixel((int(u * image.width), int(v * image.height)))[:3]
        self.assertEqual(at(colour, .15, .15), (10, 200, 30))
        self.assertEqual(at(colour, .60, .15), (200, 160, 120))
        self.assertEqual(at(colour, .70, .25), (100, 80, 60))
        self.assertEqual(at(colour, .25, .25), (5, 100, 15))
        self.assertEqual(at(shade, .60, .24), (155, 155, 155))   # the belly's level
        self.assertEqual(at(shade, .95, .95), (128, 128, 128))   # neutral where nothing is


if __name__ == '__main__':
    unittest.main()
