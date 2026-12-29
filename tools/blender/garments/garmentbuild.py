"""Garments sewn on a card's body, as a file (ADR-0132 E3e).

    python3 -I tools/blender/garments/garmentbuild.py --card chars/<id>/karta.json --ubrania koszula,spodnie[,fartuch] --out FILE.vrm
        [--baza HEAD.vrm] [--cale] [--polaczone] [--bez-wyciec] [--plachta lancuszki-rzad|stala] [--tkanki]

Every garment is a mesh of its own, in the order of the layers from the skin; `--polaczone` writes them as one, for a crowd, with the same look.
What nobody sees under a higher layer is left out, unless `--bez-wyciec`. `--plachta`: how the apron's loose sheet moves: on chains of bones the engine moves as
cloth (`chains.py`), or with the legs as it has learnt (`stala`: to compare with, and in one mesh, where it is the only one). `--cale` (E4): a whole figure, its
head sewn to the skin (`neckseam.py`), its hands the body's (`hands.py`), and only what is used in the file. `--tkanki` (E3d): the soft
tissue of a grown body gets bones that lag behind it a little (`tkanki.py`). Beside the file: `<name>.json` with the triangles a layer.
The game takes nothing from here yet: the file is for the preview and the tests.
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'characters')]
import gcard  # noqa: E402
import karta  # noqa: E402

CHAINS, STILL = PLACHTY = 'lancuszki-rzad', 'stala'


def asked(argv):
    """(the arguments, the body's card, what is wrong): plain Python, so a refusal needs no numpy."""
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('--card', required=True)
    args.add_argument('--ubrania', required=True)
    args.add_argument('--out', required=True)
    args.add_argument('--baza')
    args.add_argument('--cale', action='store_true')
    args.add_argument('--polaczone', action='store_true')
    args.add_argument('--bez-wyciec', action='store_true')
    args.add_argument('--plachta', choices=PLACHTY)
    args.add_argument('--tkanki', action='store_true')
    a = args.parse_args(argv)
    card, elements, garments, a.materials = karta.wczytaj(a.card), gcard.read('elements'), gcard.read('garments'), gcard.read('materials')
    faults = gcard.faults(elements, garments, a.materials) + (karta.sprawdz(card) if card.get('cialo') else ['karta nie ma sekcji `cialo`'])
    names = a.ubrania.split(',')
    faults += [f'ubrania {k} nie ma w bibliotece' for k in names if k not in garments]
    if a.cale and not (a.baza and card.get('glowa') and 'buty' in names and 'koszula' in names):
        faults.append('--cale: cała postać ma głowę z karty (--baza), koszulę i buty')
    able = {'fartuch', 'plaszcz'} & set(names) and not a.polaczone
    if a.plachta == CHAINS and not able:
        faults.append('--plachta: łańcuszki mają tylko fartuch i płaszcz, w pliku z osobnymi warstwami')
    a.plachta = a.plachta or (CHAINS if able else STILL)
    if not faults:
        a.garments = sorted((garments[k] for k in names), key=lambda g: g['warstwa'])
    return a, card, elements, faults


if __name__ == '__main__':
    ASKED = asked(sys.argv[1:])
    if ASKED[3]:
        print('\n'.join(ASKED[3]))
        sys.exit(1)

import numpy as np  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

import apron  # noqa: E402
import basewear  # noqa: E402
import bodybuild  # noqa: E402
import bodymeasure  # noqa: E402
import chains  # noqa: E402
import coatchains  # noqa: E402
import donor  # noqa: E402
import finish  # noqa: E402
import hands  # noqa: E402
import head  # noqa: E402
import layers  # noqa: E402
import neckseam  # noqa: E402
import pieces  # noqa: E402
import tailor  # noqa: E402
import tkanki  # noqa: E402
import whole  # noqa: E402
from bodywarp import Uklad  # noqa: E402
from glb import Glb, pack  # noqa: E402
from sculpt import Sculpt  # noqa: E402

NECK = -.13, -3.07, -.99  # where the neck's joint lies in the collar's centimetres (`collar.py`): in the template Mori's head was made on
MORI = os.path.join(HERE, '..', 'characters', 'chars', 'mori', 'karta.json')
CLOTHES = ('Tops', 'Bottoms', 'Tie')
SHAFT = .02  # metres under a boot's upper edge from which on down its foot is out of sight
WHOLE = {'razem': 20000}  # triangles of a whole figure (ADR-0132)


class Miejsce:
    """The collar's centimetres on another template: from the neck's joint, as large as its neck is long."""

    def __init__(self, at, mori):
        self.k = mori.k * np.linalg.norm(at['Head'] - at['Neck']) / .09027
        self.at = at['Neck']

    def world(self, p):
        return self.at + (np.asarray(p) - [0, NECK[1], NECK[2]]) * self.k * [1, 1, -1]

    def local(self, p):
        return (np.asarray(p) - self.at) / self.k * [1, 1, -1] + [0, NECK[1], NECK[2]]


def figure(card, base):
    """(the body's file as `Glb`, `tailor.Postac`) of a card; `base`: a file with a head of the generator's."""
    data, pole = bodybuild.build(card['cialo'], base)
    glb = object.__new__(Glb)
    glb.__dict__.update(unpacked(data))
    template = bodymeasure.Cialo(Glb(os.path.join(bodymeasure.MODELS, card['cialo']['szablon'])))
    uklad = Uklad(template.joints)
    skin = bodymeasure.levels_of(template, uklad)
    mori = head.Placing(karta.wczytaj(MORI)['glowa'])
    joints = {n: i for i, n in enumerate(template.names)}
    own = dict(card.get('postac', {}).get('ubranie', {}))
    if card.get('glowa'):
        own.update(szyja=donor.neck_radius(Sculpt(card['glowa'])), skora=lambda p: head.on_neck(p, joints))
    place = mori if card['cialo']['szablon'] == 'ganger.vrm' else Miejsce(uklad.at, mori)
    body = bodymeasure.Cialo(glb)
    assert body.names == template.names
    done, neck = Uklad(body.joints), None
    if card.get('glowa'):
        p, t = max(((glb.array(at['POSITION']).astype(float), t) for name, at, t, number in body.parts if 'SKIN' in name and number != bodymeasure.BODY), key=lambda x: len(x[1]))
        neck = p, t[p[t][:, :, 1].max(1) < done.at['Neck'][1] - .005]
    return glb, body, tailor.Postac(template, uklad, lambda p: pole(p, skin), done, place, own, neck)


def unpacked(data):
    """The fields of a `Glb` from a file's bytes."""
    n = int.from_bytes(data[12:16], 'little')
    tree = json.loads(data[20:20 + n])
    return {'raw': data[20:20 + n], 'json': tree, 'bin': data[28 + n:], 'nodes': {node.get('name'): i for i, node in enumerate(tree['nodes'])}}


def cut_away(who, sewn, body, whole):
    """What is seen of the layers `sewn` = [(garment, {name: Element})] and of the skin's primitives: ([the skin's triangles left], the numbers of the report)."""
    glb = body.glb
    skins = [q for m in (glb.json['meshes'][bodymeasure.BODY],) for q in m['primitives'] if 'SKIN' in glb.json['materials'][q['material']]['name']]
    tris = [glb.array(q['indices']).reshape(-1, 3).astype(int) for q in skins]
    said = {'skora': {'bylo': sum(map(len, tris))}}
    if whole:
        return skins, tris, said
    tight = [e for g, made in sewn if g['warstwa'] < 30 for n, e in made.items() if n.startswith(('przod', 'plecy', 'rekaw', 'mankiet', 'karczek', 'nogawki'))]
    belt = who.belt
    edge = layers.openings(tight, (belt - .12, belt + .01))
    arm, hip = who.s.at['UpperArm'], who.s.at['UpperLeg']
    safe = np.select([edge[:, 1] < hip[1] - .2, np.abs(edge[:, 0]) > abs(arm[0]) + .05], [layers.LEG, layers.CUFF], layers.SAFE)
    p, n = body.points, glb.array(body.at['NORMAL']).astype(float)
    left = [t[~layers.hidden(p, t, n, tight, edge, safe)] for t in tris]
    left = [t[~layers.apart(p, t, edge, tight, safe)] for t in left]
    boots = [e.p for g, made in sewn if g['klucz'] == 'buty' for e in made.values()]
    if boots:
        left = [t[(p[t][:, :, 1] > max(q[:, 1].max() for q in boots) - SHAFT).any(1)] for t in left]
    over = next((made for g, made in sewn if g['klucz'] == 'plaszcz'), None)
    if over:
        left = under_coat(who, sewn, over, p, left, n)
    for i, (_, made) in enumerate(sewn):  # of the cloth only what lies deep under a sheet that hangs from the chest: a skirt swings away from the legs
        bibs = [sheet(made_['przod']) for g, made_ in sewn[i + 1:] if g['klucz'] == 'fartuch']
        for name, e in made.items():
            for lid in bibs:
                deep = lid.p[(lid.edge <= .0011) | (lid.p[:, 1] < belt)]
                layers.compact(e, layers.hidden(e.p, e.t, e.n, [lid], deep, layers.UNDER_BIB))
    return skins, left, said


def under_coat(who, sewn, over, p, tris, n):
    """The skin's triangles `tris` left under the coat `over`, and the shirt under it cut down in place: what lies deep behind its edges. The trousers stay whole, for the flaps swing."""
    cover = [e for k, e in over.items() if k.startswith(('przod', 'plecy', 'rekaw'))]
    edge = layers.openings(cover, (0, 0))
    safe = np.where(np.abs(edge[:, 0]) > abs(who.s.at['LowerArm'][0]), layers.CUFF, np.where(edge[:, 1] < who.belt - .02, layers.LEG, layers.UNDER_COAT))
    for g, made in sewn:
        if g['warstwa'] < 20:
            for name, e in made.items():  # the sleeves lie in the coat's own from the armhole to the wrist
                layers.compact(e, np.full(len(e.t), True) if name.startswith(('rekaw', 'mankiet')) else layers.hidden(e.p, e.t, e.n, cover, edge, safe))
    return [t[~layers.hidden(p, t, n, cover, edge, safe)] for t in tris]


def sheet(e):
    """The front of an apron."""
    return tailor.Element(e.name, e.role, e.p, e.n, e.w, e.t[(e.t < apron.face()).all(1)], e.edge)


def softened(blob, body, who):
    """The skin under the clothes takes the weights the clothes were cut with (`basewear.Kroj`), or a raised arm would leave its sleeve."""
    own = np.unique(body.t)
    far, k = cKDTree(who.s.p).query(body.points[own])
    here = (far < .003) & who.cut.under[k]
    for name, rows in zip(('JOINTS_0', 'WEIGHTS_0'), basewear.four(who.cut.skin_w[k[here]])):
        basewear.put(blob, body.glb, body.at[name], own[here], rows)


def over_neck(sewn):
    """The shirt's cloth round the neck and the shoulders as one mesh: (points, triangles, weights)."""
    own = pieces.Pod([e for _, made in sewn for n, e in made.items() if n in ('karczek', 'przod', 'plecy') and e.role == 'top'])
    return own.p, own.t, own.w


def skin_arrays(blob, glb, p, n, uv, bones, w, t):
    """The skin written as arrays of its own: (attributes, indices)."""
    rows = {'POSITION': (p, '<f4', 'VEC3'), 'NORMAL': (n, '<f4', 'VEC3'), 'TEXCOORD_0': (uv, '<f4', 'VEC2'), 'JOINTS_0': (bones, '<u2', 'VEC4'), 'WEIGHTS_0': (w, '<f4', 'VEC4')}
    out = {k: accessor(blob, glb, np.ascontiguousarray(x.astype(kind)), width) for k, (x, kind, width) in rows.items()}
    return out, accessor(blob, glb, t.astype('<u4').reshape(-1, 1), 'SCALAR')


def glb_reader(tree, blob):
    """`Glb.array` over a file still being written."""
    glb = object.__new__(Glb)
    glb.json, glb.bin = tree, bytes(blob)
    return glb.array


def layer_name(g):
    """The node of a garment's own layer in the file."""
    return f"Ubranie_{g['warstwa']}_{g['klucz']}"


def added(blob, glb, elements, columns, loose=None, joints=12):
    """The attributes and the indices of the elements as one primitive, their arrays at the buffer's end; `loose`: {an element's id: (which of its points hang on
    the chains, their weights over the new bones)}."""
    at = np.cumsum([0] + [len(e.p) for e in elements])
    bones, weights = basewear.four(np.concatenate([e.w for e in elements]))
    n = np.concatenate([e.n for e in elements])
    n = n / np.linalg.norm(n, axis=1, keepdims=True)
    rows = {'POSITION': (np.concatenate([e.p for e in elements]), '<f4', 'VEC3'), 'NORMAL': (n, '<f4', 'VEC3'),
            'TEXCOORD_0': (np.concatenate([layers.drawn(e, columns) for e in elements]), '<f4', 'VEC2'), 'JOINTS_0': (bones, '<u2', 'VEC4'), 'WEIGHTS_0': (weights, '<f4', 'VEC4')}
    if loose:
        rows.update(chains.eight(elements, loose, bones, weights, joints))
    out = {k: accessor(blob, glb, np.ascontiguousarray(x.astype(kind)), width) for k, (x, kind, width) in rows.items()}
    return out, accessor(blob, glb, np.concatenate([e.t + o for e, o in zip(elements, at)]).astype('<u4').reshape(-1, 1), 'SCALAR')


def accessor(blob, glb, x, width):
    entry = {'bufferView': basewear._grow(blob, glb, x.tobytes()), 'componentType': {'<f4': 5126, '<u2': 5123, '<u4': 5125}[x.dtype.str], 'count': len(x), 'type': width}
    if width == 'VEC3':
        entry.update(min=[float(v) for v in x.min(0)], max=[float(v) for v in x.max(0)])
    glb.json['accessors'].append(entry)
    return len(glb.json['accessors']) - 1


def dressed(card, garments, elements, materials, base=None, every=False, one=False, cloth=STILL, entire=False, tissue=False):
    """(the file's bytes, the report) of the body in the garments, from the skin outwards."""
    glb, body, who = figure(card, base)
    own_hands = hands.fitted(glb, body) if entire else None
    sewn, worn = [], []
    for g in garments:
        made = tailor.dress(who, g, elements, materials, who.card, worn)
        sewn.append((g, made))
        worn += made.values()
    layers.shaded(sewn)
    count = {g['klucz']: {n: len(e.t) for n, e in made.items()} for g, made in sewn}
    seam = neckseam.sewn(glb, body, finish.face_of(glb), over_neck(sewn)) if entire else None
    skins, left, said = cut_away(who, sewn, body, every)
    if entire:
        near = np.isin(body.t, np.concatenate(seam['loop'])).any(1) & (np.abs(body.points[body.t][:, :, 0]) < neckseam.WIDE).all(1)  # a ring of the skin stays under the belt that comes from the neck
        left[0] = np.unique(np.concatenate([left[0], body.t[near]]), axis=0)
    said['skora']['zostalo'] = sum(map(len, left))
    blob, tree, loose, joints = bytearray(glb.bin), glb.json, None, 12
    if cloth == CHAINS:
        hangs, own = next((g, made) for g, made in sewn if g['klucz'] in ('fartuch', 'plaszcz'))
        places, material = [body.joints[n] for n in who.names], materials[hangs['tkanina']]
        if hangs['klucz'] == 'plaszcz':
            entries, new, loose, joints = coatchains.hung(who, own, places, material, 'Ubranie' if one else layer_name(hangs))
        else:
            entry, new, loose = chains.hung(who, sewn, places, material)
            entries = [entry]
        chains.boned(blob, glb, bodymeasure.BODY, new, accessor)
        tree['extras'] = {**tree.get('extras', {}), 'sheets': entries}
    mesh = tree['meshes'][bodymeasure.BODY]
    softened(blob, body, who)
    kind = lambda q: tree['materials'][q['material']]['name']
    shod = any(g['klucz'] == 'buty' for g, _ in sewn)
    materials = {k: next(q['material'] for q in mesh['primitives'] if k in kind(q)) for k in (('Tops', 'Bottoms', 'Shoes') if shod else ('Tops', 'Bottoms'))}
    mesh['primitives'] = [q for q in mesh['primitives'] if not any(k in kind(q) for k in ((*CLOTHES, 'Shoes') if shod else CLOTHES))]
    for q, t in zip(skins, left):
        if len(t) < tree['accessors'][q['indices']]['count'] // 3:
            q['indices'] = accessor(blob, glb, t.astype('<u4').reshape(-1, 1), 'SCALAR')
    mesh['primitives'] = [q for q in mesh['primitives'] if tree['accessors'][q['indices']]['count']]
    if entire:
        glb.bin = bytes(blob)
        finish.head(blob, glb, seam)
        arrays = finish.skin(glb, body, skins, left, seam)
        q = skins[0]
        mesh['primitives'] = [q] + [x for x in mesh['primitives'] if not any(x is y for y in skins)]
        q['attributes'], q['indices'] = skin_arrays(blob, glb, *arrays)
        said['skora']['zostalo'], said['dlonie'] = len(arrays[5]), own_hands
    colours = {r: c for g, _ in sewn if g['klucz'] != 'buty' for r, c in g['kolory'].items()}
    stitch = {e.get('rola', elements[e['element']]['rola']): elements[e['element']]['szew'].get('sciegi_mm') for g, _ in sewn for e in g['elementy']}
    if entire:
        for name, prims in written_whole(blob, glb, who, sewn, stitch, loose, joints, said):
            tree['meshes'].append({'name': name, 'primitives': prims})
            tree['nodes'].append({'name': name, 'mesh': len(tree['meshes']) - 1, 'skin': bodymeasure.BODY})
            tree['scenes'][tree.get('scene', 0)]['nodes'].append(len(tree['nodes']) - 1)
        return closed(tree, blob, who, sewn, said, count)
    png, columns = layers.picture(colours, stitch)
    boots = next((g for g, _ in sewn if g['klucz'] == 'buty'), None)
    leather, own_columns = layers.picture(boots['kolory'], stitch) if boots else (None, None)  # a picture of their own: the clothes' has no column free
    for name, number in materials.items():
        basewear.pictured(blob, glb, number, f'ubranie-{name}', leather if name == 'Shoes' else png)
    of = {(g['klucz'], e['id']): e.get('material', elements[e['element']]['material']) for g, _ in sewn for e in g['elementy']}
    groups = [('Ubranie', [(g, sewn_) for g, sewn_ in sewn])] if one else [(layer_name(g), [(g, made)]) for g, made in sewn]
    for name, inside in groups:
        prims = []
        for k, number in materials.items():
            own = [(n, e) for g, made in inside for n, e in made.items() if of.get((g['klucz'], n), 'Tops') == k and len(e.t)]
            if own:
                at, indices = added(blob, glb, [e for _, e in own], own_columns if k == 'Shoes' else columns, loose if any(g['klucz'] in ('fartuch', 'plaszcz') for g, _ in inside) else None, joints)
                prims.append({'attributes': at, 'indices': indices, 'material': number, 'extras': {'elementy': [[n, len(e.t)] for n, e in own]}})
        tree['meshes'].append({'name': name, 'primitives': prims})
        tree['nodes'].append({'name': name, 'mesh': len(tree['meshes']) - 1, 'skin': bodymeasure.BODY})
        tree['scenes'][tree.get('scene', 0)]['nodes'].append(len(tree['nodes']) - 1)
    if tissue:
        said['tkanki'] = tkanki.dolozone(tree, blob, lambda i: glb_reader(tree, blob)(i), lambda x, width: accessor(blob, glb, x, width), bodymeasure.BODY, card, garments, Uklad(body.joints), body.points)
    return closed(tree, blob, who, sewn, said, count, entire)


def written_whole(blob, glb, who, sewn, stitch, loose, joints, said):
    """The figure in one picture (`whole.py`): [(a layer's name, its primitives)]."""
    rows, said['atlas'], said['zle_wagi'] = whole.written(glb.json, blob, glb_reader(glb.json, blob), who, sewn, stitch, layer_name, loose, joints)
    return rows


def closed(tree, blob, who, sewn, said, count, entire=True):
    """(the file's bytes, the report): the numbers of the layers, and a whole figure without what nothing uses."""
    tree['buffers'] = [{'byteLength': len(blob) + -len(blob) % 4}]
    said['warstwy'] = {g['klucz']: {'warstwa': g['warstwa'], 'bylo': sum(count[g['klucz']].values()), 'zostalo': sum(len(e.t) for e in made.values()), 'limit': g['limit_trojkatow'],
                                    'elementy': {n: [count[g['klucz']][n], len(e.t)] for n, e in made.items()}} for g, made in sewn}
    said['materialy'] = len({q['material'] for m in tree['meshes'] for q in m['primitives']})
    said['pasek_m'] = round(float(who.belt), 4)
    if entire:
        wrong, said['trojkaty'] = finish.faults(tree, glb_reader(tree, blob), WHOLE)
        wrong = said.pop('zle_wagi') + wrong
        if wrong:
            raise ValueError('; '.join(wrong))
        return pack(*finish.compacted(tree, bytes(blob))), said
    return pack(tree, bytes(blob) + b'\0' * (-len(blob) % 4)), said


def main(a, card, elements):
    try:
        data, said = dressed(card, a.garments, elements, a.materials, a.baza, a.bez_wyciec, a.polaczone, a.plachta, a.cale, a.tkanki)
    except ValueError as fault:
        print(f'{a.card}: {fault}')
        return 1
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, 'wb') as fh:
        fh.write(data)
    with open(os.path.splitext(a.out)[0] + '.json', 'w', encoding='utf-8') as fh:
        json.dump(said, fh, ensure_ascii=False, indent=1)
    over = [f"{k}: {v['bylo']} trójkątów, limit {v['limit']}" for k, v in said['warstwy'].items() if v['bylo'] > v['limit']]
    print(f"UBRANIE {a.out}: skóra {said['skora']['bylo']} -> {said['skora']['zostalo']}, " + ', '.join(f"{k} {v['bylo']} -> {v['zostalo']}" for k, v in said['warstwy'].items()) + ''.join('\n' + o for o in over))
    return 1 if over else 0


if __name__ == '__main__':
    sys.exit(main(*ASKED[:3]))
