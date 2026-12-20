"""Proportion templates `vroid-m` and `vroid-f` from the cast's VRoid models (ADR-0132 pkt 11, E2).

    python3 -I tools/blender/characters/template.py [--out DIR]

Runs `measure.py` in Blender without a window on `ganger.vrm` (the men's base, Mori today) and `base-female.vrm`;
writes `templates/<id>.json` here, or into DIR. The same model gives the same bytes.
"""
import argparse
import os
import platform
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'packages', 'app', 'public', 'models'))
TEMPLATES = (('vroid-m', 'ganger.vrm'), ('vroid-f', 'base-female.vrm'))


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('--out', default=os.path.join(HERE, 'templates'))
    p.add_argument('--blender', default='blender')
    a = p.parse_args(argv)
    os.makedirs(a.out, exist_ok=True)
    for ident, model in TEMPLATES:
        cmd = [a.blender, '-b', '--factory-startup', '--python-exit-code', '2', '--python',
               os.path.join(HERE, 'measure.py'), '--', os.path.join(MODELS, model), os.path.join(os.path.abspath(a.out), ident + '.json'), ident]
        if shutil.which('setarch'):
            cmd = ['setarch', platform.machine(), '-R'] + cmd
        run = subprocess.run(cmd, capture_output=True, text=True)
        line = next((ln for ln in run.stdout.splitlines() if ln.startswith('TEMPLATE ')), None)
        if run.returncode != 0 or line is None:
            sys.stderr.write(run.stdout[-4000:] + run.stderr[-4000:])
            return 2
        print(line)
    return 0


if __name__ == '__main__':
    sys.exit(main())
