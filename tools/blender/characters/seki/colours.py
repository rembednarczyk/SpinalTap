"""The cloth's colours read off the drawing, and the pictures turned into what the game shows as the drawing's (ADR-0132 E8s)."""
import numpy as np
from PIL import Image

import over
import paint
from model import pieces

# The jacket's old blue by its brightness, and the drawing's violet for it.
BLUE = (0, 30, 45, 70, 100, 160)
VIOLET = ((20, 48, 59, 104, 143, 192), (18, 44, 51, 89, 126, 179), (27, 62, 75, 123, 166, 208))
TROUSERS = 1.40, 1.37, 1.36
SASH, SASH_WORN, SASH_EDGE = (138, 122, 146), (112, 98, 120), (40, 34, 46)
SASH_ENDS, SASH_WIDE = ((-.098, 1.262), (.074, .985)), .042  # from her left shoulder to the right hip
PATCH_AT, PATCH, PATCH_EDGE, PATCH_LIGHT = .085, (112, 84, 64), (58, 42, 36), (150, 122, 96)  # metres along the strap
WARM = np.array([1.083, 1.05, 1.035])  # the face goes past what the film's table reaches: in the shade it was grey
SHADED = 1.14  # the player looks at her back in the shade more often than in the sun: the drawing's colours there


def cloth(figure):
    for name, part in figure.parts.items():
        if 'Shoes' in name:  # its picture is the knee pads' too
            a = np.asarray(part.image).astype(float)
            lit = Image.fromarray(np.concatenate([a[..., :3] * SHADED, a[..., 3:]], -1).clip(0, 255).round().astype(np.uint8), 'RGBA' if a.shape[2] == 4 else 'RGB')
            for other in figure.parts.values():
                if other.image is part.image and other is not part:
                    other.image = lit
            part.image = lit
        if 'Tops' not in name and 'Accessory_01' not in name and 'Bottoms' not in name:
            continue
        a = np.asarray(part.image).astype(float)
        c = a[..., :3]
        if 'Bottoms' in name:
            c = c * TROUSERS
        else:
            blue = ((c[..., 2] - c[..., 0]) / 14).clip(0, 1)[..., None]
            grey = c.mean(-1)
            c = c * (1 - blue) + np.stack([np.interp(grey, BLUE, v) for v in VIOLET], -1) * blue
        part.image = Image.fromarray(np.concatenate([c, a[..., 3:]], -1).clip(0, 255).round().astype(np.uint8), 'RGBA')


def sash(figure):
    """The strap across the breast: smooth, a seam by each edge, a brown patch under the lapel; the old smear goes."""
    from neckline import shirt_of
    top = figure.part('Tops')
    c, kind = over.Canvas(top), pieces(top)
    (ax, ay), (bx, by) = SASH_ENDS
    x, y, front = c.p[:, 0], c.p[:, 1], c.n[:, 2] < -.1
    long = np.hypot(bx - ax, by - ay)
    ux, uy = (bx - ax) / long, (by - ay) / long
    along, side = (x - ax) * ux + (y - ay) * uy, (x - ax) * uy - (y - ay) * ux
    off = np.abs(side)
    r, g, b = c.colour.T
    lapel = (r - b > 90) & (y > 1.165) & (r > 170)
    shirt = np.isin(kind[c.triangle], shirt_of(top, kind))
    c.lay(shirt & (b > r + 3), np.median(c.colour[shirt], axis=0) * .88)  # its painted shade had gone violet with the jacket
    violet = np.median(c.colour[front & (y > 1.0) & (b > r + 6) & (r > 80)], axis=0)
    smear = front & (along > -.035) & (along < long + .08) & (off < .085) & ~lapel & ~shirt & (y > .964) & ((r - violet[0] > 8) & (b - violet[2] > 8) | (r - b > 12))
    here = front & (along > 0) & (along < long) & ~lapel & ~shirt
    c.lay(smear | (here & (off < .060) & ~((b > r + 6) & (r < 125))), violet)
    band = here & (off < SASH_WIDE / 2)
    c.lay(band, SASH)
    c.lay(band & (np.abs(off - SASH_WIDE / 2 + .0050) < .0006), SASH_WORN)
    c.lay(here & (np.abs(off - SASH_WIDE / 2) < .0013), SASH_EDGE)
    # The patch: a brown tag sewn on, with two rows of print.
    u, v = np.abs(side), np.abs(along - PATCH_AT)
    c.lay(here & (u < .0155) & (v < .0310), PATCH_EDGE)
    tag = here & (u < .0143) & (v < .0298)
    c.lay(tag, PATCH)
    c.lay(tag & (np.maximum(u - .0118, v - .0273) > -.0004) & (np.maximum(u - .0118, v - .0273) < .0004) & (np.sin(along * 1900 + side * 1900) > -.2), PATCH_LIGHT)
    for k, wide in ((-.012, .0085), (-.006, .0060), (.010, .0085)):
        c.lay(tag & (np.abs(along - PATCH_AT - k) < .0013) & (u < wide), PATCH_EDGE)
    c.done()


def filmed(figure):
    """Every picture once; `paint.film` knows how the game darkens a file's colours."""
    done = {}
    for part in figure.parts.values():
        key = id(part.image)
        if key not in done:
            a = np.asarray(part.image.convert('RGBA'))
            seen = paint.film(a[..., :3].copy())
            if 'SKIN' in part.name:
                much = np.interp(a[..., :1], (240, 255), (.25, 1))
                seen = np.round(seen * (1 + much * (WARM - 1))).clip(0, 255)
            done[key] = part.image, Image.fromarray(np.concatenate([seen, a[..., 3:]], -1).astype(np.uint8), 'RGBA')
        part.image = done[key][1]
