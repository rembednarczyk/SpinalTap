"""Tests of the eight bodies in the game's own standing, walking and running (ADR-0132 E3c); numpy, scipy, Node; about 60 s.

    python3 -I tools/blender/characters/test/test_body_poses.py

`tools/character-preview/src/poses` lays the engine's clips on the finished files; here the cloth and the soles are read in each frame.
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ProcessPoolExecutor

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bodies import CAST, ROOT, TEMPLATE, build  # noqa: E402
import bodymeasure  # noqa: E402
import clothcheck  # noqa: E402
import karta  # noqa: E402
from glb import Glb  # noqa: E402

CLIPS = {'stanie', 'chod', 'bieg'}
SOLES_CM = {'chod': .5, 'stanie': 1.1}  # how far the soles may go from where the template's stand in the same frame, its miss grown with the leg;
# measured .17 walking; standing 1.00 (tetsu) and .56 (oyaji), whose broader hips spread the clips' stance, the others under .5
GAIT = 1.58  # `MASCULINE_RATIO` of the engine's model-rig.ts: shoulders to hips over which a body walks as a man does
CONFIG = 'tools/character-preview/src/poses/vitest.config.ts'


def look(job):
    path, frames, cloth = job
    body = clothcheck.Ciuch(path)
    return {clip: (clothcheck.worst(body, f) if cloth else None, clothcheck.floor(body, f)) for clip, f in frames.items()}


class Poses(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp:
            files = {k: os.path.join(tmp, k + '.vrm') for k in CAST}
            build([(CAST[k], files[k]) for k in CAST])
            at = {k: bodymeasure.Cialo(Glb(p)).joints for k, p in files.items()}
            cls.ratio = {k: j['J_Bip_R_UpperArm'][0] / j['J_Bip_R_UpperLeg'][0] for k, j in at.items()}
            files.update(TEMPLATE)
            out = os.path.join(tmp, 'poses.json')
            run = subprocess.run(['pnpm', 'exec', 'vitest', 'run', '--config', CONFIG], cwd=ROOT, capture_output=True, text=True,
                                 env={**os.environ, 'SEKI_POZY': ','.join(files.values()), 'SEKI_POZY_OUT': out})
            assert run.returncode == 0, run.stdout + run.stderr
            with open(out, encoding='utf-8') as fh:
                poses = json.load(fh)
            with ProcessPoolExecutor(3) as pool:
                cls.seen = dict(zip(files, pool.map(look, [(p, poses[p], k in CAST) for k, p in files.items()])))

    def test_no_skin_comes_through_the_clothes(self):
        for k in CAST:
            self.assertEqual(set(self.seen[k]), CLIPS)
            for clip, ((cm, frame, at), _) in self.seen[k].items():
                self.assertEqual(cm, 0, (k, clip, frame, at))

    def test_each_body_walks_as_its_card_starts(self):
        with open(os.path.join(ROOT, 'packages/engine/src/renderer/model-rig.ts'), encoding='utf-8') as fh:
            self.assertIn(f'MASCULINE_RATIO = {GAIT};', fh.read())
        for k in CAST:
            self.assertEqual(self.ratio[k] > GAIT, karta.wczytaj(CAST[k])['cialo']['preset'] == 'meska', (k, self.ratio[k]))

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
