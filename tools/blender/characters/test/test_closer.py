"""Seki's work clothes brought to her body (`closer.py`, ADR-0132): the room they have, measured on the game's file, and the rules of the move on plain pipes.

Run: python3 -I tools/blender/characters/test/test_closer.py [Room|Collar|Stand|Move|Rise]
"""
import os
import sys
import types
import unittest

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from test_wardrobe import FILE, game  # noqa: E402  (it also finds the builder's folders)
import closer  # noqa: E402
import glb  # noqa: E402
import jacket  # noqa: E402
import standcollar  # noqa: E402
from wholebody import LEG, TRUNK, slice_at  # noqa: E402


class Room(unittest.TestCase):
    """What the game's file has: millimetres from the body to the cloth, from both sides. Before the move: hips 11 to 14, hem 23, shoulders 18 to 30."""
    LEGS = (.34, 4, 11), (.62, 1.5, 10), (.85, 6, 10), (.90, 6, 10)
    COAT = (.95, 11, 15.5), (1.0, 11, 15.5), (1.06, 2.5, 6.5), (1.12, 1.5, 5.5)
    ARMS = {-1: ((.12, 4, 9), (.16, 7, 11), (.20, 7, 11), (.24, 6, 11), (.30, 9, 14)), 1: ((.12, 8, 13), (.16, 13, 18), (.18, 13, 18), (.20, 7, 11), (.24, 6, 11), (.30, 9, 14))}

    @classmethod
    def setUpClass(cls):
        figure = game()
        cls.top, cls.low, cls.body = figure.parts['gora'], figure.parts['dol'], (figure.plain[0], figure.plain[3])

    def within(self, v, low, high, what):
        self.assertTrue(low <= v <= high, f'{what}: {v:.1f} not in {low}..{high}')

    def test_hips_and_legs(self):
        for y, low, high in self.LEGS:
            for s in (-1, 1):
                far = [1000 * (s * slice_at(p, t, y)[:, 0]).max() for p, t in ((self.low.p, self.low.t), self.body)]
                self.within(far[0] - far[1], low, high, f'{y} side {s}')

    def test_jacket(self):
        for y, low, high in self.COAT:
            for s in (-1, 1):
                cuts = [slice_at(p, t, y) for p, t in ((self.top.p, self.top.t), self.body)]
                far = [1000 * (s * c[np.abs(c[:, 0]) < .19][:, 0]).max() for c in cuts]
                self.within(far[0] - far[1], low, high, f'{y} side {s}')

    def test_shoulders_and_sleeves(self):
        turned = lambda p, s: np.stack([p[:, 1], s * p[:, 0], p[:, 2]], 1)
        for s, rows in self.ARMS.items():
            for x, low, high in rows:
                over = [1000 * slice_at(turned(p, s), t, x)[:, 0].max() for p, t in ((self.top.p, self.top.t), self.body)]
                self.within(over[0] - over[1], low, high, f'over the arm {s * x}')

TURNS = np.linspace(0, 2 * np.pi, 48, endpoint=False)


def rings(rows):
    """A pipe of ovals, each (height, left, right, front, back), its points and triangles."""
    p = np.array([((a + b) / 2 + (b - a) / 2 * np.sin(t), y, (f + k) / 2 + (k - f) / 2 * np.cos(t)) for y, a, b, f, k in rows for t in TURNS])
    n = len(TURNS)
    i, k = np.meshgrid(np.arange(len(rows) - 1), np.arange(n), indexing='ij')
    a, b = (i * n + k).ravel(), (i * n + (k + 1) % n).ravel()
    return p, np.concatenate([np.stack([a, b, a + n], 1), np.stack([b, b + n, a + n], 1)])


def joined(*nets):
    first = np.cumsum([0] + [len(p) for p, _t in nets])
    return types.SimpleNamespace(p=np.concatenate([p for p, _t in nets]), t=np.concatenate([t + o for (_p, t), o in zip(nets, first)]))


def legs(e, fold=lambda y: 0):
    """Trousers that stand `e` metres off the body's tables everywhere, and a `fold` more by height."""
    at = np.arange(.20, 1.0, .005)
    leg, trunk = closer.table({y: (m - w / 2, m + w / 2, f, b) for y, (m, w, f, b) in LEG.items()}), closer.table(TRUNK)
    grown = lambda y, r: (y, r[0] - e - fold(y), r[1] + e + fold(y), r[2] - e - fold(y), r[3] + e + fold(y))
    right = [grown(y, leg(y)) for y in at if y <= .80]
    left = [(y, -b, -a, f, k) for y, a, b, f, k in right]
    return joined(rings(right), rings(left), rings([grown(y, (-trunk(y)[0], *trunk(y))) for y in at if y > .78]))


def coat(e, arm=.045):
    """A jacket `e` off the body: its trunk and two straight sleeves; an arm is a pipe of the radius `arm`."""
    trunk = closer.table(TRUNK)
    body = [(y, -trunk(y)[0] - e, trunk(y)[0] + e, trunk(y)[1] - e, trunk(y)[2] + e) for y in np.arange(.93, 1.26, .005)]
    return joined(rings(body), *sleeves(arm + e))


def sleeves(r):
    out = []
    for s in (-1, 1):
        p, t = rings([(x, 1.26 - r, 1.26 + r, -r, r) for x in np.arange(.06, .60, .005)])
        out.append((np.stack([s * p[:, 1], p[:, 0], p[:, 2]], 1), t if s < 0 else t[:, ::-1]))
    return out


def near(e, **more):
    trousers, jacket, arms = legs(e, **more), coat(e), joined(*sleeves(.045))
    return trousers, jacket, closer.Nearer(trousers, jacket, (arms.p, arms.t))


class Collar(unittest.TestCase):
    """The jacket's stand collar in the game's file: with a share of the shoulders' in it the arms raised to aim drew it in through the nape."""

    @classmethod
    def setUpClass(cls):
        cls.figure = game()
        cls.neck = cls.figure.where('C_Neck')
        g = glb.Glb(FILE)
        rows = []
        for mesh, kind in (('Body.baked', 'SKIN'), ('Hair001.baked', 'Eye_Mech')):  # the neck's skin; its ports and plates
            q = next(q for m in g.json['meshes'] if m['name'] == mesh for q in m['primitives'] if kind in g.json['materials'][q['material']]['name'])['attributes']
            rows.append([g.array(q[k]) for k in ('POSITION', 'JOINTS_0', 'WEIGHTS_0')])
        cls.inner = types.SimpleNamespace(**dict(zip('pjw', (np.concatenate(v) for v in zip(*rows)))))

    def round_neck(self, part):
        p = part.p
        x, z = p[:, 0], p[:, 2] - self.neck[2]
        return np.hypot(x, z), np.abs(np.degrees(np.arctan2(-x, -z))), p[:, 1]

    def test_stands_on_the_chest_alone(self):
        top = self.figure.parts['gora']
        far, turn, y = self.round_neck(top)
        band = (turn > 40) & (far < .09) & (y > standcollar.at(standcollar.TOP, turn) - .004)  # its upper edge, over all the cloth
        self.assertGreater(band.sum(), 60)
        chest = self.figure.bone('C_UpperChest')
        share = np.where(top.j[band] == chest, top.w[band], 0).sum(1)
        self.assertGreater(share.min(), .999)

    def test_skin_and_metal_stay_inside_and_under_its_edge_on_the_chest(self):
        skin = self.inner
        far, turn, y = self.round_neck(skin)
        behind = (turn > 60) & (y > 1.285) & (y < standcollar.at(standcollar.TOP, turn)) & (far < .09)
        self.assertGreater(behind.sum(), 20)
        self.assertLess((far - standcollar.at(standcollar.LEAN, turn) + standcollar.THICK)[behind].max(), 0)
        moves = [i for i, b in enumerate(self.figure.joints) if any(k in self.figure.names[b] for k in ('Shoulder', 'UpperArm', 'C_Neck', 'C_Head'))]
        low = behind & (y < 1.303) & (far > .050)
        self.assertGreater(low.sum(), 5)
        self.assertLess(np.where(np.isin(skin.j[low], moves), skin.w[low], 0).sum(1).max(), .01)

    def test_is_as_high_behind_as_at_the_side(self):
        # The cloth under it ended 4 cm lower behind, and the band over that was a bib.
        top = self.figure.parts['gora']
        far, turn, y = self.round_neck(top)
        for angle in (80, 110, 140, 165, 180):
            on = (np.abs(turn - angle) < 9) & (np.abs(far - standcollar.at(standcollar.FOOT, turn) - standcollar.LIP) < .0012) & (y > 1.27)
            high = standcollar.at(standcollar.TOP, angle) - y[on].max()
            self.assertTrue(.009 < high < .034, f'{angle}: {high:.4f}')


class Stand(unittest.TestCase):
    """The rules of the collar on plain shapes."""
    NAMES = 'C_UpperChest', 'L_Shoulder', 'R_UpperArm', 'C_Neck', 'C_Head', 'C_Spine'

    def settled(self, at, bone, share=1.):
        """The chest's share of a point at (x, y, z from the neck's axis) that had `share` on `bone` and the rest on the spine."""
        figure = types.SimpleNamespace(names=dict(enumerate(self.NAMES)), joints=list(range(6)), bone=self.NAMES.index, where=lambda _: np.array([0, 1.3153, .0173]))
        part = types.SimpleNamespace(p=np.array([at]) + [0, 0, .0173], j=np.array([[self.NAMES.index(bone), 5, 0, 0]]), w=np.array([[share, 1 - share, 0, 0]]))
        jacket.settled(figure, part)
        self.assertAlmostEqual(part.w.sum(), 1)
        return part.w[0][part.j[0] == 0].sum()

    def test_the_arms_let_go_round_the_neck_and_nowhere_else(self):
        for bone in ('L_Shoulder', 'R_UpperArm'):
            self.assertAlmostEqual(self.settled((.06, 1.30, .05), bone), 1)
            self.assertAlmostEqual(self.settled((.06, 1.30, .05), bone, .4), .4)
            self.assertAlmostEqual(self.settled((.14, 1.30, .0), bone), 0)
            self.assertAlmostEqual(self.settled((.06, 1.22, .05), bone), 0)
            self.assertTrue(.2 < self.settled((.11, 1.30, .0), bone) < .8)
        self.assertAlmostEqual(self.settled((.06, 1.30, .05), 'C_Spine'), 0)

    def test_the_neck_lets_go_only_under_the_edge_behind(self):
        for bone in ('C_Neck', 'C_Head'):
            self.assertAlmostEqual(self.settled((.0, 1.300, .055), bone), 1)
            self.assertAlmostEqual(self.settled((.0, 1.320, .055), bone), 0)   # over it the nape turns with the head
            self.assertAlmostEqual(self.settled((.0, 1.300, .030), bone), 0)   # inside the neck
            self.assertAlmostEqual(self.settled((.0, 1.300, -.055), bone), 0)  # the throat

    def test_its_edge_lies_on_the_highest_cloth(self):
        p = np.array([[-.3, 0, -.3], [.3, 0, -.3], [.3, 0, .3], [-.3, 0, .3]])
        t = np.array([[0, 2, 1], [0, 3, 2], [0, 1, 2], [0, 2, 3]])
        sheet = standcollar.collar((0., 0.), (p + [0, 1.285, 0], t), (p + [0, 1.290, 0], t)).p
        edge, far = sheet[0], np.hypot(sheet[0][:, 0], sheet[0][:, 2])
        self.assertTrue(((edge[:, 1] > 1.2905) & (edge[:, 1] < 1.2925)).all())
        turn = np.degrees(np.arctan2(-edge[:, 0], -edge[:, 2]))
        np.testing.assert_allclose(far, standcollar.at(standcollar.FOOT, turn) + standcollar.LIP, atol=1e-6)
        behind = np.abs(turn) > 90
        self.assertLess(np.ptp(sheet[..., 1].max(0)[behind]), .018)
        # A finger's room: the neck's skin is 5 cm from its axis at most.
        self.assertGreater(standcollar.inside(np.arange(60, 181, 10), 0).min(), .057)


class Move(unittest.TestCase):
    def test_wide_cloth_comes_to_the_room_of_the_tables(self):
        trousers, jacket, nearer = near(.018)
        low, top = nearer(trousers.p, 0.), nearer(jacket.p, 1.)
        for y in (.34, .50, .66, .72):
            m, w, f, b = closer.table(LEG)(y)
            c = slice_at(low, trousers.t, y)
            got = 1000 * np.array([c[:, 0].max() - m - w / 2, m - w / 2 - c[c[:, 0] > 0][:, 0].min(), f - c[:, 1].min(), c[:, 1].max() - b])
            np.testing.assert_allclose(got, 1000 * closer.table(closer.LEG_ROOM)(y), atol=1.2, err_msg=f'leg {y}')
        for part, p, rows, heights in ((trousers, low, closer.HIP_ROOM, (.85, .90)), (jacket, top, closer.JACKET_ROOM, (1.0, 1.08, 1.14))):
            for y in heights:
                w, f, b = closer.table(TRUNK)(y)
                c = slice_at(p, part.t, y)
                got = 1000 * np.array([c[:, 0].max() - w, f - c[:, 1].min(), c[:, 1].max() - b])
                np.testing.assert_allclose(got, 1000 * closer.table(rows)(y), atol=3.2, err_msg=f'trunk {y}')
        for s in (-1, 1):
            for x in (.20, .30, .45):
                c = slice_at(np.stack([top[:, 1], s * top[:, 0], top[:, 2]], 1), jacket.t, x)
                got = 1000 * np.array([1.26 - .045 - c[:, 0].min(), c[:, 0].max() - 1.26 - .045, -.045 - c[:, 1].min(), c[:, 1].max() - .045])
                want = 1000 * (closer.table(closer.ARM_ROOM)(x) + (s > 0) * closer.table(closer.PLATE)(x))
                np.testing.assert_allclose(got, want, atol=1.2, err_msg=f'arm {s * x}')

    def test_cloth_with_less_room_stays(self):
        trousers, jacket, nearer = near(.001)
        for p, on in ((trousers.p, 0.), (jacket.p, 1.)):
            self.assertLess(np.abs(nearer(p, on) - p).max(), .0025)  # the evened outline is not the cloth's own where that bends

    def test_nothing_gets_wider(self):
        for e in (.001, .008, .018):
            trousers, jacket, nearer = near(e)
            for p, on in ((trousers.p, 0.), (jacket.p, 1.)):
                self.assertLess((np.abs(nearer(p, on)[:, 0]) - np.abs(p[:, 0]))[np.abs(p[:, 0]) > .125].max(), .0002, e)

    def test_boot_and_collar_stay(self):
        trousers, jacket, nearer = near(.018)
        for p, on, still in ((trousers.p, 0., trousers.p[:, 1] < closer.CUFF[0]), (jacket.p, 1., (jacket.p[:, 1] > closer.CHEST[1]) & (np.abs(jacket.p[:, 0]) < closer.SHOULDER[0]))):
            self.assertGreater(still.sum(), 30)
            self.assertLess(np.abs(nearer(p, on) - p)[still].max(), 1e-9)

    def test_a_fold_keeps_its_height(self):
        fold = lambda y: .004 * np.exp(-((y - .52) / .008) ** 2)
        trousers, _jacket, nearer = near(.020, fold=fold)
        p = nearer(trousers.p, 0.)
        out = lambda y: slice_at(p, trousers.t, y)[:, 0].max()
        m, w = np.array([closer.table(LEG)(y)[:2] for y in (.48, .52, .56)]).T
        room = np.array([out(y) for y in (.48, .52, .56)]) - m - w / 2
        self.assertAlmostEqual(1000 * (room[1] - (room[0] + room[2]) / 2), 4, delta=.8)

    def test_what_lies_on_the_cloth_goes_with_it(self):
        trousers, _jacket, nearer = near(.018)
        k = np.flatnonzero((np.abs(trousers.p[:, 1] - .60) < .05) & (trousers.p[:, 0] > .12) & (np.abs(trousers.p[:, 2]) < .03))
        over = trousers.p[k] + [.02, 0, 0]
        np.testing.assert_allclose(nearer(over, 0.) - over, nearer(trousers.p[k], 0.) - trousers.p[k], atol=.004)


class Rise(unittest.TestCase):
    """`eased` on a flat body at z = 0 whose cloth lies `deep` under it in one round place."""

    def run_(self, deep, over=False):
        x, y = (c.ravel() for c in np.meshgrid(np.arange(-.1, .101, .005), np.arange(-.1, .101, .005)))
        flat = np.stack([x, y, 0 * x], 1)
        cloth = types.SimpleNamespace(p=flat + [0, 0, .002])
        cloth.p[:, 2] -= (deep + .002) * (np.hypot(x, y) < .02)
        was = cloth.p.copy()

        def pressed(p, _figure, _field, _most=None):
            much = np.maximum(0, p[:, 2] - cloth.p[:, 2])
            return much, np.tile([0, 0, -1.], (len(p), 1))
        real, closer.pressed = closer.pressed, pressed
        try:
            closer.eased(types.SimpleNamespace(plain=(flat,)), None, [cloth], np.full(len(flat), over))
        finally:
            closer.pressed = real
        return was, cloth.p, np.hypot(x, y)

    def test_cloth_comes_out_of_the_body_and_only_near_it(self):
        was, now, far = self.run_(.004)
        self.assertGreater(now[:, 2].min(), -.0002)
        self.assertLess(np.abs(now - was)[far > .08].max(), 1e-9)

    def test_by_a_centimetre_at_most(self):
        was, now, _far = self.run_(.030)
        self.assertAlmostEqual(np.linalg.norm(now - was, axis=1).max(), closer.RISE, delta=1e-4)

    def test_not_where_the_body_was_over_it_before(self):
        was, now, _far = self.run_(.004, over=True)
        np.testing.assert_array_equal(was, now)


if __name__ == '__main__':
    unittest.main()
