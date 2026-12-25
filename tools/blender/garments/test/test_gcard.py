"""Tests of the library's cards (ADR-0132 E3e); plain Python, runs in CI: python3 -I tools/blender/garments/test/test_gcard.py"""
import copy
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import gcard  # noqa: E402

ELEMENTS, GARMENTS = gcard.read('elements'), gcard.read('garments')

ENDS = (1, 12), (0, 40)  # millimetres: a sheet of paper to a padded strap; skin-tight to a coat


class Cards(unittest.TestCase):
    def test_the_library_has_the_starter_elements_and_no_fault(self):
        self.assertEqual(gcard.faults(ELEMENTS, GARMENTS), [])
        self.assertLessEqual({'przod', 'plecy', 'rekaw', 'mankiet', 'kolnierz', 'kieszen', 'listwa', 'pasek', 'klamra'}, set(ELEMENTS))
        self.assertLessEqual({g['miejsce'] for g in GARMENTS.values()}, {'glowa', 'tors', 'nogi'})

    def test_a_card_without_one_of_its_fields_is_refused(self):
        for key, e in ELEMENTS.items():
            for field in e:
                if field in ('klucz', 'opis'):
                    continue
                bad = copy.deepcopy(ELEMENTS)
                del bad[key][field]
                with self.subTest(element=key, field=field):
                    self.assertTrue(gcard.faults(bad, GARMENTS))

    def test_a_join_to_nothing_a_strange_slot_and_two_garments_in_one_layer_are_refused(self):
        for name, spoil in {'join': lambda g: g['koszula']['polaczenia'][0].update(b='nie-ma'), 'place': lambda g: g['koszula'].update(miejsce='dlonie'),
                            'layer': lambda g: g['spodnie'].update(warstwa=g['koszula']['warstwa']), 'element': lambda g: g['fartuch']['elementy'][0].update(element='nie-ma')}.items():
            bad = copy.deepcopy(GARMENTS)
            spoil(bad)
            with self.subTest(name):
                self.assertTrue(gcard.faults(ELEMENTS, bad))

    def test_a_thickness_and_a_room_are_taken_to_their_ends_and_no_further(self):
        for name, (low, high) in (('grubosc_mm', gcard.THICK_MM), ('luz_mm', gcard.LOOSE_MM)):
            for value, good in ((low, True), (high, True), (low - .01, False), (high + .01, False)):
                with self.subTest(name=name, value=value):
                    self.assertEqual(gcard.element_faults('przod', {**ELEMENTS['przod'], name: value}) == [], good)
        self.assertEqual((gcard.THICK_MM, gcard.LOOSE_MM), ENDS)


if __name__ == '__main__':
    unittest.main()
