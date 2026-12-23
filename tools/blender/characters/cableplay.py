"""Plays the head's turns of the clips on the built cable (ADR-0132 E3b, the card's `kabel.zasady`).

The whole turn sits in the head's bone, as the game lays it, and the points follow their weights (linear blending), the
skin's too. Measured in the card's centimetres: the longest stretch against the rest and the deepest point of the
cable's surface inside the skin of the head and neck, and inside the shirt's collar.
"""
import numpy as np
from scipy.spatial import cKDTree

from headmesh import unit


def pose(p, share, pivot, q):
    """Points after the head's turn `q` (x, y, z, w) by their share of it."""
    q = np.asarray(q, float) / np.linalg.norm(q)
    v, w = q[:3], q[3]
    d = p - pivot
    t = 2 * np.cross(v, d)
    return p + np.asarray(share)[:, None] * (w * t + np.cross(v, t))


def surface(p, t):
    """Points spread over the triangles, dense enough for a depth of 0.1 cm, with the triangles' numbers."""
    k = np.array([(a, b) for a in (0, .25, .5, .75, 1) for b in (0, .25, .5, .75, 1) if a + b <= 1])
    bary = np.column_stack([k, 1 - k.sum(1)])
    return np.einsum('kb,tbc->tkc', bary, p[t]).reshape(-1, 3), np.repeat(np.arange(len(t)), len(k))


def depths(points, p, t, sign, near=1.5):
    """How deep each point is under the surface (cm, negative outside), by the nearest place of it.

    Beyond `near` a point counts as outside: past the open edge of a shirt the sides of its surface mean nothing. On an
    edge the triangles that meet there decide together: over a turned-in hem its hidden side alone would say "inside".
    """
    s, of = surface(p, t)
    n = (unit(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])) * sign[:, None])[of]
    _, place = np.unique(s.round(4), axis=0, return_inverse=True)
    n = np.column_stack([np.bincount(place.ravel(), n[:, k]) for k in range(3)])[place.ravel()]
    far, i = cKDTree(s).query(points)
    side = ((points - s[i]) * n[i]).sum(1)
    return np.where((side < 0) & (far < near), far, -far)


def outward(p, n, t):
    """+1 or -1 a triangle: which way of its winding agrees with the normals."""
    return np.sign((np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]) * n[t].mean(1)).sum(1) + 1e-12)


def play(runs, skin, share_of_skin, collar, pivot, turns, every=1):
    """{'rozciagniecie', 'w_skorze', 'w_kolnierzu': (number, clip, frame)} over the frames of the clips.

    `runs`: the cable's pieces (rings of points, `sides` in a ring); `collar`: (points, triangles, sign) that stay still.
    """
    worst = {'rozciagniecie': (0, '', 0), 'w_skorze': (-9, '', 0), 'w_kolnierzu': (-9, '', 0)}
    sign = outward(skin.p, skin.n, skin.t)
    for clip, qs in turns.items():
        for frame in range(0, len(qs), every):
            now = pose(skin.p, share_of_skin, pivot, qs[frame])
            for piece, sides in runs:
                moved = pose(piece.p, piece.bone, pivot, qs[frame])
                line = lambda v: v.reshape(-1, sides, 3).mean(1)
                long = lambda v: np.linalg.norm(np.diff(line(v), axis=0), axis=1).sum()
                free = moved[sides * 2:-sides * 2]  # both ends sit in a fitting
                for key, value in (('rozciagniecie', long(moved) / long(piece.p) - 1), ('w_skorze', depths(free, now, skin.t, sign).max()),
                                   ('w_kolnierzu', depths(free, *collar).max())):
                    if value > worst[key][0]:
                        worst[key] = (round(float(value), 3), clip, frame)
    return worst
