"""The bob of the drawing's sheet 2 (ADR-0132 E8s): the shell of `bob` painted, hung on the head and the hair's chains, and put in place of the old hair.

Angles run round the head from the middle of the face (0) over her left side (90) to the nape (180); every number is metres or degrees at rest.
"""
import numpy as np
from PIL import ImageDraw
from scipy.spatial import cKDTree

from model import Part, normals, unit  # noqa: I001  (finds `sheets`)
import bob
import facework
import kneepads
import legs
import over
import sheets
from bob import MID, noise, smooth
from sheets import flat, lay

SIZE = 1024
BASE, DARK, DEEP, INNER, SHINE, SHINE_LOW = '#293045', '#1b2131', '#131824', '#0f131d', '#4e627a', '#36435c'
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


# The hair's chains: the angle from the face, the heights of their joints, (stiffness, drag) of the hinge and of the joint under it, radius of what they hit things with.
# Behind, the last ten centimetres are one mass that swings from a hinge in the middle of the head; by the ears and before them it gives less.
CHAINS = {54: ((1.425, 1.390, 1.345), (1.05, .26), (2.0, .36), .016), 92: ((1.408, 1.385, 1.350), (.78, .24), (1.6, .32), .010), 122: ((1.466, 1.405, 1.376), (1.05, .45), (4.2, .45), .012),
          152: ((1.478, 1.405, 1.384), (1.20, .45), (4.5, .45), .012), 180: ((1.478, 1.405, 1.384), (.80, .45), (3.1, .45), .012)}
HANGS = .006  # how deep under the shell the joints lie
# Behind they lie deep in the head, before the nape: a mass that turns about such a hinge goes up as it goes back, and bares the neck. How far from the middle.
DEEP_IN = {122: (.020, .062, .074), 152: (.017, .065, .079), 180: (.017, .065, .079)}
# How far each of them may turn from rest, the hinge and the joint under it (degrees): back at a run, the middle further than its sides, so that the lower edge is an arc; and in to the nape when she stops.
BACK, IN = {122: (27, 32), 152: (21, 25), 180: (24.5, 26)}, (5, 13)
# There each comes to lie on a ball that rides with the head; before the nape two more stand beside the one, each so far off the middle: round one alone the mass slid off to the ear.
BALL, GROOVE = .300, .130
GIVES = dict.fromkeys(BACK, ((.072, .058), (.054, .023)))  # and over how much above each hinge and under it the hair gives way to it


def stops(at, turns):
    """Where the two lower joints of a chain come to lie when its arms have turned back by `turns` degrees: how far from rest (up, back)."""
    out_, gone = [], np.zeros(2)
    for k, turn in enumerate(np.radians(turns)):
        up, back = at[k + 1][1] - at[k][1], at[k + 1][2] - at[k][2]
        gone = gone + [up * np.cos(turn) + back * np.sin(turn) - up, back * np.cos(turn) - up * np.sin(turn) - back]
        out_.append(gone)
    return out_


def chained(figure):
    """Hangs the file's hair chains where the new hair swings, with springs of their own; the ones left over swing no more. Returns [(angle, [joint numbers], [heights])]."""
    motion, nodes, out_ = figure.tree['extensions']['VRM']['secondaryAnimation'], figure.tree['nodes'], []
    old = [g for g in motion['boneGroups'] if any(figure.names[i].startswith('HairJoint') for i in g['bones'])]
    free = [i for g in old for i in g['bones']]
    motion['boneGroups'] = [g for g in motion['boneGroups'] if g not in old]
    for angle in [s * a for a in CHAINS for s in ((1, -1) if a < 180 else (1,))]:
        heights, *springs_, radius = CHAINS[abs(angle)]
        x, z = -np.sin(np.radians(angle)), -np.cos(np.radians(angle))
        root = min(free, key=lambda i: np.hypot(*(figure.at[i][[0, 2]] - MID[[0, 2]] - .12 * np.array([x, z]))))
        free.remove(root)
        chain = [root]
        while nodes[chain[-1]].get('children'):
            chain.append(nodes[chain[-1]]['children'][0])
        at = bob.lift(np.full(3, float(angle)), np.array(heights)) - np.array([x, 0, z]) * HANGS
        if abs(angle) in DEEP_IN:
            at = np.array([[MID[0] + x * far, y, MID[2] + z * far] for far, y in zip(DEEP_IN[abs(angle)], heights)])
        for i, p in zip(chain, [*at, at[2] + (at[2] - at[1]) * .3]):
            figure.at[i] = p
        for k, (i, (stiff, drag)) in enumerate(zip(chain, springs_)):  # the later group takes over from the joint it names
            balls = list(old[0]['colliderGroups'])
            if abs(angle) in BACK:
                where, balls = [], []  # these alone: they hang by the ball of the neck, and it threw them out sideways
                for gone, much in ((stops(at, BACK[abs(angle)]), 1), (stops(at, np.negative(IN)), -1)):
                    spot = lambda c: at[c] + (np.array([0, *gone[c - 1]]) if c else 0)
                    arm = spot(k + 1) - spot(k)  # the ball stands in the way it swings, square to its arm
                    for aside in (0,) if much > 0 else (-GROOVE, GROOVE, 0):
                        off = unit(np.array([0, arm[2], -arm[1]])) * much * np.sqrt((BALL + radius) ** 2 - aside ** 2) + [aside, 0, 0]
                        where.append(spot(k + 1) + off - figure.where('C_Head'))
                balls.append(len(motion['colliderGroups']))
                motion['colliderGroups'].append({'node': figure.joints[figure.bone('C_Head')], 'colliders': [{'offset': dict(zip('xyz', map(float, c * [1, 1, -1]))), 'radius': BALL} for c in where]})
            motion['boneGroups'].append({**old[0], 'comment': 'Hair', 'stiffiness': stiff, 'dragForce': drag, 'hitRadius': radius, 'colliderGroups': balls, 'bones': [i]})
        out_.append((angle, [figure.joints.index(c) for c in chain[:3]], list(heights)))
    return out_


def weights(turn, level, chains, joints, head):
    """The head holds the crown, the fringe and the ears' surroundings; lower down each place goes with the two chains next to it."""
    full = np.zeros((len(turn), joints))
    order = sorted(chains, key=lambda c: c[0] % 360)
    at = np.array([c[0] % 360 for c in order])
    k = np.searchsorted(at, turn % 360) % len(at)
    before, side = (k - 1) % len(at), np.abs((turn + 180) % 360 - 180)
    share = smooth(((turn - at[before]) % 360) / np.maximum((at[k] - at[before]) % 360, 1e-6), .10, .90)  # each chain carries a strand of its own
    ear = smooth(side, 112, 90)  # the corner under the ear goes with the mass behind, and its rise runs out over more than three centimetres
    share = np.where((side > 92) & (side < 122), np.where(turn > 0, 1 - ear, ear), share)
    for which, much in ((before, 1 - share), (k, share)):
        for c, (angle, bones, heights) in enumerate(order):
            on = which == c
            left = much * on
            for k_, (bone, high) in reversed(list(enumerate(zip(bones, heights)))):
                over, below = (*GIVES.get(abs(angle), ()), *[(.014, .022)] * 3)[k_]
                down = smooth(level, high + over, high - below)
                full[:, bone] += left * down
                left = left * (1 - down)
            full[:, head] += left
    much = smooth(side, 28, 40)
    much = much * (1 - smooth(level, 1.385, 1.432) * smooth(side, 80, 92) * (1 - smooth(side, 106, 126)))  # round the ear it stays, or a hole would open behind the ear at a run
    full *= much[:, None]
    full[:, head] += 1 - much
    return legs.four(full)


LOCK = 76  # the angle of the curtain's back edge


# The dark wedges behind, from the edge up: angle, width at the edge (degrees; one is 1.8 mm), length (metres).
WEDGES = (110, 5.2, .046), (124, 7.0, .082), (139, 4.6, .058), (156, 7.6, .088), (175, 5.0, .064), (196, 7.4, .090), (212, 4.6, .054), (229, 7.2, .080), (250, 5.4, .046)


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
        for k, (at, wide, long) in enumerate(WEDGES):
            foot_ = bob.low(min(at, 360 - at))
            lean = turn + (y - foot_) * (60 if at > 180 else -60) * (abs(at - 180) > 9)  # they part a little from the middle
            for much, colour in ((1.25, DARK), (.62, DEEP)):
                line(im, lean, y, at, foot_ - .002, foot_ + long * (.75 + .25 * much), wide * much, colour)
        for sign in (-1, 1):
            line(im, sign * angle, y, 57.5, 1.350, 1.450, 3.0, DARK)
            line(im, sign * angle, y, 68, 1.360, 1.440, 3.4, DARK)
            # The curtain's own edges: it lies over the hair behind it, and over the fringe.
            at = np.interp(y, [1.38, 1.42, 1.48, 1.56], [82, 80, LOCK, LOCK + 9])
            lay(im, (np.abs(sign * angle - at) < np.interp(y, [1.385, 1.415, 1.475, 1.50, 1.565], [1.3, 1.1, .8, .8, .0])) & (y < 1.565), DEEP)
            line(im, sign * angle, y, 40.8, 1.475, 1.535, 1.6, DEEP)
            on = (sign * angle > bob.FRONT_OF_EAR) & (sign * angle < 125) & (y > 1.39) & (y < 1.48)
            rim = np.full(y.shape, 9.)
            rim[on] = bob.off_ear(sign * angle[on], y[on])
            lay(im, (rim > -.0010) & (rim < .0018), DEEP)  # the ear's own line on the hair it lies on
        for k, (mm, high) in enumerate(bob.SLITS[1:-1]):
            line(im, np.where(side < 41, q[..., 0] * -1000, 999), y, mm, high - .004, high + .016 + .020 * noise(k, 55), 2.6, DEEP)
        lay(im, (side < 40) & (y < 1.4690 + .004 * wave(angle / 11 + 50, 56)), DARK)
        lay(im, y < 1.3265, DEEP)
        return lit(im, np.stack([q[..., 0], np.where(y > 1.5, q[..., 1], 0), q[..., 2]], -1))
    return colours


def tucked(figure):
    """The bare head behind the ear and over it stays under the hair, that goes in there under the ear's rim."""
    face = figure.part('Face_00_SKIN')
    ears = np.zeros(len(face.p), bool)
    kind = facework.pieces(face)
    for k in np.unique(kind):
        on = np.unique(face.t[kind == k])
        ears[on] = np.abs(face.p[on, 0]).min() > .06
    for part, free in ((figure.part('Body_00_SKIN'), None), (face, ears)):
        x, z = part.p[:, 0] - MID[0], part.p[:, 2] - MID[2]
        angle, far, y = np.degrees(np.arctan2(-x, -z)), np.hypot(x, z), part.p[:, 1]
        on = (np.abs(angle) > 78) & (np.abs(angle) < 128) & (y > 1.402) & (y < 1.505)
        if free is not None:
            on &= ~free
        hair = bob.lift(angle[on], y[on]) - MID
        k = np.minimum(1, (np.hypot(hair[:, 0], hair[:, 2]) - .0065) / far[on])
        part.p[on, 0], part.p[on, 2] = MID[0] + x[on] * k, MID[2] + z[on] * k


def lit_nape(figure):
    """The nape under the head's overhang looks like the neck below it: the swinging mass bares it at a run, and in the scalp's dark tone, turned to the floor, it was a red band."""
    part = figure.part('Body_00_SKIN')
    x, y, z = (part.p - MID).T * [[1], [0], [1]] + [[0], [1], [0]] * part.p[:, 1]
    turn = np.abs(np.degrees(np.arctan2(-x, -z)))
    much = smooth(turn, 100, 125) * smooth(y, 1.374, 1.392) * (1 - smooth(y, 1.445, 1.470))
    part.n[:] = unit(part.n + (unit(np.c_[x, 0 * x, z]) - part.n) * much[:, None])
    size, at = np.array(part.image.size), part.uv[part.t] % 1
    tone = lambda on: np.median([part.image.getpixel(tuple(map(int, c * size)))[:3] for c in at[on].mean(1)], 0)
    level, behind = y[part.t], (turn[part.t] > 112).all(1)
    neck = tone(behind & (level > 1.380).all(1) & (level < 1.397).all(1))
    draw = ImageDraw.Draw(part.image)
    for c in at[behind & (level > 1.394).all(1) & (level < 1.462).all(1)]:
        if np.ptp(c, 0).max() < .2:
            draw.polygon([tuple(q) for q in c * size], fill=(*map(int, neck), 255), outline=(*map(int, neck), 255), width=5)


def hairline(figure):
    """Under the short hair on the nape its uneven dark edge, painted on the skin over the upper ports: bared at a run the nape has a hairline and does not look shaved."""
    c = over.Canvas(figure.part('Body_00_SKIN'))
    turn, y = np.degrees(np.arctan2(-(c.p[:, 0] - MID[0]), -(c.p[:, 2] - MID[2]))) % 360, c.p[:, 1]
    side = np.abs(turn - 180)
    foot = HAIRLINE + .022 * smooth(side, 24, 58)  # it goes up behind the ears
    c.lay((side < 66) & (y < 1.462) & (y > foot - .0085 * wave(turn / 6.1, 71) - .0030 * wave(turn / 1.9, 73)), sheets.rgb(DEEP))
    c.done()


HAIRLINE = 1.4080


def under(figure):
    """Short dark hair close on the nape: what the swinging mass bares first, so that neither the shell's inside nor the bare head is seen under it."""
    turn, level = np.linspace(119, 241, 19), np.array([1.4760, 1.4570, 1.4420, 1.4310, 1.4240])
    skins = [figure.part('Body_00_SKIN'), figure.part('Face_00_SKIN')]
    p, n = np.zeros((len(level), len(turn), 3)), np.zeros((len(level), len(turn), 3))
    for i, y in enumerate(level):
        for k, a in enumerate(np.radians(turn)):
            w = np.array([-np.sin(a), 0, -np.cos(a)])
            low_ = y + (i == len(level) - 1) * .0070 * (noise(k, 91) - .5)
            far = .2 - min(kneepads.hit(np.array([MID[0], low_, MID[2]]) + w * .2, -w, s.p, s.t) for s in skins)
            p[i, k], n[i, k] = np.array([MID[0], low_, MID[2]]) + w * (far + (.0040, .0040, .0036, .0028, .0008)[i]), w
    return p, n


def grown(figure, held=()):
    """Puts the new hair in place of the old; returns its part. `held`: sheets fixed in the hair (sensors, clip): a helmet takes them off with it."""
    chains, head = chained(figure), figure.bone('C_Head')
    tucked(figure)
    shell = bob.Shell(None, .78)
    shell.paint = painted(shell)
    shown, normal = [shell], [np.where(shell.out[:, None], turned(shell), dull(shell))]
    own = len(shown)
    p, n = under(figure)
    shown.append(sheets.Sheet(p, lambda a, b, s, t: lay(flat(a, DEEP), t < .5, INNER), 'włosy na karku', .12))
    normal.append(n.reshape(-1, 3))
    shown += held
    image, _ = sheets.picture(shown, SIZE)
    points, uv, t, which = sheets.joined(shown, SIZE)
    normal = np.concatenate([*normal, normals(points, t)[which > own]])
    # Every triangle looks the way its normals do; the shell is a closed body and turns whole.
    q = points[t]
    against = (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * normal[t].sum(1)).sum(1) < 0
    for k in range(own + 1):
        on = which[t[:, 0]] == k
        against[on] = np.median(against[on]) > .5
    t[against] = t[against][:, ::-1]
    j, w = np.zeros((len(points), 4), int), np.tile([1., 0, 0, 0], (len(points), 1))
    j[:, 0] = head
    j[which == 0], w[which == 0] = weights(shell.turn, shell.level, chains, len(figure.joints), head)
    skin = figure.part('Body_00_SKIN')  # what lies on the nape goes with the skin under it
    near = cKDTree(skin.p).query(points[which == own])[1]
    j[which == own], w[which == own] = skin.j[near], skin.w[near]
    old = figure.part('HAIR')
    figure.parts[old.name] = Part(points, normal, uv, j, w, t, image, old.name, old.mesh, 'OPAQUE', False)
    return figure.parts[old.name]


def dull(shell):
    """The normals of its inside. From the lock before the ear on they all look back out of the head: bared at a run it is one even dark, without the light the game lays on what turns from the eye."""
    n = unit(shell.lit * [1, 0, 1]) * .45 + [0, -.15, 1]
    return unit(shell.lit + (unit(n) - shell.lit) * smooth(np.abs(shell.turn), 50, 66)[:, None])


def turned(shell):
    """The normals it is lit with: the roll behind and what hangs before the ear are not turned to the floor or the side, where the game's rim light lies."""
    side = np.abs(shell.turn)
    n = shell.n + (bob.way(shell.turn, shell.level, False) - shell.n) * np.maximum(smooth(shell.level, 1.44, 1.48), smooth(side, 62, 66))[:, None]
    n[:, 1] = np.where(side > 90, n[:, 1].clip(-.45), n[:, 1])
    ahead = np.interp(side, [EDGE_LIT, 56, 70], [.60, .36, 0]) * np.interp(shell.level, [1.470, 1.540], [1, 0]) * (side > EDGE_LIT - .5)
    n[:, 2] -= ahead
    # From behind the lock before the ear is seen aslant and whole: a little turned to there it has a thin light on its edge and not all over.
    much = smooth(side, 44, 52) * (1 - smooth(side, 92, 100)) * (1 - smooth(shell.level, 1.50, 1.56))
    n = unit(n)
    return unit(n + (unit(n * [1, .7, 1] + [0, 0, .26]) - n) * much[:, None])


EDGE_LIT = 40.
HEM = np.arange(76, 181, 4.)
