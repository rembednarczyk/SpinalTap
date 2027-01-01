"""What Mori put in after the wreck (ADR-0132 E8s, sheet 2): sensors over the ears, strips on the cheeks, the throat plate, ports on the
neck and nape with their paths, the plate over the spine and the seams on the collarbones; and her hair clip. Own shapes in cold grey."""
import numpy as np
from scipy.interpolate import PchipInterpolator

import bob
import hairdo
import kneepads
import over
import sheets
import standcollar
from model import HAIR, Part, normals, unit
from facework import FACE, HAIR_SHADE, SKIN
from legs import lent
from sheets import flat, lay, line, rgb

SIZE = 1024
METAL, LIGHT, SHADE, INK, GLASS = '#77777f', '#95959e', '#55555e', '#232329', '#3b3b44'
# (|x|, height, radius)
NAPE = ((.0215, 1.386, .0112), (.0170, 1.3595, .0088), (.0285, 1.3345, .0102))
NECK_SKIN = np.array(FACE) * .97
NAPE_SHADE = np.array([.18, .255, .24])
IN_SUN = np.array([.87, .87, .93])  # the nape's bare skin under that: in full sun it was yellow and too light
SIDE = (.0375, 1.3425, .0078)
# The throat's plate, from inside the jaw down to under the shirt's edge: height, half width, how far its middle stands off the skin.
THROAT = np.array([(1.3760, .0290, .0040), (1.3670, .0312, .0060), (1.3570, .0320, .0065), (1.3450, .0302, .0065), (1.3340, .0264, .0068), (1.3230, .0222, .0078), (1.3130, .0186, .0104),
                   (1.3050, .0162, .0145), (1.2985, .0143, .0145), (1.2930, .0126, .0050), (1.2885, .0112, .0015), (1.2820, .0095, .0002)])
JAW = 1.3570  # over this height the plate goes straight up into the head
# Across, from the middle: the plate, its rail, a dark gap, and the neck's skin that swells over the edge.
THROAT_ACROSS, THROAT_LIFT, SWELL = (0, .42, .74, .84, .89, .95, 1.), (1, .92, .70, .42, 0, 0, 0), (0, 0, 0, 0, -.0006, .0015, -.0010)
# Narrow plates beside it that run out in the skin: height at the plate's edge, how long, how wide.
SLATS = ((1.3370, .0110, .0056), (1.3255, .0135, .0052), (1.3150, .0120, .0046))
# Seams in the skin, places as (degrees round the neck from the front, height): from the plate to the ports at the side and on to the nape's, and down to the collarbones.
SEAMS = (((55, 1.3385), (52, 1.3300), (46, 1.3200), (41, 1.3120)), ((16, 1.3045), (28, 1.3050), (39, 1.3085)), ((41, 1.3060), (40, 1.3000), (38, 1.2935), (36.5, 1.2870)),
         ((60, 1.3425), (78, 1.3455), (100, 1.3440), (122, 1.3390), (141, 1.3345)), ((53, 1.3490), (66, 1.3600), (90, 1.3690), (118, 1.3765), (142, 1.3850)))
SEAM_WIDE = .0021
# Two hexagonal plates one over the other: (heights, half widths), the corners cut at 45 degrees; the lower is 1.4 times as wide.
SPINE = (((1.3440, 1.3370, 1.3230, 1.3160), (.0085, .0155, .0155, .0085)), ((1.3175, 1.3095, 1.2880, 1.2620), (.0135, .0215, .0215, .0180)))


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
    return sheets.Sheet(np.array([at + round_ * r * k + way * h for k, h in ((1.04, -.003), (1, high * .7), (.86, high), (.55, high), (.42, high * .45), (.02, high * .5))]), rings, 'port', 1.4)


def throat(p):
    """The plate's painter; `p`: its net."""
    def colours(a, b, s, t):
        q = hairdo.places(p, s, t)
        im, y = flat(a, METAL), q[..., 1]
        u, down = np.abs(q[..., 0]) / np.interp(y, THROAT[::-1, 0], THROAT[::-1, 1]), JAW - y
        lay(im, u > .62, SHADE)
        lay(im, np.abs(u - .62) < .04, INK)
        lay(im, (u < .60) & (down < .009), GLASS)
        for level in (.016, .027, .038, .048, .0565, .0635):  # segments with their points down
            edge = level - .0085 * u
            lay(im, (u < .59) & (down > edge) & (down < edge + .0030), LIGHT)
            lay(im, (u < .59) & (np.abs(down - edge) < .0009), INK)
        for level in (.0225, .0430):  # the rail's joints
            lay(im, (u > .62) & (np.abs(down - level + .012 * (u - .6)) < .0007), INK)
        lay(im, u > .83, INK)
        im[u > .915] = NECK_SKIN
        return im
    return colours


def slat(a, b, s, t):
    im = flat(a, SHADE)
    lay(im, (t > .30) & (t < .52), METAL)
    lay(im, (np.minimum(t, 1 - t) < .20) | (s > .90), INK)
    return im


def seam(a, b, s, t):
    return lay(flat(a, '#3a3940'), np.abs(s - .5) < .17, METAL)


def spine(low):
    """One plate of the two: a bevel round a flat face with its own panel."""
    def colours(a, b, s, t):
        im, u = flat(a, METAL), np.abs(2 * s - 1)
        lay(im, (u > .70) | (t < .12) | (t > .88), SHADE)
        lay(im, (np.abs(u - .70) < .035) & (t > .12) & (t < .88) | (np.abs(np.abs(t - .5) - .38) < .018) & (u < .70), INK)
        if low:
            lay(im, (np.abs(u - .30) < .035) & (t > .28) & (t < .72), INK)
            lay(im, (u < .24) & (t > .34) & (t < .66), LIGHT)
        else:
            lay(im, (u < .40) & (t > .26) & (t < .56), LIGHT)
            lay(im, (np.abs(t - .66) < .022) & (u < .52), INK)
        lay(im, (u > .955) | (t < .03) | (t > .97), INK)
        return im
    return colours


def sensor(a, b, s, t):
    im, u = flat(a, METAL), np.abs(2 * s - 1)
    lay(im, u > .66, SHADE)
    lay(im, np.abs(u - .66) < .05, INK)
    lay(im, (u < .24) & (t > .14) & (t < .62), GLASS)
    lay(im, (np.abs(u - .24) < .06) & (t > .14) & (t < .62), INK)
    lay(im, (np.abs(t - .70) < .012) & (u < .66), INK)
    lay(im, (u < .3) & (np.abs(t - .84) < .06), INK)
    lay(im, (u < .16) & (np.abs(t - .84) < .03), LIGHT)
    im[t > .93] *= .75  # the end that faces the front
    return im


def strip(a, b, s, t):
    im = flat(a, METAL)
    lay(im, (s < .22) | (s > .78), INK)
    return im


def clip(a, b, s, t):
    im = flat(a, '#e8612c')
    lay(im, (t < .26) | (t > .74), '#a83c18')
    return im


def crown():
    """What is fixed in the hair: the sensors over the ears and the clip on the fringe, her left."""
    held = []
    for sign in (-1, 1):
        # A slim wedge that lies in the hair's own line, thick end at the ear; the front sees no more of it than its edge.
        ends = np.array([[.1118, 1.4790, .0010], [.1040, 1.5140, .0520]])
        t, ahead = np.linspace(0, 1, 7), unit(ends[0] - ends[1])
        wide = np.interp(t, [0, .05, .55, .82, .95, 1], [.0025, .0046, .0082, .0105, .0095, .0060])
        high = np.interp(t, [0, .06, .5, .9, 1], [.0005, .0030, .0040, .0045, .0010])
        across = unit(np.cross(ahead, [1., 0, 0]))
        out = unit(np.cross(across, ahead))
        out = out * np.sign(out[0])
        body = np.array([[(m + across * w * u + (out * h if abs(u) < .9 else -out * .009)) for u in (-1, -.999, -.66, 0, .66, .999, 1)] for m, w, h in zip(ends[1] + (ends[0] - ends[1]) * t[:, None], wide, high)])
        for c in (1, 5):
            body[:, c] -= out * (high * .55)[:, None]
        body[..., 0] *= sign
        held.append(sheets.Sheet(body, sensor, 'czujnik', 1.3))
    # The clip: a leaning open link on the fringe, her left.
    corners = np.array([[.004, .0165], [.0085, .0110], [.0035, -.0150], [-.0045, -.0165], [-.0085, -.0110], [-.0035, .0150], [.004, .0165]])
    middle, way = bob.lift(40.7, 1.5075), bob.way(40.7, 1.5075)
    x = unit(np.cross([0, 1., 0], way)) * -1
    y = np.cross(way, x) * np.sign(np.cross(way, x)[1])
    lean = np.radians(24)
    ax, ay = x * np.cos(lean) - y * np.sin(lean), x * np.sin(lean) + y * np.cos(lean)
    held.append(sheets.Sheet(np.array([[middle + ax * u * k + ay * v * (k + (1 - k) * .3) + way * h for u, v in corners] for k, h in ((1.15, -.002), (1.12, .0045), (.62, .0045), (.58, -.002))]), clip, 'spinka', 1.5))
    for s in held:
        faced(s, np.array([0, 1.474, .016]))
    return held


def shaded(much):
    """What is left of the skin's light under the hair behind."""
    return 1 - much * (1 - (1 - NAPE_SHADE) * IN_SUN)


def faced(sheet, middle):
    """Turns the sheet's triangles away from `middle`."""
    q = sheet.p.reshape(-1, 3)[sheet.triangles()]
    n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]).sum(0)
    sheet.flip = n @ (sheet.p.reshape(-1, 3).mean(0) - middle) < 0


def on_neck(skin, axis, x, y, back):
    """(place on the skin, way out) at `x` across the neck and the height `y`, seen from behind or from the front."""
    turn = 1. if back else -1.
    o, d = np.array([x, y, turn * .3]), np.array([0, 0, -turn])
    far = kneepads.hit(o, d, skin.p, skin.t)
    if not np.isfinite(far):
        far = .3 - turn * axis[2] - .03
    p = o + d * far
    return p, unit(np.array([p[0] - axis[0], 0, p[2] - axis[2]]))


def round_neck(skin, axis, degrees, y):
    """(place on the skin, way out) at an angle round the neck from the front over her left, and a height."""
    a = np.radians(degrees)
    way = np.array([-np.sin(a), 0, -np.cos(a)])
    o = np.array([axis[0], y, axis[2]]) + way * .2
    far = kneepads.hit(o, -way, skin.p, skin.t)
    return o - way * (far if np.isfinite(far) else .155), way


def shield(skin, axis):
    """The throat's plate: its middle bridges the hollow over the collarbones, its edge lies in the skin."""
    across = np.array([*[-v for v in THROAT_ACROSS[:0:-1]], *THROAT_ACROSS])
    lift, swell = (np.interp(np.abs(across), THROAT_ACROSS, v) for v in (THROAT_LIFT, SWELL))
    rows = []
    for y, half, high in THROAT:
        at = [on_neck(skin, axis, u * half, min(y, JAW), False) for u in across]
        fades = np.clip((y - 1.2880) / .006, 0, 1)
        rows.append([p * [1, 0, 1] + [0, y, 0] + way * (high * h + e * fades - .0008 * (1 - fades) * (h == 0)) for (p, way), h, e in zip(at, lift, swell)])
    return np.array(rows)


def slats(skin, axis, sign):
    """Three narrow plates from the big one's edge out and up into the skin."""
    made = []
    for y, long, wide in SLATS:
        half = np.interp(y, THROAT[::-1, 0], THROAT[::-1, 1])
        net = []
        for v, side in zip((-1, -.72, .72, 1), (-.0010, .0011, .0011, -.0010)):
            row = []
            for u, k, h in ((0, 1, 1), (.5, .95, 1), (.85, .70, .6), (1, .25, -.6)):
                p, way = on_neck(skin, axis, sign * (half * .86 + long * u), y + .45 * long * u - v * k * wide / 2, False)
                row.append(p + way * (side if side < 0 else side * h))
            net.append(row)
        made.append(sheets.Sheet(np.array(net), slat, 'plytka', 1.8))
    return made


def ribbon(skin, axis, sign, points):
    """A seam as a thin raised line on the skin through (degrees, height)."""
    q = np.array(points, float)
    k = np.linspace(0, len(q) - 1, 2 * len(q) - 1)
    q = np.stack([PchipInterpolator(np.arange(len(q)), q[:, c])(k) for c in (0, 1)], 1)
    at = [round_neck(skin, axis, sign * d, y) for d, y in q]
    p, way = (np.array(v) for v in zip(*at))
    side = unit(np.cross(np.gradient(p, axis=0), way))
    return sheets.Sheet(np.stack([p + side * w * SEAM_WIDE / 2 + way * h for w, h in ((-1, 0), (0, .0016), (1, 0))], 1), seam, 'szew', .6)


def plate(skin, axis, table, high):
    """A flat plate with a bevel that leans with the nape: stiff, so it does not follow the skin under it."""
    (top, up, low, end), half = table
    ends = [on_neck(skin, axis, 0, max(v, 1.2700), True)[0][2] for v in (top, end)]
    z = lambda v: np.interp(v, (end, top), ends[::-1])
    inside = axis[2] + standcollar.inside(180, 0) - .0004 - high  # behind the collar's edge it goes down along its inner side
    y = np.array([top + .0010, top, up, (up + low) / 2, low, end, end - .0010])
    wide = np.array([half[0], half[0], half[1], half[1], half[2], half[3], half[3]])
    lift = np.array([-.004, high - .0025, high, high, high, high - .0025, -.004])
    u = np.array([-1.03, -1, -.72, 0, .72, 1, 1.03])
    down = np.array([-.006, -.0030, 0, 0, 0, -.0030, -.006])
    return np.array([[[axis[0] + w * k, v, min(z(v), inside if v < 1.2885 else 1) + h + d - 3.2 * (w * k) ** 2] for k, d in zip(u, down)] for v, w, h in zip(y, wide, lift)])


def nape_skirt(skin, axis):
    """Skin from the neck to the stand collar's inner face, under its edge: the old one ended where the high collar hid it."""
    turn = np.concatenate([np.linspace(standcollar.OPEN + 5, 180, 13), 360 - np.linspace(standcollar.OPEN + 5, 180, 13)[-2::-1]])
    way, wall, top = standcollar.way(turn), standcollar.inside(turn, 0) + .001, standcollar.at(standcollar.TOP, turn)
    far = []
    for w in way:
        d = kneepads.hit(np.array([axis[0], 1.318, axis[2]]) + w * .29, -w, skin.p, skin.t)
        far.append(.29 - d if np.isfinite(d) else .045)
    far = np.minimum(far, wall)
    low = np.minimum(1.300, top - .008)
    rows = [np.stack([axis[0] + way[:, 0] * r, y, axis[2] + way[:, 2] * r], 1) for r, y in ((far - .0015, np.full(len(turn), 1.319)), (far * .8 + wall * .2, 1.318 * .55 + low * .45), (wall, low), (wall, low - .012))]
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
        at, way = on_neck(neck, axis, sign * .029, 1.3090, False)
        stem.append(port(at, way, .0045, .0025))
        # The strip on the cheekbone: two links with a bend between them; its seam runs on in the skin.
        for path, wide in ((((.0632, 1.4315), (.0620, 1.4288), (.0575, 1.4180), (.0562, 1.4152)), (.0012, .0025, .0025, .0017)), (((.0556, 1.4140), (.0540, 1.4126), (.0490, 1.4084), (.0468, 1.4066)), (.0017, .0021, .0019, .0006))):
            slope = unit(np.array(path[-1]) - path[0])
            row = []
            for (x, y), w in zip(path, wide):
                q = []
                for u, lift in ((-1, -.001), (-.7, .0018), (.7, .0018), (1, -.001)):
                    o = np.array([sign * (x - w * u * slope[1]), y + w * u * slope[0], -.25])
                    far = kneepads.hit(o, np.array([0, 0, 1.]), face.p, face.t)
                    p = o + np.array([0, 0, far if np.isfinite(far) else .2])
                    q.append(p + unit(np.array([sign * .75, 0, -.66])) * lift)
                row.append(q)
            head.append(sheets.Sheet(np.array(row), strip, 'listwa', 2.0))
            if path[0][1] > 1.43:  # the light of the optics lies on its upper link
                (_, *upper, _), (_, *lower, _) = row[1:3]
                ends = np.mean(upper, 0), np.mean(lower, 0)
                figure.spot(f'Optics_{"R" if sign > 0 else "L"}', 'C_Head', np.mean(ends, 0) + unit(np.array([sign * .75, 0, -.66])) * .0008, ends[0] - ends[1], np.array([sign * .75, 0, -.66]))
        # The head's skin behind the ear: the old file left it open under the hair.
        rows = [[[sign * x, y, z] for x, z in zip(np.linspace(a, b, 5) - .004, np.linspace(-.022, .040, 5))] for y, a, b in ((1.480, .080, .080), (1.460, .077, .077), (1.440, .070, .073), (1.420, .063, .066), (1.402, .055, .046), (1.390, .046, .030))]
        head.append(sheets.Sheet(np.array(rows), lambda a, b, s, t: np.broadcast_to(np.array(SKIN) * HAIR_SHADE * .80, (*a.shape, 3)).copy(), 'skron', .3))
        stem += slats(neck, axis, sign) + [ribbon(neck, axis, -sign, points) for points in SEAMS]
    net = shield(neck, axis)
    stem.append(sheets.Sheet(net, throat(net), 'krtan', 1.15))
    cape = sheets.Sheet(nape_skirt(neck, axis), lambda a, b, s, t: np.array(SKIN) * shaded(((.34 - np.abs(s - .5)) / .08).clip(0, 1)[..., None]), 'kark', .3)
    under = Part(np.concatenate([neck.p, cape.p.reshape(-1, 3)]), None, None, None, None, np.concatenate([neck.t, cape.triangles() + len(neck.p)]))
    stem += [sheets.Sheet(plate(under, axis, table, .0085 - .0015 * k), spine(k), 'kregoslup', 1.3) for k, table in enumerate(SPINE)]
    stem.append(cape)
    every = head + stem
    for s in every:
        faced(s, figure.where('C_Head') + [0, .08, 0] if s in head else np.array([axis[0], s.p[..., 1].mean(), axis[2]]))
    image, _ = sheets.picture(every, SIZE)
    p, uv, t, which = sheets.joined(every, SIZE)
    j, w = np.zeros((len(p), 4), int), np.zeros((len(p), 4))
    j[:, 0], j[:, 1], j[:, 2] = figure.bone('C_Head'), figure.bone('C_Neck'), figure.bone('C_UpperChest')
    up = which < len(head)
    high, low = np.clip((p[:, 1] - 1.345) / .06, 0, 1), np.clip((1.315 - p[:, 1]) / .05, 0, 1)
    w[:, 0] = np.where(up, 1, high)
    w[:, 2] = np.where(up, 0, low)
    w[:, 1] = 1 - w[:, 0] - w[:, 2]
    # What lies in the skin moves as the skin does; a port as the one place under its middle.
    for k, sheet in enumerate(every):
        on = which == k
        if sheet.name in ('krtan', 'plytka', 'szew'):
            j[on], w[on] = lent(neck, p[on], 4)
        elif sheet.name == 'port':
            j[on], w[on] = lent(neck, p[on].mean(0)[None], 4)
    name = 'F00_001_01_Accessory_03_CLOTH'
    figure.parts[name] = Part(p, normals(p, t), uv, j, w, t, image, name, HAIR)
    paths(figure)


def paths(figure):
    """What lies in the skin: the paths between the ports, the seams on the collarbones with their round nodes."""
    c = over.Canvas(figure.part('Body_00_SKIN'))
    x, y, back = np.abs(c.p[:, 0]), c.p[:, 1], c.p[:, 2] > .015
    on = x < .2
    # The hair's shadow on the nape: in the sun the bare neck was white in the game. First what it does to the skin alone.
    shade = np.interp(y, (1.30, 1.34, 1.40), (1, .6, 1.)) * np.clip((c.p[:, 2] + .005) / .02, 0, 1) * (np.abs(c.p[:, 0]) < .075) * (y > 1.27)
    c.lay(on, c.colour[on] * (shaded(shade[on, None]) / (1 - shade[on, None] * NAPE_SHADE)))
    draw = lambda where, points, wide, colour: c.lay(on & where & line(x, y, points, wide), rgb(colour))
    for points in (((.0130, 1.3790), (.0045, 1.3705), (0, 1.3705)), ((.0095, 1.3530), (.0040, 1.3475), (0, 1.3475)), ((.0205, 1.3750), (.0180, 1.3680)), ((.0195, 1.3520), (.0240, 1.3440)),
                   ((.0385, 1.3345), (.050, 1.3240), (.064, 1.3240)), ((.0325, 1.3860), (.0410, 1.3930))):
        draw(back, points, .0028, '#3a3940')
    for points in (((.0095, 1.3754), (.0045, 1.3705), (0, 1.3705)), ((.0070, 1.3508), (.0040, 1.3475), (0, 1.3475))):  # the bridges stand out of the paths
        draw(back, points, .0046, '#3a3940')
        draw(back, points, .0022, METAL)
    front = ~back
    for points in (((.050, 1.312), (.052, 1.296), (.056, 1.285), (.050, 1.262)),):
        draw(front, points, .0044, '#4b4a52')
        draw(front, points, .0026, METAL)
    for r, colour in ((.0075, INK), (.0062, METAL), (.0035, INK), (.0022, LIGHT)):
        c.lay(on & front & (np.hypot(x - .055, y - 1.285) < r), rgb(colour))
    c.lay(on, c.colour[on] * (1 - shade[on, None] * NAPE_SHADE))
    c.done()
