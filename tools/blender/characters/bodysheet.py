"""A chart of bodies side by side (ADR-0132 E3c): front, side and back at one scale, height lines, flat light, numpy and PIL.

    python3 -I tools/blender/characters/bodysheet.py --out SHEET.png [--glowy] chars/<id>/karta.json=FILE.vrm ...

A straight projection of the files themselves, the arms let down beside the body; no renderer, so nothing hides a fault of the
mesh. The template's drawn face says nothing about the card's age, so the chart puts a tailor's dummy's plain head of the same
height in its place (`--glowy` keeps the file's own) and writes the age under the name. The picture is the same for the same files.
"""
import argparse
import io
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import karta  # noqa: E402
from bodymeasure import BODY, Cialo  # noqa: E402
from glb import Glb  # noqa: E402

PX = 330  # pixels a metre
WIDE, TALL, FLOOR = .96, 2.06, .08  # metres of a cell, and of the ground under the feet
ARMS_DOWN = 90  # degrees the line from the shoulder's joint to the elbow's is under the level, as the engine hangs an arm
DUMMY = (206, 196, 186)
EGG = .36, .43  # half the width and half the depth of the dummy's head to its height
GROUND, LINE, INK = (232, 233, 236), (196, 199, 206), (40, 42, 50)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'  # Pillow's own has no Polish letters
SIDES = (('przód', lambda p: (p[:, 0], p[:, 2])), ('bok', lambda p: (p[:, 2], -p[:, 0])), ('tył', lambda p: (-p[:, 0], -p[:, 2])))


def arms_down(glb, p, at, skin):
    """The points with the upper arms turned down: each arm by its bones' weights."""
    names = [glb.json['nodes'][j]['name'] for j in glb.json['skins'][skin]['joints']]
    binds = glb.array(glb.json['skins'][skin]['inverseBindMatrices'])
    j, w = glb.array(at['JOINTS_0']), glb.array(at['WEIGHTS_0']).astype(float)
    out = p.copy()
    for side, way in (('L', 1), ('R', -1)):
        own = [i for i, n in enumerate(names) if f'_{side}_' in n and any(k in n for k in ('Arm', 'Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little'))]
        share = (np.isin(j, own) * w).sum(1)
        hub = -binds[names.index(f'J_Bip_{side}_UpperArm')][12:15].astype(float)
        line = -binds[names.index(f'J_Bip_{side}_LowerArm')][12:15].astype(float) - hub
        a = (np.radians(ARMS_DOWN) - np.arctan2(-line[1], np.abs(line[0]))) * way
        turn = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
        out += share[:, None] * ((p - hub) @ turn.T + hub - p)
    return out


def smooth(p, t):
    """A normal a triangle, the mean of its corners' (points in one place count as one), so a flat colour shows the form, not the net."""
    _, back = np.unique(p.round(5), axis=0, return_inverse=True)
    n = np.zeros((back.max() + 1, 3))
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for i in range(3):
        np.add.at(n, back.ravel()[t[:, i]], face)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    n = n[back.ravel()[t]].mean(1)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def egg(top, chin, z):
    """The dummy's head as a part to draw: an ellipsoid from the crown to the chin, a little narrower below."""
    up, turn = np.linspace(0, np.pi, 17), np.linspace(0, 2 * np.pi, 33)
    u, v = (g.ravel() for g in np.meshgrid(up, turn, indexing='ij'))
    tall = top - chin
    slim = 1 - .22 * np.clip(-np.cos(u), 0, 1)
    p = np.column_stack([EGG[0] * tall * np.sin(u) * np.cos(v) * slim, (top + chin) / 2 + tall / 2 * np.cos(u), z + EGG[1] * tall * np.sin(u) * np.sin(v) * slim])
    i, j = (g.ravel() for g in np.meshgrid(np.arange(16), np.arange(32), indexing='ij'))
    a, b, c, d = i * 33 + j, i * 33 + j + 1, (i + 1) * 33 + j + 1, (i + 1) * 33 + j
    t = np.concatenate([np.column_stack([a, b, c]), np.column_stack([a, c, d])])
    return p[t], np.zeros((len(t), 3, 2)), np.full((1, 1, 4), (*DUMMY, 255), np.uint8), 'OPAQUE', smooth(p, t)


def triangles(path, heads=False):
    """[(corners, UVs, picture, how it covers, normals)] of the file's primitives, the arms down; the head a dummy's unless `heads`."""
    glb, out, skull = Glb(path), [], []
    skins = {n['mesh']: n['skin'] for n in glb.json['nodes'] if 'mesh' in n}
    for number, mesh in enumerate(glb.json['meshes']):
        for q in mesh['primitives']:
            at, t = q['attributes'], glb.array(q['indices']).reshape(-1, 3).astype(int)
            skin, name = skins.get(number, BODY), glb.json['materials'][q['material']]['name']
            p = arms_down(glb, glb.array(at['POSITION']).astype(float), at, skin)
            if not heads:
                names = [glb.json['nodes'][j]['name'] for j in glb.json['skins'][skin]['joints']]
                of_head = (np.isin(glb.array(at['JOINTS_0']), [i for i, n in enumerate(names) if n == 'J_Bip_C_Head' or 'Face' in n or 'Hair' in n]) * glb.array(at['WEIGHTS_0'])).sum(1) > .5
                gone = of_head[t].all(1) if number == BODY and 'HAIR' not in name else np.ones(len(t), bool)
                if 'SKIN' in name and gone.any():
                    skull.append(p[t[gone]].reshape(-1, 3))
                t = t[~gone]
                if not len(t):
                    continue
            picture = np.asarray(Image.open(io.BytesIO(glb.image(q['material']))).convert('RGBA'))
            out.append((p[t], glb.array(at['TEXCOORD_0'])[t], picture, glb.json['materials'][q['material']].get('alphaMode', 'OPAQUE'), smooth(p, t)))
    if skull:
        own = np.concatenate(skull)
        out.append(egg(own[:, 1].max(), own[own[:, 2] < np.median(own[:, 2]), 1].min(), (own[:, 2].min() + own[:, 2].max()) / 2 + .01))
    return out


def label(name):
    """The name and the age of a card's path, any other text as it is."""
    if not name.endswith('.json'):
        return name
    card = karta.wczytaj(name)
    return f"{card['imie']}, {card['wiek']['lata']} lat"


def draw(canvas, depth, parts, project, left, floor):
    light = np.array([.25, .35, .9])
    for tri, uv, picture, alpha, normal in sorted(parts, key=lambda q: q[3] == 'BLEND'):
        flat = tri.reshape(-1, 3)
        sx, near = project(flat)
        x = (left + np.asarray(sx) * PX).reshape(-1, 3)
        y = (floor - flat[:, 1] * PX).reshape(-1, 3)
        z = np.asarray(near).reshape(-1, 3)  # the least is the nearest
        area = (x[:, 1] - x[:, 0]) * (y[:, 2] - y[:, 0]) - (x[:, 2] - x[:, 0]) * (y[:, 1] - y[:, 0])
        across, away = project(normal)
        n = np.column_stack([across, normal[:, 1], -np.asarray(away)])
        shade = .74 + .30 * np.clip(n @ light * np.where(n[:, 2] < 0, -1, 1), 0, 1)
        h, w = picture.shape[:2]
        for i in np.flatnonzero(np.abs(area) > 1e-3):
            x0, x1 = max(int(np.floor(x[i].min())), 0), min(int(np.ceil(x[i].max())) + 1, canvas.shape[1])
            y0, y1 = max(int(np.floor(y[i].min())), 0), min(int(np.ceil(y[i].max())) + 1, canvas.shape[0])
            if x0 >= x1 or y0 >= y1:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
            b = ((gx - x[i, 0]) * (y[i, 2] - y[i, 0]) - (x[i, 2] - x[i, 0]) * (gy - y[i, 0])) / area[i]
            c = ((x[i, 1] - x[i, 0]) * (gy - y[i, 0]) - (gx - x[i, 0]) * (y[i, 1] - y[i, 0])) / area[i]
            a = 1 - b - c
            far = a * z[i, 0] + b * z[i, 1] + c * z[i, 2]
            on = (a >= 0) & (b >= 0) & (c >= 0) & (far < depth[y0:y1, x0:x1])
            if not on.any():
                continue
            u = a[on, None] * uv[i, 0] + b[on, None] * uv[i, 1] + c[on, None] * uv[i, 2]
            col = picture[(u[:, 1] * h).astype(int) % h, (u[:, 0] * w).astype(int) % w].astype(float)
            keep = col[:, 3] > (8 if alpha == 'BLEND' else 127) if alpha != 'OPAQUE' else np.ones(len(col), bool)
            rows, cols = np.nonzero(on)
            rows, cols, col = rows[keep] + y0, cols[keep] + x0, col[keep]
            k = col[:, 3:] / 255 if alpha == 'BLEND' else 1.0
            canvas[rows, cols] = canvas[rows, cols] * (1 - k) + col[:, :3] * shade[i] * k
            depth[rows, cols] = far[on][keep]


def sheet(bodies, heads=False):
    """The picture of [(name or card, path)]."""
    w, h = int(WIDE * PX), int(TALL * PX)
    pic = np.full((h * len(SIDES), w * len(bodies), 3), GROUND, float)
    for row in range(len(SIDES)):
        for cm in range(0, 200, 10):
            y = int(h * (row + 1) - FLOOR * PX - cm / 100 * PX)
            pic[y:y + (2 if cm % 50 == 0 else 1)] = LINE
    tall = []
    for i, (_, path) in enumerate(bodies):
        parts = triangles(path, heads)
        tall.append(Cialo(Glb(path)).crown())
        for row, (_, project) in enumerate(SIDES):
            view = pic[h * row:h * (row + 1), w * i:w * (i + 1)]
            draw(view, np.full(view.shape[:2], np.inf), parts, project, w / 2, h - FLOOR * PX)
    image = Image.fromarray(pic.round().clip(0, 255).astype(np.uint8))
    pen, font = ImageDraw.Draw(image), ImageFont.truetype(FONT, 13) if os.path.exists(FONT) else ImageFont.load_default(15)
    for row, (side, _) in enumerate(SIDES):
        base = h * (row + 1) - FLOOR * PX
        for cm in range(50, 200, 50):
            pen.text((4, base - cm / 100 * PX - 18), f'{cm} cm', INK, font)
        pen.text((4, h * row + 4), side, INK, font)
        for i, (name, _) in enumerate(bodies):
            y = base - tall[i] * PX
            pen.line((w * i + 30, y, w * (i + 1) - 30, y), INK)
            pen.text((w * i + w / 2, h * row + 6), f'{label(name)}, {tall[i] * 100:.0f} cm', INK, font, anchor='ma')
    return image


def main(argv):
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('--out', required=True)
    args.add_argument('--glowy', action='store_true')
    args.add_argument('bodies', nargs='+')
    a = args.parse_args(argv)
    sheet([tuple(b.split('=', 1)) for b in a.bodies], a.glowy).save(a.out, 'PNG')
    print(f'ARKUSZ {a.out}: {len(a.bodies)} ciał')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
