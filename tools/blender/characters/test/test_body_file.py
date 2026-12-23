"""Tests of the files of the eight bodies (ADR-0132 E3c), read back from the disk: numpy, scipy, no Blender; about a minute.

    python3 -I tools/blender/characters/test/test_body_file.py
"""
import os
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bodies import CARDS, CAST, TEMPLATE, build, card, corners, places, read, worn  # noqa: E402
import bodybuild  # noqa: E402
import bodymeasure  # noqa: E402
import karta  # noqa: E402
from bodywarp import Uklad  # noqa: E402
from glb import Glb  # noqa: E402

CLOTH = 'Tops', 'Bottoms'  # sewn on the finished body; all else goes with the field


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
        cls.suited = {t: at('suited-' + t) for t in TEMPLATE}  # other numbers in the template's own suit
        cls.numbers = dict(biodra=100, biust=95, pochylenie=20, wzrost=170)
        cls.said = build([(card(cls.tmp.name, 'suited-' + t, t, clothes=False, **cls.numbers), cls.suited[t]) for t in TEMPLATE] + [(CAST[k], cls.path[k]) for k in CAST] + [(CAST[k], cls.twice[k]) for k in CAST]
                         + [(card(cls.tmp.name, 'bare-' + t, t, clothes=False), cls.bare[t]) for t in TEMPLATE])
        cls.card = {k: karta.wczytaj(CAST[k]) for k in CAST}
        cls.glb = {k: Glb(p) for k, p in cls.path.items()}
        cls.dressed = {t: worn(t) for t in TEMPLATE}

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def field(self, cialo, known={}):
        """The field of a card's body, solved once for all tests."""
        key = str(cialo)
        if key not in known:
            known[key] = bodybuild.build(cialo)[1]
        return known[key]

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

    def test_every_weight_of_every_mesh_is_the_templates(self):
        # the field moves points and bones and leaves every weight; the plain clothes change the body mesh's alone, the same on every body
        for k, glb in self.glb.items():
            raw, dressed = Glb(TEMPLATE[self.card[k]['cialo']['szablon']]), self.of(k)
            meshes = zip(glb.json['meshes'], dressed.json['meshes'], raw.json['meshes'], strict=True)
            seen, touched = 0, 0
            for i, (now, worn, old) in enumerate(meshes):
                for q, w, o in zip(now['primitives'], worn['primitives'], old['primitives']):
                    for a in ('JOINTS_0', 'WEIGHTS_0'):
                        got = glb.array(q['attributes'][a])
                        self.assertTrue((got == dressed.array(w['attributes'][a])).all(), (k, i, a))
                        if i != bodymeasure.BODY:
                            self.assertTrue((got == raw.array(o['attributes'][a])).all(), (k, i, a))
                            seen += 1
                        else:
                            touched += int((got != raw.array(o['attributes'][a])).any())
            self.assertGreaterEqual(seen, 6, k)  # the face and the hair
            self.assertGreater(touched, 0, k)

    def test_every_stated_limit_is_the_datas_own(self):
        for k, glb in {**self.glb, **{t: Glb(p) for t, p in self.suited.items()}}.items():
            points = {at['POSITION'] for m in glb.json['meshes'] for q in m['primitives'] for at in (q['attributes'], *q.get('targets', ()))}
            stated = {i for i, a in enumerate(glb.json['accessors']) if 'min' in a}
            self.assertEqual(points - stated, set(), k)  # glTF 2.0 asks for them on every POSITION
            for i in stated:
                rows = glb.array(i)
                self.assertEqual([glb.json['accessors'][i][e] for e in ('min', 'max')], [rows.min(0).tolist(), rows.max(0).tolist()], (k, i))

    def test_the_faces_expressions_grow_with_the_head(self):
        for k, glb in self.glb.items():
            old, x = Glb(TEMPLATE[self.card[k]['cialo']['szablon']]), karta.wymiary(self.card[k]['cialo'])
            head = (x['wzrost'] / karta.szablon(self.card[k]['cialo'])['wzrost']) ** .5  # bodywarp.HEAD
            seen = 0
            for m, was in zip(glb.json['meshes'], old.json['meshes'], strict=True):
                for q, o in zip(m['primitives'], was['primitives']):
                    for now, before in zip(q.get('targets', ()), o.get('targets', ()), strict=True):
                        a, b = glb.array(now['POSITION']), old.array(before['POSITION']).astype(float)
                        self.assertGreater(np.abs(b).max(), 1e-3)
                        self.assertLess(np.abs(a - b * head).max(), 1e-7, (k, now))
                        seen += 1
            self.assertGreaterEqual(seen, 6, k)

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
                share, sides = [], (2,) if bone == 'LowerArm' else (1, 2)  # the elbow goes down its hinge by the card's `rece`
                for body in (old, new):
                    at = body.joints[f'J_Bip_L_{bone}']
                    axis = 0 if 'Arm' in bone or bone == 'Hand' else 1
                    own = body.points[(np.abs(body.points[:, axis] - at[axis]) < .025) & (body.points[:, 0] < 0)]
                    if axis:
                        share.append([(at[i] - own[:, i].min()) / np.ptp(own[:, i]) for i in (0, 2)])
                    else:
                        own = own[body.share['L'][(np.abs(body.points[:, 0] - at[0]) < .025) & (body.points[:, 0] < 0)] > .5]
                        share.append([(at[i] - own[:, i].min()) / np.ptp(own[:, i]) for i in sides])
                self.assertLess(np.abs(np.subtract(*share)).max(), .2, (k, bone, share))

    def test_the_normals_look_the_way_the_skin_and_the_cloth_do(self):
        for k, glb in self.glb.items():
            pole = self.field(self.card[k]['cialo'])
            template = bodymeasure.Cialo(Glb(TEMPLATE[self.card[k]['cialo']['szablon']]))
            skin = bodymeasure.levels_of(template, Uklad(template.joints))
            for (at, t, name), (at0, t0, _) in zip(corners(glb), corners(self.of(k)), strict=True):
                (used, now), (_, was) = agree(glb, at, t), agree(self.of(k), at0, t0)
                n = glb.array(at['NORMAL'])[used]
                self.assertLess(np.abs(np.linalg.norm(n, axis=1) - 1).max(), 1e-3, (k, name))
                if any(c in name for c in CLOTH):
                    self.assertGreater(now.min(), .99, (k, name))
                    continue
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

    def test_one_field_moves_the_skin_the_shoes_the_head_the_suit_and_the_bones(self):
        suits = {t: ({'szablon': t, 'wymiary': self.numbers}, Glb(self.suited[t]), Glb(TEMPLATE[t])) for t in TEMPLATE}
        for k, (cialo, glb, before) in {**{k: (self.card[k]['cialo'], g, self.of(k)) for k, g in self.glb.items()}, **suits}.items():
            pole = self.field(cialo)
            template = bodymeasure.Cialo(Glb(TEMPLATE[cialo['szablon']]))
            skin = bodymeasure.levels_of(template, Uklad(template.joints))
            moved = 0
            for (at, t, name), (at0, t0, _) in zip(corners(glb), corners(before), strict=True):
                self.assertTrue((t == t0).all())
                used = np.unique(t)
                p, was = glb.array(at['POSITION'])[used], before.array(at0['POSITION'])[used].astype(float)
                if k in suits or not any(c in name for c in CLOTH):
                    self.assertLess(np.abs(p - pole(was, skin)).max(), 1e-5, (k, name))
                    moved += 1
                # points in one place stay in one place: no seam opens
                _, back = np.unique(was.round(6), axis=0, return_inverse=True)
                back = back.ravel()
                for i in range(3):
                    low, high = np.full(back.max() + 1, np.inf), np.full(back.max() + 1, -np.inf)
                    np.minimum.at(low, back, p[:, i])
                    np.maximum.at(high, back, p[:, i])
                    self.assertLess((high - low).max(), 2e-5, (k, name))
            self.assertGreaterEqual(moved, 10, k)
            new, lean = bodymeasure.Cialo(glb), karta.wymiary(cialo)['rece']
            self.assertGreater(lean, 5, k)
            for bone, place in template.joints.items():
                want = pole(place[None], skin)[0]
                if bone == 'Root':
                    self.assertEqual(np.abs(new.joints[bone]).max(), np.abs(place).max())
                    continue
                if bone.startswith('J_Bip') and bone.endswith('LowerArm'):  # so far under the line from the shoulder, the arm hangs out by `rece`
                    out = abs(want[0] - pole(template.joints[bone.replace('Lower', 'Upper')][None], skin)[0, 0])
                    self.assertAlmostEqual(float(np.degrees(np.arctan2(want[1] - new.joints[bone][1], out))), lean, 1, (k, bone))
                    want[1] = new.joints[bone][1]
                self.assertLess(np.abs(new.joints[bone] - want).max(), 1e-5, (k, bone))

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

    def test_moris_body_for_the_next_stage_is_built(self):
        out = os.path.join(self.tmp.name, 'mori.vrm')
        build([(CARDS['mori'], out)])
        for name, want, got in bodymeasure.table(out, karta.wczytaj(CARDS['mori'])['cialo']):
            self.assertLess(abs(want - got), .1, name)


if __name__ == '__main__':
    unittest.main()
