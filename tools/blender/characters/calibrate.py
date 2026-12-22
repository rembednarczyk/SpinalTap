"""Calibration of the view cube on the cast's files (ADR-0132 E1): the table of the ADR's section „Z budowy E1 i E2”.

    python3 -I tools/blender/characters/calibrate.py OUT_DIR [--res 1024]

The reference is the present Mori (`ganger.vrm` at the manifest's `scale` of `cast.mori`, the bare body: glasses and
apron are drawn by the engine). Against it: Mori himself, Mori moved by 1 cm across (x) and in depth (y), Mori at
the scales 1.03 and 1.00, and the other men of the cast (`kaito.vrm`, `kurosawa.vrm`) at their manifest's scales
and at 1.0. Each run goes to OUT_DIR/<case>/ (report.json, views.png); the table goes to stdout as Markdown.
"""
import argparse
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'packages', 'app', 'public', 'models'))
ORDER = ('front', 'back', 'left', 'right', 'top', 'bottom')
NAMES = {'front': 'przód', 'back': 'tył', 'left': 'lewy', 'right': 'prawy', 'top': 'góra', 'bottom': 'dół'}


def cases(cast):
    mori = cast['mori']['scale']
    out = [('mori', 'ganger.vrm', mori, '0,0,0', 'Mori sam ze sobą'),
           ('mori-x1cm', 'ganger.vrm', mori, '0.01,0,0', 'Mori przesunięty 1 cm w bok'),
           ('mori-y1cm', 'ganger.vrm', mori, '0,0.01,0', 'Mori przesunięty 1 cm w głąb'),
           ('mori-s103', 'ganger.vrm', 1.03, '0,0,0', 'Mori w skali 1,03 zamiast %s' % str(mori).replace('.', ',')),
           ('mori-s100', 'ganger.vrm', 1.0, '0,0,0', 'Mori w skali 1,00')]
    for key in ('kaito', 'kurosawa'):
        s = cast[key]['scale']
        out.append((key, cast[key]['url'], s, '0,0,0', '%s (skala %s)' % (key.capitalize(), str(s).replace('.', ','))))
        out.append((key + '-s100', cast[key]['url'], 1.0, '0,0,0', '%s (skala 1,00)' % key.capitalize()))
    return out


def cell(v):
    return '%s%% / %s mm' % (str(v['iou_pct']).replace('.', ','), str(v['contour_mm']).replace('.', ','))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('out')
    p.add_argument('--res', type=int, default=1024)
    a = p.parse_args()
    with open(os.path.join(MODELS, 'manifest.json'), encoding='utf-8') as fh:
        cast = json.load(fh)['cast']
    ref = os.path.join(MODELS, cast['mori']['url'])
    print('| Model względem Moriego | ' + ' | '.join(NAMES[v] for v in ORDER) + ' | wszystkie |')
    print('|---' * (len(ORDER) + 2) + '|')
    for case, url, scale, shift, label in cases(cast):
        out = os.path.join(a.out, case)
        cmd = [sys.executable, '-I', os.path.join(HERE, 'views.py'), '--ref', ref, '--ref-scale', str(cast['mori']['scale']),
               '--model', os.path.join(MODELS, url), '--scale', str(scale), '--shift', shift, '--out', out,
               '--res', str(a.res), '--no-blend']
        if subprocess.run(cmd, capture_output=True).returncode == 2:
            sys.exit('błąd przebiegu ' + case)
        with open(os.path.join(out, 'report.json'), encoding='utf-8') as fh:
            r = json.load(fh)
        print('| %s | %s | %s |' % (label, ' | '.join(cell(r['views'][v]) for v in ORDER), 'tak' if r['pass'] else 'nie'))


if __name__ == '__main__':
    main()
