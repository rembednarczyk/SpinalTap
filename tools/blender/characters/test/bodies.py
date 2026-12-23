"""What the tests of the finished bodies share (ADR-0132 E3c): the cards, the files built in a fresh process, the bones' places."""
import glob
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import basewear  # noqa: E402
import bodymeasure  # noqa: E402
import karta  # noqa: E402
from bodywarp import Uklad  # noqa: E402
from glb import Glb  # noqa: E402

CARDS = {os.path.basename(os.path.dirname(p)): p for p in sorted(glob.glob(os.path.join(HERE, 'chars', '*', 'karta.json')))}
CAST = {k: p for k, p in CARDS.items() if karta.wczytaj(p).get('cialo', {}).get('ubranie')}  # the bodies of the chart
TEMPLATE = {name: os.path.join(bodymeasure.MODELS, name) for name in karta.SZABLONY}


def card(folder, name, template, clothes=True, **own):
    """A card of a body alone, written to the folder; its path."""
    cialo = {'szablon': template, 'wymiary': own, 'zrodlo': 'test', **({'ubranie': 'podstawowe'} if clothes else {})}
    path = os.path.join(folder, name + '.json')
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump({'wiek': 40, 'cialo': cialo}, fh)
    return path


def start(card_path, out):
    """The builder on a card, a fresh process."""
    return subprocess.Popen([sys.executable, '-I', os.path.join(HERE, 'bodybuild.py'), '--card', card_path, '--out', out], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)


def build(jobs, wide=3):
    """[(card, out)] built, at most `wide` at once; {out: what it printed}, or an error of the first that failed."""
    said, queue, going = {}, list(jobs), []
    while queue or going:
        while queue and len(going) < wide:
            c, out = queue.pop(0)
            going.append((out, start(c, out)))
        out, run = going.pop(0)
        said[out] = run.communicate()[0]
        if run.returncode:
            raise AssertionError(f'{out}: {said[out]}')
    return said


def read(path):
    with open(path, 'rb') as fh:
        return fh.read()


def places(glb):
    """{node: its place in the world}, from the nodes' translations alone (the templates turn no bone)."""
    nodes, out = glb.json['nodes'], {}

    def walk(i, at):
        out[i] = at = at + np.array(nodes[i].get('translation', (0, 0, 0)), float)
        for c in nodes[i].get('children', ()):
            walk(c, at)
    for r in glb.json['scenes'][glb.json.get('scene', 0)]['nodes']:
        walk(r, np.zeros(3))
    return out


def corners(glb):
    """[(attributes, triangles, material's name)] of the file."""
    return [(q['attributes'], glb.array(q['indices']).reshape(-1, 3).astype(int), glb.json['materials'][q['material']]['name'])
            for m in glb.json['meshes'] for q in m['primitives']]


def worn(template):
    """The template in the plain clothes, without a field."""
    body = bodymeasure.Cialo(Glb(TEMPLATE[template]))
    uklad = Uklad(body.joints)
    body.glb.bin = basewear.wear(body, uklad, basewear.Kroj(basewear.Skora(body, uklad)), lambda p: p)
    return body.glb


def in_clips(paths, folder):
    """{file: {clip: [{bone: matrix}]}}: the files in the game's own standing, walking and running (`tools/character-preview/src/poses`)."""
    out = os.path.join(folder, 'poses.json')
    run = subprocess.run(['pnpm', 'exec', 'vitest', 'run', '--config', 'tools/character-preview/src/poses/vitest.config.ts'], cwd=ROOT, capture_output=True, text=True,
                         env={**os.environ, 'SEKI_POZY': ','.join(paths), 'SEKI_POZY_OUT': out})
    assert run.returncode == 0, run.stdout + run.stderr
    with open(out, encoding='utf-8') as fh:
        return json.load(fh)
