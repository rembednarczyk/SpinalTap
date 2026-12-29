"""Tests of the backpack's generator (G-2149): `python3 -I tools/blender/garments/test/test_plecak.py`; numpy, scipy, Pillow, some twenty seconds."""
import json
import pathlib
import struct
import sys
import unittest

TU = pathlib.Path(__file__).resolve().parents[1] / 'plecak'
sys.path.insert(0, str(TU))
import buduj  # noqa: E402


class Plecak(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dane, cls.siatki = buduj.wszystko()
        n, = struct.unpack_from('<I', cls.dane, 12)
        cls.gltf = json.loads(cls.dane[20:20 + n])

    def test_the_file_in_the_repo_is_what_the_generator_writes(self):
        self.assertEqual(self.dane, buduj.PLIK.read_bytes())

    def test_every_body_has_four_levels_within_the_card_s_triangles(self):
        limity = json.loads((TU / 'karta.json').read_text())['limit_trojkatow']
        self.assertEqual(set(self.siatki), {'%s-L%d' % (c, i) for c in buduj.CIALA for i in range(4)})
        for nazwa, (_, trojkaty) in self.siatki.items():
            self.assertLessEqual(trojkaty, limity[int(nazwa[-1])], nazwa)

    def test_the_joints_begin_with_their_root(self):
        """Without it the engine adds one of its own in front, and every weight lands one bone off."""
        for s in self.gltf['skins']:
            self.assertEqual(s['skeleton'], s['joints'][0])
            self.assertEqual(self.gltf['nodes'][s['skeleton']]['children'], s['joints'][1:])

    def test_the_picture_asks_for_mipmaps(self):
        self.assertEqual([s['minFilter'] for s in self.gltf['samplers']], [9987])


if __name__ == '__main__':
    unittest.main()
