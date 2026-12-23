"""Builds a named character's head from its card and sets it on today's body (ADR-0132 pkt 11, E3b).

    python3 -I tools/blender/characters/head.py --out DIR/mori.vrm [--hair A|B|C] [--card chars/mori/karta.json]

Writes the VRM and, beside it, `<name>.json`: triangles against the card's limits, materials, bytes and texture memory.
Plain Python with numpy, scipy and Pillow, no Blender; two fresh runs give the same bytes (`test/test_head.py`). The file
stays out of `models/manifest.json` until the user has seen it in the game.
"""
import argparse
import io
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import collar  # noqa: E402
import donor as body  # noqa: E402
import hairpaint  # noqa: E402
import mech  # noqa: E402
import openings  # noqa: E402
import paint  # noqa: E402
from face import SHAPES, Face, ear  # noqa: E402
from glb import Glb, Writer  # noqa: E402
from hair import Hair  # noqa: E402
from headmesh import rgb, unit  # noqa: E402
from headmesh import smoothstep as ss  # noqa: E402
from sculpt import Sculpt  # noqa: E402

ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
MODELS = os.path.join(ROOT, 'packages', 'app', 'public', 'models')
HEAD, NECK, CHEST = 'J_Bip_C_Head', 'J_Bip_C_Neck', 'J_Bip_C_UpperChest'
# slot: (material's name, transparency, both sides). The engine reads the names: SKIN and HAIR are roles, and a name
# with `Face` gets no inverted hull, which would show through the eyes.
SLOTS = {'skora': ('M00_B_Face_00_SKIN', 'OPAQUE', False), 'detal': ('M00_B_Eye_Mech', 'OPAQUE', True),
         'wlosy': ('M00_B_Lock_HAIR', 'OPAQUE', False), 'szklo': ('M00_B_Glass', 'BLEND', True)}


class Placing:
    """The head's centimetres and the file's metres, by the card's `uklad`."""

    def __init__(self, g):
        u = g['uklad']
        self.k, self.y0, self.z0 = u['skala'] / 100, u['broda_mm'] / 1000, u['przod_mm'] / 1000

    def world(self, p):
        return np.stack([p[..., 0] * self.k, self.y0 + p[..., 1] * self.k, -p[..., 2] * self.k - self.z0], -1)

    def local(self, p):
        return np.stack([p[..., 0] / self.k, (p[..., 1] - self.y0) / self.k, -(p[..., 2] + self.z0) / self.k], -1)


def head_share(p):
    """How much of the skin's weight the head's bone has: all over the jaw, none under the ports (the card's `szew_szyi`)."""
    return ss(-5.5, .8, np.asarray(p, float)[:, 1])


def on_neck(p, joints, head=None):
    """The skin's weights at points: the head, the neck's bone, and under the ports the chest."""
    w = np.zeros((len(p), len(joints)))
    w[:, joints[HEAD]] = head = head_share(p) if head is None else head
    w[:, joints[CHEST]] = (1 - head) * (1 - ss(-9.5, -6.0, np.asarray(p)[:, 1]))
    w[:, joints[NECK]] = 1 - w.sum(1)
    return w


def weights(piece, joints):
    """A row over the skin's joints for every point of a piece."""
    if isinstance(piece.bone, str):
        return on_neck(piece.p, joints, np.ones(len(piece.p)) if piece.bone == 'head' else None)
    w = np.zeros((len(piece.p), len(joints)))
    w[:, joints[HEAD]], w[:, joints[NECK]] = piece.bone, 1 - piece.bone
    return w


def four(w):
    """(joints, weights) of the four largest, normalised."""
    order = np.argsort(-w, axis=1, kind='stable')[:, :4]
    v = np.take_along_axis(w, order, 1)
    return np.where(v > 0, order, 0).astype(np.uint16), (v / v.sum(1, keepdims=True)).astype(np.float32)


def build(card, cut):
    """The head's pieces and pictures: {slot: [Piece]}, {name: uint8 array}."""
    g, atlas, sculpt = card['glowa'], paint.Atlas(card), Sculpt(card['glowa'])
    face, hair = Face(sculpt, atlas), Hair(sculpt, cut)
    side = sculpt.x[::5, ::5].reshape(-1, 3)
    side = side[side[:, 0] > 4]
    from scipy.interpolate import NearestNDInterpolator
    scalp_x = NearestNDInterpolator(side[:, [2, 1]], side[:, 0])
    skin = face.skin()
    pieces = [skin, ear(g, atlas), *openings.eyes(face, skin), *openings.mouth(face, skin), *hair.pieces(), *mech.module(g, atlas),
              *mech.plates(g, scalp_x, atlas), *mech.cable(g, atlas, head_share), *mech.ports(g, atlas, head_share), *mech.glasses(g, atlas)]
    drawing = hairpaint.Drawing(hair, card['paleta'])
    colour, shade = paint.skin_picture(sculpt, card, drawing.on_skin)
    pictures = {'skora': paint.film(colour), 'cien': shade, 'detal': paint.film(paint.detail_picture(card)), 'wlosy': paint.film(drawing.picture()), 'szklo': mech.lens_picture()}
    return sculpt, pieces, pictures


def png(a):
    out = io.BytesIO()
    Image.fromarray(a).save(out, 'PNG', compress_level=9)
    return out.getvalue()


def add_mesh(writer, place, p, n, uv, w, t, targets=None, parts=None, turned=False):
    """One primitive's accessors; its triangles turned out by the normals (the way to the file mirrors the head), or when
    they are `turned` already only mirrored: the walls of the mouth look ahead with their normals, not with their sides,
    and at a sharp fold of cloth the smooth normals would turn single triangles over.

    With `parts` [(triangles from, to)] the primitives, one a part, share the points.
    """
    p, n = place.world(p).astype(np.float32), (n * [1, 1, -1]).astype(np.float32)
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    flip = turned | ((f * n[t].mean(1)).sum(1) < 0)
    t = np.where(flip[:, None], t[:, ::-1], t)
    joints, share = four(w)
    prim = {'attributes': {'POSITION': writer.array(p, 'VEC3'), 'NORMAL': writer.array(unit(n).astype(np.float32), 'VEC3'),
                           'TEXCOORD_0': writer.array(uv.astype(np.float32), 'VEC2'),
                           'JOINTS_0': writer.array(joints, 'VEC4'), 'WEIGHTS_0': writer.array(share, 'VEC4')},
            'indices': None}
    lists = lambda a, b: writer.array(t[a:b].astype(np.uint16 if len(p) < 65536 else np.uint32).reshape(-1, 1), 'SCALAR')
    if parts:
        return [{'attributes': prim['attributes'], 'indices': lists(a, b)} for a, b in parts]
    prim['indices'] = lists(0, len(t))
    if targets is not None:
        prim['targets'] = [{'POSITION': writer.array((place.world(q) - place.world(q0)).astype(np.float32), 'VEC3')} for q0, q in targets]
    return prim


def whole(pieces, joints):
    """The pieces of a slot as one skinned mesh."""
    at = np.concatenate([[0], np.cumsum([len(q.p) for q in pieces])])
    return body.Skinned(*(np.concatenate([getattr(q, k) for q in pieces]) for k in ('p', 'n', 'uv')),
                        np.concatenate([weights(q, joints) for q in pieces]), np.concatenate([q.t + o for q, o in zip(pieces, at)]))


def head_meshes(writer, place, pieces, pictures, joints):
    """The primitives the expressions move, the glass, and the hair as (material, mesh) for the body's own buffer."""
    textures = {k: writer.texture(k, png(v)) for k, v in pictures.items()}
    moving, still, hair = [], [], None
    for slot, (name, alpha, two) in SLOTS.items():
        own = [q for q in pieces if q.slot == slot]
        m, material = whole(own, joints), writer.material(name, textures[slot], textures['cien'] if slot == 'skora' else None, alpha, two)
        if slot == 'wlosy':
            hair = material, m
            continue
        morphs = slot in ('skora', 'detal')
        targets = [(m.p, np.concatenate([q.morphs.get(s, q.p) for q in own])) for s in SHAPES] if morphs else None
        prim = add_mesh(writer, place, m.p, m.n, m.uv, m.w, m.t, targets, turned=True)
        prim['material'] = material
        (moving if morphs else still).append(prim)
    return moving, still, hair


def skin_png(data, colour):
    """The donor's skin picture multiplied so that its usual tone is the card's `skin`."""
    im = Image.open(io.BytesIO(data)).convert('RGBA')
    a = np.asarray(im, float)
    solid = a[..., 3] > 200
    usual = np.median(a[solid][:, :3], axis=0)
    out = np.concatenate([a[..., :3] * paint.film(np.array(rgb(colour))) / usual, a[..., 3:]], -1).round().clip(0, 255).astype(np.uint8)
    return png(out)


def body_mesh(writer, place, src, card, sculpt, joints, hair):
    """The donor's body, a primitive a material, the shirt cut to the new neck.

    All of them and the hair share one buffer, as in the donor: the engine measures the figure by the shirt's buffer
    (`frameOf` in `model-apron.ts`), and one with the shirt alone gave an apron the size of a badge.
    """
    parts = {}
    for q in src.json['meshes'][1]['primitives']:
        name = src.json['materials'][q['material']]['name']
        if 'HAIR' in name or 'Tie' in name:
            continue
        a = {k: src.array(i).astype(float) for k, i in q['attributes'].items()}
        w = np.zeros((len(a['POSITION']), len(joints)))
        np.add.at(w, (np.arange(len(w))[:, None], a['JOINTS_0'].astype(int)), a['WEIGHTS_0'])
        m = body.Skinned(place.local(a['POSITION']), a['NORMAL'] * [1, 1, -1], a['TEXCOORD_0'], w, src.array(q['indices']).reshape(-1, 3)[:, ::-1].astype(int))
        m = m.keep(np.ones(len(m.t), bool))
        old = parts.get(name)
        parts[name] = (q['material'], body.join(old[1], m) if old else m)
    made = [hair]
    for name, (material, m) in parts.items():
        data = src.image(material)
        if 'SKIN' in name:
            m, data = body.bare(m), skin_png(data, card['paleta']['skin'])
            m.p = collar.drop_shoulders(m.p)
        if 'Tops' in name:
            arrays, _ = collar.dress(m, body.neck_radius(sculpt), np.eye(len(joints))[joints[CHEST]], lambda p: on_neck(p, joints))
            m, data = body.Skinned(*arrays), png(np.asarray(collar.paint_cloth(Image.open(io.BytesIO(data)).convert('RGBA'))))
        source = src.json['materials'][material]
        made.append((writer.material(name, writer.texture(name, data), None, source['alphaMode'], source.get('doubleSided', False)), m))
    one = made[0][1]
    for _, m in made[1:]:
        one = body.join(one, m)
    ends = np.cumsum([0] + [len(m.t) for _, m in made])
    prims = add_mesh(writer, place, one.p, one.n, one.uv, one.w, one.t, parts=list(zip(ends, ends[1:])), turned=True)
    return [{**prim, 'material': material} for prim, (material, _) in zip(prims, made)]


def vrm_block(src, writer, card, cut):
    """The VRM 0.x extension: the donor's humanoid, the new expressions, plain materials."""
    x = src.json['extensions']['VRM']
    x['meta'].update(title=f"{card['imie']} (generator, ADR-0132 E3b, włosy {cut})", texture=0)
    x['materialProperties'] = [{'name': m['name'], 'shader': 'VRM_USE_GLTFSHADER', 'renderQueue': 2000, 'floatProperties': {}, 'vectorProperties': {},
                                'textureProperties': {}, 'keywordMap': {}, 'tagMap': {}} for m in writer.json['materials']]
    for group in x['blendShapeMaster']['blendShapeGroups']:
        name = group.get('presetName')
        group['binds'] = [{'mesh': 0, 'index': SHAPES.index(name), 'weight': 100}] if name in SHAPES else []
        group['materialValues'] = []
    return {**src.json['extensions'], 'VRM': x}


def report(card, pieces, writer, data):
    """What the card and the ADR put limits on."""
    limits, count = card['glowa']['trojkaty'], {}
    for q in pieces:
        count[q.name] = count.get(q.name, 0) + len(q.t)
    pick = lambda *names: sum(count.get(n, 0) for n in names)
    groups = {'twarz_z_szyja': (pick('twarz'), limits['twarz_z_szyja']['limit']), 'wlosy': (pick('pasmo', 'czepiec'), limits['wlosy']['limit']),
              'okulary_i_wszczep': (pick('oprawka', 'szklo', 'mostek', 'zausznik', 'modul', 'plytka', 'gniazdo', 'dlawik', 'kabel', 'port'), limits['okulary_i_wszczep']['limit']),
              'ucho': (pick('ucho'), limits['ucho_cel']), 'oczy': (pick('oko', 'oczodol'), limits['poza_limitami']['oczy']), 'usta': (pick('jama', 'zeby'), None)}
    sizes = [Image.open(io.BytesIO(writer.blob[v['byteOffset']:v['byteOffset'] + v['byteLength']])).size
             for v in (writer.json['bufferViews'][im['bufferView']] for im in writer.json['images'])]
    total = sum(writer.json['accessors'][p['indices']]['count'] // 3 for m in writer.json['meshes'] for p in m['primitives'])
    gpu = sum(w * h for (w, h), im in zip(sizes, writer.json['images']) if im['name'] != 'cien') * 4 * 4 / 3
    return {'trojkaty': {k: {'jest': n, 'limit': top} for k, (n, top) in groups.items()}, 'trojkaty_razem': total, 'czesci': count,
            'materialy': len(writer.json['materials']), 'plik_MiB': round(len(data) / 2 ** 20, 2), 'tekstury_GPU_MiB': round(gpu / 2 ** 20, 2)}


def over(said):
    """The parts with more triangles than the card allows."""
    return [k for k, v in said['trojkaty'].items() if v['limit'] and v['jest'] > v['limit']]


def character(card, cut):
    """(the file's bytes, the report) of the card's character with one of the hair's cuts."""
    src = Glb(os.path.join(MODELS, card['postac']['cialo']))
    place = Placing(card['glowa'])
    joints = {src.json['nodes'][n]['name']: i for i, n in enumerate(src.json['skins'][1]['joints'])}
    sculpt, pieces, pictures = build(card, cut)
    writer = Writer({k: src.json[k] for k in ('asset', 'scene', 'scenes', 'nodes', 'extensionsUsed') if k in src.json})
    writer.json['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}]
    writer.json['skins'] = [{**s, 'inverseBindMatrices': writer.array(src.array(s['inverseBindMatrices']), 'MAT4')} for s in src.json['skins']]
    writer.json['nodes'][0]['skin'] = 1  # the donor's face hangs on a skin rooted lower down the tree; the new neck shares the body's
    moving, still, hair = head_meshes(writer, place, pieces, pictures, joints)
    figure = body_mesh(writer, place, src, card, sculpt, joints, hair)
    writer.json['meshes'] = [{'name': 'Face', 'primitives': moving, 'extras': {'targetNames': list(SHAPES)}}, {'name': 'Body', 'primitives': figure + still}]
    writer.json['extensions'] = vrm_block(src, writer, card, cut)
    data = writer.bytes()
    return data, report(card, pieces, writer, data)


def main(argv):
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('--card', default=os.path.join(HERE, 'chars', 'mori', 'karta.json'))
    args.add_argument('--hair', default='A', choices=('A', 'B', 'C'))
    args.add_argument('--out', required=True)
    a = args.parse_args(argv)
    with open(a.card, encoding='utf-8') as fh:
        card = json.load(fh)
    data, said = character(card, a.hair)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, 'wb') as fh:
        fh.write(data)
    with open(os.path.splitext(a.out)[0] + '.json', 'w', encoding='utf-8') as fh:
        json.dump(said, fh, ensure_ascii=False, indent=1)
    print(f"GLOWA {a.out}: {said['trojkaty_razem']} trójkątów, {said['materialy']} materiałów, {said['plik_MiB']} MiB; "
          + ', '.join(f"{k} {v['jest']}/{v['limit']}" for k, v in said['trojkaty'].items()))
    return 1 if over(said) else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
