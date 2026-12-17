"""The loot's own models (ADR-0119 §5, E3 part 4): not a room's detail but a prop the engine puts wherever the
simulation lays a bag, so its own file, `loot-props.glb`, built by the same scripts (`build.py`, `city_blender.py`).

The takeaway bag: what is left of a dead enemy's loot when its body is cleared away before it was searched (the
user's rule 3, 6.12: "a small bag like a box of food to take away"). Real sizes (comic realism, `docs/zasady-lokacji.md`
§9): a kraft paper carrier bag 24 x 14 x 26 cm with its top folded over once and two twisted paper handles, the noodle
pail of a takeaway sticking out of it, its flaps closed and its wire handle up. On its front and back a dark sticker:
the engine lays the strip of the rarity's neon across it (`props.ts`, `buildLootBag`). Foot on y = 0, centred.
"""
from shapes import Model

FILE = 'loot-props.glb'

W, D, H = 0.12, 0.07, 0.26


def _frustum(m, y0, y1, bottom, top, role):
    """An upright four-sided frustum centred on the axis: `bottom` and `top` its half sizes (x, z), open at the top."""
    (bx, bz), (tx, tz) = bottom, top
    lo = [(-bx, y0, -bz), (bx, y0, -bz), (bx, y0, bz), (-bx, y0, bz)]
    hi = [(-tx, y1, -tz), (tx, y1, -tz), (tx, y1, tz), (-tx, y1, tz)]
    for k in range(4):
        a, b = lo[k], lo[(k + 1) % 4]
        c, d = hi[(k + 1) % 4], hi[k]
        # Counter-clockwise seen from outside: round the axis with the bottom edge first.
        m.quad([b, a, d, c], role)


def _pail(m):
    """The noodle pail: a white frustum from inside the bag to 8 cm over its top, its four flaps folded in to a ridge
    along x, the wire handle over it."""
    y0, y1, ridge = 0.17, 0.33, 0.37
    tx, tz = 0.075, 0.055
    _frustum(m, y0, y1, (0.058, 0.042), (tx, tz), 'ac')
    # The long flaps up to the ridge, the short ones as triangles at its ends.
    m.quad([(-tx, y1, tz), (tx, y1, tz), (tx * 0.8, ridge, 0.0), (-tx * 0.8, ridge, 0.0)], 'ac')
    m.quad([(tx, y1, -tz), (-tx, y1, -tz), (-tx * 0.8, ridge, 0.0), (tx * 0.8, ridge, 0.0)], 'ac')
    m.tri((tx, y1, tz), (tx, y1, -tz), (tx * 0.8, ridge, 0.0), 'trim-light')
    m.tri((-tx, y1, -tz), (-tx, y1, tz), (-tx * 0.8, ridge, 0.0), 'trim-light')
    # The wire handle from one short side over the ridge to the other.
    pts = [(-tx - 0.004, y1 - 0.02, 0.0), (-0.06, ridge + 0.035, 0.0), (0.0, ridge + 0.05, 0.0), (0.06, ridge + 0.035, 0.0), (tx + 0.004, y1 - 0.02, 0.0)]
    for a, b in zip(pts, pts[1:]):
        m.tube(a, b, 0.0025, 'metal', seg=5)


def _handles(m):
    """Two twisted paper handles, one over each broad side, in an arch 7 cm over the folded top."""
    top = H + 0.004
    for z in (-D + 0.012, D - 0.012):
        pts = [(-0.065, top - 0.03, z), (-0.06, top + 0.04, z), (-0.025, top + 0.07, z), (0.025, top + 0.07, z), (0.06, top + 0.04, z), (0.065, top - 0.03, z)]
        for a, b in zip(pts, pts[1:]):
            m.tube(a, b, 0.004, 'rust', seg=6)


def takeaway_bag():
    """The takeaway bag (0.24 x 0.44 x 0.14): kraft paper, its top folded over, the pail out of it, a sticker each side."""
    m = Model('loot-takeaway')
    m.box(-W, W, 0.0, H - 0.03, -D, D, 'fabric-amber', bevel=0.004)
    # The fold at the top, a hair wider than the bag, and the open mouth's dark inside round the pail.
    m.box(-W - 0.002, W + 0.002, H - 0.03, H, -D - 0.002, D + 0.002, 'rust', bevel=0.002)
    m.quad([(-W + 0.004, H + 0.001, D - 0.004), (W - 0.004, H + 0.001, D - 0.004), (W - 0.004, H + 0.001, -D + 0.004), (-W + 0.004, H + 0.001, -D + 0.004)], 'dark')
    # The side gussets' creases, down the middle of each narrow side.
    for x in (-W - 0.001, W + 0.001):
        m.box(x - 0.0015, x + 0.0015, 0.02, H - 0.03, -0.004, 0.004, 'rust')
    # The stickers on both broad sides, under the strip of the rarity's neon.
    for z, s in ((D + 0.001, 1), (-D - 0.001, -1)):
        xs = (-0.085, 0.085) if s > 0 else (0.085, -0.085)
        m.quad([(xs[0], 0.115, z), (xs[1], 0.115, z), (xs[1], 0.175, z), (xs[0], 0.175, z)], 'sign-back')
    _handles(m)
    _pail(m)
    return m


MODELS = [takeaway_bag]
