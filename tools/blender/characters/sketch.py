"""Six reference views of a character drawn from its card (ADR-0132 pkt 4, E3): `chars/<id>/views.svg`.

    python3 -I tools/blender/characters/sketch.py [--card chars/mori/karta.json] [--out FILE] [--check]

The card (`karta.json`, centimetres of the head's sculpture) gives the head, hair, implant, glasses and clothes; the
body's template (`templates/<id>.json`) gives the limbs and torso at the card's scale. The drawing follows
`svgviews.py`: a group a view, 1 unit = 1 mm, the floor on row 1950, later shapes above earlier ones, ids start with
the palette's role. `--check` writes nothing and fails when the file in the repository differs. Plain Python, no numpy
and no Blender, so CI runs it; two runs give the same bytes (coordinates rounded to 0.1 mm, no random numbers).
"""
import argparse
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import outline  # noqa: E402
import sketchhead  # noqa: E402

FLOOR, MID = 1950.0, 1000.0
HIDDEN = -1  # a layer this low lies wholly behind the figure in that view and is not drawn
SHEET = (('front', 0, 0), ('back', 2000, 0), ('left', 4000, 0), ('right', 0, 2000), ('top', 2000, 2000), ('bottom', 4000, 2000))
# view: (the image's x, the image's y, the depth towards the camera) of a point in the cube's millimetres
PROJECT = {
    'front': lambda p: (MID + p[0], FLOOR - p[2], -p[1]),
    'back': lambda p: (MID - p[0], FLOOR - p[2], p[1]),
    'left': lambda p: (MID + p[1], FLOOR - p[2], p[0]),
    'right': lambda p: (MID - p[1], FLOOR - p[2], -p[0]),
    'top': lambda p: (MID + p[0], MID - p[1], p[2]),
    'bottom': lambda p: (MID + p[0], MID + p[1], -p[2]),
}
FULL = 0.7  # a section under this share of the part's typical radius is a sliver at its end
OVERLAP_MM = {'upper_leg': 30, 'end': 4}  # how far a part's start (4 mm but for the thighs) and end reach into its neighbour
TORSO = ('hips', 'spine', 'chest', 'upper_chest')
CLOTHES = {'shoulder': 'top', 'upper_arm': 'top', 'lower_arm': 'skin', 'upper_leg': 'bottom', 'lower_leg': 'bottom', 'foot': 'shoes', 'toe': 'shoes'}


class Shape:
    """Rings of points along a part, or one flat polygon (`rings` of one), with its role, colour and layer."""

    def __init__(self, name, role, fill, rings, layer=1, views=None):
        self.name, self.role, self.fill, self.rings, self.layer, self.views = name, role, fill, rings, layer, views

    def layer_in(self, view):
        return self.layer[view] if isinstance(self.layer, dict) else self.layer


def read(*path):
    with open(os.path.join(HERE, *path), encoding='utf-8') as fh:
        return json.load(fh)


def sections_of(part, joins, over):
    """The measured sections without the slivers at a joint, where a cut across it grazes the mesh; at the ends in
    `joins` the last good section reaches the part's whole length, so neighbours overlap. A free end stays as measured."""
    rows = list(zip(part['s'], part['c'], part['r']))
    typical = sorted(sorted(r)[len(r) // 2] for _, _, r in rows)[len(rows) // 2]
    good = [i for i, row in enumerate(rows) if sorted(row[2])[len(row[2]) // 2] >= FULL * typical]
    first, last = rows[good[0]], rows[good[-1]]
    head = [(rows[0][0] - over, *first[1:])] if 'start' in joins else rows[:good[0]]
    tail = [(rows[-1][0] + OVERLAP_MM['end'], *last[1:])] if 'end' in joins else rows[good[-1] + 1:]
    return head + rows[good[0]:good[-1] + 1] + tail


def rings_of(part, k, joins=(), over=4):
    """The sections of a template's part as rings of points in the cube's millimetres."""
    o, d, u = part['o'], part['d'], part['u']
    v = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0])
    out = []
    for s, c, r in sections_of(part, joins, over):
        n = len(r)
        ring = []
        for i, x in enumerate(r):
            if x <= 0:
                continue
            a, b = c[0] + x * math.cos(2 * math.pi * i / n), c[1] + x * math.sin(2 * math.pi * i / n)
            ring.append(tuple(k * (o[j] + s * d[j] + a * u[j] + b * v[j]) for j in range(3)))
        if len(ring) > 2:
            out.append(ring)
    return out


def mirror(rings):
    return [[(-x, y, z) for x, y, z in ring] for ring in rings]


def neckline(card, shoulder, arm, head):
    """The highest z of the shirt at a distance from the axis: the collar's edge, then a slope up to the arm's top where the shoulder ends."""
    wear = card['postac']['ubranie']
    (x0, _, low), (x1, _, _) = (head((-x, wear['dekolt_y_cm'], 0)) for x in wear['dekolt_bark_cm'])
    end = max(p[0] for ring in shoulder for p in ring)
    high = max(p[2] for ring in arm for p in ring if p[0] <= end)

    def edge(x):
        t = min(max((abs(x) - x0) / (x1 - x0), 0.0), 1.0)
        return low + (high - low) * t * t * (3 - 2 * t)
    return edge


def body(card, template, head):
    """Torso, arms and legs of the template in the card's clothes; the neck above the neckline is the head's."""
    k, wear, pal = card['postac']['skala'], card['postac']['ubranie'], card['paleta']
    parts = template['parts']
    edge = neckline(card, rings_of(parts['shoulder'], k), rings_of(parts['upper_arm'], k), head)
    out = []
    for pid in TORSO:
        rings = [[(x, y, min(z, edge(0))) for x, y, z in ring] for ring in rings_of(parts[pid], k, ('start', 'end'))]
        role = 'bottom' if pid == 'hips' else 'top'
        out.append(Shape(pid, role, pal[role], [r for r in rings if min(p[2] for p in r) < edge(0)], 1))
    for pid, spec in parts.items():
        if pid in TORSO or pid in ('neck', 'head', 'hair'):
            continue
        role = CLOTHES.get(pid, 'skin')
        joins = ('end',) if pid == 'foot' else ('start',) if pid == 'toe' or pid.endswith('3') else ('start', 'end')
        rings = rings_of(spec, k, joins, OVERLAP_MM.get(pid, 4))
        if pid == 'shoulder':
            rings = [[(x, y, min(z, edge(x))) for x, y, z in ring] for ring in rings]
        bare = [r for r in rings if min(p[0] for p in r) > spec['o'][0] * k] if pid == 'lower_arm' else rings
        for side, rr in (('L', bare), ('R', mirror(bare))):
            out.append(Shape(f'{pid}_{side}', role, pal[role], rr, 1))
        if pid == 'lower_arm':  # the rolled sleeve
            cuff = [r for r in rings if abs(r[0][0] / k - spec['o'][0]) < wear['rekaw_za_lokiec_mm']]
            for side, rr in (('L', cuff), ('R', mirror(cuff))):
                out.append(Shape(f'sleeve_{side}', 'top', pal['kolnierz'], outline.grown(rr, 3.0), 2))
    return out


def apron(card, solids):
    """The apron on the body's front: its rows of the card, the depth from the torso and legs behind it."""
    k, wear, pal = card['postac']['skala'], card['postac']['ubranie'], card['paleta']
    pts = [p for s in solids if s.name.split('_')[0] in ('hips', 'spine', 'chest', 'upper', 'lower') and 'arm' not in s.name for r in s.rings for p in r]
    rows, rings = [(z * k, w * k) for z, w in wear['fartuch_mm']], []
    for z, w in rows:
        y = min(p[1] for p in pts if abs(p[2] - z) < 25 and abs(p[0]) < w) - wear['fartuch_luz_mm']
        side = y + wear['fartuch_bok_mm'] * k
        rings.append([(-w, side, z), (-w * 0.8, y, z), (w * 0.8, y, z), (w, side, z)])
    back = dict.fromkeys(PROJECT, 3)
    back.update(back=0, top=0, bottom=1.5)
    fill = pal['fartuch']
    out = [Shape('apron', 'accessory', fill, rings, back)]
    z0, w0 = rows[0]
    y0 = rings[0][1][1]
    neck = head_map(card)((4.6, -7.6, 1.0))
    for sg, side in ((1, 'L'), (-1, 'R')):
        strap = [(sg * w0 * 0.8, y0, z0), (sg * (w0 * 0.8 - 16), y0, z0), (sg * (abs(neck[0]) - 8), neck[1], neck[2] - 4), (sg * (abs(neck[0]) + 10), neck[1], neck[2] - 12)]
        out.append(Shape(f'strap_{side}', 'accessory', pal['fartuch_pasek'], [strap], 3, ('front',)))
    z2, w2 = rows[2]
    tie = [(-w2, 0, z2 + 12), (w2, 0, z2 + 12), (w2, 0, z2 - 12), (-w2, 0, z2 - 12)]
    out.append(Shape('tie', 'accessory', fill, [tie], 3, ('back',)))
    return out


def head_map(card):
    """From the head's centimetres (x to his right, y up from the chin, z to the front) to the cube's millimetres."""
    g, k = card['glowa']['uklad'], card['postac']['skala']
    s = g['skala'] * 10 * k
    return lambda p: (-p[0] * s, -p[2] * s - g['przod_mm'] * k, g['broda_mm'] * k + p[1] * s)


def shapes(card):
    template = read('templates', card['postac']['szablon'] + '.json')
    head = head_map(card)
    solids = body(card, template, head)
    out = solids + apron(card, solids)
    for name, role, fill, rings, layer, views in sketchhead.shapes(card):
        out.append(Shape(name, role, fill, [[head(p) for p in ring] for ring in rings], layer, views))
    return out


def polygon(shape, view):
    rings = [[PROJECT[view](p) for p in ring] for ring in shape.rings]
    flat = [[(x, y) for x, y, _ in ring] for ring in rings]
    pts = outline.silhouette(flat) if len(flat) > 1 else flat[0]
    return outline.simplify(pts, 0.4), max(p[2] for ring in rings for p in ring)


def svg(card):
    all_shapes = shapes(card)
    out = ['<svg xmlns="http://www.w3.org/2000/svg" width="6000" height="4000" viewBox="0 0 6000 4000">',
           f'  <!-- {card["imie"]}, sketch.py z karta.json i szablonu {card["postac"]["szablon"]} (ADR-0132 E3). Nie poprawiaj ręcznie: zmień kartę i uruchom sketch.py. -->']
    for view, dx, dy in SHEET:
        move = f' transform="translate({dx},{dy})"' if dx or dy else ''
        out.append(f'  <g id="{view}"{move}>')
        drawn = []
        for i, s in enumerate(all_shapes):
            if (s.views is None or view in s.views) and s.layer_in(view) > HIDDEN:
                pts, depth = polygon(s, view)
                drawn.append((s.layer_in(view), round(depth, 3), i, s, pts))
        for _, _, _, s, pts in sorted(drawn, key=lambda d: d[:3]):
            path = ' '.join(f'{round(x, 1) + 0.0:g},{round(y, 1) + 0.0:g}' for x, y in pts)
            out.append(f'    <polygon id="{s.role}-{view}-{s.name}" fill="{s.fill}" points="{path}"/>')
        out.append('  </g>')
    return '\n'.join(out + ['</svg>', ''])


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('--card', default=os.path.join(HERE, 'chars', 'mori', 'karta.json'))
    p.add_argument('--out', default=None, help='default: views.svg next to the card')
    p.add_argument('--check', action='store_true', help='compare with the file, write nothing')
    a = p.parse_args(argv)
    with open(a.card, encoding='utf-8') as fh:
        text = svg(json.load(fh)).encode('utf-8')
    path = a.out or os.path.join(os.path.dirname(os.path.abspath(a.card)), 'views.svg')
    if a.check:
        with open(path, 'rb') as fh:
            same = fh.read() == text
        print('SKETCH ' + ('zgodny' if same else f'różny: uruchom sketch.py --card {a.card}'))
        return 0 if same else 1
    with open(path, 'wb') as fh:
        fh.write(text)
    print(f'SKETCH {path} {len(text)} B')
    return 0


if __name__ == '__main__':
    sys.exit(main())
