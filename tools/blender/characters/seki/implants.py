"""What Mori put in after the wreck (ADR-0132 E8s, sheet 2): sensors over the ears, strips on the cheeks, the throat plate, ports on the
neck and nape with their paths, the plate over the spine and the seams on the collarbones; and her hair clip. Own shapes in cold grey."""
import numpy as np

import kneepads
import over
import sheets
from model import HAIR, Part, normals, unit
from sheets import flat, lay, line, rgb

SIZE = 1024
METAL, LIGHT, SHADE, INK, GLASS = '#77777f', '#95959e', '#55555e', '#232329', '#3b3b44'
# (|x|, height, radius)
NAPE = ((.0215, 1.386, .0112), (.0170, 1.356, .0088), (.0230, 1.328, .0102))
NAPE_SHADE = np.array([.14, .27, .24])
SIDE = (.031, 1.3475, .0088)
THROAT = ([1.352, 1.342, 1.330, 1.315, 1.300, 1.288, 1.277, 1.272], [.030, .029, .023, .0185, .0165, .0150, .0120, .0060])
SPINE = ([1.3230, 1.3190, 1.3100, 1.3030, 1.2985, 1.2920, 1.2840, 1.2780], [.0095, .0140, .0185, .0170, .0230, .0290, .0270, .0180])


def rings(a, b, s, t):
    im = flat(a, METAL)
    lay(im, t < .22, SHADE)
    lay(im, (t > .22) & (t < .30), INK)
    lay(im, (t > .52) & (t < .60), INK)
    lay(im, t >= .60, GLASS)
    lay(im, t > .82, LIGHT)
    lay(im, (t > .30) & (t < .52) & (np.abs(s - .3) < .12), LIGHT)
    return im


def port(at, way, r, high=.0045):
    way = unit(np.asarray(way, float))
    x = unit(np.cross([0, 1., 0], way))
    y = np.cross(way, x)
    a = np.linspace(0, 2 * np.pi, 13)
    round_ = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
    return sheets.Sheet(np.array([at + round_ * r * k + way * h for k, h in ((1.04, -.003), (1, high * .7), (.86, high), (.55, high), (.42, high * .45), (.02, high * .5))]), rings, 'port', 1.6)


def throat(a, b, s, t):
    im, u, y = flat(a, METAL), np.abs(2 * s - 1), t * .080
    lay(im, u > .62, SHADE)
    lay(im, np.abs(u - .62) < .05, INK)
    lay(im, (u < .60) & (y < .020), GLASS)
    for level in (.021, .034, .046, .057, .067):
        lay(im, (u < .60) & (y > level + .004 * u) & (y < level + .004 + .004 * u), LIGHT)
        lay(im, (u < .60) & (np.abs(y - level - .004 * u) < .0007), INK)
    lay(im, (u > .93) | (t > .975), INK)
    return im


def spine(a, b, s, t):
    im, u = flat(a, METAL), np.abs(2 * s - 1)
    lay(im, u > .74, SHADE)
    lay(im, np.abs(u - .74) < .045, INK)
    lay(im, (np.abs(t - .40 - .06 * (1 - u)) < .013), INK)
    lay(im, (u < .42) & (t > .08) & (t < .30), LIGHT)
    lay(im, (np.abs(u - .42) < .04) & (t > .08) & (t < .30), INK)
    lay(im, (np.abs(u - .30 - .5 * (t - .55)) < .035) & (t > .52) & (t < .86), INK)
    lay(im, (u > .93) | (t < .02) | (t > .98), INK)
    return im


def sensor(a, b, s, t):
    im, u = flat(a, METAL), np.abs(2 * s - 1)
    lay(im, u > .66, SHADE)
    lay(im, np.abs(u - .66) < .05, INK)
    lay(im, (u < .24) & (t > .14) & (t < .62), GLASS)
    lay(im, (np.abs(u - .24) < .06) & (t > .14) & (t < .62), INK)
    lay(im, (np.abs(t - .70) < .012) & (u < .66), INK)
    lay(im, (u < .3) & (np.abs(t - .84) < .06), INK)
    lay(im, (u < .16) & (np.abs(t - .84) < .03), LIGHT)
    return im


def strip(a, b, s, t):
    im = flat(a, METAL)
    lay(im, (s < .22) | (s > .78), INK)
    lay(im, np.abs(t - .7) < .04, INK)
    return im


def clip(a, b, s, t):
    im = flat(a, '#e8612c')
    lay(im, (t < .26) | (t > .74), '#a83c18')
    return im


def on_neck(skin, axis, x, y, back):
    """(place on the skin, way out) at `x` across the neck and the height `y`, seen from behind or from the front."""
    turn = 1. if back else -1.
    o, d = np.array([x, y, turn * .3]), np.array([0, 0, -turn])
    far = kneepads.hit(o, d, skin.p, skin.t)
    if not np.isfinite(far):
        far = .3 - turn * axis[2] - .03
    p = o + d * far
    return p, unit(np.array([p[0] - axis[0], 0, p[2] - axis[2]]))


def shield(skin, axis, table, back, lifts, cols=9):
    y, half = table
    rows = []
    for level, h in zip(y, half):
        row = [on_neck(skin, axis, u * h, level, back) for u in np.linspace(-1, 1, cols)]
        lift = np.interp(np.abs(np.linspace(-1, 1, cols)), [0, .5, .80, 1], lifts)
        rows.append([p + way * v for (p, way), v in zip(row, lift)])
    return np.array(rows)


def nape_skirt(skin, axis, jacket):
    """Skin from the neck out under the lowered collar: the old one ended where the high collar hid it."""
    a = np.radians(np.linspace(70, 290, 17))
    way = np.stack([np.sin(a), 0 * a, -np.cos(a)], 1)
    far = []
    for w in way:
        d = kneepads.hit(np.array([axis[0], 1.304, axis[2]]) + w * .3, -w, skin.p, skin.t)
        far.append(.3 - d if np.isfinite(d) else .055)
    far = np.array(far)
    rows = []
    for y, out, k in ((1.306, 0, 0), (1.297, .078, .5), (1.287, .086, .95), (1.274, .094, 1)):
        middle = np.array([axis[0], y, axis[2]])
        room = np.array([min(kneepads.hit(middle, w, jacket.p, jacket.t), .1) - .006 for w in way])  # it stays inside the jacket
        r = far + (out - far).clip(0) * k
        rows.append(middle + way * np.where(room > .03, np.minimum(r, np.maximum(room, far - .004)), r)[:, None])
    return np.array(rows)


def made(figure):
    skin, face = figure.part('Body_00_SKIN'), figure.part('Face_00_SKIN')
    axis = figure.where('C_Neck')
    neck = Part(skin.p, skin.n, skin.uv, skin.j, skin.w, skin.t[(np.abs(skin.p[skin.t][:, :, 0]) < .10).all(1)])
    head, stem = [], []
    for sign in (-1, 1):
        for x, y, r in NAPE:
            at, way = on_neck(neck, axis, sign * x, y, True)
            stem.append(port(at, way, r))
        at, way = on_neck(neck, axis, sign * SIDE[0], SIDE[1], False)
        stem.append(port(at, way, SIDE[2]))
        at, way = on_neck(neck, axis, sign * .031, 1.306, False)
        stem.append(port(at, way, .0060, .003))
        # The sensor: a slim wedge over the ear, wide at its lower end by the face.
        ends = np.array([[.1035, 1.5130, .066], [.1055, 1.4720, -.012]])
        t, ahead = np.linspace(0, 1, 7), unit(ends[1] - ends[0])
        wide = np.interp(t, [0, .06, .55, .82, .94, 1], [.0030, .0052, .0088, .0108, .0092, .0050])
        high = np.interp(t, [0, .06, .5, .9, 1], [.002, .006, .009, .010, .004])
        across = unit(np.cross(ahead, [1., 0, 0]))
        body = np.array([[(ends[0] + (ends[1] - ends[0]) * k + across * w * u + np.array([1., 0, 0]) * (h if abs(u) < .9 else -.012)) for u in (-1, -.999, -.66, 0, .66, .999, 1)] for k, w, h in zip(t, wide, high)])
        for c in (1, 5):
            body[:, c, 0] -= high * .55
        body[..., 0] *= sign
        head.append(sheets.Sheet(body, sensor, 'czujnik', 1.3))
        # The strip on the cheekbone, down and to the front.
        path = np.array([[.0735, 1.4380], [.0690, 1.4290], [.0600, 1.4180], [.0560, 1.4140]])
        row = []
        for (x, y), w in zip(path, (.0015, .0030, .0030, .0012)):
            q = []
            for u, lift in ((-1, -.001), (-.7, .0018), (.7, .0018), (1, -.001)):
                o = np.array([sign * (x + w * u * .75), y - w * u * .65, -.25])
                far = kneepads.hit(o, np.array([0, 0, 1.]), face.p, face.t)
                p = o + np.array([0, 0, far if np.isfinite(far) else .2])
                q.append(p + unit(np.array([sign * .75, 0, -.66])) * lift)
            row.append(q)
        head.append(sheets.Sheet(np.array(row), strip, 'listwa', 2.0))
    stem.append(sheets.Sheet(shield(neck, axis, THROAT, False, [.0065, .0055, .0040, -.001]), throat, 'krtan', 1.3))
    cape = sheets.Sheet(nape_skirt(neck, axis, figure.part('Tops')), lambda a, b, s, t: np.broadcast_to(np.array([243., 203, 174]) * (1 - NAPE_SHADE), (*a.shape, 3)).copy(), 'kark', .3)
    under = Part(np.concatenate([neck.p, cape.p.reshape(-1, 3)]), None, None, None, None, np.concatenate([neck.t, cape.triangles() + len(neck.p)]))
    stem.append(sheets.Sheet(shield(under, axis, SPINE, True, [.0095, .0085, .0060, -.001]), spine, 'kregoslup', 1.3))
    stem.append(cape)
    # The clip: a leaning open link on the fringe, her left.
    corners = np.array([[.004, .0165], [.0085, .0110], [.0035, -.0150], [-.0045, -.0165], [-.0085, -.0110], [-.0035, .0150], [.004, .0165]])
    middle, way = np.array([-.0745, 1.5075, -.0705]), unit(np.array([-.75, .10, -.66]))
    x = unit(np.cross([0, 1., 0], way)) * -1
    y = np.cross(way, x) * np.sign(np.cross(way, x)[1])
    lean = np.radians(24)
    ax, ay = x * np.cos(lean) - y * np.sin(lean), x * np.sin(lean) + y * np.cos(lean)
    head.append(sheets.Sheet(np.array([[middle + ax * u * k + ay * v * (k + (1 - k) * .3) + way * h for u, v in corners] for k, h in ((1.15, -.002), (1.12, .0045), (.62, .0045), (.58, -.002))]), clip, 'spinka', 1.5))
    every = head + stem
    for s in every:
        q = s.p.reshape(-1, 3)[s.triangles()]
        n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]).sum(0)
        c = s.p.reshape(-1, 3).mean(0) - (figure.where('C_Head') + [0, .08, 0] if s in head else np.array([axis[0], s.p[..., 1].mean(), axis[2]]))
        s.flip = n @ c < 0
    image, _ = sheets.picture(every, SIZE)
    p, uv, t, which = sheets.joined(every, SIZE)
    j, w = np.zeros((len(p), 4), int), np.zeros((len(p), 4))
    j[:, 0], j[:, 1], j[:, 2] = figure.bone('C_Head'), figure.bone('C_Neck'), figure.bone('C_UpperChest')
    up = which < len(head)
    high, low = np.clip((p[:, 1] - 1.345) / .06, 0, 1), np.clip((1.315 - p[:, 1]) / .05, 0, 1)
    w[:, 0] = np.where(up, 1, high)
    w[:, 2] = np.where(up, 0, low)
    w[:, 1] = 1 - w[:, 0] - w[:, 2]
    name = 'F00_001_01_Accessory_03_CLOTH'
    figure.parts[name] = Part(p, normals(p, t), uv, j, w, t, image, name, HAIR)
    paths(figure)


def paths(figure):
    """What lies in the skin: the paths between the ports, the seams on the collarbones with their round nodes."""
    c = over.Canvas(figure.part('Body_00_SKIN'))
    x, y, back = np.abs(c.p[:, 0]), c.p[:, 1], c.p[:, 2] > .015
    on = x < .2
    draw = lambda where, points, wide, colour: c.lay(on & where & line(x, y, points, wide), rgb(colour))
    for points in (((.0170, 1.356), (.0085, 1.3435), (0, 1.3435)), ((.0080, 1.3735), (0, 1.3735)), ((.0230, 1.328), (.040, 1.312), (.056, 1.318)), ((.0215, 1.386), (.034, 1.394))):
        draw(back, points, .0030, '#4b4a52')
        draw(back, points, .0016, METAL)
    front = ~back
    for points in (((.050, 1.312), (.052, 1.296), (.056, 1.285), (.050, 1.262)),):
        draw(front, points, .0044, '#4b4a52')
        draw(front, points, .0026, METAL)
    draw(front, ((.0385, 1.340), (.0420, 1.322), (.060, 1.300)), .0008, '#7a5046')
    for r, colour in ((.0075, INK), (.0062, METAL), (.0035, INK), (.0022, LIGHT)):
        c.lay(on & front & (np.hypot(x - .055, y - 1.285) < r), rgb(colour))
    # The hair's shadow on the nape: in the sun the bare neck was white in the game.
    shade = np.interp(y, (1.30, 1.34, 1.40), (1, .6, 1.)) * np.clip((c.p[:, 2] + .005) / .02, 0, 1) * (np.abs(c.p[:, 0]) < .075) * (y > 1.27)
    c.lay(on, c.colour[on] * (1 - shade[on, None] * NAPE_SHADE))
    c.done()
