"""The skin of Tessen's patrol car's close-up (`city_vehicle_hover`, ADR-0116 stage 2): the source's own skin (Karol
Miklas's Merc Hovercar, one base colour of 1024 texels for the whole car) upscaled to 2048 (Lanczos: the user's
decision of 4.12 asks 2048, the source has 1024; no texel of it is drawn anew), in the city kit's alpha code
(ADR-0022, `city_vehicle_atlas`): its yellow paint the tinted grey (128) with its dirt and panel lines kept as shading,
the brand's stars painted over, the headlamps' and the tail lamps' bright texels self-lit (0, their colour in the glow
twin), the rest lit as it is (255). The cells the bake adds (`CELLS`, in the source's free texels): the cabin's
(`city_vehicle_trims`), Tessen's lights (ADR-0116 §7: the sills' LEDs and the bar's red, the bar's and the pods'
rings' cyan, from `faction-colors.ts`), the bar's housing, the mirrors' paint and "TESSEN" for the doors, its letters
lit in Tessen's red over the tinted grey (the 5 x 7 dot font of `city_vehicle_accent_cells`).

Usage: from city_vehicle_hover; `python3 tools/city_vehicle_hover_skin.py` runs the self-test.
"""
import numpy as np
from PIL import Image
from city_vehicle_accent_cells import GLYPHS
from city_vehicle_atlas import MARGIN, cell_uv
from city_vehicle_trims import carpet, dial, leather
import city_vehicle_hover_table as T

SIDE, SCALE, GLOW_SIDE = 1024, 2, 1024
SUPER = 4
RED, CYAN = T.faction_colours('TESSEN_LIGHTS')
# name -> (cell in the source's 1024 texels, alpha code, flat colour or None for a drawn one), in its free texels
# (`free`: no triangle of the source's lies in them).
CELLS = {
    'text': ((4, 4, 152, 32), 'tint', None),
    'headliner': ((4, 40, 32, 32), 'lit', (0.17, 0.17, 0.18)),
    'black': ((40, 40, 16, 16), 'lit', (0.05, 0.05, 0.06)),
    'plate': ((60, 40, 16, 16), 'lit', (0.78, 0.8, 0.82)),
    'led': ((80, 40, 16, 16), 'glow', RED),
    'red': ((100, 40, 16, 16), 'glow', RED),
    'cyan': ((120, 40, 16, 16), 'glow', CYAN),
    'tyre': ((140, 40, 16, 16), 'lit', (0.04, 0.04, 0.045)),
    'ring': ((4, 76, 16, 16), 'glow', CYAN),
    'bar': ((44, 76, 16, 16), 'lit', (0.06, 0.065, 0.075)),
    'paint-flat': ((64, 76, 16, 16), 'tint', T.PAINT_GREY),
    'head': ((84, 76, 16, 16), 'glow', (1.0, 0.96, 0.88)),
    'leather': ((604, 4, 128, 128), 'lit', None),
    'gauge': ((736, 4, 64, 64), 'lit', None),
    'carpet': ((736, 72, 64, 64), 'lit', None),
}
DRAWN = {'leather': lambda s: leather(s, (0.12, 0.12, 0.13)), 'gauge': dial, 'carpet': carpet}


def cell_of(name):
    return CELLS[name][0]


def flat_uv(n, name):
    """UVs [n, 3, 2] of `n` triangles on a cell's middle (a flat colour)."""
    return cell_uv(np.full((n, 3, 2), 0.5), cell_of(name))


def text_uv(P, side):
    """UVs [T, 3, 2] of triangles P on a door's side (`side` +1 the driver's, -1 the other) in the text's cell: the
    side seen from outside, its letters left to right from the car's front on either side (z across, y down)."""
    (z0, z1), (y0, y1) = T.TEXT['z'], T.TEXT['y']
    u = (P[..., 2] - z0) / (z1 - z0)
    u = 1 - u if side > 0 else u
    return cell_uv(np.stack([np.clip(u, 0, 1), np.clip((y1 - P[..., 1]) / (y1 - y0), 0, 1)], -1), cell_of('text'))


def _text(w, h, margin):
    """The text's cell: the paint's grey and the word's dots in Tessen's red, and the mask of the dots (lit)."""
    W, H, m = w * SUPER, h * SUPER, margin * SUPER
    on = np.zeros((H, W), bool)
    word = T.TEXT['word']
    dot = (H - 2 * m) / 7
    width = (6 * len(word) - 1) * dot
    x0 = m + ((W - 2 * m) - width) / 2
    for k, ch in enumerate(word):
        for row, bits in enumerate(GLYPHS[ch]):
            for col, bit in enumerate(bits):
                if bit == '1':
                    x = x0 + (6 * k + col) * dot
                    y = m + row * dot
                    on[int(y): int(y + dot), int(x): int(x + dot)] = True
    mask = on.reshape(h, SUPER, w, SUPER).mean((1, 3)) >= 0.5
    return np.where(mask[..., None], np.asarray(RED), np.asarray(T.PAINT_GREY)), mask


def _inpaint(tex):
    """The brand's stars (`STARS`) painted over: each disc the median of the ring round it."""
    out = tex.copy()
    yy, xx = np.mgrid[0:tex.shape[0], 0:tex.shape[1]]
    for u, v, r in T.STARS:
        d = np.hypot(xx - u, yy - v)
        out[d <= r] = np.median(tex[(d > r) & (d <= r + 4)], 0)
    return out


def _paint_shading(tex, paint):
    """The paint's texels as the tinted grey times their shade (their brightness over the paint's median, kept to
    0.55-1.15: the dirt and the panels' lines stay, the hue goes)."""
    v = tex.max(-1)
    shade = np.clip(v / max(float(np.median(v[paint])), 1e-3), 0.55, 1.15)
    return np.asarray(T.PAINT_GREY) * shade[..., None]


def _lamp_glow(tex):
    """The headlamps' bright texels and the tail lamps' red ones: self-lit."""
    from city_vehicle_hover import hsv
    h, s, v = hsv(tex)
    glow = np.zeros(tex.shape[:2], bool)
    yy, xx = np.mgrid[0:tex.shape[0], 0:tex.shape[1]]
    uv = np.stack([xx, yy], -1)
    for name, box in T.REGIONS:
        inside = (uv[..., 0] >= box[0]) & (uv[..., 0] < box[2]) & (uv[..., 1] >= box[1]) & (uv[..., 1] < box[3])
        if name == 'headlamp':
            glow |= inside & (v > 0.6)
        elif name == 'taillamp':
            glow |= inside & (s > 0.45) & (v > 0.3) & ((h < 20) | (h > 330))
    return glow


def _grow(seed, allowed, steps):
    """Seeded region growing (Adams and Bischof, 1994): `seed` spread a texel a step (its 8 neighbours) into the
    texels `allowed`, `steps` times at most."""
    out = seed.copy()
    n, m = seed.shape
    for _ in range(steps):
        padded = np.pad(out, 1)
        grown = out.copy()
        for dy in range(3):
            for dx in range(3):
                grown |= padded[dy:dy + n, dx:dx + m]
        grown &= allowed | seed
        if (grown == out).all():
            break
        out = grown
    return out


def _islands(mask):
    """The size of each texel's island in `mask` (8-connected; 0 off it), by breadth-first flood fill."""
    from collections import deque
    size = np.zeros(mask.shape, np.int64)
    seen = ~mask
    n, m = mask.shape
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        seen[y0, x0] = True
        island, queue = [(y0, x0)], deque([(y0, x0)])
        while queue:
            y, x = queue.popleft()
            for yy in range(max(0, y - 1), min(n, y + 2)):
                for xx in range(max(0, x - 1), min(m, x + 2)):
                    if not seen[yy, xx]:
                        seen[yy, xx] = True
                        island.append((yy, xx))
                        queue.append((yy, xx))
        ys, xs = zip(*island)
        size[ys, xs] = len(island)
    return size


def _paint_mask(base):
    """The paint's texels: the source's yellow (`is_paint`) and its pale highlights (`PALE`: small islands of a cream
    or a white grown from it, seeded region growing with a mask: none in `keep`), but in the lamps' regions (their
    amber). A highlight left out stays the source's cream, lit and untinted amid the navy; a white part grown into
    goes navy in part, cut ragged (#1378: the front bumper's lip, its corners and the sills)."""
    from city_vehicle_hover import _in, hsv, is_paint
    yy, xx = np.mgrid[0:base.shape[0], 0:base.shape[1]]
    uv = np.stack([xx, yy], -1)
    h, s, v = hsv(base)
    pale = ((h < 70) | (h > 330) | (s <= T.PALE['grey'])) & (s <= T.PALE['saturation']) & (v > T.PALE['value'])
    small = pale & (_islands(pale) < T.PALE['island'])
    for box in T.PALE['keep']:
        small &= ~_in(box, uv)
    out = _grow(is_paint(base), small, T.PALE['reach'])
    for name, box in T.REGIONS:
        if name in ('headlamp', 'taillamp', 'lamps', 'stud'):
            out &= ~_in(box, uv)
    return out


def skin(tex):
    """The close-up's skin's colour and glow (RGBA uint8, `SCALE` x the source's side and `GLOW_SIDE`): `tex` the
    source's base colour (float RGB)."""
    base = _inpaint(tex)
    paint = _paint_mask(base)
    glow = _lamp_glow(base)
    rgb = np.where(paint[..., None], _paint_shading(base, paint), base)
    alpha = np.where(paint, 128, np.where(glow, 0, 255)).astype(np.uint8)
    n = SIDE * SCALE
    up = lambda a: np.asarray(Image.fromarray(a).resize((n, n), Image.LANCZOS if a.ndim == 3 else Image.NEAREST))
    colour = np.dstack([up((np.clip(rgb, 0, 1) * 255).astype(np.uint8)), up(alpha)])
    lit = np.zeros((n, n, 4), np.uint8)
    lit[..., 3] = 255
    lit[..., :3] = np.where((colour[..., 3] == 0)[..., None], colour[..., :3], 0)
    for name, ((x, y, w, h), code, flat) in CELLS.items():
        x, y, w, h = (SCALE * v for v in (x, y, w, h))
        mask = None
        if name == 'text':
            img, mask = _text(w, h, MARGIN * SCALE)
        elif flat is None:
            img = DRAWN[name](w)
            img = np.asarray(Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float64) / 255
        else:
            img = np.broadcast_to(np.asarray(flat, float), (h, w, 3))
        colour[y:y + h, x:x + w, :3] = (np.clip(img, 0, 1) * 255).astype(np.uint8)
        a = {'tint': 128, 'lit': 255, 'glow': 0}[code]
        colour[y:y + h, x:x + w, 3] = np.where(mask, 255, 128) if mask is not None else a
        lit[y:y + h, x:x + w, :3] = colour[y:y + h, x:x + w, :3] if code == 'glow' else 0
    glow_img = np.asarray(Image.fromarray(lit, 'RGBA').resize((GLOW_SIDE, GLOW_SIDE), Image.BOX))
    return colour, glow_img


def free(uv):
    """Whether every cell of `CELLS` lies clear of the source's triangles (UVs [T, 3, 2], 0..1): the cells' texels
    are the bake's own. The names of those that do not."""
    out = []
    lo, hi = uv.min(1) * SIDE, uv.max(1) * SIDE
    for name, ((x, y, w, h), _, _) in CELLS.items():
        if ((lo[:, 0] < x + w) & (hi[:, 0] > x) & (lo[:, 1] < y + h) & (hi[:, 1] > y)).any():
            out.append(name)
    return out


if __name__ == '__main__':
    img, mask = _text(152, 32, MARGIN)
    # The word across the cell's middle, its dots red and the rest the paint's grey.
    assert mask.shape == (32, 152) and mask[:, 20:132].any() and not mask[:, :8].any() and not mask[:4].any()
    assert np.allclose(img[~mask], T.PAINT_GREY) and np.allclose(img[mask], RED)
    boxes = [c for c, _, _ in CELLS.values()]
    for i, (x, y, w, h) in enumerate(boxes):
        for (a, b, c, d) in boxes[i + 1:]:
            assert x + w <= a or a + c <= x or y + h <= b or b + d <= y, (x, y, a, b)
    # Islands: a diagonal pair is one (8-connected), a lone texel apart another.
    spots = np.zeros((5, 5), bool)
    spots[0, 0] = spots[1, 1] = spots[4, 4] = True
    assert _islands(spots)[1, 1] == 2 and _islands(spots)[4, 4] == 1 and _islands(spots)[2, 2] == 0
    print('ok')
