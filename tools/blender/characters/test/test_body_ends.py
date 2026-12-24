"""Tests of the ends of every range (ADR-0132 E3c): the builder on both templates with each number at its least and its most,
the tape on the finished file, the skin of the extremes against itself; numpy, scipy, no Blender; about 60 s.

    python3 -I tools/blender/characters/test/test_body_ends.py
"""
import os
import re
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bodies import TEMPLATE, build, card  # noqa: E402
import clothcheck  # noqa: E402
import karta  # noqa: E402

FULL = ('biust', 'biodra', 'brzuch', 'masa')  # the stage's extremes
WITH = {('masa', 1): {'wzrost': 182}, ('masa', 0): {'wzrost': 152}}  # a mass goes with a height (`karta.BMI`)


class Ends(unittest.TestCase):
    def test_every_number_at_both_ends_of_its_range_on_both_templates(self):
        with tempfile.TemporaryDirectory() as tmp:
            jobs, whole = [], []
            for t in TEMPLATE:
                for k in karta.WYMIARY:
                    for i, x in enumerate(karta.widelki(k)):
                        name = f'{t[:3]}-{k}-{i}'
                        out = os.path.join(tmp, name + '.vrm')
                        jobs.append((card(tmp, name, t, **{k: x}, **WITH.get((k, i), {})), out))
                        if k in FULL:
                            whole.append((t, out))
            for out, said in build(jobs, 4).items():
                off = float(re.search(r'różnica \S+ ([+-][\d.]+) cm', said).group(1))
                self.assertLessEqual(abs(off), .1, said)  # the stage asks for 1 cm
            count = lambda path: (lambda b: len(clothcheck.crossings(b.p, b.tris['SKIN'])))(clothcheck.Ciuch(path))
            with ThreadPoolExecutor(3) as pool:
                was = dict(zip(TEMPLATE, pool.map(count, TEMPLATE.values())))
                for (t, out), n in zip(whole, pool.map(lambda w: count(w[1]), whole)):
                    self.assertLessEqual(n, was[t], out)


if __name__ == '__main__':
    unittest.main()
