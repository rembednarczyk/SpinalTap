"""The card's body as a file (ADR-0132 E3c): the template's points, normals and bones moved by one field, the rest as it is.

    python3 -I tools/blender/characters/bodybuild.py --card chars/<id>/karta.json --out FILE.vrm [--baza HEAD.vrm]

The field (`bodywarp.py`) is solved until the tape round the skin reads the card's numbers (within `CLOSE_CM`). The file is the
template's with the moved arrays written over the old ones, so a card of the template's own numbers gives the template's
bytes. `--baza`: another file on the same skeleton (the generator's head on the template's body) moved by the same field.
"""
import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import karta  # noqa: E402


def asked(argv):
    """(the arguments, the card, what is wrong with it): plain Python, so that a refusal needs no numpy (the unit tests of CI have none)."""
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('--card', required=True)
    args.add_argument('--out', required=True)
    args.add_argument('--baza')
    a = args.parse_args(argv)
    card = karta.wczytaj(a.card)
    return a, card, karta.sprawdz(card) if card.get('cialo') else ['karta nie ma sekcji `cialo`']


if __name__ == '__main__':
    ASKED = asked(sys.argv[1:])
    if ASKED[2]:
        print('\n'.join(ASKED[2]))
        sys.exit(1)  # nothing is built for a child's card, nor for one with a fault

import numpy as np  # noqa: E402

import basewear  # noqa: E402
import bodymeasure  # noqa: E402
from bodywarp import UNKNOWNS, Pole, Uklad  # noqa: E402
from glb import Glb, pack  # noqa: E402

CLOSE_CM = .05
ROUNDS = 25
GAIT = 1.58  # `MASCULINE_RATIO` of the engine's model-rig.ts: the shoulders' joints to the hips' over which a body walks as a man does
HALVED = 6  # from this round on half steps: a depth at nought has two slopes, and whole steps would hop between them
OF_THE_HEAD = ('wzrost', 'szyja')  # numbers a file with a head of its own (`--baza`) reads from that head
LEAST = {k: .35 if v else -.30 for k, v in UNKNOWNS.items()}
MOST = {k: 4.0 if v else .30 for k, v in UNKNOWNS.items()}


def solve(body, uklad, skin, plain, x):
    """The field on which the tape reads the card's girths and depths."""
    names = [k for k in UNKNOWNS if k in karta.OBWODY + karta.GLEBOKOSCI]
    read = lambda pole: bodymeasure.sections(body, pole(body.points, skin), pole, abs(float(pole(np.array([[-uklad.ramie, *(pole.arm_mid[i](uklad.ramie) for i in (0, 1))]]), skin)[0, 0])))
    first = read(bodymeasure.still(uklad, plain))
    want = np.array([first[k] + (x[k] - plain[k]) for k in names])
    u = dict(UNKNOWNS)
    make = lambda u: Pole(uklad, plain, x, u, skin)
    pole, got = make(u), None
    for turn in range(ROUNDS):
        got = read(pole)
        off = want - [got[k] for k in names]
        if np.abs(off).max() <= CLOSE_CM and (np.abs(off).max() < 1e-9 or u != UNKNOWNS):
            return pole
        slope = np.empty((len(names), len(names)))
        for j, k in enumerate(names):
            more = read(make({**u, k: u[k] + .004}))
            slope[:, j] = [(more[q] - got[q]) / .004 for q in names]
        step = np.linalg.lstsq(slope, off, rcond=1e-6)[0]
        step *= min(1.0, .25 / max(np.abs(step).max(), 1e-9)) * (1.0 if turn < HALVED else .5)
        u = {k: float(np.clip(u[k] + step[names.index(k)], LEAST[k], MOST[k])) for k in u}
        pole = make(u)
    worst = max(names, key=lambda k: abs(want[names.index(k)] - got[k]))
    raise ValueError(f'ciało: {worst} {got[worst]:.1f} cm zamiast {want[names.index(worst)]:.1f}; tych wymiarów nie da się pogodzić')


def overwrite(blob, glb, accessor, rows):
    """The accessor's rows written over the old ones."""
    a = glb.json['accessors'][accessor]
    v = glb.json['bufferViews'][a['bufferView']]
    assert 'sparse' not in a and a['componentType'] == 5126 and rows.shape == (a['count'], 3)
    rows = np.ascontiguousarray(rows.astype('<f4'))
    if (rows == glb.array(accessor)).all():
        return
    start, stride = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride', 12)
    where = start + np.arange(len(rows))[:, None] * stride + np.arange(12)
    blob[where] = rows.view(np.uint8).reshape(len(rows), 12)


def places_of(glb):
    """The accessors of points and of the expressions' steps: the ones that state their limits."""
    return {at['POSITION'] for m in glb.json['meshes'] for q in m['primitives'] for at in (q['attributes'], *q.get('targets', ()))}


def resize_faces(blob, glb, k):
    """The steps of the expressions (morph targets) made `k` times longer, with the head they are of."""
    if k == 1:
        return
    for accessor in sorted({t['POSITION'] for m in glb.json['meshes'] for q in m['primitives'] for t in q.get('targets', ())}):
        a = glb.json['accessors'][accessor]
        own = {**a, **a['sparse']['values'], 'count': a['sparse']['count']} if 'sparse' in a else a
        start = glb.json['bufferViews'][own['bufferView']].get('byteOffset', 0) + own.get('byteOffset', 0)
        part = slice(start, start + own['count'] * 12)
        assert a['componentType'] == 5126 and 'byteStride' not in glb.json['bufferViews'][own['bufferView']]
        blob[part] = np.frombuffer((np.frombuffer(blob[part].tobytes(), '<f4') * np.float32(k)).tobytes(), np.uint8)


def move_bones(blob, glb, pole, skin):
    """The bones' places and the inverse binds: each joint goes where the field takes its point."""
    nodes = glb.json['nodes']
    place = {}

    def walk(i, at):
        at = at + np.array(nodes[i].get('translation', (0, 0, 0)), float)
        place[i] = at
        for c in nodes[i].get('children', ()):
            walk(c, at)
    roots = glb.json['scenes'][glb.json.get('scene', 0)]['nodes']
    for root in roots:
        walk(root, np.zeros(3))
    order = sorted(place)
    at = np.array([place[i] for i in order])
    go = dict(zip(order, pole.joints([nodes[i].get('name', '') for i in order], at, skin) - at))
    go.update({i: np.zeros(3) for i in roots})  # the figure stands where it stood
    for i in order:
        for c in nodes[i].get('children', ()):
            step = go[c] - go[i]
            if np.abs(step).max() > 1e-12:
                nodes[c]['translation'] = [float(a + b) for a, b in zip(nodes[c].get('translation', (0, 0, 0)), step)]
    for s in glb.json['skins'] if any(np.abs(v).max() > 1e-12 for v in go.values()) else ():
        a = glb.json['accessors'][s['inverseBindMatrices']]
        m = glb.array(s['inverseBindMatrices']).copy()
        m[:, 12:15] = (m[:, 12:15].astype(float) - [go[j] for j in s['joints']]).astype(np.float32)
        start = glb.json['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0)
        blob[start:start + m.nbytes] = np.frombuffer(m.astype('<f4').tobytes(), np.uint8)


def moved(glb, pole, skin):
    """(the file's bytes on the field, the smallest volume left of any point's surroundings)."""
    blob, seen, least = np.frombuffer(glb.bin, np.uint8).copy(), set(), np.inf
    for mesh in glb.json['meshes']:
        for prim in mesh['primitives']:
            at = prim['attributes']
            if at['POSITION'] in seen:
                continue
            seen.add(at['POSITION'])
            p, n = glb.array(at['POSITION']).astype(float), glb.array(at['NORMAL']).astype(float)
            q, (m, det) = pole(p, skin), pole.turned(p, n, skin)
            used = np.unique(np.concatenate([glb.array(r['indices']).ravel() for w in glb.json['meshes'] for r in w['primitives'] if r['attributes']['POSITION'] == at['POSITION']]))
            least = min(least, float(det[used].min()))
            overwrite(blob, glb, at['POSITION'], q)
            overwrite(blob, glb, at['NORMAL'], m)
    resize_faces(blob, glb, pole.head)
    move_bones(blob, glb, pole, skin)
    return blob, least


def build(cialo, base=None):
    """(the file's bytes, the field) of a card's body; `base`: the file moved, by default the template."""
    template = bodymeasure.Cialo(Glb(os.path.join(bodymeasure.MODELS, cialo['szablon'])))
    uklad = Uklad(template.joints)
    skin, plain, x = bodymeasure.levels_of(template, uklad), karta.szablon(cialo), karta.wymiary(cialo)
    pole = solve(template, uklad, skin, plain, x)
    glb = Glb(base) if base else template.glb
    cut = basewear.Kroj(basewear.Skora(template, uklad)) if cialo.get('ubranie') == 'podstawowe' else None
    was = glb.bin
    blob, least = moved(glb, pole, skin)
    if least <= 0:
        raise ValueError(f'ciało: pole składa skórę albo ubranie w sobie (objętość {least:.2f})')
    glb.bin = blob.tobytes()
    if cut:
        body = bodymeasure.Cialo(glb)
        glb.bin = basewear.wear(body, Uklad(body.joints), cut, lambda p: pole(p, skin))
    if glb.bin != was:
        for accessor in sorted(places_of(glb)):
            glb.limit(accessor)
    return pack(glb.json, glb.bin, glb.raw), pole


def main(a, card):
    try:
        data, _ = build(card['cialo'], a.baza)
    except ValueError as fault:  # numbers that cannot be built together
        print(f'{a.card}: {fault}')
        return 1
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, 'wb') as fh:
        fh.write(data)
    walks = [bodymeasure.gait(bodymeasure.Cialo(Glb(p)).joints) > GAIT for p in (a.out, os.path.join(bodymeasure.MODELS, card['cialo']['szablon']))]
    if walks[0] != walks[1]:
        print(f"uwaga: {a.card}: barki do bioder {'ponad' if walks[0] else 'poniżej'} {GAIT}, silnik da chód {'męski' if walks[0] else 'kobiecy'}, inny niż szablonowi")
    rows = [r for r in bodymeasure.table(a.out, card['cialo']) if not a.baza or r[0] not in OF_THE_HEAD]
    worst = max(rows, key=lambda r: abs(r[2] - r[1]))
    print(f'CIALO {a.out}: największa różnica {worst[0]} {worst[2] - worst[1]:+.2f} cm (karta {worst[1]:.1f})')
    return 1 if abs(worst[2] - worst[1]) > bodymeasure.OFF_CM else 0


if __name__ == '__main__':
    sys.exit(main(*ASKED[:2]))
