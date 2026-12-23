"""Tests of the shirt's collar in the built file (ADR-0132 E3b): numpy, scipy and Pillow, no Blender, about 40 s.

    python3 -I tools/blender/characters/test/test_collar.py
"""
import json
import os
import sys
import unittest

import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
import cableplay  # noqa: E402
import card as cards  # noqa: E402
import collar  # noqa: E402
import donor  # noqa: E402
import head  # noqa: E402
from glb import Glb  # noqa: E402
from headmesh import normals, unit  # noqa: E402
from sculpt import Sculpt  # noqa: E402

with open(os.path.join(HERE, 'chars', 'mori', 'karta.json'), encoding='utf-8') as fh:
    MORI = json.load(fh)
G = MORI['glowa']


def first_hits(start, way, p, t):
    """The first triangle each ray meets: its number (-1 for none) and the distance."""
    a, e1, e2 = p[t[:, 0]], p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    h = np.cross(way, e2)
    det = (e1 * h).sum(1)
    f = np.where(np.abs(det) < 1e-9, 0, 1 / np.where(np.abs(det) < 1e-9, 1, det))
    which, far = np.full(len(start), -1), np.full(len(start), np.inf)
    for i, q in enumerate(start):
        s = q - a
        u, x = (s * h).sum(1) * f, np.cross(s, e1)
        v, k = (x @ way) * f, (x * e2).sum(1) * f
        ok = (f != 0) & (u >= 0) & (v >= 0) & (u + v <= 1) & (k > 1e-6)
        if ok.any():
            j = np.flatnonzero(ok)[np.argmin(k[ok])]
            which[i], far[i] = j, k[j]
    return which, far


class Collar(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = os.path.join(os.environ.get('TMPDIR', '/tmp'), f'mori-kolnierz-{os.getpid()}.vrm')
        try:
            data, _ = head.character(MORI, 'A')
            with open(path, 'wb') as fh:
                fh.write(data)
            glb = Glb(path)
        finally:
            if os.path.exists(path):
                os.remove(path)
        place = head.Placing(G)

        def mesh(name):
            prim = next(p for m in glb.json['meshes'] for p in m['primitives'] if name in glb.json['materials'][p['material']]['name'])
            t = glb.array(prim['indices']).reshape(-1, 3).astype(int)
            at = {k: glb.array(i) for k, i in prim['attributes'].items()}
            names = [glb.json['nodes'][j]['name'] for j in glb.json['skins'][1]['joints']]
            cls.turns[name] = np.where(at['JOINTS_0'] == names.index(head.HEAD), at['WEIGHTS_0'], 0).sum(1)
            return place.local(at['POSITION'].astype(float)), t[:, ::-1], at['NORMAL'] * [1, 1, -1]  # mirrored back
        cls.turns = {}  # the head's share of every point's weights
        cls.cloth, cls.skin = mesh('Tops'), mesh('Face_00_SKIN')
        cls.neck = staticmethod(donor.neck_radius(Sculpt(G)))
        # the numbers of the cloth's triangles where the yoke and the collar start
        src = Glb(os.path.join(head.MODELS, MORI['postac']['cialo']))
        shirt = next(q for q in src.json['meshes'][1]['primitives'] if 'Tops' in src.json['materials'][q['material']]['name'])
        p, t = place.local(src.array(shirt['attributes']['POSITION']).astype(float)), src.array(shirt['indices']).reshape(-1, 3)[:, ::-1].astype(int)
        m = donor.Skinned(p, src.array(shirt['attributes']['NORMAL']) * [1, 1, -1], p[:, :2], np.ones((len(p), 1)), t).keep(np.ones(len(t), bool))
        cls.whole = m
        _, (cls.yoke, cls.leaf) = collar.dress(m, cls.neck, np.ones(1), lambda p: np.ones((len(p), 1)))
        cls.ends = len(cls.cloth[1])

    def leaf_rows(self):
        """The numbers of the collar's points, a row a line round the neck; the turned-in hem below lost its double ends."""
        n = collar.COLUMNS + 2
        return np.unique(self.cloth[1][self.leaf:])[:10 * n].reshape(10, n)

    def looked_at(self, cloth_t):
        """Rays at the neck's foot from all round and above, from ahead and behind also nearly level: how many meet the
        skin under the seam and how many the cloth's back, and the number of all. (The arms stretch out to the sides here.)"""
        (p, t, _), (sp, st, _) = self.cloth, self.skin
        t = t[cloth_t]
        t = t[(p[t][..., 1].max(1) > -16) & (np.abs(p[t][..., 0]).max(1) < 17)]
        every, tri = np.concatenate([p, sp]), np.concatenate([t, st + len(p)])
        side = np.cross(every[tri[:, 1]] - every[tri[:, 0]], every[tri[:, 2]] - every[tri[:, 0]])
        a = np.linspace(-np.pi, np.pi, 60, endpoint=False)
        top = collar.fold_y(a)
        aims = np.concatenate([collar.point(a, self.neck(a, y) + d, y) for d, y in ((.2, top - .3), (.6, top - .8), (1.5, top - 1.2), (3.5, top - 1.8))])
        bad, seen = np.zeros(2, int), 0
        for turn in np.radians(np.arange(0, 360, 20)):
            for up in np.radians([10, 25, 45, 65] if abs(np.cos(turn)) > .7 else [25, 45, 65]):
                way = -np.array([np.sin(turn) * np.cos(up), np.sin(up), np.cos(turn) * np.cos(up)])
                start = aims - way * 24
                hit, far = first_hits(start, way, every, tri)
                ok = hit >= 0
                hit, q = hit[ok], (start + way * far[:, None].clip(0, 99))[ok]
                b, _ = collar.polar(q)
                # the yoke ends .1 cm under its seam, a chord of 7.5 degrees at a time
                of_skin, behind = hit >= len(t), (side[hit] @ way) > 1e-6  # the skin's back: the ray starts in the head
                bad += [(of_skin & ~behind & (q[:, 1] < np.min([collar.seam_y(b + k) for k in (-.13, 0, .13)], 0) - .12)).sum(), (~of_skin & behind).sum()]
                seen += (~(of_skin & behind)).sum()
        return bad.tolist(), seen

    def test_nothing_shows_through_the_collar_from_any_side(self):
        bad, seen = self.looked_at(slice(None))
        self.assertGreater(seen, 10000)
        self.assertEqual(bad, [0, 0])

    def test_the_look_sees_a_collar_without_its_yoke(self):
        t = np.arange(self.ends)
        bad, _ = self.looked_at(np.concatenate([t[:self.yoke], t[self.leaf:]]))
        self.assertGreater(min(bad[0] + bad[1], bad[1]), 20)

    def test_the_cloth_is_open_only_inside_the_neck(self):
        p, t, _ = self.cloth
        _, place = np.unique(p.round(3), axis=0, return_inverse=True)
        w = place.ravel()[t[:self.leaf]]
        e = np.sort(np.concatenate([w[:, [0, 1]], w[:, [1, 2]], w[:, [2, 0]]]), 1)
        e = e[e[:, 0] != e[:, 1]]
        key, n = np.unique(e, axis=0, return_counts=True)
        at = np.zeros((place.max() + 1, 3))
        at[place.ravel()] = p
        rim = np.unique(key[n == 1])
        share = np.zeros(len(at))
        share[place.ravel()] = self.turns['Tops']
        self.assertLess(np.abs(share[rim] - head.head_share(at[rim])).max(), 1e-3)  # it goes with the skin round it, or the neck slides through
        self.assertGreater(share[rim].max(), .15)
        yoke = t[self.yoke:self.leaf]
        self.assertLess(np.ptp(self.turns['Tops'][yoke], axis=1).max(), .24)  # and lets go of it row by row, without a crease
        rim = at[rim]
        self.assertGreater(len(rim), 40)  # the neck's hole, and nothing else
        a, r = collar.polar(rim)
        self.assertGreater((self.neck(a, rim[:, 1]) - r).min(), .3)

    def test_the_collar_lies_on_the_shirt(self):
        p, t, _ = self.cloth
        rows = p[self.leaf_rows()][5:, 1:-1]
        far = np.linalg.norm(rows - collar.CORE, axis=-1)
        near = t[:self.leaf]
        gap = far - collar.reach(((rows - collar.CORE) / far[..., None]).reshape(-1, 3), p, near[(np.abs(p[near][..., 0]) < 22).all(1)]).reshape(far.shape)
        print('kołnierz nad koszulą (rzędy, od i do):', gap.min(1).round(2), gap.max(1).round(2), file=sys.stderr)
        self.assertGreater(gap.min(), .1)
        self.assertLess(gap[-1].max(), .6)  # its edge does not stand off

    def test_the_collar_stands_over_the_shoulder_but_under_the_ports(self):
        p, t, _ = self.cloth
        q = p[np.unique(t[self.leaf:])]
        a, _ = collar.polar(q)
        shirt = p[np.unique(t[:self.leaf])]
        top = lambda lo, hi: q[(np.degrees(a) > lo) & (np.degrees(a) < hi)][:, 1].max()
        shoulder = lambda sg, x: shirt[(np.abs(shirt[:, 0] * sg - x) < 1.2)][:, 1].max()
        self.assertGreater(top(-100, -80), shoulder(-1, 13) + 1.5)
        self.assertGreater(np.abs(q[np.abs(a) > 3.0][:, 1]).size, 5)
        self.assertAlmostEqual(q[np.abs(a) > 3.0][:, 1].max(), -.2, delta=.3)
        self.assertLessEqual(top(70, 100), MORI['postac']['ubranie']['dekolt_y_cm'])
        self.assertGreater(top(70, 100), MORI['postac']['ubranie']['dekolt_y_cm'] - .5)
        falls = [shoulder(-1, x) for x in (9, 12, 15)]
        self.assertEqual(falls, sorted(falls, reverse=True))
        self.assertLess(shoulder(1, 13), -4.5)  # with the donor's -2.6 the shoulder stood like a pad beside the low collar

    def test_the_cloths_normals_look_out_of_its_triangles(self):
        p, t, n = self.cloth
        used = np.unique(t)
        self.assertLess(np.abs(np.linalg.norm(n, axis=1) - 1).max(), 1e-5)
        self.assertGreater(np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1).min(), 1e-3)
        self.assertEqual(len(t) - self.leaf, 11 * (collar.COLUMNS + 1) * 2 - 6)  # only the six empty ones at the front ends are gone
        agree = (normals(p, t) * n).sum(1)
        self.assertGreater(agree[np.unique(t[self.leaf:])].min(), .99)
        # at the throat, where the yoke turns in at the cut, one point keeps the shirt's normal against its own two slivers
        against = used[agree[used] < 0]
        self.assertLessEqual(len(against), 1)
        self.assertTrue((np.abs(collar.polar(p[against])[0]) < np.radians(45)).all())

    def test_the_neck_never_comes_through_the_collar_in_the_clips(self):
        """The skin against the leaf's own points, both by their weights: it may lean on the inside of the stand, never come out
        over the fold, and the leaf's lower edge stays on the shoulders."""
        p, t, _ = self.skin
        turns, _ = cards.cable_clips(G)
        q = p[np.unique(t)]
        q = q[(q[:, 1] < 1.5) & (q[:, 1] > -8)]
        rows = self.leaf_rows()
        (fold, of_fold), (edge, of_edge) = ((self.cloth[0][r], self.turns['Tops'][r]) for r in (rows[4, 1:-1], rows[9]))
        share, pivot, worst, slip = head.head_share(q), np.array(G['uklad']['kosc_glowy']), {}, (0,)
        for clip, qs in turns.items():
            for frame, turn in enumerate(qs):
                now = cableplay.pose(q, share, pivot, turn)
                a, r = collar.polar(now)
                bent = cableplay.pose(fold, of_fold, pivot, turn)
                a0, r0 = collar.polar(bent)
                o = np.argsort(a0)
                y, out = (np.interp(a, a0[o], v[o], period=2 * np.pi) for v in (bent[:, 1], r0))
                slip = max(slip, (round(float(np.linalg.norm(cableplay.pose(edge, of_edge, pivot, turn) - edge, axis=1).max()), 3), clip, frame))
                for side, here in (('kark', np.abs(a) > 2.6), ('prawa', (a > .8) & (a <= 2.6)), ('lewa', (a < -.8) & (a >= -2.6)), ('przód', np.abs(a) <= .8)):
                    low = here & (np.abs(now[:, 1] - y) < .35)
                    if low.any():
                        worst[side] = min(worst.get(side, (9,)), (round(float((out - r)[low].min()), 3), clip, frame))
        print('szyja od fałdy kołnierza w klipach:', worst, 'dolny brzeg odchodzi o', slip, file=sys.stderr)
        self.assertLess(slip[0], 1.0)
        self.assertEqual(len(worst), 4)
        self.assertGreater(min(v[0] for v in worst.values()), .05)
        self.assertLess(max(worst[k][0] for k in ('kark', 'lewa')), .8)  # no wider than the clips need


if __name__ == '__main__':
    unittest.main(verbosity=1)
