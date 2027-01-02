"""Tests of the soft tissue's bones and weights (ADR-0132 E3d); numpy and scipy; in CI by the job "Models in Python":

    python3 -I tools/blender/characters/test/test_tkanki.py [Numbers]     (`Built`: two builds of a dressed body, half a minute)
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest

import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import tkanki  # noqa: E402
from bodymeasure import BODY  # noqa: E402
from glb import Glb  # noqa: E402

FRONT, BACK = {'przod': True, 'pary': True}, {'przod': False, 'pary': False}
CHEST, LOWER, REST, ALSO, DRAWN = range(5)  # the bones of a made-up body; the new ones after them
FIRST = 5


def weighed(points, weights, new, drawn=()):
    """({bone: weight} of each point after the new bones, the heaviest that gave way); `weights`: a {bone: weight} a point."""
    j, w = np.zeros((len(points), 4), int), np.zeros((len(points), 4))
    for i, own in enumerate(weights):
        for k, (bone, x) in enumerate(own.items()):
            j[i, k], w[i, k] = bone, x
    held = {'p': np.array(points, float), 'j': j, 'w': w}
    at, lost = tkanki.wagi({'POSITION': 'p', 'JOINTS_0': 'j', 'WEIGHTS_0': 'w'}, held.get, lambda x, _: x, FIRST + len(new), list(drawn), CHEST, new, FIRST, LOWER)
    j, w = at.get('JOINTS_0', j), at.get('WEIGHTS_0', w)
    return [{int(a): round(float(b), 4) for a, b in zip(jj, ww) if b > 0} for jj, ww in zip(j, w)], lost


def layer(base=CHEST, c=(0, 0, 0), reach=(.1, .1, .1)):
    return base, 'x', np.array(c, float), np.array(reach), None


class Numbers(unittest.TestCase):
    def test_the_share_is_one_in_the_middle_and_fades_to_nothing_at_its_reach(self):
        p = np.array([[0, 0, 0], [.05, 0, 0], [.0999, 0, 0], [.1, 0, 0], [.2, 0, 0], [0, .1, 0]])
        out = tkanki.udzial(p, np.zeros(3), np.array([.1, .2, .1]))
        np.testing.assert_allclose(out, [1, .5625, 0, 0, 0, .5625], atol=1e-5)

    def test_the_middles_are_the_farthest_points_and_alike_on_both_sides(self):
        points = np.array([[-.07, 1, -.10], [.09, 1, -.12], [.08, 1.019, -.11], [.09, 1.021, -.5], [.03, 1, -.4], [0, 1, .2], [.02, 1, .3], [.031, 1, .9]])
        found, out = tkanki.srodki(points, 1, FRONT)
        self.assertEqual(out.tolist(), [0, 0, -1])
        np.testing.assert_allclose([c for _, c in found], [[-.08, 1, -.11], [.08, 1, -.11]])
        found, out = tkanki.srodki(points, 1, BACK)  # one in the middle, behind
        self.assertEqual([(s, c.tolist()) for s, c in found], [(0, [.02, 1, .3])])

    def test_a_new_bone_takes_its_share_of_the_bone_it_hangs_on_and_no_other(self):
        out, lost = weighed([(0, 0, 0), (.05, 0, 0), (.3, 0, 0)], [{CHEST: .6, REST: .4}] * 3, [layer()])
        self.assertEqual(out, [{FIRST: .6, REST: .4}, {CHEST: .2625, FIRST: .3375, REST: .4}, {CHEST: .6, REST: .4}])
        self.assertEqual(lost, 0)

    def test_two_layers_on_one_bone_never_take_more_than_it_has(self):
        out, _ = weighed([(0, 0, 0)], [{CHEST: 1.0}], [layer(), layer()])
        self.assertEqual(out, [{FIRST: 1.0}])
        out, _ = weighed([(.05, 0, 0)], [{CHEST: 1.0}], [layer(), layer()])
        self.assertAlmostEqual(sum(out[0].values()), 1, 3)
        self.assertGreater(out[0][CHEST], .15)

    def test_a_share_nobody_sees_is_none(self):
        for share, seen in ((.0008, False), (.0013, True)):
            far = .1 * np.sqrt(1 - np.sqrt(share))  # where the bone's share is so small
            out, _ = weighed([(far, 0, 0)], [{CHEST: 1.0}], [layer()])
            self.assertEqual(FIRST in out[0], seen, share)

    def test_a_point_that_needs_four_bones_keeps_them(self):
        def young(fourth):
            return weighed([(0, 0, 0)], [{CHEST: .5, REST: .3, ALSO: .2 - fourth, DRAWN: fourth}], [layer()])[0][0].get(FIRST, 0)
        self.assertEqual(young(.021), 0)
        self.assertAlmostEqual(young(.01), .25, 2)  # half its room is left
        self.assertGreater(young(.004), .35)

    def test_the_templates_own_two_of_the_chest_stand_still(self):
        out, _ = weighed([(.5, 0, 0)], [{CHEST: .3, DRAWN: .7}], [layer()], drawn=[DRAWN])
        self.assertEqual(out, [{CHEST: 1.0}])

    def test_the_lightest_old_bone_gives_way_to_a_new_one_and_the_chests_two_become_one(self):
        full = np.array([[0, 0, .5, .3, .01, .19]])
        self.assertEqual(tkanki.oddane(full.copy(), [0], FIRST, CHEST, LOWER), 0)  # four: nothing to give
        full = np.array([[.1, .2, .3, .1, 0, .3]])
        self.assertEqual(tkanki.oddane(full, [0], FIRST, CHEST, LOWER), 0)
        np.testing.assert_allclose(full, [[0, .3, .3, .1, 0, .3]])
        full = np.array([[.2, 0, .3, .1, .05, .35]])
        self.assertAlmostEqual(tkanki.oddane(full, [0], FIRST, CHEST, LOWER), .05)
        self.assertEqual(full[0, DRAWN], 0)


class Built(unittest.TestCase):
    """A dressed body built with the tissue and without it."""

    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        cls.files, going = {}, []
        for name, more in (('bez', []), ('z', ['--tkanki'])):
            cls.files[name] = os.path.join(cls.folder.name, name + '.vrm')
            going.append(subprocess.Popen([sys.executable, '-I', os.path.join(ROOT, 'tools/blender/garments/garmentbuild.py'), '--card', os.path.join(HERE, 'chars', 'tlum-tega', 'karta.json'),
                                           '--ubrania', 'koszula,spodnie,buty', *more, '--out', cls.files[name]], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True))
        for run in going:
            said = run.communicate()[0]
            assert run.returncode == 0, said
        cls.still, cls.moved = Glb(cls.files['bez']), Glb(cls.files['z'])

    @classmethod
    def tearDownClass(cls):
        cls.folder.cleanup()

    def primitives(self, glb):
        return [q['attributes'] for n in glb.json['nodes'] if n.get('skin') == BODY for q in glb.json['meshes'][n['mesh']]['primitives']]

    def test_only_the_files_with_the_tissue_say_so(self):
        self.assertNotIn('tissue', self.still.json.get('extras', {}))
        t = self.moved.json['extras']['tissue']
        self.assertEqual(t['support'], {'tors': .2, 'nogi': .6})
        self.assertEqual([b['bone'] for b in t['bones']], ['J_Tk_L_biust', 'J_Tk_R_biust', 'J_Tk_C_brzuch', 'J_Tk_L_posladki', 'J_Tk_R_posladki'])
        self.assertTrue(all(b['limit'] == .014 for b in t['bones']))

    def test_every_point_stands_where_it_stood_on_four_bones_at_most_and_its_weights_are_one(self):
        for a, b in zip(self.primitives(self.still), self.primitives(self.moved), strict=True):
            np.testing.assert_array_equal(self.still.array(a['POSITION']), self.moved.array(b['POSITION']))
            np.testing.assert_allclose(self.moved.array(b['WEIGHTS_0']).sum(1), self.still.array(a['WEIGHTS_0']).sum(1), atol=1e-5)
        with open(os.path.splitext(self.files['z'])[0] + '.json', encoding='utf-8') as fh:
            self.assertLess(json.load(fh)['tkanki']['waga_oddana'], tkanki.CZWARTA)

    def test_the_new_bones_stand_in_the_body_on_the_bones_they_hang_on(self):
        tree = self.moved.json
        parent = {c: i for i, n in enumerate(tree['nodes']) for c in n.get('children', ())}
        skin = tree['skins'][BODY]
        binds = self.moved.array(skin['inverseBindMatrices']).reshape(-1, 4, 4)
        places = {tree['nodes'][j]['name']: -binds[i][3, :3] for i, j in enumerate(skin['joints'])}
        for bone, base in (('J_Tk_L_biust', 'J_Bip_C_UpperChest'), ('J_Tk_C_brzuch', 'J_Bip_C_Spine'), ('J_Tk_R_posladki', 'J_Bip_C_Hips')):
            i = next(k for k, n in enumerate(tree['nodes']) if n.get('name') == bone)
            self.assertEqual(tree['nodes'][parent[i]]['name'], base)
            np.testing.assert_allclose(places[bone] - places[base], tree['nodes'][i]['translation'], atol=1e-5)


if __name__ == '__main__':
    unittest.main()
