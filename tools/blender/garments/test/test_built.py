"""Tests of a build of Mori as `garmentbuild.py --cale` ends it (ADR-0132 E4): what it refuses to write and the picture on his boots; numpy, scipy, Pillow.

    [SEKI_GLOWA=<a head `head.py --hair A` has written>] python3 -I tools/blender/garments/test/test_built.py

Two builds in this process, without the apron, whose chains take half a minute; some eight seconds with SEKI_GLOWA. The rest of the figure: `test_whole.py`.
"""
import contextlib
import io
import json
import os
import sys
import tempfile
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'characters')]
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import atlas  # noqa: E402
import garmentbuild  # noqa: E402
import gcard  # noqa: E402
from glb import Glb  # noqa: E402
from panels import places, rims  # noqa: E402
from test_whole import head_in, order  # noqa: E402

INSIDE = np.array([(a, b, 1 - a - b) for a in np.linspace(.02, .96, 24) for b in np.linspace(.02, .96, 24) if a + b < .98])  # shares of the places looked at in a triangle


class Built(unittest.TestCase):
    """A build through `garmentbuild.main` in this process."""

    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        cls.path, cls.head = os.path.join(folder.name, 'mori.vrm'), head_in(folder.name)
        real = atlas.cloth

        def cloth(*given):
            cls.laid = given
            return real(*given)
        with mock.patch.object(atlas, 'cloth', cloth):
            cls.code, cls.printed = cls.build(cls.path)

    @classmethod
    def build(cls, out):
        """(what the command ends with, what it prints)."""
        a, card, elements, faults = garmentbuild.asked(order(out, cls.head, 'koszula,buty,spodnie')[3:])
        assert not faults, faults
        with contextlib.redirect_stdout(io.StringIO()) as printed:
            return garmentbuild.main(a, card, elements), printed.getvalue()

    def test_a_figure_with_too_many_triangles_or_a_loose_point_is_not_written(self):
        self.assertEqual(self.code, 0, self.printed)
        out = self.path[:-4] + '-odmowa.vrm'
        loose = lambda blob, glb, p, n, uv, bones, w, t: real(blob, glb, p, n, uv, bones, w * 1.01, t)
        real = garmentbuild.skin_arrays
        with open(self.path[:-4] + '.json', encoding='utf-8') as fh:
            most = json.load(fh)['trojkaty']['razem'] - 1
        with mock.patch.object(garmentbuild, 'WHOLE', {'razem': most}), mock.patch.object(garmentbuild, 'skin_arrays', loose):
            code, printed = self.build(out)
        self.assertEqual(code, 1)
        self.assertIn(f'{most + 1} trójkątów, limit {most}', printed)
        self.assertIn('Body: suma wag', printed)
        self.assertFalse(os.path.exists(out))

    def boots(self):
        """(the figure's picture, {an element's id: (its points' UVs, its triangles)}) of the boots as the file has them."""
        glb = Glb(self.path)
        tree = glb.json
        prim = next(m for m in tree['meshes'] if m['name'] == 'Ubranie_15_buty')['primitives']
        self.assertEqual(len(prim), 1)
        q = prim[0]
        texture = tree['materials'][q['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
        view = tree['bufferViews'][tree['images'][tree['textures'][texture]['extensions']['EXT_texture_webp']['source']]['bufferView']]
        picture = np.array(Image.open(io.BytesIO(bytes(glb.bin[view['byteOffset']:view['byteOffset'] + view['byteLength']]))).convert('RGB')).astype(int)
        uv, t = glb.array(q['attributes']['TEXCOORD_0']).astype(float), glb.array(q['indices']).reshape(-1, 3).astype(int)
        ends = np.cumsum([0] + [n for _, n in q['extras']['elementy']])
        return picture, {name: (uv, t[a:b]) for (name, _), a, b in zip(q['extras']['elementy'], ends, ends[1:])}

    def test_each_part_of_a_boot_is_drawn_in_its_own_colour_of_the_card(self):
        picture, parts = self.boots()
        colours, elements = gcard.read('garments')['buty']['kolory'], gcard.read('elements')
        self.assertEqual(set(parts), {f'{k}_{s}' for k in ('podeszwa', 'przyszwa', 'cholewka', 'gumka') for s in 'LR'})
        for name, (uv, t) in parts.items():
            x, y = (np.einsum('sk,tkd->tsd', INSIDE, uv[t]).reshape(-1, 2) * atlas.SIZE).astype(int).T
            seen = picture[y, x]
            want = [int(colours[elements[name[:-2]]['rola']][k:k + 2], 16) for k in (1, 3, 5)]
            with self.subTest(name):
                self.assertEqual(seen[seen.sum(1).argmax()].tolist(), want)  # nothing on a boot is lighter than its own colour, away from seams and shadows

    def test_the_leather_is_stitched_along_its_edges_and_over_the_toe(self):
        who, sewn, stitches = self.laid
        boots = [(g, made) for g, made in sewn if g['klucz'] == 'buty']
        plain, stitched = (atlas.cloth(who, boots, s)[0].astype(int) for s in ({}, stitches))
        elements = boots[0][1]
        self.assertEqual(len(elements), 8)
        for name, e in elements.items():
            x, y = (np.einsum('sk,tkd->tsd', INSIDE, e.uv[e.t]).reshape(-1, 2) * atlas.SIZE).astype(int).T
            deep = np.einsum('sk,tk->ts', INSIDE, e.edge[e.t].reshape(-1, 3)).ravel()
            less = plain[y - atlas.TOP, x, 0] - stitched[y - atlas.TOP, x, 0]
            leather = name.startswith(('przyszwa', 'cholewka'))
            with self.subTest(name):
                self.assertEqual(less.max() > 10, leather)
                if leather:
                    self.assertAlmostEqual(np.median(deep[less > 10]), .003, delta=.0005)
            if name.startswith('przyszwa'):
                at = places(e.p)  # the picture's charts cut the leather, so a place may have several points
                inside = np.setdiff1d(at[e.t], rims(at[e.t]))
                self.assertEqual(len(np.intersect1d(at[e.edge.reshape(-1) < .0001], inside)), 11)  # the toe cap's seam between its two ends, six columns to each side of the tip


if __name__ == '__main__':
    unittest.main()
