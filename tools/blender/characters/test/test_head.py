"""Tests of the built head (ADR-0132 E3b): numpy, scipy and Pillow, no Blender.

    python3 -I tools/blender/characters/test/test_head.py     (all of it, about 100 s)

Vitest (`tools/blender/test/characters.test.ts`) runs only `Parts`, a few seconds; CI has none of these libraries.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest

import numpy as np
from scipy.interpolate import LinearNDInterpolator

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
import cableplay  # noqa: E402
import card as cards  # noqa: E402
import head  # noqa: E402
import headmesh  # noqa: E402
import paint  # noqa: E402
from face import SHAPES, VOWELS, Face  # noqa: E402
from glb import Glb  # noqa: E402
from sculpt import Sculpt  # noqa: E402

CARD = os.path.join(HERE, 'chars', 'mori', 'karta.json')
with open(CARD, encoding='utf-8') as fh:
    MORI = json.load(fh)
G = MORI['glowa']
OWN = ('canvas', 'cableplay', 'donor', 'face', 'glb', 'hair', 'head', 'headmesh', 'mech', 'paint', 'sculpt')


def run(out, hair='A', card=CARD):
    return subprocess.run([sys.executable, '-I', os.path.join(HERE, 'head.py'), '--out', out, '--hair', hair, '--card', card], capture_output=True, text=True)


class Built(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.TemporaryDirectory()
        cls.files, cls.said = {}, {}
        for name, hair in (('one', 'A'), ('two', 'A'), ('B', 'B'), ('C', 'C')):
            path = os.path.join(cls.dir.name, name + '.vrm')
            done = run(path, hair)
            assert done.returncode == 0, done.stdout + done.stderr
            with open(path, 'rb') as fh:
                cls.files[name] = fh.read()
            with open(path[:-4] + '.json', encoding='utf-8') as fh:
                cls.said[name] = json.load(fh)
        cls.glb = Glb(os.path.join(cls.dir.name, 'one.vrm'))
        _, cls.pieces, _ = head.build(MORI, 'A')
        cls.skin = next(q for q in cls.pieces if q.name == 'twarz')

    @classmethod
    def tearDownClass(cls):
        cls.dir.cleanup()

    def test_two_fresh_processes_write_the_same_bytes(self):
        self.assertEqual(self.files['one'], self.files['two'])
        self.assertEqual(len({self.files[k] for k in ('one', 'B', 'C')}), 3)

    def test_triangles_stay_under_the_cards_limits_in_every_cut(self):
        for name, said in self.said.items():
            for part, v in said['trojkaty'].items():
                self.assertGreater(v['jest'], 0, part)
                if v['limit']:
                    self.assertLessEqual(v['jest'], v['limit'], f'{name}: {part}')
            self.assertLessEqual(said['trojkaty_razem'], 20000)

    def test_the_crown_stands_as_high_as_the_card_says(self):
        top = {}
        for name in ('one', 'B', 'C'):
            glb = Glb(os.path.join(self.dir.name, name + '.vrm'))
            prim = next(p for p in glb.json['meshes'][1]['primitives'] if 'HAIR' in glb.json['materials'][p['material']]['name'])
            top[name] = head.Placing(G).local(glb.array(prim['attributes']['POSITION'])[np.unique(glb.array(prim['indices']))].astype(float))[:, 1].max()
        self.assertAlmostEqual(top['one'], G['proporcje']['wysokosc_z_wlosami_cm'], delta=.15)
        self.assertLess(top['B'], top['one'] - .8)
        self.assertGreater(top['C'], top['one'] + .3)

    def test_the_file_names_what_the_engine_reads(self):
        names = [m['name'] for m in self.glb.json['materials']]
        for part in ('Face_00_SKIN', 'Lock_HAIR', 'Tops', 'Bottoms', 'Shoes'):
            self.assertTrue(any(part in n for n in names), part)
        self.assertFalse(any('Tie' in n for n in names))
        self.assertEqual([n for m in self.glb.json['meshes'] for n in m.get('extras', {}).get('targetNames', [])], list(SHAPES))
        groups = self.glb.json['extensions']['VRM']['blendShapeMaster']['blendShapeGroups']
        self.assertEqual({g['presetName'] for g in groups if g['binds']}, set(SHAPES))

    def test_the_body_and_the_hair_share_one_buffer(self):
        # the engine measures the figure by the shirt's buffer: with the shirt alone in it the apron is a badge
        prims = {self.glb.json['materials'][p['material']]['name']: p for p in self.glb.json['meshes'][1]['primitives']}
        tops = next(p for n, p in prims.items() if 'Tops' in n)
        y = self.glb.array(tops['attributes']['POSITION'])[:, 1]
        self.assertLess(y.min(), .05)
        self.assertGreater(y.max(), 1.68)

    def test_expressions_leave_the_brows_and_the_mouths_corners(self):
        p = self.skin.p
        brow = (p[:, 1] > 13.4) & (p[:, 2] > 3)
        self.assertGreater(brow.sum(), 40)
        for name in SHAPES:
            self.assertLess(np.abs(self.skin.morphs[name] - p)[brow].max(), 1e-9, name)
        face = Face(Sculpt(G), paint.Atlas(MORI))
        upper, lower = face.lips
        self.assertEqual([upper[0], upper[-1]], [lower[0], lower[-1]])  # one point a corner: no gap can open there
        middle = len(upper) // 2
        for name in SHAPES[1:]:
            q = self.skin.morphs[name]
            open_ = q[upper[middle], 1] - q[lower[middle], 1]
            self.assertGreater(open_, .3, name)
            self.assertLess(np.linalg.norm(q[upper] - p[upper], axis=1).max(), .75, name)
        self.assertGreater(self.skin.morphs['a'][upper[middle], 1] - self.skin.morphs['a'][lower[middle], 1], 1.2)

    def test_the_eyeball_stays_behind_the_lid(self):
        lid = self.skin.morphs['blink']
        front = lid[:, 2] > 3
        over = LinearNDInterpolator(lid[front][:, :2], lid[front][:, 2])
        for eye in (q for q in self.pieces if q.name == 'oko'):
            at = eye.morphs['blink']
            self.assertGreater((over(at[:, :2]) - at[:, 2]).min(), 0)

    def test_the_ports_stand_clear_of_the_collar(self):
        place = head.Placing(G)
        prims = {self.glb.json['materials'][p['material']]['name']: p for p in self.glb.json['meshes'][1]['primitives']}
        tops = next(p for n, p in prims.items() if 'Tops' in n)
        p = place.local(self.glb.array(tops['attributes']['POSITION']).astype(float))
        p = p[np.unique(self.glb.array(tops['indices']))]
        for name in G['kabel']['do']:
            port = np.array(G['porty'][name])
            self.assertGreater(np.linalg.norm(p - port, axis=1).min(), G['porty']['promien'], name)

    def test_the_cable_keeps_out_of_the_skin_and_the_collar_in_the_clips(self):
        place = head.Placing(G)
        runs = [(q, 4) for q in self.pieces if q.name == 'kabel']
        tops = next(p for p in self.glb.json['meshes'][1]['primitives'] if 'Tops' in self.glb.json['materials'][p['material']]['name'])
        p, n = place.local(self.glb.array(tops['attributes']['POSITION']).astype(float)), self.glb.array(tops['attributes']['NORMAL']) * [1, 1, -1]
        t = self.glb.array(tops['indices']).reshape(-1, 3).astype(int)
        t = t[p[t].mean(1)[:, 1] > -14]
        turns, found = cards.cable_clips(G)
        self.assertEqual(found, [])
        got = cableplay.play(runs, self.skin, head.head_share(self.skin.p), (p, t, cableplay.outward(p, n, t)), np.array(G['uklad']['kosc_glowy']), turns, 3)
        print('kabel w klipach:', got, file=sys.stderr)
        self.assertLess(got['w_skorze'][0], .3)
        self.assertLess(got['w_kolnierzu'][0], .3)


class Parts(unittest.TestCase):
    def test_one_triangle_over_a_limit_fails_the_run(self):
        said = lambda n: {'trojkaty': {'wlosy': {'jest': n, 'limit': 3000}, 'usta': {'jest': 64, 'limit': None}}}
        self.assertEqual([head.over(said(n)) for n in (2999, 3000, 3001)], [[], [], ['wlosy']])

    def test_play_sees_stretch_and_depth(self):
        # a plate at x = 0 facing +x, and a straight cable along y whose lower half hangs still
        y, z = np.meshgrid(np.linspace(-6, 6, 13), np.linspace(-6, 6, 13))
        wall = headmesh.Piece('twarz', 'skora', np.stack([0 * y.ravel(), y.ravel(), z.ravel()], 1), headmesh.grid(13, 13), (0, 0), np.tile([1., 0, 0], (169, 1)))
        still = np.zeros(169)
        ys = np.linspace(-3, 3, 9)
        ring = lambda x: np.concatenate([[[x + .2, v, 0], [x, v, .2], [x - .2, v, 0], [x, v, -.2]] for v in ys])
        for x, inside in ((.25, False), (.15, True)):
            cable = headmesh.Piece('kabel', 'detal', ring(x), headmesh.grid(9, 4), (0, 0), np.tile([1., 0, 0], (36, 1)), np.repeat(np.linspace(0, 1, 9), 4))
            far = (wall.p + [50, 0, 0], wall.t, np.ones(len(wall.t)))
            sign = cableplay.outward(wall.p, wall.n, wall.t)
            rest = cableplay.play([(cable, 4)], wall, still, far, np.zeros(3), {'rest': [[0, 0, 0, 1]]})
            self.assertEqual(rest['w_skorze'][0] > 0, inside)
            self.assertEqual(rest['rozciagniecie'][0], 0)
            self.assertTrue((sign == sign[0]).all())
        s = np.sin(np.radians(20))
        turned = cableplay.play([(cable, 4)], wall, still, far, np.array([0, -9., 0]), {'nod': [[s, 0, 0, np.cos(np.radians(20))]]})
        self.assertGreater(turned['rozciagniecie'][0], .1)

    def test_the_hash_is_the_generators(self):
        with open(os.path.join(os.path.dirname(HERE), 'shapes.py'), encoding='utf-8') as fh:  # it needs Blender to import
            text = re.search(r'^def hashf.*?(?=^\S)', fh.read(), re.S | re.M)[0]
        theirs = {}
        exec(text, theirs)
        for a in ((1,), (3, 4), (7, 0, 2)):
            self.assertEqual(headmesh.hashf(*a), theirs['hashf'](*a))

    def test_nothing_is_drawn_at_random(self):
        for name in OWN:
            with open(os.path.join(HERE, name + '.py'), encoding='utf-8') as fh:
                self.assertIsNone(re.search(r'\brandom\b|\btime\b|datetime|uvsphere', fh.read()), name)

    def test_every_vowel_opens_or_moves_the_lips(self):
        self.assertEqual(set(SHAPES), {'blink', *VOWELS})


if __name__ == '__main__':
    unittest.main(verbosity=1)
