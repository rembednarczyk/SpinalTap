"""The face of the drawing's sheet 2 on the old mesh (ADR-0132 E8s): narrower grey eyes, straight brows, muted lips. Expressions stay."""
import numpy as np
from PIL import Image

import kneepads
import over
from sheets import rgb
from shape import soft

EYE = np.array([.0395, 1.4505])
WIDER, LOWER = 1.24, .88
IRIS, IRIS_AT = .0096, np.array([.0388, 1.4515])
BROW = ([.010, .016, .030, .046, .060, .070, .078], [1.4612, 1.4630, 1.4692, 1.4748, 1.4768, 1.4748, 1.4710])
BROW_THICK = ([.010, .015, .020, .034, .050, .064, .070], [.0003, .0024, .0034, .0034, .0026, .0009, .0001])
SKIN = np.array([243, 203, 174]) / np.array([248, 224, 208])
INSIDE = .50, .46, .46
INK, LASH, LIP, LIP_DARK = '#20253a', '#1d1a22', '#dba692', '#a8685c'


def narrowed(part):
    p = part.p
    side = np.where(p[:, 0] < 0, -1., 1.)
    x, y = np.abs(p[:, 0]) - EYE[0], p[:, 1] - EYE[1]
    k = 1 - soft(np.hypot(x / 1.5, y), .0135, .028)
    k = np.where(p[:, 2] < .0, k, 0)
    p[:, 0], p[:, 1] = side * (EYE[0] + x * (1 + (WIDER - 1) * k)), EYE[1] + y * (1 + (LOWER - 1) * k) + .0035 * k * (x / .02).clip(-1, 1)
    for d in part.targets:
        d[:, 1] *= 1 + (LOWER - 1) * k


def brows(part, face):
    """The brows' strips laid along the drawing's line, on the skin."""
    p, on = part.p, (part.uv[:, 1] > .48) & (part.uv[:, 1] < .78)
    x = np.abs(p[on, 0])
    order = np.interp(x, *BROW)
    middle = np.polyval(np.polyfit(x, p[on, 1], 2), x)
    p[on, 1] = order + (p[on, 1] - middle)
    for i in np.flatnonzero(on):
        far = kneepads.hit(np.array([p[i, 0], p[i, 1], -.25]), np.array([0, 0, 1.]), face.p, face.t)
        if np.isfinite(far):
            p[i, 2] = -.25 + far - .0011
    for d in part.targets:
        d[on] = 0


def painted(figure):
    face, line, iris, white = (figure.part(k) for k in ('Face_00_SKIN', 'Eyeline', 'EyeIris', 'EyeWhite'))
    for q in (face, line, iris, white):
        narrowed(q)
    brows(line, face)
    c = over.Canvas(line)
    x, y = np.abs(c.p[:, 0]), c.p[:, 1]
    brow = (part_uv(line, c)[:, 1] > .48) & (part_uv(line, c)[:, 1] < .78)
    c.lay(~brow, rgb(LASH))
    inside = np.abs(y - np.interp(x, *BROW)) < np.interp(x, *BROW_THICK)
    c.lay(brow, rgb(INK))
    c.a[c.row[brow], c.col[brow], 3] = np.where(inside[brow], 255, 0)
    c.part.image = Image.fromarray(c.a.clip(0, 255).astype(np.uint8), 'RGBA')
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
        c.a[..., :3] *= SKIN
        if q is face:
            c.a[:int(.17 * len(c.a)), int(.859 * len(c.a)):, :3] *= INSIDE  # teeth and tongue: no shadow reaches them in the game
            x, y, front = np.abs(c.p[:, 0]), c.p[:, 1], c.p[:, 2] < -.05
            lip = front & (x < .023) & (y > 1.372) & (y < 1.396) & (c.colour[:, 0] - c.colour[:, 1] > 66)
            c.lay(lip, rgb(LIP))
            c.lay(front & (x < .0195) & (np.abs(y - 1.3857 + .35 * (x - .004).clip(0) * .12) < .0006), rgb(LIP_DARK))
            # A seam from the strip on the cheek to the jaw.
            for (ax, ay), (bx, by) in (((.0555, 1.4135), (.0525, 1.398)),):
                k = ((y - ay) / (by - ay)).clip(0, 1)
                c.lay((np.abs(x - ax - k * (bx - ax)) < .0004) & (y < ay) & (y > by) & (c.p[:, 2] < 0), rgb('#8a5f55'))
        c.done()
    return face


def part_uv(part, canvas):
    h, w = canvas.a.shape[:2]
    return np.stack([(canvas.col + .5) / w, (canvas.row + .5) / h], 1)
