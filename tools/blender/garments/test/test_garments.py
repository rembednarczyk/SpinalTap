"""Tests of the garments sewn on the cast's bodies, read back from the files (ADR-0132 E3e); numpy, scipy, Pillow, Node; 10 to 25 min.

    python3 -I tools/blender/garments/test/test_garments.py [Corner|Sewn|Poses]

Each figure is built uncut and cut, one of them also as one mesh; `Poses` asks the game's standing, walking, running, sitting and crouching.
"""
import copy
import json
import os
import subprocess
import sys
import tempfile
import unittest
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
CHARACTERS = os.path.join(HERE, '..', '..', 'characters')
sys.path[:0] = [os.path.join(HERE, '..'), CHARACTERS, os.path.join(CHARACTERS, 'test')]
import numpy as np  # noqa: E402

import garmentcheck as gc  # noqa: E402
import gcard  # noqa: E402
import panels  # noqa: E402
from bodies import in_clips  # noqa: E402

CAST = 'kaito nobu oyaji tetsu sachiko tlum-tega tlum-wysoka ume'.split()
ORDER_CM = .9  # a lower layer ahead of a higher one, seen: measured .42, the upper arm in a crouch
PATCH_CM2 = 4.0  # of a lower layer or element seen in front of the cloth over it, from eight sides: measured 3.42, the forearm at a cuff's rim; the trousers
# before the apron 1.26; with the thighs' own weights, as the sheet had at first, 66
SKIRT_CM2, INSIDE_CM2 = {('spodnie', 'fartuch'): 1.0, ('fartuch.brzeg', 'fartuch'): .4}, 2.0  # the trousers and the hem's inner side before the apron's sheet, wherever
# they lay at rest, and the sheet inside the trousers: measured .09, .09 and 0; with a sheet that ran off the raised thigh 79 and 110, with a hem along the normals at rest .9
LOOKED = {'stanie': 10, 'chod': 2, 'siad': 3, 'kucanie': 3}  # every which frame of a clip the patches are looked for in; of the run every one
HOLE_PX = 60  # of a picture 220 x 330, in which the figure takes some 20 000: down a cuff or a trouser leg; measured 40
NEAR = {'dekolt': (('J_Bip_C_Neck', 0, .16), (10, 35, 60), 120), 'mankiet': (('J_Bip_L_LowerArm', 0, .14), (-20, 0, 25), 230)}
# where one looks into a shirt from near, at rest: the picture's middle, the heights and the most pixels; measured 82 and 210 (nobu: the shoulder,
# 25 cm down the sleeve, whose lining shows instead; the rest under 70), with a third of the margin 243 and 1361
SEAM_CM = .001
LINING_CM2, LINING_HALF = 3.7, 2.4  # the trousers' inner side seen in a gap at their fork in a crouch: of any figure, and of half of them
SKIRT_CM = 3.8  # how far an apron's skirt hangs off the thighs at rest, half of its points: measured 2.8, with three times the room in the canvas card 5.4
PLACED = {'kieszen': .985, 'listwa': .985, 'guziki': .9, 'klamra': .9, 'przod': .985}  # the least share of its own outline an element is seen in before
# the cloth meant to lie under it: measured .993, .997, .908, .963 and .991, the apron's sheet; with its waist strap 2 cm before it .982, with the shoulder straps .975
BELT, ROUND = .85, range(0, 360, 45)  # the same of the belt from every side: measured .909 to .986, with the shirt 4 mm before it instead of 7 behind .753, 6 mm before it .28
STRAPS, AHEAD = {'szelka_L': .895, 'szelka_R': .81, 'troczek': .975}, (0, 45, 315)  # the same of the apron's straps, their front half from the front: measured .947, .869 and .994, 3 mm deeper .865, .783 and .959;
# aslant one looks at a strap past the shirt's chest and pocket
CUFF, ACROSS = .9, (0, 180)  # the same of each cuff, across the arm from the front and from behind: measured .977 to .994, 6 mm deeper .831, with its whole band 3 mm under the sleeve .02
COLLAR_CM = (-.5, 1.5)  # how deep and how far off the shirt a collar's lower rim is: measured -.30 to 1.21
OFF_CM = {'koszula.kieszen': 1.3, 'koszula.listwa': 1.4, 'koszula.guziki': .6, 'koszula.mankiet_L': 1.1, 'koszula.mankiet_R': 1.1, 'spodnie.pasek': 1.4, 'spodnie.klamra': 2.0,
          'fartuch.kieszen': 1.3, 'fartuch.szelka_L': 2.5, 'fartuch.szelka_R': 2.5, 'fartuch.troczek': 3.6, 'fartuch.klamra': 1.3}
# the most a point of an element stands off the cloth under it: measured .99, 1.09, .41, .8, .8, 1.02, 1.56; 1.11, 1.59, 1.97, 3.04, .89; the shoulder straps over their whole length,
# before `apron.HOLLOW` 3.80 and 4.96
TAUT_CM = .95  # and the least half of a shoulder strap's points do over the back's hollow, which it bridges pulled tight: measured 1.17 and 1.30, with half of `apron.HOLLOW` .77 and .79
WAVE_MM = 3.3, 2.6  # how far a plain collar's lower edge bends at the back: of any figure and of half of them, measured 2.8 and 1.8; with each point set over the shirt by itself 5.0 and 3.7
LEVEL_CM = 2.0  # how far the apron's hem goes up and down in one who stands upright: measured 1.4, taught without that step 2.8
CORNER = .003  # metres the distance drawn near a corner differs from the true one at most
SEWN = 6  # the least pairs of points a seam between two elements of a card has: measured 7, the front and a sleeve; a sleeve set off by 2 mm has none
CLOTHED, HANDS, NAMED = 9500, 2126, 20000  # ADR-0132, "Wartości"
FRAMES = {'stanie': 6, 'chod': 16, 'bieg': 3, 'siad': 2, 'kucanie': 3}  # the frame of each clip the cut is looked at in


def order(name, out, *options, garments='koszula,spodnie'):
    return [sys.executable, '-I', os.path.join(HERE, '..', 'garmentbuild.py'), '--card', os.path.join(CHARACTERS, 'chars', name, 'karta.json'), '--ubrania', garments, '--out', out, *options]


def run(command):
    done = subprocess.run(command, capture_output=True, text=True)
    if done.returncode:
        raise AssertionError(done.stdout + done.stderr)


def set_off(body, layer, names, metres, below=9.0, straight=False):
    """The figure with some elements of a layer put `metres` off their own surface, or `straight` to the front or to the back, and nothing else."""
    out, part = copy.copy(body), body.t[(body.layer == layer) & np.isin(body.piece, names)]
    own = np.unique(part[body.p[part][..., 1].min(1) < below])
    out.p = body.p.copy()
    out.p[own] += metres * (np.array([0, 0, np.sign(body.p[own, 2].mean())]) if straight else body.n[own])
    return out


class Built(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.folder.cleanup)
        tmp = cls.folder.name
        cls.cut, cls.whole = ({n: os.path.join(tmp, n + end) for n in CAST + ['mori']} for end in ('.vrm', '-cale.vrm'))
        cls.again, cls.one, cls.still = (os.path.join(tmp, n) for n in ('drugi.vrm', 'jeden.vrm', 'nieruchomy.vrm'))
        head = os.path.join(tmp, 'glowa.vrm')
        run([sys.executable, '-I', os.path.join(CHARACTERS, 'head.py'), '--card', os.path.join(CHARACTERS, 'chars', 'mori', 'karta.json'), '--out', head])
        mori = dict(garments='koszula,spodnie,fartuch')
        jobs = [order(n, cls.cut[n]) for n in CAST] + [order(n, cls.whole[n], '--bez-wyciec') for n in CAST]
        jobs += [order('mori', out, '--baza', head, *more, **mori) for out, more in ((cls.cut['mori'], ()), (cls.whole['mori'], ('--bez-wyciec',)), (cls.one, ('--polaczone',)), (cls.still, ('--plachta', 'stala')), (cls.again, ()))]
        with ProcessPoolExecutor(3) as pool:
            list(pool.map(run, jobs))


class Corner(unittest.TestCase):
    def test_the_stitches_of_two_edges_meet_in_a_corner_without_steps(self):
        """In the big triangles by a corner of 10 cm of cloth the distance drawn is the distance from the nearer edge, also along the corner's fold."""
        x, y = (g.ravel() for g in np.meshgrid([0, .012, .05, .1], [0, .025, .06, .1]))
        p = np.column_stack([x, y, 0 * x])
        cell = np.array([i * 4 + j for i in range(3) for j in range(3)])[:, None]
        for name, ways in (('along', [(0, 1, 5), (0, 5, 4)]), ('across', [(0, 1, 4), (1, 5, 4)])):
            t = np.concatenate([cell + way for way in ways])
            e = panels.cut_out('kawalek', 'top', p, np.tile([0, 0, 1.0], (16, 1)), np.eye(16), t, np.ones(len(t), bool))
            share = np.array([(i, j, 9 - i - j) for i in range(10) for j in range(10 - i)]) / 9
            spots, drawn = (np.einsum('sk,tk...->ts...', share, v[e.t]).reshape(-1, *v.shape[1:]) for v in (e.p, e.edge))
            x, y = spots[:, 0], spots[:, 1]
            with self.subTest(name):
                self.assertLess(np.abs(drawn - np.minimum(x, y))[np.hypot(x, y) < .028].max(), CORNER)


class Sewn(Built):
    def test_two_processes_write_the_same_bytes(self):
        with open(self.cut['mori'], 'rb') as a, open(self.again, 'rb') as b:
            self.assertEqual(a.read(), b.read())

    def test_both_sides_of_a_seam_have_one_place_one_normal_and_one_set_of_weights(self):
        for name, path in self.whole.items():
            body = gc.Ubrany(path)
            pairs = gc.seams(body)
            whole = np.zeros((len(body.p), len(body.names)))
            np.add.at(whole, (np.arange(len(whole))[:, None], body.j), body.w)
            a, b = pairs.T
            with self.subTest(name):
                part = dict(zip(body.t.ravel().tolist(), np.repeat(body.piece, 3).tolist()))
                count = Counter(frozenset((part[i], part[j])) for i, j in pairs.tolist())
                for ends in {(j['a'], j['b']) for j in gcard.read('garments')['koszula']['polaczenia'] if j['rodzaj'] == 'szew'}:
                    self.assertGreaterEqual(count[frozenset(ends)], SEWN, ends)
                self.assertLess(np.abs(body.p[a] - body.p[b]).max(), 1e-6)
                self.assertLess(np.abs(body.n[a] - body.n[b]).max(), 1e-5)
                self.assertLess(np.abs(whole[a] - whole[b]).max(), 1e-5)

    def test_weights_sum_to_one_and_normals_are_a_metre_long(self):
        for name, path in self.cut.items():
            body = gc.Ubrany(path)
            cloth = np.unique(body.t[~np.isin(body.layer, (gc.SKIN, gc.SHOES, gc.HEAD))])
            with self.subTest(name):
                self.assertLess(np.abs(body.w[cloth].sum(1) - 1).max(), 1e-5)
                self.assertLess(np.abs(np.linalg.norm(body.n[cloth], axis=1) - 1).max(), 1e-5)
                collar = body.piece == 'kolnierz'
                worn = np.isin(body.layer, ('koszula', 'spodnie', 'fartuch'))
                facing = lambda t: ((np.cross(body.p[t[:, 1]] - body.p[t[:, 0]], body.p[t[:, 2]] - body.p[t[:, 0]]) * body.n[t].mean(1)).sum(1) > 0).mean()
                if name == 'mori':  # the hem turned in under his collar's leaf is lit as the leaf's edge (`tailor.smoothed_leaf`): 105 of the collar's 1160 triangles
                    self.assertGreater(facing(body.t[collar]), .9)
                    worn &= ~collar
                self.assertGreater(facing(body.t[worn]), .993)  # the triangles look the way their normals do: measured .996 to 1; with a cuff's rim turned in .985 to .989

    def test_the_cloth_has_no_burst_place(self):
        for name, path in self.whole.items():
            body = gc.Ubrany(path)
            t = body.t[np.isin(body.layer, ('koszula', 'fartuch'))]
            with self.subTest(name):
                self.assertLess(max(np.linalg.norm(body.p[t[:, i]] - body.p[t[:, i - 1]], axis=1).max() for i in range(3)), .10)  # measured .07; burst at the armpit .29

    def test_the_shirt_keeps_its_room_over_the_skin(self):
        for name, path in self.whole.items():
            body = gc.Ubrany(path)
            _, _, spots, over = next(p for p in gc.Rzad(body).pairs if p[:2] == (gc.SKIN, 'koszula'))
            room = -gc.signed(body.p[spots].mean(1), body.p[over])[0] * 100
            with self.subTest(name):
                self.assertGreater(np.percentile(room, 5), .3)
                self.assertGreater(np.percentile(room, 25), .8)  # measured .85 to .97; with six tenths of `basewear.ROOM` .69 to .78
                self.assertTrue(.7 < np.median(room) < 2.5, np.median(room))

    def test_the_small_elements_lie_on_the_cloth_not_in_it(self):
        for name, path in self.cut.items():
            body = gc.Ubrany(path)
            low, high = (x * 100 for x in gc.collar_off(body))
            print(f"{name:12} brzeg kołnierza {low:.2f}-{high:.2f} cm od koszuli; " + ', '.join(f'{k[0]}.{k[1]} {v:.2f}' for k, v in gc.standing_out(body, PLACED).items()))
            with self.subTest(name, collar=(low, high)):
                self.assertGreater(low, COLLAR_CM[0])
                self.assertLess(high, COLLAR_CM[1])
            for part, share in gc.standing_out(body, PLACED).items():
                with self.subTest(name, part=part):
                    self.assertGreater(share, PLACED[part[1]])

    def test_a_plain_collars_edge_does_not_wave(self):
        waves = {name: gc.wave(gc.Ubrany(self.cut[name])) for name in CAST}
        print('fala brzegu kołnierza, mm: ' + ', '.join(f'{k} {v:.1f}' for k, v in waves.items()))
        self.assertLess(max(waves.values()), WAVE_MM[0])
        self.assertLess(np.median(list(waves.values())), WAVE_MM[1])

    def test_the_aprons_hem_is_level_when_he_stands_upright(self):
        self.assertLess(gc.hem_level(gc.Ubrany(self.cut['mori'])) * 100, LEVEL_CM)

    def test_the_small_elements_do_not_float_before_the_cloth(self):
        for name, path in self.whole.items():
            for part, off in gc.lying_off(gc.Ubrany(path), {k.split('.')[1] for k in OFF_CM}).items():
                with self.subTest(name, part=part):
                    self.assertLess(off * 100, OFF_CM['.'.join(part)])

    def test_the_belt_is_seen_whole_before_the_shirt(self):
        shares = {name: gc.standing_out(gc.Ubrany(path), ('pasek',), ROUND)['spodnie', 'pasek'] for name, path in self.whole.items()}
        print('pasek widoczny we własnym obrysie: ' + ', '.join(f'{k} {v:.3f}' for k, v in shares.items()))
        self.assertGreater(min(shares.values()), BELT)

    def test_the_aprons_straps_are_seen_before_the_shirt(self):
        for (_, strap), share in gc.standing_out(gc.Ubrany(self.whole['mori']), STRAPS, AHEAD, near=True).items():
            with self.subTest(strap):
                self.assertGreater(share, STRAPS[strap])

    def test_the_aprons_straps_run_taut_over_the_backs_hollow(self):
        body = gc.Ubrany(self.whole['mori'])
        order = gc.cloth_rank(body)
        for strap in ('szelka_L', 'szelka_R'):
            own = body.piece == strap
            back = np.unique(body.t[own])
            back = back[(body.p[back, 2] > 0) & (body.p[back, 1] > 1.05) & (body.p[back, 1] < 1.25)]
            with self.subTest(strap):
                self.assertGreater(np.median(gc.over(body, back, body.t[order < order[own][0]])) * 100, TAUT_CM)

    def test_the_cuffs_are_seen_before_the_sleeves(self):
        for name, path in self.whole.items():
            for (_, cuff), share in gc.standing_out(gc.Ubrany(path), ('mankiet_L', 'mankiet_R'), ACROSS).items():
                with self.subTest(name, cuff=cuff):
                    self.assertGreater(share, CUFF)

    def test_the_measures_tell_a_wrong_order_from_a_right_one(self):
        """The other side of the limits: the same figure with an element a few millimetres off, on the last place that is allowed and on one that is not."""
        for name in ('kaito', 'mori'):
            body = gc.Ubrany(self.whole[name])
            top = body.p[body.t[body.piece == 'pasek']][..., 1].max()
            hem = lambda mm: set_off(body, 'koszula', ('przod', 'plecy'), mm / 1000, top)
            for mm, right in ((7, True), (9, False)):  # it lies 7 mm behind the belt
                with self.subTest(name, hem=mm):
                    self.assertEqual(gc.standing_out(hem(mm), ('pasek',), ROUND)['spodnie', 'pasek'] > BELT, right)
            with self.subTest(name, patch='koszula'):
                self.assertGreater(gc.patches(hem(13), None).get(('koszula', 'spodnie.pasek'), (0,))[0], PATCH_CM2)
            for mm, right in ((3, True), (8, False)):
                for (_, cuff), share in gc.standing_out(set_off(body, 'koszula', ('mankiet_L', 'mankiet_R'), -mm / 1000), ('mankiet_L', 'mankiet_R'), ACROSS).items():
                    with self.subTest(name, cuff=cuff, deeper=mm):
                        self.assertEqual(share > CUFF, right)
            for layer, part, deep in (('koszula', 'kieszen', 4), ('koszula', 'listwa', 4), ('koszula', 'guziki', 2.5), ('spodnie', 'klamra', 8)):
                for mm, right in ((1, True), (deep, False)):
                    with self.subTest(name, part=part, mm=mm):
                        self.assertEqual(gc.standing_out(set_off(body, layer, (part,), -mm / 1000, straight=True), (part,))[layer, part] > PLACED[part], right)
        for mm, right in ((3, True), (6, False)):  # the last is mori
            with self.subTest(pocket=mm):
                self.assertEqual(gc.lying_off(set_off(body, 'fartuch', ('kieszen',), mm / 1000), ('kieszen',))['fartuch', 'kieszen'] * 100 < OFF_CM['fartuch.kieszen'], right)
        for mm, right in ((1, True), (3, False)):
            for (_, strap), share in gc.standing_out(set_off(body, 'fartuch', tuple(STRAPS), -mm / 1000), STRAPS, AHEAD, near=True).items():
                with self.subTest(strap=strap, deeper=mm):
                    self.assertEqual(share > STRAPS[strap], right)
        for mm, right in ((3, True), (10, False)):
            for (_, strap), off in gc.lying_off(set_off(body, 'fartuch', ('szelka_L', 'szelka_R'), mm / 1000), ('szelka_L', 'szelka_R')).items():
                with self.subTest(strap=strap, off=mm):
                    self.assertEqual(off * 100 < OFF_CM['fartuch.' + strap], right)
        for strap in (('troczek',), ('szelka_L', 'szelka_R')):
            with self.subTest(strap=strap):
                self.assertLess(gc.standing_out(set_off(body, 'fartuch', strap, .02), ('przod',))['fartuch', 'przod'], PLACED['przod'])

    def test_the_belt_covers_the_shirts_hem(self):
        for name, path in self.whole.items():
            body = gc.Ubrany(path)
            level = lambda layer, *parts: body.p[body.t[(body.layer == layer) & np.isin(body.piece, parts)]][..., 1]
            belt, hem = level('spodnie', 'pasek'), level('koszula', 'przod', 'plecy').min()
            with self.subTest(name, hem=hem):
                self.assertGreater(hem, belt.min() + .002)  # lower, its corners came through the trousers in a stride
                self.assertLess(hem, belt.max() - .015)  # higher, a bow would pull it out

    def test_the_apron_hangs_near_the_trousers(self):
        body = gc.Ubrany(self.whole['mori'])
        skirt = np.unique(body.t[(body.layer == 'fartuch') & (body.piece == 'przod')])
        skirt = skirt[(body.p[skirt, 1] < .95) & (np.abs(body.p[skirt, 0]) > .07)]  # over a thigh, not between the two
        legs = body.t[body.piece == 'nogawki']
        k, share = gc.nearest(body.p[skirt], body.p, legs)
        far = np.linalg.norm(np.einsum('nk,nkc->nc', share, body.p[legs[k]]) - body.p[skirt], axis=1) * 100
        print(f'fartuch nad spodniami: od {far.min():.2f}, połowa {np.median(far):.2f}, do {far.max():.2f} cm')
        self.assertGreater(far.min(), .5)
        self.assertLess(np.median(far), SKIRT_CM)

    def test_the_cloth_is_darker_beside_a_higher_piece(self):
        for name, path in self.cut.items():
            body = gc.Ubrany(path)
            shirt = np.unique(body.t[(body.layer == 'koszula') & (body.piece == 'przod')])
            collar = body.t[body.piece == 'kolnierz']
            k, share = gc.nearest(body.p[shirt], body.p, collar)
            far = np.linalg.norm(np.einsum('nk,nkc->nc', share, body.p[collar[k]]) - body.p[shirt], axis=1)
            u = body.uv[shirt, 0] % (1 / 8) * 8
            with self.subTest(name):
                self.assertGreater(u[far < .005].min(), .8)
                self.assertLess(u.min(), .2)
                own = np.flatnonzero((body.layer == 'koszula') & (body.piece == 'przod'))[0]
                pic, column = body.picture(body.material[own]), int(body.uv[body.t[own, 0], 0] * 8) * 16
                light, dark = (pic[len(pic) // 2 + 5, column + k, :3].mean() for k in (0, 15))
                self.assertTrue(.45 < dark / light < .75, dark / light)  # the shadow itself, .60
        apron = np.unique(body.t[(body.layer == 'fartuch') & (body.piece == 'przod')])  # the last of them is mori: under a flat pocket less
        self.assertTrue(.3 < (body.uv[apron, 0] % (1 / 8) * 8).max() < .6)

    def test_the_triangles_and_the_materials_stay_in_their_limits(self):
        for name, path in self.cut.items():
            body = gc.Ubrany(path)
            with open(path[:-4] + '.json', encoding='utf-8') as fh:
                said = json.load(fh)
            hand = np.isin(body.j, [i for i, n in enumerate(body.names) if any(k in n for k in ('Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little'))])
            hands = int(((hand * body.w).sum(1)[body.t[body.layer == gc.SKIN]] > .5).all(1).sum())
            clothed = int((body.layer != gc.HEAD).sum()) - hands
            print(f"{name:12} trójkąty: ciało z ubraniem {clothed}, dłonie {hands}, plik {len(body.t)}; " + ', '.join(f"{k} {v['zostalo']}" for k, v in said['warstwy'].items()))
            with self.subTest(name):
                self.assertLessEqual(clothed, CLOTHED)
                self.assertLessEqual(clothed + hands, CLOTHED + HANDS)  # the hands are the template's, 2134 counted by the bones; the table's 2126 parts them at the wrist a little elsewhere
                self.assertLessEqual(len(body.t), NAMED)
                for layer, v in said['warstwy'].items():
                    self.assertLessEqual(v['bylo'], v['limit'], layer)
                    self.assertEqual(v['zostalo'], int((body.layer == layer).sum()))
                cloth = {body.glb.json['materials'][m]['name'].split('_')[-3] for m in np.unique(body.material[~np.isin(body.layer, (gc.SKIN, gc.HEAD, gc.SHOES))])}
                self.assertEqual(cloth, {'Tops', 'Bottoms'})

    def test_the_cut_shows_no_hole_at_the_neckline_and_the_cuff_from_near(self):
        for name in self.cut:
            whole, cut = gc.Ubrany(self.whole[name]), gc.Ubrany(self.cut[name])
            for place, (near, tilts, most) in NEAR.items():
                px, turn, tilt = gc.holes(whole, cut, None, tilts=tilts, near=near)[0]
                with self.subTest(name=name, place=place, turn=turn, tilt=tilt):
                    self.assertLess(px, most)

    def test_one_mesh_looks_as_the_layers_apart(self):
        a, b = gc.Ubrany(self.still), gc.Ubrany(self.one)  # one mesh has no chains, and its apron no finer net for them
        self.assertEqual(sum(m['name'].startswith('Ubranie') for m in b.glb.json['meshes']), 1)
        self.assertEqual(len(a.t), len(b.t))
        for turn in (0, 50, 180):
            one, other = (gc.view(x, None, turn, [0, 1.1, 0], .6, (240, 240)) for x in (a, b))
            self.assertLess(np.abs(one.astype(int) - other).max(), 2, turn)


def look(job):
    whole, cut, clips = job
    rows, wide = gc.report(cut, clips)
    whole, cut = gc.Ubrany(whole), gc.Ubrany(cut)
    return rows, wide, gc.widest(cut, clips, LOOKED), {k: gc.holes(whole, cut, clips and clips[k][FRAMES[k] % len(clips[k])] if k else None)[0] for k in (None, *FRAMES)}, max(gc.lining(cut, b) for k in ('siad', 'kucanie', 'bieg') for b in clips[k]), {k: max(gc.inside(cut, b) for b in clips[k][::LOOKED.get(k, 1)]) for k in clips}


class Poses(Built):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        os.environ['SEKI_POZY_SIAD'] = '1'
        poses = in_clips(list(cls.cut.values()), cls.folder.name)
        with ProcessPoolExecutor(3) as pool:
            cls.seen = dict(zip(cls.cut, pool.map(look, [(cls.whole[n], p, poses[p]) for n, p in cls.cut.items()])))

    def test_no_layer_comes_through_a_higher_one(self):
        for name, (rows, *_) in self.seen.items():
            for clip, low, high, cm, frame, at in rows:
                if cm > .1:
                    print(f'{name:12} {clip:8} {low} nad {high} {cm:.2f} cm, klatka {frame}, {at}')
                with self.subTest(name=name, clip=clip, low=low, high=high, frame=frame, at=at):
                    self.assertLess(cm, ORDER_CM)

    def test_no_lower_layer_shows_as_a_patch(self):
        for name, (_, _, patches, *_) in self.seen.items():
            for clip, low, high, cm2, frame, turn in patches:
                if cm2 > 2:
                    print(f'{name:12} {clip:8} {low} przed {high} {cm2:.2f} cm2, klatka {frame}, obrót {turn}')
                with self.subTest(name=name, clip=clip, low=low, high=high, frame=frame, turn=turn):
                    self.assertLess(cm2, SKIRT_CM2.get((low, high), PATCH_CM2))

    def test_the_aprons_sheet_stays_out_of_the_trousers(self):
        for clip, cm2 in self.seen['mori'][5].items():
            with self.subTest(clip):
                self.assertLess(cm2, INSIDE_CM2)

    def test_no_seam_opens(self):
        for name, (_, wide, *_) in self.seen.items():
            with self.subTest(name):
                self.assertLess(wide, SEAM_CM)

    def test_the_cut_shows_no_hole_from_any_side(self):
        for name, (_, _, _, holes, *_) in self.seen.items():
            for clip, (px, turn, tilt) in holes.items():
                if px > 10:
                    print(f'{name:12} {clip} wycięcie widać na {px} px, obrót {turn:.0f}, wysokość {tilt}')
                with self.subTest(name=name, clip=clip, turn=turn, tilt=tilt):
                    self.assertLess(px, HOLE_PX)

    def test_the_trousers_fork_does_not_gape(self):
        gaps = {name: seen[4] for name, seen in self.seen.items()}
        print('lewa strona spodni w kroku, cm2: ' + ', '.join(f'{k} {v:.1f}' for k, v in gaps.items()))
        self.assertLess(max(gaps.values()), LINING_CM2)
        self.assertLess(np.median(list(gaps.values())), LINING_HALF)


if __name__ == '__main__':
    unittest.main()
