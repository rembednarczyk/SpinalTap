"""Tests of the apron against cloth simulated in Blender (ADR-0132 E3f); numpy, scipy, Blender 4.0; about 5 min.

    python3 -I tools/blender/garments/test/test_wzor.py [Settings|Hanging]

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
import gcard  # noqa: E402
import wzor  # noqa: E402

MATERIALS = gcard.read('materials')
SEAT, UPRIGHT = 12, 13  # of `drape.STEPS`
HALF_CM = {SEAT: 4.0, UPRIGHT: 2.0}  # how far half of the points of the file's sheet lie from the simulated cloth: measured 3.0 and 1.4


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


@unittest.skipUnless(os.path.exists(wzor.BLENDER), 'bez Blendera')
class Hanging(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp:
            base, card = os.path.join(tmp, 'glowa.vrm'), os.path.join(CHARACTERS, 'chars', 'mori', 'karta.json')
            subprocess.run([sys.executable, '-I', os.path.join(CHARACTERS, 'head.py'), '--card', card, '--out', base], check=True, capture_output=True)
            cls.who, cls.sheet, cls.card = wzor.worn(card, base)
        cls.rows, cls.places, _ = wzor.compared(cls.who, cls.sheet, cls.card, list(HALF_CM))

    def test_the_cloth_comes_to_rest_on_the_trousers_not_in_them(self):
        for row in self.rows:
            with self.subTest(row['krok']):
                self.assertLess(row['ruch_mm'], 3)  # measured .3 and 1.2
                self.assertLess(row['wzor_w_spodniach_cm2'], 1)

    def test_the_files_sheet_hangs_near_the_cloth(self):
        for (k, most), row in zip(HALF_CM.items(), self.rows):
            with self.subTest(row['krok']):
                self.assertLess(row['plik']['polowa'], most)

    def test_the_measure_tells_a_sheet_that_has_learnt_from_one_that_has_not(self):
        """The other side of the limit: the same sheet with the weights it was laid with."""
        p, _, w, free = self.sheet
        x = drape.moved(p, w, drape.bones(self.who.s.at, self.who.names, drape.STEPS[SEAT]))[0]
        own = self.places[list(HALF_CM).index(SEAT)]['wzor'][:len(p)]
        self.assertGreater(np.median(np.linalg.norm(x - own, axis=1)[free > 0]) * 100, HALF_CM[SEAT])


if __name__ == '__main__':
    unittest.main()
