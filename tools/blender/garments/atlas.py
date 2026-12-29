"""One picture for a whole figure (ADR-0132 E6): the head's pictures and the skin's as they are, texel for texel, and the clothes drawn anew.

The upper half holds the face, the hair, the eyes with the mechanics, and the islands of the donor's skin the figure still shows. The lower half holds the
clothes: each element is cut into charts by the side it is seen best from and lies there flat, so a texel has a place on the cloth of its own and can carry
the seams, the shadow of the piece above and the drawing of `drawing.py`. The layers stay meshes of their own; they share the picture and five materials.
"""
import io

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import drawing
import layers
import raster
from bodywarp import ss
from panels import places

SIZE, TOP = 2048, 1024  # texels of the picture's side; from which row on down the clothes lie
FACE, HAIR, DETAIL = (0, 0), (1024, 0), (1024, 512)  # where the pictures of the head go
SKIN, WIDE = (1536, 512, 512, 512), (1024, 1024, 1024, 240)  # the rooms (x, y, w, h) of the skin's islands: the arms and what is small, and the chest and what lies across
GAP, BLEED = 3, 8  # texels between two charts and round each that take its colour
FINE = 2  # samples a texel along each side
LEAST, ROUNDS = .34, 6  # the cosine a triangle keeps to its chart's side when its neighbours pull it over, and how often they do
SMALL = 6  # triangles below which a chart joins a neighbour
SIDES = np.array([[0, 0, -1], [0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], float)
CLOSE = {'szelka_L': 1.95, 'szelka_R': 1.95, 'kolnierz': 1.95, 'podeszwa_L': .6, 'podeszwa_R': .6, 'gumka_L': 1.3, 'gumka_R': 1.3}  # how many times as fine as the rest an element lies: beside the face over 1000 texels a metre, or the seams break into beads from 0.6 m; a sole has none
FAINT = {'gumka_L': .11, 'gumka_R': .11}  # an element's shadow weaker than this is left out: on so narrow a piece a single point was free of the hem's, and its own colour nowhere to be seen
SOFT = {('fartuch', 'przod'): ('kieszen', .315, .060)}  # a sheet whose only shadow is of that piece on it, how much of a whole one and how many metres wide: asked at every texel, for between the points of so wide a net it broke off in a straight line
PLACES = np.array([(a, b, 1 - a - b) for a in np.linspace(.02, .96, 13) for b in np.linspace(.02, .96, 13) if a + b < .99])  # shares of the places of a triangle that are sure to have their own colour
STRAIGHT = .8  # a chart is turned to lie along the picture when its box then takes less than this share: a strap across the back
GLARE = 140, 139, 135  # the light on the lenses, which is all of them that is drawn: no material of the five is transparent


def sided(p, t):
    """The side (row of `SIDES`) each triangle is seen from, evened with its neighbours so that charts are few."""
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    cos = (f / (np.linalg.norm(f, axis=1, keepdims=True) + 1e-15)) @ SIDES.T
    a, b = neighbours(p, t)
    link = coo_matrix((np.ones(len(a)), (a, b)), (len(t), len(t))).tocsr()
    own = cos.argmax(1)
    for _ in range(ROUNDS):
        votes = link @ np.eye(6)[own] + cos * .9
        votes[cos < LEAST] = -9
        own = np.where(votes.max(1) > -9, votes.argmax(1), own)
    for _ in range(3):  # what stays a splinter goes to the neighbour it leans to most
        part = parts(own, a, b)
        few = np.bincount(part)[part] < SMALL
        score = np.where((link @ np.eye(6)[own]) > 0, cos, -9)
        score[np.arange(len(t)), own] = -8
        best = score.argmax(1)
        own = np.where(few & (score.max(1) > .15), best, own)
    return own, parts(own, a, b)


def neighbours(p, t):
    """The pairs of triangles that share an edge."""
    at = places(p)[t]
    edge = np.sort(np.concatenate([at[:, [0, 1]], at[:, [1, 2]], at[:, [2, 0]]]), axis=1)
    tri = np.tile(np.arange(len(t)), 3)
    order = np.lexsort((tri, edge[:, 1], edge[:, 0]))
    edge, tri = edge[order], tri[order]
    same = (edge[1:] == edge[:-1]).all(1)
    a, b = tri[:-1][same], tri[1:][same]
    return np.concatenate([a, b]), np.concatenate([b, a])


def parts(own, a, b):
    same = own[a] == own[b]
    return connected_components(coo_matrix((np.ones(same.sum()), (a[same], b[same])), (len(own),) * 2), directed=False)[1]


def charted(e):
    """The element with its points split along its charts; returns (chart of each point, metres of each point in its chart, whether the chart is the inner side)."""
    side, part = sided(e.p, e.t)
    corner = e.t.ravel() * (part.max() + 1) + np.repeat(part, 3)
    used, t = np.unique(corner, return_inverse=True)
    point, chart = np.divmod(used, part.max() + 1)
    for k in ('p', 'n', 'w', 'edge', 'shade'):
        setattr(e, k, getattr(e, k)[point])
    e.t, e.point = t.reshape(-1, 3), point
    look = np.zeros(part.max() + 1, int)
    look[part] = side
    axis = look[chart] // 2  # 0: seen along z, 1: along x, 2: along y
    flat = np.where((axis == 0)[:, None], e.p[:, [0, 1]], np.where((axis == 1)[:, None], e.p[:, [2, 1]], e.p[:, [0, 2]]))
    flat = flat * [1, -1]
    for c in range(len(look)):
        flat[chart == c] = straight(flat[chart == c])
    return chart, flat


def straight(q):
    """The chart's points turned so that their box is the smallest, when that is worth it."""
    a = np.radians(np.arange(0, 90))
    x, y = q @ np.stack([np.cos(a), np.sin(a)]), q @ np.stack([-np.sin(a), np.cos(a)])
    box = np.ptp(x, axis=0) * np.ptp(y, axis=0)
    k = int(box.argmin())
    return np.column_stack([x[:, k], y[:, k]]) if box[k] < STRAIGHT * box[0] else q


def packed(boxes, width, height, taken=None):
    """The corner (x, y) of every box (w, h) in a room, the tallest first, each as high as it goes (a skyline), or None when they do not fit; `taken`: (from
    column, rows) at the top right that something else has."""
    sky, out = np.zeros(width, int), np.zeros((len(boxes), 2), int)
    if taken:
        sky[taken[0]:] = taken[1]
    for i in np.lexsort((np.arange(len(boxes)), -boxes[:, 0], -boxes[:, 1])):
        w, h = boxes[i]
        if w > width:
            return None
        level = np.lib.stride_tricks.sliding_window_view(sky, w).max(1)
        x = int(level.argmin())
        if level[x] + h > height:
            return None
        out[i] = x, level[x]
        sky[x:x + w] = level[x] + h
    return out


def laid(charts, room):
    """(metres to texels, [each element's points in texels]) of the largest density at which all charts fit the room (x, y, w, h).

    `charts`: [(chart of each point, its metres, the element's density)]."""
    low, high, best = 100.0, 1600.0, None
    for _ in range(11):
        k = (low + high) / 2
        boxes, moves = [], []
        for chart, flat, much in charts:
            count = chart.max() + 1
            a, b = (np.full((count, 2), v) for v in (np.inf, -np.inf))
            np.minimum.at(a, chart, flat)
            np.maximum.at(b, chart, flat)
            size = (b - a) * k * much
            turn = size[:, 1] > size[:, 0]
            size[turn] = size[turn][:, ::-1]
            boxes.append(np.ceil(size).astype(int) + 1 + 2 * GAP)
            moves.append((a, turn))
        at = packed(np.concatenate(boxes), *room[2:], (WIDE[0], WIDE[3]))
        if at is None:
            high = k
            continue
        low, out, first = k, [], 0
        for (chart, flat, much), (a, turn), own in zip(charts, moves, boxes):
            q = (flat - a[chart]) * k * much
            q[turn[chart]] = q[turn[chart]][:, ::-1]
            out.append(q + at[first:first + len(own)][chart] + GAP + .5 + np.array(room[:2]))
            first += len(own)
        best = k, out
    return best


def filled(px, t, room):
    """(triangle or -1, shares) of every sample of the room, `FINE` a texel."""
    w, h = room[2] * FINE, room[3] * FINE
    x, y = ((px - room[:2]) * FINE).T
    return raster.shot(np.column_stack([w / 2 - x, h / 2 - y, 0 * x]), t, 0, (0, 0, 0), h / 2, (w, h))


def cloth(who, sewn, stitches):
    """Lays the clothes `sewn` = [(garment, {name: Element})] out and paints them: (rows from `TOP` down as uint8, texels a metre). Each element gets `uv`."""
    every = [(g, e) for g, made in sewn for e in made.values() if len(e.t)]
    room = (0, TOP, SIZE, SIZE - TOP)
    k, px = laid([(*charted(e), CLOSE.get(e.name, 1.0)) for _, e in every], room)
    at = np.cumsum([0] + [len(e.p) for _, e in every])
    tri, share = filled(np.concatenate(px), np.concatenate([e.t + o for (_, e), o in zip(every, at)]), room)
    owner = np.repeat(np.arange(len(every)), [len(e.t) for _, e in every])
    first = np.cumsum([0] + [len(e.t) for _, e in every])
    out, on = np.zeros((*tri.shape, 3), np.float32), tri >= 0
    whose = np.where(on, owner[tri], -1)
    seen = {}

    def tint(g, e, q, s):
        """The colours of the places of `e` with the shares `s` of the points `q`."""
        mix = lambda v: (v[q].reshape(len(q), 3, -1) * s[..., None]).sum(1)
        base = np.array([int(g['kolory'][e.role][j:j + 2], 16) for j in (1, 3, 5)], float)
        faint = FAINT.get(e.name, 0)
        deep, dark = mix(e.edge)[:, 0], (mix(e.shade)[:, 0] - faint) / (1 - faint)
        if (g['klucz'], e.name) in SOFT:
            dark = beside(mix(e.p), *SOFT[g['klucz'], e.name], g, every)
        tone = 1 - .38 * np.clip(1.5 - deep / layers.SEAM, 0, 1)
        if stitches.get(e.role):
            much = CLOSE.get(e.name, 1.0)
            wide = max(layers.STITCH, 2 / (k * much)) if much > 1 else layers.STITCH  # two texels at least on what is seen from near
            tone = tone - .30 * np.clip(1.5 - np.abs(deep - stitches[e.role] / 1000) / wide * 2, 0, 1)
        if g['klucz'] not in seen:
            seen[g['klucz']] = drawing.Views(who, g, [x for h, x in every if h is g])
        return base * (tone * (1 - layers.DARK * dark.clip(0, 1)) * seen[g['klucz']].detail(mix(e.p), mix(e.n)))[:, None]
    for i, (g, e) in enumerate(every):
        e.uv = px[i] / SIZE
        here = np.nonzero(whose == i)
        out[here] = tint(g, e, e.t[tri[here] - first[i]], share[here])
    shape = (room[3], FINE, room[2], FINE)
    count = on.reshape(shape).sum((1, 3))
    total = out.reshape(*shape, 3).sum((1, 3))
    for i, (g, e) in enumerate(every):  # a splinter has texels no sample fell in, and would take there the colour of the chart beside it
        q, s = np.repeat(e.t, len(PLACES), 0), np.tile(PLACES, (len(e.t), 1))
        x, y = ((px[i][q] * s[..., None]).sum(1) - room[:2]).astype(int).T
        free = np.flatnonzero(count[y, x] == 0)
        if len(free):
            total[y[free], x[free]], count[y[free], x[free]] = tint(g, e, q[free], s[free]), 1
    return spread(total / np.maximum(count, 1)[..., None], count > 0), k


def beside(p, name, much, wide, garment, every):
    """The shadow at the points `p` of the piece `name` of the garment, `much` of a whole one at its edge and none `wide` metres away."""
    lid = next(e for g, e in every if g is garment and e.name == name)
    far = cKDTree((lid.p[lid.t][:, None] * PLACES[None, ..., None]).sum(2).reshape(-1, 3)).query(p, distance_upper_bound=wide)[0]
    return much * ss(wide, layers.NEAR, np.minimum(far, wide))


def spread(a, on):
    """The colours carried `BLEED` texels out of the charts; farther out one plain colour, the mean."""
    far, near = distance_transform_edt(~on, return_indices=True)
    out = a[tuple(near)]
    out[far > BLEED] = a[on].mean(0)
    return out.round().clip(0, 255).astype(np.uint8)


def islands(uv, t, picture):
    """The skin's islands moved, texel for texel, from the donor's `picture` into the rooms `SKIN` and `WIDE`: ([(room, its texels)], each point's texel in the atlas)."""
    size, n = picture.shape[0], len(uv)
    link = coo_matrix((np.ones(2 * len(t)), (t[:, [0, 1]].ravel(), t[:, [1, 2]].ravel())), (n, n))
    part = connected_components(link, directed=False)[1]
    while True:  # islands whose boxes touch go together
        count = part.max() + 1
        a, b = (np.full((count, 2), v) for v in (np.inf, -np.inf))
        np.minimum.at(a, part, uv * size)
        np.maximum.at(b, part, uv * size)
        a, b = np.floor(a).astype(int) - 2, np.ceil(b).astype(int) + 2
        close = (a[:, None] < b[None]).all(-1) & (b[:, None] > a[None]).all(-1)
        joined = connected_components(coo_matrix(close), directed=False)[1]
        if joined.max() + 1 == count:
            break
        part = joined[part]
    box, at, across = b - a, np.zeros((count, 2), int), (b - a)[:, 0] >= (b - a)[:, 1]
    across &= box[:, 0] > 100
    rooms = []
    for room, own in ((SKIN, ~across), (WIDE, across)):
        place = packed(box[own], *room[2:])
        if place is None:
            raise ValueError(f'wyspy skóry nie mieszczą się w {room[2]} x {room[3]}: {box[own].tolist()}')
        im = np.zeros((room[3], room[2], 3), np.uint8)
        im[:] = np.median(picture.reshape(-1, 3), axis=0)
        for (x, y), (u, v), (w, h) in zip(place, a[own], box[own]):
            im[y:y + h, x:x + w] = picture[np.clip(np.arange(v, v + h), 0, size - 1)][:, np.clip(np.arange(u, u + w), 0, size - 1)]
        at[own] = place + np.array(room[:2])
        rooms.append((room, im))
    return rooms, uv * size + (at - a)[part]


def webp(a):
    """The picture without loss, in two thirds of a PNG's bytes: every texel is the one painted."""
    data = io.BytesIO()
    Image.fromarray(a).save(data, 'WEBP', lossless=True, quality=100, method=6)
    return data.getvalue()

