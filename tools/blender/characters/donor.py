"""Today's body under the new head (ADR-0132 E3b): `ganger.vrm` without its head, tie and neck; its shirt gets the
collar of `collar.py`. The rest of the clothes stays until E4. Lengths in the head's centimetres (`headmesh`).
"""
import numpy as np

from collar import polar


class Skinned:
    """A primitive's arrays: points and normals in the head's cm, UVs, weights as a full row over the skin's joints."""

    def __init__(self, p, n, uv, w, t):
        self.p, self.n, self.uv, self.w, self.t = p, n, uv, w, t

    def keep(self, mask):
        t = self.t[mask]
        used, back = np.unique(t, return_inverse=True)
        return Skinned(self.p[used], self.n[used], self.uv[used], self.w[used], back.reshape(-1, 3))


def join(a, b):
    return Skinned(*(np.concatenate([getattr(a, k), getattr(b, k)]) for k in ('p', 'n', 'uv', 'w')), np.concatenate([a.t, b.t + len(a.p)]))


def neck_radius(sculpt):
    """neck(angle, y): the skin's distance from the axis, from the sculpt."""
    x = sculpt.x[sculpt.x[:, 0, 1] < 0.5][::4, ::6]
    ys = x[..., 1].mean(1)
    grid_a = np.linspace(-np.pi, np.pi, 73)
    rows = []
    for ring in x:
        a, r = polar(ring)
        o = np.argsort(a)
        rows.append(np.interp(grid_a, a[o], r[o], period=2 * np.pi))
    rows = np.array(rows)

    def neck(a, y):
        a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float))
        j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2)
        k = ((y - ys[j]) / (ys[j + 1] - ys[j])).clip(0, 1)
        at = lambda i: np.array([np.interp(b, grid_a, rows[q], period=2 * np.pi) for b, q in zip(a.ravel(), i.ravel())]).reshape(a.shape)
        return at(j) * (1 - k) + at(j + 1) * k
    return neck


def bare(m):
    """The donor's skin without its neck and shoulders, which the lowered yoke uncovers; the rest stays closed."""
    c = m.p[m.t].mean(1)
    return m.keep(~((c[:, 1] > -11) & (np.abs(c[:, 0]) < 15.5)))
