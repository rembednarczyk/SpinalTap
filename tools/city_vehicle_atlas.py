"""The skin of a close-up made of many materials (4.12, the looks with files of their own, `city_vehicle_looks`):
one texture for the whole close-up, a cell per material (texture atlas), in the city kit's alpha code (ADR-0022):
128 lit and tinted by the vehicle's paint, 255 lit as it is, 0 self-lit (its glow twin carries the colour).

A source car of the user's pack (the Porsche 930 of 4.12) has a material per part (paint, plastics, chrome,
lamps, glass, tyres, rims), most with a texture of their own whose UVs lie within 0..1. Each material gets a
cell (`CELLS`); a triangle's UVs are taken back by the whole tiles of its lowest corner, clamped to 0..1 and put
into its cell with a margin of a few texels, so the trilinear filter of the engine does not bleed between cells.
A material with no texture is a flat cell of its colour. The wheels' outer face is a cell of its own: the
source's rim and tyre seen from outside, drawn once (`bake_side`), on which the rebuilt wheel's disc is mapped.

Usage: from city_vehicle_looks; `python3 -I tools/city_vehicle_atlas.py` runs the self-test.
"""
import io
import numpy as np
from PIL import Image

SIDE = 1024
# Texels left round a cell's inside, so mipmaps of the cell do not reach its neighbour.
MARGIN = 4
# The body's texel value the vehicle's paint multiplies (as `city_vehicle_skin.BODY`).
BODY = 0.6


def cell_uv(uv, cell, side=SIDE):
    """UVs [T, 3, 2] (glTF, v down) into the atlas cell (x, y, w, h) in texels: each triangle taken back by
    the whole tiles of its lowest corner and clamped to its tile."""
    x, y, w, h = cell
    base = np.floor(np.nan_to_num(uv).min(1, keepdims=True))
    u = np.clip(np.nan_to_num(uv) - base, 0, 1)
    out = np.empty_like(u)
    out[..., 0] = (x + MARGIN + u[..., 0] * (w - 2 * MARGIN)) / side
    out[..., 1] = (y + MARGIN + u[..., 1] * (h - 2 * MARGIN)) / side
    return out


def planar_uv(P, centre, radius, cell, side=SIDE):
    """A disc's UVs (the wheel's face seen along x) into its cell: z across, y down (glTF images, v down)."""
    x, y, w, h = cell
    u = (P[..., 2] - centre[2]) / (2 * radius) + 0.5
    v = 0.5 - (P[..., 1] - centre[1]) / (2 * radius)
    out = np.empty(P.shape[:-1] + (2,))
    out[..., 0] = (x + MARGIN + np.clip(u, 0, 1) * (w - 2 * MARGIN)) / side
    out[..., 1] = (y + MARGIN + np.clip(v, 0, 1) * (h - 2 * MARGIN)) / side
    return out


def _fit(img, w, h):
    return np.asarray(Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float64) / 255


def compose(cells, side=SIDE):
    """The skin's colour and glow PNGs. `cells`: dicts with 'cell' (x, y, w, h), 'image' (float RGB or None),
    'color' (float RGB, the flat colour or the factor the image is multiplied by), 'code' ('tint', 'lit' or
    'glow'), 'gain' (brightness), and for 'glow' 'glow_at' (texel value from which a texel shines)."""
    rgb = np.zeros((side, side, 3))
    alpha = np.full((side, side), 255, np.uint8)
    glow = np.zeros((side, side, 4), np.uint8)
    glow[..., 3] = 255
    for c in cells:
        x, y, w, h = c['cell']
        tex = _fit(c['image'], w, h) if c.get('image') is not None else np.ones((h, w, 3))
        col = np.clip(tex * np.asarray(c.get('color', (1, 1, 1))) * c.get('gain', 1.0), 0, 1)
        rgb[y:y + h, x:x + w] = col
        if c['code'] == 'tint':
            alpha[y:y + h, x:x + w] = 128
        elif c['code'] == 'glow':
            lit = col.max(-1) >= c.get('glow_at', 0.0)
            alpha[y:y + h, x:x + w] = np.where(lit, 0, 255)
            glow[y:y + h, x:x + w, :3] = np.where(lit[..., None], col * 255, 0).astype(np.uint8)
    color = np.dstack([(np.clip(rgb, 0, 1) * 255).astype(np.uint8), alpha])
    return _png(color), _png(glow)


def body_image(coat):
    """The body's cell from the source's clear coat map (its dirt and its panels' shading): grey `BODY` where the
    map is at its median, a little darker in its seams, so the paint tints panels with their lines."""
    v = coat.mean(-1)
    shade = np.clip(v / max(float(np.median(v)), 1e-3), 0.55, 1.15)
    return np.repeat((BODY * shade)[..., None], 3, -1)


def bake_side(P, uv, images, mat, centre, radius, size=256, sign=1):
    """The wheel's outer face as the source draws it: its triangles P [T, 3, 3] (rim and tyre of one wheel)
    seen along x from the `sign` side, each texel the texture of its material at the interpolated UV (z-buffer),
    over a square 2 `radius` wide round `centre`. Float RGB [size, size, 3], the background the tyre's black."""
    img = np.zeros((size, size, 3))
    img[:] = 0.06
    zb = np.full((size, size), -1e9)
    U = (P[..., 2] - centre[2]) / (2 * radius) * size + size / 2
    V = size / 2 - (P[..., 1] - centre[1]) / (2 * radius) * size
    D = P[..., 0] * sign
    for t in range(len(P)):
        u, v, d = U[t], V[t], D[t]
        x0, x1 = int(max(0, np.floor(u.min()))), int(min(size - 1, np.ceil(u.max())))
        y0, y1 = int(max(0, np.floor(v.min()))), int(min(size - 1, np.ceil(v.max())))
        den = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2])
        if x1 < x0 or y1 < y0 or abs(den) < 1e-12:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        a = ((v[1] - v[2]) * (xs - u[2]) + (u[2] - u[1]) * (ys - v[2])) / den
        b = ((v[2] - v[0]) * (xs - u[2]) + (u[0] - u[2]) * (ys - v[2])) / den
        c = 1 - a - b
        inside = (a >= -1e-3) & (b >= -1e-3) & (c >= -1e-3)
        z = a * d[0] + b * d[1] + c * d[2]
        sub = zb[y0:y1 + 1, x0:x1 + 1]
        win = inside & (z > sub)
        if not win.any():
            continue
        sub[win] = z[win]
        tex = images.get(int(mat[t]))
        if tex is None:
            img[y0:y1 + 1, x0:x1 + 1][win] = 0.1
            continue
        tu = (a * uv[t, 0, 0] + b * uv[t, 1, 0] + c * uv[t, 2, 0])[win] % 1
        tv = (a * uv[t, 0, 1] + b * uv[t, 1, 1] + c * uv[t, 2, 1])[win] % 1
        th, tw = tex.shape[:2]
        img[y0:y1 + 1, x0:x1 + 1][win] = tex[np.clip((tv * th).astype(int), 0, th - 1), np.clip((tu * tw).astype(int), 0, tw - 1)]
    return img


def _png(arr):
    buf = io.BytesIO()
    Image.fromarray(arr, 'RGBA').save(buf, 'PNG', optimize=True)
    return buf.getvalue()


if __name__ == '__main__':
    uv = np.array([[[0.1, 0.2], [0.9, 0.2], [0.5, 0.8]], [[1.2, 3.1], [1.9, 3.1], [1.5, 3.9]], [[-0.5, 0.0], [0.5, 0.0], [0.0, 1.5]]])
    out = cell_uv(uv, (512, 256, 256, 256))
    # Every corner lands within its cell's inside, the margin kept.
    assert (out[..., 0] * SIDE >= 512 + MARGIN - 1e-9).all() and (out[..., 0] * SIDE <= 768 - MARGIN + 1e-9).all(), out
    assert (out[..., 1] * SIDE >= 256 + MARGIN - 1e-9).all() and (out[..., 1] * SIDE <= 512 - MARGIN + 1e-9).all(), out
    # A triangle keeps its shape within its tile.
    assert np.allclose(out[0, 1, 0] - out[0, 0, 0], 0.8 * (256 - 2 * MARGIN) / SIDE)
    assert np.allclose(out[1, 1, 0] - out[1, 0, 0], 0.7 * (256 - 2 * MARGIN) / SIDE)
    col, glow = compose([{'cell': (0, 0, 64, 64), 'image': None, 'color': (0.6, 0.6, 0.6), 'code': 'tint'},
                         {'cell': (64, 0, 64, 64), 'image': None, 'color': (1, 0.9, 0.8), 'code': 'glow', 'glow_at': 0.5}], side=128)
    a = np.asarray(Image.open(io.BytesIO(col)))
    g = np.asarray(Image.open(io.BytesIO(glow)))
    assert a[10, 10, 3] == 128 and a[10, 70, 3] == 0 and a[100, 100, 3] == 255, a[10, 10]
    assert g[10, 70, 0] == 255 and g[10, 10, 0] == 0
    print('ok')
