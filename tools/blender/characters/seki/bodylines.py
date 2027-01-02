"""The drawing on Seki's body (ADR-0132 E14a2): where the user's sheet has a patch of shade, a thin line and a warmer place, as numbers.

Two pictures of one layout: the colour (lines, warm places) and the shade map the sheet shading reads (`occlusionTexture`, channel R:
128 neutral, 80 levels a whole turn of the light, ADR-0142 decision 6). The map says where the shade begins sooner or later, the light of
the game still makes it, so a turned or bent body keeps its drawing. Joints, bones and muscles only.

A place on the sheet is read in one of the frames of `seen`, metres; both halves of the body take the same.
"""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

from shape import soft

NEUTRAL = 128
NARROWER = .0005    # the map's patch to the colour's, metres: or a light seam runs between the patch and a shade beside it
DRAWN = 255          # a drawn patch: the map keeps it lit from any side and its colour is the shade's own (`SHADE`), so it has one tone, the one round it in the shade
AWAY = -40           # what is turned away on the sheet, between the fingers: in the shade but where the light falls straight on it
INSIDE = -34         # the same inside the leg: less, or it takes half of the far leg seen aslant
LIT = 13             # what bulges stays lit longer: on the sheet the shade is a strip by the outline
THIGH = 18           # the front of the thigh and the inner side before its strip: more, no crumbs of shade there, and the strip's edge is the map's
FALL = 16, 42, 28    # down the sides of the leg the level falls by so much, between so many degrees from the side: the edge follows the map, not the net's corners
TURN, KEY_UP, KEY_FLAT = 80, .43, .90   # levels to a whole turn of the light, and how high and how level the light of the sheet stands (`SHEET_LOOK.key`)
ROUND, TALL, EVEN = 72, .01, (2, 4)     # the leg cut in so many parts round and so tall (m), and over how many of them its turn is evened
ENDS = (0, 0), (4, -1), (28, -1), (38, 1), (88, 1), (92, -1), (144, -1), (147, 1), (162, 1), (180, 0)   # degrees round the leg: 1 where the light that leaves its shade there comes from the front of it, -1 from behind
HEEL = 110           # the heel looks down at the back, on the sheet it is lit but for a strip by the floor
HAND = 30            # the thumb's root threw a stain over the palm's side
BELLY = 14           # its front stays clear when the light comes from the other side
SOFT = .60, .57, .53   # a thin line's colour to the skin's round it: in the game it comes out as the sheet's
DARK = .32, .27, .25
MIDDLE = .46, .41, .39
SHADE = .615, .61, .60  # comes out in the game as the skin's own shade (`SHEET_TONES.skin`)
WARM = 1.0, .965, .955  # hardly seen from 5 m
WARMEST = 1.0, .955, .942   # knees, knuckles, heels
ARM = 1.261          # the height of the arm's middle line, held level
CURVED = 3           # times a line's corners are cut

# Patches of shade: frame, outline, the map's level if not SHADE.
PATCHES = (
    # under the kneecap, with a horn up each side of it
    ('front', ((.0400, .506), (.0480, .496), (.0530, .480), (.0550, .466), (.0620, .4625), (.0780, .4620), (.0940, .4625), (.1010, .466), (.1030, .480), (.1080, .496), (.1160, .506), (.1180, .486), (.1110, .466), (.1060, .442), (.0980, .422), (.0880, .410), (.0780, .405), (.0680, .410), (.0580, .422), (.0500, .442), (.0450, .466), (.0380, .486))),
    # a hook over the front of the armpit, one with the shade under the arm
    ('pit', ((.1470, 1.2500), (.1520, 1.2570), (.1600, 1.2600), (.1720, 1.2640), (.1800, 1.2660), (.1710, 1.2560), (.1760, 1.2480), (.1900, 1.2440), (.2150, 1.2400), (.2150, 1.200), (.1460, 1.150), (.1460, 1.235))),
    # under the collarbone's bend by the neck
    ('front', ((.0120, 1.275), (.0200, 1.279), (.0300, 1.2825), (.0480, 1.2835), (.0400, 1.2765), (.0260, 1.272))),
    # the middle of the back
    ('back', ((.0060, 1.205), (.0105, 1.130), (.0125, 1.075), (.0100, 1.032), (.0125, 1.012), (.0110, .985), (.0055, .960), (0, .944), (-.01, .944), (-.01, 1.210))),
    # a tendon on each side behind the knee, pointed up and down, the outer one from the shade of the leg's side
    ('back', ((.1020, .518), (.0985, .490), (.0985, .470), (.1040, .452), (.1110, .432), (.1170, .418), (.1205, .420), (.1215, .440), (.1210, .462), (.1160, .480), (.1080, .496))),
    ('back', ((.0550, .518), (.0605, .498), (.0640, .482), (.0600, .466), (.0530, .450), (.0450, .434), (.0440, .452), (.0490, .472), (.0530, .494))),
    # behind the armpit, towards the shoulder blade
    ('back', ((.158, 1.216), (.147, 1.215), (.130, 1.192), (.109, 1.158), (.100, 1.142), (.108, 1.138), (.135, 1.136), (.150, 1.160))),
    # behind the shoulder's muscle, seen from the side: a narrow wedge by the arm's back edge, from behind at most ten millimetres of it
    ('over', ((.158, .033), (.180, .0285), (.207, .0230), (.254, .013), (.232, .027), (.205, .0335), (.180, .0365), (.158, .037))),
    # the arm by the armpit from behind, into the shade under it
    ('armback', ((.149, -.055), (.149, -.022), (.155, -.010), (.165, -.014), (.185, -.021), (.212, -.027), (.212, -.055))),
    # the same aslant from the front: a triangle under the hook, drawn out down the inner side to the elbow
    ('arm', ((.150, -.060), (.150, .004), (.163, .008), (.180, .012), (.192, .006), (.205, .001), (.235, -.005), (.270, -.010), (.310, -.016), (.345, -.022), (.345, -.060))),
    # the bend of the elbow: a stroke along the arm and one across it to the shade under it
    ('arm', ((.346, .008), (.360, .004), (.367, -.009), (.360, -.026), (.389, -.026), (.383, -.010), (.376, .008))),
    # the elbow from behind: a bowl under the bone
    ('armback', ((.352, .010), (.363, .006), (.374, -.003), (.373, -.014), (.361, -.024), (.390, -.024), (.399, -.012), (.398, .002), (.386, .013))),
    # the elbow from the side: the bone's hollow
    ('over', ((.342, .031), (.355, .027), (.369, .024), (.370, .030), (.386, .034), (.394, .038), (.374, .041), (.350, .038))),
    # behind the ankle, one with the shade of the tendon
    ('side', ((.0570, .146), (.0510, .130), (.0485, .115), (.0455, .092), (.0380, .066), (.0310, .057), (.0430, .060), (.0530, .070), (.0570, .084), (.0585, .105), (.0585, .130))),
    # the fingers from the palm
    ('under', ((.636, -.060), (.690, -.060), (.690, .030), (.636, .030))),
)
# Lines: frame, points, width, colour.
LINES = (
    ('front', ((.008, 1.2705), (.017, 1.2785), (.030, 1.283), (.055, 1.2845), (.077, 1.288)), .0026, SOFT),   # collarbone, in two with the strap between
    ('front', ((.091, 1.291), (.108, 1.294), (.124, 1.2955)), .0024, SOFT),
    ('front', ((.100, 1.056), (.090, 1.040), (.080, 1.025), (.070, 1.013)), .0025, SOFT),   # the last rib
    ('front', ((.042, 1.049), (.049, 1.037), (.056, 1.028)), .0022, SOFT),
    ('middle', ((0, 1.082), (0, 1.050), (0, 1.008)), .0022, SOFT),           # the middle of the belly
    ('middle', ((0, .986), (0, .970), (0, .955), (0, .938)), .0044, SOFT),   # navel
    ('middle', ((0, .966), (0, .955), (0, .945)), .0050, DARK),
    ('front', ((.0520, .455), (.0560, .438), (.0630, .420)), .0025, DARK),   # kneecap, its lower corners
    ('front', ((.1040, .455), (.1000, .438), (.0930, .420)), .0025, DARK),
    ('middleback', ((0, 1.180), (0, 1.140), (0, 1.100)), .0026, SOFT),       # the spine, broken twice
    ('middleback', ((0, 1.080), (0, 1.055), (0, 1.030)), .0026, SOFT),
    ('middleback', ((0, 1.014), (0, .990), (0, .958)), .0026, SOFT),
    ('back', ((.062, .462), (.078, .4645), (.094, .462)), .0022, SOFT),      # fold behind the knee
    ('back', ((.1030, .500), (.1050, .478), (.1090, .448)), .0024, SOFT),
    ('back', ((.0560, .500), (.0560, .478), (.0490, .448)), .0024, SOFT),
    ('back', ((.046, .946), (.054, .932), (.058, .925)), .0024, SOFT),       # over the belt, by the spine
    ('back', ((.122, .940), (.110, .950), (.092, .955)), .0024, SOFT),
    ('back', ((.142, 1.190), (.135, 1.170), (.131, 1.148)), .0025, DARK),    # behind the armpit
    ('back', ((.113, 1.212), (.099, 1.196), (.084, 1.184), (.067, 1.178)), .0026, MIDDLE),   # the shoulder blade, from the armpit to the strap
    ('back', ((.109, 1.234), (.092, 1.223), (.073, 1.219)), .0022, SOFT),
    ('pit', ((.1610, 1.2530), (.1550, 1.2460), (.1510, 1.2360), (.1500, 1.2200)), .0028, DARK),  # before it
    ('tendon', ((.0850, .122), (.0830, .095), (.0840, .066)), .0032, MIDDLE),     # the heel's tendon
    ('tendon', ((.0570, .116), (.0590, .092), (.0570, .068)), .0032, MIDDLE),
    ('ankle', ((.0490, .116), (.0460, .092), (.0380, .065), (.030, .065), (.0235, .075)), .0036, DARK),  # ankle
    ('inner', ((.054, .106), (.047, .086), (.040, .072)), .0028, DARK),
    ('armback', ((.338, .012), (.348, .008), (.356, .002)), .0024, SOFT),    # elbow
    ('armback', ((.356, -.021), (.366, -.0245), (.376, -.0255)), .0025, DARK),
    ('over', ((.343, .029), (.356, .0255), (.370, .022)), .0028, DARK),      # the elbow's bone from the side
    *(('toes', ((a, -.140), (a, -.1275), (b, -.1165), (c, -.106), (d, -.0935), (e, -.084)), .0036, DARK) for a, b, c, d, e in ((.0600, .0608, .0610, .0608, .0603), (.0722, .0742, .0754, .0764, .0768), (.0812, .0843, .0868, .0882, .0884), (.0905, .0935, .0962, .0989, .1010))),   # in the hollows between the toes
    *((side, ((.612, a), (.630, b), (.648, c), (.668, d)), .0028, DARK) for side in ('over', 'under') for a, b, c, d in ((-.0262, -.0280, -.0305, -.0325), (-.0100, -.0103, -.0112, -.0118), (.0060, .0066, .0068, .0070))),  # between the fingers
    *(('over', ((.6165, z - .0030), (.6205, z - .0006), (.6230, z + .0034)), .0026, MIDDLE) for z in (-.0365, -.0186, -.0018, .0145)),   # knuckles
    ('over', ((.5520, -.0190), (.5560, -.0095), (.5550, .0010)), .0026, MIDDLE),     # wrist
)
NAILS = (320, 382), 808   # of 1024 pixels of the skin's layout: where the nails' own islands lie, on both sides, and from which row down
NAIL_RIM = .0011
SOLE_UP = .027        # the strip of shade by the floor ends here
FINGERS = .628, .66, .70  # along the arm: the fingers part, are apart, end
# The middle lines of the first and the last finger (along, across): outside them no other finger shades one.
FIRST, LAST = ((.624, -.0365), (.659, -.042), (.681, -.0444), (.710, -.047)), ((.623, .0152), (.657, .0151), (.676, .0161), (.700, .0175))
SECOND, THIRD = ((.626, -.0186), (.665, -.0212), (.690, -.0222)), ((.626, -.0018), (.663, -.0020), (.684, -.0022))
TOES = (.082, .100), .050, (.042, .106)   # from where to where forward the foot's normals give way to the toes' one edge, under what height, and from side to side
TIPS = (.640, .668), -.062, .0075, 1.2655   # the same along a finger; the thumb lies before the second number; half a finger's width, its middle's height
# Warmer places: frame, middle, half the size along and across, colour.
WARMER = (
    *(('over', (.624, z), (.0065, .0055), WARMEST) for z in (-.0365, -.0186, -.0018, .0145)),  # knuckles
    *(('toes', (x, -.116), (.0052, .0060), WARM) for x in (.0670, .0785, .0890, .0985)),
    ('toes', (.0535, -.114), (.0068, .0085), WARM),
    ('heel', (.0720, .040), (.022, .016), WARMEST),
    ('front', (.078, .482), (.027, .022), WARMEST),     # knee
    ('armback', (.356, .000), (.024, .020), WARM),   # elbow
    ('over', (.165, .004), (.030, .022), WARM),      # shoulder
)


# What is always turned away: (along, across, from, to, 1 over the edge and -1 under it): the edge, metres.
STRIPS = {
    ('x', 'y', .150, .566, -1): (DRAWN, (.150, 1.214), (.200, 1.236), (.260, 1.244), (.310, 1.248), (.345, 1.247), (.365, 1.244), (.400, 1.246), (.440, 1.245), (.480, 1.242), (.520, 1.237), (.566, 1.226)),
    ('y', 'x', .130, .770, -1): (INSIDE, (.130, .034), (.190, .0405), (.240, .0385), (.290, .0365), (.340, .0345), (.390, .0315), (.430, .0245), (.470, .0220), (.510, .0250), (.550, .0300), (.590, .0292), (.640, .0275), (.690, .0242), (.735, .0185), (.770, .003)),
}
# The side of the trunk under the band, one patch from the ribs to the back: by height, where it begins in front (depth) and behind (to the side).
RIBS = (.900, .042, .1520), (.930, .034, .1385), (.960, .022, .1240), (.985, .004, .1060), (1.000, -.007, .0950), (1.026, -.022, .0830), (1.045, -.030, .0840), (1.065, -.034, .0880), (1.095, -.033, .0930)
# The middle line of the leg: height, to the side, depth.
LEG = (.10, .072, .030), (.20, .079, .035), (.30, .087, .042), (.38, .087, .042), (.46, .081, .030), (.55, .080, .010), (.65, .088, -.002), (.75, .091, -.004), (.85, .092, .002)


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
    front, back = m[:, 2] < .25, m[:, 2] > 0
    return {'front': (x, y, front & (x < .175)), 'back': (x, y, back & (x < .175)),
            'pit': (x, y, front & (x < .30) & (y > 1.1)), 'middle': (p[:, 0], y, front & (x < .03)), 'middleback': (p[:, 0], y, back & (x < .03)),
            'side': (z, y, (x > .084) & (y < .2)), 'ankle': (z, y, (x > .082) & (m[:, 2] < .6) & (y < .2)), 'inner': (z, y, (x < .060) & (y < .2)), 'flank': (z, y, (m[:, 0] > .3) & (y > .9) & (x < .15)), 'toes': (x, z, (m[:, 1] > -.6) & (y > .021) & (y < .07)), 'heel': (x, y, (m[:, 2] > .35) & (y < .2)), 'tendon': (x, y, (m[:, 2] > .55) & (m[:, 0] < .6) & (y < .2)), 'arm': (x, over, front & arm), 'armback': (x, over, back & arm), 'over': (x, z, (m[:, 1] > .1) & (x > .13) & (y > 1.15)), 'under': (x, z, (m[:, 1] < -.1) & (x > .6) & (y > 1.15))}


def bent(points):
    q = np.array(points, float)
    for _ in range(CURVED):
        a, b = q[:-1], q[1:]
        q = np.concatenate([q[:1], np.stack([a * .75 + b * .25, a * .25 + b * .75], 1).reshape(-1, q.shape[1])[1:-1], q[-1:]])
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
    """What the sheet always has turned away, under the arm, inside the leg, at the hip: (metres about its edge, positive in it; its level)."""
    x, y = np.abs(p[:, 0]), p[:, 1]
    far, level = np.full(len(p), -1.), np.zeros(len(p))
    for (along, across, low, high, side), (what, *table) in STRIPS.items():
        u, v = (x, y) if along == 'x' else (y, x)
        k = np.where((u > low) & (u < high) & ((y > 1.15) == (along == 'x')) & (x < .60), side * (v - np.interp(u, *np.transpose(table))), -1)
        far, level = np.maximum(far, k), np.where(k > far, what, level)
    return far, level


def ribs(p):
    """Metres about the edge of the shade on the trunk's side, positive in it."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    up, front, back = bent(RIBS).T
    return np.where((y > up[0]) & (y < up[-1] + .02) & (x < .15), np.minimum(z - np.interp(y, up, front), x - np.interp(y, up, back)), -1)


def about_the_leg(x, z, y):
    """Degrees round the leg's middle: 0 in front, 90 on the outer side."""
    up, across, deep = np.transpose(LEG)
    return np.degrees(np.arctan2(x - np.interp(y, up, across), np.interp(y, up, deep) - z))


def round_the_leg(p, n):
    """What the level gains or loses by the place round the leg alone, so that the shade's edge runs straight down it."""
    y = p[:, 1]
    turn = about_the_leg(np.abs(p[:, 0]), p[:, 2], y)
    fall, start, end = FALL
    leg = soft(y, .12, .18) * soft(-y, -.86, -.80)
    lit = THIGH * soft(turn, -80, -68) * soft(-turn, -45, -30) * np.maximum(soft(y, .50, .56), soft(-turn, 20, 35)) - fall * (turn > 0) * soft(-np.abs(np.abs(turn) - 90), -start, -end)
    return leg * (lit + evened(p, n, turn, leg > 0))


def evened(p, n, turn, leg):
    """What the net's corners take from the turn to the light beside a smooth leg's, or its shade has teeth. Up and down it is the same for every light; round the leg
    it has the sign of the light whose shade ends there (`ENDS`)."""
    k = np.flatnonzero(leg)
    q, m = turned(p[k], n[k])
    at = np.stack([(turn[k] + 180) / 360 * ROUND, q[:, 1] / TALL])
    flat = np.hypot(m[:, 0], m[:, 2])
    off = (np.degrees(np.arctan2(m[:, 0], -m[:, 2])) - turn[k] + 180) % 360 - 180
    size = ROUND, int(1 / TALL)
    cell = (at[0].astype(int) % ROUND) * size[1] + at[1].astype(int)

    def smooth(v):
        """The mean over a hand's breadth down the leg and a few degrees round it."""
        much, many = (gaussian_filter(np.bincount(cell, w, size[0] * size[1]).reshape(size), EVEN, mode=('wrap', 'nearest')) for w in (v, np.ones(len(v))))
        return map_coordinates(much / np.maximum(many, 1e-6), at - .5, order=1, mode='grid-wrap')

    side = np.abs(turn[k])
    sign = np.interp(side, *np.transpose(ENDS)) * np.where(turn[k] < 0, -1, 1)
    out = np.zeros(len(p))
    out[k] = TURN * (KEY_UP * (smooth(m[:, 1]) - m[:, 1]) - KEY_FLAT * flat * sign * np.sin(np.radians((smooth(off) - off).clip(-30, 30))))
    return out


def painted(p, n, texel, less=0):
    """How much of a place a drawn patch covers, 0 to 1; `less`: metres off its edge."""
    frames = seen(p, n)
    far, level = strips(p)
    out = np.maximum(((ribs(p) - less) / texel + .5).clip(0, 1), ((far - less) / texel + .5).clip(0, 1) * (level == DRAWN))
    for frame, points in PATCHES:
        u, v, which = frames[frame]
        k = near(u, v, which, points, .01)
        out[k] = np.maximum(out[k], ((within(u[k], v[k], points) - less) / texel + .5).clip(0, 1))
    return out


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


def unlined(p, n):
    """The normals the game draws her lines by. Where they turn in a pixel, as on a nail and between two toes, it lays a blot of ink: the toes take those of one
    rounded edge, the ends of the fingers those of a plain round finger, so only what is drawn in the picture is left there. No point moves."""
    q, m = turned(p, n)
    x, y, z = q.T
    share = soft(-z, *TOES[0]) * (y < TOES[1])
    across = ((x - TOES[2][0]) / (TOES[2][1] - TOES[2][0]) * 2 - 1).clip(-1, 1)
    toe = np.stack([across ** 3, 0 * x + .7, -.7 * (1 - .5 * np.abs(across))], 1)
    tip = (y > 1.15) * soft(x, *TIPS[0]) * (z > TIPS[1])
    lines = np.stack([np.interp(x, *np.transpose(a)) for a in (FIRST, SECOND, THIRD, LAST)])
    k = np.abs(z - lines).argmin(0)
    beside = (z - lines[k, np.arange(len(z))]) / TIPS[2]
    inner = ((k > 0) & (beside < 0)) | ((k < 3) & (beside > 0))
    finger = np.stack([0 * x + .15, 1.2 * ((y - TIPS[3]) / .004).clip(-1, 1), beside.clip(-1, 1) * np.where(inner, .3, .8)], 1)
    for much, way in ((share, toe), (tip, finger)):
        way = way / np.linalg.norm(way, axis=1, keepdims=True)
        m = m + (way - m) * much[:, None]
    return m * np.where(p[:, :1] < 0, [-1, 1, 1], 1) / np.linalg.norm(m, axis=1, keepdims=True)


def levels(p, n, texel):
    """The shade map's level at every place; `texel`: metres between two."""
    frames = seen(p, n)
    far, level = strips(p)
    away, between = (far / texel + .5).clip(0, 1) * (level != DRAWN), between_fingers(p, n)
    level = np.where(between > away, AWAY, level)
    away = np.maximum(away, between)
    lit = LIT + round_the_leg(p, n)
    u, v, which = frames['front']
    lit = lit + HAND * (p[:, 1] > 1.15) * soft(np.abs(p[:, 0]), .53, .55)
    lit = lit + which * BELLY * soft(-u, -.085, -.06) * soft(v, .91, .94) * soft(-v, -1.10, -1.08)
    lit = lit + HEEL * soft(p[:, 1], SOLE_UP, SOLE_UP + .004) * soft(-p[:, 1], -.085, -.065) * (soft(p[:, 2], .02, .04) + soft(n[:, 2], 0, .06) * (p[:, 2] > -.07)).clip(0, 1)
    out = NEUTRAL + lit * (1 - away) + level * away
    out += (DRAWN - out) * painted(p, n, texel, NARROWER)
    return out


def colours(p, n, texel, rims=None):
    """What the skin's colour is multiplied by at every place; `rims`: from `nails`."""
    frames, out = seen(p, n), np.ones((len(p), 3))
    for frame, (a, b), (wide, high), warm in WARMER:
        u, v, which = frames[frame]
        r = np.hypot((u - a) / wide, (v - b) / high)
        out[which] *= 1 - ((1 - r[which]) * min(wide, high) / texel + .5).clip(0, 1)[:, None] * (1 - np.array(warm))
    out *= 1 - painted(p, n, texel)[:, None] * (1 - np.array(SHADE))
    for frame, points, wide, colour in LINES:
        u, v, which = frames[frame]
        k = near(u, v, which, points, .01)
        far, at = beside(u[k], v[k], bent(points))
        half = wide / 2 * np.minimum(1, np.minimum(at, 1 - at).clip(0) * 4) ** .7  # drawn with a pen: both ends thin
        ink = ((half - far) / texel + .5).clip(0, 1) * (half > 0)
        out[k] *= 1 - ink[:, None] * (1 - np.array(colour))
    if rims is not None:
        far = cKDTree(rims).query(p, distance_upper_bound=.004)[0]
        out = np.minimum(out, 1 - ((NAIL_RIM / 2 - far) / texel + .5).clip(0, 1)[:, None] * (1 - np.array(SOFT)))
    return out
