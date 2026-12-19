"""Unit tests of the parts, sections, styles and error assignment (ADR-0132 E2), without Blender.

    python3 -I tools/blender/characters/test/test_parts.py     (vitest: tools/blender/test/characters.test.ts)
"""
import json
import math
import os
import sys
import unittest
from collections import Counter

import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
import attrib  # noqa: E402
import body  # noqa: E402
import geometry  # noqa: E402
import sections  # noqa: E402

ROLES = {'skin', 'hair', 'top', 'bottom', 'shoes', 'accessory', 'eye', 'brow'}
with open(os.path.join(HERE, 'chars', 'mori', 'character.json'), encoding='utf-8') as fh:
    MORI = json.load(fh)
FEMALE = dict(MORI, id='test-f', template='vroid-f', enable=['skirt'], scale=1.0)
BUILDS = [(MORI, None), (MORI, 'cyberpunk'), (MORI, 'wampiry'), (FEMALE, 'wampiry'), (FEMALE, 'cyberpunk')]


def closed(faces):
    """Every edge of a closed surface borders two faces, once each way."""
    edges = Counter()
    for f in faces:
        for i in range(len(f)):
            edges[(f[i], f[(i + 1) % len(f)])] += 1
    return all(edges[(b, a)] == n for (a, b), n in edges.items())


class Parts(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.built = {(c['template'], s): body.build(c, s) for c, s in BUILDS}

    def test_every_part_of_the_list_is_built_with_its_bone_and_role(self):
        made = {p['id'] for parts in self.built.values() for p in parts}
        self.assertEqual(made, {p['id'] for p in body.load_parts()})
        for parts in self.built.values():
            names = [p['name'] for p in parts]
            self.assertEqual(len(names), len(set(names)))
            for p in parts:
                self.assertTrue(p['name'] == p['bone'] or p['name'].startswith(p['bone'] + '.'), p['name'])
                self.assertRegex(p['bone'], r'^J_(Bip|Adj|Sec)_')
                self.assertIn(p['role'], ROLES, p['name'])

    def test_parts_are_closed_outward_and_without_degenerate_faces(self):
        for parts in self.built.values():
            for p in parts:
                self.assertTrue(closed(p['faces']), p['name'])
                # a face with a repeated point crashed Cycles' Embree in about 1 of 6 renders (19.12)
                self.assertFalse(any(len({tuple(x) for x in p['verts'][list(f)]}) < len(f) for f in p['faces']), p['name'])
                self.assertGreater(geometry.volume(p['verts'], p['faces']), 0.0, p['name'])

    def test_styles_add_their_parts_and_keep_the_feet_on_the_floor(self):
        bare = {p['id'] for p in self.built[('vroid-m', None)]}
        for style in ('cyberpunk', 'wampiry'):
            own = set(body.load_style(style)['parts'])
            ids = {p['id'] for p in self.built[('vroid-m', style)]}
            self.assertEqual(ids - bare, own, style)
            feet = [p['verts'][:, 2].min() for p in self.built[('vroid-m', style)] if p['id'] in ('foot', 'toe')]
            self.assertLess(abs(min(feet)), 0.01, style)

    def test_a_style_beyond_15_per_cent_is_refused(self):
        with self.assertRaises(ValueError):
            body.factors({'id': 'x', 'proportions': {'arm': {'length': 1.2}}})

    def test_mirrored_pairs_and_variants(self):
        parts = self.built[('vroid-m', 'cyberpunk')]
        left = next(p for p in parts if p['name'] == 'J_Bip_L_UpperArm')
        right = next(p for p in parts if p['name'] == 'J_Bip_R_UpperArm')
        np.testing.assert_allclose(left['verts'][:, 0], -right['verts'][:, 0])
        self.assertEqual(body.variant('mori', 'visor', 2), body.variant('mori', 'visor', 2))
        self.assertEqual({body.variant(str(i), 'visor', 2) for i in range(20)}, {0, 1})

    def test_the_same_numbers_twice(self):
        again = body.build(MORI, 'wampiry')
        for a, b in zip(self.built[('vroid-m', 'wampiry')], again):
            self.assertTrue(np.array_equal(a['verts'], b['verts']) and a['faces'] == b['faces'], a['name'])


class Sections(unittest.TestCase):
    def test_a_cylinder_measures_its_radius(self):
        verts, faces = geometry.loft((0, 0, 0), (0, 0, 1), (1, 0, 0), [0.0, 0.2], [(0, 0), (0, 0)],
                                     [[0.05] * 64, [0.05] * 64])
        tris = np.array([[verts[f[0]], verts[f[i]], verts[f[i + 1]]] for f in faces for i in range(1, len(f) - 1)])
        loc = sections.local(tris.reshape(-1, 3), (0, 0, 0), np.array([0, 0, 1.0]), np.array([1.0, 0, 0]))
        c, r = sections.profile(loc.reshape(-1, 3, 3), sections.stations(0.0, 0.2, 0.05), 16)
        np.testing.assert_allclose(c, 0.0, atol=1e-9)
        self.assertTrue(np.all((r > 0.05 * math.cos(math.pi / 64) - 1e-9) & (r <= 0.05 + 1e-9)))

    def test_a_missed_ray_meets_the_chord(self):
        r = np.array([1.0, np.nan, 1.0, 1.0])  # hits at 0 and 180 degrees: the chord through the centre
        self.assertAlmostEqual(sections.fill_chords(r)[1], 0.0)
        r = np.array([1.0, np.nan, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0])  # hits at 0 and 90: the chord at 45 degrees
        self.assertAlmostEqual(sections.fill_chords(r)[1], math.sqrt(0.5))


class Assignment(unittest.TestCase):
    def test_codes_read_back_and_labels_grow_to_the_nearest_part(self):
        rgba = np.zeros((8, 12, 4), np.uint8)
        for i, cols in ((3, slice(0, 4)), (200, slice(8, 12))):
            rgba[2:6, cols, :3] = attrib.code(i)
            rgba[2:6, cols, 3] = 255
        lab = attrib.decode(rgba)
        self.assertEqual(int(lab[3, 1]), 3)
        self.assertEqual(int(lab[3, 9]), 200)
        grown = attrib.grow(lab, np.ones_like(lab, bool))
        self.assertEqual(int(grown[3, 5]), 3)
        self.assertEqual(int(grown[3, 6]), 200)

    def test_scores_of_parts_and_groups(self):
        rgba = np.zeros((10, 10, 4), np.uint8)
        rgba[2:8, 2:5, :3], rgba[2:8, 5:8, :3] = attrib.code(0), attrib.code(1)
        rgba[2:8, 2:8, 3] = 255
        ref = np.zeros((10, 10), bool)
        ref[2:8, 2:9] = True  # one column more on part 1's side
        v = attrib.view(ref, rgba, [('hand_L', 'dłonie'), ('hair', 'włosy')], 2.0)
        self.assertEqual(v['parts']['hand_L']['iou_pct'], 100.0)
        self.assertEqual(v['parts']['hair']['missing_px'], 6)
        self.assertEqual(v['groups']['włosy']['iou_pct'], round(100 * 18 / 24, 2))
        self.assertEqual(attrib.group_of('thumb2', 'skin'), 'dłonie')
        self.assertEqual(attrib.group_of('boot', 'shoes'), 'buty')
        self.assertEqual(attrib.group_of('jacket', 'top'), 'ubranie')


if __name__ == '__main__':
    unittest.main(verbosity=1)
