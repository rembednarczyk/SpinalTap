"""Parts of a character card as separate objects, no colour (ADR-0132 pkt 6, E2): runs `build_parts.py` in Blender.

    python3 -I tools/blender/characters/build.py --card chars/<id>/character.json --out DIR [--style S|none]

`--style`: `cyberpunk` or `wampiry` (the switch lives only in the generator, ADR-0132 answer 8), `none` for the bare
template; without it the card's `style`. Out: `parts.glb` (one node a part, named by its bone, extras `part`, `bone`,
`role`, `style`; one material a role, all neutral grey), `build.json` (the parts with vertices, triangles and volume,
the style's palette) and `times.json`. Two runs give the same bytes of everything but `times.json`.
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


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('--card', required=True)
    p.add_argument('--out', required=True)
    p.add_argument('--style', default=None)
    p.add_argument('--blender', default='blender')
    a = p.parse_args(argv)
    with open(a.card, encoding='utf-8') as fh:
        card = json.load(fh)
    style = a.style if a.style is not None else card.get('style')
    out = os.path.abspath(a.out)
    os.makedirs(out, exist_ok=True)
    work = tempfile.mkdtemp(prefix='build-')
    try:
        path = os.path.join(work, 'config.json')
        with open(path, 'w', encoding='utf-8') as fh:
            json.dump({'card': os.path.abspath(a.card), 'style': None if style == 'none' else style, 'out': out}, fh)
        cmd = [a.blender, '-b', '--factory-startup', '--python-exit-code', '2', '--python',
               os.path.join(HERE, 'build_parts.py'), '--', path]
        if shutil.which('setarch'):  # fixed addresses, as the cars' bake (tools/blender/README.md)
            cmd = ['setarch', platform.machine(), '-R'] + cmd
        run = subprocess.run(cmd, capture_output=True, text=True)
    finally:
        shutil.rmtree(work)
    line = next((ln for ln in run.stdout.splitlines() if ln.startswith('PARTS ')), None)
    if run.returncode != 0 or line is None:
        sys.stderr.write(run.stdout[-4000:] + run.stderr[-4000:])
        return 2
    print(line)
    return 0


if __name__ == '__main__':
    sys.exit(main())
