"""Twelve materials of the old file as the five a figure may have (ADR-0132 E8s): skin with the face, hair, top, trousers, and one without a role.

Pictures are moved, not painted anew: a place is a corner of the shared picture and a scale; the parts keep their meshes, so expressions stay the face's.
"""
import numpy as np
from PIL import Image

from model import Part

SIZE = 2048
REST = 'F00_B_Eye_Mech'  # like Mori's: no role the game reads from a name, so nothing dyes the eyes, the metal or the boots
# part: (corner in the shared picture, scale, box of its own picture that it uses)
SKIN_AT = {'Face_00_SKIN': ((512, 432), .5, (0, 0, 2048, 1800))}  # the middle of the skin's picture is the trunk's, which nobody sees
REST_AT = {'Shoes_01': ((0, 0), 1, (0, 0, 1024, 1024)), 'Accessory_02': ((0, 0), 1, (0, 0, 1024, 1024)), 'Accessory_01': ((1024, 0), 1, (0, 0, 1024, 1024)),
           'EyeWhite': ((0, 1024), 1, (0, 60, 1024, 480)), 'EyeIris': ((0, 1444), 1, (0, 110, 1024, 400)), 'Accessory_03': ((0, 1734), 1, (0, 0, 1024, 314)), 'FaceEyeline': ((1024, 1024), 1, (0, 0, 1024, 1024))}


def placed(picture, part, spot):
    """Puts a part's picture into the shared one and moves the part's places there."""
    (x, y), k, (left, top, right, low) = spot
    own = part.image.crop((left, top, right, low))
    own = own.resize((round(own.width * k), round(own.height * k)), Image.LANCZOS) if k != 1 else own
    texel = part.uv * part.image.size
    if (texel < (left, top)).any() or (texel > (right, low)).any():
        raise ValueError(f'{part.name}: {texel.min(0).round()} do {texel.max(0).round()} poza wycinkiem {spot[2]}')
    picture.paste(own, (x, y))
    part.uv = ((texel - (left, top)) * k + (x, y)) / SIZE


def one(parts, name, image, alpha):
    """Parts of one mesh as one part."""
    first = np.cumsum([0] + [len(q.p) for q in parts])
    join = lambda key: np.concatenate([getattr(q, key) for q in parts])
    targets = [np.concatenate(d) for d in zip(*(q.targets for q in parts))]
    return Part(join('p'), join('n'), join('uv'), join('j'), join('w'), np.concatenate([q.t + o for q, o in zip(parts, first)]), image, name, parts[0].mesh, alpha, True, targets)


def merged(figure):
    parts = figure.parts
    skin, face = figure.part('Body_00_SKIN'), figure.part('Face_00_SKIN')
    common = skin.image.convert('RGBA')
    placed(common, face, SKIN_AT['Face_00_SKIN'])
    rest = Image.new('RGBA', (SIZE, SIZE), (60, 60, 66, 255))
    groups = {}
    for key, spot in REST_AT.items():
        part = figure.part(key)
        placed(rest, part, spot)
        groups.setdefault(part.mesh, []).append(part)
    made = {'twarz': one([face], skin.name, common, 'OPAQUE'), 'cialo': one([skin], skin.name, common, 'OPAQUE'), 'wlosy': figure.part('HAIR'), 'gora': figure.part('Tops'), 'dol': figure.part('Bottoms')}
    for key in ('gora', 'dol'):
        made[key].alpha = 'OPAQUE'  # no hole in them
    made |= {f'reszta {mesh}': one(group, REST, rest, 'MASK') for mesh, group in groups.items()}
    parts.clear()
    parts.update(made)


FITTED = {'SKIN': 1536, 'Tops': 1536, REST: 1536, 'HAIR': 512}  # pixels a side: with these the cast's pictures stay within the 300 MiB of the graphics card (`model-release.test.ts`)


def fitted(figure):
    """Pictures no finer than the game can show, the colour of a hole kept out of its edge. BOX: softer filters blur the lines into colours that doubled the file."""
    done = {}
    for part in figure.parts.values():
        size = next((n for key, n in FITTED.items() if key in part.name), None)
        if size is None:
            continue
        if id(part.image) not in done:
            a = np.asarray(part.image.convert('RGBA')).astype(np.float32)
            solid = a[..., 3:] / 255
            bands = [np.asarray(Image.fromarray(b).resize((size, size), Image.BOX)) for b in np.moveaxis(np.concatenate([a[..., :3] * solid, solid], -1), -1, 0)]
            cover = bands[3].clip(0, 1)
            colour = np.stack(bands[:3], -1) / np.maximum(cover, 1 / 255)[..., None]
            colour = Image.fromarray(colour.round().clip(0, 255).astype(np.uint8))
            if 'SKIN' not in part.name:  # flat colours with lines: few are enough, and the file stays under 2 MiB
                colour = colour.quantize(256, dither=Image.Dither.NONE).convert('RGB')
            done[id(part.image)] = part.image, Image.merge('RGBA', (*colour.split(), Image.fromarray((cover * 255).round().astype(np.uint8))))
        part.image = done[id(part.image)][1]
