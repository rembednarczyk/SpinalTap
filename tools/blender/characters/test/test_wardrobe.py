"""The four garments of Seki's dress, each whole (ADR-0132 E14b): every measure of their cut, from both sides, on the game's own figure.

The drawn parts and the body are read from the game's file, each garment is sewn from them again, with few rounds of moving off the skin.
Run: python3 -I tools/blender/characters/test/test_wardrobe.py [Shirt|Trousers|Boots|Jacket|Sewing]
"""
import contextlib
import io
import os
import sys
import unittest

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.join(HERE, '..', '..')
sys.path[:0] = [os.path.join(HERE, '..', 'seki'), os.path.join(HERE, '..'), os.path.join(TOOLS, 'garments')]

import glb  # noqa: E402
import neckline  # noqa: E402
import sewing  # noqa: E402
import wardrobe  # noqa: E402
import wholebody  # noqa: E402
import zones  # noqa: E402
from model import BODY, Figure, Part, normals, pieces  # noqa: E402

sys.path.append(HERE)
from test_sewing import Sewing  # noqa: E402, F401  (the work on a plain pipe, run from here too)

FILE = os.path.join(wholebody.MODELS, 'seki.vrm')
RUNS = {'Shoes_01': (0, 1352), 'Accessory_02': (1352, 1128), 'Accessory_01': (2480, 950)}  # as `wardrobe.counted` finds them in the build


def game():
    """The game's figure as `wardrobe.made` takes it: its drawn parts, the body and the body's net."""
    figure, g = Figure(FILE), glb.Glb(FILE)
    tree = g.json

    def parts(mesh):
        for q in next(m for m in tree['meshes'] if m['name'] == mesh)['primitives']:
            rows = [g.array(q['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')]
            rows = [r.astype(int if k == 3 else float) for k, r in enumerate(rows)]
            m = tree['materials'][q['material']]['name']
            yield m, Part(*rows, g.array(q['indices']).reshape(-1, 3).astype(int), Image.open(io.BytesIO(g.image(q['material']))).convert('RGBA'), m)
    drawn = dict(parts(BODY))
    named = lambda key: next(q for m, q in drawn.items() if key in m)
    figure.parts = {'gora': named('Tops'), 'dol': named('Bottoms'), f'reszta {BODY}': named('Eye_Mech')}
    figure.unseen = [q for _m, q in parts('Cialo.baked')]
    bare, layer = figure.unseen
    whole = np.concatenate([bare.p, layer.p])
    own, at = sewing.welded(whole)
    both = lambda k: np.concatenate([getattr(bare, k), getattr(layer, k)])[at]
    figure.plain = whole[at], both('j'), both('w'), own[np.concatenate([bare.t, layer.t + len(bare.p)])]
    return figure


def in_file(mesh):
    """The points of a mesh the game's file has."""
    g = glb.Glb(FILE)
    return np.concatenate([g.array(q['attributes']['POSITION']) for m in g.json['meshes'] if m['name'] == mesh for q in m['primitives']])


def sewn(*names, rounds=4):
    """Those garments of the game's figure, and the whole figure."""
    figure = game()
    real = {k: getattr(wardrobe, k) for k in ('shirt', 'legwear', 'boots', 'coat', 'ROUNDS')}
    stands = {'bluzka': 'shirt', 'spodnie': 'legwear', 'buty': 'boots', 'kurtka': 'coat'}
    try:
        wardrobe.ROUNDS = rounds
        for name, key in stands.items():
            if name not in names:
                dummy = figure.unseen[0]
                setattr(wardrobe, key, lambda *_a, key=key: (lambda q: q if key == 'shirt' else [q])(Part(dummy.p, dummy.n, dummy.uv, dummy.j, dummy.w, dummy.t[:3], dummy.image, 'x').compact()))
        with contextlib.redirect_stdout(io.StringIO()):
            wardrobe.made(figure, RUNS)
    finally:
        for k, v in real.items():
            setattr(wardrobe, k, v)
    return figure


SEAMS, EDGES = .0018, .0024


def garment(figure, name):
    return [q for q in figure.unseen if q.extras.get('czesc') == name]


def skin(figure):
    bare, layer = figure.unseen[-2:]
    return np.concatenate([bare.p, layer.p]), np.concatenate([bare.t, layer.t + len(bare.p)])


def split_up(q):
    """The cloth, and what is laid on it as rows of (a part, its width along it)."""
    kind = pieces(q)
    size = np.bincount(kind)
    cloth = wardrobe.piece(q, kind == size.argmax())
    out = []
    for k in np.flatnonzero(size <= 144):
        r = wardrobe.piece(q, kind == k)
        half = len(r.p) // 2
        if len(r.p) % 2:
            continue
        wide = np.linalg.norm(r.p[:half] - r.p[half:], axis=1)
        if wide.max() < .009:
            out.append((r, wide))
    return cloth, out


def colour(q):
    a = np.asarray(q.image.convert('RGB')).astype(float)
    return a[int(q.uv[0, 1] * a.shape[0]), int(q.uv[0, 0] * a.shape[1])]


def section(p, t, at, axis=1):
    return wholebody.slice_at(p[:, [0, 1, 2] if axis == 1 else [1, 0, 2]], t, at)


def reach(p, t, y, middle, turns):
    """How far from a middle a net goes at one height, farthest and nearest, by turn; None where no place of it lies that way."""
    c = section(p, t, y)
    c = c[c[:, 0] > 0] - middle if middle[0] else c - middle  # round a leg, the right one only
    c = c[np.linalg.norm(c, axis=1) < .16]
    a, r = np.arctan2(*c.T), np.linalg.norm(c, axis=1)
    near = np.abs((a[:, None] - turns + np.pi) % (2 * np.pi) - np.pi) < .07
    some = near.any(0)
    return np.where(some, np.where(near, r[:, None], -1).max(0), np.nan), np.where(some, np.where(near, r[:, None], 9).min(0), np.nan)


def leg(p, t, y):
    c = section(p, t, y)
    c = c[(c[:, 0] > 0) & (c[:, 0] < .2)]
    return (c.min(0) + c.max(0)) / 2


class Worn(unittest.TestCase):
    """What holds for each of the four."""
    def whole(self, name, number, many):
        got = garment(self.figure, name)
        self.assertEqual(len(got), many)
        for q in got:
            self.assertEqual((q.extras['kolejnosc'], q.mesh, q.two), (number, f'{name.capitalize()}.baked', True))
            first = 0
            for start, size in sorted(q.extras['strefy'].values()):
                self.assertEqual(start, first)
                first += size
            self.assertEqual(first, len(q.t))
            self.assertEqual(zones.runs(zones.of(q.p[q.t].mean(1))), q.extras['strefy'])  # each run holds the triangles of its zone
            np.testing.assert_allclose(q.w.sum(1), 1, atol=1e-6)
        cloth = split_up(got[0])[0]
        self.assertEqual(len(sewing.rims(sewing.welded(cloth.p)[0][cloth.t])) == 0, name == 'kurtka')  # only the jacket is lined all over

    def within(self, value, low, high, what=''):
        self.assertTrue(low <= value <= high, f'{what!s} {value:.5f} not in {low}..{high}')


class Shirt(Worn):
    @classmethod
    def setUpClass(cls):
        cls.figure = sewn('bluzka')
        cls.cloth, cls.lines = split_up(garment(cls.figure, 'bluzka')[0])
        cls.skin = skin(cls.figure)

    def test_is_whole(self):
        self.whole('bluzka', 10, 1)

    def test_ends(self):
        x, y, z = self.cloth.p[np.abs(self.cloth.p[:, 0]) < .17].T
        side = ((np.arctan2(x, z) + np.pi) * 12 / np.pi).astype(int) % 24
        low = np.array([y[side == k].min() for k in range(24)])
        self.within(np.median(low), .8915, .8925, 'all round')
        # One point of it may be pushed down off the hip: how far hangs on where the body's net has its points, and the game's file has the layer's borders in it.
        self.within(low.min(), .8900, .8925, 'lowest')
        self.within(in_file('Bluzka.baked')[:, 1].min(), .8905, .8925, 'in the file')
        for end in (self.cloth.p[:, 0].max(), -self.cloth.p[:, 0].min()):
            self.within(end, .2610, .2630)

    def test_neck_is_an_arc(self):
        for x, front, back in ((.001, 1.2895, 1.2745), (.0075, 1.2897, 1.2748), (.0225, 1.2904, 1.2762), (.030, 1.2910, 1.2772), (.045, 1.2935, 1.2818), (.060, 1.2970, 1.2900)):
            for side in (1, -1):
                c = section(self.cloth.p, self.cloth.t, side * x, 0)
                self.within(c[c[:, 1] < -.03, 0].max() - front, -.0012, .0022, f'front {x}')
                self.within(c[c[:, 1] > .03, 0].max() - back, -.0012, .0012, f'back {x}')

    def test_edge_three_millimetres_thick(self):
        c = section(self.cloth.p, self.cloth.t, .895)
        out = c[np.abs(c[:, 1]) < .006]
        out = out[out[:, 0] > 0][:, 0]
        self.within(np.ptp(out), .0024, .0042)

    def test_seams_and_edges(self):
        at = lambda axis, place, wide: [1 for q, w in self.lines if abs(q.p[:, axis].mean() - place) < .0022 and abs(w.max() - wide) < 1e-4 and len(q.t) > 40]
        for s in (-1, 1):
            self.assertEqual((len(at(0, s * .158, .0028)), len(at(0, s * .248, .0028)), len(at(0, s * .2608, .0024))), (1, 1, 1))
        self.assertEqual((len(at(1, .908, .0028)), len(at(1, .8932, .0024))), (1, 1))
        for q, _w in self.lines:
            if len(q.t) > 40:
                np.testing.assert_allclose(colour(q), wardrobe.INK, atol=8)
                self.assertLess(colour(q).max(), 95)

    def test_band_round_the_neck(self):
        edge, seam = sorted((q for q, _w in self.lines if len(q.t) > 40 and q.p[:, 1].mean() > 1.28), key=lambda q: -q.p[:, 1].mean())
        d = cKDTree(edge.p).query(seam.p)[0]
        self.within(np.median(d), .0070, .0092)  # 11 mm from the edge, less half of both lines

    def test_folds(self):
        light = [(q, w) for q, w in self.lines if len(q.t) == 22 and colour(q).min() > 110]
        dark = [(q, w) for q, w in self.lines if len(q.t) == 22 and colour(q).max() < 100]
        self.assertEqual((len(light), len(dark)), (10, 10))
        own = sewing.colour_of(self.cloth)
        for q, w in light:
            np.testing.assert_allclose(colour(q), own * .8, atol=7)
            over = min(dark, key=lambda d: np.linalg.norm(d[0].p.mean(0) - q.p.mean(0)))
            self.within(over[1].max() / w.max(), .47, .53)
            lift = [np.abs(sewing.nearest(v.p, self.cloth.p, self.cloth.t, 40)[0]).mean() for v in (q, over[0])]
            self.assertGreater(lift[1] - lift[0], .0002)  # the dark middle lies on the fold, not in it
        want = sorted((x, y, w) for x, y, w in ((.0890, .9975, .0052), (.0835, .9575, .0062), (.0900, .9275, .0042), (.0835, .9575, .0062), (.0900, .9275, .0042)) for _ in range(2))
        got = sorted((abs(q.p[:, 0].min() + q.p[:, 0].max()) / 2, (q.p[:, 1].min() + q.p[:, 1].max()) / 2, w.max()) for q, w in light)
        for a, b in zip(sorted(got, key=lambda v: (round(v[1], 2), v[0])), sorted(want, key=lambda v: (round(v[1], 2), v[0]))):
            self.assertTrue((np.abs(np.subtract(a, b)) < (.003, .003, .0004)).all(), (a, b))

    def test_hangs_between_skin_and_jacket(self):
        figure = game()
        top, (p, t) = figure.parts['gora'], self.skin
        kind = pieces(top)
        jacket = wardrobe.piece(top, kind == np.bincount(kind).argmax())
        n, c = normals(p, t), self.cloth.p
        d, k, _ = sewing.nearest(c, p, t, 40)
        inner = (normals(self.cloth.p, self.cloth.t) * n[t[k, 0]]).sum(1) < 0
        c, d = c[~inner], d[~inner]
        x, y = np.abs(c[:, 0]), c[:, 1]
        far = sewing.nearest(c, jacket.p, jacket.t, 40)[0]
        trunk, sleeve, chest = (y > 1.0) & (y < 1.15) & (x < .13), (x > .19) & (x < .25), (y > 1.0) & (y < 1.2)
        self.within(np.percentile(d[chest], 2), .0028, .0042, 'skin')
        self.within(np.median(d[sleeve]), .0066, .0090, 'sleeve')
        self.within(np.median(far[trunk]), -.0013, .0006, 'jacket')


class Trousers(Worn):
    @classmethod
    def setUpClass(cls):
        cls.figure = sewn('spodnie')
        cls.cloth, cls.lines = split_up(garment(cls.figure, 'spodnie')[0])
        cls.skin = skin(cls.figure)
        cls.turns = np.linspace(-np.pi, np.pi, 24, endpoint=False)

    def gap(self, y):
        """From the skin to the outside of the right leg, its median round the leg, and the cloth's thickness."""
        middle = leg(*self.skin, y)
        (far, near), (bare, _) = (reach(*net, y, middle, self.turns) for net in ((self.cloth.p[self.cloth.p[:, 0] > -9], self.cloth.t), self.skin))
        ok = (far < .11) & (bare < .11)
        return np.nanmedian((far - bare)[ok]), np.nanmedian((far - near)[ok])

    def test_is_whole(self):
        self.whole('spodnie', 20, 2)

    def test_ends(self):
        self.within(self.cloth.p[:, 1].max(), .9645, .9660)
        self.within(self.cloth.p[:, 1].min(), .1512, .1528)

    def test_waist_keeps_its_distance(self):
        middle = np.zeros(2)
        far = [reach(self.cloth.p, self.cloth.t, .955, middle, self.turns)[0], reach(*self.skin, .955, middle, self.turns)[0]]
        self.within(np.nanmedian(far[0] - far[1]), .0068, .0100)

    def test_hem(self):
        out, thick = self.gap(.156)
        self.within(out, .0055, .0078, 'from the skin')
        self.within(thick, .0025, .0036, 'thick')

    def test_leg_narrows_over_five_centimetres(self):
        for y, low, high in ((.222, .0110, .0165), (.210, .0165, .0210), (.200, .0115, .0145), (.190, .0088, .0110), (.172, .0058, .0080)):
            self.within(self.gap(y)[0], low, high, y)

    def test_folds_over_the_hem(self):
        c = wardrobe.creased
        for at, out, where in ((.208, .0050, .5), (.193, .0045, 2.7), (.181, .0030, 4.7)):
            y = np.linspace(at - .004, at + .018, 221)
            only = lambda a: np.array([next(wardrobe_fold(v, a, row) for row in wardrobe.CREASES if row[2] == where) for v in y])
            self.within(only(where).max(), out * .98, out * 1.02, 'high')
            self.within(y[only(where).argmax()] - at, .0065, .0075, 'aslant')
            self.within(only(where + np.pi).max() / out, 0, .11, 'gone behind')
        self.assertGreater(c(.215, .5), .0049)

    def test_lines(self):
        rows = {name: [q for q, w in self.lines if abs(w.max() - wide) < 2e-4 and len(q.t) in many] for name, wide, many in
                (('edge', EDGES, (80, 144)), ('seam', SEAMS, (80, 144)), ('fold', .0036, (26,)))}
        places = lambda name: sorted(round((q.p[:, 1].min() + q.p[:, 1].max()) / 2, 3) for q in rows[name])
        np.testing.assert_allclose(places('edge'), [.153, .153, .964], atol=.0012)
        np.testing.assert_allclose(places('seam'), [.166, .166, .937], atol=.0012)
        self.assertEqual(len(rows['fold']), 6)
        for q in rows['fold']:
            self.assertLess(colour(q).mean(), sewing.colour_of(self.cloth).mean() * .75)
            row = min(wardrobe.CREASES, key=lambda r: abs(r[0] - q.p[:, 1].mean()))
            self.within(q.p[:, 1].max() - row[0], .0005, .0025, 'under its fold')
            middle = leg(*self.skin, row[0])
            side = np.sign(q.p[:, 0].mean())
            turn = np.arctan2(q.p[:, 0] - side * middle[0], q.p[:, 2] - middle[1])
            off = np.abs((turn - row[2] * side + np.pi) % (2 * np.pi) - np.pi)
            self.within(off.max(), .75, 1.25, 'as far round')

    def test_fork_lies_under_the_body(self):
        up = lambda p, t, z: .6 + wholebody.kneepads.hit(np.array([1e-4, .6, z]), np.array([0, 1., 0]), p, t)
        for z in (-.06, -.02, .02, .05):
            self.within(up(*self.skin, z) - up(self.cloth.p, self.cloth.t, z), .002, .025, z)

    def test_fork_only_comes_down(self):
        for x, y, z in ((.002, .78, -.06), (.044, .78, -.06), (.002, .741, -.06), (.002, .78, -.041)):
            np.testing.assert_allclose(wardrobe.fork(np.array([(x, y, z), (-x, y, z)])), [[0, 1, 0]] * 2, atol=.01)
        for x, y, z in ((.060, .78, -.06), (.002, .72, -.06), (.002, .78, -.020)):  # half way out of it
            np.testing.assert_allclose(wardrobe.fork(np.array([(x, y, z), (-x, y, z)])), [[.5, 1, .5]] * 2, atol=.01)
        for x, y, z in ((.076, .78, -.06), (.002, .699, -.06), (.002, .78, .001)):
            np.testing.assert_allclose(wardrobe.fork(np.array([(x, y, z), (-x, y, z)])), 1, atol=.01)
        real, moved = wardrobe.over, []

        def seen(part, *rest):
            was = part.p.copy()
            real(part, *rest)
            moved.append(part.p[(k := wardrobe.fork(was)[:, 0] < .02)] - was[k])
        wardrobe.over = seen
        try:
            sewn('spodnie', rounds=10)  # in eight, on the rounder seat of E14a2, it has hardly gone anywhere yet
        finally:
            wardrobe.over = real
        self.assertEqual([len(q) > 100 for q in moved], [True])
        self.assertLess(np.hypot(moved[0][:, 0], moved[0][:, 2]).max(), .004)  # 17 mm where it may go every way
        self.assertGreater(np.abs(moved[0][:, 1]).max(), .008)

    def test_pocket_moves_out_with_the_cloth(self):
        cloth = game().parts['dol']
        kind = pieces(cloth)
        was = wardrobe.piece(cloth, kind != np.bincount(kind).argmax())
        mine = garment(self.figure, 'spodnie')[0]
        kind = pieces(mine)
        now = [q for q in (wardrobe.piece(mine, kind == k) for k in np.unique(kind)) if len(q.t) == len(was.t) and len(q.p) == len(was.p)]
        self.assertEqual(len(now), 1)
        moved = np.linalg.norm(now[0].p - was.p, axis=1)
        self.within(moved.max(), .0065, .0100)  # the work clothes lie near the leg now, so the whole trousers stand further out of them
        self.within(np.median(moved), .0012, .0025)

    def test_pads_move_out_with_the_cloth(self):
        first, many = RUNS['Accessory_02']
        was = wardrobe.piece(game().parts[f'reszta {BODY}'], slice(first, first + many))
        now = garment(self.figure, 'spodnie')[1]
        moved = cKDTree(was.p).query(now.p)[0]
        self.within(moved.max(), .0030, .0090)
        self.assertLess(np.median(moved), .001)


def wardrobe_fold(y, turn, row):
    """One fold alone."""
    real = wardrobe.CREASES
    try:
        wardrobe.CREASES = [row]
        return wardrobe.creased(y, turn)
    finally:
        wardrobe.CREASES = real


class Boots(Worn):
    @classmethod
    def setUpClass(cls):
        cls.figure = sewn('buty')
        cls.now = garment(cls.figure, 'buty')[0]
        first, many = RUNS['Shoes_01']
        cls.was = wardrobe.piece(game().parts[f'reszta {BODY}'], slice(first, first + many))
        cls.skin = skin(cls.figure)
        cls.turns = np.linspace(-np.pi, np.pi, 36, endpoint=False)

    def at(self, y, q=None):
        q = q or self.now
        return reach(q.p, q.t, y, leg(*self.skin, .21), self.turns)

    def test_is_whole(self):
        self.whole('buty', 25, 1)

    def test_cuff_clears_the_calf(self):
        room = self.at(.234)[1] - reach(*self.skin, .234, leg(*self.skin, .21), self.turns)[0]
        self.within(np.nanmin(room), .0022, .0045)

    def test_cuff_is_a_straight_band(self):
        top, foot, before = self.at(.234)[0], self.at(.184)[0], self.at(.234, self.was)[0]
        moved = top - before > .008
        self.assertGreater(moved.sum(), 8)
        lean = (top - foot)[moved]
        self.assertLess(np.nanmax(lean), .0100)
        self.within(np.nanmedian(lean), .0040, .0080)

    def test_shaft_opens_with_it(self):
        more = {y: np.nanmax(self.at(y)[0] - self.at(y, self.was)[0]) for y in (.168, .150, .130, .098)}
        self.within(more[.168], .0045, .0065)
        self.within(more[.150], .0036, .0056)
        self.within(more[.130], .0012, .0032)
        self.assertLess(more[.098], .0006)
        step = self.at(.184)[0] - self.at(.168)[0]
        self.assertLess(np.nanmax(step), .0075)

    def test_cuff_and_shaft_have_an_edge_and_an_inside(self):
        kind = pieces(self.now)
        rims = sorted((round(float(q.p[:, 1].max()), 2), len(sewing.rims(sewing.welded(q.p)[0][q.t])) > 0) for q in (wardrobe.piece(self.now, kind == k) for k in np.unique(kind)))
        self.assertEqual([y for y, _ in rims], [.03, .03, .18, .18, .24, .24])
        far, near = self.at(.236)
        self.within(np.nanmedian(far - near), .0020, .0034)

    def test_inside_is_five_centimetres_deep(self):
        thick = lambda y: np.nanmedian(np.subtract(*self.at(y)))
        self.within(thick(.192), .0020, .0034, 'the cuff')   # its edge is at .238
        self.within(thick(.130), .0010, .0018, 'the shaft')  # and the shaft's at .178
        self.assertLess(thick(.118), .0004)

    def test_sole_has_no_inside(self):
        many = lambda q: sorted((round(float(q.p[q.t[k == i], 1].max()), 2), int((k == i).sum())) for k in [pieces(q)] for i in np.unique(k))
        was, now = many(self.was), many(self.now)
        self.assertEqual(now[:2], was[:2])
        self.assertEqual([y for y, _ in was], [.03, .03, .18, .18, .24, .24])
        for (_, before), (_, after) in zip(was[2:], now[2:]):
            self.assertGreater(after, before * 1.5)


class Jacket(Worn):
    @classmethod
    def setUpClass(cls):
        cls.figure = sewn('kurtka')
        cls.now = garment(cls.figure, 'kurtka')[0]
        cls.cloth, cls.lines = split_up(cls.now)
        cls.top = game().parts['gora']

    def test_is_whole(self):
        self.whole('kurtka', 40, 2)

    def test_without_the_shirt_and_the_second_sleeves(self):
        kind = pieces(self.top)
        main = np.bincount(kind).argmax()
        gone = [*neckline.shirt_of(self.top, kind), *wardrobe.doubled(self.top, kind, main)]
        self.assertEqual(len(gone), 3)
        tree = cKDTree(self.now.p)
        for k in np.unique(kind):
            far = np.median(tree.query(wardrobe.piece(self.top, kind == k).p)[0])
            (self.assertGreater if k in gone else self.assertLess)(far, .0006, k)

    def test_line_on_the_hem(self):
        line = [q for q, w in self.lines if abs(w.max() - EDGES) < 1e-4]
        self.assertEqual(len(line), 1)
        turned = self.top.p[(np.abs(self.top.p[:, 1] - .9336) < .0008), 1]
        self.assertGreater(len(turned), 10)
        self.within(line[0].p[:, 1].mean(), .9346, .9364)
        self.assertLess(colour(line[0]).max(), 80)

    def test_belt_stays_a_layer_of_its_own(self):
        marks = garment(self.figure, 'kurtka')[1]
        kind = pieces(marks)
        self.assertEqual(sorted(round(float(marks.p[marks.t[kind == k], 1].max()), 2) for k in np.unique(kind)), [1.19, 1.23])  # the sign and the tape; the belt's highest place is .94
        self.assertEqual(len(marks.t), 226)

    def test_turned_in_edge_goes_up_behind_the_hem(self):
        kind = pieces(self.top)
        was = wardrobe.piece(self.top, kind == np.bincount(kind).argmax())
        own, at = sewing.welded(was.p)
        edge = was.p[at][np.unique(sewing.rims(own[was.t]))]
        edge = edge[(edge[:, 1] < 1) & (np.abs(edge[:, 0]) > .08)]  # the small of the back comes nearer too
        self.assertGreater(len(edge), 10)
        far, k = cKDTree(self.cloth.p[:, [0, 2]]).query(edge[:, [0, 2]])
        self.assertLess(far.max(), 1e-4)
        self.within(np.median(self.cloth.p[k, 1] - edge[:, 1]), .0022, .0038)

    def test_hem_lies_closer_over_the_small_of_the_back(self):
        kind = pieces(self.top)
        was = wardrobe.piece(self.top, kind == np.bincount(kind).argmax())
        back = lambda q, x, y: .3 - wholebody.kneepads.hit(np.array([x + 1e-4, y, .3]), np.array([0, 0, -1.]), q.p, q.t)
        for x, y, low, high in ((0, .950, .0060, .0092), (0, .992, -.0005, .0022), (.085, .950, -.0006, .0010)):
            self.within(back(was, x, y) - back(self.cloth, x, y), low, high, (x, y))


if __name__ == '__main__':
    unittest.main()
