"""The hair's drawing (ADR-0132 E3b): the scalp's map of strands traced along the comb, and the tiles of the locks.

`Drawing(hair, palette)` traces every stroke over the skull with the cut's own comb, so the strands run the way the locks
lie. The cap and the skin under it read one map by the angles `lam` and `psi` of `hair.Scalp`; its alpha is the hairline.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

from headmesh import pick, rgb, spread, unit
from headmesh import smoothstep as ss

SIZE = 512  # the picture is 2 x 1: the map on the left, the locks' tiles on the right
OVER = 4
TILES = 4  # dark, middle, light, silver
LAM, PSI = (-80., 160.), (-30., 300.)  # the map's first degree and its width
STEP = .5  # cm between two points of a stroke


def share_of(lam, psi):
    return (np.asarray(lam) - LAM[0]) / LAM[1], (np.asarray(psi) - PSI[0]) / PSI[1]


def cap_uv(lam, psi):
    u, v = share_of(lam, psi)
    return np.stack([u * .5, v], 1)


def lock_uv(tile, across, along):
    """`across` from -1 to 1 over a lock, `along` from its root 0 to its tip 1."""
    return np.stack([.5 + (tile + .5 + .44 * across) / TILES / 2, np.asarray(along) * .97 + .015], 1)


def greys(pal):
    """The four tones of the head, close to each other: calm hair is two greys, with silver and shade as accents."""
    dark, mid, light = (np.array(rgb(pal[k]), float) for k in ('wlosy_ciemne', 'wlosy_srednie', 'wlosy_siwe'))
    return dark * .62 + mid * .38, dark * .32 + mid * .68, mid * .90 + dark * .10, mid * .68 + light * .32


def ink(c):
    return tuple(int(v) for v in np.clip(c, 0, 255))


class Drawing:
    def __init__(self, hair, pal):
        self.hair, self.scalp, self.seed, self.tones = hair, hair.scalp, hair.seed, greys(pal)
        self.shade = np.array(rgb(pal['wlosy_ciemne']), float)
        self.n = SIZE * OVER
        self.colour, self.alpha = self._map()

    # --- strokes over the skull
    def _paths(self, roots, steps, lean, way=1):
        """(steps + 1, N, 3): every root carried along the comb, turned by its own `lean`."""
        p, out = self.scalp.on(roots), []
        for _ in range(steps + 1):
            out.append(p)
            f = self.hair.comb(p, 0)
            side = np.cross(self.scalp.up(p), f)
            p = self.scalp.on(p + (f * np.cos(lean)[:, None] + side * np.sin(lean)[:, None]) * STEP * way)
        return np.array(out)

    def _stroke(self, draw, path, half, fill):
        """One tapering stroke: `half` its half width in cm at every point of the path."""
        up = self.scalp.up(path)
        side = unit(np.cross(np.gradient(path, axis=0), up)) * half[:, None]
        edge = np.concatenate([path + side, (path - side)[::-1]])
        u, v = share_of(*self.scalp.angles(edge))
        if np.ptp(v) < .5 and np.ptp(u) < .5:  # over the pole at the ear a stroke would cross the whole map
            draw.polygon([tuple(q) for q in (np.stack([u, v], 1) * self.n).tolist()], fill=fill)

    def _seeds(self, count, key, lam=74):
        """Roots spread evenly over the hair, the same in every build (the sphere's own spiral, a little shaken)."""
        i = np.arange(count * 2) + .5
        x = 1 - i / count
        turn = i * 2.399963 + key
        ring = np.sqrt(1 - x * x)
        d = np.stack([x, ring * np.sin(turn), ring * np.cos(turn)], 1)
        a, psi = self.scalp.angles(d + self.scalp.centre)
        keep = (np.abs(a) < lam) & (psi > self.scalp.front(a) - 6) & (psi < self.scalp.back(a) + 6)
        return self.scalp.at(a[keep], psi[keep]), np.flatnonzero(keep)

    def _map(self):
        im = Image.new('RGB', (self.n, self.n), ink(self.tones[1]))
        d = ImageDraw.Draw(im)
        # broad masses first, then the strands, then single hairs of shade and silver
        for key, count, steps, wide, tones in ((1, 520, 15, .42, (0, 1, 1, 2, 1, 2)), (2, 1500, 13, .17, (1, 2, 1, 0, 2, 1, 3)), (3, 1700, 11, .055, (3, 'shade', 2, 'shade', 0))):
            roots, name = self._seeds(count, key)
            h = np.array([[pick(self.seed, key, i, k) for k in range(4)] for i in name])
            paths = self._paths(roots, steps, .16 * (h[:, 0] - .5))
            t = np.linspace(0, 1, steps + 1)
            taper = np.sin(np.pi * t ** .8) ** .7
            for k in range(len(roots)):
                tone = tones[int(h[k, 1] * len(tones)) % len(tones)]
                fill = ink(self.shade * .8 + self.tones[0] * .2) if tone == 'shade' else ink(self.tones[tone])
                self._stroke(d, paths[:, k], wide * (.45 + .55 * h[k, 2]) * taper + .004, fill)
        return np.asarray(im.resize((SIZE * 2, SIZE * 2), Image.BOX), float), self._edge()

    def _edge(self):
        """The hairline: full hair behind it, before it strokes of uneven reach that end in points, in tufts."""
        m = SIZE
        lam, psi = (LAM[0] + LAM[1] * (np.arange(m) + .5) / m, PSI[0] + PSI[1] * (np.arange(m) + .5) / m)
        x = self.scalp.at(np.tile(lam, m), np.repeat(psi, m))
        depth = (self.scalp.depth(x)[0] + .55 * self.scalp.behind(x)).reshape(m, m)
        solid = Image.fromarray((ss(.75, 1.05, depth) * 255).astype(np.uint8)).resize((self.n, self.n), Image.BICUBIC)
        full = Image.new('L', (self.n, self.n))
        d = ImageDraw.Draw(full)
        line = self.scalp.line
        far = np.linalg.norm(line[1] - line[0])
        for key, gap, wide in ((11, .15, .13), (12, .10, .05)):
            at = np.arange(0, len(line) * far, gap)
            n = np.arange(len(at))
            h = np.array([[pick(self.seed, key, i, k) for k in range(4)] for i in n])
            tuft = np.array([pick(self.seed, key, int(a / .85), 7) for a in at])
            reach = -.85 * tuft * h[:, 0] ** .5 + .55 * h[:, 1] * (1 - tuft)  # depth of the stroke's tip, cm: below 0 on the skin
            p = line[(at / far).astype(int) % len(line)]
            reach = reach * (1 - .75 * self.scalp.behind(p))
            roots = p + (_inward(self.scalp, p)) * 1.25
            f = self.hair.comb(roots, 0)
            way = np.where((f * _inward(self.scalp, p)).sum(1) > 0, -1., 1.)
            for sg in (-1., 1.):
                k = np.flatnonzero(way == sg)
                paths = self._paths(roots[k], 12, .45 * (h[k, 2] - .5), sg)
                deep = self.scalp.depth(paths.reshape(-1, 3))[0].reshape(paths.shape[:2])
                for j, i in enumerate(k):
                    past = np.flatnonzero(deep[:, j] < reach[i])
                    end = max(2, int(past[0]) if len(past) else 5)
                    t = np.linspace(0, 1, end + 1)
                    self._stroke(d, paths[:end + 1, j], wide * (.5 + .7 * h[i, 3]) * (1 - t) ** .8 + .003, 255)
        a = np.maximum(np.asarray(full, float), np.asarray(solid, float)) / 255
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((SIZE * 2, SIZE * 2), Image.BOX), float) / 255
        return self._thin(a) if self.hair.cut['bare'] else a

    def _thin(self, a):
        """The cropped cut: on the crown the scalp shows through short hairs, less towards the sides."""
        n = SIZE * 2
        im = Image.new('L', (self.n, self.n))
        d = ImageDraw.Draw(im)
        roots, name = self._seeds(3600, 5)
        h = np.array([[pick(self.seed, 5, i, k) for k in range(2)] for i in name])
        paths = self._paths(roots, 3, .5 * (h[:, 0] - .5))
        for k in range(len(roots)):
            self._stroke(d, paths[:, k], .035 * np.array([.6, 1, .8, .1]) * (.6 + h[k, 1]), 255)
        hairs = np.asarray(im.resize((n, n), Image.BOX), float) / 255
        m = n // 4
        lam, psi = (LAM[0] + LAM[1] * (np.arange(m) + .5) / m, PSI[0] + PSI[1] * (np.arange(m) + .5) / m)
        top = self.hair.crown(self.scalp.at(np.tile(lam, m), np.repeat(psi, m))).reshape(m, m)
        top = gaussian_filter(np.kron(top, np.ones((4, 4))), 4)
        return a * (1 - top * (.62 - .5 * hairs))

    # --- what the head takes from it
    def on_skin(self, x):
        """(share of hair, its colour) at points of the skin, for `paint.skin_picture`."""
        u, v = share_of(*self.scalp.angles(x))
        at = [v * SIZE * 2 - .5, u * SIZE * 2 - .5]
        read = lambda f: map_coordinates(f, at, order=1, mode='constant')
        # by the ear a texel of the skin's picture is wider than a hair: only whole tufts there, or they break into squares
        coarse = ss(5, 3, np.asarray(x)[..., 2])
        share = read(self.alpha) * (1 - coarse) + ss(.42, .72, read(gaussian_filter(self.alpha, 6))) * coarse
        return share, np.stack([map_coordinates(self.colour[..., k], at, order=1, mode='nearest') for k in range(3)], 1)

    def picture(self):
        """uint8, 2 x 1: the scalp's map and the locks."""
        left = Image.fromarray(self.colour.round().astype(np.uint8)).resize((SIZE, SIZE), Image.BOX)
        return np.concatenate([np.asarray(left), self.locks()], 1)

    def locks(self):
        """Four tiles, the root at the top and the tip at the bottom: long strands of the next tones, thin shaded edges."""
        n, w = SIZE * 2, SIZE * 2 // TILES
        im = Image.new('RGB', (n, n))
        d = ImageDraw.Draw(im)
        shade = self.shade * .7 + self.tones[0] * .3
        for k, base in enumerate(self.tones):
            d.rectangle([k * w, 0, (k + 1) * w, n], fill=ink(base))
            near = self.tones[max(k - 1, 0)], self.tones[min(k + 1, 3)]
            for i in range(26):
                h = lambda j: pick(k, i, j)
                x, y0, long = k * w + w * h(1), n * (h(2) * .8 - .2), n * (.45 + .55 * h(3))
                t = np.linspace(0, 1, 15)
                c = x + w * .07 * spread(k, i, 5) * t + w * .02 * np.sin(4 * t + 6 * h(6))
                half = w * (.012 + .040 * h(4)) * np.sin(np.pi * t ** .8)
                fill = near[int(h(7) < .5)] * .7 + base * .3 if i % 6 else shade
                edge = np.stack([np.concatenate([c - half, (c + half)[::-1]]).clip(k * w, (k + 1) * w - 1), np.concatenate([y0 + long * t, (y0 + long * t)[::-1]])], 1)
                d.polygon([tuple(p) for p in edge.tolist()], fill=ink(fill))
            for side in (0, 1):  # one edge in deeper shade than the other: the lock lies over its neighbour
                x, s, wide = (k + side) * w, 1 - 2 * side, (.05, .11)[side]
                d.polygon([(x, 0), (x + s * w * wide, 0), (x + s * w * wide * .6, n * .6), (x + s * w * wide, n), (x, n)], fill=ink(shade))
        a = np.asarray(im, float)
        root = 1 - .22 * ss(.12, 0, np.arange(n) / n)[:, None, None]
        return np.asarray(Image.fromarray((a * root).astype(np.uint8)).resize((SIZE, SIZE), Image.BOX))


def _inward(scalp, p):
    """At points of the hairline the way along the skull into the hair."""
    e = .35
    a = [np.array(v) for v in ([e, 0, 0], [0, e, 0], [0, 0, e])]
    g = np.stack([scalp.depth(scalp.on(p + v))[0] - scalp.depth(scalp.on(p - v))[0] for v in a], 1)
    up = scalp.up(p)
    return unit(g - up * (g * up).sum(1, keepdims=True))
