"""The face of a rebuilt wheel taken from the source car's own wheel (`city_vehicle_looks`, a look's `rim: 'source'`):
the source's tyre, rim and hub seen along the axle from outside, drawn into the skin's wheel cell, so the close-up
wears the source's own wheel (the Datsun 240K GT's of 4.12, its eight-hole racing rims with the four-bladed centre)
on the rebuilt solid of revolution instead of a drawn one (`city_vehicle_trims.fuchs`, the 930's).

An orthographic view (as `city_vehicle_atlas.planar_uv` maps the wheel's face: z across, y down, the wheel's radius
to the image's edge; the same image on both sides, as a mirrored car's wheels are), painter's order by depth along
the axle, each triangle's flat colour (its material's base colour in sRGB) shaded by its normal against a light from
the upper front, supersampled four times. Deterministic: no random state, a stable sort.

Usage: from city_vehicle_looks; `python3 -I tools/city_vehicle_rim.py` runs the self-test.
"""
import numpy as np
from PIL import Image, ImageDraw

SUPER = 4
# The light, seen from outside the wheel (x toward the eye): from above and ahead.
LIGHT = np.array([0.55, 0.6, 0.35])


def face(P, N, colors, axle, radius, outward, size=256):
    """Float RGB [size, size, 3] of the triangles P [T, 3, 3] (normals N [T, 3, 3], sRGB colours [T, 3]) seen along
    x from the `outward` side (+1 or -1) of the wheel at `axle` with `radius`: the image's middle the axle, its edge
    the radius; the background (outside the wheel) the darkest colour present."""
    n = size * SUPER
    img = Image.new('RGB', (n, n), tuple(int(c * 255) for c in np.min(colors, 0)))
    d = ImageDraw.Draw(img)
    # As the rebuilt wheel's UVs map its face (`planar_uv`, by position): z across whichever side it is seen from.
    u = ((P[..., 2] - axle[2]) / (2 * radius) + 0.5) * n
    v = (0.5 - (P[..., 1] - axle[1]) / (2 * radius)) * n
    light = LIGHT * np.array([outward, 1, 1])
    light = light / np.linalg.norm(light)
    lit = np.clip(np.einsum('ij,j->i', N.mean(1) / np.maximum(np.linalg.norm(N.mean(1), axis=-1, keepdims=True), 1e-9), light), 0, 1)
    shade = 0.55 + 0.45 * lit
    for k in np.argsort(P.mean(1)[:, 0] * outward, kind='stable'):
        col = tuple(int(c) for c in np.clip(colors[k] * shade[k] * 255, 0, 255))
        d.polygon([(u[k, t], v[k, t]) for t in range(3)], fill=col)
    small = img.resize((size, size), Image.BOX)
    return np.asarray(small).astype(np.float64) / 255


if __name__ == '__main__':
    # A disc facing +x at the axle (bright) over a larger dark one behind it: the middle bright, the corner dark.
    a = np.linspace(0, 2 * np.pi, 17)
    disc = lambda x, r: np.array([[(x, 0, 0), (x, r * np.sin(p), r * np.cos(p)), (x, r * np.sin(q), r * np.cos(q))] for p, q in zip(a[:-1], a[1:])])
    P = np.concatenate([disc(0.0, 0.3), disc(0.05, 0.15)])
    N = np.zeros_like(P)
    N[..., 0] = 1
    C = np.array([[0.1, 0.1, 0.1]] * 16 + [[0.9, 0.9, 0.9]] * 16)
    img = face(P, N, C, (0, 0, 0), 0.3, 1, 64)
    assert img.shape == (64, 64, 3)
    assert img[32, 32].min() > 0.6 and img[32, 2].max() < 0.2 and img[2, 2].max() < 0.2, (img[32, 32], img[32, 2])
    # From the other side the near disc is the dark one.
    assert face(P, N, C, (0, 0, 0), 0.3, -1, 64)[32, 32].max() < 0.2
    print('ok')
