"""A canvas in centimetres (ADR-0132 E3b): shapes drawn from the front (x, y) or from a side (z, y) land in the UVs.

Two pictures at once: the colour, and the shadow map (grey 128 neutral, 0 the deepest shade) that a sheet shader reads.
Drawn four times larger and averaged down, so edges are smooth and the same in every build.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from headmesh import curve

OVER = 4


class Canvas:
    def __init__(self, size, front, sides, base):
        """`front` and `sides[-1|1]` turn drawing points into (u, v) of the picture, 0..1."""
        self.size, self.n = size, size * OVER
        self.view = {'front': front, **sides}
        self.im = Image.new('RGB', (self.n, self.n), base)
        self.sh = Image.new('L', (self.n, self.n), 128)

    def _put(self, poly, value, alpha, blur, shade):
        edge = 4 + int(3 * blur)
        x0, y0 = np.maximum(np.floor(poly.min(0)).astype(int) - edge, 0)
        x1, y1 = np.minimum(np.ceil(poly.max(0)).astype(int) + edge, self.n)
        if x1 <= x0 or y1 <= y0:
            return
        mask = Image.new('L', (int(x1 - x0), int(y1 - y0)))
        ImageDraw.Draw(mask).polygon([tuple(p) for p in (poly - [x0, y0]).tolist()], fill=255)
        if blur:
            mask = mask.filter(ImageFilter.GaussianBlur(blur))
        if alpha < 1:
            mask = mask.point(lambda v: int(v * alpha))
        (self.sh if shade else self.im).paste(value, (int(x0), int(y0)), mask)

    def _sides(self, view, mirror):
        """(sign of x, view) for the shape and its mirror."""
        for sg in ((1, -1) if mirror else (1,)):
            yield sg, view if view == 'front' else view * sg

    def fill(self, pts, value, alpha=1, blur=0, mirror=False, soft=True, view='front', shade=False):
        p = curve(pts, 12, True) if soft else np.asarray(pts, float)
        for sg, v in self._sides(view, mirror):
            self._put(self.view[v](p * [sg, 1] if view == 'front' else p) * self.n, value, alpha, blur, shade)

    def shade(self, pts, value=0, **k):
        self.fill(pts, value, shade=True, **k)

    def oval(self, c, r, value, tilt=0, **k):
        t = 2 * np.pi * np.arange(40) / 40
        x, y, q = r[0] * np.cos(t), r[1] * np.sin(t), np.radians(tilt)
        self.fill(np.stack([c[0] + x * np.cos(q) - y * np.sin(q), c[1] + x * np.sin(q) + y * np.cos(q)], 1), value, soft=False, **k)

    def stroke(self, pts, width, value, alpha=1, ends=(0, 0), belly=.5, mirror=False, view='front'):
        """A pen's line `width` cm at its widest (at `belly` of its length), `ends` the share left at both ends."""
        c0 = curve(pts, 12)
        t = np.linspace(0, 1, len(c0))
        grow = ends[0] + (1 - ends[0]) * np.sin(np.pi / 2 * np.minimum(t / belly, 1))
        fall = ends[1] + (1 - ends[1]) * np.sin(np.pi / 2 * np.minimum((1 - t) / (1 - belly), 1))
        h = (width / 2 * np.where(t < belly, grow, fall))[:, None]
        for sg, v in self._sides(view, mirror):
            c = c0 * [sg, 1] if view == 'front' else c0
            g = np.gradient(c, axis=0)
            g = np.stack([-g[:, 1], g[:, 0]], 1) / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
            to = self.view[v]
            self._put(np.vstack([to(c + g * h), to(c - g * h)[::-1]]) * self.n, value, alpha, 0, False)

    def out(self):
        """(colour, shadow map) at the final size, float arrays 0..255."""
        n = self.size
        small = self.sh.filter(ImageFilter.GaussianBlur(OVER * .8)).resize((n, n), Image.BOX)
        return np.asarray(self.im.resize((n, n), Image.BOX), float), np.asarray(small, float)
