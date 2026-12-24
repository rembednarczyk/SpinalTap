"""Tests of the bodies' cards (ADR-0132 E3c): plain Python, so Vitest runs them in CI (`tools/blender/test/character-card.test.ts`).

    python3 -I tools/blender/characters/test/test_karta.py
"""
import glob
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
import card  # noqa: E402
import karta  # noqa: E402

CARDS = {os.path.basename(os.path.dirname(p)): karta.wczytaj(p) for p in sorted(glob.glob(os.path.join(HERE, 'chars', '*', 'karta.json')))}
CODE = ('basewear', 'bodybuild', 'bodymeasure', 'bodysheet', 'bodywarp', 'clothcheck', 'karta', 'wearcut')
MAN, WOMAN = 'ganger.vrm', 'base-female.vrm'


def body(age=40, template=MAN, **own):
    return {'wiek': age, 'cialo': {'szablon': template, 'wymiary': own, 'zrodlo': 'test'}}


# the ranges as ANSUR II and the templates gave them, a second time: a change of one is a change of what a card may ask for
RANGES = {'wzrost': (148, 193), 'nogi': (74.5, 102), 'barki': (29.5, 46.5), 'klatka': (54, 118), 'biust': (66, 128), 'talia':
          (49, 121), 'biodra': (77, 122), 'posladki': (15.5, 31.5), 'brzuch': (15.5, 33), 'szyja': (21, 42), 'ramie': (20, 45),
          'udo': (44, 77.5), 'masa': (32, 124), 'umiesnienie': (0, 1), 'rece': (0, 25), 'pochylenie': (0, 30)}
PAIRS = [('biust', 'klatka', 3, 30), ('talia', 'biodra', 0.6, 1.12), ('brzuch', 'talia', 0.24, 0.37), ('posladki', 'biodra',
         0.19, 0.32), ('udo', 'biodra', 0.45, 0.72), ('brzuch', 'posladki', 0.85, 1.45)]


class Card(unittest.TestCase):
    def test_the_ranges_stand_as_the_sources_gave_them(self):
        self.assertEqual({k: v[1:3] for k, v in karta.WYMIARY.items()}, RANGES)
        self.assertEqual([p[:4] for p in karta.ROZNICE + karta.STOSUNKI], PAIRS)

    def test_a_mass_goes_with_a_height(self):
        for height, mass, well in ((160, 31.9, None), (170, 34.8, True), (170, 34.5, False), (170, 111.2, True), (170, 111.4, False)):
            found = [f for f in karta.sprawdz(body(masa=mass, wzrost=height)) if 'BMI' in f]
            self.assertEqual(not found, well if well is not None else True, (height, mass, found))
        self.assertEqual(karta.sprawdz(body(wzrost=193)), [])  # a height alone keeps the template's build

    def test_every_card_of_the_repository_is_well_and_no_two_are_alike(self):
        self.assertLessEqual({'mori', 'kaito', 'oyaji', 'ume', 'nobu'}, set(CARDS))
        self.assertGreaterEqual(sum(bool(c.get('cialo', {}).get('ubranie')) for c in CARDS.values()), 8)
        for name, c in CARDS.items():
            self.assertEqual(karta.sprawdz(c), [], name)
            self.assertEqual(card.check(c), [], name)
            self.assertEqual(c['id'], name)
        self.assertEqual(karta.podobne(CARDS), [])

    def test_a_childs_card_with_an_adults_build_is_refused(self):
        for k in karta.TYLKO_DOROSLI:
            x = karta.SZABLONY[MAN][k]
            for age in (9, 17, 17.9):
                found = [f for f in karta.sprawdz(body(age, **{k: x})) if f.startswith(f'cialo.{k}:') and 'dziecko' in f]
                self.assertEqual(len(found), 1, (k, age))
            self.assertEqual(karta.sprawdz(body(18, **{k: x})), [], k)
        self.assertEqual(set(karta.TYLKO_DOROSLI), {'biust', 'biodra', 'posladki', 'talia'})
        self.assertTrue(karta.sprawdz(body(12)))  # and no child gets a body at all in this stage
        self.assertTrue(karta.sprawdz({'cialo': body()['cialo']}))
        self.assertTrue(karta.sprawdz({**body(), 'wiek': {'lata': 17, 'zrodlo': 'x'}}))
        for name, c in CARDS.items():
            if c['wiek']['lata'] < karta.DOROSLY:
                self.assertNotIn('cialo', c, name)

    def test_an_age_that_is_no_number_of_years_gets_no_body(self):
        for age, well in ((float('nan'), False), (17.99, False), ('40', False), (None, False), (18, True)):
            self.assertEqual(karta.sprawdz(body(age)) == [], well, age)

    def test_the_builder_refuses_a_childs_card_and_leaves_no_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, out = (os.path.join(tmp, n) for n in ('karta.json', 'cialo.vrm'))
            for what, faults in ((body(12), 1), (body(12, biust=80, talia=60), 3), (body(float('nan')), 1), (body(40, talia=500), 1), ({'wiek': 40}, 1)):
                with open(path, 'w', encoding='utf-8') as fh:
                    json.dump(what, fh)
                # -S: without numpy, as in CI, so the card is looked at before anything is loaded or built
                run = subprocess.run([sys.executable, '-I', '-S', os.path.join(HERE, 'bodybuild.py'), '--card', path, '--out', out], capture_output=True, text=True)
                self.assertEqual((run.returncode, run.stderr), (1, ''), what)
                self.assertEqual(len(run.stdout.strip().split('\n')), faults, run.stdout)
                self.assertEqual(os.listdir(tmp), ['karta.json'], what)

    def test_the_arms_hang_out_by_the_hips_the_arms_and_the_shoulders(self):
        man, woman = (karta.SZABLONY[t] for t in (MAN, WOMAN))
        self.assertEqual((karta.rece(man), karta.rece(woman)), (12.0, 16.4))  # `RECE_KLIPU` and the rest of it, by hand
        for k, way in (('biodra', 1), ('ramie', 1), ('barki', -1)):
            for x in (man, woman):
                self.assertGreater(way * (karta.rece({**x, k: x[k] + 5}) - karta.rece(x)), .3, k)
        for template, plain in karta.SZABLONY.items():
            self.assertEqual(karta.wymiary({'szablon': template})['rece'], 0)  # the template's bytes stay
            self.assertEqual(karta.wymiary(body(template=template, talia=plain['talia'])['cialo'])['rece'], karta.rece(plain))
            self.assertEqual(karta.wymiary(body(template=template, rece=3)['cialo'])['rece'], 3)
            self.assertEqual(karta.wymiary(body(template=template, biodra=122, ramie=45, barki=29.5)['cialo'])['rece'], 25)

    def test_one_number_anywhere_in_its_range_makes_a_body(self):
        for template in karta.SZABLONY:
            for k in karta.WYMIARY:
                lo, hi = karta.widelki(k)
                for i in range(21):
                    x = lo + (hi - lo) * i / 20
                    own = {k: x, **({'wzrost': 182 if x > 60 else 152} if k == 'masa' else {})}
                    self.assertEqual(karta.sprawdz(body(template=template, **own)), [], (template, own))
                    self.assertEqual(karta.wymiary(body(template=template, **own)['cialo'])[k], x)

    def test_every_number_has_a_unit_a_range_a_source_and_a_start(self):
        for k, (unit, lo, hi, what, source) in karta.WYMIARY.items():
            self.assertIn(unit, ('cm', 'kg', '0-1', 'stopnie'), k)
            self.assertTrue(what and source, k)
            for name, plain in karta.SZABLONY.items():
                self.assertTrue(lo <= plain[k] <= hi, (name, k))
            step = .01
            for x, well in ((lo, True), (hi, True), (lo - step, False), (hi + step, False)):
                out = [f for f in karta.sprawdz(body(**{k: x})) if 'zakres' in f]
                self.assertEqual(not out, well, (k, x))
        for name, start in karta.STARTY.items():
            for template in karta.SZABLONY:
                self.assertEqual(karta.sprawdz({'wiek': 30, 'cialo': {'szablon': template, 'preset': name}}), [], (name, template))
            self.assertLessEqual(set(start), set(karta.WYMIARY))

    def test_the_template_is_the_start_and_a_number_moves_only_itself(self):
        for name, plain in karta.SZABLONY.items():
            self.assertEqual(karta.wymiary({'szablon': name}), plain)
        for preset in (None, *karta.STARTY):
            cialo = {'szablon': WOMAN, **({'preset': preset} if preset else {})}
            start = karta.wymiary(cialo)
            for k, other in (('biust', 'biodra'), ('biodra', 'biust')):
                got = karta.wymiary({**cialo, 'wymiary': {k: start[k] + 4}})
                self.assertAlmostEqual(got[k], start[k] + 4)
                self.assertEqual(got[other], start[other], (preset, k))

    def test_mass_and_muscle_move_what_the_card_leaves_out(self):
        plain = karta.wymiary({'szablon': MAN})
        more = karta.wymiary(body(masa=plain['masa'] + 10)['cialo'])
        self.assertAlmostEqual(more['talia'] - plain['talia'], 8.2, places=6)  # ANSUR II: .82 cm a kilogram
        self.assertAlmostEqual(more['biodra'] - plain['biodra'], 5.65, places=6)
        kept = karta.wymiary(body(masa=plain['masa'] + 10, talia=62)['cialo'])
        self.assertEqual(kept['talia'], 62)
        strong = karta.wymiary(body(umiesnienie=1)['cialo'])
        self.assertGreater(strong['ramie'], plain['ramie'] + 5)
        self.assertLess(strong['talia'], plain['talia'])
        self.assertEqual(karta.wymiary(body(masa=karta.widelki('masa')[1])['cialo'])['talia'], karta.widelki('talia')[1])  # and no further

    def test_the_belly_goes_with_the_waist_the_card_gives(self):
        for preset in (None, *karta.STARTY):
            of = lambda **own: karta.wymiary({'szablon': MAN, 'wymiary': {'masa': 80, 'umiesnienie': .8, **own}, **({'preset': preset} if preset else {})})
            start = of()
            for cm in (-4, 4):
                got = of(talia=start['talia'] + cm)
                self.assertAlmostEqual(got['brzuch'] - start['brzuch'], cm * .25 / .82, places=6)  # ANSUR II: the same kilogram
            self.assertEqual(of(talia=start['talia'] + 4, brzuch=24)['brzuch'], 24)
            self.assertLess(of()['brzuch'], of(umiesnienie=.3)['brzuch'] - 1)  # a trained belly is flat

    def test_numbers_that_cannot_be_built_together_are_refused(self):
        for a, b, lo, hi, _ in karta.ROZNICE:
            base = 80
            for d, well in ((lo + .1, True), (hi - .1, True), (lo - .1, False), (hi + .1, False)):
                found = [f for f in karta.sprawdz(body(**{b: base, a: base + d})) if f.startswith(f'cialo: {a}') and 'różnica' in f]
                self.assertEqual(not found, well, (a, b, d))
        middle = {'talia': 85, 'brzuch': 25, 'biodra': 95, 'udo': 55, 'posladki': 24}
        for a, b, lo, hi, _ in karta.STOSUNKI:
            for r, well in ((lo * 1.01, True), (hi * .99, True), (lo * .99, False), (hi * 1.01, False)):
                y = middle[b]
                if not karta.widelki(a)[0] <= y * r <= karta.widelki(a)[1]:
                    y = min(karta.widelki(a)[1] * .98 / r, karta.widelki(b)[1]) if y * r > karta.widelki(a)[1] else max(karta.widelki(a)[0] * 1.02 / r, y)
                found = [f for f in karta.sprawdz(body(**{b: y, a: y * r})) if f.startswith(f'cialo: {a}') and f'przy {b} ' in f]
                self.assertEqual(not found, well, (a, b, r))

    def test_other_faults_of_a_card(self):
        self.assertEqual(karta.sprawdz({'wiek': 9}), [])
        for change, word in (({'szablon': 'nic.vrm'}, 'szablon'), ({'preset': 'inna'}, 'preset'), ({'zrodlo': ''}, 'zrodlo'), ({'wymiary': {'ogon': 3}}, 'ogon'), ({'wymiary': {'talia': '80'}}, 'talia')):
            found = karta.sprawdz({'wiek': 40, 'cialo': {**body(talia=70)['cialo'], **change}})
            self.assertTrue(any(word in f for f in found), change)
        for f in card.BODY_FIELDS:
            self.assertEqual(card.check({k: v for k, v in CARDS['kaito'].items() if k != f}), [f'brak pola {f}'])

    def test_two_cards_of_nearly_one_build_are_named(self):
        a, k = CARDS['kaito'], len([v for v in karta.WYMIARY.values() if v[0] == 'cm'])
        full = {q: x for q, x in karta.wymiary(a['cialo']).items()}
        plus = lambda cm: {**a, 'cialo': {**a['cialo'], 'wymiary': {**full, 'wzrost': full['wzrost'] + cm * k}}}
        near, far = plus(karta.PODOBNE_CM - .05), plus(-karta.PODOBNE_CM - .05)
        self.assertEqual([f[:2] for f in karta.podobne({'a': a, 'b': near})], [('a', 'b')])
        self.assertEqual(karta.podobne({'a': a, 'b': far}), [])
        self.assertTrue(1.5 <= karta.PODOBNE_CM <= 3)
        self.assertEqual(karta.podobne({'a': a, 'b': {'wiek': 40}}), [])

    def test_the_code_asks_for_no_character_and_no_preset_by_name(self):
        names = [*CARDS, *(c['imie'] for c in CARDS.values()), *karta.STARTY]
        for module in CODE:
            with open(os.path.join(HERE, module + '.py'), encoding='utf-8') as fh:
                text = fh.read()
            if module == 'karta':
                head, table = text.split('STARTY = {')
                text = head + table[table.index('\n}\n'):]
            for name in names:
                self.assertIsNone(re.search(r"""['"]%s['"]""" % re.escape(name), text), (module, name))


if __name__ == '__main__':
    unittest.main()
