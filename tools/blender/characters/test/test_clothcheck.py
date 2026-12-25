"""Tests of the cloth check on two plain sheets (ADR-0132 E3c): numpy and scipy, a second.

    python3 -I tools/blender/characters/test/test_clothcheck.py
"""
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import clothcheck  # noqa: E402
import wearcut  # noqa: E402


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


def shirt(turn=0, at=None, step=.02):
    """A front at z = -.1 and a back at z = .1 of a body with its joints in place, folded by `turn` degrees along the level `at` = (height, front or back)."""
    b = object.__new__(clothcheck.Ciuch)
    joints = {'J_Bip_L_UpperLeg': (-.09, .9, 0), 'J_Bip_C_Chest': (0, 1.2, 0), 'J_Bip_C_Neck': (0, 1.4, 0), 'J_Bip_L_UpperArm': (-.15, 1.35, 0)}
    b.names, b.binds = list(joints), np.array([np.vstack([np.eye(4)[:3], [-x, -y, -z, 1]]) for x, y, z in joints.values()])
    (p, t), n = sheet(0, .5, step), 0
    b.p, b.tris = np.concatenate([p + [0, 1.1, side * .1] for side in (-1, 1)]), {'Tops': np.concatenate([t, t + len(p)])}
    out = b.p.copy()
    if at:
        own = (b.p[:, 1] < at[0] - 1e-6) & (np.sign(b.p[:, 2]) == at[1])
        down = at[0] - b.p[own, 1]
        out[own, 1], out[own, 2] = at[0] - down * np.cos(np.radians(turn)), at[1] * .1 + down * np.sin(np.radians(turn))
    return b, out


class Folds(unittest.TestCase):
    def test_a_fold_is_read_in_its_own_place(self):
        # the bust is at 1.282 and the hip at .9: clothcheck.UNDER_BUST, OVER_HIP
        for height, side, place in ((1.2, -1, 'biust'), (1.14, -1, 'biust'), (1.12, -1, None), (.98, -1, 'przod'), (1.02, -1, None), (.98, 1, 'tyl'), (1.02, 1, None), (1.2, 1, None)):
            for turn in (30, 50):
                b, p = shirt(turn, (height, side))
                got = {k: v[0] for k, v in clothcheck.bends(b, 'Tops', [None, p]).items()}
                self.assertEqual({k: round(v) for k, v in got.items()}, {k: turn if k == place else 0 for k in clothcheck.PLACES}, (height, side))

    def test_the_backs_middle_ends_at_a_hand(self):
        for x, read in ((.08, True), (.14, False)):  # clothcheck.MIDDLE
            b, _ = shirt()
            p = b.p.copy()
            own = (p[:, 2] > 0) & (np.abs(p[:, 0] - x) < 1e-6)
            p[own, 2] += .02
            self.assertEqual(clothcheck.bends(b, 'Tops', [p])['tyl'][0] > 40, read, x)

    def test_a_sliver_has_no_fold(self):
        for step, read in ((.01, True), (.005, False)):  # clothcheck.SLIVER: the net's triangles are step / 2 ** .5 high
            b, p = shirt(60, (.98, -1), step)
            self.assertEqual(clothcheck.bends(b, 'Tops', [p])['przod'][0] > 50, read, step)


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

    def shirt_and_leg(self, leg, lift=0.0):
        """What `trousers_out` finds of the trousers `leg` (points of a sheet) lifted by its bone under an upright shirt whose hem is at -.1."""
        (p, t), (_, s) = sheet(0, .1), sheet(0, .08)
        b = object.__new__(clothcheck.Ciuch)
        b.names = ['J_Bip_C_Chest', 'J_Bip_L_UpperLeg']
        b.p = np.concatenate([p, leg])
        b.j = np.zeros((len(b.p), 4), int)
        b.j[len(p):, 0] = 1
        b.w = np.tile([1.0, 0, 0, 0], (len(b.p), 1))
        b.binds = np.tile(np.eye(4), (2, 1, 1))
        b.tris = {'Tops': t, 'Bottoms': s + len(p)}
        up = np.eye(4)
        up[3, 1] = lift
        still = np.eye(4).ravel().tolist()
        return clothcheck.trousers_out(b, [{n: still for n in b.names}, {'J_Bip_C_Chest': still, 'J_Bip_L_UpperLeg': up.ravel().tolist()}])

    def test_trousers_through_the_shirt_are_measured_up_from_its_hem(self):
        q, _ = sheet(0, .08)
        x, y = q[:, 0], q[:, 1] - .05
        for high in (.0123, .0345):  # leaning out through the shirt at that height
            cm, frame, at = self.shirt_and_leg(np.column_stack([x, y, -(y - (high - .1)) * .5]))
            self.assertAlmostEqual(cm, high * 100, places=6)
            self.assertEqual((frame, round(at[1], 3)), (0, round(high - .1, 3)))
        self.assertEqual(self.shirt_and_leg(np.column_stack([x, y, -.001 + 0 * y])), (0.0, None, None))  # behind it

    def test_a_thigh_lifted_from_under_the_hem_is_asked_too(self):
        q, _ = sheet(0, .08)
        for low, seen in ((.295, True), (.305, False)):  # its top so far under the hem at rest; clothcheck.REACH
            y = q[:, 1] - .08 - .1 - low
            leg = np.column_stack([q[:, 0], y, -(y - y.max() + .0053) * .5])
            cm, frame, _ = self.shirt_and_leg(leg, low + .0253)
            self.assertEqual(frame == 1, seen, low)
            if seen:
                self.assertAlmostEqual(cm, 2.0, places=6)

    def test_an_edge_is_ironed_even_and_keeps_its_length(self):
        p, t = sheet(0, .1)
        rim = wearcut.rims(t)
        self.assertEqual(sorted(rim[:, 0]), np.flatnonzero((np.abs(p[:, :2]) > .0999).any(1)).tolist())
        turn = np.arange(60) * 2 * np.pi / 60
        ring = np.column_stack([np.arange(60), np.roll(np.arange(60), 1), np.roll(np.arange(60), -1)])
        x = np.column_stack([np.cos(turn), .02 * (-1.0) ** np.arange(60), np.sin(turn)])
        got = wearcut.ironed(x, ring, 12)
        self.assertLess(np.abs(got[:, 1]).max(), 1e-6)
        self.assertLess(np.abs(np.hypot(got[:, 0], got[:, 2]) - 1).max(), .01)

    def test_crossed_sheets_are_counted_and_parallel_ones_are_not(self):
        (p, t), (q, s) = sheet(0, .05), sheet(.004, .05)
        both = np.concatenate([t, s + len(p)])
        self.assertEqual(len(clothcheck.crossings(np.concatenate([p, q]), both)), 0)
        self.assertGreater(len(clothcheck.crossings(np.concatenate([p, (q - [0, 0, .004]) @ np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0.]]) + [.003, .0015, .0042]]), both)), 5)


if __name__ == '__main__':
    unittest.main()
