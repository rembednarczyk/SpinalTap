"""How a sheet that hangs over the legs should move with them (ADR-0132 E3e): there is no cloth in the game, only bones.

`hung` lets the sheet down in a few steps, a kneel, a seat and upright (`STEPS`) as cloth: held at the belt, its threads keep their length, it falls, lies on
the trousers and holds to them where it lies. `learnt` then looks for the one set of weights and the one shape at rest that bring the sheet nearest to all
of those, above all out of the trousers. What the cloth is comes from its card (`sukno`).
"""
from collections import namedtuple

import numpy as np
from scipy import sparse

from wearcut import nearest, normals

HALF = (55, 30, 8, 40, 35), (48, -12, 3, 25, 25), (42, -24, 3, 22, 40), (53, -14, 4, 80, 20), (30, 35, 1, 110, 55), (98, 3, 17, 83, 82)
STEPS = (*(s for a, b, c, d, e in HALF for s in ((a, b, c, d, e), (b, a, c, e, d))), (81, 81, 3, 83, 83), (0, 0, 2, 0, 0))
# degrees: the left thigh forward, the right one, both apart, the left knee bent, the right one; a bow, a walk, three moments of a run, a kneel, a seat, upright
COUNTS = np.array([1.0] * 12 + [12, 6]) / 24
# how much each step counts: a sheet that lies on a lap is held by both thighs alike, one in a stride by neither; without the last its hem has a tooth of 3 cm in one who stands upright
STAGES, ROUNDS = 10, 12  # the way into a step, and the rounds in each part of it
LIES = .006  # metres over its room at which a place of the sheet still lies on the trousers
WEIGHT, SUPPLE = 3, 10  # micrometres a round the cloth falls for each g/m2, and the bending rigidity (uNm) at which it may fold to half: chosen so that canvas hangs as in E3e
Sukno = namedtuple('Sukno', 'fall grip stiff')
# metres a round the cloth falls; the share of its slide a place that lies on the trousers is taken back (its friction), or the sheet runs down between the thighs and its hem has
# a tooth of 6 cm; of the way between two points two threads apart what is left when the sheet folds there
BONES = 'J_Bip_C_Hips', 'J_Bip_L_UpperLeg', 'J_Bip_R_UpperLeg', 'J_Bip_L_LowerLeg', 'J_Bip_R_LowerLeg'
FELLOW = [0, 2, 1, 4, 3]  # the bone of the other side
CLOSE = .05  # metres under the surface from which a falling point is still put out of the trousers
LEARN, TRIES = 100, 12  # how many times the trousers' surface is asked anew, and the steps of the search each time
OUT, EVEN, BEND, STAY, STILL = 2000, 1.0, 3, (.05, 3, .05), 3
# what counts beside the way to the place the cloth hung in: sunk into the trousers, uneven weights, folds the cloth had not, the shape at rest moved along x, y, z (its hem stays level) and moved unevenly
DEEP = .09  # metres under the surface to which `learnt` pushes a place out


def sukno(card):
    """How the cloth of a material's card falls, holds and folds here."""
    return Sukno(card['ciezar_g_m2'] * WEIGHT / 1e6, card['tarcie'], card['zgiecie_uNm'] / (card['zgiecie_uNm'] + SUPPLE))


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


def over(p, under, ut):
    """(the nearest triangles of the surface (under, ut), the shares of their corners, the nearest places, the normals there, metres over them) of the points."""
    k, share = nearest(p, under, ut)
    place, n = (np.einsum('nk,nkc->nc', share, x[ut[k]]) for x in (under, normals(under, ut)))
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    return k, share, place, n, ((p - place) * n).sum(1)


def threads(p, t):
    """(pairs of points, their distance, how firmly it is kept) along the triangles' edges."""
    a = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), axis=1), axis=0)
    return a, np.linalg.norm(p[a[:, 0]] - p[a[:, 1]], axis=1)


def folds(a, p):
    """(pairs of points two threads apart, their distance): cloth does not fold tighter than `Sukno.stiff` of it."""
    near = [set() for _ in p]
    for i, j in a.tolist():
        near[i].add(j)
        near[j].add(i)
    b = np.array(sorted({(i, k) for i, own in enumerate(near) for j in own for k in near[j] if k > i and k not in own}))
    return b, np.linalg.norm(p[b[:, 0]] - p[b[:, 1]], axis=1)


def hung(p, t, w, free, under, at, names, step, room, cloth):
    """Where the sheet lies in a step; `free`: 0 at the points held as their weights `w` say, 1 where it hangs; `under` = (points, triangles, weights)."""
    a, long = threads(p, t)
    b, wide = folds(a, p)
    count, crowd = (np.bincount(k.ravel(), minlength=len(p)).clip(1)[:, None] for k in (a, b))
    free = free[:, None]
    last, x, before = p, p, under[0]

    def drawn(x, pairs, short, firm):
        """The points after each pair has pulled its two together or apart by half of `short(their distance)`."""
        d = x[pairs[:, 1]] - x[pairs[:, 0]]
        far = np.linalg.norm(d, axis=1)
        pull, push = d * (short(far) / (far + 1e-12) / 2)[:, None], np.zeros_like(x)
        np.add.at(push, pairs[:, 0], pull)
        np.add.at(push, pairs[:, 1], -pull)
        return x + free * push * firm
    for stage in range(1, STAGES + 1):
        pose = bones(at, names, step, stage / STAGES)
        held, body = moved(p, w, pose)[0], moved(under[0], under[2], pose)[0]
        k, share, _, _, far = over(x, before, under[1])
        x = np.where((far < room + LIES)[:, None], x + np.einsum('nk,nkc->nc', share, (body - before)[under[1][k]]), x + held - last)  # what lies on the trousers goes with them
        start = x = held + free * (x - held)
        last, before = held, body
        for _ in range(ROUNDS):
            x = x - free * [0, cloth.fall, 0]
            for _ in range(4):
                x = drawn(x, a, lambda far: far - long, 2.4 / count)
                x = drawn(x, b, lambda far: np.minimum(far - cloth.stiff * wide, 0), 1.2 / crowd)
            _, _, _, n, far = over(x, body, under[1])
            sunk = np.maximum(room - far, 0)
            sunk[sunk > CLOSE + room] = 0
            slid = x - start
            slid -= n * (slid * n).sum(1)[:, None]
            x = x + free * (n * sunk[:, None] - cloth.grip * slid * (sunk > 0)[:, None])
    return x


def learnt(p, t, w, free, under, at, names, room, cloth, other, steps=STEPS, counts=COUNTS):
    """(points, weights) of the sheet that lies nearest to where it hung in each of the `steps` and `room` metres off the trousers, its points and the middles
    of its edges and triangles alike; found by going down the slope (Adam) of a sum of squares. `cloth`: `Sukno`; `other`: the number of each point's fellow on the other side: both sides learn alike."""
    own = [names.index(n) for n in BONES]
    poses = [bones(at, names, s) for s in steps]
    bodies = [moved(under[0], under[2], pose)[0] for pose in poses]
    goal = [hung(p, t, w, free, under, at, names, s, room, cloth) for s in steps]
    held = [moved(p, w, pose)[0] for pose in poses]
    a, count = threads(p, t)[0], len(p)
    part = lambda k: sparse.csr_matrix((np.full(k.size, 1 / k.shape[1]), (np.repeat(np.arange(len(k)), k.shape[1]), k.ravel())), (len(k), count))
    spots = sparse.vstack([sparse.identity(count), part(a), part(t)]).tocsr()
    spots = spots[(spots @ free) > 0]
    both = np.concatenate([a, a[:, ::-1]])
    bend = sparse.identity(count) - sparse.diags(1 / np.bincount(a.ravel(), minlength=count)) @ sparse.csr_matrix((np.ones(len(both)), both.T), (count, count))
    hang, free = free > 0, free[:, None]
    some = w[:, own] / np.maximum(w[:, own].sum(1, keepdims=True), 1e-9)
    z, d, least = np.log(some + .02), np.zeros_like(p), np.zeros_like(some)
    means, squares, tries = [0, 0], [0, 0], 0

    def shares():
        x = np.exp(z + least - (z + least).max(1, keepdims=True))
        return x / x.sum(1, keepdims=True)

    def placed(some, q, k):
        turn, shift = poses[k]
        return (1 - free) * held[k] + free * (np.einsum('nb,bij,nj->ni', some, turn[own], q) + some @ shift[own])
    for turn_ in range(LEARN):
        some = shares()
        if turn_ == LEARN * 2 // 3:  # a file keeps four bones a point
            least = np.where(some <= np.sort(some, axis=1)[:, :1], -30.0, 0)
            least = np.minimum(least, least[other][:, FELLOW])
        near = [over(spots @ placed(some, p + free * d, k), body, under[1])[2:] for k, body in enumerate(bodies)]
        for _ in range(TRIES):
            some, q = shares(), p + free * d
            down_w, down_q = 2 * EVEN * (bend.T @ (bend @ some)) / count, 2 * (d * STAY + STILL * (bend.T @ (bend @ d))) / count
            for k, (place, n, far) in enumerate(near):
                x = placed(some, q, k)
                sunk = np.maximum(room - ((spots @ x - place) * n).sum(1), 0) * (far > -DEEP)
                wrong = x - goal[k]
                g = 2 * counts[k] * free * ((wrong + BEND * (bend.T @ (bend @ wrong))) / count - OUT * (spots.T @ (n * sunk[:, None])) / spots.shape[0])
                turn, shift = poses[k][0][own], poses[k][1][own]
                down_w += np.einsum('ni,bij,nj->nb', g, turn, q) + g @ shift.T
                down_q += free * np.einsum('ni,nb,bij->nj', g, some, turn)
            down_w = some * (down_w - (down_w * some).sum(1, keepdims=True)) * hang[:, None]
            tries, rate = tries + 1, min(1, 2 * (1 - turn_ / LEARN) + .05)
            for i, (x, g, long) in enumerate(((z, (down_w + down_w[other][:, FELLOW]) / 2, .09), (d, (down_q + down_q[other] * [-1, 1, 1]) / 2, .0006))):
                means[i], squares[i] = .9 * means[i] + .1 * g, .98 * squares[i] + .02 * g * g
                x -= rate * long * means[i] / (1 - .9 ** tries) / (np.sqrt(squares[i] / (1 - .98 ** tries)) + 1e-9)
    new = np.zeros_like(w)
    new[:, own] = shares()
    return p + free * d, w + free * (new - w)


def behind(p, t, w, at, names, steps=STEPS):
    """The way behind the sheet at each point that stays behind it in all the `steps`: between two thighs that part the sheet leans over so far that what lay
    along its normal at rest comes out in front. The least vector among the mixtures of the normals' own ways back to rest (Gilbert)."""
    from pieces import unit
    ways = [unit(normals(p, t))]
    for step in steps:
        x, turn = moved(p, w, bones(at, names, step))
        ways.append(unit(np.einsum('nij,ni->nj', turn, normals(x, t))))
    ways = np.array(ways)
    out = ways.mean(0)
    for _ in range(200):
        far = ways[(ways * out).sum(2).argmin(0), np.arange(len(p))]
        d = out - far
        out = out - np.clip((out * d).sum(1) / ((d * d).sum(1) + 1e-12), 0, 1)[:, None] * d
    return -unit(out)
