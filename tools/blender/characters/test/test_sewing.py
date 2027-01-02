"""Work on the cloth of Seki's garments (ADR-0132 E14b) on a plain pipe: an inside, a line by an edge, a cut, an even place of the picture.

Run: python3 -I tools/blender/characters/test/test_wardrobe.py Sewing
"""
import os
import sys
import unittest

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'seki'), os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'garments')]

import sewing  # noqa: E402
from model import Part, normals  # noqa: E402


def tube(radius, low, high, step=.004, round_=64):
    at, turn = np.arange(low, high + 1e-9, step), np.linspace(0, 2 * np.pi, round_, endpoint=False)
    p = np.array([(radius * np.sin(a), y, radius * np.cos(a)) for y in at for a in turn])
    i, k = np.meshgrid(np.arange(len(at) - 1), np.arange(round_), indexing='ij')
    a, b = (i * round_ + k).ravel(), (i * round_ + (k + 1) % round_).ravel()
    t = np.concatenate([np.stack([a, b, a + round_], 1), np.stack([b, b + round_, a + round_], 1)])
    n = len(p)
    return Part(p, normals(p, t), np.full((n, 2), .5), np.zeros((n, 4), int), np.tile([1., 0, 0, 0], (n, 1)), t, Image.new('RGBA', (64, 64), (180, 170, 160, 255)), 'rura')


class Sewing(unittest.TestCase):
    """A pipe of cloth, 6 cm wide and 10 long."""
    def setUp(self):
        self.pipe = tube(.06, 0, .10)
        self.r = lambda p: np.linalg.norm(p[:, [0, 2]], axis=1)

    def test_lined_to_a_depth(self):
        q = sewing.lined(self.pipe, np.array([.25, .25]))
        inside = q.p[self.r(q.p) < .0595]
        np.testing.assert_allclose(self.r(inside), .057, atol=.0002)
        self.assertAlmostEqual(inside[inside[:, 1] < .05, 1].max(), .036, delta=.0021)   # 34 mm deep, to the next row
        self.assertAlmostEqual(inside[:, 1].min(), .0008, delta=.0001)                   # its end stands a little behind the edge
        self.assertEqual(self.r(q.p).max(), self.r(self.pipe.p).max())

    def test_inside_faces_in(self):
        for deep in (.034, None):
            q = sewing.lined(self.pipe, np.array([.25, .25]), deep=deep)
            way = np.cross(q.p[q.t[:, 1]] - q.p[q.t[:, 0]], q.p[q.t[:, 2]] - q.p[q.t[:, 0]])
            out = (way * q.p[q.t].mean(1) * [1, 0, 1]).sum(1)
            inside, outside = (self.r(q.p)[q.t] < .0595).all(1), (self.r(q.p)[q.t] > .0599).all(1)
            self.assertGreater(inside.sum(), 1000)
            self.assertTrue((out[inside] < 0).all() and (out[outside] > 0).all())
            self.assertTrue(((way * q.n[q.t[:, 0]]).sum(1) > 0).all())  # the light falls on the side the triangle shows
            t = sewing.welded(q.p)[0][q.t]
            along = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
            self.assertEqual(len(np.unique(along, axis=0)), len(along))  # one cloth: no two triangles go the same way along an edge

    def test_lined_all_over_thins_away_from_the_edge(self):
        q = sewing.lined(self.pipe, np.array([.25, .25]), deep=None)
        inside = lambda y: self.r(q.p[(np.abs(q.p[:, 1] - y) < .001) & (self.r(q.p) < .0595)]).mean()
        for y, want in ((.0008, .0570), (.012, .0579), (.048, .0588)):
            self.assertAlmostEqual(inside(y), want, delta=.0002)
        self.assertEqual(len(sewing.rims(sewing.welded(q.p)[0][q.t])), 0)

    def test_line_beside_an_edge(self):
        own, at = sewing.welded(self.pipe.p)
        rows = sewing.loops(sewing.rims(own[self.pipe.t]))
        self.assertEqual(sorted(len(r) for r in rows), [64, 64])
        for row in rows:
            low = self.pipe.p[at][row][:, 1].mean() < .05
            line = sewing.along_edge(self.pipe, row, .011)
            self.assertEqual(len(line), 64)
            np.testing.assert_allclose(line[:, 1], .011 if low else .089, atol=1e-4)
            band = sewing.ribbon(self.pipe, line, .0024, np.array([.1, .1]))
            np.testing.assert_allclose(np.linalg.norm(band.p[:64] - band.p[64:], axis=1), .0024, atol=1e-6)
            np.testing.assert_allclose(self.r(band.p), .0608, atol=.0002)
            out = np.cross(band.p[band.t[:, 1]] - band.p[band.t[:, 0]], band.p[band.t[:, 2]] - band.p[band.t[:, 0]])
            self.assertTrue(((out * band.p[band.t[:, 0]] * [1, 0, 1]).sum(1) > 0).all())

    def test_cut_keeps_the_side_the_line_asks_for(self):
        q = sewing.clipped(self.pipe, lambda p: p[:, 1] - .0311)
        self.assertAlmostEqual(q.p[:, 1].min(), .0311, 4)
        self.assertAlmostEqual(q.p[:, 1].max(), .10, 6)

    def test_plain_place_is_even_all_round(self):
        a = np.zeros((64, 64, 3), np.uint8)
        a[2:12, 2:12], a[30:60, 30:60] = (100, 100, 100), (104, 104, 104)   # the nearer colour has too small a place
        self.pipe.image = Image.fromarray(a)
        u, v = sewing.plain(self.pipe, np.array([100., 100, 100])) * 64
        self.assertTrue(38 < u < 52 and 38 < v < 52, (u, v))
        with self.assertRaises(ValueError):
            sewing.plain(self.pipe, np.array([255., 255, 0]))
