"""The face of the drawing's sheet 2 on the old mesh (ADR-0132 E8s): narrower grey eyes, straight brows, muted lips. Expressions stay."""
import numpy as np
from PIL import Image

import over
from sheets import rgb
from shape import soft

EYE = np.array([.0395, 1.4505])
WIDER, LOWER = 1.24, .97
IRIS, IRIS_AT = .0096, np.array([.0388, 1.4515])
BROW = ([.010, .016, .030, .046, .060, .070, .078], [1.4588, 1.4604, 1.4646, 1.4692, 1.4722, 1.4716, 1.4690])
BROW_THICK = ([.010, .015, .020, .034, .050, .064, .070], [.0002, .0015, .0022, .0024, .0019, .0008, .0001])
SKIN = 245., 207., 184.  # one colour for the face, the neck and the hands
PAINTED = np.array([248, 224, 208])  # the old file's
HAIR_SHADE = .80, .68, .66  # skin under the hair behind the ear
INSIDE = .50, .46, .46
INK, LASH, LIP, LIP_DARK = '#20253a', '#1d1a22', '#d0948a', '#8f5650'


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


def painted(figure):
    face, line, iris, white = (figure.part(k) for k in ('Face_00_SKIN', 'Eyeline', 'EyeIris', 'EyeWhite'))
    for q in (face, line, iris, white):
        narrowed(q)
    white.p[:, 2] += .004 * soft(np.abs(white.p[:, 0]), .040, .052)  # behind the closed lid at the outer corner too
    still_brows(face)
    c = over.Canvas(line)
    x, y = np.abs(c.p[:, 0]), c.p[:, 1]
    brow = (part_uv(line, c)[:, 1] > .48) & (part_uv(line, c)[:, 1] < .78)
    c.lay(~brow, rgb(LASH))
    c.a[c.row[brow], c.col[brow], 3] = 0  # the brows are painted on the skin
    c.part.image = Image.fromarray(c.a.clip(0, 255).astype(np.uint8), 'RGBA')
    c = over.Canvas(white)
    c.a[..., :3] = rgb('#ece9ec')
    c.lay(c.p[:, 1] > EYE[1] + .0062, rgb('#b9b6c4'))  # the lid's shade
    white.image = Image.fromarray(c.a.clip(0, 255).astype(np.uint8), 'RGBA')
    c = over.Canvas(iris)
    dx, dy = np.abs(c.p[:, 0]) - IRIS_AT[0], c.p[:, 1] - IRIS_AT[1]
    r = np.hypot(dx, dy)
    c.a[..., 3] = 0
    c.a[..., :3] = rgb('#3a3b47')
    c.a[c.row, c.col, 3] = np.where(r < IRIS, 255, 0)
    c.lay(r < IRIS * .86, rgb('#6d6f7e'))
    c.lay((r < IRIS * .80) & (dy < -.0012), rgb('#9a9dab'))
    c.lay((r < IRIS * .86) & (dy > .0034), rgb('#474955'))
    c.lay(r < IRIS * .40, rgb('#15151c'))
    left = c.p[:, 0]  # the light comes from one side for both eyes
    glint = np.hypot(left - np.sign(left) * IRIS_AT[0] - .0026, dy - .0028) < .0017
    c.lay(glint, rgb('#f4f4f6'))
    iris.image = Image.fromarray(c.a.clip(0, 255).astype(np.uint8), 'RGBA')
    for q in (face, figure.part('Body_00_SKIN')):
        c = over.Canvas(q)
        c.a[..., :3] *= np.array(SKIN) / PAINTED
        if q is face:
            c.a[:int(.17 * len(c.a)), int(.859 * len(c.a)):, :3] *= INSIDE  # teeth and tongue: no shadow reaches them in the game
            x, y, front = np.abs(c.p[:, 0]), c.p[:, 1], c.p[:, 2] < -.05
            lip = front & (x < .023) & (y > 1.372) & (y < 1.396) & (c.colour[:, 0] - c.colour[:, 1] > 66)
            c.lay(lip, rgb(LIP))
            c.lay(front & (np.abs(y - np.interp(x, *BROW)) < np.interp(x, *BROW_THICK)) & (x > BROW[0][0]) & (x < BROW[0][-1]), rgb(INK))
            c.lay(front & (x < .0195) & (np.abs(y - 1.3857 + .35 * (x - .004).clip(0) * .12) < .0006), rgb(LIP_DARK))
        else:
            bare = (c.p[:, 1] > 1.24) & (np.abs(c.p[:, 0]) < .2)
            c.lay(bare, SKIN)  # the old file had a red shade painted on the neck
            c.lay(bare & (c.p[:, 1] > 1.40) & (c.p[:, 2] > .024), np.array(SKIN) * HAIR_SHADE)
        c.done()
    return face


def part_uv(part, canvas):
    h, w = canvas.a.shape[:2]
    return np.stack([(canvas.col + .5) / w, (canvas.row + .5) / h], 1)
