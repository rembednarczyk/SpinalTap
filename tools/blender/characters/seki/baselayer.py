"""The layer that belongs to the body (ADR-0132 E14a): the pattern of the user's sheet as borders on the body's net, matt and covering, flat colours.

Each border is a signed distance in metres, positive on the cloth, read from the sheet by the height and the place to the side. The net is
cut along them, so an edge is as clean as the mesh and no picture is needed but one patch a colour.
"""
import numpy as np

from shape import soft

PLUM, NAVY, BLACK = range(1, 4)
COLOURS = (74, 40, 70), (46, 56, 84), (36, 35, 40)
PATCH = 24  # pixels a side
# The navy's patch runs from a darker to a lighter one, so what is round behind has the sheet's calm light: the middle of each side lighter, towards the edges darker, no lines.
RAMP, RIM = (.78, 1.10), 4   # the two ends by the colour, and the pixels at each end that are all one
LIGHTER, DARKER = 1.08, .84
ROUND_AT, ROUND_BY = (.070, .868), (.088, .078)   # the lighter place: to the side and up, half its size

# (to the side, height). The lower part: its top edge, the openings of the legs, the strap over the hip with its bend by the belt.
TOP_FRONT, TOP_BACK = ((0, .873), (.052, .873), (.060, .875), (.100, .889), (.130, .901), (.150, .906), (.170, .915)), ((0, .922), (.120, .922), (.170, .915))
LEG_FRONT = (0, .770), (.007, .771), (.015, .777), (.026, .788), (.040, .799), (.058, .813), (.080, .831), (.100, .846), (.120, .858), (.145, .870), (.170, .880)
LEG_BACK = (0, .770), (.008, .772), (.018, .783), (.032, .803), (.048, .823), (.064, .841), (.082, .856), (.100, .867), (.125, .876), (.170, .880)
HIP_FRONT, HIP_BACK = ((.045, .864), (.061, .892), (.100, .913), (.140, .937), (.185, .942)), ((.064, .915), (.083, .943), (.135, .944), (.185, .942))
HIP_HALF, EDGE = .0052, .0072
# The upper part: the cup, the band under and round it, the strap over the shoulder to the back.
CUP = (.125, 1.231), (.090, 1.230), (.068, 1.201), (.042, 1.181), (.023, 1.152), (.020, 1.133), (.035, 1.113), (.068, 1.103), (.100, 1.107), (.124, 1.122), (.150, 1.145)  # its inner and lower edge
CUP_SIDE = (.104, 1.245), (.105, 1.226), (.116, 1.210), (.127, 1.190), (.131, 1.150), (.124, 1.110)
LOW = (0, 1.118), (.014, 1.117), (.030, 1.107), (.048, 1.096), (.072, 1.090), (.300, 1.088)
HIGH_FRONT, HIGH_BACK = ((0, 1.147), (.022, 1.147), (.032, 1.120), (.100, 1.118), (.130, 1.158), (.150, 1.158), (.190, 1.136), (.300, 1.134)), ((0, 1.112), (.0701, 1.112), (.0736, 1.1129), (.0763, 1.1157), (.0771, 1.119), (.0780, 1.134), (.300, 1.134))
STRAP_FRONT, STRAP_BACK = ((.098, 1.221), (.077, 1.340)), ((.077, 1.340), (.051, 1.192), (.0975, 1.092))
STRAP_HALF = .0068
ROUND = .055  # metres ahead of the middle where the front's measure begins to run round the side


def tone(p):
    """What the navy is multiplied by at every place: the lower part behind is shaded, the rest is its one colour."""
    far = np.hypot((np.abs(p[:, 0]) - ROUND_AT[0]) / ROUND_BY[0], (p[:, 1] - ROUND_AT[1]) / ROUND_BY[1])
    behind = soft(p[:, 2], .0, .03) * soft(-p[:, 1], -.99, -.96)
    return 1 + behind * (LIGHTER - (LIGHTER - DARKER) * soft(far, .25, 1.25) - 1)


def patch(colour, k):
    """The pixels of a colour's patch."""
    share = ((np.arange(PATCH) - RIM + .5) / (PATCH - 2 * RIM)).clip(0, 1)
    row = np.array(colour) * (RAMP[0] + (RAMP[1] - RAMP[0]) * share[:, None] if k == NAVY else np.ones((PATCH, 1)))
    return np.repeat(row[None].round().astype(np.uint8), PATCH, 0)


def along(p):
    """How far along the navy's patch every place takes its colour, 0 to 1."""
    return (RIM + (PATCH - 2 * RIM) * ((tone(p) - RAMP[0]) / (RAMP[1] - RAMP[0])).clip(0, 1)) / PATCH


def _curve(points):
    """The line with its corners rounded: the cloth's edges are arcs."""
    q = np.array(points, float)
    for _ in range(3):
        a, b = q[:-1], q[1:]
        q = np.concatenate([q[:1], np.stack([a * .75 + b * .25, a * .25 + b * .75], 1).reshape(-1, 2)[1:-1], q[-1:]])
    return q


LEG_FRONT, LEG_BACK, CUP, CUP_SIDE, LOW = map(_curve, (LEG_FRONT, LEG_BACK, CUP, CUP_SIDE, LOW))


def _at(x, points):
    return np.interp(x, *np.transpose(points))


def _beside(x, y, points):
    """The distance with a sign, negative to the left of the line as it runs: a border on each side of a strap cannot be missed between two points."""
    q = np.array(points, float)
    a, d = q[:-1], np.diff(q, axis=0)
    u, v = x[:, None] - a[:, 0], y[:, None] - a[:, 1]
    k = ((u * d[:, 0] + v * d[:, 1]) / (d ** 2).sum(1)).clip(0, 1)
    far = np.hypot(u - k * d[:, 0], v - k * d[:, 1])
    i, rows = far.argmin(1), np.arange(len(x))
    return far[rows, i] * np.where(d[i, 0] * v[rows, i] - d[i, 1] * u[rows, i] > 0, -1, 1)


def _only(f, y, low, high):
    """`f` between two heights, nothing elsewhere: no edge is cut there."""
    return np.where((y > low) & (y < high), f, np.nan)


def _down(y, points):
    return np.interp(-y, *np.transpose([(-b, a) for a, b in points]))


def _round(p):
    return np.abs(p[:, 0]) + (p[:, 2] + ROUND).clip(0)


def top_of(p):
    x, k = np.abs(p[:, 0]), soft(p[:, 2], -.012, .012)
    return _at(x, TOP_FRONT) * (1 - k) + _at(x, TOP_BACK) * k


def top(p):
    return _only(top_of(p) - p[:, 1], p[:, 1], .74, .96)


def legs(p):
    x, k = np.abs(p[:, 0]), soft(p[:, 2], -.012, .012)
    return _only(p[:, 1] - _at(x, LEG_FRONT) * (1 - k) - _at(x, LEG_BACK) * k, p[:, 1], .74, .96)


def panel(p):
    return np.minimum(top(p), legs(p))


def seam(p):
    """Between the front's cloth and the back's."""
    return np.where(np.nan_to_num(panel(p), nan=-1.) > -.05, p[:, 2] - .012, np.nan)


def hip(p):
    x, y, k = np.abs(p[:, 0]), p[:, 1], soft(p[:, 2], -.006, .018)
    return _only(_beside(x, y, HIP_FRONT) * (1 - k) + _beside(x, y, HIP_BACK) * k, y, .85, .97)


def cup_low(p):
    return _only(-_beside(_round(p), p[:, 1], CUP), np.where(p[:, 2] < .01, p[:, 1], 0), 1.07, 1.26)


def cup_side(p):
    return _only(_down(p[:, 1], CUP_SIDE) - _round(p), np.where(p[:, 2] < .01, p[:, 1], 0), 1.07, 1.26)


def cup(p):
    return np.minimum(cup_low(p), cup_side(p))


def band_low(p):
    back = soft(p[:, 2], -.010, .014)
    return _only(p[:, 1] - _at(_round(p), LOW) * (1 - back) - LOW[-1][1] * back, np.where(np.abs(p[:, 0]) < .17, p[:, 1], 0), 1.05, 1.20)


def band_high(p):
    back = soft(p[:, 2], -.010, .014)
    return _only(_at(_round(p), HIGH_FRONT) * (1 - back) + _at(np.abs(p[:, 0]), HIGH_BACK) * back - p[:, 1], np.where(np.abs(p[:, 0]) < .17, p[:, 1], 0), 1.05, 1.20)


def band(p):
    return np.minimum(band_low(p), band_high(p))


def strap(p):
    x, y, back = np.abs(p[:, 0]), p[:, 1], soft(p[:, 2], .004, .024)
    return _only(_beside(x, y, STRAP_FRONT) * (1 - back) - _beside(x, y, STRAP_BACK) * back, np.where(x < .15, y, 0), 1.10, 1.36)


LINES = top, legs, seam, hip, cup_low, cup_side, band_low, band_high, strap
BY = .008  # metres from a border within which the net is fine
WIDE = {hip: HIP_HALF, strap: STRAP_HALF}  # a band: a border on each side of its middle line


def borders(p):
    """A column a border, nothing where it does not run."""
    rows = []
    for line in LINES:
        v = line(p)
        rows += [v - WIDE[line], v + WIDE[line]] if line in WIDE else [v]
        if line is top:
            rows.append(v - EDGE)
    return np.stack(rows, 1)


def kind(f):
    """The colour's number by the borders' values at a place, 0 for the skin."""
    low_top, edge, leg, back, hip_a, hip_b, cup_a, cup_b, band_a, band_b, strap_a, strap_b = f.T
    with np.errstate(invalid='ignore'):
        out = np.zeros(len(f), int)
        out[(strap_a < 0) & (strap_b > 0) | (hip_a < 0) & (hip_b > 0) | (band_a > 0) & (band_b > 0)] = BLACK
        out[(cup_a > 0) & (cup_b > 0)] = NAVY
        low = (low_top > 0) & (leg > 0)
        out[low] = np.where(back > 0, NAVY, PLUM)[low]
        out[low & (edge < 0)] = BLACK
    return out


def under(p):
    """How much each place lies under the lower part and under the upper, 0..1, fading over the bare skin round it."""
    full = lambda f: np.nan_to_num(f, nan=-1.)
    return soft(full(panel(p)), -.034, .004), soft(np.maximum(full(cup(p)), full(band(p))), -.010, .004)


CORNERS = np.array([(.045, .873, -1), (.061, .892, -1), (.064, .922, 1), (.083, .943, 1), (.051, 1.192, 1), (.075, 1.115, 1), (.030, 1.125, -1)])  # where a border turns sharp, and the side of the body it is on


def fine(p):
    """The longest edge a place may have: short by a border, for a smooth line, shorter where it turns a sharp corner."""
    x, y, side = np.abs(p[:, 0]), p[:, 1], np.sign(p[:, 2])
    sharp = np.any([(np.hypot(x - a, y - b) < .014) & (side == s) for a, b, s in CORNERS], axis=0)
    near = np.nan_to_num(np.abs(borders(p)), nan=1.).min(1) < BY
    return np.where(sharp, .009, np.where(near, .018, 1.))


def crossing(a, b, i):
    """The share of the way from `a` to `b` at which border `i` is crossed: on the line itself, not where a straight net would put it."""
    low, high = np.zeros(len(a)), np.ones(len(a))
    sign = np.sign(borders(a)[:, i])
    for _ in range(10):
        mid = (low + high) / 2
        before = np.sign(borders(a + (b - a) * mid[:, None])[:, i]) == sign
        low, high = np.where(before, mid, low), np.where(before, high, mid)
    return (low + high) / 2
