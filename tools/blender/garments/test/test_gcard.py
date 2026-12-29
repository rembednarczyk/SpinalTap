"""Tests of the library's cards (ADR-0132 E3e, E3f); plain Python, runs in CI: python3 -I tools/blender/garments/test/test_gcard.py"""
import colorsys
import copy
import json
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import gcard  # noqa: E402

ELEMENTS, GARMENTS, MATERIALS = (gcard.read(k) for k in ('elements', 'garments', 'materials'))

ENDS = (1, 12), (0, 40)  # millimetres: a sheet of paper to a padded strap; skin-tight to a coat
SPAN = {'grubosc_mm': (.1, 4), 'ciezar_g_m2': (30, 2500), 'zgiecie_uNm': (.5, 2000), 'tarcie': (0, 1), 'luz_mm': (0, 40), 'luz_w_ruchu_mm': (0, 40)}  # silk to thick rubber
SEWN = {  # millimetres (thickness, room) each element was built with before the cards of the materials: the files of the cast have not changed with them
    'koszula': {'przod': (1.5, 12), 'plecy': (1.5, 12), 'rekaw_L': (1.5, 12), 'rekaw_R': (1.5, 12), 'mankiet_L': (5, 0), 'mankiet_R': (5, 0), 'kolnierz': (3, 3), 'listwa': (4, 0), 'kieszen': (4, 3)},
    'spodnie': {'nogawki': (1.5, 20), 'pasek': (4, 0), 'klamra': (6, 0)},
    'fartuch': {'przod': (5, 9), 'kieszen': (5, 3), 'szelka_L': (4, 0), 'szelka_R': (4, 0), 'troczek': (4, 0), 'klamra': (6, 0)},
    'plaszcz': {'przod_L': (4, 25), 'przod_R': (4, 25), 'plecy_L': (4, 25), 'plecy_R': (4, 25), 'rekaw_L': (4, 25), 'rekaw_R': (4, 25), 'kolnierz': (6, 3)},
    'buty': {f'{k}_{s}': ((3 if k in ('podeszwa', 'gumka') else 4), 0) for s in 'LR' for k in ('podeszwa', 'przyszwa', 'cholewka', 'gumka')}}


def faults(elements=ELEMENTS, garments=GARMENTS, materials=MATERIALS):
    return gcard.faults(elements, garments, materials)


class Cards(unittest.TestCase):
    def test_the_library_has_the_starter_elements_and_no_fault(self):
        self.assertEqual(faults(), [])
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
                    self.assertTrue(faults(elements=bad))

    def test_a_join_to_nothing_a_strange_slot_and_two_garments_in_one_layer_are_refused(self):
        for name, spoil in {'join': lambda g: g['koszula']['polaczenia'][0].update(b='nie-ma'), 'place': lambda g: g['koszula'].update(miejsce='dlonie'),
                            'layer': lambda g: g['spodnie'].update(warstwa=g['koszula']['warstwa']), 'element': lambda g: g['fartuch']['elementy'][0].update(element='nie-ma')}.items():
            bad = copy.deepcopy(GARMENTS)
            spoil(bad)
            with self.subTest(name):
                self.assertTrue(faults(garments=bad))

    def test_an_element_of_a_kind_a_part_or_a_material_nobody_sews_is_refused(self):
        for field in ('rodzaj', 'czesc', 'material'):
            for key in ('przyszwa', 'przod'):
                with self.subTest(element=key, field=field):
                    self.assertTrue(gcard.element_faults(key, {**ELEMENTS[key], field: 'nie-ma'}))
        self.assertLessEqual({'podeszwa', 'przyszwa', 'cholewka', 'gumka'}, set(gcard.KINDS))

    def test_the_boots_are_as_long_and_as_high_as_they_were_looked_at(self):
        """E4: the numbers `shoes.py` cuts them by, in millimetres, points of the net and shares of the length; the picture was accepted with these."""
        self.assertEqual({k: ELEMENTS[k]['kroj'] for k in ('podeszwa', 'przyszwa', 'cholewka', 'gumka')}, {
            'podeszwa': {'nad_podloga_mm': 3, 'rant_mm': 4, 'grubosc_mm': 20, 'obcas_mm': 25, 'nad_obcasem_mm': 9, 'obcas_od_piety': .32},
            'przyszwa': {'dlugosc_mm': 270, 'pieta_za_kostka_mm': 48, 'kolumny': 22, 'kolumn_od_nosa': 6, 'nosek_rzad': 5},
            'cholewka': {}, 'gumka': {'od_rzedu': 3, 'kolumn': 2}})
        sole, vamp, gore = (ELEMENTS[k]['kroj'] for k in ('podeszwa', 'przyszwa', 'gumka'))
        self.assertGreater(sole['obcas_mm'], sole['grubosc_mm'])  # a heel under the slab, not in it
        self.assertLess(sole['nad_obcasem_mm'], sole['grubosc_mm'])
        self.assertLessEqual(vamp['kolumn_od_nosa'] + gore['kolumn'], vamp['kolumny'] // 2)  # the elastic ends before the heel's seam
        boots = GARMENTS['buty']
        self.assertEqual((boots['limit_trojkatow'], boots['warstwa'], boots['miejsce']), (1400, 15, 'nogi'))
        self.assertTrue(GARMENTS['koszula']['warstwa'] < boots['warstwa'] < GARMENTS['spodnie']['warstwa'])  # a trouser leg falls over the shaft
        self.assertEqual({e['id'][:-2] for e in boots['elementy']}, set(('podeszwa', 'przyszwa', 'cholewka', 'gumka')))

    def test_the_boots_have_the_colours_they_were_looked_at_in(self):
        """E4: dark leather, a brown sole and an elastic lighter than the leather; stitches on the leather alone, 3 mm from its edge."""
        self.assertEqual(GARMENTS['buty']['kolory'], {'skora_buta': '#484a52', 'guma_podeszwy': '#6e675f', 'gumka': '#5c5f69'})
        self.assertEqual({k: (ELEMENTS[k]['rola'], ELEMENTS[k]['material'], ELEMENTS[k]['szew'].get('sciegi_mm')) for k in ('podeszwa', 'przyszwa', 'cholewka', 'gumka')}, {
            'podeszwa': ('guma_podeszwy', 'Shoes', None), 'przyszwa': ('skora_buta', 'Shoes', 3), 'cholewka': ('skora_buta', 'Shoes', 3), 'gumka': ('gumka', 'Shoes', None)})

    def test_a_thickness_and_a_room_are_taken_to_their_ends_and_no_further(self):
        for name, (low, high) in (('grubosc_mm', gcard.THICK_MM), ('luz_mm', gcard.LOOSE_MM)):
            for value, good in ((low, True), (high, True), (low - .01, False), (high + .01, False)):
                with self.subTest(name=name, value=value):
                    self.assertEqual(gcard.element_faults('klamra', {**ELEMENTS['klamra'], name: value}) == [], good)
        self.assertEqual((gcard.THICK_MM, gcard.LOOSE_MM), ENDS)

    def test_a_garment_holds_from_nothing_to_less_than_all_of_the_tissue_under_it(self):
        """E3d: all of it would leave the engine's spring without an end."""
        for value, good in ((0, True), (.99, True), (1, False), (1.01, False), (-.01, False)):
            with self.subTest(value=value):
                self.assertEqual(faults(garments={**GARMENTS, 'koszula': {**GARMENTS['koszula'], 'podtrzymanie': value}}) == [], good)
        self.assertTrue(faults(garments={**GARMENTS, 'koszula': {k: v for k, v in GARMENTS['koszula'].items() if k != 'podtrzymanie'}}))

    def test_the_materials_of_the_first_wardrobe_are_there(self):
        self.assertEqual(set(MATERIALS), {'bawelna', 'dzins', 'plotno', 'skora', 'guma', 'welna'})
        for key, m in MATERIALS.items():
            for field in m:
                with self.subTest(material=key, field=field):
                    self.assertTrue(faults(materials={**MATERIALS, key: {k: v for k, v in m.items() if k != field}}))

    def test_a_materials_numbers_are_taken_to_their_ends_and_no_further(self):
        self.assertEqual(gcard.SPAN, SPAN)
        other = {'luz_mm': {'luz_w_ruchu_mm': 40}, 'luz_w_ruchu_mm': {'luz_mm': 0}, 'grubosc_mm': {'brzeg_mm': {'cięty': 4}}}  # what would be a fault of its own at the end
        for name, (low, high) in SPAN.items():
            for value, good in ((low, True), (high, True), (low - .01, False), (high + .01, False)):
                with self.subTest(name=name, value=value):
                    self.assertEqual(gcard.material_faults('plotno', {**MATERIALS['plotno'], **other.get(name, {}), name: value}) == [], good)

    def test_an_edge_is_no_thinner_than_its_cloth_and_no_thicker_than_a_padded_strap(self):
        for edges, good in (({'cięty': .99}, False), ({'cięty': 1}, True), ({'cięty': 12}, True), ({'cięty': 12.01}, False), ({'strzępiony': 4}, False), ({}, False)):
            with self.subTest(edges):
                self.assertEqual(gcard.material_faults('plotno', {**MATERIALS['plotno'], 'brzeg_mm': edges}) == [], good)
        thick = {**MATERIALS['welna'], 'grubosc_mm': 2, 'brzeg_mm': {'cięty': 2}}
        self.assertEqual(gcard.material_faults('welna', thick), [])
        self.assertTrue(gcard.material_faults('welna', {**thick, 'grubosc_mm': 2.01}))
        for moving, good in ((9, True), (8.99, False)):
            with self.subTest(moving=moving):
                self.assertEqual(gcard.material_faults('plotno', {**MATERIALS['plotno'], 'luz_w_ruchu_mm': moving}) == [], good)

    def test_the_numbers_of_the_cloth_stand_in_its_card_alone(self):
        for name, spoil in {'thick entry': lambda g: g['fartuch']['elementy'][0].update(grubosc_mm=5), 'roomy entry': lambda g: g['fartuch']['elementy'][0].update(luz_mm=9),
                            'strange cloth': lambda g: g['koszula'].update(tkanina='nie-ma'), 'strange cloth of an entry': lambda g: g['spodnie']['elementy'][1].update(tkanina='nie-ma'),
                            'an edge the cloth has not': lambda g: g['spodnie']['elementy'][1].update(brzeg='wszyty'), 'strange edge': lambda g: g['fartuch']['elementy'][0].update(brzeg='nie-ma')}.items():
            bad = copy.deepcopy(GARMENTS)
            spoil(bad)
            with self.subTest(name):
                self.assertTrue(faults(garments=bad))
        self.assertTrue(faults(elements={**ELEMENTS, 'przod': {**ELEMENTS['przod'], 'grubosc_mm': 1.5}}))
        self.assertTrue(faults(elements={**ELEMENTS, 'przod': {**ELEMENTS['przod'], 'luz_mm': 12}}))
        self.assertTrue(faults(elements={**ELEMENTS, 'klamra': {k: v for k, v in ELEMENTS['klamra'].items() if k != 'grubosc_mm'}}))

    def test_every_element_is_sewn_as_thick_and_as_loose_as_before(self):
        for key, g in GARMENTS.items():
            own = {e['id']: gcard.sewn(e, g, ELEMENTS, MATERIALS) for e in g['elementy']}
            with self.subTest(key):
                self.assertEqual({k: (e['grubosc_mm'], e['luz_mm']) for k, e in own.items()}, SEWN[key])

    def test_the_shirts_and_the_trousers_cut_has_the_room_of_its_cloth(self):
        with open(os.path.join(os.path.dirname(gcard.HERE), 'characters', 'basewear.py'), encoding='utf-8') as fh:
            text = fh.read()
        for key, line in (('koszula', r'^ROOM, .*? = ([.\d]+),'), ('spodnie', r'^SEAT, THIGH, .*? = [.\d]+, ([.\d]+),')):
            with self.subTest(key):
                self.assertAlmostEqual(MATERIALS[GARMENTS[key]['tkanina']]['luz_mm'], float(re.search(line, text, re.M)[1]) * 1000)


class Colours(unittest.TestCase):
    """The outfit the user chose on 24.12: the library's lighter shirt, the trousers one step of value (10 L*) lighter in the same navy."""

    def test_moris_card_has_the_colours_his_clothes_are_sewn_in(self):
        with open(os.path.join(os.path.dirname(gcard.HERE), 'characters', 'chars', 'mori', 'karta.json'), encoding='utf-8') as fh:
            own = json.load(fh)['paleta']
        sewn = {role: c for g in GARMENTS.values() for role, c in g['kolory'].items()}
        shared = {role for role in sewn if role in own}
        self.assertEqual(shared, {'top', 'kolnierz', 'bottom', 'fartuch', 'fartuch_pasek'})
        self.assertEqual({r: own[r] for r in shared}, {r: sewn[r] for r in shared})

    def test_the_trousers_are_navy_a_step_lighter_and_still_darker_than_the_shirt(self):
        before, legs, shirt = '#363d4f', GARMENTS['spodnie']['kolory']['bottom'], GARMENTS['koszula']['kolory']['top']
        self.assertTrue(9 < light(legs) - light(before) < 11, light(legs) - light(before))
        self.assertGreater(light(shirt), light(legs) + 5)
        (hue, full), (old, was) = ((x[0] * 360, x[1]) for x in (colorsys.rgb_to_hsv(*rgb(c)) for c in (legs, before)))
        self.assertLess(abs(hue - old), 2)
        self.assertLess(abs(full - was), .02)


def rgb(c):
    return [int(c[k:k + 2], 16) / 255 for k in (1, 3, 5)]


def light(c):
    """L* of a colour."""
    y = sum(w * (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for w, v in zip((.2126, .7152, .0722), rgb(c)))
    return 116 * y ** (1 / 3) - 16


if __name__ == '__main__':
    unittest.main()
