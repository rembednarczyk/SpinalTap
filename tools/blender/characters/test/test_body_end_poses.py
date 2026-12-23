"""Tests of the clothes at the ends of the ranges in the game's own clips (ADR-0132 E3c); numpy, scipy, Node; about 60 s.

    python3 -I tools/blender/characters/test/test_body_end_poses.py

One number at its most and the rest as the template has them: bodies no card asks for, so the arms may still swing through them
(README, "Ciało z karty"); the clothes have to hold.
"""
import os
import sys
import tempfile
import unittest
from concurrent.futures import ProcessPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bodies import TEMPLATE, build, card, in_clips  # noqa: E402
import clothcheck  # noqa: E402
import karta  # noqa: E402

FULL = ('biust', 'biodra', 'brzuch', 'masa')
POKE_CM = 1.3  # measured 1.15 (belly 33 cm deep on ganger.vrm, between the legs), .59 (124 kg), .50 (bust 128), the rest under .25
TROUSERS_CM = .3  # how far over the shirt's hem the trousers may come through it; measured 0


def look(job):
    path, frames = job
    body = clothcheck.Ciuch(path)
    return {clip: (clothcheck.worst(body, f), clothcheck.trousers_out(body, f)) for clip, f in frames.items()}


class EndPoses(unittest.TestCase):
    def test_the_clothes_hold_at_the_most_of_every_girth(self):
        with tempfile.TemporaryDirectory() as tmp:
            files = {}
            for t in TEMPLATE:
                for k in FULL:
                    name = f'{t[:-4]}-{k}'
                    files[name] = (card(tmp, name, t, **{k: karta.widelki(k)[1]}, **({'wzrost': 182} if k == 'masa' else {})), os.path.join(tmp, name + '.vrm'))
            build(files.values(), 4)
            poses = in_clips([p for _, p in files.values()], tmp)
            with ProcessPoolExecutor(4) as pool:
                for name, seen in zip(files, pool.map(look, [(p, poses[p]) for _, p in files.values()])):
                    for clip, ((cm, frame, at), legs) in seen.items():
                        if cm or legs[0]:
                            print(f'{name:18} {clip:7} skóra nad ubraniem {cm:.2f} cm, klatka {frame}, {at}; spodnie przez koszulkę do {legs[0]:.2f} cm nad rąbkiem, klatka {legs[1]}')
                        with self.subTest(name=name, clip=clip, frame=frame, at=at):
                            self.assertLess(cm, POKE_CM)
                            self.assertLess(legs[0], TROUSERS_CM)


if __name__ == '__main__':
    unittest.main()
