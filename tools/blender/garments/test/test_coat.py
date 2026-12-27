"""Tests of the trial coat (ADR-0132 E3f), read back from the files; numpy, scipy, Pillow, Node; under a minute.

    python3 -I tools/blender/garments/test/test_coat.py

The engine's own tests of how its flaps move (`packages/engine/test/coat-*.test.ts`) take the sheets of the first file from `coat-sheets.json`:
`test_the_engines_tests_have_the_sheets_of_this_file` says when the two have parted, and `--zapisz` writes them anew.
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
CHARACTERS = os.path.join(HERE, '..', '..', 'characters')
SHEETS = os.path.join(HERE, '..', '..', '..', '..', 'packages', 'engine', 'test', 'coat-sheets.json')
sys.path[:0] = [os.path.join(HERE, '..'), CHARACTERS]
import numpy as np  # noqa: E402

import garmentcheck as gc  # noqa: E402
import gcard  # noqa: E402

WEARERS = 'kurosawa', 'ume'
CHAINS, JOINTS, POINTS = 5, 4, 6
FIGURE = 20000  # triangles of a figure at most: ADR-0132, "Wartości"
LEGS = ['J_Bip_C_Hips', *(f'J_Bip_{s}_{part}' for s in 'LR' for part in ('UpperLeg', 'LowerLeg'))]


def build(name, out, garments='koszula,spodnie,plaszcz'):
    subprocess.run([sys.executable, '-I', os.path.join(HERE, '..', 'garmentbuild.py'), '--card', os.path.join(CHARACTERS, 'chars', name, 'karta.json'), '--ubrania', garments, '--out', out], check=True, capture_output=True)


def places(body):
    """{name: the 4 x 4 of the bone in the file's own pose}, as the skin has it."""
    return {n: np.linalg.inv(m.T) for n, m in zip(body.names, body.binds)}


def for_engine(body):
    at = places(body)
    return {'bones': {n: [round(float(v), 6) for v in at[n][:3, 3]] for n in LEGS}, 'sheets': body.glb.json['extras']['sheets']}


class Coat(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        cls.path = {n: os.path.join(folder.name, f'{n}.vrm') for n in (*WEARERS, 'drugi', 'bez')}
        with ThreadPoolExecutor(2) as pool:
            list(pool.map(lambda job: build(*job), [*((n, cls.path[n]) for n in WEARERS), (WEARERS[0], cls.path['drugi']), (WEARERS[0], cls.path['bez'], 'koszula,spodnie')]))
        cls.body = {n: gc.Ubrany(cls.path[n]) for n in WEARERS}

    def each(self):
        for name, body in self.body.items():
            with self.subTest(name):
                yield body, body.glb.json['extras']['sheets']

    def edge(self, body, sheets, side):
        """[(metres below the belt, x)] of the edge of a flap at the vent, from the belt to the hem: the point nearest the other side in every row of the net."""
        own = np.unique(body.t[(body.layer == 'plaszcz') & (body.piece == f'plecy_{side}')])
        p = body.p[own]
        belt, mark = sheets[0]['rest'][0][1][1], -1 if side == 'L' else 1
        p = p[(p[:, 2] > .05) & (p[:, 1] < belt - .02)]
        out = []
        for low in np.arange(.02, belt - p[:, 1].min(), .02):
            row = p[(belt - p[:, 1] >= low) & (belt - p[:, 1] < low + .02)]
            if len(row):
                out.append((low, float((row[:, 0] * -mark).max() * -mark)))
        return np.array(out)

    def test_the_line_of_the_vent_goes_on_from_the_seam_over_it(self):
        for body, sheets in self.each():
            over = body.p[np.unique(body.t[(body.layer == 'plaszcz') & (body.piece == 'plecy_L')])]
            over = over[(over[:, 2] > .05) & (over[:, 1] > sheets[0]['rest'][0][1][1] + .02)]
            seam = over[:, 0].max()
            self.assertLess(np.abs(self.edge(body, sheets, 'L')[:, 1] - seam).max(), .010)

    def test_the_right_flap_laps_under_the_left_one(self):
        for body, sheets in self.each():
            right = self.edge(body, sheets, 'R')
            deep = right[right[:, 0] >= .10]
            self.assertGreater(len(deep), 3)
            self.assertLess(deep[:, 1].max(), -.035)
            self.assertGreater(deep[:, 1].min(), -.055)
            # At the last chains the left one lies outside.
            left, right = (np.array(s['rest'])[-1][2:] for s in sheets)
            self.assertTrue((left[:, 2] - right[:, 2] > .006).all())

    def test_a_flap_hangs_on_five_chains_and_the_file_says_how(self):
        for body, sheets in self.each():
            self.assertEqual(len(sheets), 2)
            nodes = {n['name'] for n in body.glb.json['nodes']}
            for s in sheets:
                self.assertEqual(np.array(s['rest']).shape, (CHAINS, POINTS, 3))
                self.assertEqual([len(c) for c in s['joints']], [JOINTS] * CHAINS)
                self.assertIn(s['loose']['mesh'], nodes)
            self.assertNotIn('over', sheets[0]['loose'])
            self.assertEqual(sheets[1]['loose']['over'], {'sheet': 0, 'by': .01})
        self.assertNotIn('sheets', gc.Ubrany(self.path['bez']).glb.json.get('extras', {}))

    def test_a_joint_lies_along_the_cloth_where_the_sheet_says(self):
        for body, sheets in self.each():
            at = places(body)
            for s in sheets:
                rest = np.array(s['rest'])
                for chain, points in zip(s['joints'], rest):
                    for name, a, b in zip(chain, points[1:], points[2:]):
                        self.assertLess(np.abs(at[name][:3, 3] - a).max(), 2e-6)
                        self.assertLess(np.abs(at[name][:3, 1] - (b - a) / np.linalg.norm(b - a)).max(), 1e-4)
                        self.assertAlmostEqual(np.linalg.det(at[name][:3, :3]), 1, 4)

    def test_every_point_is_held_whole(self):
        for body, _ in self.each():
            own = np.unique(body.t[body.layer == 'plaszcz'])
            self.assertLess(np.abs(body.w[own].sum(1) - 1).max(), 1e-3)

    def test_the_triangles_stay_in_the_cards_limit_and_the_figures(self):
        limit = gcard.read('garments')['plaszcz']['limit_trojkatow']
        for body, _ in self.each():
            own = int((body.layer == 'plaszcz').sum())
            self.assertLessEqual(own, limit)
            self.assertLessEqual(len(body.t), FIGURE)

    def test_two_processes_write_the_same_bytes(self):
        with open(self.path[WEARERS[0]], 'rb') as a, open(self.path['drugi'], 'rb') as b:
            self.assertEqual(a.read(), b.read())

    def test_the_engines_tests_have_the_sheets_of_this_file(self):
        with open(SHEETS, encoding='utf-8') as f:
            self.assertEqual(json.load(f), for_engine(self.body[WEARERS[0]]))


if __name__ == '__main__':
    if '--zapisz' in sys.argv:
        with tempfile.TemporaryDirectory() as tmp:
            build(WEARERS[0], os.path.join(tmp, 'a.vrm'))
            with open(SHEETS, 'w', encoding='utf-8') as f:
                json.dump(for_engine(gc.Ubrany(os.path.join(tmp, 'a.vrm'))), f, separators=(',', ':'))
    else:
        unittest.main()
