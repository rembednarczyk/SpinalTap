"""Tests of the files of the eight bodies (ADR-0132 E3c), read back from the disk: numpy, scipy, no Blender; about 50 s.

    python3 -I tools/blender/characters/test/test_body_file.py
"""
import os
import sys
import tempfile
import unittest

import numpy as np
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bodies import CARDS, CAST, TEMPLATE, build, card, places, read  # noqa: E402
import basewear  # noqa: E402
import bodybuild  # noqa: E402
import bodymeasure  # noqa: E402
import clothcheck  # noqa: E402
import karta  # noqa: E402
from bodywarp import Uklad  # noqa: E402
from glb import Glb  # noqa: E402



def corners(glb):
    """[(attributes, triangles, material's name)] of the file."""
    return [(q['attributes'], glb.array(q['indices']).reshape(-1, 3).astype(int), glb.json['materials'][q['material']]['name'])
            for m in glb.json['meshes'] for q in m['primitives']]


def agree(glb, at, t):
    """For each point of the triangles: how far its written normal looks the way its triangles do (1 the same, -1 against)."""
    p, n = glb.array(at['POSITION']).astype(float), glb.array(at['NORMAL']).astype(float)
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    total = np.zeros_like(p)
    for i in range(3):
        np.add.at(total, t[:, i], face)
    used = np.unique(t)
    size = np.linalg.norm(total[used], axis=1)
    return used, np.where(size > 1e-12, (n[used] * total[used]).sum(1) / np.maximum(size, 1e-12), 1.0)


class Files(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        at = lambda name: os.path.join(cls.tmp.name, name + '.vrm')
        cls.path = {k: at(k) for k in CAST}
        cls.twice = {k: at(k + '-2') for k in CAST}
        cls.bare = {t: at('bare-' + t) for t in TEMPLATE}
        cls.said = build([(CAST[k], cls.path[k]) for k in CAST] + [(CAST[k], cls.twice[k]) for k in CAST]
                         + [(card(cls.tmp.name, 'bare-' + t, t, clothes=False), cls.bare[t]) for t in TEMPLATE])
        cls.card = {k: karta.wczytaj(CAST[k]) for k in CAST}
        cls.glb = {k: Glb(p) for k, p in cls.path.items()}
        cls.dressed = {t: cls.worn(t) for t in TEMPLATE}
        cls.short = {'base-female.vrm'}  # the template whose skirt gives way to shorts

    @classmethod
    def worn(cls, template):
        """The template in the plain clothes, before the field."""
        glb = Glb(TEMPLATE[template])
        glb.bin = basewear.wear(glb, Uklad(bodymeasure.Cialo(glb).joints))
        return glb

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def of(self, k):
        return self.dressed[self.card[k]['cialo']['szablon']]

    def test_the_templates_numbers_give_the_templates_bytes(self):
        for t, path in self.bare.items():
            self.assertEqual(read(path), read(TEMPLATE[t]), t)

    def test_two_fresh_processes_give_the_same_bytes(self):
        for k in CAST:
            self.assertEqual(read(self.path[k]), read(self.twice[k]), k)
        self.assertEqual(len({read(p) for p in self.path.values()}), len(CAST))

    def test_the_tape_on_the_file_reads_the_card(self):
        for k in CAST:
            rows = bodymeasure.table(self.path[k], self.card[k]['cialo'])
            self.assertEqual({r[0] for r in rows}, {'wzrost', 'nogi', 'barki', *karta.OBWODY, *karta.GLEBOKOSCI})
            for name, want, got in rows:
                self.assertLess(abs(want - got), .1, (k, name))  # the stage asks for 1 cm

    def test_every_point_has_weights_that_sum_to_one_on_at_most_four_bones(self):
        for k, glb in self.glb.items():
            for at, t, name in corners(glb):
                j, w = glb.array(at['JOINTS_0']), glb.array(at['WEIGHTS_0']).astype(float)
                used = np.unique(t)
                self.assertNotIn('JOINTS_1', at)
                self.assertEqual((j.shape[1], w.shape[1]), (4, 4))
                self.assertLess(np.abs(w[used].sum(1) - 1).max(), 1e-4, (k, name))
                self.assertGreaterEqual(w[used].min(), 0)
                self.assertLess(j[used].max(), len(glb.json['skins'][bodymeasure.BODY]['joints']))
                one = np.sort(j[used], 1)
                self.assertFalse((((one[:, 1:] == one[:, :-1]) & (one[:, 1:] > 0)).any()), (k, name))

    def test_the_inverse_binds_undo_the_bones(self):
        for k, glb in self.glb.items():
            at = places(glb)
            for s in glb.json['skins']:
                want = np.tile(np.eye(4), (len(s['joints']), 1, 1))
                want[:, 3, :3] = [-at[j] for j in s['joints']]
                self.assertLess(np.abs(glb.array(s['inverseBindMatrices']).reshape(-1, 4, 4) - want).max(), 2e-6, k)

    def test_the_bones_stay_inside_the_body_where_the_template_has_them(self):
        for k, glb in self.glb.items():
            new, old = bodymeasure.Cialo(glb), bodymeasure.Cialo(Glb(TEMPLATE[self.card[k]['cialo']['szablon']]))
            for bone in ('LowerLeg', 'UpperLeg', 'UpperArm', 'LowerArm', 'Hand', 'Foot'):
                share = []
                for body in (old, new):
                    at = body.joints[f'J_Bip_L_{bone}']
                    axis = 0 if 'Arm' in bone or bone == 'Hand' else 1
                    own = body.points[(np.abs(body.points[:, axis] - at[axis]) < .025) & (body.points[:, 0] < 0)]
                    if axis:
                        share.append([(at[i] - own[:, i].min()) / np.ptp(own[:, i]) for i in (0, 2)])
                    else:
                        own = own[body.share['L'][(np.abs(body.points[:, 0] - at[0]) < .025) & (body.points[:, 0] < 0)] > .5]
                        share.append([(at[i] - own[:, i].min()) / np.ptp(own[:, i]) for i in (1, 2)])
                self.assertLess(np.abs(np.subtract(*share)).max(), .2, (k, bone, share))

    def test_the_normals_look_the_way_the_skin_and_the_cloth_do(self):
        for k, glb in self.glb.items():
            _, pole = bodybuild.build(self.card[k]['cialo'])
            template = bodymeasure.Cialo(Glb(TEMPLATE[self.card[k]['cialo']['szablon']]))
            skin = bodymeasure.levels_of(template, Uklad(template.joints))
            for (at, t, name), (at0, t0, _) in zip(corners(glb), corners(self.of(k)), strict=True):
                (used, now), (_, was) = agree(glb, at, t), agree(self.of(k), at0, t0)
                n = glb.array(at['NORMAL'])[used]
                self.assertLess(np.abs(np.linalg.norm(n, axis=1) - 1).max(), 1e-3, (k, name))
                self.assertGreater((now - was).mean(), -.02, (k, name))
                # and across the surface as the field leaves it: two short steps along the old one, taken by the field
                p, old = (self.of(k).array(at0[c])[used].astype(float) for c in ('POSITION', 'NORMAL'))
                u = np.cross(old, np.where(np.abs(old[:, :1]) < .7, [[1.0, 0, 0]], [[0, 1.0, 0]]))
                v = np.cross(old, u)
                e = 1e-4
                du, dv = (pole(p + e * d, skin) - pole(p - e * d, skin) for d in (u, v))
                want = np.cross(du, dv)
                want /= np.linalg.norm(want, axis=1, keepdims=True)
                self.assertGreater(np.percentile((want * n).sum(1), 1), np.cos(np.radians(2)), (k, name))

    def test_one_field_moves_the_skin_the_cloth_and_the_bones(self):
        for k, glb in self.glb.items():
            cialo = self.card[k]['cialo']
            _, pole = bodybuild.build(cialo)
            template = bodymeasure.Cialo(Glb(TEMPLATE[cialo['szablon']]))
            skin = bodymeasure.levels_of(template, Uklad(template.joints))
            for (at, t, name), (at0, t0, _) in zip(corners(glb), corners(self.of(k)), strict=True):
                self.assertTrue((t == t0).all())
                used = np.unique(t)
                p, was = glb.array(at['POSITION'])[used], self.of(k).array(at0['POSITION'])[used].astype(float)
                self.assertLess(np.abs(p - pole(was, skin)).max(), 1e-5, (k, name))
                # points in one place stay in one place: no seam opens
                _, back = np.unique(was.round(6), axis=0, return_inverse=True)
                back = back.ravel()
                for i in range(3):
                    low, high = np.full(back.max() + 1, np.inf), np.full(back.max() + 1, -np.inf)
                    np.minimum.at(low, back, p[:, i])
                    np.maximum.at(high, back, p[:, i])
                    self.assertLess((high - low).max(), 2e-5, (k, name))
            new = bodymeasure.Cialo(glb)
            for bone, place in template.joints.items():
                if bone == 'Root':
                    self.assertEqual(np.abs(new.joints[bone]).max(), np.abs(place).max())
                    continue
                self.assertLess(np.abs(new.joints[bone] - pole(place[None], skin)[0]).max(), 1e-5, (k, bone))

    def test_no_more_points_or_triangles_than_the_template(self):
        for k, glb in self.glb.items():
            old = Glb(TEMPLATE[self.card[k]['cialo']['szablon']])
            size = lambda g: sum(len(t) for _, t, _ in corners(g))
            self.assertLessEqual(size(glb), size(old), k)
            points = lambda g: sum(g.json['accessors'][a]['count'] for a in {at['POSITION'] for at, _, _ in corners(g)})
            self.assertLessEqual(points(glb), points(old), k)

    def test_the_soles_stand_on_the_floor(self):
        for k, glb in self.glb.items():
            low = min(glb.array(at['POSITION'])[np.unique(t), 1].min() for at, t, _ in corners(glb))
            old = Glb(TEMPLATE[self.card[k]['cialo']['szablon']])
            was = min(old.array(at['POSITION'])[np.unique(t), 1].min() for at, t, _ in corners(old))
            self.assertLess(abs(low - was), .005, k)
            self.assertLess(abs(low), .005, k)

    def test_the_skin_cuts_itself_no_more_than_the_templates_and_is_under_the_cloth(self):
        was = {t: len(clothcheck.crossings(b.p, b.tris['SKIN'])) for t in TEMPLATE for b in [clothcheck.Ciuch(TEMPLATE[t])]}
        for k, path in self.path.items():
            body = clothcheck.Ciuch(path)
            self.assertLessEqual(len(clothcheck.crossings(body.p, body.tris['SKIN'])), was[self.card[k]['cialo']['szablon']], k)
            self.assertLess(body.out(body.p)[1].max(), clothcheck.SHOWS, k)

    def test_the_plain_clothes_on_the_template(self):
        def weights(glb, at):
            j, w = glb.array(at['JOINTS_0']).astype(int), glb.array(at['WEIGHTS_0']).astype(float)
            full = np.zeros((len(j), 256))
            np.add.at(full, (np.arange(len(j))[:, None], j), w)
            return full
        for name, glb in self.dressed.items():
            old = Glb(TEMPLATE[name])
            at = bodymeasure.Cialo(glb).at
            tri = lambda g, kind: np.unique(np.concatenate([t.ravel() for a, t, m in corners(g) if kind in m and a['POSITION'] == at['POSITION']]))
            p, change = glb.array(at['POSITION']).astype(float), np.abs(weights(glb, at) - weights(old, at)).sum(1)
            arm = bodymeasure.Cialo(old).joints['J_Bip_R_UpperArm']
            pit = np.array([arm[0] + .01, arm[1] - .06, arm[2]])
            top = tri(glb, 'Tops')
            far = np.linalg.norm(p[top] * [np.sign(1), 1, 1] - pit, axis=1)[p[top][:, 0] > 0]
            moved = change[top][p[top][:, 0] > 0]
            self.assertLess(moved[far > .081].max(), 1e-6, name)  # basewear.PIT from above
            self.assertGreater(moved[(far > .045) & (far < .07)].max(), .01, name)  # and from below
            self.assertTrue(.07 < moved[far < .06].mean() < .20, (name, moved[far < .06].mean()))  # SPREAD
            skin = tri(glb, 'SKIN')
            cuff = np.abs(p[top][:, 0]).max()
            near = lambda lo, hi: change[skin][(cuff - np.abs(p[skin][:, 0]) > lo) & (cuff - np.abs(p[skin][:, 0]) < hi)]
            self.assertLess(near(-.05, 0).max(), 1e-6, name)  # past the cuff the skin is on its own weights
            if name not in self.short:
                self.assertTrue(.010 < near(0, .01).mean() < .022, near(0, .01).mean())  # HEM, on the sleeve that covers skin to its cuff
            else:
                lower = tri(glb, 'Bottoms')
                off = np.sort(cKDTree(p[skin]).query(p[lower])[0])
                self.assertTrue(.0055 < np.median(off) < .0065, (name, np.median(off)))  # EASE
                self.assertTrue(.016 < off.max() < .022, (name, off.max()))  # FORK

    def test_moris_body_for_the_next_stage_is_built(self):
        out = os.path.join(self.tmp.name, 'mori.vrm')
        build([(CARDS['mori'], out)])
        for name, want, got in bodymeasure.table(out, karta.wczytaj(CARDS['mori'])['cialo']):
            self.assertLess(abs(want - got), .1, name)


if __name__ == '__main__':
    unittest.main()
