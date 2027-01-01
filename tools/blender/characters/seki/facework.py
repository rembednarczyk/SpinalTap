"""The face of the drawing's sheet 2 on the old mesh (ADR-0132 E8s): narrower grey eyes, straight brows, muted lips. Expressions stay."""
import numpy as np
from PIL import Image

import over
import raster
from sheets import line, rgb
from bob import inside
from model import pieces, unit
from shape import soft

EYE = np.array([.0395, 1.4505])
WIDER, LOWER = 1.24, .97
IRIS, IRIS_AT = .0096, np.array([.0388, 1.4515])
BROW = ([.0080, .014, .028, .044, .058, .068, .076], [1.4590, 1.4605, 1.4639, 1.4676, 1.4698, 1.4694, 1.4672])
BROW_THICK = ([.0080, .0095, .014, .022, .034, .050, .064, .071], [.0008, .0019, .0029, .0032, .0031, .0024, .0011, .0001])
SKIN = 245., 207., 184.  # one colour for the nape and the hands
FACE = 255., 224., 203.  # the face and the throat, lighter: the player sees them in the shade, and there they turned grey
SHADOW = .90, .80, .77  # painted shade under the cheekbone and the nose
CORNER = np.array([.0165, 1.3857]), .0012  # the mouth's corners go down by this
PAINTED = np.array([248, 224, 208])  # the old file's
HAIR_SHADE = .80, .68, .66  # skin under the hair behind the ear
TEMPLE = .90, .83, .80  # and on the ear itself with the temple
EAR = 1.28, 1.10  # taller and deeper about its lobe, as in the drawing
INSIDE = .50, .46, .46
INK, LASH, LIP, LIP_LOW, LIP_DARK, MOUTH_DARK = '#1f2130', '#1d1a22', '#e8a793', '#fac8b4', '#98564e', '#5a2527'


def moved(p):
    """Places through the eye's new shape."""
    p = p.copy()
    side = np.where(p[:, 0] < 0, -1., 1.)
    x, y = np.abs(p[:, 0]) - EYE[0], p[:, 1] - EYE[1]
    k = 1 - soft(np.hypot(x / 1.5, y), .0135, .028)
    k = np.where(p[:, 2] < .0, k, 0)
    p[:, 0], p[:, 1] = side * (EYE[0] + x * (1 + (WIDER - 1) * k)), EYE[1] + y * (1 + (LOWER - 1) * k) + .0035 * k * (x / .02).clip(-1, 1)
    return p


def narrowed(part):
    """The lids meet in the new shape where they met in the old one."""
    now = moved(part.p)
    part.targets = [moved(part.p + d) - now for d in part.targets]
    part.p = now


def still_brows(face):
    """The brows are painted on the skin: a closing lid pulls nothing at their height."""
    p = face.p
    under = np.interp(np.abs(p[:, 0]), *BROW) - p[:, 1]
    k = np.where(p[:, 2] < 0, soft(under, .003, .0065), 1)
    for d in face.targets:
        d *= np.where((p[:, 1] > EYE[1])[:, None], k[:, None], 1)


def downcast(face):
    """The corners of the mouth a little lower; expressions are steps from there."""
    p, (at, down) = face.p, CORNER
    p[:, 1] -= down * np.exp(-(((np.abs(p[:, 0]) - at[0]) / .0075) ** 2 + ((p[:, 1] - at[1]) / .008) ** 2)) * (p[:, 2] < -.04)


NARROWER, MOUTH = .89, np.array([0, 1.3850])  # the mouth's width against the old one, about its middle


def pursed(p):
    """Places through the mouth's new width."""
    p = p.copy()
    k = (1 - soft(np.hypot(p[:, 0] / 1.5, p[:, 1] - MOUTH[1]), .013, .024)) * (p[:, 2] < -.035)
    p[:, 0] *= 1 + (NARROWER - 1) * k
    return p


CLOSED = .0007  # the lower lip's edge goes up by this beside the middle, where the old mouth stood open by half a millimetre
INWARD = np.array([0, -.29, -.957])  # the way everything inside the mouth faces
INSIDE_AT = .859, .17  # the corner of the face's picture that holds the lining, the teeth and the tongue


def sealed(face):
    """No black in the mouth: the lips meet, and what lies behind them faces the way they do.

    The game's ink is drawn where normals turn sharply; the lining's turned to the lips' back, so every open mouth had a thick black rim."""
    p = face.p
    edge = (p[:, 2] < -.07) & (np.abs(p[:, 0]) < .0145) & (np.abs(p[:, 1] - 1.3838) < .0014)
    aside = np.interp(np.abs(p[:, 0]), [.003, .0065, .0118, .0140], [0, 1, 1, 0])
    p[edge & (face.n[:, 1] > -.29), 1] += (CLOSED * aside)[edge & (face.n[:, 1] > -.29)]
    inside = (face.uv[:, 0] > INSIDE_AT[0]) & (face.uv[:, 1] < INSIDE_AT[1])
    p[edge & inside, 2] -= .0051  # the lining's rim comes up to the lips: light shone through the gap between them
    p[edge & inside, 0] *= np.interp(np.abs(p[edge & inside, 0]), [.0098, .0117], [1, 1.19])  # and to their corners
    kind = pieces(face)
    for k in np.unique(kind):
        on = np.unique(face.t[kind == k])
        if inside[on].all():
            face.n[on] = INWARD
            t = face.t[kind == k]  # and the triangles with them: the game turns the normal of what it sees from behind
            q = (p + max(face.targets, key=lambda d: np.abs(d[on]).sum()))[t]  # seen with the mouth open only
            back = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) @ INWARD < 0
            t[back] = t[back][:, ::-1]
            face.t[kind == k] = t


def heard(face):
    """The two ears, loose pieces of the face, larger."""
    kind = pieces(face)
    for k in np.unique(kind):
        on = np.unique(face.t[kind == k])
        q = face.p[on]
        if np.abs(q[:, 0]).min() > .06:
            low, front = q[:, 1].min(), q[:, 2].min()
            face.p[on, 1], face.p[on, 2] = low + (q[:, 1] - low) * EAR[0], front + (q[:, 2] - front) * EAR[1]


# The ear's drawing in shares of its own depth and height from the lobe: the fold of its rim, and the edge of the hollow inside.
FOLD = (.20, .60), (.16, .78), (.30, .88), (.52, .875), (.70, .77), (.79, .62), (.78, .48), (.69, .36), (.54, .275), (.40, .26)
HOLLOW = (.28, .74), (.46, .735), (.58, .64), (.60, .50), (.52, .39), (.38, .33), (.20, .33)
EAR_SHADE, HOLLOW_SHADE, FOLD_INK = (.87, .78, .75), (.68, .55, .52), '#8d5246'


BEHIND_LINE = .0013  # how wide the line on the ear's back edge is


def ears(face):
    """[(its points, its triangles)] of the two ears, loose pieces of the face."""
    kind = pieces(face)
    parts = [(np.unique(face.t[kind == k]), kind == k) for k in np.unique(kind)]
    return [(on, t) for on, t in parts if np.abs(face.p[on, 0]).min() > .06]


def drawn_ears(face, c):
    """The rim's fold and the shade of the hollow on the ears' outer side."""
    for on, own in ears(face):
        q = face.p[on]
        (_, low, front), (_, high, back) = q.min(0), q.max(0)
        side = np.sign(q[:, 0].mean())
        t = face.p[face.t]
        out_ = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])[:, 0] * side
        near = c.p[:, 0] * side > .06
        on_ear = near & own[c.triangle] & (out_[c.triangle] > 0)
        z, y = (c.p[:, 2] - front) / (back - front), (c.p[:, 1] - low) / (high - low)
        lining = own[c.triangle] & (part_uv(face, c)[:, 0] > INSIDE_AT[0]) & (part_uv(face, c)[:, 1] < INSIDE_AT[1])
        c.lay(lining, np.median(c.colour[own[c.triangle] & ~lining], 0))  # a corner of the picture is the mouth's and the ear's too
        skin = c.colour
        for ring, shade in ((FOLD, EAR_SHADE), (HOLLOW, HOLLOW_SHADE)):
            ring = np.array((*ring, (-.1, ring[-1][1] - .05), (-.1, ring[0][1] + .05)))
            within = on_ear & inside(ring, np.stack([z, y], 1))
            c.lay(within, skin[within] * shade)
        mm = lambda points: [(a * (back - front) * 1000, b * (high - low) * 1000) for a, b in points]
        z, y = z * (back - front) * 1000, y * (high - low) * 1000
        c.lay(on_ear & line(z, y, mm(FOLD), 1.7), rgb(FOLD_INK))
        c.lay(on_ear & line(z, y, mm(HOLLOW[1:-1]), .9), rgb(FOLD_INK), .7)
        # Where it stands off the hair behind it a line of its own: from behind it was a bare light slit in the dark hair.
        levels = np.linspace(low, high, 15)
        edge = [max(q[np.abs(q[:, 1] - v) < .004][:, 2], default=-1) for v in levels]
        c.lay(near & own[c.triangle] & (c.p[:, 2] > np.interp(c.p[:, 1], levels, edge) - BEHIND_LINE), rgb(FOLD_INK))


def rounded_ears(face):
    """The light takes an ear as one plain bump: by its own folds the sun cut it into a white slit and a dot."""
    for on, _ in ears(face):
        q = face.p[on]
        middle = q.mean(0) - [np.sign(q[:, 0].mean()) * .030, 0, .004]
        face.n[on] = unit((q - middle) / np.array([.030, .045, .034]) ** 2)


LID = ((.0262, 1.4425), (.0300, 1.4410), (.0360, 1.4403), (.0430, 1.4403), (.0490, 1.4411), (.0535, 1.4430), (.0570, 1.4462), (.0592, 1.4500), (.0600, 1.4545))
LASHES = (((.0560, 1.4552), (.0610, 1.4556), .0026), ((.0605, 1.4555), (.0640, 1.4566), .0016), ((.0635, 1.4566), (.0662, 1.4578), .0008),
          ((.0585, 1.4562), (.0634, 1.4602), .0006), ((.0555, 1.4570), (.0594, 1.4612), .0006))


def lashes(c, x, y):
    """One even line under the eye, and at the outer corner a short wing with a few fine hairs in place of the ragged hook."""
    under, corner = (y < 1.4440) & (x < .0590) | (x > .0545) & (y < 1.4530), x > .0595
    shown = (under | corner) & line(x, y, LID, .0011)
    for a, b, wide in LASHES:
        shown |= (corner | under | (y > 1.4560)) & line(x, y, (a, b), wide)
    c.a[c.row, c.col, 3] = np.where(shown, 255, np.where(under | corner, 0, c.a[c.row, c.col, 3]))


def behind_lips(face, p):
    """Which of the places `p` lie on the lips' inner side, which only an open mouth shows."""
    size, half = 900, .025
    middle = np.array([0, MOUTH[1], 0])
    front, share = raster.shot(face.p, face.t, 0, middle, half, (size, size))
    seen = np.einsum('nk,nkc->nc', share.reshape(-1, 3), face.p[face.t[front.ravel()]])[:, 2].reshape(size, size)
    q = p - middle
    row, col = (((k / half + 1) * size / 2).astype(int).clip(0, size - 1) for k in (-q[:, 1], -q[:, 0]))
    return (np.abs(q[:, 0]) < .0175) & (np.abs(q[:, 1]) < .012) & (p[:, 2] < -.05) & (p[:, 2] > seen[row, col] + .0010)


def painted(figure):
    face, lash, iris, white = (figure.part(k) for k in ('Face_00_SKIN', 'Eyeline', 'EyeIris', 'EyeWhite'))
    for q in (face, lash, iris, white):
        narrowed(q)
    white.p[:, 2] += .004 * soft(np.abs(white.p[:, 0]), .040, .052)  # behind the closed lid at the outer corner too
    now = pursed(face.p)
    face.targets, face.p = [pursed(face.p + d) - now for d in face.targets], now
    sealed(face)
    face.n[behind_lips(face, face.p)] = INWARD  # the light from behind drew a white line on what turned away
    heard(face)
    rounded_ears(face)
    still_brows(face)
    downcast(face)
    c = over.Canvas(lash)
    x, y = np.abs(c.p[:, 0]), c.p[:, 1]
    brow = (part_uv(lash, c)[:, 1] > .48) & (part_uv(lash, c)[:, 1] < .78)
    c.lay(~brow, rgb(LASH))
    lashes(c, x, y)
    c.a[c.row[brow], c.col[brow], 3] = 0  # the brows are painted on the skin
    c.part.image = Image.fromarray(c.a.clip(0, 255).astype(np.uint8), 'RGBA')
    c = over.Canvas(white)
    c.a[..., :3] = rgb('#ece9ec')
    c.lay(c.p[:, 1] > EYE[1] + .0062, rgb('#b9b6c4'))  # the lid's shade
    white.image = Image.fromarray(c.a.clip(0, 255).astype(np.uint8), 'RGBA')
    c = over.Canvas(iris)
    dx, dy = np.abs(c.p[:, 0]) - IRIS_AT[0], c.p[:, 1] - IRIS_AT[1]
    r = np.hypot(dx, dy)
    c.a[..., 3] = 255  # round the iris its mesh is the eye's white: nothing lies behind it there
    c.a[..., :3] = rgb('#ece9ec')
    c.lay(dy > .0062, rgb('#b9b6c4'))
    c.lay(r < IRIS, rgb('#3b3a40'))
    c.lay(r < IRIS * .86, rgb('#737278'))
    c.lay((r < IRIS * .80) & (dy < -.0012), rgb('#9c9ba1'))
    c.lay((r < IRIS * .86) & (dy > .0034), rgb('#4a494f'))
    c.lay(r < IRIS * .40, rgb('#15151c'))
    left = c.p[:, 0]  # the light comes from one side for both eyes
    glint = np.hypot(left - np.sign(left) * IRIS_AT[0] - .0026, dy - .0028) < .0017
    c.lay(glint, rgb('#f4f4f6'))
    iris.image = Image.fromarray(c.a.clip(0, 255).astype(np.uint8), 'RGBA')
    for q in (face, figure.part('Body_00_SKIN')):
        c = over.Canvas(q)
        c.a[..., :3] *= np.array(FACE if q is face else SKIN) / PAINTED
        if q is face:
            c.a[:int(INSIDE_AT[1] * len(c.a)), int(INSIDE_AT[0] * len(c.a)):, :3] *= INSIDE  # teeth and tongue: no shadow reaches them in the game
            x, y, front = np.abs(c.p[:, 0]), c.p[:, 1], c.p[:, 2] < -.05
            u, v = part_uv(face, c).T
            lining = (u > INSIDE_AT[0]) & (v < INSIDE_AT[1])
            c.lay(lining & (x > .0088), np.array([70., 25., 28.]))  # no pale wedge in the open mouth's corners
            c.lay(lining & (x <= .0088), np.array([90., 35., 37.]), .55)  # grey teeth were a cold spot between warm lips
            front &= ~lining  # the lips' paint fell on the lining too: bands across the open mouth
            lip = front & (x < .023) & (y > 1.372) & (y < 1.396) & (c.colour[:, 0] - c.colour[:, 1] > 66)
            c.lay(lip, rgb(LIP))
            under = 1.3857 - y  # the lower lip, fuller than the old file's
            c.lay(front & (under > 0) & (under < .0074 * (1 - (x / .0140) ** 4).clip(0) ** .7), rgb(LIP_LOW))
            c.lay(front & (under <= 0) & (under > -.0021 * (1 - (x / .0135) ** 2).clip(0) ** .6), rgb(LIP))
            opened = face.targets[next(k for k, name in enumerate(figure.expressions) if name.endswith('MTH_A'))]
            still = opened[face.t].mean(1)[c.triangle, 1] > -.0020
            c.lay(front & (under > 0) & (under < .0060) & (x < .0125) & still, rgb(LIP))  # the upper lip's lower edge keeps the upper lip's colour
            c.lay(front & (np.abs(under - .0092) < .0008 * (1 - (x / .0068) ** 2)), rgb('#c78f7e'))
            c.lay(front & (np.abs(y - np.interp(x, *BROW)) < np.interp(x, *BROW_THICK)) & (x > BROW[0][0]) & (x < BROW[0][-1]), rgb(INK))
            c.lay(front & (x < .0172) & (np.abs(y - 1.3857 + .042 * (x - .004).clip(0) + CORNER[1] * np.exp(-((x - CORNER[0][0]) / .0075) ** 2)) < .0006), rgb(LIP_DARK))
            c.lay(behind_lips(face, c.p) & ~lining, rgb(MOUTH_DARK))  # in the lips' own colours they were pale wedges in the open mouth's corners
            near = lambda points, wide: (1 - np.min([np.hypot(x - a - (b_ - a) * k, y - h - (g - h) * k) for (a, h), (b_, g) in zip(points[:-1], points[1:]) for k in np.linspace(0, 1, 12)], 0) / wide).clip(0, 1)
            shade = .35 * soft(near(((.0680, 1.4180), (.0585, 1.4020), (.0490, 1.3850), (.0380, 1.3740)), .0085), 0, .75) * soft(x, .034, .052)
            shade = np.maximum(shade, soft(1 - np.hypot(x / .0095, (y - 1.4020) / .0030), 0, .45)) * front
            c.lay(front, c.colour[front] * (1 - (1 - np.array(SHADOW)) * .55 * shade[front, None]))
            # The hair's shade on the temple and the ear, seen from behind between the lock and the mane.
            deep = soft(c.p[:, 2], -.030, -.004) * soft(x, .045, .058)
            c.lay(deep > 0, c.colour[deep > 0] * (1 - (1 - np.array(TEMPLE)) * deep[deep > 0, None]))
            drawn_ears(face, c)
            c.lay(front & line(x, y, ((.0468, 1.4062), (.0452, 1.3950), (.0432, 1.3830)), .0008), rgb('#7d5c52'))  # the thin seam down to the jaw
        else:
            bare = (c.p[:, 1] > 1.24) & (np.abs(c.p[:, 0]) < .2)
            ahead = (1 - soft(c.p[bare, 2], -.010, .018))[:, None] * soft(c.p[bare, 1], 1.345, 1.385)[:, None]
            c.lay(bare, np.array(SKIN) * (1 - ahead) + np.array(FACE) * ahead)  # the old file had a red shade painted on the neck
            c.lay(bare & (c.p[:, 1] > 1.40) & (c.p[:, 2] > .024), np.array(SKIN) * HAIR_SHADE)
        c.done()
    return face


def part_uv(part, canvas):
    h, w = canvas.a.shape[:2]
    return np.stack([(canvas.col + .5) / w, (canvas.row + .5) / h], 1)
