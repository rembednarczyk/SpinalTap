"""Drawn cells of a close-up's skin the source car does not carry (`city_vehicle_looks`, the coordinator's review of
4.12): the wheel's face as a Fuchs rim, a gauge's dial, the seats' pleated leather and the floor's carpet. Float
RGB images (0..1), drawn at four times their size and filtered down (supersampling), deterministic.

The Fuchs rim of the 911 (forged, 1966 onwards; the 930's 7J and 8J x 15): five spokes shaped as leaves, narrow at
the hub, widest half way out and flaring into the rim's lip, their raised faces polished, the recessed fields
between them black; a polished lip round them, the centre cap and five wheel nuts between the spokes. The
dial: black, white ticks over 270 degrees, the needle orange, a bright bezel, as the 930's five round VDO
instruments.

Usage: from city_vehicle_looks; `python3 -I tools/city_vehicle_trims.py` runs the self-test.
"""
import numpy as np
from PIL import Image

SUPER = 4
# The rim's share of the wheel's radius (`city_vehicle_looks.RIM`): the tyre's sidewall outside it.
RIM = 0.62


def _polar(size):
    """Radius (1 at the image's edge mid) and angle (0 to the right, up positive) of each texel, supersampled."""
    n = size * SUPER
    c = (np.arange(n) + 0.5) / n * 2 - 1
    x, y = np.meshgrid(c, -c)
    return np.hypot(x, y), np.arctan2(y, x)


def _down(img, size):
    return np.asarray(Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((size, size), Image.BOX)).astype(np.float64) / 255


def _paint(img, mask, color):
    img[mask] = color


def fuchs(size=256, rim=RIM):
    """The wheel's outer face: the tyre's sidewall from `rim` out, the Fuchs rim within (see the module's text)."""
    r, a = _polar(size)
    img = np.zeros(r.shape + (3,))
    img[:] = 0.09
    _paint(img, (r > rim) & (r < rim + 0.035), 0.13)
    lip_in, hub = 0.9 * rim, 0.3 * rim
    # The black fields, the spokes over them: a leaf's half width (in radii) along its length t (0 hub, 1 lip).
    _paint(img, r <= rim, 0.05)
    t = np.clip((r - hub) / (lip_in - hub), 0, 1)
    half = rim * (0.11 + 0.15 * np.sin(np.pi * np.clip(t, 0, 1)) ** 0.7 + 0.6 * np.clip((t - 0.78) / 0.22, 0, 1) ** 2)
    k = np.round((a - np.pi / 2) / (2 * np.pi / 5))
    off = np.abs(a - np.pi / 2 - k * 2 * np.pi / 5) * np.maximum(r, 1e-6)
    spoke = (r > hub * 0.8) & (r < lip_in) & (off < half)
    # Polished, brightest along the leaf's raised middle, an inked edge round it.
    ridge = 1 - off / np.maximum(half, 1e-6)
    img[spoke] = (0.52 + 0.3 * ridge[spoke])[:, None] * np.array([1.0, 1.0, 1.03])
    _paint(img, spoke & (off > half - 0.012 * rim), 0.22)
    # The lip, its inner edge dark; the hub's ring, the centre cap, the five nuts between the spokes.
    _paint(img, (r >= lip_in) & (r <= rim), 0.8)
    _paint(img, (r >= lip_in) & (r < lip_in + 0.02 * rim), 0.3)
    _paint(img, (r > rim - 0.015 * rim) & (r <= rim), 0.35)
    _paint(img, r < hub, 0.7)
    _paint(img, r < 0.55 * hub, 0.08)
    _paint(img, (r > 0.5 * hub) & (r < 0.55 * hub), 0.75)
    for i in range(5):
        b = np.pi / 2 + (i + 0.5) * 2 * np.pi / 5
        d = np.hypot(r * np.cos(a) - 0.78 * hub * np.cos(b), r * np.sin(a) - 0.78 * hub * np.sin(b))
        _paint(img, d < 0.13 * hub, 0.25)
        _paint(img, d < 0.09 * hub, 0.6)
    return _down(img, size)


def dial(size=128):
    """A round instrument's face: the bezel, the black face, ticks over 270 degrees (the major ones longer), the
    needle at a third of its sweep and its hub."""
    r, a = _polar(size)
    img = np.zeros(r.shape + (3,))
    img[:] = 0.03
    _paint(img, r > 0.86, 0.72)
    _paint(img, (r > 0.86) & (r < 0.9), 0.3)
    # The sweep from 225 degrees clockwise to -45; ticks every 7.5 degrees, majors every 30.
    sweep = np.mod(np.radians(225) - a, 2 * np.pi)
    on = sweep <= np.radians(270) + 1e-9
    step = np.radians(7.5)
    near = np.abs(sweep - np.round(sweep / step) * step) * r
    major = np.abs(sweep - np.round(sweep / (4 * step)) * 4 * step) * r
    _paint(img, on & (r > 0.7) & (r < 0.8) & (near < 0.012), 0.92)
    _paint(img, on & (r > 0.6) & (r < 0.8) & (major < 0.022), 0.95)
    _paint(img, on & (r > 0.47) & (r < 0.53) & (major < 0.03), 0.8)
    needle = np.radians(225) - np.radians(90)
    along = r * np.cos(a - needle)
    across = np.abs(r * np.sin(a - needle))
    img[(along > -0.1) & (along < 0.74) & (across < 0.025)] = (0.98, 0.45, 0.1)
    _paint(img, r < 0.09, 0.35)
    return _down(img, size)


def leather(size=128, color=(0.36, 0.2, 0.12)):
    """Pleated leather: bands along v (a seat's length), each rounded (lighter in its middle), a dark seam between."""
    n = size * SUPER
    u = (np.arange(n) + 0.5) / n
    band = np.mod(u * 8, 1)
    shade = 0.82 + 0.22 * np.sin(np.pi * band) - 0.35 * (band < 0.06)
    img = np.repeat(np.repeat(shade[None, :, None], n, 0), 3, 2) * np.asarray(color)
    return _down(img, size)


def carpet(size=64, color=(0.13, 0.12, 0.11)):
    """Loop-pile carpet: its colour with a fine, fixed speckle (a hash of the texel, no random state)."""
    i, j = np.meshgrid(np.arange(size), np.arange(size))
    h = ((i * 73856093) ^ (j * 19349663)) % 97 / 97.0
    return np.asarray(color) * (0.85 + 0.3 * h)[..., None]


if __name__ == '__main__':
    f = fuchs(64)
    assert f.shape == (64, 64, 3)
    # The tyre dark at the edge, the lip bright, a spoke bright straight up, a field dark between two spokes.
    assert f[32, 1].max() < 0.2 and f[32 - int(0.6 * 32), 32].max() > 0.5, (f[32, 1], f[32 - int(0.6 * 32), 32])
    assert f[32 - int(0.4 * 32), 32].max() > 0.45
    b = np.radians(90 + 36)
    y, x = 32 - int(0.4 * 32 * np.sin(b)), 32 + int(0.4 * 32 * np.cos(b))
    assert f[y, x].max() < 0.15, f[y, x]
    d = dial(64)
    assert d[32, 32].max() < 0.5 and d[1, 32].max() > 0.5
    assert leather(32).shape == (32, 32, 3) and carpet(16).max() < 0.2
    print('ok')
