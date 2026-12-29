"""New boots and knee pads on the reshaped trousers (ADR-0132 E8s, sheet 1)."""
import numpy as np
from scipy.spatial import cKDTree

import boots
import kneepads
import over
import sheets
from colours import SHADED, TROUSERS
from model import Part, normals
from shape import soft

SIZE = 1024
FOLDS = ((.262, 20, .006), (.285, 150, .005), (.300, 250, .005), (.345, 60, .003), (.61, 200, .004), (.805, 12, .0055), (.755, 335, .006), (.705, 25, .006), (.655, 345, .006), (.618, 30, .0055))

OLD_HEM, OVER_IT = (.215, .262), (.265, .31)
# Drawn folds: height, middle (degrees from the front, outside positive), half their length, metres of rise per degree, half their width.
DRAWN = ((.812, -48, 46, .00042, .0050), (.788, -62, 40, .00075, .0044), (.838, -30, 34, .00018, .0036), (.742, -70, 34, .00090, .0040),
         (.775, 14, 42, -.00070, .0046), (.722, 24, 38, .00060, .0046), (.672, -12, 38, -.00060, .0046), (.632, 22, 46, .00040, .0050), (.603, -30, 30, .00060, .0040),
         (.800, 205, 40, -.00050, .0044), (.772, 150, 34, .00060, .0040), (.700, 190, 36, .00040, .0036),
         (.655, 100, 26, -.00080, .0036), (.590, 168, 44, .00045, .0056), (.566, 205, 40, -.00055, .0050), (.540, 176, 46, .00030, .0060), (.516, 150, 36, -.00060, .0044), (.505, 214, 34, .00060, .0044),
         (.560, 98, 26, .00090, .0036), (.520, 88, 22, -.00110, .0034), (.424, 200, 30, .00050, .0036), (.418, 60, 26, -.00080, .0034), (.402, -40, 30, .00060, .0034),
         (.318, 30, 40, .00040, .0046), (.300, -42, 38, -.00045, .0050), (.292, 74, 40, -.00040, .0050), (.284, 0, 34, .00030, .0042), (.314, 168, 40, -.00045, .0050), (.292, 206, 40, .00045, .0052), (.276, 140, 34, .00030, .0040), (.272, 250, 36, -.00035, .0042))


def creased(trousers, axis):
    """The drawing's folds painted on the cloth, a soft crescent with a dark lower lip; the old hem's stripe goes."""
    c = over.Canvas(trousers)
    side = np.where(c.p[:, 0] < 0, -1., 1.)
    y = c.p[:, 1]
    cx, cz = axis(y)
    angle = np.degrees(np.arctan2((c.p[:, 0] - side * cx) * side, -(c.p[:, 2] - cz)))
    c.lay((y > OLD_HEM[0]) & (y < OLD_HEM[1]), np.median(c.colour[(y > OVER_IT[0]) & (y < OVER_IT[1])], axis=0))
    tone = np.ones(len(y))
    for k, (high, at, long, rise, wide) in enumerate(DRAWN):
        for way in (1, -1):  # the two legs are not each other's mirror
            d = (angle - at - (0 if way > 0 else 9 * np.sin(k * 2.3)) + 180) % 360 - 180
            level = high + (0 if way > 0 else .010 * np.sin(k * 1.7)) + d * rise - .000004 * d * d
            room = wide * (1 - (d / long) ** 2).clip(0) ** .8
            on = (side == way) & (np.abs(d) < long)
            tone = np.where(on & (np.abs(y - level) < room), np.minimum(tone, .74), tone)
            tone = np.where(on & (np.abs(y - level + room * .75) < room * .28), .50, tone)
    c.lay(tone < 1, c.colour[tone < 1] * tone[tone < 1, None])
    c.done()


def lent(part, p, near=6):
    """Weights for new points from what lay there before."""
    d, i = cKDTree(part.p).query(p, near)
    k = 1 / (d + .002) ** 2
    full = np.zeros((len(p), part.j.max() + 1))
    for c in range(near):
        for b in range(4):
            np.add.at(full, (np.arange(len(p)), part.j[i[:, c], b]), k[:, c] * part.w[i[:, c], b])
    return four(full)


def four(full):
    j = np.argsort(-full, axis=1, kind='stable')[:, :4]
    if j.shape[1] < 4:
        j = np.pad(j, ((0, 0), (0, 4 - j.shape[1])))
    w = np.take_along_axis(full, j, 1)
    return j, w / w.sum(1, keepdims=True)


def outward(sheet, centre):
    """Turns the sheet's triangles so that they look away from `centre(points)`."""
    q = sheet.p.reshape(-1, 3)[sheet.triangles()]
    n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    if (n * (q.mean(1) - centre(q.mean(1)))).sum() < 0:
        sheet.flip = not sheet.flip


def gathered(trousers, axis):
    """Cloth bunched over the boot's cuff and slack behind the knee: shallow folds on a slant, none alike."""
    p = trousers.p
    side = np.where(p[:, 0] < 0, -1., 1.)
    cx, cz = axis(p[:, 1])
    dx, dz = p[:, 0] - side * cx, p[:, 2] - cz
    angle = np.degrees(np.arctan2(dx * side, -dz))
    much = np.zeros(len(p))
    for k, (y, at, high) in enumerate(FOLDS):
        for way, turn in ((1, 0), (-1, 35 if y < .6 else 12)):
            d = (angle - at - turn + 180) % 360 - 180
            level = y + (.00028 if y < .6 else .00060) * d * way
            much += np.where(side == way, high * np.exp(-((p[:, 1] - level) / .008) ** 2) * np.exp(-(d / 75) ** 2), 0)
            much -= np.where(side == way, high * .8 * np.exp(-((p[:, 1] - level + .017) / .008) ** 2) * np.exp(-(d / 75) ** 2), 0)
    much += .0024 * soft(p[:, 1], .58, .64) * (1 - soft(p[:, 1], .80, .86))  # loose on the thigh
    # The hem sinks into the cuff.
    much -= .012 * (1 - soft(p[:, 1], .212, .235))
    r = np.hypot(dx, dz) + 1e-9
    p[:, 0] += dx / r * much
    p[:, 2] += dz / r * much


def pocket(leg, trousers):
    """The bellows pocket on the left thigh: a box of the trousers' cloth with a flap."""
    c = over.Canvas(trousers)
    cloth = np.median(c.colour[(c.p[:, 1] > .60) & (c.p[:, 1] < .74)], axis=0) * TROUSERS / SHADED

    def paint(a, b, s, t):
        im = np.broadcast_to(cloth, (*a.shape, 3)).copy()
        side = np.minimum(s, 1 - s)
        im[(side < .13) | (t > .90)] *= .72
        im[np.abs(side - .13) < .010] *= .40
        im[(t > .36) & (t < .40)] *= .50                       # under the flap
        im[(np.abs(t - .335) < .006) & (side > .13)] *= .66
        im[(np.abs(s - .5) < .035) & (t > .27) & (t < .37)] *= .55
        im[(np.abs(t - .62 - .10 * (s - .4)) < .012) & (s > .2) & (s < .62)] *= .74
        return im

    heights = [.742, .740, .722, .702, .698, .665, .620, .604, .602]
    lifts = [-.004, .013, .019, .019, .0155, .019, .018, .014, -.004]
    angles = np.array([58, 59, 72, 90, 108, 121, 122.])
    q, way = leg.on(*np.meshgrid(angles, heights))
    k = np.array([0, .75, 1, 1, 1, .75, 0])
    made = sheets.Sheet(q + way * (np.array(lifts)[:, None] * k - .004 * (k == 0))[..., None], paint, 'kieszen', .8)
    outward(made, lambda p: kneepads.leg_middle(leg, p[:, 1]))
    return made


def dressed(figure, axis):
    trousers, shoes, extras = (figure.part(k) for k in ('Bottoms', 'Shoes', 'Accessory'))
    old_shoes, skin = shoes, figure.part('Body_00_SKIN')
    # The old pads, straps and buckles go: everything of the extras under the thigh.
    extras.t = extras.t[(extras.p[extras.t][:, :, 1] > .70).all(1)]
    extras.compact()
    skin.t = skin.t[(skin.p[skin.t][:, :, 1] > .3).all(1)]  # toes in the old shoes
    skin.compact()
    # The trousers end in the cuff; what hung lower was the old boot's lining.
    gathered(trousers, axis)
    creased(trousers, axis)
    trousers.t = trousers.t[(trousers.p[trousers.t][:, :, 1] > .198).any(1)]
    trousers.compact()
    made, pads = [], []
    for sign, name in ((-1, 'L_Foot'), (1, 'R_Foot')):
        foot = figure.where(name)
        pair = boots.boot((foot[0], foot[2]), sign, made[0] if made else None)
        for s in pair:
            outward(s, (lambda c: np.stack([np.full(len(c), foot[0]), c[:, 1] if s.name != 'bieznik' else np.full(len(c), .2), np.clip(c[:, 2], foot[2] - .10, foot[2])], 1)))
        made.append(pair)
        cloth = trousers.t[(trousers.p[trousers.t][:, :, 0] * sign > 0).all(1)]
        leg = kneepads.Leg(axis, sign, trousers.p, cloth)
        leg_left = leg if sign < 0 else leg_left
        pair = kneepads.pad(leg, pads[0] if pads else None)
        for s in pair:
            outward(s, lambda c: kneepads.leg_middle(leg, c[:, 1]))
        pads.append(pair)
    pads.append([pocket(leg_left, trousers)])
    every = [s for pair in (*made, *pads) for s in pair]
    image, used = sheets.picture(every, SIZE)
    for name, group, source in (('F00_001_01_Shoes_01_CLOTH', made, old_shoes), ('F00_001_01_Accessory_02_CLOTH', pads, trousers)):
        own = [s for pair in group for s in pair]
        p, uv, t, which = sheets.joined(own, SIZE)
        j, w = lent(source, p)
        for k, s in enumerate(own):
            if s.name in ('plyta', 'ramka'):  # stiff: the knee carries it half with the thigh, half with the shin
                on = which == k
                side = 'L' if s.p[..., 0].mean() < 0 else 'R'
                low = .5 + .25 * np.clip((.49 - p[on, 1]) / .08, -1, 1)
                j[on] = [figure.bone(f'{side}_UpperLeg'), figure.bone(f'{side}_LowerLeg'), 0, 0]
                w[on] = np.stack([1 - low, low, 0 * low, 0 * low], 1)
        figure.parts[name] = Part(p, normals(p, t), uv, j, w, t, image, name, two=False)
    return used
