"""Tests of the soft tissue a card gives (ADR-0132 E3d); plain Python, runs in CI (`tools/blender/test/character-card.test.ts`).

    python3 -I tools/blender/characters/test/test_tkanka.py
"""
import copy
import glob
import math
import os
import sys
import unittest

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'garments')]
import gcard  # noqa: E402
import karta  # noqa: E402
import tkanka  # noqa: E402

CARDS = {os.path.basename(os.path.dirname(p)): karta.wczytaj(p) for p in sorted(glob.glob(os.path.join(HERE, 'chars', '*', 'karta.json')))}
GARMENTS = gcard.read('garments')
WORN = [GARMENTS[k] for k in ('koszula', 'spodnie', 'buty')]
# {body: {place: thickness (cm), mass (kg), millimetres in a run}} in a shirt, trousers and boots, as it was looked at on the film
SEEN = {'kaito': {}, 'kurosawa': {}, 'mori': {}, 'nobu': {}, 'tetsu': {},
        'oyaji': {'brzuch': (6.5, 2.07, 7.5), 'posladki': (3.5, .54, 1.3)},
        'sachiko': {'biust': (5.5, .48, 6.5), 'posladki': (5.5, 1.0, 3.2)},
        'tlum-tega': {'biust': (5.6, .58, 6.8), 'brzuch': (6.0, 1.67, 7.3), 'posladki': (5.7, 1.0, 3.3)},
        'tlum-wysoka': {'biust': (3.6, .26, 2.8)},
        'ume': {'biust': (3.6, .21, 3.6), 'brzuch': (2.3, .39, 1.5), 'posladki': (2.9, .36, 1.2)}}
BIG = CARDS['tlum-tega']


def aged(age):
    return {**copy.deepcopy(BIG), 'wiek': age}


def layer(cm, muscle=.3, r=.08):
    """A layer so many centimetres thick on a base of the half width `r`."""
    return tkanka.tkanka({'umiesnienie': muscle}, {'obwod': lambda x: cm, 'na_cm': 1, 'r': lambda x: r})


class Tissue(unittest.TestCase):
    def test_every_card_gets_what_was_looked_at_and_a_slim_one_nothing(self):
        self.assertLessEqual(set(SEEN), set(CARDS))
        hold = tkanka.trzymaja(WORN)
        for name, seen in SEEN.items():
            with self.subTest(name):
                found, _ = tkanka.czego(CARDS[name], WORN)
                self.assertEqual({k: (round(t['grubosc'] * 100, 1), round(t['masa'], 2), round(tkanka.w_biegu(t, hold[tkanka.MIEJSCA[k]['trzyma']]), 1)) for k, t in found.items()}, seen)

    def test_a_child_has_none_not_even_on_a_grown_persons_card(self):
        for age in (0, 9, 17, 17.99, {'lata': 17}, float('nan'), None, 'dorosły', {}):
            with self.subTest(age=age), self.assertRaisesRegex(ValueError, 'tylko dorośli'):
                tkanka.czego(aged(age), WORN)
            self.assertTrue(karta.sprawdz(aged(age)))  # nor does the card itself pass
        for age in (18, {'lata': 18}, 45):
            self.assertEqual(set(tkanka.czego(aged(age), WORN)[0]), {'biust', 'brzuch', 'posladki'})

    def test_no_card_of_the_repository_is_a_childs(self):
        for name, c in CARDS.items():
            self.assertGreaterEqual(c['wiek']['lata'] if isinstance(c['wiek'], dict) else c['wiek'], 18, name)

    def test_one_that_would_move_under_a_millimetre_in_a_run_gets_no_bone(self):
        def found(hold):
            g = [{'miejsce': 'tors', 'podtrzymanie': hold}, {'miejsce': 'nogi', 'podtrzymanie': 0}]
            return tkanka.w_biegu(tkanka.tkanka(x, tkanka.MIEJSCA['brzuch']), hold), 'brzuch' in tkanka.czego(BIG, g)[0]
        x = karta.wymiary(BIG['cialo'])
        for hold in [i / 200 for i in range(199)]:
            far, kept = found(hold)
            self.assertEqual(kept, far >= 1.0, (hold, far))
        self.assertEqual([found(0)[1], found(.95)[1]], [True, False])

    def test_the_thicker_and_the_less_muscled_the_softer(self):
        two, four = layer(2), layer(4)
        self.assertAlmostEqual(four['masa'] / two['masa'], 2)
        self.assertAlmostEqual((two['sztywnosc'] / two['masa']) / (four['sztywnosc'] / four['masa']), 4)  # its own pace goes with one over the thickness
        self.assertAlmostEqual(layer(4, muscle=1)['sztywnosc'] / four['sztywnosc'], 1.7)
        self.assertAlmostEqual(math.sqrt(four['sztywnosc'] / four['masa']) / 2 / math.pi, 8.6, 1)  # Hz
        self.assertAlmostEqual(four['tlumienie'] / 2 / math.sqrt(four['sztywnosc'] * four['masa']), .4)
        self.assertAlmostEqual(four['masa'], 950 * 2 / 3 * math.pi * .08 ** 2 * .04)

    def test_a_layer_of_two_millimetres_is_none(self):
        self.assertIsNone(layer(.2))
        self.assertIsNone(layer(-3))
        self.assertIsNotNone(layer(.21))

    def test_never_more_than_the_limit_and_less_by_what_the_clothes_hold(self):
        soft = {'masa': 1, 'sztywnosc': 17.6 ** 2, 'tlumienie': 1}  # in time with the steps: it would go farthest
        for hold, most in ((0, 14), (.2, 11.2), (.6, 5.6), (.9, 1.4)):
            self.assertLess(tkanka.w_biegu(soft, hold), most)
            self.assertGreater(tkanka.w_biegu(soft, hold), most * .75)
        # the bounds of the stage, on the bodies that move most: 15 mm in a run in a shirt, 8 in a jacket, 2 in a vest with plates
        for hold, bound in ((.2, 15), (.6, 8), (.9, 2)):
            for name in SEEN:
                x = karta.wymiary(CARDS[name]['cialo'])
                for m in tkanka.MIEJSCA.values():
                    t = tkanka.tkanka(x, m)
                    self.assertLess(tkanka.w_biegu(t, hold) if t else 0, bound, (name, hold))

    def test_the_steps_and_the_quickest_way_of_the_run_as_measured(self):
        stiff = {'masa': 1, 'sztywnosc': 1e8, 'tlumienie': 1}  # goes with the body: nothing but its pushing is left
        self.assertAlmostEqual(tkanka.w_biegu(stiff, 0) * 1e8 / 1000, 14.0, 2)
        self.assertEqual((tkanka.BIEG, tkanka.KROK, tkanka.NAJWIECEJ_MM), (14.0, 17.6, 14.0))

    def test_the_firmest_garment_of_a_place_holds(self):
        g = [{'miejsce': m, 'podtrzymanie': p} for m, p in (('tors', .2), ('tors', .6), ('nogi', .3), ('glowa', .9))]
        self.assertEqual(tkanka.trzymaja(g), {'tors': .6, 'nogi': .3})
        self.assertEqual(tkanka.trzymaja([]), {'tors': 0, 'nogi': 0})

    def test_the_garments_hold_as_they_were_looked_at(self):
        self.assertEqual({k: g['podtrzymanie'] for k, g in GARMENTS.items()}, {'koszula': .2, 'spodnie': .6, 'plaszcz': .6, 'fartuch': .3, 'buty': 0})


if __name__ == '__main__':
    unittest.main()
