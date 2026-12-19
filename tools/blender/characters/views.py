"""Fit of a character model to six reference views in the view cube (ADR-0132 E1): runs `cube.py` in Blender.

    python3 -I tools/blender/characters/views.py --ref REF --model MODEL --out DIR [options]

REF: `views.svg` (six groups, ADR-0132 pkt 4), a folder with `front.png` ... `bottom.png` (RGBA, RES x RES), or a
model (`.vrm`, `.glb`, `.py` with `build()`) whose silhouettes become the reference (calibration).
MODEL: `.vrm`, `.glb` or `.py`. `--scale` and `--ref-scale` scale about the feet (the manifest's `scale`),
`--shift x,y,z` moves the model in metres (x to the character's left, y to its back, z up).
Prints the CUBE line of `cube.py`; exit 0 when every view passes (IoU >= 90 % and contour <= 10 mm), 1 when one
fails, 2 on an error. Deterministic: two runs give the same bytes of everything but `scene.blend` and `times.json`.
"""
import argparse
import json
import os
import platform
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))


def vec(s):
    v = [float(x) for x in s.split(',')]
    if len(v) != 3:
        raise argparse.ArgumentTypeError('trzy liczby: x,y,z')
    return v


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('--ref', required=True)
    p.add_argument('--model', required=True)
    p.add_argument('--out', required=True)
    p.add_argument('--res', type=int, default=1024, help='pixels a side of each view (1024: 1.95 mm a pixel)')
    p.add_argument('--scale', type=float, default=1.0)
    p.add_argument('--ref-scale', type=float, default=1.0)
    p.add_argument('--shift', type=vec, default=[0.0, 0.0, 0.0])
    p.add_argument('--ref-shift', type=vec, default=[0.0, 0.0, 0.0])
    p.add_argument('--style', default=None, help='style of a character card model (.json): cyberpunk, wampiry')
    p.add_argument('--threads', type=int, default=2)
    p.add_argument('--no-blend', action='store_true', help='skip scene.blend')
    p.add_argument('--blender', default='blender')
    a = p.parse_args(argv)
    out = os.path.abspath(a.out)
    os.makedirs(out, exist_ok=True)
    cfg = {'ref': os.path.abspath(a.ref), 'model': os.path.abspath(a.model), 'out': out, 'res': a.res,
           'scale': a.scale, 'ref_scale': a.ref_scale, 'shift': a.shift, 'ref_shift': a.ref_shift,
           'threads': a.threads, 'blend': not a.no_blend, 'style': a.style}
    work = tempfile.mkdtemp(prefix='views-')
    try:
        path = os.path.join(work, 'config.json')
        with open(path, 'w', encoding='utf-8') as fh:
            json.dump(cfg, fh)
        cmd = [a.blender, '-b', '--factory-startup', '--python-exit-code', '2', '--python', os.path.join(HERE, 'cube.py'),
               '--', path]
        if shutil.which('setarch'):  # fixed addresses, as the cars' bake (tools/blender/README.md)
            cmd = ['setarch', platform.machine(), '-R'] + cmd
        run = subprocess.run(cmd, capture_output=True, text=True)
    finally:
        shutil.rmtree(work)
    line = next((ln for ln in run.stdout.splitlines() if ln.startswith('CUBE ')), None)
    if run.returncode != 0 or line is None:
        sys.stderr.write(run.stdout[-4000:] + run.stderr[-4000:])
        return 2
    print(line)
    return 0 if line.split()[1] == 'pass' else 1


if __name__ == '__main__':
    sys.exit(main())
