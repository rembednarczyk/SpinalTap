"""The jacket's own changes to the drawing (ADR-0132 E8s): a clean stand collar, slim reflective bands, the pad on the right shoulder nearer the arm."""
import numpy as np
from scipy.spatial import cKDTree

import kneepads
import over
import sheets
import standcollar
from model import Part, normals, pieces
from sheets import rgb
from shape import soft

RING, HALF, BRIGHT = .2150, .0088, .0046   # the band round the arm: its place on the sleeve, half its width, half its bright middle
ACROSS = ([0, .05, .10, .14, .18, .215], [1.2520, 1.2520, 1.2475, 1.2450, 1.2480, 1.2530])  # the band over the back: |x| and height at rest
ORANGE, GLOW, RIM = '#f0671f', '#fff0dc', '#8c3a16'
PAD_END, PAD_HIGH, PAD_DEEP = .1985, .62, 1.16


def cut(figure):
    """The old collar and the thick strip on the back go; the pad comes nearer the shoulder and reaches down to the band."""
    top = figure.part('Tops')
    kind = pieces(top)
    boxes = {k: (top.p[top.t[kind == k]].reshape(-1, 3).min(0), top.p[top.t[kind == k]].reshape(-1, 3).max(0)) for k in np.unique(kind)}
    main = np.bincount(kind).argmax()
    strip = [k for k, (lo, hi) in boxes.items() if lo[2] > .05 and lo[1] > 1.2]
    collar = [k for k, (lo, hi) in boxes.items() if hi[1] > 1.325 and hi[0] < .09]
    pad = [k for k, (lo, hi) in boxes.items() if lo[0] > .09 and hi[1] > 1.32]
    assert len(strip) == len(collar) == len(pad) == 1, (strip, collar, pad)
    arm, cloth = figure.where('R_UpperArm'), top.t[kind == main]
    on = np.unique(top.t[kind == pad[0]])
    p = top.p[on]
    p[:, 0] = p[:, 0].min() + (p[:, 0] - p[:, 0].min()) * (PAD_END - p[:, 0].min()) / np.ptp(p[:, 0])
    away = p[:, 1:] - arm[1:]
    turn = np.arctan2(away[:, 0], away[:, 1])  # round the arm: pi/2 on the top
    turn = np.pi / 2 + (turn - np.pi / 2) * PAD_DEEP
    before = top.p[on]
    for i, (x, a) in enumerate(zip(p[:, 0], turn)):
        w = np.array([0, np.sin(a), np.cos(a)])
        o = np.array([x, *arm[1:]])
        old = before[i] - [before[i][0], *arm[1:]]
        r = np.linalg.norm(old)
        was, now = (.29 - kneepads.hit(np.array([q, *arm[1:]]) + v * .29, -v, top.p, cloth) for q, v in ((before[i][0], old / r), (x, w)))
        if np.isfinite(was) and np.isfinite(now):
            h = r - was
            p[i] = o + w * (now + (h * PAD_HIGH + .001 if h > 0 else h))
    top.p[on] = p
    top.t = top.t[~np.isin(kind, strip + collar)]
    top.compact()
    # The neckline goes down behind, so the ports on the nape are seen from the game's camera.
    neck, p = figure.where('C_Neck'), top.p
    x, z = p[:, 0], p[:, 2] - neck[2]
    behind = np.degrees(np.arctan2(np.abs(x), -z))
    k = soft(p[:, 1], 1.250, 1.266) * (1 - soft(np.abs(x), .085, .11)) * soft(np.hypot(x, z), .054, .058)
    p[:, 1] -= (p[:, 1] - 1.256).clip(0) * np.interp(behind, [0, 80, 120, 150, 180], [0, .15, .30, .55, .60]) * k
    # What stood inside the old collar sinks under the new one's foot.
    turn = np.degrees(np.arctan2(-x, -z))
    round_ = np.arange(-180, 181, 10.)
    base = standcollar.ground(neck[[0, 2]] * [0, 1], round_, standcollar.at(standcollar.FOOT, round_) + .010, p, top.t)
    inner = (np.abs(turn) > standcollar.OPEN + 2) & (np.hypot(x, z) < standcollar.at(standcollar.FOOT, turn) + .003) & (p[:, 1] > 1.2)
    p[inner, 1] = np.minimum(p[inner, 1], np.interp(turn[inner], round_, base) - .006)


def healed(canvas, where, whole):
    """Colours of the nearest cloth that stays, over what goes."""
    near = whole & ~where
    _, i = cKDTree(canvas.p[near]).query(canvas.p[where])
    canvas.lay(where, canvas.colour[near][i])


def bands(figure):
    """A slim bright line with a thin orange edge round both sleeves and over the back in one soft curve."""
    c = over.Canvas(figure.part('Tops'))
    x, y, back = np.abs(c.p[:, 0]), c.p[:, 1], c.n[:, 2] > .15
    r, g, b = c.colour.T
    outer = np.hypot(c.p[:, 0], c.p[:, 2] - .017) > .05
    shirt = (np.abs(r - b) < 40) & (r > 140) & (r < 190) & (b < r)
    ring = (np.abs(x - RING) < .020) & (y > 1.19)
    over_back = back & (x < RING) & (y > 1.225) & (y < 1.296) & (c.p[:, 2] > .02) & outer & ~shirt
    hot = (r - b > 45) & (r > 90) | (r > 185) & (g > 180) | (r < 75) & (r > b + 6)
    pad = (c.p[:, 0] > .09) & (c.p[:, 0] < .2) & (y > 1.27)
    gone = (ring & (np.abs(x - RING) < .0165)) | (over_back & ~pad & ((np.abs(y - 1.2575) < .0185) | hot | ((x < .07) & (c.colour.sum(1) < 230))))
    whole = (ring | (back & (x < .24) & (y > 1.21) & (y < 1.31) & (c.p[:, 2] > .02) & outer & ~shirt)) & ~hot & ~pad & (c.colour.sum(1) > 125)
    healed(c, gone, whole | gone)
    level = np.interp(x, *ACROSS)
    # Two lines meet in a round corner: a smooth least of the two distances.
    u = np.abs(x - RING)
    v = np.where(back & (x < RING) & (c.p[:, 2] > .005) & outer & ~shirt & ~pad, np.abs(y - level), 1.)
    k = .009
    h = (k - np.abs(u - v)).clip(0) / k
    d = np.minimum(u, v) - h * h * k / 4
    here = (ring | (v < .05)) & (x < .24)
    c.lay(here & (d < HALF + .0009), rgb(RIM))
    c.lay(here & (d < HALF), rgb(ORANGE))
    c.lay(here & (d < BRIGHT), rgb(GLOW))
    c.done()


def darts(figure):
    """The cut that follows her: a dart from the hem up to each side of the bust, one down each side of the back, and the bust's shade under it."""
    c = over.Canvas(figure.part('Tops'))
    x, y, front = np.abs(c.p[:, 0]), c.p[:, 1], c.p[:, 2] < -.04
    body = (y < 1.20) & (x < .15)
    k = 1 - ((x - .069) / .047) ** 2
    level = 1.0990 + 11. * (x - .069) ** 2
    tone = np.where(front & body & (k > 0) & (y > level) & (y < level + .0170 * k.clip(0)), .77, 1.)
    for where, points in ((front, ((.0800, .965), (.0745, 1.040), (.0725, 1.080), (.0700, 1.1060))), (~front & (c.p[:, 2] > .02), ((.0700, .960), (.0640, 1.040), (.0660, 1.120), (.0800, 1.175)))):
        tone = np.where(where & body & sheets.line(x, y, points, .0017), .55, tone)
    c.lay(tone < 1, c.colour[tone < 1] * tone[tone < 1, None])
    c.done()


def room(part, w, h):
    """The corner of a w x h place in a part's picture that no triangle uses, or None."""
    free = ~over.Canvas(part).on
    much = np.pad(free.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    full = much[h:, w:] - much[:-h, w:] - much[h:, :-w] + much[:-h, :-w]
    y, x = np.unravel_index(full.argmax(), full.shape)
    return (int(x), int(y)) if full[y, x] == w * h else None


def collared(figure, cloth):
    """Sews the stand collar on; `cloth`: the jacket before its triangles were made fewer."""
    from legs import lent, outward
    top, neck = figure.part('Tops'), figure.where('C_Neck')
    s = standcollar.collar((0., neck[2]), cloth.p, cloth.t)
    p = s.p
    middle = (p[1] + p[-1]) / 2
    outward(s, lambda c: middle[cKDTree(middle).query(c)[1]] * [1, 0, 1] + np.stack([0 * c[:, 0], c[:, 1], 0 * c[:, 0]], 1))
    for s.dense in (.8, .7, .6, .5, .4):
        w, h = (v + 2 * sheets.MARGIN for v in s.texels())
        corner = room(top, w, h)
        if corner:
            break
    own, _ = sheets.picture([s], max(w, h) + 8)
    top.image = top.image.copy()
    top.image.paste(own.crop((0, 0, w, h)).convert('RGBA'), corner)
    q, uv, t, _ = sheets.joined([s], own.width)
    uv = (uv * own.width + corner) / top.image.size
    j, k = lent(cloth, q)
    top.t = np.concatenate([top.t, t + len(top.p)])
    for key, v in (('p', q), ('n', normals(q, t)), ('uv', uv), ('j', j), ('w', k)):
        setattr(top, key, np.concatenate([getattr(top, key), v]))


def copy_of(part):
    return Part(part.p.copy(), part.n.copy(), part.uv.copy(), part.j.copy(), part.w.copy(), part.t.copy())


# Corners on the back that lay a millimetre too far from the armoured jacket's own to be hidden under it (`COVER.SIDE` of the game is 20 mm):
# the bright band shone through as a dot. (place, how far up it goes), metres.
SHY = ((-.0328, 1.2593, .0863), .0025), ((-.0068, 1.2620, .0821), .0025), ((.0068, 1.2620, .0821), .0025), ((.0487, 1.2566, .0864), -.0025)


def hidden(figure):
    p = figure.part('Tops').p
    for at, up in SHY:
        near = np.linalg.norm(p - at, axis=1) < .0025
        assert near.any(), (at, p[np.linalg.norm(p - at, axis=1).argmin()])
        p[near, 1] += up
