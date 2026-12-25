"""Tests of the plain clothes on the eight bodies (ADR-0132 E3c), read back from the disk: numpy, scipy, no Blender; about a minute.

    python3 -I tools/blender/characters/test/test_body_wear.py
"""
import os
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bodies import CAST, TEMPLATE, build, corners, worn  # noqa: E402
import bodymeasure  # noqa: E402
import clothcheck  # noqa: E402
import karta  # noqa: E402
from bodywarp import Uklad  # noqa: E402
from glb import Glb  # noqa: E402
from wearcut import nearest, rims  # noqa: E402


class Wear(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.path = {k: os.path.join(cls.tmp.name, k + '.vrm') for k in CAST}
        build([(CAST[k], cls.path[k]) for k in CAST])
        cls.dressed = {t: worn(t) for t in TEMPLATE}

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_the_skin_cuts_itself_no_more_than_the_templates_and_is_under_the_cloth(self):
        was = {t: len(clothcheck.crossings(b.p, b.tris['SKIN'])) for t in TEMPLATE for b in [clothcheck.Ciuch(TEMPLATE[t])]}
        for k, path in self.path.items():
            body = clothcheck.Ciuch(path)
            self.assertLessEqual(len(clothcheck.crossings(body.p, body.tris['SKIN'])), was[karta.wczytaj(CAST[k])['cialo']['szablon']], k)
            self.assertLess(body.out(body.p)[1].max(), clothcheck.SHOWS, k)
            self.assertTrue(all(len(own) > 150 for own, _ in body.under.values()), {g: len(own) for g, (own, _) in body.under.items()})  # there is skin under each garment
            under, near = body.under['Bottoms']  # LEAST: the trousers' coarse net leaves the skin room too
            off, over = clothcheck.signed(body.spots(body.p)[under], body.p[body.tris['Bottoms']][near])
            self.assertGreater(-np.percentile(off[over], 99), .0065, k)

    def test_the_plain_clothes_hang_loose_and_alike_on_every_body(self):
        for k, path in self.path.items():
            glb = Glb(path)
            body, at = clothcheck.Ciuch(path), Uklad(bodymeasure.Cialo(glb).joints).at
            p, skin = body.p, body.tris['SKIN']
            top, legs, bare = (np.unique(body.tris[g]) for g in ('Tops', 'Bottoms', 'SKIN'))
            hip, neck, arm, elbow = at['UpperLeg'][1], at['Neck'], abs(at['UpperArm'][0]), abs(at['LowerArm'][0])
            hem, belt, ankle = p[top, 1].min(), p[legs, 1].max(), p[legs, 1].min()
            self.assertTrue(.02 < hip - hem < .06, (k, hip - hem))  # HEM
            self.assertTrue(.07 < belt - hip < .09, (k, belt - hip))  # BELT: so far under the shirt, or a lifted hem bares the belly
            self.assertTrue(.06 < ankle < .09, (k, ankle))  # ANKLE: long trousers
            cuff = np.abs(p[top, 0]).max()
            self.assertTrue(.59 < (cuff - arm) / (elbow - arm) < .80, (k, (cuff - arm) / (elbow - arm)))  # CUFF: half-long sleeves
            self.assertGreater(p[top, 1].max(), neck[1] - .03, k)  # a round collar at the neck's foot

            def off(points, over):
                share_of, share = nearest(points, p, over)
                return np.linalg.norm(points - np.einsum('nk,nkc->nc', share, p[over[share_of]]), axis=1)
            q = p[top]
            shoulder = q[(np.abs(q[:, 0]) < .8 * arm) & (np.abs(q[:, 0]) > .5 * arm) & (q[:, 1] > at['UpperArm'][1])]
            self.assertTrue(.008 < np.median(off(shoulder, skin)) < .013, (k, np.median(off(shoulder, skin))))  # ROOM
            sleeve = q[np.abs(q[:, 0]) > cuff - .01]
            self.assertTrue(.017 < np.median(off(sleeve, skin)) < .025, (k, np.median(off(sleeve, skin))))  # SLEEVE
            low = p[top][p[top][:, 1] < hem + .03]
            self.assertGreater(off(low, body.tris['Bottoms']).min(), .012, k)  # LEAST: the shirt hangs over the trousers
            room = off(low, skin)  # LOOSE and AHEAD: at the hem the front, which a lifted thigh meets, stands further off than the sides
            front, side = (np.median(room[own]) for own in ((np.abs(low[:, 0]) < .08) & (low[:, 2] < np.median(q[:, 2])), np.abs(low[:, 0]) > .9 * np.abs(low[:, 0]).max()))
            self.assertTrue(.054 < front < .098 and .027 < side < .037, (k, front, side))
            thigh = p[legs][np.abs(p[legs][:, 1] - .75 * hip) < .06]
            self.assertTrue(.025 < np.median(off(thigh, skin)) < .047, (k, np.median(off(thigh, skin))))  # THIGH
            fork = [(q[(q[:, :, 0].min(1) <= 0) & (q[:, :, 0].max(1) >= 0) & (q[:, :, 1].max(1) < 1.15 * hip) & (q[:, :, 1].min(1) > .5 * hip)][:, :, 1]).min() for q in (p[skin], p[body.tris['Bottoms']])]
            self.assertTrue(.08 < fork[0] - fork[1] < .105, (k, fork))  # FORK; measured .090 to .095
            # straight in front and behind: no waist drawn in under the chest and no hollow at the back
            for way in (-1, 1):
                far = [(way * q[(np.abs(q[:, 0]) < .06) & (np.abs(q[:, 1] - y) < .03)][:, 2]).max() for y in np.linspace(hem + .03, at['Chest'][1], 7)]
                chord = np.linspace(far[0], far[-1], 7)
                self.assertGreater((np.array(far) - chord).min(), -.012, (k, way, np.round(np.array(far) - chord, 3).tolist()))

    def test_the_collar_runs_round_the_neck_without_teeth(self):
        # a tooth: a point over the line between its neighbours next to one under it; basewear.IRON
        for k, path in self.path.items():
            body = clothcheck.Ciuch(path)
            p, after = body.p, {i: j for i, _, j in rims(body.tris['Tops']).tolist()}
            ring = [max(after, key=lambda i: p[i, 1])]
            while after[ring[-1]] != ring[0]:
                ring.append(after[ring[-1]])
            q = p[ring]
            a, b = np.roll(q, 1, 0), np.roll(q, -1, 0)
            to = np.linalg.norm(q - a, axis=1)
            share = to / (to + np.linalg.norm(b - q, axis=1))
            over = q[:, 1] - a[:, 1] * (1 - share) - b[:, 1] * share
            teeth = np.where(over * np.roll(over, 1) < 0, np.minimum(np.abs(over), np.abs(np.roll(over, 1))), 0)
            self.assertGreater(len(ring), 12, k)
            man = karta.wczytaj(CAST[k])['cialo']['szablon'] == 'ganger.vrm'
            self.assertLess(teeth.max(), .0005 if man else .0014, k)  # measured .0002 and .0010; the men had .0024, and .0009 without ironing

    def test_the_hem_goes_with_the_thigh_in_part(self):
        for name, glb in self.dressed.items():  # the weights are the same on every body
            body, at = bodymeasure.Cialo(glb), bodymeasure.Cialo(glb).at
            t = next(t for a, t, m in corners(glb) if 'Tops' in m)
            p = glb.array(at['POSITION'])
            hem = rims(t)[:, 0]
            hem = hem[(p[hem, 1] < p[np.unique(t), 1].min() + .02)]
            aside = np.abs(p[hem, 0]) / abs(body.joints['UpperLeg'][0] if 'UpperLeg' in body.joints else p[hem, 0].max() / 2)
            share = (np.isin(glb.array(at['JOINTS_0'])[hem], [i for i, n in enumerate(body.names) if 'UpperLeg' in n]) * glb.array(at['WEIGHTS_0'])[hem]).sum(1)
            front, sides = share[aside < .95].mean(), share[aside > 1.45].mean()
            self.assertTrue(.43 < front < .47 and .50 < sides < .56, (name, front, sides))  # basewear.HEM_SHARE and SIDE_SHARE: more and the cloth sinks into the lap, less and the thighs come through it

    def test_the_skins_weights_change_under_the_clothes_alone(self):
        for name, glb in self.dressed.items():
            old, at = Glb(TEMPLATE[name]), bodymeasure.Cialo(glb).at
            full = []
            for g in (glb, old):
                j, w = g.array(at['JOINTS_0']).astype(int), g.array(at['WEIGHTS_0']).astype(float)
                full.append(np.zeros((len(j), 256)))
                np.add.at(full[-1], (np.arange(len(j))[:, None], j), w)
            tri = lambda kind: np.unique(np.concatenate([t.ravel() for a, t, m in corners(glb) if kind in m and a['POSITION'] == at['POSITION']]))
            p, change, q = glb.array(at['POSITION']).astype(float), np.abs(full[0] - full[1]).sum(1), Uklad(bodymeasure.Cialo(glb).joints).at
            skin, cuff = tri('SKIN'), np.abs(p[tri('Tops')][:, 0]).max()
            pits = np.array([[side * (abs(q['UpperArm'][0]) + .01), q['UpperArm'][1] - .05, q['UpperArm'][2]] for side in (-1, 1)])
            far = np.linalg.norm(p[skin][:, None] - pits, axis=-1).min(1)
            high = p[skin][:, 1] > q['UpperLeg'][1] + .09  # over the belt
            self.assertLess(change[skin][high & (far > .162)].max(), 1e-6, name)  # basewear.PIT from above
            self.assertGreater(change[skin][high & (far > .10) & (far < .14)].max(), .01, name)  # and from below
            self.assertLess(change[skin][np.abs(p[skin][:, 0]) > cuff + .06].max(), 1e-6, name)  # the bare arm bends as it did
            self.assertLess(change[skin][p[skin][:, 1] < .06].max(initial=0), 1e-6, name)


if __name__ == '__main__':
    unittest.main()
