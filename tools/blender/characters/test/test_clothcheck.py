"""Tests of the cloth check on two plain sheets (ADR-0132 E3c): numpy and scipy, a second.

    python3 -I tools/blender/characters/test/test_clothcheck.py
"""
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import clothcheck  # noqa: E402


def sheet(z, half, step=.01):
    """A square grid at the height z looking up +z: (points, triangles)."""
    n = round(2 * half / step) + 1
    x, y = np.meshgrid(np.linspace(-half, half, n), np.linspace(-half, half, n))
    k = np.arange(n * n).reshape(n, n)
    a, b, c, d = k[:-1, :-1].ravel(), k[:-1, 1:].ravel(), k[1:, 1:].ravel(), k[1:, :-1].ravel()
    return np.column_stack([x.ravel(), y.ravel(), np.full(n * n, z)]), np.concatenate([np.column_stack([a, b, c]), np.column_stack([a, c, d])])


def pair(gap):
    """A skin with a smaller garment `gap` metres over it."""
    (p, t), (q, s) = sheet(0, .1), sheet(gap, .05)
    b = object.__new__(clothcheck.Ciuch)
    b.names, b.p = ['J_Bip_C_Chest'], np.concatenate([p, q])
    b.n = np.tile([0, 0, 1.0], (len(b.p), 1))
    b.j, b.w = np.zeros((len(b.p), 4), int), np.tile([1.0, 0, 0, 0], (len(b.p), 1))
    b.tris = {'SKIN': t, 'Tops': s + len(p)}
    b.cover()
    return b, len(p)


class Sheets(unittest.TestCase):
    def test_only_cloth_close_over_the_skin_covers_it(self):
        for gap, covered in ((.02, True), (.098, True), (.102, False), (-.02, False)):  # clothcheck.UNDER
            self.assertEqual(len(pair(gap)[0].out(pair(gap)[0].p)[0]) > 0, covered, gap)

    def test_the_skin_pushed_through_is_measured_and_shows_from_a_millimetre(self):
        for by, shown in ((.0008, False), (.0012, True), (.02, True)):  # clothcheck.SHOWS
            b, n = pair(.01)
            p = b.p.copy()
            p[:n][(np.abs(p[:n, :2]) < .021).all(1), 2] = .01 + by
            got = clothcheck.showing(b, p, 1, 0)
            self.assertEqual(got is not None, shown, by)
            if shown:
                self.assertAlmostEqual(got[0], by, places=6)

    def test_skin_through_cloth_under_a_lid_shows_to_nobody(self):
        b, n = pair(.01)
        p = b.p.copy()
        p[:n][(np.abs(p[:n, :2]) < .021).all(1), 2] = .012
        lid, t = [], []
        for turn in (np.eye(3), [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]]):
            q, s = sheet(.3, .3, .1)
            t.append(s + len(p) + sum(map(len, lid)))
            lid.append(q @ np.array(turn, float))
        self.assertIsNotNone(clothcheck.showing(b, p, 1, 0))
        b.tris['Shoes'] = np.concatenate(t)
        self.assertIsNone(clothcheck.showing(b, np.concatenate([p, *lid]), 1, 0))

    def test_a_point_past_the_hem_is_beside_the_cloth(self):
        tri = np.array([[[[0, 0, 0], [1, 0, 0], [0, 1, 0.0]]]])
        for up, over in ((.79, False), (.81, True)):  # clothcheck.SQUARE
            q = np.array([[-np.sqrt(1 - up ** 2) * .01, .3, up * .01]])
            off, square = clothcheck.signed(q, tri)
            self.assertAlmostEqual(off[0], .01)
            self.assertEqual(bool(square[0]), over, up)

    def test_the_middles_of_the_skins_triangles_are_looked_at_too(self):
        b, n = pair(.01)
        p, t = b.p.copy(), b.tris['SKIN']
        one = t[np.linalg.norm(p[t].mean(1), axis=1).argmin()]
        p[one, 2] = .02  # each corner is through, and so is the middle
        places = b.spots(p)
        self.assertEqual(len(places), n + len(t))
        self.assertTrue((places[n:] == p[t].mean(1)).all())
        own, off = b.out(p)
        self.assertGreater(off[own >= n].max(), .009)
        self.assertGreater((own >= n).sum(), 50)

    def test_a_hand_in_the_trunks_cloth_is_measured_and_one_beside_it_is_not(self):
        (p, t), (q, s) = sheet(0, .3), sheet(0, .02)
        for deep, cm in ((-.05, 0), (.02, 2), (.06, 6)):
            b = object.__new__(clothcheck.Ciuch)
            b.names = ['Root', 'J_Bip_C_Chest', 'J_Bip_L_Hand', 'J_Bip_L_UpperArm']
            b.p = np.concatenate([p, q - [0, 0, deep], q - [0, 0, .1]])  # the hand, and the sleeve's own skin, not asked
            b.j = np.zeros((len(b.p), 4), int)
            b.j[:, 0] = [1] * len(p) + [2] * len(q) + [3] * len(q)
            b.w = np.tile([1.0, 0, 0, 0], (len(b.p), 1))
            b.binds = np.tile(np.eye(4), (4, 1, 1))
            b.tris = {'Tops': t, 'Bottoms': t[:0], 'SKIN': np.concatenate([s + len(p), s + len(p) + len(q)])}
            still = {name: np.eye(4).ravel().tolist() for name in b.names}
            got = clothcheck.arm_inside(b, [still])
            self.assertAlmostEqual(got[0], cm, places=6)
            mirror = {name: np.diag([-1.0, 1, 1, 1]).ravel().tolist() for name in b.names}  # the engine shows the file mirrored
            self.assertAlmostEqual(clothcheck.arm_inside(b, [mirror])[0], cm, places=6)

    def test_crossed_sheets_are_counted_and_parallel_ones_are_not(self):
        (p, t), (q, s) = sheet(0, .05), sheet(.004, .05)
        both = np.concatenate([t, s + len(p)])
        self.assertEqual(len(clothcheck.crossings(np.concatenate([p, q]), both)), 0)
        self.assertGreater(len(clothcheck.crossings(np.concatenate([p, (q - [0, 0, .004]) @ np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0.]]) + [.003, .0015, .0042]]), both)), 5)


if __name__ == '__main__':
    unittest.main()
