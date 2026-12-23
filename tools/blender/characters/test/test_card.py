"""Unit tests of the card, the drawing and its outlines (ADR-0132 E3), plain Python without numpy or Blender.

    python3 -I tools/blender/characters/test/test_card.py     (vitest: tools/blender/test/character-card.test.ts)
"""
import copy
import json
import math
import os
import re
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
import card as cards  # noqa: E402
import outline  # noqa: E402
import sketch  # noqa: E402

with open(os.path.join(HERE, 'chars', 'mori', 'karta.json'), encoding='utf-8') as fh:
    MORI = json.load(fh)


class Card(unittest.TestCase):
    def setUp(self):
        self.card = copy.deepcopy(MORI)
        self.head = self.card['glowa']

    def one(self, found, part):
        self.assertEqual(len(found), 1, found)
        self.assertIn(part, found[0])

    def test_moris_card_is_clean(self):
        self.assertEqual(cards.check(self.card), [])

    def test_a_quote_is_word_for_word_on_its_line(self):
        self.card['cytaty'][0]['linia'] += 1
        self.one(cards.quotes(self.card), 'jest teraz w linii 49')
        self.card['cytaty'][0].update(linia=49, tekst='KAITO: Felczer mówił.')
        self.one(cards.quotes(self.card), 'takiego tekstu nie ma')
        self.card['cytaty'][0]['plik'] = 'packages/narrative/ink/pl/nie-ma.ink'
        self.one(cards.quotes(self.card), 'nie ma pliku')

    def test_the_first_and_last_lines_count_and_nothing_past_them(self):
        with tempfile.TemporaryDirectory() as root:
            with open(os.path.join(root, 'a.ink'), 'w', encoding='utf-8') as f:
                f.write('pierwsza\n  druga')
            q = lambda n, t: cards.quotes({'cytaty': [{'plik': 'a.ink', 'linia': n, 'tekst': t}]}, root)
            self.assertEqual(q(1, 'pierwsza') + q(2, 'druga'), [])
            self.assertEqual([len(q(0, 'druga')), len(q(3, 'druga'))], [1, 1])

    def test_fields_reason_and_level(self):
        m = self.card['modyfikacje'][0]
        for level, n in ((0, 1), (1, 0), (4, 0), (5, 1)):
            m['poziom'] = level
            self.assertEqual(len(cards.person(self.card)), n, level)
        m.update(poziom=2, powod='')
        self.one(cards.person(self.card), 'brak powodu')
        del self.card['przeciwwskazania']
        self.one(cards.check(self.card), 'przeciwwskazania')

    def test_sections(self):
        rows = self.head['przekroje']['punkty']
        rows[3][0][0] = 0.1
        self.one(cards.sections(self.head), 'osi')
        rows[3] = rows[3][:10]
        self.one(cards.sections(self.head), '17 wierszy')

    def test_sections_rise(self):
        rows = self.head['przekroje']['punkty']
        rows[5][0][1] = rows[4][0][1]
        self.one(cards.sections(self.head), 'rosną')

    def test_locks_of_hair(self):
        def found(widths):
            self.head['wlosy'].update(kosmyki_deg=widths, cofniecie_cm=[0] * len(widths))
            return cards.hair(self.head)
        self.assertEqual(found([10, 14] * 5 + [12]), ['kosmyki: najszerszy ma mniej niż 3 szerokości najwęższego'])
        self.assertEqual(found([5, 15] * 6 + [12]), [])
        self.one(found([5, 15] * 5 + [5, 10, 12, 5]), 'średni')
        self.one(found([5, 15] * 6 + [13]), 'suma 133')
        self.head['wlosy']['cofniecie_cm'] = [0]
        self.assertTrue(any('cofniecie' in f for f in cards.hair(self.head)))

    def test_lock_classes_on_both_sides_of_their_bounds(self):
        self.assertEqual([cards.lock_class(w) for w in (6.9, 7.0, 7.1, 13.9, 14.0)], ['wąski', 'wąski', 'średni', 'średni', 'szeroki'])

    def test_the_ratio_of_locks_on_both_sides(self):
        for widest, n in ((14.9, 1), (15.0, 0)):
            w = [5, widest, 5.0, widest, 5, widest, 5, widest, 5, widest, 5]
            rest = cards.LOCKS_DEG - sum(w)
            self.head['wlosy'].update(kosmyki_deg=w + [rest / 3, 5.0, rest * 2 / 3 - 5], cofniecie_cm=[0] * 14)
            self.assertEqual(sum('3 szerokości' in f for f in cards.hair(self.head)), n, widest)

    def test_the_cable_reaches_in_every_pose_and_is_as_long_as_drawn(self):
        k = self.head['kabel']
        self.assertAlmostEqual(cards.reach(self.head, 'port_2') * 1.02, 16.50, 2)  # a spare of 2 per cent
        self.assertAlmostEqual(cards.reach(self.head, 'port_1'), 14.46, 2)
        for d, n in ((16.48, 1), (16.52, 0)):
            k['dlugosc_cm'][1] = d
            self.assertEqual(sum('obrót' in f for f in cards.cable(self.card)), n)
        trunk, branches = cards.sketchhead.cable_paths(self.head)
        drawn = outline.length(trunk) + outline.length(branches[1])
        for d, n in ((0.29, 0), (0.31, 1), (-0.29, 0), (-0.31, 1)):
            k['dlugosc_cm'][1] = drawn + d
            self.assertEqual(sum('przebieg' in f for f in cards.cable(self.card)), n, d)
        k['do'] = ['port_1']
        self.one(cards.cable(self.card), 'jedna długość')

    def test_the_turn_away_is_the_furthest_pose(self):
        a = self.head['kabel']['obrot_glowy_deg']
        a['na_bok'] = 0
        self.assertAlmostEqual(cards.reach(self.head, 'port_1'), 13.01, 2)  # then the turn of the head

    def test_a_port_stays_above_the_collar(self):
        wear, low = self.card['postac']['ubranie'], self.head['porty']['port_2'][1] - self.head['porty']['promien']
        for y, n in ((low - 0.01, 0), (low + 0.01, 1)):
            wear['dekolt_y_cm'] = y
            self.assertEqual(sum('kołnierzem' in f for f in cards.cable(self.card)), n)

    def test_the_triangles_of_glasses_and_implant(self):
        t = self.head['trojkaty']
        self.assertEqual(cards.triangles(self.head), [])
        t['podzial_1200']['porty'] += 1
        self.one(cards.triangles(self.head), '1201')


class Outlines(unittest.TestCase):
    def test_a_band_across_the_axis_and_a_hull_along_it(self):
        square = [(-10, -10), (10, -10), (10, 10), (-10, 10)]
        ring = lambda x: [(x + a, b) for a, b in square]
        far = outline.silhouette([ring(0), ring(50)])
        self.assertEqual(len(far), 4)
        self.assertEqual(sorted({p[1] for p in far}), [-10, 10])
        # END_ON = 0.35 of the size: a waist between two wide rings shows only as a band
        waist = lambda step: [ring(0), [(step + a / 10, b / 10) for a, b in square], ring(2 * step)]
        size = lambda step: 2 * step + 20
        self.assertLess(2 * 5 / size(5), outline.END_ON)
        self.assertGreater(2 * 6 / size(6), outline.END_ON)
        self.assertNotIn(1.0, [p[1] for p in outline.silhouette(waist(5))])
        self.assertIn(1.0, [p[1] for p in outline.silhouette(waist(6))])

    def test_simplify_drops_only_what_lies_within_the_tolerance(self):
        shape = lambda bump: [(0, 0), (50, -bump), (100, 0), (100, 50), (0, 50)]
        self.assertEqual(len(outline.simplify(shape(0.39), 0.4)), 4)
        self.assertEqual(len(outline.simplify(shape(0.41), 0.4)), 5)

    def test_one_notched_section_does_not_notch_the_outline(self):
        rings = [[(x, -10 if x != 40 else -2), (x, 10)] for x in range(0, 100, 10)]
        self.assertEqual({p[1] for p in outline.silhouette(rings)}, {-10, 10})
        for n, kept in ((7, 9), (8, 1)):  # seven sections or fewer stay as measured
            self.assertEqual(outline._median([1] * 3 + [9] + [1] * (n - 4))[3], kept)

    def test_smooth_passes_through_its_points(self):
        pts = [(0.0, 0.0), (1.0, 2.0), (3.0, 1.0)]
        curve = outline.smooth(pts, 4)
        self.assertEqual((curve[0], curve[4], curve[8]), tuple(pts))
        self.assertEqual([outline.at([[0, 1], [2, 3]], x) for x in (-1, 1, 5)], [1, 2, 3])

    def test_slivers_at_a_joint_go_and_a_free_end_stays(self):
        full = {'s': [0, 10, 20], 'c': [(0, 0)] * 3, 'r': [[6.9] * 4, [10] * 4, [10] * 4]}
        got = sketch.sections_of(full, ('start',), 4)
        self.assertEqual([(s, r[0]) for s, _, r in got], [(-4, 10), (10, 10), (20, 10)])
        self.assertEqual([r[0] for _, _, r in sketch.sections_of(full, (), 4)], [6.9, 10, 10])
        full['r'][0] = [7.1] * 4
        self.assertEqual([r[0] for _, _, r in sketch.sections_of(full, ('start',), 4)], [7.1, 7.1, 10, 10])


class Drawing(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.svg = sketch.svg(MORI)
        cls.views = {m[0]: re.findall(r'id="([a-z]+)-[a-z]+-([^"]+)" fill="([^"]+)" points="([^"]+)"', m[1])
                     for m in re.findall(r'<g id="(\w+)"[^>]*>(.*?)</g>', cls.svg, re.S)}

    def points(self, view, name=None):
        return [tuple(float(v) for v in p.split(',')) for r, n, _, pts in self.views[view] if name in (None, n) for p in pts.split()]

    def test_the_feet_stand_on_the_floor_and_the_head_ends_where_the_card_says(self):
        top = sketch.head_map(MORI)((0, 22.7 + MORI['glowa']['wlosy']['grubosc_cm']['czubek'], 0))[2]
        for v in ('front', 'back', 'left', 'right'):
            ys = [p[1] for p in self.points(v)]
            self.assertLess(abs(max(ys) - 1950), 2.0, v)
            self.assertLess(abs(min(ys) - (1950 - top)), 2.0, v)

    def test_views_are_mirrored_and_the_implant_is_on_his_right(self):
        module, ear = (sum(p[0] for p in self.points('front', n)) / len(self.points('front', n)) for n in ('module0', 'ear'))
        self.assertLess(module, 1000)  # his right is the image's left
        self.assertGreater(ear, 1000)
        self.assertGreater(min(p[0] for p in self.points('back', 'module0')), 1000)
        self.assertEqual(self.points('left', 'module0'), [])
        self.assertEqual(self.points('right', 'ear'), [])
        self.assertLess(min(p[0] for p in self.points('left', 'head')), min(p[0] for p in self.points('left', 'neck')))  # faces the image's left

    def test_the_glasses_leave_the_eyes_free(self):
        for s in 'LR':
            self.assertGreater(min(p[1] for p in self.points('front', f'lens_{s}')), max(p[1] for p in self.points('front', f'eye_{s}')))

    def test_the_card_moves_the_drawing(self):
        other = copy.deepcopy(MORI)
        other['glowa']['modul']['promien'] = 4
        other['glowa']['modul']['pierscienie'][0][1] = 4
        self.assertNotEqual(sketch.svg(other), self.svg)
        self.assertTrue(all(math.isfinite(v) for v in map(sum, self.points('top'))))


if __name__ == '__main__':
    unittest.main(verbosity=1)
