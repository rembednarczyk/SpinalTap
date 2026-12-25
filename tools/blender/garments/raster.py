"""Pictures of finished files in plain numpy (ADR-0132 E3e): the same file, pose and camera give the same pixels.

`shot` answers for every pixel which triangle is in front, so the tests ask the picture itself: whether a cut-out triangle would
have been seen, whether two files look the same. `shaded` turns that into a picture for the sheets.
Metres in the file's axes: y up, the front at -z.
"""
import numpy as np

PAPER = 232, 233, 236


def axes(turn, tilt):
    """(right, up, towards the eye) of a camera turned `turn` degrees round the figure and raised by `tilt`."""
    a, b = np.radians(turn), np.radians(tilt)
    flat = np.array([-np.sin(a), 0, -np.cos(a)])
    toward = flat * np.cos(b) + [0, np.sin(b), 0]
    right = np.array([-np.cos(a), 0, np.sin(a)])
    return right, np.cross(toward, right), toward


def shot(p, t, turn, middle, half, size, tilt=0):
    """(number of the front triangle or -1, the shares of its corners) of each pixel; `turn` in degrees, 0 from the front, 90 from the
    left, `tilt` degrees from above; `half`: half the picture's height in metres; `size`: (width, height) in pixels."""
    w, h = size
    right, up, toward = axes(turn, tilt)
    q, px = p - np.asarray(middle, float), h / 2 / half
    x, y, z = w / 2 + (q @ right) * px, h / 2 - (q @ up) * px, -(q @ toward)
    x, y, z = x[t], y[t], z[t]
    area = (x[:, 1] - x[:, 0]) * (y[:, 2] - y[:, 0]) - (x[:, 2] - x[:, 0]) * (y[:, 1] - y[:, 0])
    x0, y0 = (np.clip(np.ceil(v.min(1) - .5), 0, n).astype(int) for v, n in ((x, w), (y, h)))
    x1, y1 = (np.clip(np.floor(v.max(1) - .5) + 1, 0, n).astype(int) for v, n in ((x, w), (y, h)))
    wide, count = np.maximum(x1 - x0, 0), np.maximum(x1 - x0, 0) * np.maximum(y1 - y0, 0)
    count[np.abs(area) < 1e-9] = 0
    tri = np.repeat(np.arange(len(t)), count)
    own = np.arange(len(tri)) - np.repeat(np.cumsum(count) - count, count)
    col, row = x0[tri] + own % wide[tri], y0[tri] + own // wide[tri]
    gx, gy = col + .5 - x[tri, 0], row + .5 - y[tri, 0]
    b = (gx * (y[tri, 2] - y[tri, 0]) - (x[tri, 2] - x[tri, 0]) * gy) / area[tri]
    c = ((x[tri, 1] - x[tri, 0]) * gy - gx * (y[tri, 1] - y[tri, 0])) / area[tri]
    on = (b >= 0) & (c >= 0) & (b + c <= 1)
    tri, b, c, at = tri[on], b[on], c[on], (row * w + col)[on]
    far = z[tri, 0] + b * (z[tri, 1] - z[tri, 0]) + c * (z[tri, 2] - z[tri, 0])
    order = np.lexsort((tri, far, at))
    first = order[np.concatenate([[True], at[order][1:] != at[order][:-1]])] if len(order) else order
    front, share = np.full(w * h, -1), np.zeros((w * h, 3))
    front[at[first]] = tri[first]
    share[at[first]] = np.column_stack([1 - b - c, b, c])[first]
    return front.reshape(h, w), share.reshape(h, w, 3)


def shaded(p, t, n, colour, turn, middle, half, size, fine=2, tilt=0):
    """An RGB picture: `n` normals of the points, `colour(front triangles, shares)` -> their RGB; drawn `fine` times larger and evened."""
    w, h = size[0] * fine, size[1] * fine
    front, share = shot(p, t, turn, middle, half, (w, h), tilt)
    out = np.empty((h, w, 3))
    out[:] = PAPER
    on = front >= 0
    k, s = front[on], share[on]
    right, _, toward = axes(turn, tilt)
    light = -.45 * right + [0, .45, 0] + .77 * toward
    face = np.einsum('nk,nkc->nc', s, n[t[k]])
    face /= np.linalg.norm(face, axis=1, keepdims=True) + 1e-12
    back = np.einsum('nc,c->n', np.cross(p[t[k, 1]] - p[t[k, 0]], p[t[k, 2]] - p[t[k, 0]]), toward) < 0
    tone = (face @ (light / np.linalg.norm(light))) * np.where(back, -1, 1)
    out[on] = colour(k, s) * (.42 + .62 * tone.clip(0, 1))[:, None] * np.where(back, .62, 1)[:, None]
    return out.reshape(h // fine, fine, w // fine, fine, 3).mean((1, 3)).clip(0, 255).round().astype(np.uint8)
