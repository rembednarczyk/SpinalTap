"""The drawing on Seki's body (ADR-0132 E14a2): where the user's sheet has a patch of shade, a thin line and a warmer place, as numbers.

Two pictures of one layout: the colour (lines, warm places) and the shade map the sheet shading reads (`occlusionTexture`, channel R:
128 neutral, 80 levels a whole turn of the light, ADR-0142 decision 6). The map says where the shade begins sooner or later, the light of
the game still makes it, so a turned or bent body keeps its drawing. Joints, bones and muscles only.

A place on the sheet is read in one of the frames of `seen`, metres; both halves of the body take the same.
"""
import numpy as np
from scipy.spatial import cKDTree

from shape import soft

NEUTRAL = 128
SHADE = -66          # a drawn patch: in the shade but within some 20 degrees of the light, and short of the deepest shade over more of its round; far from the levels that draw a line (4 to 14)
AWAY = -46           # what is turned away on the sheet: in the shade but where the light falls straight on it
LIT = 13             # what bulges stays lit longer: on the sheet the shade is a strip by the outline
SOFT = .60, .57, .53   # a thin line's colour to the skin's round it: in the game it comes out as the sheet's
DARK = .32, .27, .25
WARM = 1.0, .965, .955  # hardly seen from 5 m
ARM = 1.261          # the height of the arm's middle line, held level
CURVED = 3           # times a line's corners are cut

# Patches of shade: frame, outline.
PATCHES = (
    # under the kneecap, with a horn up each side of it
    ('front', ((.0400, .506), (.0480, .496), (.0530, .480), (.0550, .466), (.0620, .4625), (.0780, .4620), (.0940, .4625), (.1010, .466), (.1030, .480), (.1080, .496), (.1160, .506), (.1180, .486), (.1110, .466), (.1060, .442), (.0980, .422), (.0880, .410), (.0780, .405), (.0680, .410), (.0580, .422), (.0500, .442), (.0450, .466), (.0380, .486))),
    # a hook over the front of the armpit
    ('front', ((.156, 1.196), (.145, 1.218), (.130, 1.226), (.115, 1.214), (.124, 1.213), (.131, 1.205), (.135, 1.170), (.160, 1.150))),
    # the middle of the back
    ('back', ((.0045, 1.200), (.0080, 1.130), (.0085, 1.075), (.0065, 1.028), (.0082, 1.012), (.0070, .985), (.0030, .960), (0, .946), (-.01, .946), (-.01, 1.205))),
    # a tendon on each side behind the knee
    ('back', ((.1040, .514), (.1075, .480), (.1120, .470), (.1085, .448), (.1020, .436), (.1010, .455), (.0985, .466))),
    ('back', ((.0530, .514), (.0505, .480), (.0450, .470), (.0490, .448), (.0555, .436), (.0560, .455), (.0590, .466))),
    # behind the armpit, towards the shoulder blade
    ('back', ((.158, 1.216), (.147, 1.215), (.130, 1.192), (.109, 1.158), (.100, 1.142), (.108, 1.138), (.135, 1.136), (.150, 1.160))),
    # behind the shoulder's muscle, seen from the side
    ('over', ((.130, .014), (.160, .018), (.192, .014), (.238, -.004), (.220, .014), (.192, .028), (.160, .035), (.130, .030))),
    # the bend of the elbow: a stroke along the arm and one across it to the shade under it
    ('arm', ((.340, .012), (.352, .009), (.358, -.006), (.352, -.024), (.372, -.024), (.370, -.004), (.366, .012))),
    # the elbow from behind: a bowl under the bone
    ('armback', ((.340, .016), (.352, .013), (.363, .003), (.362, -.012), (.352, -.022), (.374, -.022), (.381, -.008), (.380, .006), (.368, .017))),
)
# Lines: frame, points, width, colour.
LINES = (
    ('front', ((.012, 1.279), (.036, 1.284), (.070, 1.287), (.098, 1.294), (.124, 1.295)), .0025, SOFT),       # collarbone
    ('front', ((.106, 1.066), (.094, 1.046), (.083, 1.030), (.071, 1.019)), .0025, SOFT),   # the last rib
    ('front', ((.048, 1.044), (.058, 1.030), (.066, 1.018)), .0022, SOFT),
    ('flank', ((-.041, 1.076), (-.056, 1.070), (-.073, 1.067)), .0022, SOFT),  # the ribs from the side
    ('middle', ((0, 1.082), (0, 1.050), (0, 1.008)), .0022, SOFT),           # the middle of the belly
    ('middle', ((0, .986), (0, .970), (0, .955), (0, .938)), .0044, SOFT),   # navel
    ('middle', ((0, .966), (0, .955), (0, .946)), .0036, DARK),
    ('front', ((.0520, .455), (.0560, .438), (.0630, .420)), .0025, DARK),   # kneecap, its lower corners
    ('front', ((.1040, .455), (.1000, .438), (.0930, .420)), .0025, DARK),
    ('back', ((.0045, 1.080), (.0052, 1.045), (.0068, 1.012)), .0024, SOFT),  # along the spine
    ('middleback', ((0, 1.130), (0, 1.060), (0, .960)), .0025, SOFT),
    ('back', ((.062, .462), (.078, .4645), (.094, .462)), .0022, SOFT),      # fold behind the knee
    ('back', ((.1055, .500), (.1075, .476), (.1040, .446)), .0022, SOFT),
    ('back', ((.0515, .500), (.0495, .476), (.0530, .446)), .0022, SOFT),
    ('back', ((.046, .946), (.054, .932), (.058, .925)), .0024, SOFT),       # over the belt, by the spine
    ('back', ((.122, .940), (.110, .950), (.092, .955)), .0024, SOFT),
    ('back', ((.142, 1.190), (.135, 1.170), (.131, 1.148)), .0025, DARK),    # behind the armpit
    ('front', ((.146, 1.205), (.139, 1.190), (.134, 1.170)), .0025, DARK),   # before it
    ('heel', ((.088, .118), (.0845, .095), (.0860, .068)), .0024, SOFT),     # the heel's tendon
    ('heel', ((.0560, .112), (.0585, .092), (.0560, .070)), .0024, SOFT),
    ('side', ((.040, .112), (.038, .090), (.028, .068), (.020, .072), (.014, .080)), .0025, DARK),  # ankle
    ('armback', ((.338, .018), (.348, .014), (.356, .008)), .0024, SOFT),    # elbow
    ('armback', ((.356, -.019), (.366, -.0225), (.376, -.0235)), .0025, DARK),
    ('over', ((.342, .004), (.356, .010), (.374, .018)), .0025, SOFT),       # the elbow's bone from the side
    *(('toes', ((a, -.1165), (b, -.106), (c, -.0935)), .0022, DARK) for a, b, c in ((.0604, .0606, .0612), (.0732, .0727, .0722), (.0840, .0829, .0815), (.0943, .0928, .0908))),
    *(('over', ((.620, a), (.630, b), (.648, c)), .0016, SOFT) for a, b, c in ((-.0270, -.0280, -.0305), (-.0102, -.0103, -.0112), (.0062, .0066, .0068))),  # between the knuckles
    ('arm', ((.548, -.016), (.558, -.013), (.566, -.005)), .0024, DARK),     # wrist, over the thumb
)
NAILS = (320, 382), 808   # of 1024 pixels of the skin's layout: where the nails' own islands lie, on both sides, and from which row down
NAIL_RIM = .0011
FINGERS = .628, .66, .70  # along the arm: the fingers part, are apart, end
# The middle lines of the first and the last finger (along, across): outside them no other finger shades one.
FIRST, LAST = ((.624, -.0365), (.659, -.042), (.681, -.0444), (.710, -.047)), ((.623, .0152), (.657, .0151), (.676, .0161), (.700, .0175))
# Warmer places: frame, middle, half the size along and across.
WARMER = (
    *(('over', (.624, z), (.0065, .0055)) for z in (-.0365, -.0186, -.0018, .0145)),  # knuckles
    *(('toes', (x, -.116), (.0052, .0060)) for x in (.0670, .0785, .0890, .0985)),
    ('toes', (.0535, -.114), (.0068, .0085)),
    ('heel', (.0720, .040), (.022, .016)),
    ('front', (.078, .482), (.027, .022)),     # knee
    ('armback', (.356, .000), (.024, .020)),   # elbow
    ('over', (.165, .004), (.030, .022)),      # shoulder
)


# What is always turned away: (along, across, from, to, 1 over the edge and -1 under it): the edge, metres.
STRIPS = {
    ('x', 'y', .150, .566, -1): ((.150, 1.214), (.200, 1.236), (.260, 1.244), (.310, 1.248), (.345, 1.247), (.365, 1.244), (.400, 1.246), (.440, 1.247), (.480, 1.249), (.520, 1.2515), (.566, 1.240)),
    ('y', 'x', .130, .770, -1): ((.130, .038), (.190, .0485), (.240, .0475), (.290, .0450), (.340, .0445), (.390, .0430), (.440, .0395), (.490, .0395), (.540, .0380), (.590, .0355), (.640, .0340), (.690, .0305), (.735, .0235), (.770, .006)),
    ('y', 'x', .900, 1.095, 1): ((.900, .1500), (.930, .1335), (.960, .1195), (.990, .1075), (1.020, .1030), (1.050, .1030), (1.080, .1050), (1.095, .1070)),
}


def turned(p, n):
    """Places and normals with the left half's on the right's."""
    side = np.where(p[:, 0] < 0, -1., 1.)[:, None] * [1, 0, 0] + [0, 1, 1]
    return p * side, n * side


def seen(p, n):
    """{frame: (to the side, up, which places it sees)}; the arm's are along it from the body's middle and across it."""
    q, m = turned(p, n)
    x, y, z = q.T
    arm = (x > .150) & (y > 1.15) & (x < .60)
    over = y - ARM
    front, back = m[:, 2] < .25, m[:, 2] > -.25
    return {'front': (x, y, front & (x < .175)), 'back': (x, y, back & (x < .175)),
            'middle': (p[:, 0], y, front & (x < .03)), 'middleback': (p[:, 0], y, back & (x < .03)),
            'side': (z, y, (m[:, 0] > .1) & (y < .8)), 'flank': (z, y, (m[:, 0] > .3) & (y > .9) & (x < .15)), 'toes': (x, z, (m[:, 1] > -.1) & (y < .07)), 'heel': (x, y, (m[:, 2] > .35) & (y < .2)), 'arm': (x, over, front & arm), 'armback': (x, over, back & arm), 'over': (x, z, (m[:, 1] > .1) & (x > .13) & (y > 1.15))}


def bent(points):
    q = np.array(points, float)
    for _ in range(CURVED):
        a, b = q[:-1], q[1:]
        q = np.concatenate([q[:1], np.stack([a * .75 + b * .25, a * .25 + b * .75], 1).reshape(-1, 2)[1:-1], q[-1:]])
    return q


def beside(u, v, points):
    """(distance from the line, the share of its length there)."""
    a, d = points[:-1], np.diff(points, axis=0)
    long = np.hypot(*d.T)
    far, at = np.full(len(u), np.inf), np.zeros(len(u))
    for (ax, ay), (dx, dy), size, before in zip(a, d, long, np.cumsum(long) - long):
        k = (((u - ax) * dx + (v - ay) * dy) / size ** 2).clip(0, 1)
        r = np.hypot(u - ax - k * dx, v - ay - k * dy)
        near = r < far
        far, at = np.where(near, r, far), np.where(near, before + k * size, at)
    return far, at / long.sum()


def within(u, v, points):
    """The distance from a closed outline, positive inside."""
    q = bent([*points, points[0]])
    far, _ = beside(u, v, q)
    a, b = q[:-1], q[1:]
    inside = np.zeros(len(u), bool)
    for (ax, ay), (bx, by) in zip(a, b):
        if ay != by:
            inside ^= ((ay > v) != (by > v)) & (u < ax + (v - ay) / (by - ay) * (bx - ax))
    return np.where(inside, far, -far)


def near(u, v, which, points, by):
    """Of the places a frame sees, those in the box of the points."""
    q = np.array(points)
    low, high = q.min(0) - by, q.max(0) + by
    return np.flatnonzero(which & (u > low[0]) & (u < high[0]) & (v > low[1]) & (v < high[1]))


def strips(p):
    """Shade on what the sheet always has turned away: under the arm, inside the leg, the sides of the waist. Metres about its edge, positive in it."""
    x, y = np.abs(p[:, 0]), p[:, 1]
    rows = [np.full(len(p), -1.)]
    for (along, across, low, high, side), table in STRIPS.items():
        u, v = (x, y) if along == 'x' else (y, x)
        rows.append(np.where((u > low) & (u < high) & ((y > 1.15) == (along == 'x')) & (x < .60), side * (v - np.interp(u, *np.transpose(table))), -1))
    return np.max(rows, axis=0)


def nails(p, t, uv):
    """Points along the rims of the nails, which are islands of their own in the skin's layout."""
    c = (uv[t] % 1).mean(1) * 1024
    (low, high), row = NAILS
    own = t[(np.minimum(c[:, 0], 1024 - c[:, 0]) > low) & (np.minimum(c[:, 0], 1024 - c[:, 0]) < high) & (c[:, 1] > row)]
    _, at = np.unique(np.round(p / 1e-5).astype(int), axis=0, return_inverse=True)
    e = np.concatenate([own[:, [0, 1]], own[:, [1, 2]], own[:, [2, 0]]])
    _, first, many = np.unique(np.sort(at.ravel()[e], 1), axis=0, return_index=True, return_counts=True)
    a, b = p[e[first[many == 1]]].transpose(1, 0, 2)
    return np.concatenate([a + (b - a) * k for k in np.arange(0, 1, .2)])


def between_fingers(p, n):
    """1 on a finger's side that looks at another finger."""
    q, m = turned(p, n)
    x, y, z = q.T
    out = (z < np.interp(x, *np.transpose(FIRST))) | (z > np.interp(x, *np.transpose(LAST)))
    return soft(np.abs(m[:, 2]) - .9 * m[:, 1].clip(0), .46, .52) * soft(x, FINGERS[0], FINGERS[0] + .006) * ~out * (y > 1.15)


def levels(p, n, texel):
    """The shade map's level at every place; `texel`: metres between two."""
    q, m = turned(p, n)
    frames, dark = seen(p, n), np.zeros(len(p))
    for frame, points in PATCHES:
        u, v, which = frames[frame]
        k = near(u, v, which, points, .01)
        dark[k] = np.maximum(dark[k], (within(u[k], v[k], points) / texel + .5).clip(0, 1))
    away = np.maximum((strips(p) / texel + .5).clip(0, 1), between_fingers(p, n))
    out = NEUTRAL + LIT * (1 - away) + AWAY * away
    return out + (NEUTRAL + SHADE - out) * dark


def colours(p, n, texel, rims=None):
    """What the skin's colour is multiplied by at every place; `rims`: from `nails`."""
    frames, out = seen(p, n), np.ones((len(p), 3))
    for frame, (a, b), (wide, high) in WARMER:
        u, v, which = frames[frame]
        r = np.hypot((u - a) / wide, (v - b) / high)
        out[which] *= 1 - ((1 - r[which]) * min(wide, high) / texel + .5).clip(0, 1)[:, None] * (1 - np.array(WARM))
    for frame, points, wide, colour in LINES:
        u, v, which = frames[frame]
        k = near(u, v, which, points, .01)
        far, at = beside(u[k], v[k], bent(points))
        half = wide / 2 * np.minimum(1, np.minimum(at, 1 - at).clip(0) * 4) ** .7  # drawn with a pen: both ends thin
        ink = ((half - far) / texel + .5).clip(0, 1) * (half > 0)
        out[k] = np.minimum(out[k], 1 - ink[:, None] * (1 - np.array(colour)))
    if rims is not None:
        far = cKDTree(rims).query(p, distance_upper_bound=.004)[0]
        out = np.minimum(out, 1 - ((NAIL_RIM / 2 - far) / texel + .5).clip(0, 1)[:, None] * (1 - np.array(SOFT)))
    return out
