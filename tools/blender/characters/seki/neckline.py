"""The shirt's neckline by the drawing (ADR-0132 E8s): round and soft, close under the collarbones, with the bare chest over it."""
import numpy as np

import kneepads
from legs import lent
from model import Part, normals, pieces

FROM = 1.215                     # the shirt under this height stays
OLD_EDGE = 1.2990
EDGE = ([0, .015, .030, .045, .060, .080], [1.2895, 1.2898, 1.2910, 1.2935, 1.2970, 1.2990])  # |x| and the height of the new edge
LIP = .0012                      # how thick the edge is
ROWS, COLS = 9, 13


def front(part, x, y):
    """z of the part's first surface seen from the front, or inf."""
    return np.array([-.3 + kneepads.hit(np.array([a, b, -.3]), np.array([0, 0, 1.]), part.p, part.t) for a, b in zip(x, y)])


def shirt_of(top, kind):
    """The numbers of the shirt's pieces among the loose pieces `kind` of the top."""
    return [k for k in np.unique(kind) if .07 < (q := top.p[top.t[kind == k]].reshape(-1, 3))[:, 0].max() < .09 and 1.28 < q[:, 1].max() < 1.31 and q[:, 2].min() < -.12]


def lowered(figure):
    """Moves the shirt's edge down; returns the shirt as it was and the places of its edge, for `chest`."""
    top = figure.part('Tops')
    kind = pieces(top)
    shirt = shirt_of(top, kind)
    assert len(shirt) == 1, shirt
    # The thick band round the neck goes with the old neckline.
    band = [k for k in np.unique(kind) if 1.24 < (q := top.p[top.t[kind == k]].reshape(-1, 3))[:, 1].min() and np.abs(q[:, 0]).max() < .075 and q[:, 2].max() > .05]
    assert len(band) == 1, band
    cloth = Part(top.p.copy(), None, None, top.j, top.w, top.t[kind == shirt[0]])
    on = np.unique(cloth.t)
    on = on[(top.p[on, 1] > FROM) & (top.p[on, 2] < .01)]
    x, y, z = top.p[on].T
    edge = np.interp(np.abs(x), *EDGE)
    now = FROM + (y - FROM) * (edge - FROM) / (OLD_EDGE - FROM)
    # It slides down along itself; the turned edge keeps no more than its new thickness.
    was, at = front(cloth, x, np.minimum(y, OLD_EDGE - .0022)), front(cloth, x, np.minimum(now, OLD_EDGE - .0022))
    good = np.isfinite(was) & np.isfinite(at)
    deep = np.where(good, z - was, 0).clip(-.001, LIP)
    top.p[on, 1] = now
    top.p[on, 2] = np.where(good, at + deep, z)
    lip = top.p[on][now > edge - .005]
    top.t = top.t[kind != band[0]]
    top.compact()
    return cloth, lip


def chest(figure, cloth, lip):
    """The bare chest between the neck's foot and the shirt: one smooth sheet with the skin's own colour. The throat's plate runs in under it."""
    skin, top = figure.part('Body_00_SKIN'), figure.part('Tops')
    # The edge is lit as the cloth under it: its own thin side was drawn by the game as a broken line of dashes.
    q = np.round(top.p, 6)
    near = (q[:, None] == np.round(lip, 6)[None]).all(2).any(1)
    assert near.sum() >= len(lip), near.sum()
    top.n[near] = np.array([0, .29, -.957])
    u = np.linspace(-1, 1, COLS)
    rows = []
    for v in np.linspace(0, 1, ROWS):
        px = u * (.046 + .026 * v)
        py = 1.3090 + (np.interp(np.abs(px), *EDGE) - .012 - 1.3090) * v
        own, over = front(skin, px, np.full(COLS, 1.3090)) + .0012, front(cloth, px, np.minimum(py, OLD_EDGE - .004)) + .0024
        over = np.where(np.isfinite(over), over, np.interp(px, px[np.isfinite(over)], over[np.isfinite(over)]))
        own = np.interp(px, px[np.isfinite(own)], own[np.isfinite(own)])
        k = np.clip(v / .62, 0, 1)
        rows.append(np.stack([px, py, own + (over - own) * (k * k * (3 - 2 * k)) ** .8], 1))
    q = np.array(rows).reshape(-1, 3)
    i = (np.arange(ROWS - 1)[:, None] * COLS + np.arange(COLS - 1)).ravel()
    t = np.concatenate([np.stack([i, i + 1, i + COLS], 1), np.stack([i + 1, i + COLS + 1, i + COLS], 1)])
    n = normals(q, t)
    if n[:, 2].mean() > 0:
        t, n = t[:, ::-1], -n
    on = np.unique(cloth.t)
    foot = np.linalg.norm(skin.p - [0, 1.306, -.034], axis=1).argmin()  # its place in the picture is the whole sheet's
    near = Part(np.concatenate([skin.p, cloth.p[on]]), None, None, np.concatenate([skin.j, cloth.j[on]]), np.concatenate([skin.w, cloth.w[on]]), None)
    j, w = lent(near, q)
    skin.t = np.concatenate([skin.t, t + len(skin.p)])
    for key, v in (('p', q), ('n', n), ('uv', np.tile(skin.uv[foot], (len(q), 1))), ('j', j), ('w', w)):
        setattr(skin, key, np.concatenate([getattr(skin, key), v]))
