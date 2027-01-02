"""The body's zones (docs/plany/warstwy-ubran.md, ADR-0132 E14a): which garment covers which triangles. The file keeps them as runs of triangles; the game does not read them yet."""
import numpy as np

MIDDLE = 'szyja', 'kark', 'klatka', 'plecy', 'brzuch', 'ledzwie', 'biodra-przod', 'biodra-tyl'
SIDED = 'bark', 'ramie', 'przedramie', 'dlon', 'udo', 'kolano', 'lydka', 'stopa'
NAMES = MIDDLE + tuple(f'{name}-{side}' for side in 'LP' for name in SIDED)
NECK, CHEST, WAIST, HIPS, ABOVE_KNEE, UNDER_KNEE, ANKLE = 1.300, 1.085, .945, .800, .575, .455, .125
SHOULDER, ARM, ELBOW, WRIST = .108, .175, .340, .550


def of(p):
    """The number of the zone each place belongs to."""
    x, y, back = np.abs(p[:, 0]), p[:, 1], p[:, 2] > .005
    out = np.select([y > NECK, y > CHEST, y > WAIST], [0, 2, 4], 6) + back
    side = len(MIDDLE) + np.where(p[:, 0] < 0, 0, len(SIDED))
    arm = (x > SHOULDER) & (y > 1.20)
    leg = y < HIPS
    out = np.where(arm, side + np.select([x < ARM, x < ELBOW, x < WRIST], [0, 1, 2], 3), out)
    return np.where(leg, side + np.select([y > ABOVE_KNEE, y > UNDER_KNEE, y > ANKLE], [4, 5, 6], 7), out)


def runs(zone):
    """{name: [first triangle, how many]} of triangles already in the zones' order."""
    first = np.searchsorted(zone, np.arange(len(NAMES) + 1))
    return {name: [int(a), int(b - a)] for name, a, b in zip(NAMES, first[:-1], first[1:]) if b > a}
