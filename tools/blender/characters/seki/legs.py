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
from sheets import rgb

SIZE = 1024
FOLDS = ((.262, 20, .006), (.285, 150, .005), (.300, 250, .005), (.345, 60, .003), (.61, 200, .003), (.570, 180, .003), (.520, 170, .003))

OLD_HEM, OVER_IT = (.215, .262), (.265, .31)
# Drawn folds: height, middle (degrees from the front, outside positive), half their length, metres of rise per degree, half their width.
DRAWN = ((.838, -42, 34, .00050, .0036), (.812, -62, 30, .00085, .0040),  # two from the crotch; the thigh's front is smooth
         (.738, 150, 34, .00060, .0040),
         (.588, 172, 52, .00042, .0070), (.556, 196, 50, -.00046, .0076), (.522, 176, 54, .00036, .0074), (.492, 198, 44, -.00034, .0060),  # four slack ones behind the knee
         (.312, 26, 46, .00036, .0062), (.288, -34, 44, -.00036, .0066), (.306, 176, 48, -.00038, .0068), (.280, 208, 44, .00036, .0064), (.292, 96, 36, -.00040, .0056))  # the cloth over the cuff


def creased(trousers, axis):
    """The drawing's folds painted on the cloth, a soft crescent with a dark lower lip; the old hem's stripe goes."""
    c = over.Canvas(trousers)
    side = np.where(c.p[:, 0] < 0, -1., 1.)
    y = c.p[:, 1]
    cx, cz = axis(y)
    angle = np.degrees(np.arctan2((c.p[:, 0] - side * cx) * side, -(c.p[:, 2] - cz)))
    c.lay((y > OLD_HEM[0]) & (y < OLD_HEM[1]), np.median(c.colour[(y > OVER_IT[0]) & (y < OVER_IT[1])], axis=0))
    # The old file's own strokes there were short and rusty: they fade into the cloth.
    calm = (y < .60) | ((y < .72) & (np.abs(angle) > 125))
    c.lay(calm, np.median(c.colour[calm], axis=0), .80)
    smudge = (c.p[:, 2] > .02) & (y > .72) & (y < .825) & (c.colour[:, 0] - c.colour[:, 2] > 1.25 * np.median(c.colour[:, 0] - c.colour[:, 2]))
    c.lay(smudge, np.median(c.colour[(y > .74) & (y < .80)], axis=0))  # brown ones under the pockets
    tone = np.ones(len(y))
    seam = (np.abs(angle - 6) < .55) & (y > .56) & (y < .865)  # down the middle of the leg's front
    tone = np.where(seam, .60, tone)
    for k, (high, at, long, rise, wide) in enumerate(DRAWN):
        for way in (1, -1):  # the two legs are not each other's mirror
            d = (angle - at - (0 if way > 0 else 9 * np.sin(k * 2.3)) + 180) % 360 - 180
            level = high + (0 if way > 0 else .010 * np.sin(k * 1.7)) + d * rise - .000004 * d * d
            room = wide * (1 - (d / long) ** 2).clip(0) ** .8
            on = (side == way) & (np.abs(d) < long)
            tone = np.where(on & (np.abs(y - level) < room), np.minimum(tone, .79), tone)
            tone = np.where(on & (np.abs(y - level + room * .84) < room * .16), .64, tone)
    tone = np.minimum(tone, seat(c.p, c.n))
    c.lay(tone < 1, c.colour[tone < 1] * tone[tone < 1, None])
    # The cloth under the lower strap in the strap's colour: a fold that comes through it beside the buckle is not a light spot.
    round_ = angle % 360
    under = np.abs(y - np.interp(round_, *np.transpose(kneepads.LOW_STRAP))) < kneepads.STRAP / 2 - .0015
    c.lay(under & (round_ > kneepads.LOW_STRAP[0][0]) & (round_ < kneepads.LOW_STRAP[-1][0]), rgb(kneepads.FRAME) * SHADED / TROUSERS)
    c.done()


def seat(p, n):
    """Behind: the seam down the middle, and under each side of the seat a fold that turns up at its ends with the shade of the round over it."""
    x, y, back = np.abs(p[:, 0]), p[:, 1], (p[:, 2] > .02) & (n[:, 2] > .05)
    k = 1 - ((x - .078) / .058) ** 2
    level = .7640 + 4.2 * (x - .070) ** 2
    tone = np.where(back & (k > 0) & (y > level) & (y < level + .0130 * k.clip(0) ** 1.3), .80, 1.)
    tone = np.where(back & (k > 0) & (np.abs(y - level) < .0024 * k.clip(0) ** .6), .50, tone)
    return np.where(back & (x < .0010) & (y > .775) & (y < .925), np.minimum(tone, .55), tone)


def calm(trousers):
    """Under the seat the cloth is lit as if it hung straight: turned to the floor it lay in the game's rim light as a white patch."""
    p, n = trousers.p, trousers.n
    much = soft(p[:, 2], .02, .05) * soft(p[:, 1], .70, .74) * (1 - soft(p[:, 1], .86, .90))
    n[:, 1] += (n[:, 1].clip(-.10) - n[:, 1]) * much
    trousers.n = n / np.linalg.norm(n, axis=1, keepdims=True)


SLIM = .015, (.60, .70), (.770, .850)  # metres at most, from what height it grows and where the hip begins
SLANT = .021, (.72, .80), (.90, .95)  # the same between the hip's side and the seat, where neither outline runs
FULL = .0125, (.74, .82), (.86, .915)  # and what the hip gets back between its side and the front, so its girth stays


def slimmed(part, axis):
    """The thigh's outer side narrower where the hand passes in her walk; the hip's girth, the front and the inner side stay."""
    p = part.p
    side = np.where(p[:, 0] < 0, -1., 1.)
    cx, cz = axis(p[:, 1])
    dx, dz = p[:, 0] - side * cx, p[:, 2] - cz
    r = np.hypot(dx, dz) + 1e-9
    out, back = dx * side / r, dz / r
    k = 0
    for (much, low, high), where in ((SLIM, soft(out, .10, .60)), (SLANT, soft(out, .20, .50) * soft(back, .30, .60))):
        k = np.maximum(k, much * where * soft(p[:, 1], *low) * (1 - soft(p[:, 1], *high)))
    much, low, high = FULL
    k = k - much * soft(out, .15, .45) * soft(-back, .15, .45) * soft(p[:, 1], *low) * (1 - soft(p[:, 1], *high))
    p[:, 0] -= dx / r * k
    p[:, 2] -= dz / r * k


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
            much += np.where(side == way, high * np.exp(-((p[:, 1] - level) / .011) ** 2) * np.exp(-(d / 75) ** 2), 0)
            much -= np.where(side == way, high * .8 * np.exp(-((p[:, 1] - level + .017) / .011) ** 2) * np.exp(-(d / 75) ** 2), 0)
    much += .0024 * soft(p[:, 1], .58, .64) * (1 - soft(p[:, 1], .80, .86))  # loose on the thigh
    # The hem sinks into the cuff.
    much -= .020 * (1 - soft(p[:, 1], .206, .226))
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
