"""The hands of a whole figure (ADR-0132 E4): the template's, as large as the card's body asks, met at the wrist and a little bent.

The game bends the fingers itself (`finger-pose.ts`): it counts from the file's own pose, 0 as they lie here .. 1 a fist, and holds a free hand
at 20–45 % of one. So the file bends them only by the few degrees no resting hand is without; more would close every fist too far.
Metres of the file, y up, the front at -z, the arms along x.
"""
import numpy as np

import bodybuild
from bodywarp import ss
from panels import places, placed

LENGTH, BREADTH = .108, .0453  # a man's hand from the wrist to the middle finger's tip and across its four knuckles, as shares of his height (ANSUR II: 19.3 and 9.0 cm of 175.6, a slim man's breadth, less the thumb's root)
WRIST = -.030, .006  # metres from the wrist's joint between which the forearm passes to the hand's own size
PALM = .085  # and where the hand is as broad as it gets: the knuckles
ASIDE = .004  # metres the knuckles lie further from the thumb's side: what the game puts in a fist (`holdInRightHand`) is laid for the template's narrower hand, and the first knuckle came up through a phone
SEAM = .012  # metres round the wrist in which the points of the forearm's mesh and of the hand's are the same ones
FINGERS = 'Index', 'Middle', 'Ring', 'Little'
BENT = 5, 9, 6  # degrees at the knuckle and the two joints after it
MORE = {'Index': .7, 'Middle': 1.0, 'Ring': 1.15, 'Little': 1.3}  # a resting hand's little finger lies the furthest in


class Rescaled:
    """Where a point of the arm goes when the hand on its end is made `long` and `broad` times its size and as thin at the wrist as the forearm (`thin`)."""

    def __init__(self, at, long, broad, thin):
        self.at, self.long, self.broad, self.thin = np.abs(at) * [1, 0, 0] + at * [0, 1, 1], long, broad, thin

    def __call__(self, p):
        q, u = p.copy(), np.abs(p[:, 0]) - self.at[0]
        k = 1 + (self.thin - 1) * ss(*WRIST, u) + (self.broad - self.thin) * ss(WRIST[1], PALM, u)
        q[:, 0] = np.sign(p[:, 0]) * (self.at[0] + np.where(u > 0, u * self.long, u))
        q[:, 1:] = self.at[1:] + (p[:, 1:] - self.at[1:]) * np.where(u > WRIST[0], k, 1)[:, None]
        q[:, 2] += ASIDE * ss(WRIST[1], PALM, u)
        return q


def across(p, t, x):
    """How deep (along z) his right arm is at the distance `x` from the middle."""
    d, i, j = p[:, 0] - x, t[:, [0, 1, 2]].ravel(), t[:, [1, 2, 0]].ravel()
    on = (d[i] > 0) != (d[j] > 0)
    i, j = i[on], j[on]
    return np.ptp(p[i, 2] + (p[j, 2] - p[i, 2]) * d[i] / (d[i] - d[j]))


def sizes(body, height):
    """The factors of `Rescaled` for a body `height` metres tall."""
    at, reach, depth = body.joints['J_Bip_R_Hand'], body.points[body.t][:, :, 0].max(), lambda x: across(body.points, body.t, x)
    knuckle = body.joints['J_Bip_R_Middle1'][0] + .016
    long = LENGTH * height / (reach - at[0])
    broad = BREADTH * height / depth(knuckle)
    return at, long, broad, min(depth(at[0] - .035) * 1.19 / depth(at[0] + .001), 1.0)


def bend(names, joints):
    """[(joint's number, the joints it carries, its place, the turn)] of the fingers' bend, from the knuckles out."""
    out = []
    for side, way in (('L', 1), ('R', -1)):
        for finger in FINGERS:
            for k, degrees in enumerate(BENT, 1):
                a = np.radians(degrees * MORE[finger]) * way
                turn = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
                own = [i for i, n in enumerate(names) if f'_{side}_{finger}' in n and int(n.split(finger)[1][0]) >= k]
                out.append((names.index(f'J_Bip_{side}_{finger}{k}'), own, turn))
    return out


def curled(p, n, w, at, names):
    """(points, normals, the joints' places) with the fingers bent, as the skeleton would bend them."""
    at, move, place = at.copy(), np.repeat(np.eye(3)[None], len(names), 0), at.copy()
    for joint, own, turn in bend(names, at):
        pivot = place[joint].copy()
        for i in own:
            place[i] = pivot + turn @ (place[i] - pivot)
            move[i] = turn @ move[i]
    turned = np.einsum('jab,njb->nja', move, p[:, None] - at[None]) + place
    q, m = np.einsum('nj,nja->na', w, turned), np.einsum('nj,jab,nb->na', w, move, n)
    return q, m / (np.linalg.norm(m, axis=1, keepdims=True) + 1e-12), place


class Joints:
    """What `bodybuild.move_bones` asks of a field."""

    def __init__(self, to):
        self.to = to

    def joints(self, names, at, _):
        return np.array([self.to.get(n, x) for n, x in zip(names, at)])


def welded(p, n, t, x):
    """The points and normals with the open ends that meet within `SEAM` of the wrist (`x` from the middle) put on one another."""
    from panels import loops
    at = places(p)
    one = np.zeros((at.max() + 1, 3))
    one[at] = p
    net = at[t]
    net = net[(net[:, 0] != net[:, 1]) & (net[:, 1] != net[:, 2]) & (net[:, 2] != net[:, 0])]
    ends = [q for q in loops(net) if np.abs(np.abs(one[q, 0]) - x).max() < SEAM]
    for side in (-1, 1):
        own = [q for q in ends if side * one[q[0], 0] > 0]
        for a, b in zip(own[::2], own[1::2]):
            far = np.linalg.norm(one[b][:, None] - one[a][None], axis=2)
            one[b] = one[np.array(a)[far.argmin(1)]]
    p = one[at]
    fresh, near = placed(p, t), np.abs(np.abs(p[:, 0]) - x) < SEAM * 2
    return p, np.where(near[:, None], fresh, n)


def fitted(glb, body):
    """The file's hands made the card's body's, in place; `body` (`bodymeasure.Cialo`) of the same file brought up to date."""
    at, long, broad, thin = sizes(body, max(glb.array(q['attributes']['POSITION'])[:, 1].max() for m in glb.json['meshes'] for q in m['primitives']))
    to = Rescaled(at, long, broad, thin)
    own = np.zeros(len(body.points), bool)
    own[np.unique(body.t)] = True
    own &= np.abs(body.points[:, 0]) > at[0] + WRIST[0]
    names, joints = body.names, np.array([body.joints[n] for n in body.names])
    hands = [i for i, n in enumerate(names) if any(k in n for k in (*FINGERS, 'Thumb'))]
    joints[hands] = to(joints[hands])
    p, n = body.points.copy(), glb.array(body.at['NORMAL']).astype(float)
    w = np.zeros((len(p), len(names)))
    np.add.at(w, (np.arange(len(p))[:, None], glb.array(body.at['JOINTS_0']).astype(int)), glb.array(body.at['WEIGHTS_0']).astype(float))
    p[own] = to(p[own])
    p[own], n[own], joints = curled(p[own], n[own], w[own], joints, names)
    q, m = welded(p, n, body.t, at[0] - .02)
    p[own], n[own] = q[own], m[own]
    blob = np.frombuffer(glb.bin, np.uint8).copy()
    bodybuild.overwrite(blob, glb, body.at['POSITION'], p)
    bodybuild.overwrite(blob, glb, body.at['NORMAL'], n)
    bodybuild.move_bones(blob, glb, Joints({names[i]: joints[i] for i in hands}), None)
    glb.bin = blob.tobytes()  # the accessor's limits are the donor's still: `whole.py` writes the mesh anew
    body.points = p
    body.joints.update({names[i]: joints[i] for i in hands})
    return {'dlugosc_x': round(float(long), 3), 'szerokosc_x': round(float(broad), 3), 'nadgarstek_x': round(float(thin), 3)}
