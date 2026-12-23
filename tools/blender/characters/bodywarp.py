"""The body's field (ADR-0132 E3c): one map of space that turns the template into the card's body.

`Pole(uklad, wymiary, u)` moves points: the skin's, the clothes' and the bones' joints alike, so cloth stays over skin and
the joints stay in the limbs. It is a row of steps, each moving a point along a line (or round an arm) without letting
two points of the line change places, so what was apart stays apart: the girth of the arms (y, z), of the trunk and
the legs (x, z, with the width of the shoulders and the arms' length), the bust, belly and buttocks (z), the heights
(y), the head's size, the stoop with the shoulders and the knees that go with it. A number the card leaves at the template's moves nothing, exactly. `u` holds what `bodybuild.py` solves
for: how much each girth and depth has to give for the tape to read the card's number.

Metres in the file's axes: y up, the front at -z, the left hand at -x, the arms out along x.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator

ACROMION = .04  # the shoulder's bone point, out from the joint (the card's `barki`)
LEVELS = {  # where the tape goes: a share of the way between two joints
    'biodra': ('Root', 'UpperLeg', .965), 'brzuch': ('UpperLeg', 'talia', .62), 'talia': ('Hips', 'Chest', .80), 'klatka': ('Chest', 'Neck', .12),
    'biust': ('Chest', 'Neck', .41), 'szyja': ('Neck', 'Head', .35), 'udo': ('UpperLeg', 'LowerLeg', .30), 'ramie': ('UpperArm', 'LowerArm', .50)}
LEVELS['posladki'] = LEVELS['biodra']
FLAT = {'klatka': .72, 'talia': .92, 'biodra': .85, 'udo': .90}  # how a girth grows: this power across, the rest of 2 in depth (ANSUR II: depth grows more)
UNKNOWNS = {'szyja': 1.0, 'klatka': 1.0, 'talia': 1.0, 'biodra': 1.0, 'ramie': 1.0, 'udo': 1.0, 'biust': 0.0, 'brzuch': 0.0, 'posladki': 0.0}  # girths: factors; bumps: metres
ANKLE, KNEE, CALF, ELBOW, FOREARM, WRIST = .25, .60, .62, .75, .72, .35  # how much of the thigh's and the upper arm's growth
NECK = .04  # beyond this far from its axis the neck's cloth moves as far as the skin, not further
DEEP = .15  # metres: how the depth's unknown below nought turns into a factor
MUSCLE = .3  # the template's `umiesnienie`
LOW_CALF, LOW_FOREARM, HIGH_FOREARM = .24, .26, .08  # what little muscle takes from the calf and the forearm, and much gives
KNEES, KNEES_FROM = .035, 10  # metres the knees stand ahead at the greatest stoop, and the degrees it starts from
DROP, AHEAD = .0006, .0009  # metres the shoulders hang lower and further ahead a degree of the stoop
HEAD = .5  # a head grows this power of the height: a short body's is a little smaller, a tall one's a little larger


def ss(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def stations(at):
    """A smooth monotone curve through {place: value}, flat outside."""
    x = np.array(sorted(at))
    f = PchipInterpolator(x, np.array([at[k] for k in x]))
    return lambda v: f(np.clip(v, x[0], x[-1]))


class Uklad:
    """The template's joints and the levels between them. `at`: {the bone's name without J_Bip_C_ or J_Bip_L_: point}."""

    def __init__(self, joints):
        self.at = {**{k.split('_', 3)[-1]: np.asarray(v, float) for k, v in joints.items() if k.startswith(('J_Bip_C_', 'J_Bip_L_'))}, 'Root': np.zeros(3)}
        self.y = {}
        for name in ('talia', 'biodra', 'brzuch', 'klatka', 'biust', 'szyja', 'udo', 'posladki'):
            a, b, k = LEVELS[name]
            ya, yb = (self.y[q] if q in self.y else self.at[q][1] for q in (a, b))
            self.y[name] = ya + k * (yb - ya)
        a, b, k = LEVELS['ramie']
        self.ramie = abs(self.at[a][0]) + k * (abs(self.at[b][0]) - abs(self.at[a][0]))


class Pole:
    def __init__(self, uklad, plain, x, u, skin):
        """`plain` and `x`: the template's numbers and the card's; `skin`: {level: (half width, front, back)} of the template."""
        q, y = uklad.at, uklad.y
        self.at, self.y, self.u = q, y, u
        self.leg = x['nogi'] / plain['nogi']
        tall = x['wzrost'] / plain['wzrost']
        self.joint = abs(q['UpperArm'][0])
        self.out = np.tan(np.radians(x['rece'] - plain['rece']))
        self.broad = 1 + (x['barki'] - plain['barki']) / 200 / self.joint
        self.reach = tall  # the arm's length and the hand go with the height
        self.head = tall ** HEAD
        self.stoop = np.radians(x['pochylenie'] - plain['pochylenie'])
        muscle = (x['umiesnienie'] - MUSCLE) / (1 - MUSCLE)
        strong, weak = max(muscle, 0), min(muscle, 0)
        self.knees = KNEES * float(ss(KNEES_FROM, 30, np.degrees(self.stoop)))
        self.fork = .925 * q['UpperLeg'][1]
        chest = FLAT['klatka'] + .20 * strong  # a trained chest is broad, not deep
        self.chest_x, self.chest_z = u['klatka'] ** chest, u['klatka'] ** (2 - chest)
        bust = 1 + (u['klatka'] - 1) * plain['klatka'] / plain['biust']  # the ribs grow; the bust on them keeps its own size
        side = {'klatka': (self.chest_x, self.chest_z), 'biust': (bust ** chest, bust ** (2 - chest))}
        for k in ('talia', 'biodra'):
            side[k] = u[k] ** FLAT[k], u[k] ** (2 - FLAT[k])
        side['brzuch'] = tuple(float(np.sqrt(a * b)) for a, b in zip(side['talia'], side['biodra']))
        # more depth than the girth brings is a bump, less is the whole level pressed flatter
        flat = {k: np.exp(min(u[k], 0) / DEEP) for k in ('biust', 'brzuch', 'posladki')}
        for level, k in (('biust', 'biust'), ('brzuch', 'brzuch'), ('biodra', 'posladki')):
            side[level] = side[level][0], side[level][1] * flat[k]
        thigh, part = u['udo'], lambda share: 1 + share * (u['udo'] - 1)
        thighs = thigh ** FLAT['udo'], thigh ** (2 - FLAT['udo'])
        top = [max(thighs[i], (thighs[i] + side['biodra'][i]) / 2) for i in (0, 1)]
        arm_y, neck_y = q['UpperArm'][1], q['Neck'][1]
        calf = q['LowerLeg'][1] - .25 * (q['LowerLeg'][1] - q['Foot'][1])
        self.side = []
        for i in (0, 1):
            self.side.append(stations({
                q['Foot'][1] * .75: self.leg, q['Foot'][1] + .07: self.leg * part(ANKLE), calf: part(CALF) + .12 * strong + LOW_CALF * weak, q['LowerLeg'][1]: part(KNEE), y['udo']: thighs[i],
                self.fork: top[i], y['biodra']: side['biodra'][i], y['brzuch']: side['brzuch'][i], y['talia']: side['talia'][i], y['klatka']: side['klatka'][i], y['biust']: side['biust'][i],
                arm_y: 1 + .5 * (side['biust'][i] - 1), neck_y: 1.0}))
        middle = {q[k][1]: q[k][2] for k in ('Foot', 'LowerLeg', 'UpperLeg', 'Hips', 'Neck')}  # girths grow round this line: the bones', at the chest the ribs' own
        self.mid_z = stations({**middle, y['biust']: skin['biust'][1] * (.5 + .3 * strong) + skin['biust'][2] * (.5 - .3 * strong)})
        self.axis_x = stations({q[k][1]: abs(q[k][0]) for k in ('Foot', 'LowerLeg', 'UpperLeg')})
        self.apart = (float(self.side[0](self.fork)) - 1) * float(self.axis_x(self.fork))
        names = ('UpperArm', 'LowerArm', 'Hand')
        self.arm_mid = [stations({abs(q[k][0]): q[k][i] for k in names}) for i in (1, 2)]
        elbow, hand = abs(q['LowerArm'][0]), abs(q['Hand'][0])
        more = lambda share: 1 + share * (u['ramie'] - 1)
        self.arm = stations({.95 * self.joint: 1.0, self.joint + .2 * (elbow - self.joint): more(.85) + .10 * muscle, uklad.ramie: u['ramie'], elbow: more(ELBOW),
                             elbow + .3 * (hand - elbow): more(FOREARM) + HIGH_FOREARM * strong + LOW_FOREARM * weak, hand - .02: more(WRIST) + .5 * LOW_FOREARM * weak, hand + .02: self.reach})
        self.neck = stations({neck_y - .035: 1.0, neck_y + .010: 1 + .85 * (u['szyja'] - 1), y['szyja']: u['szyja'], neck_y + .62 * (q['Head'][1] - neck_y): 1 + .8 * (u['szyja'] - 1), q['Head'][1] - .012: 1.0})
        self.bumps = self._bumps(u, y, skin, muscle, arm_y, neck_y)
        self.trunk = 1.0
        rise = (x['wzrost'] - plain['wzrost']) / 100 - (x['nogi'] - plain['nogi']) / 100 - (self.head - 1) * (plain['wzrost'] / 100 - q['Head'][1])
        for _ in range(12 if self.stoop else 1):  # the stoop lowers the head: a longer back, so that the card's height stays
            low = float(self.back(self.high(q['Head'][1]))[0]) if self.stoop else 0.0
            self.trunk = 1 + (rise - low) / (neck_y - q['UpperLeg'][1])

    def _bumps(self, u, y, skin, muscle, arm_y, neck_y):
        """(how far, level, sideways place and width, height up and down, front or back)"""
        chest, belly, hips = skin['biust'][0] * self.chest_x, skin['brzuch'][0] * u['talia'] ** FLAT['talia'], skin['biodra'][0] * u['biodra'] ** FLAT['biodra']
        up = {k: max(u[k], 0) for k in ('biust', 'brzuch', 'posladki')}
        return [(up['biust'], 'biust', .52 * chest, .42 * chest, .070, .050, -1), (.003 * max(muscle, 0) + .03 * min(muscle, 0), 'biust', .45 * chest, .45 * chest, .05, .06, -1),
                (.012 * max(muscle, 0), 'biust', .55 * chest, .35 * chest, .06, .07, 1), (up['brzuch'], 'brzuch', 0.0, .75 * belly, .085, .085, -1), (up['posladki'], 'posladki', .45 * hips, .42 * hips, .060, .065, 1)]

    def joints(self, names, at, skin):
        """Where the bones `names` of the template's places `at` go: with the points, but for the elbows.

        The engine turns the line from the shoulder's joint to the elbow's straight down, so the arms of a broad body swing
        through it. The elbow's joint moved along its own hinge towards the body (down, in the template's pose) bends the
        arm as before and holds the arm itself further out, by the card's `rece`."""
        out = self(at, skin)
        for i, name in enumerate(names):
            if name.startswith('J_Bip') and name.endswith('LowerArm'):
                shoulder = names.index(name.replace('LowerArm', 'UpperArm'))
                out[i, 1] -= self.out * abs(out[i, 0] - out[shoulder, 0])
        return out

    # --- steps: each returns how far the points move
    def skull(self, p):
        """The head's size, round its joint; nothing at the neck's foot."""
        neck, head = self.at['Neck'], self.at['Head']
        return ((self.head - 1) * ss(neck[1], head[1], p[:, 1]))[:, None] * (p - [0, head[1], head[2]])

    def slump(self, p):
        """With a stoop the shoulders hang lower and ahead, and the knees stand a little bent."""
        x, y, z = p.T
        ax, deg = np.abs(x), float(np.degrees(self.stoop))
        k = ss(.35 * self.joint, self.joint, ax) * (1 - ss(.05, .22, np.abs(y - self.arm_mid[0](ax)))) * deg
        foot, knee, hip = (self.at[b][1] for b in ('Foot', 'LowerLeg', 'UpperLeg'))
        return np.column_stack([0 * x, -DROP * k, -AHEAD * k - self.knees * ss(foot, knee, y) * (1 - ss(knee, hip, y))])

    def on_arm(self, p):
        """1 on the arm out of the shoulder, 0 on the trunk; high and low of the arm it fades."""
        ax = np.abs(p[:, 0])
        return ss(.95 * self.joint, self.joint + .06, ax) * (1 - ss(.08, .17, np.abs(p[:, 1] - self.arm_mid[0](ax))))

    def arms(self, p):
        ax = np.abs(p[:, 0])
        k = (self.arm(ax) - 1) * (1 - ss(.08, .17, np.abs(p[:, 1] - self.arm_mid[0](ax))))
        return np.column_stack([0 * ax, k * (p[:, 1] - self.arm_mid[0](ax)), k * (p[:, 2] - self.arm_mid[1](ax))])

    def girth(self, p):
        x, y, z = p.T
        ax, arm_y, neck_y = np.abs(x), self.at['UpperArm'][1], self.at['Neck'][1]
        kx, kz = (f(y) - 1 for f in self.side)
        low = ss(arm_y - .08, arm_y - .035, y)  # the arms' height: there the shoulders' width counts, not the chest's
        wide = (self.broad - 1) * np.minimum(ax, self.joint) + (self.reach - 1) * np.maximum(ax - self.joint, 0)
        wide = wide * (1 - ss(arm_y + .03, neck_y + .02, y) * (1 - ss(.07, .12, ax))) * (1 - ss(neck_y, neck_y + .05, y))
        legs = np.where(y < self.fork, self.apart - kx * self.axis_x(y), 0)
        dx = np.where(y < self.fork, kx * ax + legs, (1 - low) * kx * ax + low * wide)
        dz = kz * (z - self.mid_z(y)) * (1 - self.on_arm(p))
        # the neck: round its own axis, let go before the jaw
        axis = self.at['Neck'][2] + (y - neck_y) / (self.at['Head'][1] - neck_y) * (self.at['Head'][2] - self.at['Neck'][2])
        r = np.hypot(x, z - axis)
        k = (self.neck(y) - 1) * np.minimum(1, NECK / np.maximum(r, NECK)) * (1 - ss(.065, .125, r))
        return np.column_stack([np.sign(x) * dx + k * x, 0 * y, dz + k * (z - axis)])

    def bump(self, p, skin):
        x, y, z = p.T
        out, ax = np.zeros(len(p)), np.abs(x)
        for far, level, at, wide, up, down, way in self.bumps:
            if far == 0:
                continue
            h = y - self.y[level]
            mid = self.mid_z(y)
            edge = skin[level][1 if way < 0 else 2]
            depth = abs(edge - float(self.mid_z(self.y[level]))) * float(self.side[1](self.y[level]))
            t = np.clip(way * (z - mid) / depth, 0, None)
            ramp = np.where(t < 1, t * t * (3 - 2 * t), 1.0)
            lobes = np.exp(-((ax - at) / wide) ** 2 / 2) + (np.exp(-((ax + at) / wide) ** 2 / 2) if at else 0)
            out += way * far * ramp * lobes * np.exp(-(h / np.where(h > 0, up, down)) ** 2 / 2)
        fade = (1 - ss(self.at['UpperArm'][1], self.at['Neck'][1], y)) * (1 - self.on_arm(p))
        return np.column_stack([0 * x, 0 * x, out * fade])

    def high(self, y):
        """The new height of the height `y`: legs, trunk, and the neck and the head as they are."""
        hip, neck = self.at['UpperLeg'][1], self.at['Neck'][1]
        return y + (self.leg - 1) * np.minimum(y, hip) + (self.trunk - 1) * (np.clip(y, hip, neck) - hip)

    def tall(self, p):
        x, y, z = p.T
        arm, mid = self.on_arm(p), self.arm_mid[0](np.abs(x))
        own = self.high(y) - y
        return np.column_stack([0 * x, own * (1 - arm) + (self.high(mid) - mid) * arm, 0 * x])

    def lean(self, y):
        """The back's angle at the height `y` (after `tall`): from under the ribs to the neck's foot, most of it in the upper back; straight again at the head."""
        a, b, c, d = (float(self.high(v)) for v in (self.at['Spine'][1], self.at['Neck'][1] - .01, self.at['Neck'][1] + .01, self.at['Head'][1] + .005))
        return self.stoop * ss(a, b, y) ** 1.4 * (1 - ss(c, d, y))

    def back(self, y):
        """(height, depth) the back's line at `y` is moved to, against its own place."""
        grid = np.linspace(float(self.high(self.at['Hips'][1])), float(self.high(self.at['Head'][1])), 257)
        turn = self.lean(grid)
        step = np.diff(grid)
        up, ahead = np.cos(turn) - 1, -np.sin(turn)
        sums = [np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2 * step)]) for v in (up, ahead)]
        return np.interp(y, grid, sums[0]), np.interp(y, grid, sums[1])

    def bent(self, p):
        """The stoop: every level of the trunk turned about the back's line; the arms only carried by their shoulder."""
        if self.stoop == 0:
            return np.zeros_like(p)
        x, y, z = p.T
        turn, (up, ahead), axis = self.lean(y), self.back(y), self.at['Chest'][2]
        dy, dz = up - np.sin(turn) * (axis - z), ahead + (np.cos(turn) - 1) * (z - axis)
        shoulder = np.array([self.high(self.at['UpperArm'][1])])
        (su, sa), arm_high = self.back(shoulder), float(shoulder[0])
        arm = ss(self.joint * self.broad + .02, self.joint * self.broad + .14, np.abs(x)) * (1 - ss(.12, .22, np.abs(y - arm_high)))
        return np.column_stack([0 * x, dy * (1 - arm) + su * arm, dz * (1 - arm) + sa * arm])

    def __call__(self, p, skin):
        """The points moved."""
        at = p + self.skull(p)
        at = at + self.arms(at)
        at = at + self.girth(at)
        at = at + self.bump(at, skin)
        at = at + self.slump(at)
        at = at + self.tall(at)
        return at + self.bent(at)

    def turned(self, p, n, skin, h=1e-4):
        """The normals of the moved points: by the inverse transpose of the map's slope; where it is nought they stay."""
        slope = np.stack([((self(p + d, skin) - p - d) - (self(p - d, skin) - p + d)) / (2 * h) for d in np.eye(3) * h], -1)
        slope[np.abs(slope) < 1e-9] = 0
        jac = np.eye(3) + slope
        det = np.linalg.det(jac)
        m = np.einsum('kji,kj->ki', np.linalg.inv(jac), n)
        m *= np.linalg.norm(n, axis=1, keepdims=True) / np.linalg.norm(m, axis=1, keepdims=True)
        return np.where((slope == 0).all((1, 2))[:, None], n, m), det
