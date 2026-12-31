"""The bob of the drawing's sheet 2 (ADR-0132 E8s): the shell of `bob` painted, hung on the head and the hair's chains, and put in place of the old hair.

Angles run round the head from the middle of the face (0) over her left side (90) to the nape (180); every number is metres or degrees at rest.
"""
import numpy as np

from model import Part, normals, unit  # noqa: I001  (finds `sheets`)
import bob
import legs
import sheets
from bob import MID, noise, smooth
from sheets import flat, lay

SIZE = 1024
BASE, DARK, DEEP, SHINE, SHINE_LOW = '#293045', '#1b2131', '#131824', '#4e627a', '#36435c'
BEHIND_TONE = .84  # behind, where the game's sun mostly falls, the same hair is painted darker


# Where the light lies on the crown, one broken band at one height: the middle and half the width of each smear, degrees.
BAND = 1.5400
SMEARS = ((-64, 13), (-31, 11), (2, 11), (31, 7), (64, 13), (99, 11), (133, 11), (180, 9), (227, 11), (261, 11))
STREAKS = ((-47, 14, .5), (-44, 9, .4), (-16, 13, .3), (-13, 8, .3), (17, 11, -.3), (21, 14, -.3), (41, 9, -.4), (81, 13, -.5), (84, 9, -.4), (115, 11, -.5), (148, 16, -.6), (154, 12, -.4), (163, 7, -.2), (167, 9, -.2),
           (193, 9, .2), (197, 7, .2), (206, 12, .4), (212, 16, .5), (245, 12, .5), (276, 9, .4), (279, 13, .5))  # single hairs between them: degrees, millimetres long, lean

# Arcs at the parting, seen from above: (x, z) of three places each, metres.
PARTING = (((.002, .040), (.004, .012), (.013, -.012)), ((-.002, .040), (-.005, .010), (-.016, -.008)), ((.006, .034), (.016, .012), (.032, .006)),
           ((-.006, .036), (-.019, .018), (-.036, .016)), ((.004, .050), (.018, .040), (.030, .042)), ((-.004, .052), (-.016, .046), (-.030, .052)),
           ((.003, -.022), (.016, -.030), (.034, -.026)), ((-.004, -.026), (-.018, -.036), (-.036, -.036)), ((.002, -.034), (.010, -.046), (.024, -.050)))


def places(p, s, t):
    """The place on the head under every texel of a net's picture."""
    d = np.linalg.norm(np.diff(p, axis=1), axis=2).mean(0)
    e = np.linalg.norm(np.diff(p, axis=0), axis=2).mean(1)
    at = []
    for v, k in ((e, t), (d, s)):
        share = np.concatenate([[0], np.cumsum(v)]) / v.sum()
        at.append(np.interp(k, share, np.arange(len(share))))
    (r, c), size = at, p.shape
    i, j = np.minimum(r.astype(int), size[0] - 2), np.minimum(c.astype(int), size[1] - 2)
    r, c = (r - i)[..., None], (c - j)[..., None]
    return (p[i, j] * (1 - c) + p[i, j + 1] * c) * (1 - r) + (p[i + 1, j] * (1 - c) + p[i + 1, j + 1] * c) * r


def wave(v, seed):
    """Uneven teeth, 0 to 1, one for every whole step of `v`."""
    k = np.floor(v)
    top = .25 + .5 * noise(k, seed)
    f = v - k
    return np.where(f < top, f / top, (1 - f) / (1 - top)) * (.45 + .55 * noise(k, seed + 1))


def lit(im, q):
    """The light on the crown as one broken band of narrow smears with ragged ends, and the short arcs at the parting."""
    x, z = q[..., 0] - MID[0], q[..., 2] - MID[2]
    angle, y = np.degrees(np.arctan2(-x, -z)), q[..., 1]
    for k, (middle, half) in enumerate(SMEARS):
        off = (angle - middle + 180) % 360 - 180
        lean = (y - BAND) * 90 * (1 if k % 2 else -1)  # the hairs in its ends lean with the hair
        u = off / half
        far = np.abs(u)
        ragged = ((far - .35) / .65).clip(0, 1)
        comb = wave((off + lean) / 2.6 + 50, k + 40)
        high = BAND + .0010 + .0110 * far ** 1.8 - .0100 * ragged * comb + .0020 * np.sin(k * 2.1)
        low = BAND - .0075 - .0110 * far ** 2 * wave((off + lean) / 4.1 + 50, k + 60) + .0065 * (1 - far).clip(0) * np.sin(k * 1.3 + 1) + .0020 * np.sin(k * 2.1)
        lay(im, (far < 1) & (y < high + .0014) & (y > low - .0016), SHINE_LOW)
        lay(im, (far < .95) & (y < high) & (y > low), SHINE)
    for middle, long, lean in STREAKS:
        v = (y - BAND + .001) / (long * .0008)
        off = (angle - middle + v * lean + 180) % 360 - 180
        lay(im, np.abs(off) < .95 * (1 - v ** 2).clip(0), SHINE)
    top = y > 1.565
    for k, points in enumerate(PARTING):
        (ax, az), (bx, bz), (cx, cz) = points
        v = np.linspace(0, 1, 9)
        px, pz = ((1 - v) ** 2 * m + 2 * v * (1 - v) * (2 * n - (m + o) / 2) + v ** 2 * o for m, n, o in ((ax, bx, cx), (az, bz, cz)))
        for i in range(8):
            wide = .0034 * np.sin(np.pi * (.12 + .80 * (i + .5) / 8))
            lay(im, top & sheets.line(x, z, ((px[i], pz[i]), (px[i + 1], pz[i + 1])), wide), DEEP)
    return im


def line(im, across, y, at, low, high, wide, colour):
    """A drawn line between two strands: `wide` at the height `low`, nothing at `high`."""
    k = ((high - y) / (high - low)).clip(0, 1)
    return lay(im, (np.abs(across - at) < wide / 2 * k ** 1.3) & (y < high), colour)


def springs(figure):
    """The hair's chains: [(angle, [joint numbers], [heights])]."""
    out_ = []
    for g in figure.tree['extensions']['VRM']['secondaryAnimation']['boneGroups']:
        for i in g['bones']:
            if not figure.names[i].startswith('HairJoint'):
                continue
            chain = [i]
            while figure.tree['nodes'][chain[-1]].get('children'):
                chain.append(figure.tree['nodes'][chain[-1]]['children'][0])
            chain = [c for c in chain if c in figure.joints][:3]
            x, _, z = figure.at[chain[0]] - MID
            out_.append((np.degrees(np.arctan2(-x, -z)), [figure.joints.index(c) for c in chain], [figure.at[c][1] for c in chain]))
    return out_



def weights(turn, level, chains, joints, head):
    """The head holds the crown, the brow and the ears' surroundings; lower down each place goes with the two chains next to it."""
    full = np.zeros((len(turn), joints))
    order = sorted(chains, key=lambda c: c[0] % 360)
    at = np.array([c[0] % 360 for c in order])
    k = np.searchsorted(at, turn % 360) % len(at)
    before = (k - 1) % len(at)
    share = ((turn - at[before]) % 360) / np.maximum((at[k] - at[before]) % 360, 1e-6)
    for which, much in ((before, 1 - share), (k, share)):
        for c, (_, bones, heights) in enumerate(order):
            on = which == c
            left = much * on
            for bone, high in reversed(list(zip(bones, heights))):
                down = np.clip((high + .012 - level) / .034, 0, 1)
                full[:, bone] += left * down
                left = left * (1 - down)
            full[:, head] += left
    much = 1 - (1 - SWAY) * (1 - smooth(np.abs((turn + 180) % 360 - 180), 28, 40)) * smooth(level, 1.42, 1.45)
    full *= much[:, None]
    full[:, head] += 1 - much
    return legs.four(full)


SWAY = .05  # how much of the chains' swing the fringe takes: it lies on the brow
LOCK = 76  # the angle of the curtain's back edge


def painted(shell):
    """What the shell asks for the colour at every texel of its map."""
    def colours(a, b, s, t):
        angle, level = bob.off_map((np.stack([s, t], -1) - .5) * 2 * bob.REACH)
        q = bob.lift(angle, level)
        side, y = np.abs(angle), level
        behind = side > LOCK
        im = flat(a, BASE) * np.where(behind, BEHIND_TONE, 1)[..., None]
        turn = angle % 360
        # The low shade: strands' points of it reach up into the light hair.
        foot = np.interp(side, HEM, [bob.low(v) for v in HEM])
        lay(im, behind & (y < foot + .012 + .012 * wave(turn / 23, 35) + .034 * wave(turn / 8.6, 31) ** 3), DARK)
        lay(im, (side > 41) & ~behind & (y < 1.362 + .026 * wave(turn / 9 + 50, 57)), DARK)
        for k, at in enumerate((104, 129, 158, 191, 224, 252)):
            line(im, turn, y, at, 1.385, 1.482 + .020 * noise(k, 33), 7.5, DARK)
            line(im, turn, y, at, 1.380, 1.462 + .014 * noise(k, 33), 4.4, DEEP)
        for sign in (-1, 1):
            line(im, sign * angle, y, 57.5, 1.350, 1.450, 3.0, DARK)
            line(im, sign * angle, y, 68, 1.360, 1.440, 3.4, DARK)
            # The curtain's own edges: it lies over the hair behind it, and over the fringe.
            at = np.interp(y, [1.38, 1.42, 1.48, 1.56], [82, 80, LOCK, LOCK + 9])
            lay(im, (np.abs(sign * angle - at) < np.interp(y, [1.385, 1.415, 1.475, 1.50, 1.565], [1.3, 1.1, .8, .8, .0])) & (y < 1.565), DEEP)
            line(im, sign * angle, y, 40.8, 1.475, 1.535, 1.6, DEEP)
        for k, (mm, high) in enumerate(bob.SLITS[1:-1]):
            line(im, np.where(side < 41, q[..., 0] * -1000, 999), y, mm, high - .004, high + .016 + .020 * noise(k, 55), 2.6, DEEP)
        lay(im, (side < 40) & (y < 1.4690 + .004 * wave(angle / 11 + 50, 56)), DARK)
        lay(im, y < 1.3265, DEEP)
        return lit(im, np.stack([q[..., 0], np.where(y > 1.5, q[..., 1], 0), q[..., 2]], -1))
    return colours


def flick(sign):
    """The one strand on each side that leaves the outline: root in the shell at the height of the eye, point off it at the nose's."""
    v, u = np.array([0, .25, .5, .72, .9, 1]), np.array([-1, 0, 1.])
    level = np.repeat((1.4740 - .0400 * v)[:, None], 3, 1)
    turn = 104 + 3 * v[:, None] ** 2 + 6.5 * np.interp(v, [0, .25, .5, .72, .9, 1], [1, .92, .70, .44, .18, .0])[:, None] * u
    p, n = bob.lift(sign * turn, level), bob.way(sign * turn, level)
    off = np.interp(v, [0, .25, .5, .72, .9, 1], [-.0020, .0006, .0034, .0080, .0134, .0165])[:, None]
    front = p + n * (off + .0014 * (1 - np.abs(u)) * np.interp(v, [0, .2, .9, 1], [0, 1, .7, 0])[:, None])[..., None]
    back = p + n * (off - .0040 * (1 - np.abs(u)) * np.interp(v, [0, .9, 1], [1, .6, 0])[:, None])[..., None]
    return front, back, n


def grown(figure, held=()):
    """Puts the new hair in place of the old; returns its part. `held`: sheets fixed in the hair (sensors, clip): a helmet takes them off with it."""
    chains, head = springs(figure), figure.bone('C_Head')
    shell = bob.Shell(None, .78)
    shell.paint = painted(shell)
    shown, normal = [shell], [np.where(shell.out[:, None], turned(shell), shell.lit)]
    for sign in (-1, 1):
        front, back, n = flick(sign)
        shown += [sheets.Sheet(front, lambda a, b, s, t: lay(flat(a, BASE) * BEHIND_TONE, t > .55 + .25 * wave(s * 3, 73), DARK), 'kosmyk', .30), sheets.Sheet(back, lambda a, b, s, t: flat(a, DEEP), 'kosmyk od środka', .10)]
        normal += [n.reshape(-1, 3), -n.reshape(-1, 3)]
    own = len(shown)
    shown += held
    image, _ = sheets.picture(shown, SIZE)
    points, uv, t, which = sheets.joined(shown, SIZE)
    normal = np.concatenate([*normal, normals(points, t)[which >= own]])
    # Every triangle looks the way its normals do; the shell and the strands are closed bodies and turn whole.
    q = points[t]
    against = (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * normal[t].sum(1)).sum(1) < 0
    for k in range(own):
        on = which[t[:, 0]] == k
        against[on] = np.median(against[on]) > .5
    t[against] = t[against][:, ::-1]
    j, w = np.zeros((len(points), 4), int), np.tile([1., 0, 0, 0], (len(points), 1))
    j[:, 0] = head
    j[which == 0], w[which == 0] = weights(shell.turn, shell.level, chains, len(figure.joints), head)
    for k in range(1, own):
        sign = 1 if k > 2 else -1
        n = (which == k).sum()
        j[which == k], w[which == k] = weights(np.full(n, sign * 104.), np.interp(points[which == k][:, 1], [1.43, 1.475], [1.43, 1.475]), chains, len(figure.joints), head)
    old = figure.part('HAIR')
    figure.parts[old.name] = Part(points, normal, uv, j, w, t, image, old.name, old.mesh, 'OPAQUE', False)
    return figure.parts[old.name]


def turned(shell):
    """The normals it is lit with: the roll behind and what hangs before the ear are not turned to the floor or the side, where the game's rim light lies."""
    side = np.abs(shell.turn)
    n = shell.n + (bob.way(shell.turn, shell.level, False) - shell.n) * smooth(shell.level, 1.44, 1.48)[:, None]
    n[:, 1] = np.where(side > 90, n[:, 1].clip(-.45), n[:, 1])
    ahead = np.interp(side, [EDGE_LIT, 60, 80, 100, 118], [.60, .42, .20, .10, 0]) * np.interp(shell.level, [1.470, 1.540], [1, 0]) * (side > EDGE_LIT - .5)
    n[:, 2] -= ahead
    return unit(n)


EDGE_LIT = 40.
HEM = np.arange(76, 181, 4.)
