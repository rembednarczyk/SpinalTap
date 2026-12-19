"""Unit tests of the view cube's measures, SVG split and PNG writer (ADR-0132 E1), without Blender.

    python3 -I tools/blender/characters/test/test_metrics.py     (vitest: tools/blender/test/characters.test.ts)
"""
import os
import struct
import sys
import unittest
import zlib

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import metrics  # noqa: E402
import pngio  # noqa: E402
import svgviews  # noqa: E402


def square(r0, c0, n=10, size=64):
    m = np.zeros((size, size), bool)
    m[r0:r0 + n, c0:c0 + n] = True
    return m


class Measures(unittest.TestCase):
    def test_iou_of_known_overlaps(self):
        a = square(10, 10)
        self.assertEqual(metrics.compare_view(a, a, 2.0)['iou_pct'], 100.0)
        self.assertEqual(metrics.compare_view(a, square(10, 11), 2.0)['iou_pct'], round(100 * 90 / 110, 2))
        self.assertEqual(metrics.compare_view(a, square(40, 40), 2.0)['iou_pct'], 0.0)

    def test_contour_distance_is_in_millimetres(self):
        a, b = np.zeros((16, 16), bool), np.zeros((16, 16), bool)
        a[0, 0], b[3, 4] = True, True  # one pixel each, 5 px apart
        v = metrics.compare_view(a, b, 2.0)
        self.assertEqual((v['contour_ref_mm'], v['contour_model_mm'], v['contour_mm'], v['contour_max_mm']),
                         (10.0, 10.0, 10.0, 10.0))
        half = metrics.compare_view(a, b, 1.0)  # the same masks at twice the resolution: half the millimetres
        self.assertEqual(half['contour_mm'], 5.0)

    def test_edges_are_the_inner_contour(self):
        e = metrics.edges(square(0, 0, 4, 8))
        self.assertEqual(int(e.sum()), 12)  # a 4 x 4 square has 12 border pixels; the image border counts as outside
        self.assertFalse(e[1:3, 1:3].any())

    def test_pass_needs_both_bounds(self):
        a = square(10, 10)
        self.assertTrue(metrics.compare_view(a, a, 2.0)['pass'])
        self.assertFalse(metrics.compare_view(a, square(10, 11), 2.0)['pass'])  # IoU 81.82 %
        self.assertFalse(metrics.compare_view(a, np.zeros_like(a), 2.0)['pass'])  # nothing rendered

    def test_box_in_millimetres_of_the_frame(self):
        self.assertEqual(metrics.box_mm(square(2, 3, 4), 2.0), [6.0, 4.0, 14.0, 12.0])
        self.assertIsNone(metrics.box_mm(np.zeros((4, 4), bool), 2.0))

    def test_report_and_sheet_of_six_views(self):
        refs = {v: square(10, 10, size=1024) for v in metrics.ORDER}
        gots = dict(refs, top=square(10, 12, size=1024))
        r = metrics.compare(refs, gots, 1.953125)
        self.assertFalse(r['pass'])
        self.assertEqual(r['min_iou_pct'], r['views']['top']['iou_pct'])
        self.assertEqual(metrics.sheet(refs, gots).shape, (1024, 1536, 3))


class Svg(unittest.TestCase):
    def doc(self, *groups):
        return '<svg xmlns="http://www.w3.org/2000/svg">' + ''.join(groups) + '</svg>'

    def group(self, v, extra=''):
        return f'<g id="{v}"{extra}><rect id="skin" x="1" y="2" width="3" height="4"/></g>'

    def test_six_groups_become_six_frames_without_the_layout_translate(self):
        views = svgviews.split(self.doc(*(self.group(v, ' transform="translate(2000, 0)"') for v in metrics.ORDER)))
        self.assertEqual(list(views), list(metrics.ORDER))
        self.assertIn('viewBox="0 0 2000 2000"', views['front'])
        self.assertIn('<rect id="skin"', views['front'])
        self.assertNotIn('translate', views['front'])

    def test_rejects_a_missing_view_and_a_foreign_transform(self):
        with self.assertRaisesRegex(ValueError, 'bottom'):
            svgviews.split(self.doc(*(self.group(v) for v in metrics.ORDER[:5])))
        bad = [self.group(v, ' transform="scale(2)"' if v == 'top' else '') for v in metrics.ORDER]
        with self.assertRaisesRegex(ValueError, 'top'):
            svgviews.split(self.doc(*bad))


class Png(unittest.TestCase):
    def test_round_trip_and_same_bytes(self):
        a = (np.arange(5 * 7 * 4) % 251).astype(np.uint8).reshape(5, 7, 4)
        data = pngio.png_bytes(a)
        self.assertEqual(data, pngio.png_bytes(a.copy()))
        w, h = struct.unpack('>II', data[16:24])
        n = struct.unpack('>I', data[33:37])[0]
        raw = np.frombuffer(zlib.decompress(data[41:41 + n]), np.uint8).reshape(h, 1 + w * 4)
        self.assertEqual((w, h), (7, 5))
        self.assertTrue((raw[:, 0] == 0).all())
        self.assertTrue((raw[:, 1:].reshape(5, 7, 4) == a).all())


if __name__ == '__main__':
    unittest.main()
