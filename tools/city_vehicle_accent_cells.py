"""The drawn cells of a look's Lublin 2077 accents (`city_vehicle_accents`, the user's decision of 4.12) in its
close-up's skin: float RGB images (0..1), drawn at four times their size and filtered down (supersampling, as
`city_vehicle_trims`), deterministic.

- `nav`: the dashboard's navigation screen: a night map of streets on dark blue, the river, the route in cyan to a
  magenta pin, the car's amber chevron, a bar along its top.
- `plate`: a Polish number plate lit from within (an e-plate of 2077): white, the EU's blue band at its left, black
  letters "LU 2077" (Lublin's county letters), in a 5 x 7 dot font of its own (no font file, the same bytes anywhere).
- `stripe`: the faction's stripe over the side seen along x (`city_vehicle_accents.stripe_uv`), and its mask: the
  stripe's texels lit (the faction's colour whatever the paint), the rest the body's grey the paint tints.

Usage: from city_vehicle_looks; `python3 tools/city_vehicle_accent_cells.py` runs the self-test (not under `-I`:
it imports its neighbours in tools/ from the script's folder).
"""
import numpy as np
from PIL import Image, ImageDraw
from city_vehicle_atlas import BODY

SUPER = 4
# The dots of the plate's letters, 5 across and 7 down, a row per string.
GLYPHS = {
    'L': ('10000', '10000', '10000', '10000', '10000', '10000', '11111'),
    'U': ('10001', '10001', '10001', '10001', '10001', '10001', '01110'),
    '2': ('01110', '10001', '00001', '00010', '00100', '01000', '11111'),
    '0': ('01110', '10001', '10011', '10101', '11001', '10001', '01110'),
    '7': ('11111', '00001', '00010', '00100', '01000', '01000', '01000'),
    # "TESSEN" on the patrol car's doors (`city_vehicle_hover_skin`).
    'T': ('11111', '00100', '00100', '00100', '00100', '00100', '00100'),
    'E': ('11111', '10000', '10000', '11110', '10000', '10000', '11111'),
    'S': ('01111', '10000', '10000', '01110', '00001', '00001', '11110'),
    'N': ('10001', '11001', '10101', '10011', '10001', '10001', '10001'),
}
PLATE_TEXT = 'LU 2077'


def _down(img, w, h):
    return np.asarray(Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(np.float64) / 255


def _rgb(c):
    return tuple(int(round(255 * v)) for v in c)


def nav(w, h):
    """The navigation screen (see the module's text), `w` x `h` texels."""
    W, H = w * SUPER, h * SUPER
    im = Image.new('RGB', (W, H), _rgb((0.02, 0.035, 0.07)))
    d = ImageDraw.Draw(im)
    s = lambda x, y: (x * W, y * H)
    # Blocks between the streets, a shade over the ground; the river (the Bystrzyca) across the lower left.
    for x0, y0, x1, y1 in ((0.04, 0.2, 0.3, 0.45), (0.36, 0.2, 0.62, 0.5), (0.68, 0.2, 0.96, 0.42), (0.04, 0.52, 0.28, 0.7),
                           (0.66, 0.5, 0.96, 0.9), (0.34, 0.58, 0.6, 0.9)):
        d.rectangle([s(x0, y0), s(x1, y1)], fill=_rgb((0.06, 0.09, 0.15)))
    d.line([s(0, 0.86), s(0.12, 0.8), s(0.24, 0.84), s(0.32, 0.98)], fill=_rgb((0.05, 0.2, 0.26)), width=int(0.06 * H))
    street = _rgb((0.2, 0.27, 0.38))
    for a, b in (((0, 0.48), (1, 0.46)), ((0.33, 0.16), (0.31, 1)), ((0.64, 0.16), (0.65, 1)), ((0, 0.74), (0.62, 0.55)), ((0.8, 0.16), (1, 0.6))):
        d.line([s(*a), s(*b)], fill=street, width=int(0.035 * H))
    # The route from the car (bottom middle) to the pin, the pin, the car.
    route = [s(0.5, 0.94), s(0.64, 0.8), s(0.645, 0.47), s(0.82, 0.45), s(0.86, 0.32)]
    d.line(route, fill=_rgb((0.0, 0.9, 1.0)), width=int(0.05 * H), joint='curve')
    px, py = s(0.86, 0.28)
    r = 0.06 * H
    d.ellipse([px - r, py - r, px + r, py + r], fill=_rgb((1.0, 0.18, 0.53)))
    cx, cy = s(0.5, 0.9)
    k = 0.07 * H
    d.polygon([(cx, cy - 1.3 * k), (cx + k, cy + k), (cx, cy + 0.4 * k), (cx - k, cy + k)], fill=_rgb((1.0, 0.69, 0.0)))
    # The bar along the top: the time's and the distance's marks.
    d.rectangle([s(0, 0), s(1, 0.12)], fill=_rgb((0.04, 0.07, 0.12)))
    for x in (0.05, 0.09, 0.13, 0.78, 0.82, 0.86, 0.9):
        d.rectangle([s(x, 0.035), s(x + 0.025, 0.085)], fill=_rgb((0.55, 0.85, 0.95)))
    return _down(np.asarray(im).astype(np.float64) / 255, w, h)


def plate(w, h):
    """The number plate (see the module's text), `w` x `h` texels."""
    W, H = w * SUPER, h * SUPER
    img = np.empty((H, W, 3))
    img[:] = (0.9, 0.92, 0.94)
    band = int(0.1 * W)
    img[:, :band] = (0.1, 0.22, 0.62)
    # The letters 0.62 of its height, a dot a seventh of that, a dot's gap between letters and three for the space.
    dot = max(1, int(0.62 * H / 7))
    top = (H - 7 * dot) // 2
    advance = lambda ch: 3 * dot if ch == ' ' else 6 * dot
    x = band + (W - band - sum(advance(ch) for ch in PLATE_TEXT) + dot) // 2
    for ch in PLATE_TEXT:
        for row, bits in enumerate(GLYPHS.get(ch, ())):
            for col, bit in enumerate(bits):
                if bit == '1':
                    img[top + row * dot: top + (row + 1) * dot, x + col * dot: x + (col + 1) * dot] = 0.05
        x += advance(ch)
    return _down(img, w, h)


def stripe(w, h, margin, spec, color):
    """The stripe's cell `w` x `h` texels (`margin` texels round its inside, as `city_vehicle_atlas.cell_uv` leaves):
    the body's grey and the stripe in `color`, and the mask of its lit texels (a texel is the stripe where most of it
    is: the alpha code takes no blend)."""
    (za, zb), (ya, yb) = spec['window']
    from city_vehicle_accents import in_stripe
    W, H = w * SUPER, h * SUPER
    m = margin * SUPER
    u = (np.arange(W) + 0.5 - m) / (W - 2 * m)
    v = (np.arange(H) + 0.5 - m) / (H - 2 * m)
    z, y = np.meshgrid(za + u * (zb - za), yb - v * (yb - ya))
    on = in_stripe(y, z, spec).astype(np.float64)
    cover = on.reshape(h, SUPER, w, SUPER).mean((1, 3))
    mask = cover >= 0.5
    img = np.where(mask[..., None], np.asarray(color, float), BODY)
    return img, mask


def skin_cells(opts, scale, margin):
    """The accents' drawn cells of a look's skin at `scale` times their texels (`margin` texels round each cell's
    inside at 1): name -> (image, colour factor, lit mask or None)."""
    acc = opts.get('accents')
    if not acc:
        return {}
    size = lambda name: tuple(scale * v for v in opts['cells'][name][0][2:])
    img, lit = stripe(*size('livery'), margin * scale, acc['livery'], acc['colour'])
    return {'nav': (nav(*size('nav')), (1, 1, 1), None), 'plate-lit': (plate(*size('plate-lit')), (1, 1, 1), None), 'livery': (img, (1, 1, 1), lit)}


if __name__ == '__main__':
    n = nav(64, 40)
    assert n.shape == (40, 64, 3) and n[39, 0].max() < 0.3 and n.max() > 0.8
    p = plate(128, 32)
    assert p.shape == (32, 128, 3)
    # White ground, the blue band at the left, the letters dark in its middle.
    assert p[2, 100].min() > 0.8 and p[16, 3, 2] > 0.5 > p[16, 3, 0] and p[16, 13:120].min() < 0.2
    spec = {'band': (0.3, 0.4), 'z': (-1.0, 1.0), 'slant': 0.0, 'window': ((-2.0, 2.0), (0.0, 1.0))}
    img, mask = stripe(64, 40, 2, spec, (0.3, 0.66, 0.36))
    rows = np.flatnonzero(mask[:, 32])
    # Its band at 0.3-0.4 m of a 1 m window down 36 texels (the margins aside): rows 23-26 from the top.
    assert mask.shape == (40, 64) and 22 <= rows.min() <= 24 and 25 <= rows.max() <= 27 and not mask[:, 1].any(), rows
    assert np.allclose(img[~mask], BODY)
    print('ok')
