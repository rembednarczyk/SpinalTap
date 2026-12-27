"""The head of E3b sewn to the body's skin (ADR-0132 E4): one skin from the crown to the feet, with nothing open under the collar.

The body's skin ends in one open loop round the neck and the shoulders (`donor.bare`); the head's neck ran down inside it as a tapering tube.
Here the tube's lower rows, all under the yoke, are spread out below the cloth to that loop, and a belt of triangles joins the last one to it. The
belt belongs to the body's mesh, and its upper points are the head's last ones again: the same places, normals and weights, so no pose opens the seam.
The ports, the cable and everything above the yoke stay where the head has them.
"""
import numpy as np

from bodywarp import ss
from collar import zip_loops
from panels import lent, loops, places, placed

TOP = 1.409  # metres of the file: the neck's row at which the tube starts to taper; above it no point moves
SAG = .016  # metres the spread rows hang under the straight way to the shoulder, below the flat yoke
STRAIGHT, DOWN = .2, .013  # the share of the tube that first goes straight down through the yoke, and how far (m): spread at once, it lay over the yoke
REACH = .72  # how much of the way to the shoulders the head's own rows go
WIDE = .115  # metres from the middle past which the belt is left out: there it lies over the arm's joint, where the shirt sits close and a lifted arm pushed it through
CLEAR = .005  # metres they keep under the cloth
THROAT = .030, .115  # metres from the middle over which, and above the seam to which, the front of the neck is lit as a plain round one
PLAIN = .8  # how far


def welded(p, t):
    """(the number of each point's place, the places, the triangles by place)."""
    at = places(p)
    one = np.zeros((at.max() + 1, 3))
    one[at] = p
    net = at[t]
    return at, one, net[(net[:, 0] != net[:, 1]) & (net[:, 1] != net[:, 2]) & (net[:, 2] != net[:, 0])]


def turn(q, axis):
    """The angle of points round the neck, from the front to his right."""
    return np.arctan2(q[:, 0] - axis[0], -(q[:, 2] - axis[2]))


def ordered(ring, one, axis):
    """A loop's places from the back round, the angle growing."""
    a = turn(one[ring], axis)
    if np.unwrap(a)[-1] < a[0]:
        ring, a = ring[::-1], a[::-1]
    k = int(np.argmin(a))
    ring = np.roll(ring, -k)
    return ring, np.maximum.accumulate(np.unwrap(np.roll(a, -k)))


def row_weights(glb, at, joints):
    w = np.zeros((glb.json['accessors'][at['JOINTS_0']]['count'], joints))
    np.add.at(w, (np.arange(len(w))[:, None], glb.array(at['JOINTS_0']).astype(int)), glb.array(at['WEIGHTS_0']).astype(float))
    return w


def under(p, cloth):
    """The points put `CLEAR` metres under the cloth (points, triangles, weights) where they came nearer or through."""
    for _ in range(6):
        at, n, _ = lent(p, *cloth)
        p = p - n * np.maximum(((p - at) * n).sum(1) + CLEAR, 0)[:, None] * (np.linalg.norm(p - at, axis=1) < .05)[:, None]
    return p


def around(angle, ring_angle, values):
    """Values of a loop's points at other angles."""
    k = np.argsort(ring_angle % (2 * np.pi))
    return np.stack([np.interp(angle % (2 * np.pi), (ring_angle % (2 * np.pi))[k], v[k], period=2 * np.pi) for v in values.T], 1)


def rounded(p, n, axis):
    """The throat's normals on the way to a plain round neck's: on the cords beside the windpipe the rim light drew white streaks."""
    out = (p - axis) * [1, 0, 1]
    out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-12
    front = ss(.15, .55, -out[:, 2])
    k = (PLAIN * front * ss(TOP + THROAT[1] * .55, TOP + THROAT[1] * .4, p[:, 1]))[:, None]
    m = n * (1 - k) + (out + [0, -.12, 0]) * k
    return m / (np.linalg.norm(m, axis=1, keepdims=True) + 1e-12)


def sewn(glb, body, face, cloth):
    """The head's primitive `face` spread to the body's loop and the belt between them.

    Returns {'head': (points, normals, weights) of the whole primitive, 'body': (points, normals, weights, uv, triangles) of the belt with the
    loop's own points last, 'loop': their numbers in the body's mesh, 'normal': their new normals}.
    """
    at, names = face['attributes'], len(body.names)
    p, n, w = glb.array(at['POSITION']).astype(float), glb.array(at['NORMAL']).astype(float), row_weights(glb, at, names)
    t = glb.array(face['indices']).reshape(-1, 3).astype(int)
    here, one, net = welded(p, t)
    low = min(loops(net), key=lambda q: one[q, 1].mean())
    body_w, body_n = row_weights(glb, body.at, names), glb.array(body.at['NORMAL']).astype(float)
    there, skin, skin_net = welded(body.points, body.t)
    chest = body.joints['J_Bip_C_UpperChest'][1]
    hole = next(q for q in loops(skin_net) if skin[q, 1].min() > chest and np.ptp(skin[q, 0]) > .2)
    axis = np.array([0, 0, one[low, 2].mean()])
    hole, hole_a = ordered(np.array(hole), skin, axis)
    first = {k: i for i, k in reversed(list(enumerate(there)))}
    own = np.array([first[k] for k in hole])
    # the rows under the yoke on their way to the loop
    level = one[low, 1].mean()
    k = np.clip((TOP - one[:, 1]) / (TOP - level), 0, 1) * (one[:, 1] < TOP)
    low_rows = k > 0
    q, a = one[low_rows], turn(one[low_rows], axis)
    neck = one[(one[:, 1] >= TOP) & (one[:, 1] < TOP + .012)]
    start = around(a, turn(neck, axis), neck)
    end = around(a, hole_a, smooth(body.points[own]))
    e = (REACH * np.clip((k[low_rows] - STRAIGHT) / (1 - STRAIGHT), 0, 1))[:, None]  # the belt takes the rest
    start[:, 1] -= DOWN * np.minimum(k[low_rows] / STRAIGHT, 1)
    moved = start + (end - start) * e
    moved[:, 1] -= SAG * 4 * (e * (1 - e))[:, 0] * ss(.02, .06, np.linalg.norm((end - start)[:, [0, 2]], axis=1))
    out = one.copy()
    out[low_rows] = under(moved, cloth)
    carry = np.zeros((len(one), names))
    carry[here] = w
    carry[low_rows] = carry[low_rows] * (1 - e) + around(a, hole_a, body_w[own]) * e
    # the belt
    ring, ring_a = ordered(np.array(low), out, axis)
    size = len(ring)
    belt = zip_loops(list(range(size)), list(range(size, size + len(own))), np.concatenate([ring_a, hole_a]))
    points = np.concatenate([out[ring], body.points[own]])
    face_n = np.cross(points[belt[:, 1]] - points[belt[:, 0]], points[belt[:, 2]] - points[belt[:, 0]])
    belt = belt[np.linalg.norm(face_n, axis=1) > 1e-10]
    if face_n[:, 1].sum() < 0:
        belt = belt[:, ::-1]
    belt = belt[np.abs(points[belt][:, :, 0]).max(1) < WIDE]
    # one set of normals over the head's rows, the belt and the skin beside it
    number = np.concatenate([ring, len(one) + hole])
    whole_p, whole_t = np.concatenate([out, skin]), np.concatenate([net, number[belt], skin_net + len(one)])
    fresh = placed(whole_p, whole_t)
    blend = np.where(low_rows, 1, 0)[here][:, None]
    n = n * (1 - blend) + fresh[here] * blend
    n = rounded(out[here], n, axis)
    n_ring = np.zeros((len(one), 3))
    n_ring[here] = n
    uv = glb.array(body.at['TEXCOORD_0']).astype(float)[own]
    calm = np.repeat(uv[[int(np.argmin(np.abs(body.points[own][:, 0]) + 9 * (body.points[own][:, 2] > axis[2])))]], size, 0)
    return {'head': (out[here], n, carry[here]), 'low': low_rows[here],
            'body': (points, np.concatenate([n_ring[ring], fresh[len(one) + hole]]), np.concatenate([carry[ring], body_w[own]]), np.concatenate([calm, uv]), belt),
            'loop': [np.flatnonzero(there == k) for k in hole], 'normal': fresh[len(one) + hole]}




def smooth(ring, rounds=3):
    """A loop evened round: the edge of the donor's cut runs along the net in teeth."""
    for _ in range(rounds):
        ring = .25 * np.roll(ring, 1, 0) + .5 * ring + .25 * np.roll(ring, -1, 0)
    return ring
