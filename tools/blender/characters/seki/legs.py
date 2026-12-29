"""New boots and knee pads on the reshaped trousers (ADR-0132 E8s, sheet 1)."""
import numpy as np
from scipy.spatial import cKDTree

import boots
import kneepads
import sheets
from model import Part, normals
from shape import soft

SIZE = 1024
FOLDS = ((.262, 20, .006), (.285, 150, .005), (.300, 250, .005), (.345, 60, .003), (.61, 200, .004), (.70, 330, .003))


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
        for way, turn in ((1, 0), (-1, 35)):
            d = (angle - at - turn + 180) % 360 - 180
            level = y + .00028 * d * way
            much += np.where(side == way, high * np.exp(-((p[:, 1] - level) / .008) ** 2) * np.exp(-(d / 75) ** 2), 0)
            much -= np.where(side == way, high * .8 * np.exp(-((p[:, 1] - level + .017) / .008) ** 2) * np.exp(-(d / 75) ** 2), 0)
    # The hem sinks into the cuff.
    much -= .012 * (1 - soft(p[:, 1], .212, .235))
    r = np.hypot(dx, dz) + 1e-9
    p[:, 0] += dx / r * much
    p[:, 2] += dz / r * much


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
        pair = kneepads.pad(leg, pads[0] if pads else None)
        for s in pair:
            outward(s, lambda c: kneepads.leg_middle(leg, c[:, 1]))
        pads.append(pair)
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
