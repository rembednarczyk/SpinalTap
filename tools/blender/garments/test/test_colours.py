"""The picture of a whole figure's file (ADR-0132 E6), read where its triangles lie: nothing black, each garment in its card's colour. numpy and Pillow, no scipy.

    python3 -I tools/blender/garments/test/test_colours.py [<file>]

Without a file: the engine's own, Mori (`packages/engine/test/whole-figure.glb`).
"""
import io
import json
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'characters'))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

from glb import Glb  # noqa: E402

PATH = os.path.join(HERE, '..', '..', '..', '..', 'packages', 'engine', 'test', 'whole-figure.glb')
BLACK = 20  # of 255, the brightest channel: the darkest drawn on purpose is 25, a seam under a fold of the trousers (G-474)
SHADED, HUE = .8, .03  # the middle colour of a garment, of its card's: how dark its shadows may make it (the shirt's yoke lies under the apron: .84), and how far apart its channels
PLACES = np.array([(a, b, 1 - a - b) for a in (.1, .3, .5, .7) for b in (.1, .3, .5, .7) if a + b < .95])


def drawn(glb):
    """{(mesh, material): (the texels under the places of its triangles, the share of the surface each stands for)}."""
    tree, out = glb.json, {}
    view = tree['bufferViews'][tree['images'][0]['bufferView']]
    picture = np.asarray(Image.open(io.BytesIO(bytes(glb.bin[view['byteOffset']:view['byteOffset'] + view['byteLength']]))).convert('RGB')).astype(int)
    for mesh in tree['meshes']:
        for q in mesh['primitives']:
            t = glb.array(q['indices']).reshape(-1, 3).astype(int)
            p, uv = (glb.array(q['attributes'][k])[t].astype(float) for k in ('POSITION', 'TEXCOORD_0'))
            x, y = np.moveaxis((uv[:, None] * PLACES[None, ..., None]).sum(2), -1, 0) * [[[picture.shape[1]]], [[picture.shape[0]]]]
            area = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1)
            out[mesh['name'], tree['materials'][q['material']]['name']] = picture[y.astype(int), x.astype(int)].reshape(-1, 3), np.repeat(area, len(PLACES))
    return out


def middle(colours, area):
    """The median of each channel over the surface."""
    order = np.argsort(colours, axis=0)
    run = np.cumsum(area[order], axis=0)
    return np.array([colours[order[(run[:, c] >= run[-1, c] / 2).argmax(), c], c] for c in range(3)])


class Colours(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.seen = drawn(Glb(PATH))

    def test_nothing_is_drawn_black(self):
        self.assertEqual(len(self.seen), 8)
        for key, (colours, _) in self.seen.items():
            with self.subTest(key):
                self.assertGreater(colours.max(1).min(), BLACK)

    def test_each_garment_has_the_colour_of_its_card(self):
        for key, role in (('koszula', 'top'), ('spodnie', 'bottom'), ('buty', 'skora_buta'), ('fartuch', 'fartuch')):
            with open(os.path.join(HERE, '..', 'garments', key + '.json'), encoding='utf-8') as fh:
                told = json.load(fh)['kolory'][role]
            want = np.array([int(told[i:i + 2], 16) for i in (1, 3, 5)])
            got, = (middle(*v) for (mesh, _), v in self.seen.items() if mesh.endswith('_' + key))
            with self.subTest(key, got=got.tolist(), want=want.tolist()):
                share = got / want
                self.assertGreater(share.min(), SHADED)
                self.assertLess(share.max(), 1.01)
                self.assertLess(np.ptp(share), HUE)

    def test_the_skin_is_lighter_than_the_shirt(self):
        face, shirt = (next(middle(*v).mean() for (mesh, m), v in self.seen.items() if mesh.startswith(k) and end in m) for k, end in (('Face', 'SKIN'), ('Ubranie_10', 'Tops')))
        self.assertGreater(face, shirt + 60)


if __name__ == '__main__':
    if len(sys.argv) > 1 and os.path.exists(sys.argv[1]):
        PATH = sys.argv.pop(1)
    unittest.main()
