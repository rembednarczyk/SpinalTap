"""Tests of the generator's head on the card's body (ADR-0132 E3c, ahead of E4): numpy, scipy, Pillow, no Blender; about 30 s.

    python3 -I tools/blender/characters/test/test_body_head.py
"""
import os
import subprocess
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bodies import CARDS, HERE, places  # noqa: E402
from glb import Glb  # noqa: E402


def points(path):
    glb, out = Glb(path), {}
    for m in glb.json['meshes']:
        for q in m['primitives']:
            at = q['attributes']['POSITION']
            out.setdefault(at, []).append(glb.array(q['indices']).ravel().astype(int))
    return glb, np.concatenate([glb.array(at)[np.unique(np.concatenate(t))] for at, t in out.items()])


class Head(unittest.TestCase):
    def test_the_head_and_the_body_move_as_one_and_no_seam_opens(self):
        with tempfile.TemporaryDirectory() as tmp:
            head, body = (os.path.join(tmp, n) for n in ('head.vrm', 'body.vrm'))
            for args in (['head.py', '--out', head, '--hair', 'A', '--card', CARDS['mori']], ['bodybuild.py', '--card', CARDS['mori'], '--out', body, '--baza', head]):
                run = subprocess.run([sys.executable, '-I', os.path.join(HERE, args[0]), *args[1:]], capture_output=True, text=True)
                self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
            (old, was), (new, now) = points(head), points(body)
            self.assertEqual(was.shape, now.shape)
            self.assertGreater(np.linalg.norm(now - was, axis=1).max(), .005)  # the body did move
            _, back = np.unique(was.round(5), axis=0, return_inverse=True)
            back = back.ravel()
            for i in range(3):
                low, high = np.full(back.max() + 1, np.inf), np.full(back.max() + 1, -np.inf)
                np.minimum.at(low, back, now[:, i])
                np.maximum.at(high, back, now[:, i])
                self.assertLess((high - low).max(), 5e-5)  # points that met, the neck's cut among them, still meet
            for glb in (old, new):
                at = places(glb)
                for s in glb.json['skins']:
                    binds = glb.array(s['inverseBindMatrices'])[:, 12:15]
                    self.assertLess(np.abs(binds + [at[j] for j in s['joints']]).max(), 2e-6)


if __name__ == '__main__':
    unittest.main()
