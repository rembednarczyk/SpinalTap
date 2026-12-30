"""The figure's width by the user's drawing (docs/plany/seki-wzor-29-12.md): one field moves skin, clothes and joints alike.

Every number is a height in metres of the file at rest and what happens there. Arms lie along x at rest, so what is thicker in an
arm is y and z about its bone.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator

ARM_OUT = .014        # the joint of the arm goes out by this
ARM_THICK = 1.12, 1.07  # the sleeve's girth at the shoulder and the wrist's
HAND = 1.07           # the hand against the wrist
# height: how far a leg stands out from today's place; knees and feet no longer meet
LEG_OUT = {0: .025, .16: .025, .35: .024, .52: .020, .61: .018, .738: .013, .80: .008, .87: .003, .93: 0, 2: 0}
# height: width and depth of the trunk over today's
TRUNK_WIDE = {0: 1, .80: 1.03, .866: 1.0, .90: 1.02, .935: 1.06, 1.01: 1.075, 1.06: 1.06, 1.10: 1.035, 1.16: 1.0, 2: 1}
TRUNK_DEEP = {0: 1, .80: 1.05, .866: 1.07, .935: 1.06, 1.01: 1.08, 1.08: 1.10, 1.16: 1.075, 1.22: 1.05, 1.28: 1.05, 1.33: 1, 2: 1}
# height: the neck and the collar round it, wide and deep
NECK_WIDE = {0: 1, 1.24: 1, 1.29: 1.10, 1.33: 1.18, 1.365: 1.18, 1.395: 1.06, 1.42: 1, 2: 1}
NECK_DEEP = {0: 1, 1.24: 1, 1.29: 1.12, 1.33: 1.24, 1.365: 1.24, 1.395: 1.08, 1.42: 1, 2: 1}
# height: a trouser leg about its own bone, wide and deep; the boots are built anew
LEG_WIDE = {0: 1, .20: 1.02, .25: 1.10, .29: 1.06, .35: 1.14, .42: 1.06, .48: 1.03, .55: 1.07, .61: 1.15, .69: 1.12, .77: 1.04, .82: 1, 2: 1}
LEG_DEEP = {0: 1, .20: 1.04, .26: 1.10, .35: 1.08, .42: 1.04, .48: 1.03, .55: 1.02, .61: 1.08, .69: 1.07, .77: 1.04, .82: 1, 2: 1}


def curve(table):
    x = np.array(list(table), float)
    f = PchipInterpolator(x, list(table.values()))
    return lambda y: f(np.clip(y, x[0], x[-1]))


def soft(a, lo, hi):
    k = np.clip((a - lo) / (hi - lo), 0, 1)
    return k * k * (3 - 2 * k)


class Field:
    def __init__(self, figure):
        at = {k: figure.where(k).copy() for k in ('L_UpperArm', 'L_LowerArm', 'L_Hand', 'L_UpperLeg', 'L_LowerLeg', 'L_Foot', 'C_Neck', 'C_Head')}
        self.at = at
        self.f = {k: curve(v) for k, v in {'leg': LEG_OUT, 'tw': TRUNK_WIDE, 'td': TRUNK_DEEP, 'nw': NECK_WIDE, 'nd': NECK_DEEP, 'lw': LEG_WIDE, 'ld': LEG_DEEP}.items()}

    def axis(self, y):
        """(|x|, z) of a leg's bone at a height."""
        q = np.array([self.at[k] for k in ('L_Foot', 'L_LowerLeg', 'L_UpperLeg')])
        return np.interp(y, q[:, 1], -q[:, 0]), np.interp(y, q[:, 1], q[:, 2])

    def axis_now(self, y):
        """The same after the field: the bones stand out with the legs."""
        cx, cz = self.axis(y)
        return cx + self.f['leg'](y), cz

    def __call__(self, p, legs=False):
        """Points moved; `legs`: these are trousers, whose girth grows too."""
        p, f, a = p.astype(float).copy(), self.f, self.at
        side, x, y = np.where(p[:, 0] < 0, -1., 1.), np.abs(p[:, 0]), p[:, 1].copy()
        if legs:
            cx, cz = self.axis(y)
            much = soft(x, 0, .02) * np.where(y < .80, 1, 0) + (1 - np.where(y < .80, 1, 0))
            x = np.where(y < .82, cx + (x - cx) * (1 + (f['lw'](y) - 1) * much), x)
            p[:, 2] = np.where(y < .82, cz + (p[:, 2] - cz) * f['ld'](y), p[:, 2])
        arm = soft(x, .10, .17) * soft(y, 1.12, 1.2)
        # The trunk about the middle, the arms left alone.
        x = np.where(y > .5, x * (1 + (f['tw'](y) - 1) * (1 - arm)), x)
        p[:, 2] *= np.where(y > .5, 1 + (f['td'](y) - 1) * (1 - arm), 1)
        near = 1 - soft(np.hypot(x, p[:, 2] - a['C_Neck'][2]), .075, .12)
        cz = np.interp(y, [a['C_Neck'][1], a['C_Head'][1]], [a['C_Neck'][2], a['C_Head'][2]])
        x *= 1 + (f['nw'](y) - 1) * near
        p[:, 2] = cz + (p[:, 2] - cz) * (1 + (f['nd'](y) - 1) * near)
        # An arm's girth about its bone.
        q = np.array([a[k] for k in ('L_UpperArm', 'L_LowerArm', 'L_Hand')])
        by, bz = np.interp(x, -q[:, 0], q[:, 1]), np.interp(x, -q[:, 0], q[:, 2])
        thick = 1 + (np.interp(x, [.10, .33, .54, .56, 1], [ARM_THICK[0], ARM_THICK[0], ARM_THICK[1], HAND, HAND]) - 1) * arm
        p[:, 1], p[:, 2] = by + (y - by) * thick, bz + (p[:, 2] - bz) * thick
        wrist = -a['L_Hand'][0]
        x = np.where(x > wrist, wrist + (x - wrist) * HAND, x)
        x = x + ARM_OUT * soft(x, .045, .115) * soft(y, 1.13, 1.24)
        x = x + f['leg'](y) * np.where(y > .78, soft(x, 0, .05), 1)
        p[:, 0] = side * x
        return p


def shaped(figure):
    """Every part and every joint of the file through the field; morphs are small steps of the face and stay."""
    field = Field(figure)
    for name, part in figure.parts.items():
        if part.mesh != 'Body.baked':
            continue
        part.p = field(part.p, legs='Bottoms' in name)
    for i, name in enumerate(figure.names):
        if name.startswith(('J_Bip', 'J_Adj', 'J_Sec')) and 'Head' not in name and 'Eye' not in name and 'Neck' not in name:
            figure.at[i] = field(figure.at[i][None])[0]
            if any(k in name for k in ('_C_',)):
                figure.at[i][0] = 0
    return field


def open_nape(jacket, neck):
    """The collar folds down at the sides and behind and lies nearer the neck, so the ports on the nape are seen from the game's camera."""
    p = jacket.p
    x, z = p[:, 0], p[:, 2] - neck[2]
    turn = np.degrees(np.arctan2(np.abs(x), -z))  # 0 over the throat, 180 behind
    k = soft(p[:, 1], 1.262, 1.275) * (1 - soft(np.abs(x), .085, .11))
    p[:, 1] -= (p[:, 1] - 1.266).clip(0) * PchipInterpolator([0, 30, 80, 120, 150, 180], [0, 0, .20, .28, .35, .35])(turn) * k
    r = np.hypot(x, z) + 1e-9
    nearer = .008 * soft(p[:, 1], 1.272, 1.295) * soft(turn, 40, 80) * k * soft(r, .045, .055)
    p[:, 0] -= x / r * nearer
    p[:, 2] -= z / r * nearer


NECK_MORE = {1.20: 1, 1.262: 1.04, 1.285: 1.04, 1.305: 1.03, 1.32: 1.11, 1.335: 1.15, 1.36: 1.12, 1.385: 1.06, 1.405: 1}


def stronger_neck(skin, neck):
    """The neck alone, wider and running out to the shoulders; the collar keeps its size, so less air is left between them."""
    p = skin.p
    near = 1 - soft(np.hypot(p[:, 0], p[:, 2] - neck[2]), .075, .11)
    p[:, 0] *= 1 + (np.interp(p[:, 1], list(NECK_MORE), list(NECK_MORE.values())) - 1) * near
    # The shoulders' skin lies under the jacket all round but for the open front.
    a = p[skin.t]
    far = np.hypot(a[..., 0], a[..., 2] - neck[2])
    skin.t = skin.t[~((far > .064) & (a[..., 1] > 1.20) & (a[..., 1] < 1.335) & (np.abs(a[..., 0]) < .17) & (a[..., 2] > -.03)).all(1)]
    skin.compact()
