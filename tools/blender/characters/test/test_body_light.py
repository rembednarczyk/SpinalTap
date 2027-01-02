"""The light on Seki's drawn body (ADR-0132 E14a2): the shade's edge down a leg, the edges held to the sheet's lines (`PINS`), the normals of her outline.

Run: python3 -I tools/blender/characters/test/test_body_light.py
"""
import os
import sys
import unittest
from unittest import mock

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from test_body_lines import BEHIND, OTHER, UP, body, bodylines, unit  # noqa: E402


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
        # every two centimetres of the net are turned off by four degrees, in turns
        odd = np.where(np.round(self.y / .005).astype(int) // 4 % 2, 1, -1)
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

    def test_the_map_has_them(self):
        p, n, light = self.at(bodylines.PINS[0], 10, .01)
        self.assertAlmostEqual(bodylines.levels(p[None], n[None], .001)[0], 128 + 80 * (.1 - n @ light) - 6, delta=.01)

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


if __name__ == '__main__':
    unittest.main()
