"""The one picture of a whole figure (ADR-0132 E6): how the clothes are laid out and painted, the drawing thrown on them, the numbers of the file. Points of our own;
numpy, scipy, Pillow, a second or so.

    python3 -I tools/blender/garments/test/test_atlas.py

What a whole build makes of it: `test_whole.py`, `test_built.py`; what the engine reads: `packages/engine/test/whole-figure-look.test.ts`.
"""
import io
import os
import sys
import types
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'characters')]
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import atlas  # noqa: E402
import drawing  # noqa: E402
import gcard  # noqa: E402
import whole  # noqa: E402
from glb import Glb  # noqa: E402
from headmesh import grid  # noqa: E402
from panels import Element  # noqa: E402

AT = {'Foot': (.10, .08, 0), 'LowerLeg': (.10, .5, 0), 'UpperLeg': (.09, .95, 0), 'UpperArm': (.20, 1.45, 0), 'LowerArm': (.45, 1.45, 0)}
WHO = types.SimpleNamespace(s=types.SimpleNamespace(at={k: np.array(v) for k, v in AT.items()}), belt=1.0)


def sheet(name, wide, high, rows=11, cols=11, at=(0, 1.2, -.1), role='top'):
    """A flat piece of cloth that looks ahead; `edge`: metres from its left side."""
    x, y = np.meshgrid(np.linspace(-wide / 2, wide / 2, cols), np.linspace(high / 2, -high / 2, rows))
    p = np.column_stack([x.ravel(), y.ravel(), 0 * x.ravel()]) + at
    t = grid(rows, cols)
    out = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])[:, 2]
    t = np.where((out > 0)[:, None], t[:, ::-1], t)
    return Element(name, role, p, np.tile([0, 0, -1.0], (len(p), 1)), np.ones((len(p), 1)), t, p[:, 0] - at[0] + wide / 2)


def garment(name='koszula', lines=(), **colours):
    return {'klucz': name, 'kolory': {'top': '#64c832', **colours}, 'rysunek': lines}


def texel(rows, e, x, y):
    """The colour of the picture's rows from `TOP` down at the place (x, y) of a sheet, by its corners' UVs."""
    p, uv = e.p[:, :2], e.uv * atlas.SIZE
    a = np.linalg.lstsq(np.column_stack([p, np.ones(len(p))]), uv, rcond=None)[0]
    u, v = np.array([x, y, 1]) @ a
    return rows[int(v) - atlas.TOP, int(u)].astype(int)


class Charts(unittest.TestCase):
    def flap(self, tris, tilt):
        """A floor and at its edge a flap of `tris` triangles, turned up by `tilt` degrees to look aside."""
        floor = np.array([[x, 0, z] for z in range(4) for x in range(5)], float)
        ft = np.array([[r * 5 + c, (r + 1) * 5 + c, r * 5 + c + 1] for r in range(3) for c in range(4)] + [[r * 5 + c + 1, (r + 1) * 5 + c, (r + 1) * 5 + c + 1] for r in range(3) for c in range(4)])
        a = np.radians(tilt)
        up = np.array([[x, np.sin(a), 3 + np.cos(a)] for x in range(5)], float)
        n = len(floor)
        t = [k for c in range(4) for k in ([15 + c, n + c, 15 + c + 1], [15 + c + 1, n + c, n + c + 1])][:tris]
        return np.concatenate([floor, up]), np.concatenate([ft, t]), len(ft)

    def test_a_triangle_lies_on_the_side_it_is_seen_from_and_a_splinter_goes_to_its_neighbour(self):
        for tris, own in ((6, 1), (5, 0)):  # `SMALL` is six
            p, t, floor = self.flap(tris, 50)
            side, part = atlas.sided(p, t)
            with self.subTest(tris=tris):
                self.assertEqual(set(side[:floor]), {4})
                self.assertEqual(set(side[floor:]), {0 if own else 4})
                self.assertEqual(part.max(), own)
        p, t, floor = self.flap(5, 82)  # too steep for the floor's chart: .14 of it would be left
        self.assertEqual(atlas.sided(p, t)[1].max(), 1)
        p, t, floor = self.flap(5, 81)
        self.assertEqual(atlas.sided(p, t)[1].max(), 0)

    def test_charts_split_the_points_and_keep_metres(self):
        p, t, floor = self.flap(8, 90)
        e = Element('x', 'top', p / 10, 0 * p, np.ones((len(p), 1)), t)
        chart, flat = atlas.charted(e)
        self.assertEqual(len(e.p), len(p) + 5)  # the edge of the two is in both
        for v in (e.n, e.w, e.edge, e.shade, e.point, flat, chart):
            self.assertEqual(len(v), len(e.p))
        np.testing.assert_array_equal(e.p, p[e.point] / 10)
        for a, b in ((0, 1), (1, 2)):
            np.testing.assert_allclose(np.linalg.norm(flat[e.t[:, a]] - flat[e.t[:, b]], axis=1), np.linalg.norm(e.p[e.t[:, a]] - e.p[e.t[:, b]], axis=1), atol=1e-12)

    def test_a_slanted_chart_is_turned_when_that_saves_a_fifth_of_its_box(self):
        c, s = np.cos(np.radians(5)), np.sin(np.radians(5))
        for wide, turned in ((0.443, False), (0.371, True)):
            save = wide / ((c + wide * s) * (s + wide * c))
            self.assertEqual(save < .8, turned)
            self.assertLess(abs(save - .8), .02)
            q = np.array([[0, 0], [1, 0], [1, wide], [0, wide]], float) @ np.array([[c, s], [-s, c]])
            with self.subTest(wide=wide):
                self.assertAlmostEqual(np.prod(np.ptp(atlas.straight(q), axis=0)), wide if turned else wide / save, 6)

    def test_boxes_fill_a_room_to_its_last_texel_and_no_further(self):
        boxes = np.array([[6, 4], [4, 4], [10, 3]])
        self.assertEqual(atlas.packed(boxes, 10, 7).tolist(), [[0, 0], [6, 0], [0, 4]])
        self.assertIsNone(atlas.packed(boxes, 10, 6))
        self.assertIsNone(atlas.packed(boxes, 9, 99))
        self.assertEqual(atlas.packed(np.array([[4, 4], [4, 4]]), 10, 6, (6, 2)).tolist(), [[0, 0], [4, 2]])
        self.assertIsNone(atlas.packed(np.array([[4, 4], [4, 4]]), 10, 5, (6, 2)))

    def test_the_charts_lie_as_fine_as_the_room_lets_them_with_room_between(self):
        square = np.array([[0, 0], [.5, 0], [.5, .5], [0, .5]])
        chart, room = np.zeros(4, int), (10, 20, 512, 512)
        k, (px,) = atlas.laid([(chart, square, 1)], room)
        self.assertTrue(1009 < k <= 1010, k)  # 505 texels, one for the rounding and three on both sides
        np.testing.assert_allclose(px.min(0), [13.5, 23.5])
        self.assertLessEqual(px.max(), 20 + 512 - 3)
        k2, (px,) = atlas.laid([(chart, square, 2)], room)
        self.assertAlmostEqual(k2, k / 2, delta=1)
        self.assertAlmostEqual(np.ptp(px[:, 0]), k / 2, delta=1)
        _, (px,) = atlas.laid([(chart, square * [.5, 1], 1)], room)
        self.assertGreater(np.ptp(px[:, 0]), 1.9 * np.ptp(px[:, 1]))  # a tall one lies down
        _, both = atlas.laid([(chart, square, 1), (chart, square, 1)], (0, 0, 700, 400))
        gap = max(both[1].min(0)[0] - both[0].max(0)[0], both[0].min(0)[0] - both[1].max(0)[0])
        self.assertGreaterEqual(gap, 2 * atlas.GAP)


class Paint(unittest.TestCase):
    BASE = np.array([100, 200, 50])

    def setUp(self):  # half the picture's side: a quarter of the time
        small = mock.patch.multiple(atlas, SIZE=1024, TOP=512)
        small.start()
        self.addCleanup(small.stop)

    def paint(self, *made, lines=(), stitch=None, name='koszula'):
        rows, k = atlas.cloth(WHO, [(garment(name, lines), dict(enumerate(made)))], {'top': stitch})
        return rows, k

    def test_the_cloth_has_its_colour_a_dark_seam_and_a_line_of_stitches(self):
        both = [sheet(name, .2, .2) for name in ('przod', 'kolnierz')]
        rows, _ = self.paint(*both, stitch=10)
        for e in both:
            at = lambda deep: texel(rows, e, -.1 + deep, 1.2) / self.BASE
            with self.subTest(e.name):
                np.testing.assert_allclose(at(.1), 1, atol=.01)
                np.testing.assert_allclose(at(.0005), .62, atol=.03)  # the seam: whole to .8 mm, gone by 2.4
                np.testing.assert_allclose(at(.0030), 1, atol=.03)
                np.testing.assert_allclose(at(.010), .70, atol=.03)  # the stitches, 1.2 mm of thread
                np.testing.assert_allclose(at(.0118), 1, atol=.03)
                np.testing.assert_allclose(at(.0082), 1, atol=.03)
        lone = sheet('kolnierz', .4, .4)
        rows, _ = self.paint(lone, sheet('przod', 1.6, .6), stitch=10)
        dark = [(texel(rows, lone, -.2 + d, 1.2) / self.BASE).mean() < .85 for d in np.arange(.007, .013, .0001)]
        self.assertTrue(.0015 < sum(dark) * .0001 < .0042, sum(dark))  # laid coarser, the thread is still two texels wide

    def test_a_collar_lies_nearly_twice_as_fine_and_a_sole_coarser(self):
        cuts = {'kolnierz': 1.95, 'szelka_L': 1.95, 'gumka_R': 1.3, 'podeszwa_L': .6}
        plain, *others = [sheet(name, .4, .4) for name in ('przod', *cuts)]
        _, k = self.paint(plain, *others)
        texels = lambda e: np.ptp(e.uv[:, 1]) * atlas.SIZE / .4
        self.assertAlmostEqual(texels(plain), k, delta=1)
        for e in others:
            with self.subTest(e.name):
                self.assertAlmostEqual(texels(e) / texels(plain), cuts[e.name], 1)

    def test_the_shadow_of_a_higher_piece(self):
        asked = ('przod', 1, .6), ('przod', .5, .8), ('gumka_L', .11, 1), ('gumka_L', 1, .6), ('gumka_L', .05, 1), ('gumka_L', .4, .870)
        made = [sheet(name, .4, .4) for name, _, _ in asked]
        for e, (_, shade, _) in zip(made, asked):
            e.shade[:] = shade
        rows, _ = self.paint(*made)
        for e, (name, shade, want) in zip(made, asked):
            with self.subTest(name=name, shade=shade):
                np.testing.assert_allclose(texel(rows, e, 0, 1.2) / self.BASE, want, atol=.01)

    def test_the_pockets_shadow_on_the_apron_fades_over_six_centimetres_whatever_the_net(self):
        e, lid = sheet('przod', .5, .4), sheet('kieszen', .2, .1, 3, 3, (0, 1.2, -.102))
        e.edge[:], lid.edge[:] = 1, 1
        e.shade[:] = 1  # the points' own is not asked
        rows, _ = self.paint(e, lid, name='fartuch')
        got = [1 - texel(rows, e, .1 + far, 1.2)[1] / 200 for far in (.004, .02, .033, .045, .059, .064)]
        whole_ = .4 * .315
        for deep, share in zip(got, (1, .83, .5, .19, 0, 0)):
            self.assertAlmostEqual(deep / whole_, share, delta=.09)
        self.assertAlmostEqual(atlas.beside(np.array([[.1, 1.2, -.102]]), 'kieszen', .315, .06, g := garment(), [(g, lid)])[0], .315, 2)

    def test_the_colours_run_eight_texels_out_of_a_chart(self):
        a, on = np.zeros((1, 40, 3)), np.zeros((1, 40), bool)
        on[0, :2] = True
        a[0, 0], a[0, 1] = 100, 200
        out = atlas.spread(a, on)[0, :, 0]
        self.assertEqual(out[:12].tolist(), [100] + [200] * 9 + [150] * 2)

    def test_the_skins_islands_come_over_texel_for_texel(self):
        rng = np.random.default_rng(3)
        picture = rng.integers(0, 255, (1024, 1024, 3), np.uint8)
        box = lambda x, y, w, h: np.array([[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) / 1024
        uv = np.concatenate([box(10, 10, 40, 60), box(100, 10, 40, 60), box(143, 20, 20, 20), box(300, 200, 400, 100), box(200, 400, 96, 20), box(200, 500, 97, 20)])
        t = np.concatenate([np.array([[0, 1, 2], [1, 3, 2]]) + 4 * i for i in range(6)])
        rooms, px = atlas.islands(uv, t, picture)
        self.assertEqual([r for r, _ in rooms], [atlas.SKIN, atlas.WIDE])
        inside = lambda q, room: ((q >= room[:2]) & (q <= np.add(room[:2], room[2:]))).all()
        for i, room in enumerate((atlas.SKIN, atlas.SKIN, atlas.SKIN, atlas.WIDE, atlas.SKIN, atlas.WIDE)):  # across and wider than a hundred with its rim: into the wide room
            own = px[4 * i:4 * i + 4]
            with self.subTest(i):
                self.assertTrue(inside(own, room))
                im = dict(rooms)[room]
                (x, y), (u, v) = (own[0] - room[:2]).round().astype(int), (uv[4 * i] * 1024).round().astype(int)
                np.testing.assert_array_equal(im[y:y + 20, x:x + 20], picture[v:v + 20, u:u + 20])
        np.testing.assert_allclose(px[8] - px[4], (uv[8] - uv[4]) * 1024)  # boxes that touch, with two texels round each, go together
        self.assertFalse(np.allclose(px[4] - px[0], (uv[4] - uv[0]) * 1024))
        with self.assertRaises(ValueError):
            atlas.islands(box(0, 0, 500, 600), t[:2], picture)

    def test_the_picture_loses_nothing(self):
        a = np.random.default_rng(1).integers(0, 255, (30, 50, 3), np.uint8)
        np.testing.assert_array_equal(np.asarray(Image.open(io.BytesIO(atlas.webp(a)))), a)


class Lines(unittest.TestCase):
    """The drawing on a flat sheet 60 cm wide and high, half a metre from the middle of the view up."""

    def views(self, *lines, extra=()):
        return drawing.Views(WHO, garment(lines=lines), [sheet('x', .6, .6), *extra])

    def across(self, line, *mm, level=4.0, turned=(0, 0, -1.0), z=-.1):
        y = drawing.scale_of(WHO)([[0, level]])[0, 1]
        return self.views(line).detail(np.array([[v / 1000, y, z] for v in mm]), np.tile(turned, (len(mm), 1)))

    def test_the_drawings_places_follow_the_body(self):
        place = drawing.scale_of(WHO)
        got = place([[0, 0], [1, 1], [-1, 2], [.5, 3], [1, 4], [2, 5], [-1, 6], [3, 5], [.5, 2.5]])
        want = [[0, .08], [-.1, .5], [.09, .95], [-.1, 1.0], [-.2, 1.365], [-.45, 1.45], [.2, 1.55], [-.7, 1.45], [-.045, .975]]
        np.testing.assert_allclose(got, want, atol=1e-9)

    def test_the_cards_draw_lines_the_views_know(self):
        lines = [x for g in gcard.read('garments').values() for x in g.get('rysunek', ())]
        self.assertGreater(len(lines), 25)
        for x in lines:
            self.assertIn(x['widok'], drawing.VIEWS)
            self.assertIn(x['rodzaj'], (*drawing.KINDS, 'nit'))

    def test_a_smooth_line_has_a_point_every_four_millimetres_through_its_own(self):
        q = np.array([[0, 0], [.1, .05], [.2, 0]])
        way = drawing.dense(q)
        self.assertTrue(.0035 < np.linalg.norm(np.diff(way, axis=0), axis=1).max() < .0045)
        self.assertLess(max(np.linalg.norm(way - k, axis=1).min() for k in q), .003)
        self.assertLess(np.abs(np.diff(np.unwrap(np.arctan2(*np.diff(way, axis=0).T[::-1])))).max(), .15)

    def test_each_kind_has_its_core_and_its_lit_edge(self):
        for kind, mid, lit, off in (('szew', .66, 1.10, 1.6), ('panel', .70, 1.12, 1.6), ('kant', 1.16, .92, 2.6), ('zagniecenie', .80, 1.13, 5.0)):
            line = {'widok': 'przod', 'rodzaj': kind, 'punkty': [[0, 3.2], [0, 4.0], [0, 4.8]]}
            core, one, two, far = self.across(line, 0, off, -off, 9.5)
            with self.subTest(kind):
                self.assertAlmostEqual(core, mid, 2)
                self.assertEqual(sorted([round(one, 2), round(two, 2)]), sorted([lit, 1.0]))
                self.assertEqual(far, 1)
        stitched = self.across({'widok': 'przod', 'rodzaj': 'szew', 'punkty': [[0, 3.2], [0, 4.8]]}, *np.arange(-5, 5.1, .5))
        self.assertIn(.80, stitched.round(2))

    def test_a_line_is_as_strong_and_as_wide_as_the_card_says_within_the_limits(self):
        line = {'widok': 'przod', 'rodzaj': 'panel', 'punkty': [[0, 3.2], [0, 4.8]]}
        for more, x, want in (({'sila': .5}, 0, .85), ({'sila': 1.3}, 0, .61), ({'sila': 2}, 0, .6), ({}, 1.3, 1.12), ({'szer': 2}, 1.5, .70)):
            with self.subTest(more):
                got = self.across({**line, **more}, x, -x)
                self.assertAlmostEqual(got[np.abs(got - want).argmin()], want, 2)
        self.assertAlmostEqual(self.across({**line, 'rodzaj': 'kant', 'sila': 2.4}, 0)[0], 1.384, 2)
        self.assertAlmostEqual(self.across({**line, 'rodzaj': 'kant', 'sila': 4}, 0)[0], 1.4, 6)

    def test_a_fold_thins_to_its_ends_and_a_rivet_is_a_dark_ring_round_a_light(self):
        fold = {'widok': 'przod', 'rodzaj': 'zagniecenie', 'punkty': [[0, 3.2], [0, 4.0], [0, 4.8]]}
        self.assertLess(self.across(fold, 3)[0], .9)
        self.assertGreaterEqual(self.across(fold, 3, level=3.25)[0], .99)
        rivet = {'widok': 'przod', 'rodzaj': 'nit', 'punkty': [[0, 4]]}
        np.testing.assert_allclose(self.across(rivet, 0, 2, 2.9, 4), [1.35, 1.35, .62, 1], atol=.001)

    def test_a_line_for_both_sides_is_drawn_twice(self):
        line = {'widok': 'przod', 'rodzaj': 'panel', 'punkty': [[.5, 3.4], [.5, 4.6]]}
        x = 100
        np.testing.assert_allclose(self.across(line, -x, x), [.7, 1], atol=.001)
        np.testing.assert_allclose(self.across({**line, 'oba': True}, -x, x), [.7, .7], atol=.001)

    def test_a_view_counts_by_the_fourth_power_of_how_straight_it_sees_the_cloth(self):
        line = {'widok': 'przod', 'rodzaj': 'panel', 'punkty': [[0, 3.2], [0, 4.8]]}
        for turn, want in ((0, .7), (30, (.7 * .5625 + .0625) / .625), (45, .85), (60, (.7 * .0625 + .5625) / .625), (180, 1)):
            a = np.radians(turn)
            with self.subTest(turn):
                self.assertAlmostEqual(self.across(line, 0, turned=(np.sin(a), 0, -np.cos(a)))[0], want, 3)

    def test_what_stands_eight_millimetres_behind_the_front_is_not_drawn_on(self):
        line = {'widok': 'przod', 'rodzaj': 'panel', 'punkty': [[0, 3.2], [0, 4.8]]}
        for behind, want in ((.007, .7), (.009, 1)):
            with self.subTest(behind):
                self.assertAlmostEqual(self.across(line, 0, z=-.1 + behind)[0], want, 2)


class Numbers(unittest.TestCase):
    """The file's compact numbers."""

    def out(self):
        tree = {'bufferViews': [], 'accessors': []}
        return whole.Out(tree, bytearray()), tree

    def mesh(self, w=((1.0, 0, 0, 0),) * 3):
        p = np.array([[0, 0, 0], [1.0, 0, 0], [0, 1.0, 0]])
        return {'p': p, 'n': np.tile([0, 0, 2.0], (3, 1)), 'uv': p[:, :2], 'j': np.zeros((3, 4)), 'w': np.array(w), 't': np.array([[0, 1, 2]])}

    def test_weights_in_bytes_add_up(self):
        w = np.random.default_rng(2).random((500, 4)) ** 3
        w[0] = 1 / 3, 1 / 3, 1 / 3, 0
        w /= w.sum(1, keepdims=True)
        got = whole.bytes_of(w)
        self.assertEqual(got.dtype, np.uint8)
        self.assertEqual(set(got.sum(1).tolist()), {255})
        self.assertLess(np.abs(got / 255 - w).max(), 2.6 / 255)

    def test_a_point_that_is_not_whole_is_told(self):
        for sum_, wrong in ((1.00009, False), (1.00012, True), (.99991, False), (.99988, True)):
            out, _ = self.out()
            out.primitive('Body', self.mesh(((sum_, 0, 0, 0),) + ((1.0, 0, 0, 0),) * 2), 0)
            with self.subTest(sum_):
                self.assertEqual([x.split(':')[0] for x in out.wrong], ['Body'] * wrong)

    def test_a_primitive_reads_back_as_it_was(self):
        out, tree = self.out()
        m = {**self.mesh(), 'moves': [np.array([[0, 0, 1.9e-6], [0, 2.1e-6, 0], [.5, 0, 0]]), np.zeros((3, 3))]}
        q = out.primitive('Face', m, 3)
        glb = Glb.__new__(Glb)
        glb.json, glb.bin = tree, bytes(out.blob)
        at = q['attributes']
        np.testing.assert_allclose(glb.array(at['POSITION']), m['p'])
        np.testing.assert_allclose(glb.array(at['NORMAL']), [[0, 0, 1]] * 3)
        np.testing.assert_allclose(glb.array(at['TEXCOORD_0']), m['uv'])  # shares, though sixteen bits lie in the file
        np.testing.assert_allclose(glb.array(at['WEIGHTS_0']).sum(1), 1)
        moved = [glb.array(x['POSITION']) for x in q['targets']]
        np.testing.assert_allclose(moved[0], [[0, 0, 0], [0, 2.1e-6, 0], [.5, 0, 0]], atol=1e-12)  # two thousandths of a millimetre are written, less is not
        self.assertFalse(moved[1].any())
        self.assertEqual(tree['accessors'][q['targets'][0]['POSITION']]['sparse']['count'], 2)
        self.assertEqual((tree['accessors'][at['POSITION']]['min'], tree['accessors'][at['POSITION']]['max']), ([0, 0, 0], [1, 1, 0]))
        self.assertEqual(q['material'], 3)

    def test_the_light_on_a_lens_is_two_slips_of_it(self):
        p = np.array([[0, 0, 0], [1.0, 0, 0], [1, 1, 0], [0, 1, 0]])
        lens = {'p': p, 'n': np.tile([0, 0, 1.0], (4, 1)), 'uv': p[:, :2], 'j': np.zeros((4, 4)), 'w': np.tile([1.0, 0, 0, 0], (4, 1)), 't': np.array([[0, 1, 2], [0, 2, 3]])}
        got = whole.bands(lens, (.5, .25))
        a = got['p'][got['t']]
        area = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])[:, 2] / 2
        self.assertGreater(area.min(), -1e-12)
        self.assertAlmostEqual(area.sum(), .08 + .03, 9)
        s = got['p'] @ [1, .28, 0]
        for v in s:
            self.assertTrue(.45 - 1e-9 < v < .53 + 1e-9 or .58 - 1e-9 < v < .61 + 1e-9, v)
        self.assertEqual(np.unique(got['uv'], axis=0).tolist(), [[.5, .25]])

    def test_what_stands_beside_the_face_stays_still_in_its_expressions(self):
        a = {**self.mesh(), 'moves': [np.ones((3, 3))]}
        got = whole.joined(a, self.mesh())
        self.assertEqual(got['t'].tolist(), [[0, 1, 2], [3, 4, 5]])
        self.assertEqual(got['moves'][0].sum(1).tolist(), [3, 3, 3, 0, 0, 0])

    def test_a_mesh_is_read_without_the_points_nothing_uses(self):
        out, tree = self.out()
        m = {k: np.concatenate([v[:1] + 9, v]) for k, v in self.mesh().items() if k != 't'} | {'t': np.array([[1, 2, 3]]), 'moves': [np.ones((4, 3))]}
        m['w'], m['uv'] = np.tile([1.0, 0, 0, 0], (4, 1)), m['uv'].clip(0, 1)
        q = out.primitive('Face', m, 0)
        glb = Glb.__new__(Glb)
        glb.json, glb.bin = tree, bytes(out.blob)
        got = whole.read(glb.array, q)
        np.testing.assert_allclose(got['p'], self.mesh()['p'])
        self.assertEqual((got['t'].tolist(), got['moves'][0].shape), ([[0, 1, 2]], (3, 3)))


if __name__ == '__main__':
    unittest.main()
