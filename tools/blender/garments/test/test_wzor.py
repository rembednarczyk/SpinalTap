"""Tests of the apron against cloth simulated in Blender (ADR-0132 E3f); numpy, scipy, Pillow, Blender 4.0; about 5 min, the last three about a minute a step.

    python3 -I tools/blender/garments/test/test_wzor.py [Settings|Measures|Cloth|Hanging|Stride|Kneel]

The simulation is a measure, no part of a file: between two numbers of threads a kneeling sheet lies up to 3 cm elsewhere, so the limits leave that much.
"""
import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
CHARACTERS = os.path.join(HERE, '..', '..', 'characters')
sys.path[:0] = [os.path.join(HERE, '..'), CHARACTERS]
import numpy as np  # noqa: E402

import drape  # noqa: E402
import garmentcheck  # noqa: E402
import gcard  # noqa: E402
import wzor  # noqa: E402

MATERIALS = gcard.read('materials')
RUN, KNEEL_L, KNEEL_R, SEAT, UPRIGHT = 4, 10, 11, 12, 13  # of `drape.STEPS`
HALF_CM = {SEAT: 4.0, UPRIGHT: 2.0}  # how far half of the points of the file's sheet lie from the simulated cloth: measured 3.5 and 1.5
STILL_MM, IN_CM2 = 3, 1  # how far a point of cloth at rest goes in a frame, and how much of a sheet that lies on the trousers is in them


class Settings(unittest.TestCase):
    def test_canvas_falls_holds_and_folds_as_the_numbers_of_e3e(self):
        self.assertEqual(tuple(drape.sukno(MATERIALS['plotno'])), (.0012, .5, .95))
        self.assertEqual(MATERIALS['plotno']['luz_w_ruchu_mm'] / 1000, .014)

    def test_a_heavier_a_rougher_and_a_stiffer_cloth_goes_the_right_way(self):
        low, high = (drape.sukno({'ciezar_g_m2': w, 'tarcie': f, 'zgiecie_uNm': b}) for w, f, b in ((100, .2, 10), (300, .6, 90)))
        self.assertEqual(low.stiff, .5)
        self.assertAlmostEqual(high.stiff, .9)
        self.assertAlmostEqual(high.fall / low.fall, 3)
        self.assertGreater(high.grip, low.grip)
        self.assertLess(max(drape.sukno(m).stiff for m in MATERIALS.values()), 1)

    def test_blenders_own_cotton_denim_and_leather_lie_near_the_curves(self):
        for key, mass, tension, bending in (('bawelna', .3, 15, .5), ('dzins', 1, 40, 10), ('skora', None, 80, 150)):  # presets of Blender 4.0; its leather weighs no more than cotton
            own = wzor.settings(MATERIALS[key])
            with self.subTest(key):
                if mass:
                    self.assertTrue(.8 < own['mass'] / mass < 1.25, own['mass'])
                self.assertTrue(.8 < own['tension'] / tension < 1.25, own['tension'])
                self.assertTrue(.7 < own['bending'] / bending < 1.4, own['bending'])
        self.assertEqual(wzor.settings(MATERIALS['guma'])['friction'], 80)  # the most Blender takes
        canvas = wzor.settings(MATERIALS['plotno'])
        self.assertEqual((canvas['friction'], canvas['room']), (50, .014))
        self.assertAlmostEqual(canvas['mass'], .8)

    def test_a_finer_net_keeps_the_sheet(self):
        p, t = np.array([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0.]]), np.array([[0, 1, 2], [0, 2, 3]])
        cut, q, free = wzor.finer(t, p, np.array([0, 1, 1, 0.]))
        area = np.cross(q[cut[:, 1]] - q[cut[:, 0]], q[cut[:, 2]] - q[cut[:, 0]])[:, 2] / 2
        self.assertEqual((len(cut), len(q)), (8, 9))
        self.assertTrue(np.allclose(area, 1 / 8))
        self.assertTrue(np.allclose(free, q[:, 0]))
        self.assertTrue(np.array_equal(q[:4], p))
        again, r = wzor.finer(cut, q)
        middle = r[again].mean(1)
        self.assertEqual((middle[:, 0] > middle[:, 1]).tolist(), [True, False] * 16)  # the parts of a triangle stand where `simulated` looks for them


BOX = np.array([[x, y, z] for x in (0, 1) for y in (0, 1) for z in (0, 1.0)])  # a closed body, a metre wide
SIDES = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])


def flag(x0, x1):
    """A sheet half a metre high in the middle of the box, from x0 to x1."""
    return np.array([[x0, .25, .5], [x1, .25, .5], [x1, .75, .5], [x0, .75, .5]]), np.array([[0, 1, 2], [0, 2, 3]])


class Measures(unittest.TestCase):
    def test_what_lies_in_a_body_is_counted_and_no_more(self):
        for x0, x1, cm2 in ((.1, .9, 4000), (.5, 1.5, 2500), (1.02, 1.5, 0), (-.9, 1.8, 5000)):
            for cuts in (wzor.CUTS, 20):
                with self.subTest(x0=x0, x1=x1, cuts=cuts):
                    self.assertAlmostEqual(garmentcheck.within(*flag(x0, x1), BOX, SIDES, cuts), cm2, delta=.6 * (x1 - x0) * 5000 / cuts)
                    self.assertAlmostEqual(garmentcheck.within(*flag(x0, x1), BOX, SIDES[:, ::-1], cuts), cm2, delta=.6 * (x1 - x0) * 5000 / cuts)  # a body turned inside out holds as much

    def test_at_an_open_end_a_place_is_in_the_body_up_to_its_rim(self):
        """Trousers have no lid: before their end the body stands round less than half of a place, behind it round more."""
        for x0, x1, share in ((1.02, 1.4, 0), (.6, .98, 1)):
            p, t = flag(x0, x1)
            with self.subTest(x0=x0):
                self.assertAlmostEqual(garmentcheck.within(p, t, BOX, np.delete(SIDES, (2, 3), 0)), share * (x1 - x0) * 5000, places=6)

    def test_the_parts_that_stand_on_their_heads_are_looked_at_too(self):
        p, t = np.array([[-1.5, -.7, .5], [2.5, -.7, .5], [.5, 2.9, .5]]), np.array([[0, 1, 2]])
        self.assertAlmostEqual(garmentcheck.within(p, t, BOX, SIDES, 2), 4 * 3.6 / 2 * 1e4 / 4, places=6)  # only the middle one of the four

    def test_a_corner_that_cuts_in_is_seen_though_the_middle_is_out(self):
        p, t = np.array([[.7, .5, .5], [2, .1, .5], [2, .9, .5]]), np.array([[0, 1, 2]])
        self.assertEqual(garmentcheck.within(p, t, BOX, SIDES, 1), 0)
        self.assertGreater(garmentcheck.within(p, t, BOX, SIDES, wzor.CUTS), 100)

    def test_a_triangle_half_held_hangs(self):
        t = np.array([[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]])
        self.assertEqual(wzor.hanging(t, np.array([0, 0, 0, .01, 1, 1])).tolist(), [False, True, True, True])

    def test_the_way_to_the_simulated_sheet_is_that_of_the_points_that_hang_free(self):
        own, free = np.zeros((104, 3)), np.array([0, .5, .99] + [1.0] * 101)
        x = np.array([[0, 0, 0]] * 3 + [[0, -k / 100, 0] for k in range(101)])
        got = wzor.apart(x, own, free, [101, 102, 103])
        self.assertEqual({k: round(v, 6) for k, v in got.items()}, {'polowa': 50, 'p95': 95, 'najwiecej': 100, 'rabek': -99})


def board(slope, frames, held=False, away=0.0, **own):
    """(centimetres a square of canvas goes down along a board that leans `slope` degrees, centimetres it goes down at all, centimetres over the board, millimetres a
    point goes in the last frame); `held`: at its upper edge; `away`: metres the board lies under it; `own`: other numbers than the card's."""
    x, y = (k.ravel() for k in np.meshgrid(np.linspace(-.15, .15, 13), np.linspace(0, .3, 13)))
    k = np.arange(169).reshape(13, 13)
    t = np.concatenate([np.column_stack([a.ravel() for a in q]) for q in ((k[:-1, :-1], k[:-1, 1:], k[1:, 1:]), (k[:-1, :-1], k[1:, 1:], k[1:, :-1]))])
    s, c = np.sin(np.radians(slope)), np.cos(np.radians(slope))
    on = lambda x, y, up: np.column_stack([x, y * s + up * c, y * c - up * s])
    given = {**wzor.settings(MATERIALS['plotno']), **own}
    sheet, under = on(x, y, given['room'] + .002), on(np.array([-1, 1, 1, -1.0]), np.array([-2, -2, 1, 1.0]), -away)
    p, went = wzor.blender({'sheet': [sheet] * 2, 'sheet_t': t, 'held': (y > .27) * float(held), 'gap': 1, 'still': frames, 'body': [under] * 2, 'body_t': [[0, 2, 1], [0, 3, 2]], **given})
    return -((p - sheet) @ [0, s, c]).min() * 100, -(p - sheet)[:, 1].min() * 100, (p @ [0, c, -s]).mean() * 100, went.max() * 1000


@unittest.skipUnless(os.path.exists(wzor.BLENDER), 'bez Blendera')
class Cloth(unittest.TestCase):
    """Each number of `wzor.settings` does in Blender what it says: small sheets, a second or two each."""

    def test_a_rougher_cloth_slides_less(self):
        smooth, canvas, rough = (board(30, 20, friction=f)[0] for f in (0.0, 50.0, 80.0))  # measured 116, 16 and .06 cm
        self.assertGreater(smooth, 80)
        self.assertTrue(5 < canvas < 40, canvas)
        self.assertLess(rough, 1)

    def test_a_cloth_keeps_its_room_over_the_body(self):
        for room in (.014, .028):
            self.assertAlmostEqual(board(30, 20, room=room)[2], room * 100, delta=.15)

    def test_a_heavier_cloth_stretches_more_and_a_firmer_one_less(self):
        own = wzor.settings(MATERIALS['plotno'])
        canvas, heavy, firm = (board(90, 60, True, 3, **k)[0] for k in ({}, {'mass': own['mass'] * 3}, {'tension': own['tension'] * 3}))  # measured .028, .082 and .009 cm
        self.assertGreater(heavy / canvas, 2)
        self.assertLess(firm / canvas, .5)

    def test_a_stiffer_cloth_droops_less(self):
        canvas, stiff = (board(0, 300, True, 3, **k)[1] for k in ({}, {'bending': wzor.settings(MATERIALS['plotno'])['bending'] * 10}))  # measured 27.4 and 26.8 cm
        self.assertGreater(canvas - stiff, .3)

    def test_the_last_frame_tells_cloth_at_rest_from_one_that_still_goes(self):
        self.assertLess(board(30, 60, True)[3], STILL_MM)  # measured 0
        self.assertGreater(board(30, 20)[3], STILL_MM)  # measured 14: it slides


class Worn(unittest.TestCase):
    """Mori's apron in some of the `drape.STEPS`."""
    STEPS = ()

    @classmethod
    def setUpClass(cls):
        if not cls.STEPS or not os.path.exists(wzor.BLENDER):
            raise unittest.SkipTest('bez Blendera')
        with tempfile.TemporaryDirectory() as tmp:
            base, card = os.path.join(tmp, 'glowa.vrm'), os.path.join(CHARACTERS, 'chars', 'mori', 'karta.json')
            subprocess.run([sys.executable, '-I', os.path.join(CHARACTERS, 'head.py'), '--card', card, '--out', base], check=True, capture_output=True)
            cls.who, cls.sheet, cls.card = wzor.worn(card, base)
        rows, places, cls.fine_t = wzor.compared(cls.who, cls.sheet, cls.card, cls.STEPS)
        cls.rows, cls.places = dict(zip(cls.STEPS, rows)), dict(zip(cls.STEPS, places))


class Hanging(Worn):
    STEPS = tuple(HALF_CM)

    def test_the_cloth_comes_to_rest_on_the_trousers_not_in_them(self):
        for k, row in self.rows.items():
            with self.subTest(row['krok']):
                self.assertLess(row['ruch_mm'], STILL_MM)  # measured 1.4 and .3
                self.assertLess(row['wzor_w_spodniach_cm2'], IN_CM2)  # measured 0
                self.assertLess(row['plik']['w_spodniach_cm2'], IN_CM2)

    def test_a_sheet_pushed_into_the_trousers_is_seen_there(self):
        """The other side of the limit: the simulated sheet and the file's, 3 cm down into the lap."""
        for name, t, cuts in (('wzor', self.fine_t, 1), ('plik', self.sheet[1][wzor.hanging(self.sheet[1], self.sheet[3])], wzor.CUTS)):
            with self.subTest(name):
                self.assertGreater(wzor.sunk(self.who, drape.STEPS[SEAT], self.places[SEAT][name] - [0, .03, 0], t, cuts), 100 * IN_CM2)

    def test_the_fall_that_cuts_in_below_the_belt_is_seen(self):
        self.assertTrue(3 < self.rows[SEAT]['opadanie']['w_spodniach_cm2'] < 12, self.rows[SEAT]['opadanie'])  # measured 6.6, all of it in triangles held at one end

    def test_the_files_sheet_hangs_near_the_cloth(self):
        for k, most in HALF_CM.items():
            with self.subTest(self.rows[k]['krok']):
                self.assertLess(self.rows[k]['plik']['polowa'], most)

    def test_the_measure_tells_a_sheet_that_has_learnt_from_one_that_has_not(self):
        """The other side of the limit: the same sheet with the weights it was laid with."""
        p, _, w, free = self.sheet
        x = drape.moved(p, w, drape.bones(self.who.s.at, self.who.names, drape.STEPS[SEAT]))[0]
        self.assertGreater(wzor.apart(x, self.places[SEAT]['wzor'][:len(p)], free, [0])['polowa'], HALF_CM[SEAT])


class Stride(Worn):
    STEPS = RUN,

    def test_one_corner_of_the_files_sheet_goes_a_long_way_from_the_cloth(self):
        """What the chains of bones are for; when it is mended this test has to say so."""
        row = self.rows[RUN]
        self.assertTrue(23 < row['plik']['najwiecej'] < 29, row['plik'])  # measured 26.1
        self.assertTrue(4.4 < row['plik']['polowa'] < 6.4, row['plik'])  # measured 5.4
        self.assertLess(row['plik']['w_spodniach_cm2'], IN_CM2)


class Kneel(Worn):
    STEPS = KNEEL_L, KNEEL_R

    def test_one_corner_of_the_files_sheet_goes_a_long_way_from_the_cloth(self):
        for k, far in ((KNEEL_L, 36.1), (KNEEL_R, 28.9)):  # measured; the simulation itself is good to 3 cm here
            row = self.rows[k]
            with self.subTest(row['krok']):
                self.assertAlmostEqual(row['plik']['najwiecej'], far, delta=4)
                self.assertLess(row['plik']['w_spodniach_cm2'], IN_CM2)

    def test_the_fall_the_sheet_learns_from_cuts_into_the_trousers(self):
        """A fault of `drape.hung` just below the belt, kept in sight; looked at only in the triangles' middles it was 29.4 and 98.4 cm2."""
        for k, cm2, near in ((KNEEL_L, 23.1, 2.5), (KNEEL_R, 107.9, 7)):  # measured; no Blender in it
            row = self.rows[k]
            with self.subTest(row['krok']):
                self.assertAlmostEqual(row['opadanie']['w_spodniach_cm2'], cm2, delta=near)
                self.assertLess(row['wzor_w_spodniach_cm2'], IN_CM2)

    def test_a_cloth_that_still_slides_is_told_from_one_at_rest(self):
        self.assertGreater(self.rows[KNEEL_R]['ruch_mm'], STILL_MM)  # measured 17.5


if __name__ == '__main__':
    unittest.main()
