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

    def test_the_check_asks_every_part_of_the_head(self):
        """One broken field at a time through `check` itself: a part left out of it would go unseen."""
        broken = {'wysokosc_z_wlosami_cm': ('proporcje', 'wysokosc_z_wlosami_cm', 24.0), 'przód gałki': ('oko', 'galka', {**self.head['oko']['galka'], 'srodek_z': 6.2}),
                  'moduł: promien': ('modul', 'promien', 3.2), 'dławik: od': ('kabel', 'dlawik', {**self.head['kabel']['dlawik'], 'srodek': [7.15, 6.6, -1.52]})}
        for said, (part, field, value) in broken.items():
            card = copy.deepcopy(MORI)
            card['glowa'][part][field] = value
            self.assertTrue(any(f.startswith(said) or said in f for f in cards.check(card)), (said, cards.check(card)))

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

    def test_the_height_is_the_heads_and_the_hairs(self):
        p = self.head['proporcje']
        self.assertEqual((p['wysokosc_z_wlosami_cm'], p['proba']['wysokosc_z_wlosami_cm']), (23.6, 23.9))
        for tall, n in ((23.54, 1), (23.56, 0), (23.64, 0), (23.66, 1), (23.9, 1)):
            p['wysokosc_z_wlosami_cm'] = tall
            self.assertEqual(len(cards.height(self.head)), n, tall)

    def test_lock_classes_on_both_sides_of_their_bounds(self):
        self.assertEqual([cards.lock_class(w) for w in (6.9, 7.0, 7.1, 13.9, 14.0)], ['wąski', 'wąski', 'średni', 'średni', 'szeroki'])

    def test_the_ratio_of_locks_on_both_sides(self):
        for widest, n in ((14.9, 1), (15.0, 0)):
            w = [5, widest, 5.0, widest, 5, widest, 5, widest, 5, widest, 5]
            rest = cards.LOCKS_DEG - sum(w)
            self.head['wlosy'].update(kosmyki_deg=w + [rest / 3, 5.0, rest * 2 / 3 - 5], cofniecie_cm=[0] * 14)
            self.assertEqual(sum('3 szerokości' in f for f in cards.hair(self.head)), n, widest)

    def test_the_cable_reaches_in_every_clip_he_plays(self):
        turns, found = cards.cable_clips(self.head)
        self.assertEqual(found, [])
        self.assertEqual(len(turns['idleM4']), 25)
        self.assertEqual(len(turns), 22)  # five idles, the terminal, fourteen gestures of a talk, two turns on the spot
        self.assertAlmostEqual(cards.reach(self.head, 'port_2', {'turnLeft': turns['turnLeft']})[0], 15.73, 2)
        need = []
        for port, cm, wrap in (('port_1', 14.24, 0), ('port_2', 15.95, 1.3)):
            far, clip, _ = cards.reach(self.head, port, turns)
            self.assertAlmostEqual(far, cm, 2)
            self.assertEqual(clip, 'tablet')
            need.append((far + wrap) * 1.02)  # over the skin, with a spare of 2 per cent
        for d, n in ((-.02, 2), (.02, 0)):
            self.head['kabel'].update(dlugosc_cm=[cm + d for cm in need])
            self.assertEqual(sum('tablet' in f for f in cards.cable(self.card, turns)), n, d)

    def test_the_cable_is_long_enough_and_as_long_as_drawn(self):
        k, still = self.head['kabel'], {'stoi': [[0, 0, 0, 1]]}
        k['owiniecie_cm'][1] = 6
        need = (math.dist(k['od'], self.head['porty']['port_2']) + 6) * 1.02  # a spare of 2 per cent
        for d, n in ((need - 0.02, 1), (need + 0.02, 0)):
            k['dlugosc_cm'][1] = d
            self.assertEqual(sum('obrót' in f for f in cards.cable(self.card, still)), n)
        trunk, branches = cards.sketchhead.cable_paths(self.head)
        drawn = outline.length(trunk) + outline.length(branches[1])
        for d, n in ((0.29, 0), (0.31, 1), (-0.29, 0), (-0.31, 1)):
            k['dlugosc_cm'][1] = drawn + d
            self.assertEqual(sum('przebieg' in f for f in cards.cable(self.card, still)), n, d)
        k['owiniecie_cm'] = [0]
        self.one(cards.cable(self.card, still), 'jedno owinięcie')
        k.update(do=['port_1'], owiniecie_cm=[0])
        self.one(cards.cable(self.card, still), 'jedna długość')

    def test_a_turn_of_the_head_about_each_axis(self):
        for q, want in (([1, 0, 0, 1], (1, -3, 2)), ([0, 1, 0, 1], (3, 2, -1)), ([0, 0, 1, 1], (-2, 1, 3)), ([0, 0, 0, 5], (1, 2, 3))):
            got = cards.turned([1, 2, 3], [0, 0, 0], q)  # a quarter turn; a quaternion need not be a unit
            for a, b in zip(got, want):
                self.assertAlmostEqual(a, b)
        self.assertEqual([round(v, 6) for v in cards.turned([1, 5, 0], [0, 5, 0], [0, 1, 0, 1])], [0, 5, -1])  # about the bone

    def test_the_furthest_frame_counts_whichever_it_is(self):
        away, still = [0, 1, 0, 1], [0, 0, 0, 1]
        for frames, at in (([away, still, still], 0), ([still, away, still], 1), ([still, still, away], 2)):
            self.assertEqual(cards.reach(self.head, 'port_2', {'a': [still], 'b': frames})[1:], ('b', at))

    def test_the_clips_come_from_the_games_lists(self):
        with tempfile.TemporaryDirectory() as root:
            with open(os.path.join(root, 'a.ts'), 'w', encoding='utf-8') as f:
                f.write('const ONE: readonly BodyClip[] = [\n BODY_CLIPS.a, // first\n BODY_CLIPS.b,\n];\nconst T = { two: [BODY_CLIPS.c], };\nconst THREE = [BODY_CLIPS.a, BODY_CLIPS.d] as const;\n')
            def found(name, **more):
                self.head['kabel']['klipy'] = [{'plik': 'a.ts', 'lista': n, **more} for n in name.split()]
                return cards.clips_of(self.head, root)
            self.assertEqual(found('ONE two THREE'), (['a', 'b', 'c', 'd'], []))
            self.one(found('NONE')[1], 'nie ma listy NONE')
            self.assertEqual(found('two', bo={'plik': 'a.ts', 'tekst': 'two:'})[1], [])
            self.one(found('two', bo={'plik': 'a.ts', 'tekst': 'mori: "phone"'})[1], 'mori: "phone"')
            self.one(cards.cable_clips(self.head, root)[1][1:], 'c nie ma obrotów')
            self.head['kabel']['klipy'] = [{'plik': 'a.ts', 'nazwy': ['d']}, {'plik': 'a.ts', 'nazwy': ['a', 'BODY', 'd']}]
            names, missing = cards.clips_of(self.head, root)
            self.assertEqual(names, ['d', 'a'])
            self.one(missing, 'nie gra klipu BODY')

    def test_the_glasses_sit_on_the_nose(self):
        o = self.head['okulary']
        self.assertEqual(cards.glasses(self.head), [])
        path = cards.sketchhead.bridge(o)
        self.assertEqual(path[len(path) // 2][0], 0)
        gap = path[len(path) // 2][2] - o['promien_zausznika'] - outline.at(sorted(self.head['pola_wysokosci']['grzbiet_nosa_yz']), path[len(path) // 2][1])
        z = o['mostek'][2]
        for want, n in ((-0.01, 1), (0.01, 0), (0.09, 0), (0.11, 1)):
            o['mostek'][2] = z + (want - gap) * 16 / 18  # the curve overshoots its two middle points by an eighth
            self.assertEqual(sum('mostek' in f for f in cards.glasses(self.head)), n, want)
        o['mostek'][2] = z
        o.update(przod_z=o['proba']['przod_z'], mostek=[0.5, 11.01, 11.45])  # the trial's hung ahead of the nose
        self.one(cards.glasses(self.head), 'mostek 1.17')

    def test_the_rims_clear_the_nose(self):
        o = self.head['okulary']
        inner = min(z for x, _, z in cards.sketchhead.rim(o, 1, o['promien_oprawki']) if x <= 1.5) - o['promien_oprawki']
        for off, n in ((0.09, 1), (0.11, 0)):
            o['nos_yz'] = [[y, [inner - off] * 6] for y in (9, 12)]
            self.assertEqual(sum('skrzydła' in f for f in cards.glasses(self.head)), n, off)

    def test_the_eyeball_stays_behind_the_lids(self):
        eye = self.head['oko']
        ball, z = eye['galka'], eye['galka']['srodek_z']
        front = lambda k: eye[k]['srodek_z'] + eye[k]['promien']
        self.assertEqual([round(front(k), 2) for k in ('kula_powiek', 'galka')], [8.24, 8.09])
        self.assertEqual(cards.eyes(self.head), [])
        eye['pol_szerokosci'] = 0.5  # a narrow opening: the front alone
        for gap, n in ((0.09, 1), (0.1, 0), (0.2, 0), (0.21, 1)):
            ball['srodek_z'] = front('kula_powiek') - gap - ball['promien']
            self.assertEqual(sum('przód gałki' in f for f in cards.eyes(self.head)), n, gap)
        ball['srodek_z'] = z
        for back, n in ((0.34, 1), (0.36, 0)):  # 0.15 cm of the front make it 0.49 and 0.51
            ball['cofniecie_przy_mrugnieciu_cm'] = back
            self.assertEqual(sum('przy mrugnięciu' in f for f in cards.eyes(self.head)), n, back)

    def test_the_eyeball_stays_behind_the_corners_of_the_eye(self):
        eye = self.head['oko']
        spare = min(cards.lid_gap(eye, math.hypot(1.42, 0.05)), cards.lid_gap(eye, 1.42))
        self.assertAlmostEqual(spare, 0.02, 2)
        z = eye['galka']['srodek_z']
        for off, n in ((spare - 0.001, 0), (spare + 0.001, 1)):
            eye['galka']['srodek_z'] = z + off
            self.assertEqual(sum('przed brzeg' in f for f in cards.eyes(self.head)), n, off)
        eye['galka'].update(promien=eye['kula_powiek']['promien'], srodek_z=eye['kula_powiek']['srodek_z'])  # the first card: one sphere for both
        self.assertEqual(len(cards.eyes(self.head)), 2)

    def test_the_modules_rings_close(self):
        m = self.head['modul']
        self.assertEqual(cards.module(self.head), [])
        second = m['pierscienie'][1]['profil'][0]
        for r, n in ((2.24, 1), (2.25, 0)):  # the first ring ends at 2.25
            second[0] = r
            self.assertEqual(sum('szpara' in f for f in cards.module(self.head)), n, r)
        for h, n in ((0.97, 0), (0.98, 1)):  # and at the height 0.95
            second[1] = h
            self.assertEqual(sum('wisi' in f for f in cards.module(self.head)), n, h)
        second[1] = 0.95
        m['pierscienie'][5]['profil'][0][1] = 1.4  # the trial's light hung over the bottom
        self.one(cards.module(self.head), 'pierścień 6 wisi 0.06')
        m['pierscienie'].pop()
        m['pierscienie'].pop()
        self.one(cards.module(self.head), 'nie zamyka')

    def test_the_modules_size_is_its_rings(self):
        m = self.head['modul']
        for name, off in (('promien', -0.01), ('promien', 0.01), ('wystaje', -0.01), ('wystaje', 0.01)):
            kept = m[name]
            m[name] += off
            self.one(cards.module(self.head), name)
            m[name] = kept

    def test_the_sockets_sit_in_their_plates(self):
        m = self.head['modul']
        self.assertEqual([cards.inside(p, q) for q in ([[0, 0], [4, 0], [4, 4], [0, 4]], [[0, 4], [4, 4], [4, 0], [0, 0]]) for p in ((1, 2), (5, 2))], [1, -1, 1, -1])
        m.update(plytka_skron_zy=[[0, 0], [4, 0], [4, 4], [0, 4]])
        for z, n in ((0.43, 1), (0.45, 0), (3.55, 0), (3.57, 1)):  # its radius 0.34 and 0.1 to spare
            m['gniazda'][0]['zy'] = [z, 2]
            self.assertEqual(sum('skron' in f for f in cards.module(self.head)), n, z)
        m['gniazda'][0]['zy'] = [2, 2]
        for deep, n in ((-0.01, 1), (0, 0), (0.13, 0), (0.14, 1)):
            m['gniazdo']['zaglebienie_cm'] = deep
            self.assertEqual(sum('zagłębienie' in f for f in cards.module(self.head)), n, deep)

    def test_the_gland_comes_out_of_the_housing(self):
        d, m = self.head['kabel']['dlawik'], self.head['modul']
        self.assertEqual(cards.gland(self.head), [])
        d['os'], m['os'] = [0, -1, 0], [1, 0, 0]
        d['srodek'][2] = m['srodek'][2]
        for y, n in ((7.74, 1), (7.76, 0), (8.94, 0), (8.96, 1)):  # the rim is at 11 - 3.05 = 7.95, the gland from y + 0.2 to y - 1
            d['srodek'][1] = y
            self.assertEqual(sum('brzeg obudowy' in f for f in cards.gland(self.head)), n, y)

    def test_the_cable_leaves_through_the_glands_mouth(self):
        k = self.head['kabel']
        k['dlawik'].update(srodek=[0, 10, 0], os=[0, -2, 0])  # an axis need not be a unit; a room of 0.36 - 0.23
        k.update(przez=[[0, 5, 0]], rozgalezienie=[0, 0, 0])
        for y, n in ((10.01, 1), (9.99, 0), (9.01, 0), (8.99, 1)):
            k['od'] = [0, y, 0]
            self.assertEqual(sum('zaczyna się' in f for f in cards.gland(self.head)), n, y)
        for x, n in ((0.12, 0), (0.14, 1), (-0.14, 1)):
            k.update(od=[x, 9.5, 0], przez=[[x, 5, 0]], rozgalezienie=[x, 0, 0])
            self.assertEqual(sum('przebija' in f for f in cards.gland(self.head)), n, x)
        self.head['kabel'] = {**copy.deepcopy(MORI['glowa']['kabel']), 'przez': [[8.3, 4.8, 0.5], [8.9, 1.2, 1.7]]}
        self.one(cards.gland(self.head), 'przebija')  # the second card's path turned ahead inside the gland

    def test_lightness(self):
        for colour, want in (('#000000', 0), ('#0a0a0a', 2.74), ('#333333', 21.25), ('#777777', 50.03), ('#ff0000', 53.24), ('#00ff00', 87.73), ('#0000ff', 32.30), ('#ffffff', 100)):
            self.assertAlmostEqual(cards.lightness(colour), want, 1, colour)

    def test_the_housing_is_darker_than_lit_skin_by_12_to_15(self):
        for first, darker, n in (('#8a8a8a', 12.18, 0), ('#8b8b8b', 11.80, 1), ('#838383', 14.91, 0), ('#828282', 15.30, 1), ('#ddd3bd', -15.12, 1)):
            self.assertAlmostEqual(cards.lightness('#d79e7a') - cards.lightness(first), darker, 1)
            self.assertEqual(sum('12 do 15' in f for f in cards.housing('#d79e7a', first, '#000000')), n, first)
        for second, n in (('#8f8878', 1), ('#8f8879', 1), ('#8f8877', 0)):
            self.assertEqual(sum('obudowa_2' in f for f in cards.housing('#d79e7a', '#8f8878', second)), n, second)
        self.card['paleta']['obudowa'] = '#ffffff'
        self.one(cards.check(self.card), 'obudowa #ffffff')

    def test_the_styles_accents_keep_the_same_shade(self):
        style = sketch.read('styles', 'cyberpunk.json')
        accents = style['kierunek']['akcenty']
        self.assertEqual(cards.housing(style['palette']['skin'], accents['obudowa'], accents['obudowa_2']), [])

    def test_every_number_has_a_source(self):
        for part, holder in (('przekroje', self.head), ('kabel', self.head), ('ubranie', self.card['postac'])):
            kept = holder[part].pop('zrodlo')
            self.one(cards.sources(self.card), part)
            holder[part]['zrodlo'] = kept
        self.assertEqual(cards.sources(self.card), [])

    def test_a_port_stays_above_the_collar(self):
        wear, low = self.card['postac']['ubranie'], self.head['porty']['port_2'][1] - self.head['porty']['promien']
        for y, n in ((low - 0.01, 0), (low + 0.01, 1)):
            wear['dekolt_y_cm'] = y
            self.assertEqual(sum('kołnierzem' in f for f in cards.cable(self.card, {'stoi': [[0, 0, 0, 1]]})), n)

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
        top = sketch.head_map(MORI)((0, MORI['glowa']['proporcje']['wysokosc_z_wlosami_cm'], 0))[2]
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

    # an image's column and row as the figure's millimetres (`cube.py`): x to his left, y to his back, z up
    AXES = {'front': ('x', 1, 'z'), 'back': ('x', -1, 'z'), 'left': ('y', 1, 'z'), 'right': ('y', -1, 'z'), 'top': ('x', 1, 'back'), 'bottom': ('x', 1, 'front')}

    def ranges(self, view, name=None):
        across, sign, up = self.AXES[view]
        pts = self.points(view, name)
        col = [sign * (p[0] - 1000) for p in pts]
        row = [{'z': 1950 - p[1], 'back': 1000 - p[1], 'front': p[1] - 1000}[up] for p in pts]
        return {across: (min(col), max(col)), 'z' if up == 'z' else 'y': (min(row), max(row))}

    def test_the_six_views_show_one_figure(self):
        """The same x, y and z whichever view they are read from: no view mirrored, turned or in another scale."""
        for name in (None, 'apron', 'port_2-ring'):  # the whole figure, its front, its right side
            seen = {}
            for v in sketch.PROJECT:
                for axis, ends in self.ranges(v, name).items():
                    seen.setdefault(axis, []).append((v, ends))
            self.assertEqual(sorted(seen), ['x', 'y', 'z'])
            for axis, rows in seen.items():
                self.assertEqual(len(rows), 4)
                for v, ends in rows:
                    for a, b in zip(ends, rows[0][1]):
                        self.assertLess(abs(a - b), 1.0, (name, axis, v, rows[0][0]))
        self.assertLess(self.ranges('front', 'port_2-ring')['x'][1], 0)
        self.assertLess(self.ranges('left', 'apron')['y'][1], 0)

    def test_the_shirt_rises_from_the_collar_to_the_shoulder_without_a_step(self):
        polygons = [[tuple(float(v) for v in p.split(',')) for p in pts.split()] for role, _, _, pts in self.views['front'] if role == 'top']

        def top(x):
            return min(y0 + (y1 - y0) * (x - x0) / (x1 - x0) for poly in polygons for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]) if min(x0, x1) <= x < max(x0, x1))
        for side in (-1, 1):
            rows = [top(1000.5 + side * x) for x in range(68, 280)]  # from the collar to past the shoulder
            self.assertLess(max(abs(a - b) for a, b in zip(rows, rows[5:])), 4.5)  # over 5 mm

    def test_the_glasses_leave_the_eyes_free(self):
        for s in 'LR':
            self.assertGreater(min(p[1] for p in self.points('front', f'lens_{s}')), max(p[1] for p in self.points('front', f'eye_{s}')))

    def test_the_card_moves_the_drawing(self):
        other = copy.deepcopy(MORI)
        other['glowa']['modul']['pierscienie'][0]['profil'][0][0] = 4
        self.assertNotEqual(sketch.svg(other), self.svg)
        self.assertTrue(all(math.isfinite(v) for v in map(sum, self.points('top'))))


if __name__ == '__main__':
    unittest.main(verbosity=1)
