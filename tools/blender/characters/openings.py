"""What lies behind the lids and the lips (ADR-0132 E3b): the eyeballs, the walls of the sockets, the mouth and the teeth.

The walls start on the skin's own edge points, move with them and are one mesh with it, so a face turned away shows no sky through the corner of
an eye or of an open mouth: a loose plate behind the lips did.
"""
import numpy as np

from face import LID, LIP, SHAPES, VOWELS
from headmesh import Piece, grid, unit

BALL = 1.36, .80  # half the width and height of the eyeball's shell; wider it would come through the temple's skin
# The socket's wall: how much of the lid's outline it keeps where it meets the eyeball, and how deep under its surface.
WALL, SUNK = .88, .05
# The mouth's rings behind the lips: (cm back, share of the width, share of the opening, cm added above and below)
MOUTH = ((.45, 1.05, 1., .10), (1.7, .98, 1., .30), (3.0, .72, .8, .25))
TEETH = .27  # cm behind the upper lip
COVERED = 'u', 'o'  # vowels whose round lips cover the teeth
UP = .5  # cm: how far the teeth go up behind the lip then


def _strip(name, a, b, uv, inward, morphs_a, morphs_b, closed=True):
    """A band between two loops of points in one flat colour, a wall seen from inside: its normals look ahead and
    by `inward` (a row a point of a loop) into it. Seen edge on or from behind it would glow in the engine's rim light."""
    n, p = len(a), np.concatenate([a, b])
    piece = Piece(name, 'skora', p, grid(2, n, closed), uv, unit(np.tile(inward, (2, 1)) + [0, 0, 1]))
    for k in morphs_a:
        piece.morphs[k] = np.concatenate([morphs_a[k], morphs_b[k]])
    return piece


# --- the eyes
def ball_z(o, x, y):
    """The eyeball's surface at (x, y) from its middle."""
    return o['srodek_z'] + np.sqrt(np.maximum(o['promien'] ** 2 - x ** 2 - y ** 2, .05))


def eyes(face, skin):
    """Two shells behind the lids, drawn back in a blink, or the sparse lid would cut them; a wall from every lid to each."""
    o, out = face.g['oko']['galka'], []
    back = np.array([0, 0, o['cofniecie_przy_mrugnieciu_cm']])
    x, y = (v.ravel() for v in np.meshgrid(np.linspace(-BALL[0], BALL[0], 9), np.linspace(-BALL[1], BALL[1], 6)))
    for sg in (-1, 1):
        middle = np.array([sg * face.ex, face.ey, 0])
        p = np.stack([x, y, ball_z(o, x, y)], 1) + middle
        # normals flatter than the ball's: its far side glowed in the rim light
        ball = Piece('oko', 'detal', p, grid(6, 9), face.atlas.eye(x, y), unit((p - middle - [0, 0, o['srodek_z']]) * [.35, .35, 1]))
        ball.morphs['blink'] = p - back
        ring = face.eyes[sg][0]
        loop = np.concatenate([ring[:LID], ring[LID:][::-1]])

        def wall(edge, back):
            q = (edge - middle) * [WALL, WALL, 1]
            return middle + np.stack([q[:, 0], q[:, 1], np.minimum(ball_z(o, q[:, 0], q[:, 1]) - SUNK - back[2], q[:, 2] + .05)], 1)
        edge, shut = skin.p[loop], skin.morphs['blink'][loop]
        socket = _strip('oczodol', edge, wall(edge, 0 * back), face.atlas.inner('bialko'), .2 * unit((middle - edge) * [1, 1, 0]), {'blink': shut}, {'blink': wall(shut, back)})
        socket.face_out(to=middle + [0, 0, 30])
        out += [ball, socket]
    return out


# --- the mouth
def mouth_loop(face):
    """The skin's points round the opening: the upper lip from his left to his right, the lower one back."""
    upper, lower = face.lips
    return np.concatenate([upper, lower[1:-1][::-1]])


def mouth_rings(edge):
    """The lips' edge and the rings of the closed bag behind it, wider than the opening from the first one on."""
    n = len(edge)
    middle = (edge + edge[(n - np.arange(n)) % n]) / 2  # of a point and the one on the other lip
    side = np.where(np.arange(n) < LIP, 1., -1.)
    side[[0, LIP - 1]] = 0
    out = [edge]
    for back, wide, tall, more in MOUTH:
        ring = middle + (edge - middle) * tall + side[:, None] * [0, more, 0] - [0, 0, back]
        ring[:, 0] = middle[:, 0].mean() + (ring[:, 0] - middle[:, 0].mean()) * wide
        out.append(ring)
    return out


def mouth(face, skin):
    """The lips' inner side, the dark bag with the tongue's red on its floor, and the upper teeth in an arch."""
    loop, flat = mouth_loop(face), face.atlas.inner
    rest = mouth_rings(skin.p[loop])
    side = np.where(np.arange(len(loop)) < LIP, -1., 1.)  # at rest the opening is a slit, so in is up or down
    side[[0, LIP - 1]] = 0
    inward = np.column_stack([-.4 * rest[0][:, 0] / face.mw, side, 0 * side])
    moved = {k: mouth_rings(skin.morphs[k][loop]) for k in VOWELS}
    ring = lambda i, at=slice(None): (rest[i][at], {k: r[i][at] for k, r in moved.items()})

    def band(name, i, j, colour, at=slice(None), closed=True):
        (a, ma), (b, mb) = ring(i, at), ring(j, at)
        return seen(_strip(name, a, b, flat(colour), inward[at], ma, mb, closed), (moved['a'][i] + moved['a'][j]).mean(0) / 2)

    def seen(piece, middle):
        """Turned to the inside of the open mouth: a side seen from behind has its normals turned round and glows."""
        piece.face_out(piece.morphs['a'], middle)
        return piece
    low = np.concatenate([np.arange(LIP - 1, len(loop)), [0]])
    out = [band('jama', 0, 1, 'warga'), band('jama', 1, 2, 'jama', slice(0, LIP), False), band('jama', 1, 2, 'jezyk', low, False), band('jama', 2, 3, 'jama')]
    end = lambda r: np.concatenate([r, r.mean(0, keepdims=True)])
    n = len(loop)
    cap = Piece('jama', 'skora', end(rest[3]), [[i, (i + 1) % n, n] for i in range(n)], flat('jama'), np.tile([0., 0., 1.], (n + 1, 1)))
    cap.morphs = {k: end(r[3]) for k, r in moved.items()}
    seen(cap, moved['a'][2].mean(0))
    return out + [cap, teeth(face, skin)]


def teeth(face, skin):
    upper = face.lips[0][1:-1]

    def arch(q):
        c = q[:, 0] / face.mw
        at = np.stack([q[:, 0] * .74, q[:, 1], q[:, 2] - TEETH - .6 * c ** 2], 1)
        return np.concatenate([at + np.stack([0 * c, .14 - .14 * c ** 2, 0 * c], 1), at - np.stack([0 * c, .36 - .30 * c ** 2, 0 * c], 1)])
    n = len(upper)
    piece = Piece('zeby', 'detal', arch(skin.p[upper]), grid(2, n), face.atlas.flat('zeby'), np.tile([0., 0., 1.], (2 * n, 1)))
    piece.morphs = {k: arch(skin.morphs[k][upper]) + [0, UP * (k in COVERED), 0] for k in SHAPES[1:]}
    return piece
