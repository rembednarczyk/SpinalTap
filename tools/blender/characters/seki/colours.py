"""The cloth's colours read off the drawing, and the pictures turned into what the game shows as the drawing's (ADR-0132 E8s)."""
import numpy as np
from PIL import Image

import over
import paint

# The jacket's old blue by its brightness, and the drawing's violet for it.
BLUE = (0, 30, 45, 70, 100, 160)
VIOLET = ((20, 48, 59, 104, 143, 192), (18, 44, 51, 89, 126, 179), (27, 62, 75, 123, 166, 208))
TROUSERS = 1.06, 1.12, 1.06
SASH, SASH_WORN, SASH_EDGE = (138, 122, 146), (112, 98, 120), (40, 34, 46)
SASH_ENDS, SASH_WIDE = ((-.098, 1.262), (.074, .985)), .042  # from her left shoulder to the right hip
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
    """The strap across the breast as one band with two edges, in place of the old smear."""
    c = over.Canvas(figure.part('Tops'))
    (ax, ay), (bx, by) = SASH_ENDS
    x, y, front = c.p[:, 0], c.p[:, 1], c.n[:, 2] < -.1
    long = np.hypot(bx - ax, by - ay)
    ux, uy = (bx - ax) / long, (by - ay) / long
    along, off = (x - ax) * ux + (y - ay) * uy, np.abs((x - ax) * uy - (y - ay) * ux)
    r, g, b = c.colour.T
    lapel = (r - b > 90) & (y > 1.165) & (r > 170)
    shirt = (np.abs(r - b) < 45) & (r > 135) & (y > 1.17) & (x > -.040)
    here = front & (along > 0) & (along < long) & ~lapel & ~shirt
    old = here & (off < .060) & ~((b > r + 6) & (r < 125))
    c.lay(old, [np.interp(100, BLUE, v) for v in VIOLET])
    band = here & (off < SASH_WIDE / 2)
    c.lay(band, SASH)
    grain = np.sin(along * 210 + 2.2 * np.sin(off * 400)) * np.sin(along * 67 + off * 300)
    c.lay(band & (grain > .72), SASH_WORN)
    c.lay(band & (np.abs(off - SASH_WIDE / 2 + .0055) < .0006), SASH_WORN)
    c.lay(here & (np.abs(off - SASH_WIDE / 2) < .0013), SASH_EDGE)
    c.done()


def filmed(figure):
    """Every picture once; `paint.film` knows how the game darkens a file's colours."""
    done = {}
    for part in figure.parts.values():
        key = id(part.image)
        if key not in done:
            a = np.asarray(part.image.convert('RGBA'))
            done[key] = part.image, Image.fromarray(np.concatenate([paint.film(a[..., :3].copy()), a[..., 3:]], -1).astype(np.uint8), 'RGBA')
        part.image = done[key][1]
