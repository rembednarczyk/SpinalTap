"""Seki's whole body under her clothes, in one net without a hole (ADR-0132 E14a): trunk, arms, hands, legs and feet, open only at the neck.

Her own file keeps of the skin what the clothes show. The rest comes from two figures on the same skeleton: `base-female.vrm` (CC0) gives the
trunk, the arms and the legs, and the same hands as hers; `mori.vrm` the feet, whose first ring is the other's ankle. The field of `shape.py` moves
them as it moved the clothes, then the tables below bring the outline to the drawing's under the clothes of today (#2262).

The game does not draw this net yet: the file carries it in a mesh no node uses (`Figure.unseen`). The skin has a material of its own
with two pictures, the colour and the shade map (`bodylines.py`); the layer's three colours lie in an unused corner of the picture without a role.
"""
import os

import numpy as np
from scipy.interpolate import PchipInterpolator
from PIL import Image
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.sparse import coo_matrix
from scipy.spatial import ConvexHull, cKDTree

import baselayer
import bodylines
import glb
import kneepads
import over
import paint
import shape
import zones
from merged import REST
from model import HERE, Figure, Part, normals, unit
from shape import soft

MODELS = os.path.join(HERE, '..', '..', '..', '..', 'packages', 'app', 'public', 'models')
MESH = 'Cialo.baked'
LAYER = 0            # the layer's number in the order of what she wears: under every garment
SIZE = 2048          # the body's own picture, pixels a side: a line of 2 mm is two or three of them
MAP = 1024           # its shade map: an edge in it is found between two texels, so half the size is as sharp
METRES = 1.35        # of the body across the whole picture, by the median of the net's edges
OF_HANDS = 10        # added to the places in the picture that are her own hands': those stay where they are
SOLE = .019          # metres from the floor to a bare foot inside the boot
FOOT_LONG, FOOT_WIDE = 1.06, 1.06
# Height: (half the width, front, back) of the trunk in millimetres: the drawing's widths, kept inside today's clothes.
TRUNK = {.79: (168, -93, 101.5), .815: (167, -94, 111.5), .84: (166, -96, 116), .87: (161, -93, 114), .90: (151, -98, 97), .93: (139, -108, 80), .96: (128, -115, 62), .99: (117, -122, 60),
         1.02: (113, -128, 56), 1.05: (113, -132, 51), 1.08: (114, -137, 48), 1.11: (117, -144, 50), 1.14: (125, -153, 59), 1.17: (133, -158, 68), 1.20: (140, -147, 76), 1.23: (146, -115, 79), 1.26: (150, -87, 78)}
# Height: (the middle from the body's, width, front, back) of a leg in millimetres.
LEG = {.14: (73, 64, -6, 71), .19: (77, 70, -6, 75), .24: (82, 84, -10, 86), .29: (85, 100, -13, 96), .34: (87, 105, -15, 102), .39: (86, 106, -18, 100), .44: (81, 103, -22, 91),
       .49: (80, 101, -37, 79), .54: (80, 106, -50, 75), .59: (84, 118, -63, 73), .64: (88, 131, -78, 76), .69: (90, 143, -90, 81), .74: (91, 150, -93, 85), .765: (90, 154, -92, 89.5), .79: (90, 158, -93, 101.5)}
# Height: how much less the back (and by `AHEAD` of it the front) stands out at the sides: the seat is round, not as wide as the hips.
SIDES = {.745: 0, .79: 10, .815: 15, .845: 17, .87: 13, .90: 6, .93: 0}
AHEAD = .35
LEAST = .0012        # metres between the skin and the cloth over it
MOST_IN = .008       # what stands out further stands beside the cloth there, not under it
CROTCH = .020        # metres the legs part lower than on the other figure, before the outline is drawn
FORK = .031          # metres more after it, between the thighs only: the lower part is as high as on the sheet
IN_BOOT = .215       # under it the trousers' hem is pressed in the cuff of the boot, which is wider
GAP = {.70: .0380, .73: .0345, .75: .0300, .765: .0235, .776: .0180}  # the widest the thighs stand apart under the fork, by height
NECK_FROM = 1.298, 1.318   # from here up the neck is her own, a hair under it
AWAY = 256, 192, 144, 112, 88, 64, 48, 32, 20  # pixels between the body's corner of a shared picture and what the game draws, as many as there is room for: the small copies of a picture blend neighbours
UNDER_IT = .0004


def taken(path, which):
    """The skin of a model's body, points in one place joined: (p, joints by name, weights, triangles, uv of every corner)."""
    g = glb.Glb(os.path.join(MODELS, path))
    node = next(n for n in g.json['nodes'] if 'mesh' in n and g.json['meshes'][n['mesh']]['name'].startswith('Body'))
    names = np.array([g.json['nodes'][j]['name'] for j in g.json['skins'][node['skin']]['joints']])
    skins = [q for q in g.json['meshes'][node['mesh']]['primitives'] if 'SKIN' in g.json['materials'][q['material']]['name']]
    p, j, w, uv = (g.array(skins[0]['attributes'][k]) for k in ('POSITION', 'JOINTS_0', 'WEIGHTS_0', 'TEXCOORD_0'))
    t = np.concatenate([g.array(skins[k]['indices']).reshape(-1, 3) for k in which]).astype(int)
    return p.astype(float), names[j.astype(int)], w.astype(float), t, uv.astype(float)[t]


def her_hands(rows, skin):
    """The hands are the same net as hers, so they take her places in the picture: a triangle those of hers that lies where it does."""
    p, j, w, t, uv = rows
    q, own = p[t], skin.p[skin.t]
    far, k = cKDTree(own.mean(1)).query(q.mean(1))
    uv = uv.copy()
    for i in np.flatnonzero(far < .0008):
        near = np.linalg.norm(q[i][:, None] - own[k[i]][None], axis=2).argmin(1)
        uv[i] = skin.uv[skin.t[k[i]][near]] % 1 + OF_HANDS
    return p, j, w, t, uv


def joined(*rows):
    """Nets as one; points nearer than 0.1 mm are one point."""
    first = np.cumsum([0] + [len(r[0]) for r in rows])
    p, j, w = (np.concatenate([r[k] for r in rows]) for k in range(3))
    t, uv = np.concatenate([r[3] + o for r, o in zip(rows, first)]), np.concatenate([r[4] for r in rows])
    used, t = np.unique(t, return_inverse=True)
    p, j, w, t = p[used], j[used], w[used], t.reshape(-1, 3)
    _, at, own = np.unique(np.round(p / 1e-4).astype(int), axis=0, return_index=True, return_inverse=True)
    t = own.ravel()[t]
    whole = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
    return p[at], j[at], w[at], t[whole], uv[whole]


def edges_of(t):
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
    e, n = np.unique(e, axis=0, return_counts=True)
    return e, n


def rim_of(t):
    """Points on an edge with one triangle only."""
    e, n = edges_of(t)
    return np.unique(e[n == 1])


def with_feet(body, foot):
    """The other figure's feet hung on this one's ankles: the same ring of points, the sole brought up to the boot's."""
    p, j, w, t, uv = joined(foot)
    q, edge = p[rim_of(t)], body[0][rim_of(body[3])]
    for side in (-1, 1):
        mine, its = edge[(edge[:, 0] * side > 0) & (edge[:, 1] < .2)], q[q[:, 0] * side > 0]
        assert len(mine) == len(its) == 14, (len(mine), len(its))
        on = np.flatnonzero(p[:, 0] * side > 0)
        x = p[on] - its.mean(0)
        low = x[:, 1].min()
        down = soft(-x[:, 1], .005, .050)
        x[:, 1] *= 1 + ((SOLE - mine[:, 1].mean()) / low - 1) * soft(-x[:, 1], 0, .06)
        x[:, 2] *= 1 + (FOOT_LONG - 1) * down
        x[:, 0] *= 1 + (FOOT_WIDE - 1) * down
        x += mine.mean(0)
        d, k = cKDTree(mine).query(x)
        x = np.where((d < .0012)[:, None], mine[k], x)
        p[on] = x
    return joined(body, (p, j, w, t, uv))


def slice_at(p, t, y):
    q = p[t] - [0, y, 0]
    out = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        u, v = q[:, a], q[:, b]
        k = (u[:, 1] < 0) != (v[:, 1] < 0)
        out.append((u + (v - u) * (-u[:, 1] / np.where(k, v[:, 1] - u[:, 1], 1))[:, None])[k])
    return np.concatenate(out)[:, [0, 2]]


def between(y, at, rows):
    return PchipInterpolator(at, rows)(y.clip(at[0], at[-1]))


def drawn(p, t):
    """The outline brought to the tables: at every height the body's own sides, front and back go to theirs, and all between with them."""
    y, side = p[:, 1], np.where(p[:, 0] < 0, -1., 1.)
    x, z = np.abs(p[:, 0]), p[:, 2]
    at = np.arange(.79, 1.261, .01)
    now = np.array([(np.abs(c[:, 0]).max(), *(c[np.abs(c[:, 0]) < .12, 1].min(), c[np.abs(c[:, 0]) < .12, 1].max())) for c in (slice_at(p, t, h) for h in at)])
    own, aim = between(y, at, now), between(y, np.array(list(TRUNK)), np.array(list(TRUNK.values())) / 1000)
    arm = soft(x, .112, .150) * soft(y, 1.17, 1.215)
    top = (1 - soft(y, 1.25, 1.295)) * (1 - arm)
    wide = top * (1 - soft(y, 1.17, 1.215))  # higher up the arms begin
    tx, tz = x * (1 + (aim[:, 0] / own[:, 0] - 1) * wide), z + (aim[:, 1] + (z - own[:, 1]) * (aim[:, 2] - aim[:, 1]) / (own[:, 2] - own[:, 1]) - z) * top
    less = between(y, np.array(list(SIDES)), np.array(list(SIDES.values())) / 1000) * soft(x, .080, .135)
    tz += less * np.where(z < 0, AHEAD, -1) * soft(np.abs(z), .010, .050)
    at = np.arange(.14, .791, .01)
    now = np.array([(c[:, 0].min(), c[:, 0].max(), c[:, 1].min(), c[:, 1].max()) for c in (np.abs(c) * [1, 0] + c * [0, 1] for c in (c[c[:, 0] < 0] for c in (slice_at(p, t, h) for h in at)))])
    own, aim = between(y, at, now), between(y, np.array(list(LEG)), np.array([(m - w / 2, m + w / 2, f, b) for m, w, f, b in LEG.values()]) / 1000)
    foot = soft(y, .085, .14)
    lx = x + (aim[:, 0] + (x - own[:, 0]) * (aim[:, 1] - aim[:, 0]) / (own[:, 1] - own[:, 0]) - x) * foot
    lz = z + (aim[:, 2] + (z - own[:, 2]) * (aim[:, 3] - aim[:, 2]) / (own[:, 3] - own[:, 2]) - z) * foot
    lx += (1 - foot) * ((aim[:, 0] + aim[:, 1]) / 2 - (own[:, 0] + own[:, 1]) / 2)
    k = soft(y, .745, .825)
    low = np.where(x < 1e-4, x, lx)
    return np.stack([side * (low * (1 - k) + tx * k), y, lz * (1 - k) + tz * k], 1)


def lowered(p):
    x, y = np.abs(p[:, 0]), p[:, 1]
    return p - np.stack([0 * y, CROTCH * (1 - soft(x, .004, .050)) * (1 - soft(y, .815, .890)) * soft(y, .700, .800), 0 * y], 1)


def forked(p):
    """The place where the legs part brought down; the thighs' outline, the trunk's and the seat's stay."""
    x, y = np.abs(p[:, 0]), p[:, 1]
    return p - np.stack([0 * y, FORK * (1 - soft(x, .012, .055)) * (1 - soft(y, .808, .900)) * soft(y, .690, .806) * (1 - soft(p[:, 2], .050, .095)), 0 * y], 1)


def closed(p, t):
    """Just under the fork the thighs are as near as `GAP` allows: only their inner sides move, and the fork ends in an arc."""
    at = np.arange(.700, .7761, .002)
    own = np.array([np.abs(c[np.abs(c[:, 0]) < .2, 0]).min() for c in (slice_at(p, t, h) for h in at)])
    x, y = np.abs(p[:, 0]), p[:, 1]
    more = (np.interp(y, at, own) - np.interp(y, list(GAP), list(GAP.values())) / 2).clip(0) * soft(y, .690, .705) * (1 - soft(y, .776, .784))
    return p - np.stack([np.sign(p[:, 0]) * np.minimum(more * (1 - soft(x, .020, .055)), x), 0 * y, 0 * y], 1)


def spread(t, n):
    """A point's mean over its neighbours, as a matrix."""
    e, _ = edges_of(t)
    m = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
    return m.multiply(1 / np.asarray(m.sum(1))).tocsr()


def taut(p, t):
    """Under the layer the body is as cloth shows it, plain: behind, the lower part runs straight over the middle, then all of it is evened."""
    low, high = baselayer.under(p)
    levels = np.arange(.775, .945, .01)
    turns = np.radians(np.arange(-180, 181, 5.))
    rows = []
    for y in levels:
        c = slice_at(p, t, y)
        c = c[np.abs(c[:, 0]) < .19]
        h = c[ConvexHull(c).vertices]
        a, b = h, np.roll(h, -1, 0)
        d = np.stack([np.sin(turns), np.cos(turns)], 1)
        e = b - a
        cross = d[:, None, 0] * e[None, :, 1] - d[:, None, 1] * e[None, :, 0]
        cross = np.where(np.abs(cross) < 1e-12, 1e-12, cross)
        s = (a[:, 0] * e[:, 1] - a[:, 1] * e[:, 0]) / cross
        u = (a[None, :, 0] * d[:, None, 1] - a[None, :, 1] * d[:, None, 0]) / cross
        rows.append(np.where((u >= -1e-9) & (u <= 1 + 1e-9) & (s > 0), s, 0).max(1))
    x, y, z = p.T
    turn, r = np.arctan2(x, z), np.hypot(x, z) + 1e-9
    out = map_coordinates(np.array(rows), [(y - levels[0]) / .01, (np.degrees(turn) + 180) / 5], order=1, mode='nearest')
    k = low * soft(y, .785, .815) * soft(z, 0, .03) * (1 - soft(np.abs(x), .055, .095))
    far = r + (np.maximum(out, r) - r) * k
    p = p.copy()
    p[:, 0], p[:, 2] = x / r * far, z / r * far
    low = low * (1 - soft(np.abs(p[:, 0]), .060, .100))  # the sides are smooth as they are
    return evened(evened(p, t, low, 24), t, high, 10)


def evened(p, t, much, rounds):
    """In and out again: small forms go, the size stays."""
    near, p = spread(t, len(p)), p.copy()
    for _ in range(rounds):
        for step in (.60, -.62):
            p += step * much[:, None] * (near @ p - p)
    return p


def pressed(p, figure, field, most=MOST_IN):
    """How much nearer than `LEAST` under the cloth, or over it, every place of the skin is, and its way in."""
    tops, legs = figure.part('Tops'), figure.part('Bottoms')
    arm = [figure.where(k) for k in ('L_UpperArm', 'L_LowerArm', 'L_Hand')]
    much, way = np.zeros(len(p)), np.zeros((len(p), 3))
    x, y = np.abs(p[:, 0]), p[:, 1]
    cx, cz = field.axis_now(y)
    for i in range(len(p)):
        s = -1 if p[i, 0] < 0 else 1
        if y[i] > 1.12 and x[i] > .17:
            by, bz = (np.interp(x[i], [abs(q[0]) for q in arm], [q[k] for q in arm]) for k in (1, 2))
            o, cloths = np.array([p[i, 0], by, bz]), (tops,)
        elif y[i] < .83:
            o, cloths = np.array([s * cx[i], y[i], cz[i]]), (legs,)
        else:
            o, cloths = np.array([0, y[i], -.02]), (legs, tops) if y[i] < 1.0 else (tops,)
        if y[i] < IN_BOOT or y[i] > 1.29:
            continue
        d = p[i] - o
        r = np.linalg.norm(d)
        way[i] = -d / (r + 1e-9)
        hit = min(kneepads.hit(o, -way[i], c.p, c.t) for c in cloths)
        if np.isfinite(hit):
            much[i] = max(r - (hit - LEAST), 0)
    much[much > most] = 0
    return much, way


def inside(p, t, figure, field):
    """No skin nearer than `LEAST` under the cloth: what is over goes in, and its neighbours some of the way."""
    much, way = pressed(p, figure, field)
    near = spread(t, len(p))
    k = much
    for _ in range(5):  # a wide shallow dent, not a fold of the cloth printed on the skin
        k = np.maximum(.6 * much, .5 * k + .5 * (near @ k))
    return p + way * k[:, None], much


def own_neck(p, figure):
    """Her own neck's surface from the collarbones up."""
    skin, c = figure.part('Body_00_SKIN'), figure.where('C_Neck')
    p = p.copy()
    k = soft(p[:, 1], *NECK_FROM) * (np.hypot(p[:, 0], p[:, 2] - c[2]) < .09)
    for i in np.flatnonzero(k):
        o = np.array([0, p[i, 1], c[2]])
        d = p[i] - o
        r = np.linalg.norm(d)
        hit = kneepads.hit(o, d / r, skin.p, skin.t)
        if np.isfinite(hit) and abs(hit - r) < .025:
            p[i] = o + d / r * (r + (hit - UNDER_IT - r) * k[i])
    return p


def split(p, j, w, t, uv, lines, cut):
    """New points on the edges `cut` names ({(a, b): share of the way from a to b}, a < b), every triangle on both sides divided, so no hole opens."""
    keys = list(cut)
    new = {e: len(p) + i for i, e in enumerate(keys)}
    a, b = np.array(keys).T
    s = np.array([cut[e] for e in keys])[:, None]
    p = np.concatenate([p, p[a] + (p[b] - p[a]) * s])
    lines = np.concatenate([lines, lines[a] + (lines[b] - lines[a]) * s])
    j = np.concatenate([j, np.empty((len(keys), 4), j.dtype)])
    w = np.concatenate([w, np.zeros((len(keys), 4))])
    for i, (e, k) in enumerate(zip(keys, s[:, 0])):
        both = {}
        for c, share in ((e[0], 1 - k), (e[1], k)):
            for bone, v in zip(j[c], w[c]):
                both[bone] = both.get(bone, 0) + v * share
        best = sorted(both.items(), key=lambda v: -v[1])[:4]
        best += [(best[0][0], 0.)] * (4 - len(best))
        j[len(p) - len(keys) + i], w[len(p) - len(keys) + i] = zip(*best)
    w /= w.sum(1, keepdims=True)
    rows, places = [], []
    for tri, c in zip(t.tolist(), uv):
        names, q = [], []
        for i in range(3):
            m, n = tri[i], tri[(i + 1) % 3]
            e = (min(m, n), max(m, n))
            names.append(m)
            q.append(c[i])
            if e in new:
                k = cut[e] if m < n else 1 - cut[e]
                names.append(new[e])
                q.append(c[i] + (c[(i + 1) % 3] - c[i]) * k)
        if len(names) == 3:
            pieces = [(0, 1, 2)]
        else:
            fresh = [i for i, v in enumerate(names) if v >= len(p) - len(keys)]
            n = len(names)
            if n == 4:
                f = fresh[0]
                pieces = [(f, (f + 1) % 4, (f + 2) % 4), (f, (f + 2) % 4, (f + 3) % 4)]
            elif n == 5:  # the corner between the two new points, and the rest as two
                f = next(f for f in fresh if (f + 2) % 5 in fresh)
                a, b, c_, d, e_ = (f + i for i in range(5))
                one = np.linalg.norm(p[names[f]] - p[names[d % 5]])
                two = np.linalg.norm(p[names[c_ % 5]] - p[names[e_ % 5]])
                pieces = [(a, b, c_)] + ([(a, c_, d), (a, d, e_)] if one < two else [(c_, d, e_), (c_, e_, a)])
            else:
                f = fresh[0]
                pieces = [(f, f + 1, f + 2), (f + 2, f + 3, f + 4), (f + 4, f + 5, f), (f, f + 2, f + 4)]
        for piece in pieces:
            rows.append([names[i % len(names)] for i in piece])
            places.append([q[i % len(names)] for i in piece])
    return p, j, w, np.array(rows), np.array(places), lines


def finer(net, longest):
    """The same surface with no edge longer than `longest(points)` gives at its ends and its middle, metres."""
    for _ in range(4):
        p, t = net[0], net[3]
        e, _n = edges_of(t)
        a, b = p[e[:, 0]], p[e[:, 1]]
        e = e[np.linalg.norm(a - b, axis=1) > np.min([longest(a), longest((a + b) / 2), longest(b)], axis=0)]
        if not len(e):
            break
        net = split(*net, {tuple(v): .5 for v in e.tolist()})
    return net


def sheet(part, flesh, hands, skin, rims):
    """The body's two pictures in the skin's own layout: the colour with the drawing on it, the hands' as the game has them, and the shade map."""
    c = over.Canvas(part, SIZE)
    c.a[..., :3], c.a[..., 3] = flesh, 255
    texel = METRES / SIZE
    mine = hands[c.triangle]
    old = np.asarray(skin.convert('RGB').resize((SIZE, SIZE), Image.LANCZOS)).astype(float)
    c.lay(mine, old[c.row[mine], c.col[mine]])
    c.lay(slice(None), c.colour * bodylines.colours(c.p, unit(c.n), texel, rims))
    c.done()
    colour, part.image = part.image, Image.new('RGBA', (MAP, MAP), (bodylines.NEUTRAL,) * 3 + (255,))
    c = over.Canvas(part)
    c.lay(slice(None), np.repeat(bodylines.levels(c.p, unit(c.n), METRES / MAP)[:, None], 3, 1))
    c.done()
    return colour, part.image


def in_game(figure):
    """A trial (`build.py --dlonie`): the same drawing on the hands, the forearms and the neck the game draws today. Their picture stays the
    face's too, the shade map is theirs alone: with one on the face's material the hair would throw no shade on it (`fringe-shade.ts`)."""
    part = figure.parts['cialo']
    old = part.image
    c = over.Canvas(part)
    c.lay(slice(None), c.colour * bodylines.colours(c.p, unit(c.n), METRES / SIZE, bodylines.nails(part.p, part.t, part.uv)))
    c.done()
    for q in figure.parts.values():
        if q.image is old:
            q.image = part.image
    shade = Part(part.p, part.n, part.uv, part.j, part.w, part.t, Image.new('RGBA', (MAP, MAP), (bodylines.NEUTRAL,) * 3 + (255,)))
    c = over.Canvas(shade)
    c.lay(slice(None), np.repeat(bodylines.levels(c.p, unit(c.n), METRES / MAP)[:, None], 3, 1))
    c.done()
    part.n = bodylines.unlined(part.p, unit(part.n))
    part.shade, part.name = shade.image, f'Dlonie_{part.name}'


def made(figure, field, base):
    """The body's two parts: the skin and the layer on it, `extras` with the zones' runs of triangles."""
    body = joined(taken('base-female.vrm', (0,)), her_hands(taken('base-female.vrm', (2,)), Figure(base).part('Body_00_SKIN')))
    p, j, w, t, uv = with_feet(body, taken('mori.vrm', (1,)))
    e, n = edges_of(t)
    assert (n == 1).sum() == 18 and n.max() == 2, 'the body has a hole'
    p = shape.figured(field(p))
    p = drawn(lowered(p), t)
    p = forked(drawn(taut(p, t), t))
    p = evened(p, t, baselayer.under(p)[0] * (1 - soft(np.abs(p[:, 0]), .045, .085)) * (1 - soft(p[:, 1], .840, .880)) * (1 - soft(p[:, 2], .070, .100)), 16)
    p = closed(p, t)
    p, pushed = inside(p, t, figure, field)
    p = own_neck(p, figure)
    plain = p, j, w, t
    net = finer((p, j, w, t, uv, normals(p, t)), baselayer.fine)  # the new points lie in the old triangles, so they take the old normals' mean
    net = *net[:5], np.concatenate([baselayer.borders(net[0]), net[5]], 1)
    for i in range(net[5].shape[1] - 3):
        v, (e, _n) = net[5][:, i], edges_of(net[3])
        e = e[v[e[:, 0]] * v[e[:, 1]] < 0]
        if len(e):
            old, share = len(net[0]), baselayer.crossing(*net[0][e.T], i).clip(.04, .96)
            net = split(*net, {tuple(q): float(s) for q, s in zip(e.tolist(), share)})
            net[5][old:, i:-3] = baselayer.borders(net[0][old:])[:, i:]
            net[5][old:, i] = 0
    p, j, w, t, uv, f = net
    f, n = f[:, :-3], f[:, -3:] / np.linalg.norm(f[:, -3:], axis=1, keepdims=True)
    kind = baselayer.kind(f[t].mean(1))
    skin = figure.part('Body_00_SKIN')
    d, k = cKDTree(skin.p).query(p)
    own = d < .0012
    n[own] = skin.n[k[own]]
    number = {figure.names[i]: k for k, i in enumerate(figure.joints)}
    j = np.array([[number[b] for b in row] for row in j.tolist()])
    figure.plain = plain[0], np.array([[number[b] for b in row] for row in plain[1].tolist()]), *plain[2:]  # for what is cut by the body: `wardrobe.py`
    print(f'ciało: {len(t)} trójkątów, {len(p)} punktów, {int((pushed > 0).sum())} cofniętych pod ubranie, najwięcej {pushed.max() * 1000:.1f} mm')
    return painted(figure, kind, p, n, j, w, t, uv)


def painted(figure, kind, p, n, j, w, t, uv):
    zone = zones.of(p[t].mean(1))
    own = over.Canvas(figure.part('Body_00_SKIN'))
    flesh = np.median(own.colour[np.abs(own.p[:, 0]) > .36], axis=0)

    def part(which, places):
        rows = np.flatnonzero(which)
        rows = rows[np.argsort(zone[rows], kind='stable')]
        corner = np.concatenate([t[rows].reshape(-1, 1), np.round(places[rows].reshape(-1, 2), 6)], 1)
        u, back = np.unique(corner, axis=0, return_inverse=True)
        at = u[:, 0].astype(int)
        q = Part(p[at], n[at], u[:, 1:], j[at], w[at], back.reshape(-1, 3), mesh=MESH)
        q.extras = {'strefy': zones.runs(zone[rows])}
        return q

    bare = part(kind == 0, uv)
    hands = (bare.uv[bare.t] > OF_HANDS / 2).all((1, 2))
    bare.uv = np.where(bare.uv > OF_HANDS / 2, bare.uv - OF_HANDS, bare.uv)
    skin = figure.part('Body_00_SKIN')
    canvas = Part(bare.p, bare.n, bare.uv, bare.j, bare.w, bare.t, Image.new('RGBA', (SIZE, SIZE)))
    bare.image, bare.shade = sheet(canvas, flesh, hands, skin.image, bodylines.nails(bare.p, bare.t, bare.uv))
    bare.n = bodylines.unlined(bare.p, unit(bare.n))
    bare.name = f'Cialo_{skin.name}'  # a material of its own: the card gets its pictures when something draws it, not before
    bare.two = True  # as her skin is: of one side only, the game gives it a hull three millimetres out, and the outline is twice as thick and the gaps between the fingers black
    layer = part(kind > 0, np.repeat(np.stack([kind, 0 * kind], 1)[:, None], 3, 1).astype(float))
    layer.extras['warstwa'] = LAYER
    return [bare, layer]


def corner(figure, name, sizes):
    """(x, y, side): the largest free square of `sizes` in the picture of a material, as far as it can lie from every place some part uses."""
    parts = [q for q in figure.parts.values() if name in q.name]
    used = np.any([over.Canvas(q).on for q in parts], axis=0)
    far = distance_transform_edt(~used)
    for away in AWAY:
        much = np.pad((far <= away).astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
        for size in sizes:
            full = much[size:, size:] - much[:-size, size:] - much[size:, :-size] + much[:-size, :-size]
            y, x = np.unravel_index(full.argmin(), full.shape)
            if full[y, x] == 0:
                print(f'{name}: {size} px w ({x}, {y}), {away} px od najbliższego użytego miejsca')
                return int(x), int(y), size
    raise ValueError(f'{name}: no room in the picture')


def patched(figure, body, film=paint.film):
    """The layer's colours laid in the picture without a role, as it is saved: one more colour in it earlier would have moved all the others."""
    bare, layer = body
    rest = [q for q in figure.parts.values() if q.name == REST]
    size = baselayer.PATCH
    x, y, side = corner(figure, REST, (size * 2,))
    a = np.asarray(rest[0].image).copy()
    at = np.zeros((len(baselayer.COLOURS) + 1, 2))
    for k, colour in enumerate(baselayer.COLOURS):
        left, top = x + size * (k % 2), y + size * (k // 2)
        a[top:top + size, left:left + size] = np.concatenate([film(baselayer.patch(colour, k + 1)), np.full((size, size, 1), 255, np.uint8)], 2)
        at[k + 1] = (left + size / 2) / a.shape[1], (top + size / 2) / a.shape[0]
    kind = layer.uv[:, 0].round().astype(int)
    layer.uv = at[kind]
    layer.uv[:, 0] += (kind == baselayer.NAVY) * (baselayer.along(layer.p) - .5) * size / a.shape[1]
    layer.name, layer.image = REST, Image.fromarray(a, 'RGBA')
    for q in rest:
        q.image = layer.image
    figure.unseen = body
