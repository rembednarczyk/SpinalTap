"""Pieces made of nets with their own picture (ADR-0132 E8s): a net of points, and a painter asked for the colour at every texel.

A painter gets `a` and `b`, metres across and along the net from its middle and its first row, and the net's own shares `s`, `t`
(0 to 1), and answers with colours 0..255. The picture's density is the same for every piece (`DENSITY` texels a metre).
"""
from dataclasses import dataclass, field

import numpy as np
from PIL import Image

DENSITY = 1500
MARGIN = 4


@dataclass(eq=False)
class Sheet:
    """`p`: rows x columns x 3; `paint(a, b, s, t)`; `w`: rows x columns x joints or None (weights lent from what lies near)."""
    p: np.ndarray
    paint: object
    name: str = ''
    dense: float = 1.0
    flip: bool = False
    rigid: object = None
    same: object = None  # another sheet whose picture this one shares (the other boot)
    room: tuple = field(default=(0, 0, 0, 0))

    def size(self):
        """(width, height) in metres along the middle row and column."""
        along = lambda q: np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
        return max(along(self.p[k]) for k in range(len(self.p))), max(along(self.p[:, k]) for k in range(self.p.shape[1]))

    def texels(self):
        w, h = self.size()
        return tuple(max(6, int(np.ceil(v * DENSITY * self.dense))) for v in (w, h))

    def triangles(self):
        r, c = self.p.shape[:2]
        i = (np.arange(r - 1)[:, None] * c + np.arange(c - 1)).ravel()
        t = np.concatenate([np.stack([i, i + c, i + 1], 1), np.stack([i + 1, i + c, i + c + 1], 1)])
        q = self.p.reshape(-1, 3)[t]
        t = t[np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1) > 1e-10]
        return t[:, ::-1] if self.flip else t

    def shares(self):
        """Every point's place in the picture by the length of the net, so what is painted is not stretched."""
        d = np.linalg.norm(np.diff(self.p, axis=1), axis=2).mean(0)
        e = np.linalg.norm(np.diff(self.p, axis=0), axis=2).mean(1)
        s, t = (np.concatenate([[0], np.cumsum(v)]) / max(v.sum(), 1e-9) for v in (d, e))
        return np.meshgrid(s, t)


def picture(sheets, size):
    """Packs the sheets in shelves, paints them, returns the picture; every sheet knows its `room` after that."""
    own = [s for s in sheets if s.same is None]
    im = np.zeros((size, size, 3))
    x = y = tall = 0
    for s in sorted(own, key=lambda s: -s.texels()[1]):
        w, h = s.texels()
        if x + w + 2 * MARGIN > size:
            x, y, tall = 0, y + tall, 0
        if y + h + 2 * MARGIN > size:
            raise ValueError(f'the picture is too small for {s.name}: {y + h}')
        s.room = (x + MARGIN, y + MARGIN, w, h)
        gx, gy = np.meshgrid(np.arange(-MARGIN, w + MARGIN) + .5, np.arange(-MARGIN, h + MARGIN) + .5)
        gx, gy = gx.clip(.5, w - .5) / w, gy.clip(.5, h - .5) / h
        wide, high = s.size()
        im[y:y + h + 2 * MARGIN, x:x + w + 2 * MARGIN] = s.paint((gx - .5) * wide, gy * high, gx, gy)
        x, tall = x + w + 2 * MARGIN, max(tall, h + 2 * MARGIN)
    for s in sheets:
        if s.same is not None:
            s.room = s.same.room
    return Image.fromarray(im.clip(0, 255).round().astype(np.uint8)), y + tall


def joined(sheets, size):
    """(points, uv, triangles, number of the sheet of each point) of all the sheets."""
    p, uv, t, own, n = [], [], [], [], 0
    for k, s in enumerate(sheets):
        x, y, w, h = s.room
        a, b = s.shares()
        p.append(s.p.reshape(-1, 3))
        uv.append(np.stack([(x + .5 + a.ravel() * (w - 1)) / size, (y + .5 + b.ravel() * (h - 1)) / size], 1))
        t.append(s.triangles() + n)
        own.append(np.full(len(p[-1]), k))
        n += len(p[-1])
    return np.concatenate(p), np.concatenate(uv), np.concatenate(t), np.concatenate(own)


# What painters share.
def rgb(text):
    return np.array([int(text[k:k + 2], 16) for k in (1, 3, 5)], float)


def flat(a, colour):
    return np.broadcast_to(rgb(colour), (*a.shape, 3)).copy()


def lay(im, where, colour):
    im[where] = rgb(colour)
    return im


def line(a, b, points, wide):
    """Where a broken line `points` (metres) runs, `wide` metres thick."""
    out = np.zeros(a.shape, bool)
    q = np.asarray(points, float)
    for (ax, ay), (bx, by) in zip(q[:-1], q[1:]):
        dx, dy = bx - ax, by - ay
        k = (((a - ax) * dx + (b - ay) * dy) / (dx * dx + dy * dy + 1e-12)).clip(0, 1)
        out |= np.hypot(a - ax - k * dx, b - ay - k * dy) < wide / 2
    return out


def rounded(a, b, box, r):
    """Inside a box (x0, y0, x1, y1) with round corners: the distance to its edge, less than 0 outside."""
    x0, y0, x1, y1 = box
    dx, dy = np.abs(a - (x0 + x1) / 2) - (x1 - x0) / 2 + r, np.abs(b - (y0 + y1) / 2) - (y1 - y0) / 2 + r
    return r - np.hypot(dx.clip(0), dy.clip(0)) - np.minimum(np.maximum(dx, dy), 0)
