"""The cloth's colours read off the drawing, and the pictures turned into what the game shows as the drawing's (ADR-0132 E8s)."""
import numpy as np
from PIL import Image

import paint

# The jacket's old blue by its brightness, and the drawing's violet for it.
BLUE = (0, 30, 45, 70, 100, 160)
VIOLET = ((20, 48, 58, 102, 140, 190), (19, 46, 54, 92, 130, 182), (26, 60, 72, 120, 162, 205))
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
            c = c * (1.17, 1.19, 1.18)
        else:
            blue = ((c[..., 2] - c[..., 0]) / 14).clip(0, 1)[..., None]
            grey = c.mean(-1)
            c = c * (1 - blue) + np.stack([np.interp(grey, BLUE, v) for v in VIOLET], -1) * blue
        part.image = Image.fromarray(np.concatenate([c, a[..., 3:]], -1).clip(0, 255).round().astype(np.uint8), 'RGBA')


def filmed(figure):
    """Every picture once; `paint.film` knows how the game darkens a file's colours."""
    done = {}
    for part in figure.parts.values():
        key = id(part.image)
        if key not in done:
            a = np.asarray(part.image.convert('RGBA'))
            done[key] = part.image, Image.fromarray(np.concatenate([paint.film(a[..., :3].copy()), a[..., 3:]], -1).astype(np.uint8), 'RGBA')
        part.image = done[key][1]
