"""Tests of the eight bodies in the game's own standing, walking and running (ADR-0132 E3c); numpy, scipy, Node; about 2 min on a busy machine.

    python3 -I tools/blender/characters/test/test_body_poses.py

`tools/character-preview/src/poses` lays the engine's clips on the finished files; here the cloth and the soles are read in each frame.
"""
import os
import sys
import tempfile
import unittest
from concurrent.futures import ProcessPoolExecutor

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bodies import CAST, ROOT, TEMPLATE, build, in_clips, worn  # noqa: E402
import bodybuild  # noqa: E402
import bodymeasure  # noqa: E402
import clothcheck  # noqa: E402
import karta  # noqa: E402
from glb import Glb, pack  # noqa: E402

CLIPS = {'stanie', 'chod', 'bieg'}
SOLES_CM = {'chod': .5, 'stanie': 1.1}  # how far the soles may go from where the template's stand in the same frame, its miss grown with the leg;
# measured .17 walking; standing 1.00 (tetsu) and .56 (oyaji), whose broader hips spread the clips' stance, the others under .5
POKE_CM = .9  # skin over cloth deep in the fold of the armpit, where a narrow gap still lets a ray out; measured .82 (oyaji standing), .75 (oyaji running), the rest under .25
TROUSERS_CM = .3  # how far over the shirt's hem the trousers may come through it; measured 0, and 1.8 to 3.5 on all eight with a hem that did not follow the thigh
BENDS = {'ganger.vrm': (52, 75, 66), 'base-female.vrm': (52, 80, 33)}  # degrees between two triangles of the T-shirt under the bust, in the hem's front and in the
# middle of its back; measured (38, 64, 58) and (46, 74, 27); before the cut of E3e women had 82, 172 and 82, and without `DRAPE` they have them again
ARM_CM = 3.5  # the forearm and the hand inside the shirt or the trousers; measured 2.2 (nobu walking), and 8 to 9 on the templates in the same clothes


def look(job):
    path, frames, cloth = job
    body = clothcheck.Ciuch(path)
    return {clip: (clothcheck.worst(body, f) if cloth else None, clothcheck.floor(body, f), clothcheck.arm_inside(body, f), clothcheck.trousers_out(body, f) if cloth else None, clothcheck.bends(body, 'Tops', [body.posed(b) for b in f]) if cloth else None) for clip, f in frames.items()}


class Poses(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp:
            files = {k: os.path.join(tmp, k + '.vrm') for k in CAST}
            build([(CAST[k], files[k]) for k in CAST])
            at = {k: bodymeasure.Cialo(Glb(p)).joints for k, p in files.items()}
            cls.ratio = {k: j['J_Bip_R_UpperArm'][0] / j['J_Bip_R_UpperLeg'][0] for k, j in at.items()}
            files.update(TEMPLATE)
            for t in TEMPLATE:  # and the templates in the plain clothes, their arms as the clips hang them
                files['worn-' + t] = os.path.join(tmp, 'worn-' + t)
                glb = worn(t)
                with open(files['worn-' + t], 'wb') as fh:
                    fh.write(pack(glb.json, glb.bin, glb.raw))
            poses = in_clips(files.values(), tmp)
            with ProcessPoolExecutor(4) as pool:
                cls.seen = dict(zip(files, pool.map(look, [(p, poses[p], k in CAST) for k, p in files.items()])))

    def test_no_skin_comes_through_the_clothes(self):
        for k in CAST:
            self.assertEqual(set(self.seen[k]), CLIPS)
            for clip, ((cm, frame, at), *_) in self.seen[k].items():
                if cm:
                    print(f'{k:12} {clip:7} skóra nad ubraniem {cm:.2f} cm, klatka {frame}, {at}')
                with self.subTest(k=k, clip=clip, frame=frame, at=at):
                    self.assertLess(cm, POKE_CM)

    def test_the_trousers_stay_under_the_shirt(self):
        for k in CAST:
            for clip, (*_, (cm, frame, at), _) in self.seen[k].items():
                if cm:
                    print(f'{k:12} {clip:7} spodnie przez koszulkę do {cm:.2f} cm nad rąbkiem, klatka {frame}, {at}')
                with self.subTest(k=k, clip=clip, frame=frame, at=at):
                    self.assertLess(cm, TROUSERS_CM)

    def test_the_shirt_hangs_without_creases(self):
        for k in CAST:
            worst = [max((self.seen[k][clip][4][place][0], clip, *self.seen[k][clip][4][place][1:]) for clip in CLIPS) for place in clothcheck.PLACES]
            print(f'{k:12} zgięcie koszulki', dict(zip(clothcheck.PLACES, worst)))
            for place, (turn, *where), limit in zip(clothcheck.PLACES, worst, BENDS[karta.wczytaj(CAST[k])['cialo']['szablon']]):
                with self.subTest(k=k, place=place, where=where):
                    self.assertLess(turn, limit)
                    self.assertGreater(turn, 10)  # a net without folds at all was not read

    def test_the_arms_swing_beside_the_body_and_not_through_it(self):
        for k in CAST:
            t = 'worn-' + karta.wczytaj(CAST[k])['cialo']['szablon']
            deep, was = ({clip: self.seen[q][clip][2][0] for clip in CLIPS} for q in (k, t))
            print(f'{k:12} ręka w tułowiu', {c: round(v, 1) for c, v in deep.items()}, 'szablon', {c: round(v, 1) for c, v in was.items()})
            with self.subTest(k=k):
                self.assertLess(deep['stanie'], .1)
                self.assertLess(max(deep.values()), ARM_CM)
                self.assertLess(max(deep.values()), .5 * max(was.values()))

    def test_each_body_walks_as_its_card_starts(self):
        with open(os.path.join(ROOT, 'packages/engine/src/renderer/model-rig.ts'), encoding='utf-8') as fh:
            self.assertIn(f'MASCULINE_RATIO = {bodybuild.GAIT};', fh.read())
        for k in CAST:
            self.assertEqual(self.ratio[k] > bodybuild.GAIT, karta.wczytaj(CAST[k])['cialo']['preset'] == 'meska', (k, self.ratio[k]))

    def test_the_soles_stand_where_the_templates_do(self):
        for k in CAST:
            t = karta.wczytaj(CAST[k])['cialo']['szablon']
            for clip in ('stanie', 'chod'):
                now, was = (np.array(self.seen[q][clip][1]) for q in (k, t))
                legs = karta.wymiary(karta.wczytaj(CAST[k])['cialo'])['nogi'] / karta.SZABLONY[t]['nogi']
                off = np.abs(now - was * legs).max()
                print(f'{k:12} {clip:7} podeszwy {now.min():+.2f} do {now.max():+.2f} cm, najdalej od szablonu {np.abs(now - was).max():.2f} cm, przy jego błędzie razy {legs:.2f} {off:.2f} cm')
                with self.subTest(k=k, clip=clip):
                    self.assertLess(off, SOLES_CM[clip])


if __name__ == '__main__':
    unittest.main()
