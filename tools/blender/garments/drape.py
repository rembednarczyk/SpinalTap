"""How a sheet that hangs over the legs should move with them (ADR-0132 E3e): there is no cloth in the game, only bones.

`hung` lets the sheet down in a few steps, a seat and a kneel (`STEPS`) as cloth: held at the belt, its threads keep their length, it falls and lies on
the trousers. `learnt` then gives each point the weights of the hips, the thighs and the shins that bring it nearest to where it lay in all of them.
"""
import numpy as np

from bodywarp import ss
from wearcut import evened, nearest, normals

HALF = (55, 30, 8, 40, 35), (48, -12, 3, 25, 25), (42, -24, 3, 22, 40), (53, -14, 4, 80, 20), (30, 35, 1, 110, 55), (98, 3, 17, 83, 82)
STEPS = (*(s for a, b, c, d, e in HALF for s in ((a, b, c, d, e), (b, a, c, e, d))), (81, 81, 3, 83, 83))
# degrees: the left thigh forward, the right one, both apart, the left knee bent, the right one; a bow, a walk, three moments of a run, a kneel, a seat
STAGES, ROUNDS, FALL = 10, 12, .0012  # the way into a step, the rounds in each part of it, metres a round the cloth falls
BONES = 'J_Bip_C_Hips', 'J_Bip_L_UpperLeg', 'J_Bip_R_UpperLeg', 'J_Bip_L_LowerLeg', 'J_Bip_R_LowerLeg'
LEARN, PRESS, STAY = 20, 1.4, (2, 10, 2)  # rounds of the learning, how much more a sunk place counts each time, how firmly the sheet keeps its shape at rest, along x, y, z: its hem stays level
SMOOTH = 3, 4  # rounds the weights and the way the sheet moved at rest are evened each time
KEEP = .15  # how much a point's weights hold to those it came with, in metres of a wrong place a whole share is worth
STIFF = .95  # of the way between two points two threads apart that is left when the sheet folds there
CLOSE = .05  # metres under the surface from which a point is still put out of the trousers


def turned(degrees, axis):
    a = np.radians(degrees)
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]] if axis == 'x' else [[c, -s, 0], [s, c, 0], [0, 0, 1]])


def bones(at, names, step, part=1.0):
    """(turns, shifts) of every bone in a step: the thighs turned at the hips, the shins at the knees, the rest still."""
    turn, shift = np.repeat(np.eye(3)[None], len(names), 0), np.zeros((len(names), 3))
    for side, mark, lift, knee in (('L', 1, step[0], step[3]), ('R', -1, step[1], step[4])):
        hip, joint = at['UpperLeg'] * [mark, 1, 1], at['LowerLeg'] * [mark, 1, 1]
        thigh = turned(np.sign(hip[0]) * step[2] * part, 'z') @ turned(lift * part, 'x')
        shin = thigh @ turned(-knee * part, 'x')
        for i, name in enumerate(names):
            if f'_{side}_UpperLeg' in name:
                turn[i], shift[i] = thigh, hip - thigh @ hip
            elif any(f'_{side}_{k}' in name for k in ('LowerLeg', 'Foot', 'Toe')):
                turn[i], shift[i] = shin, hip + thigh @ (joint - hip) - shin @ joint
    return turn, shift


def moved(p, w, pose):
    """The points with the weights `w` in the pose `bones`, blended as the engine does; and the turn of each."""
    turn = np.einsum('nb,bij->nij', w, pose[0])
    return np.einsum('nij,nj->ni', turn, p) + w @ pose[1], turn


def off(p, under, ut, room):
    """The way each of the points has to go to stand `room` metres over the surface (under, ut)."""
    k, share = nearest(p, under, ut)
    at, n = (np.einsum('nk,nkc->nc', share, x[ut[k]]) for x in (under, normals(under, ut)))
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    short = np.maximum(room - ((p - at) * n).sum(1), 0)
    short[short > CLOSE + room] = 0
    return n * short[:, None]


def threads(p, t):
    """(pairs of points, their distance, how firmly it is kept) along the triangles' edges."""
    a = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), axis=1), axis=0)
    return a, np.linalg.norm(p[a[:, 0]] - p[a[:, 1]], axis=1)


def folds(a, p):
    """(pairs of points two threads apart, their distance): canvas does not fold tighter than `STIFF` of it."""
    near = [set() for _ in p]
    for i, j in a.tolist():
        near[i].add(j)
        near[j].add(i)
    b = np.array(sorted({(i, k) for i, own in enumerate(near) for j in own for k in near[j] if k > i and k not in own}))
    return b, np.linalg.norm(p[b[:, 0]] - p[b[:, 1]], axis=1)


def hung(p, t, w, free, under, at, names, step, room):
    """Where the sheet lies in a step; `free`: 0 at the points held as their weights `w` say, 1 where it hangs; `under` = (points, triangles, weights)."""
    a, long = threads(p, t)
    b, wide = folds(a, p)
    count, crowd = (np.bincount(k.ravel(), minlength=len(p)).clip(1)[:, None] for k in (a, b))
    last = x = p
    for stage in range(1, STAGES + 1):
        pose = bones(at, names, step, stage / STAGES)
        held = moved(p, w, pose)[0]
        x, last = x + (held - last), held
        body = moved(under[0], under[2], pose)[0]
        for _ in range(ROUNDS):
            x = x - free[:, None] * [0, FALL, 0]
            for _ in range(4):
                d = x[a[:, 1]] - x[a[:, 0]]
                far = np.linalg.norm(d, axis=1)
                pull = d * ((far - long) / (far + 1e-12) / 2)[:, None]
                push = np.zeros_like(x)
                np.add.at(push, a[:, 0], pull)
                np.add.at(push, a[:, 1], -pull)
                x = x + free[:, None] * push / count * 2.4
                d = x[b[:, 1]] - x[b[:, 0]]
                far = np.linalg.norm(d, axis=1)
                pull = d * (np.minimum(far - STIFF * wide, 0) / (far + 1e-12) / 2)[:, None]
                push = np.zeros_like(x)
                np.add.at(push, b[:, 0], pull)
                np.add.at(push, b[:, 1], -pull)
                x = x + free[:, None] * push / crowd * 1.2
            x = x + free[:, None] * off(x, body, under[1], room)
            x = held + free[:, None] * (x - held)
    return x


def learnt(p, t, w, free, under, at, names, room, other, steps=STEPS):
    """(points, weights) of the sheet, learnt from where it lies in each of the `steps`. Where the bones cannot follow all of them, the places in
    which it would sink into the trousers come first (`PRESS`), and what is left of them moves the sheet itself, a little (`STAY`). `other`: the number of each point's fellow on the other side: both sides learn alike."""
    from scipy.optimize import nnls
    own = [names.index(n) for n in BONES]
    poses = [bones(at, names, s) for s in steps]
    bodies = [moved(under[0], under[2], pose)[0] for pose in poses]
    goal = np.array([hung(p, t, w, free, under, at, names, s, room) for s in steps])
    turn, shift = (np.array([pose[i][own] for pose in poses]) for i in (0, 1))  # step, bone, ...
    q, some, press, wish = p.copy(), w[:, own] / np.maximum(w[:, own].sum(1, keepdims=True), 1e-9), np.ones(goal.shape[:2]), goal
    hang = np.flatnonzero(free > 0)
    for _ in range(LEARN):
        for i in hang:
            spots = np.einsum('sbjk,k->sjb', turn, q[i]) + shift.transpose(0, 2, 1)
            m = (spots * press[:, i, None, None]).reshape(-1, len(own))
            m = np.concatenate([m, KEEP * np.eye(len(own)), 100 * np.ones((1, len(own)))])
            got = nnls(m, np.concatenate([(wish[:, i] * press[:, i, None]).ravel(), KEEP * some[i], [100.0]]))[0]
            some[i] = got / got.sum()
        some = (some + some[other][:, [0, 2, 1, 4, 3]]) / 2
        some = np.where(free[:, None] > 0, evened(p, t, some, SMOOTH[0]), some)
        blend = np.einsum('nb,sbjk->snjk', some, turn)
        rest = wish - np.einsum('nb,sbj->snj', some, shift)
        k = press[..., None, None]
        left = np.einsum('snji,snjk->nik', blend * k, blend * k) + np.diag(STAY)
        q = np.linalg.solve(left, (np.einsum('snji,snj->ni', blend * k, rest * press[..., None]) + np.array(STAY) * p)[..., None])[..., 0]
        q = p + (q - p + (q - p)[other] * [-1, 1, 1]) / 2
        q = p + free[:, None] * evened(p, t, q - p, SMOOTH[1])
        for s, body in enumerate(bodies):
            x = np.einsum('nij,nj->ni', blend[s], q) + some @ shift[s]
            push = off(x, body, under[1], room)
            deep = np.linalg.norm(push, axis=1) > 1e-4
            press[s] = np.where(deep, np.minimum(press[s] * PRESS, 10), press[s])
            wish[s] = np.where(deep[:, None], x + push, wish[s])
    new = np.zeros_like(w)
    new[:, own] = some
    return q, w + free[:, None] * (new - w)
