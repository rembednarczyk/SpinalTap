"""The four garments of "Ostatni kurs", each whole (ADR-0132 E14b): the shirt, the trousers with their pads, the boots and the jacket.

The figure the game draws keeps of a garment only what shows when all are worn. Here every garment is a mesh of its own, closed where another
covers it today: the shirt gets its back, its sides and its sleeves, the jacket its inside, the trousers their waist and their hems, the boots the edge
of their cuffs. The drawn parts are only read. No node uses these meshes yet, and they bring no material and no picture: what is new takes its
colour from a plain place of the picture its garment already has.
"""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree

import neckline
import wholebody
import zones
from legs import four, lent
from merged import REST_AT
from model import BODY, Part, normals, pieces
from shape import soft

# name: its number in the order of what she wears (docs/plany/warstwy-ubran.md)
ORDER = {'bluzka': 10, 'spodnie': 20, 'buty': 25, 'kurtka': 40}
SLEEVE, HEM = .262, .892           # where the shirt's sleeve and its body end
NECK = ([0, .015, .030, .045, .060, .074, .084, .30], [1.2895, 1.2898, 1.2910, 1.2935, 1.2970, 1.3020, 1.345, 1.40])  # |x| and height of its edge in front: today's, then over the shoulder
NAPE = ([0, .015, .030, .045, .060, .072, .084, .30], [1.2620, 1.2628, 1.2660, 1.2730, 1.2860, 1.3020, 1.345, 1.40])  # and behind, under the jacket's collar
EASE, SNUG = .0030, .0100        # the shirt's distance from the skin: at least, and at most on the arm
LEVELS, TURNS = np.arange(.86, 1.241, .01), np.radians(np.arange(-180, 180, 5.))
UNDER = .0024                      # and how far it stays under the jacket
WAIST, LEG_END = .965, .152        # the trousers' upper edge and their hems, in the boots
OPEN_LEG = .226                    # under it today's trouser leg is pressed in the boot's cuff and ragged
OVER_SKIN = {'spodnie': .0018, 'buty': .0016, 'kurtka': .0010}
ROUNDS = 45                        # of moving a garment off the skin
HEMMED = 26                        # points round a hem
ARM = 'UpperArm', 'LowerArm', 'Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little'
THICK, TURNED = .0022, .034        # a garment's edge, and how deep the turned-in cloth goes


def welded(p, grain=2e-5):
    """(one number a place, a point of each place)."""
    _, at, own = np.unique(np.round(p / grain).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    return own.ravel(), at


def nearest(x, p, t, many=20):
    """For places `x` the nearest place of a net: (signed distance, + outside; its triangle; the triangle's own way out)."""
    a, b, c = (p[t[:, k]] for k in range(3))
    n = np.cross(b - a, c - a)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    _, near = cKDTree((a + b + c) / 3).query(x, min(many, len(t)))
    best, which, sign = np.full(len(x), np.inf), np.zeros(len(x), int), np.ones(len(x))
    for k in near.T:
        q = closest(x, a[k], b[k], c[k])
        d = np.linalg.norm(x - q, axis=1)
        # On a common edge the triangle that faces the place more decides the side.
        s = ((x - q) * n[k]).sum(1)
        better = (d < best - 1e-7) | ((d < best + 1e-7) & (np.abs(s) > np.abs(sign)))
        best, which, sign = np.where(better, d, best), np.where(better, k, which), np.where(better, s, sign)
    return best * np.where(sign < 0, -1, 1), which, n[which]


def closest(x, a, b, c):
    """The place of each triangle nearest to each x."""
    ab, ac, ap = b - a, c - a, x - a
    dot = lambda u, v: (u * v).sum(1)
    d, e, f, g, h = dot(ab, ab), dot(ab, ac), dot(ac, ac), dot(ap, ab), dot(ap, ac)
    den = d * f - e * e + 1e-18
    v, w = (f * g - e * h) / den, (d * h - e * g) / den
    best = a + ab * v[:, None] + ac * w[:, None]
    far = np.where((v < 0) | (w < 0) | (v + w > 1), np.inf, np.linalg.norm(x - best, axis=1))
    for o, along in ((a, ab), (a, ac), (b, c - b)):
        q = o + along * (dot(x - o, along) / (dot(along, along) + 1e-18)).clip(0, 1)[:, None]
        r = np.linalg.norm(x - q, axis=1)
        best, far = np.where((r < far)[:, None], q, best), np.minimum(r, far)
    return best


def plain(part, colour):
    """A place in the part's picture in the middle of the largest even patch nearest to a colour."""
    a = np.asarray(part.image.convert('RGB')).astype(float)
    far = np.linalg.norm(a - colour, axis=2)
    for most in (6, 10, 16, 24, 40, 60, 90):
        room = distance_transform_edt(np.pad(far < most, 1))[1:-1, 1:-1]
        if room.max() >= 7:
            y, x = np.unravel_index(room.argmax(), room.shape)
            return np.array([(x + .5) / a.shape[1], (y + .5) / a.shape[0]])
    raise ValueError(f'{part.name}: no even place of {colour}')


def colour_of(part):
    """The colour most of a part has."""
    a = np.asarray(part.image.convert('RGB'))
    uv = part.uv[part.t].mean(1) % 1
    size = np.linalg.norm(np.cross(part.p[part.t[:, 1]] - part.p[part.t[:, 0]], part.p[part.t[:, 2]] - part.p[part.t[:, 0]]), axis=1)
    c = a[(uv[:, 1] * a.shape[0]).astype(int), (uv[:, 0] * a.shape[1]).astype(int)].astype(float)
    order = np.argsort(c.sum(1))
    return c[order[np.searchsorted(size[order].cumsum(), size.sum() / 2)]]


def piece(part, which):
    """Some triangles of a part as a part of their own, with the same picture."""
    return Part(part.p, part.n, part.uv, part.j, part.w, part.t[which], part.image, part.name).compact()


def rims(t):
    """The open edges of a net, each as its triangle goes along it."""
    d = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    _, own, n = np.unique(np.sort(d, 1), axis=0, return_inverse=True, return_counts=True)
    return d[n[own.ravel()] == 1]


def lined(part, spot, thick=THICK, deep=TURNED, where=None, room=None):
    """The garment with an inside: the cloth goes round every open edge and back `deep` metres, or everywhere for None.

    `spot`: the inside's place in the picture; `where(p)`: which open edges turn; `room(p, n)`: how far in there is place for it.
    """
    own, at = welded(part.p)
    p, t = part.p[at], own[part.t]
    n = normals(p, t)
    edge = rims(t)
    if where is not None:
        edge = edge[where(p[edge].mean(1))]
    far = cKDTree(p[np.unique(edge)]).query(p)[0]
    less = thick * (1 - .6 * soft(far, .004, .020)) if deep is None else np.full(len(p), thick)
    if room is not None:
        less = np.minimum(less, room(p, n)).clip(.0004)
    keep = np.ones(len(t), bool) if deep is None else (far[t] < deep).any(1)
    inner = Part(p - n * less[:, None], -n, np.tile(spot, (len(p), 1)), part.j[at], part.w[at], t[keep][:, ::-1], part.image, part.name)
    a, b = edge.T
    first = np.full(len(p), -1)
    first[own] = np.arange(len(own))
    turn = np.stack([p[b], p[a], inner.p[a], inner.p[b]], 1).reshape(-1, 3)
    i = np.arange(len(edge))[:, None] * 4
    face = np.concatenate([i + [0, 1, 2], i + [0, 2, 3]])
    k = np.stack([b, a, a, b], 1).ravel()
    return together([part, inner.compact(), Part(turn, normals(turn, face, 1e-7), part.uv[first[k]], part.j[at][k], part.w[at][k], face, part.image, part.name)])


def together(parts):
    """Parts with one picture as one."""
    first = np.cumsum([0] + [len(q.p) for q in parts])
    join = lambda key: np.concatenate([getattr(q, key) for q in parts])
    return Part(join('p'), join('n'), join('uv'), join('j'), join('w'), np.concatenate([q.t + o for q, o in zip(parts, first)]), parts[0].image, parts[0].name)


def lowered(p, j, w, arms, angle):
    """Places with both arms let down by `angle` degrees; `arms`: (joint of the shoulder, the arm's joints, way to turn) a side."""
    q = p.copy()
    for hub, own, way in arms:
        a = np.radians(angle) * way * (np.isin(j, own) * w).sum(1)
        d, c, s = p - hub, np.cos(a), np.sin(a)
        q += np.stack([d[:, 0] * (c - 1) - d[:, 1] * s, d[:, 0] * s + d[:, 1] * (c - 1), 0 * a], 1)
    return q


def over(part, body, arms, least, most=.012, share=None):
    """The garment moved out where the skin comes nearer than `least` or through it, its neighbours some of the way, with the arms level and let down.
    `share(p)`: how much of each of the three ways a place may take."""
    own, at = welded(part.p)
    p, t, j, w = part.p[at].copy(), own[part.t], part.j[at], part.w[at]
    near, ends, start = wholebody.spread(t, len(p)), np.isin(np.arange(len(p)), rims(t)), p.copy()
    lo, hi = p.min(0) - .03, p.max(0) + .03
    some = body.t[((body.p[body.t] > lo) & (body.p[body.t] < hi)).all((1, 2))]
    between = lambda v: np.concatenate([v[some].mean(1), *((v[some[:, a]] + v[some[:, b]]) / 2 for a, b in ((0, 1), (1, 2), (2, 0))), v[np.unique(some)]])  # a large triangle comes through in its middle
    poses = [(a, q := lowered(body.p, body.j, body.w, arms, a), normals(q, body.t)) for a in ((0, 25, 50) if p[:, 1].max() > 1.1 else (0,))]
    for turn in range(ROUNDS):
        angle, bare, way_out = poses[turn % len(poses)]
        now = lowered(p, j, w, arms, angle)
        n = normals(now, t)
        push = np.zeros((len(p), 3))
        d, k, way = nearest(now, bare, body.t)
        bad = (d < least) & (d > -most) & ((way * n).sum(1) > .2)
        push[bad] = way[bad] * (least - d[bad])[:, None]
        skin, out = between(bare), between(way_out)
        d, k, _ = nearest(skin, now, t)
        bad = (d > -least * .7) & (d < most) & ((out * n[t[k]].mean(1)).sum(1) > .3) & ~ends[t[k]].any(1)  # past an open edge the cloth has no side
        for c in range(3):
            at_, much = t[k[bad], c], d[bad] + least * .7
            order = np.argsort(much)
            much, at_, ways = much[order], at_[order], out[bad][order]
            more = much > np.linalg.norm(push[at_], axis=1)
            push[at_[more]] = ways[more] * much[more, None]  # the farthest is laid last
        # What was moved more than it had to be comes back a little each round.
        gone = p - start
        if turn < ROUNDS * .8:
            gone *= .93
        gone += lowered(push, j, w, [(0 * hub, o, v) for hub, o, v in arms], -angle) * (1 if share is None else share(start))
        gone += .25 * (near @ gone - gone) * (turn < ROUNDS * .8)
        far = np.linalg.norm(gone, axis=1)
        p = start + gone * (np.minimum(far, most) / (far + 1e-12))[:, None]
    far = np.linalg.norm(p - start, axis=1)
    part.p = p[own]
    part.n = np.where((far[own] > 1e-5)[:, None], normals(part.p, part.t), part.n)
    print(f'  {part.name}: {np.count_nonzero(far > .001)} z {len(p)} punktów odsuniętych od ciała, p95 {np.percentile(far, 95) * 1000:.1f}, najwięcej {far.max() * 1000:.1f} mm przy', p[far.argmax()].round(3))


def cut(net, line):
    """A net (p, j, w, t, uv, anything a point) clipped where `line(p)` is under 0, its new edge on the line."""
    p, t = net[0], net[3]
    v = line(p)
    e, _ = wholebody.edges_of(t)
    e = e[v[e[:, 0]] * v[e[:, 1]] < 0]
    a, b = np.abs(v[e[:, 0]]), np.abs(v[e[:, 1]])
    net = wholebody.split(*net, {tuple(q): float(s) for q, s in zip(e.tolist(), (a / (a + b)).clip(.02, .98))})
    v = line(net[0])
    v[len(p):] = 0
    keep = (v[net[3]] >= -1e-9).all(1)
    return *net[:3], net[3][keep], net[4][keep], net[5]


def clipped(part, line):
    """The same for a part: its seams stay."""
    p, j, w, t, uv, n = cut((part.p, part.j, part.w, part.t, part.uv[part.t], part.n), line)
    corner = np.concatenate([t.reshape(-1, 1), uv.reshape(-1, 2).round(7)], 1)
    u, back = np.unique(corner, axis=0, return_inverse=True)
    at = u[:, 0].astype(int)
    return Part(p[at], n[at] / np.linalg.norm(n[at], axis=1, keepdims=True), u[:, 1:], j[at], w[at], back.reshape(-1, 3), part.image, part.name)


def girth(p, t, wide):
    """How far from the middle the net's tightest band lies, by height (`LEVELS`) and turn (`TURNS`): a cloth that spans every hollow."""
    d = np.stack([np.sin(TURNS), np.cos(TURNS)], 1)
    rows = []
    for y in LEVELS:
        c = wholebody.slice_at(p, t, y)
        c = c[np.abs(c[:, 0]) < wide]
        if len(c) < 8:
            rows.append(np.full(len(TURNS), np.nan))
            continue
        # The farthest place along each way, then the band those ways hold: the hull's own distance.
        far = (c @ d.T).max(0)
        rows.append((far[None] / np.maximum(np.cos(TURNS[:, None] - TURNS[None]), 1e-3) + np.where(np.cos(TURNS[:, None] - TURNS[None]) < .05, 9, 0)).min(1))
    return np.array(rows)


def trunk(body, jacket, trousers):
    """The shirt's own girths: a little under the jacket, under it the trousers' where the shirt is tucked in, nowhere nearer to the skin than `EASE`."""
    skin, coat_, low = (girth(q.p, q.t, wide) for q, wide in ((body, .158), (jacket, .158), (trousers, .25)))
    top = soft(LEVELS, .945, .975)[:, None]
    room = np.where(np.isnan(coat_), low, np.where(np.isnan(low), coat_, coat_ * top + np.minimum(coat_, low) * (1 - top))) - UNDER
    out = np.maximum(room, skin + EASE)
    smooth = gaussian_filter1d(gaussian_filter1d(out, 2.2, axis=0, mode='nearest'), 2., axis=1, mode='wrap')
    return np.maximum(smooth, skin + EASE * .7)


def shirt(front, jacket, trousers, body, arms, net):
    """A plain straight shirt with short sleeves: the jacket's own width a little under it, today's front where that shows."""
    p, j, w, t = net

    def edge(q):
        x, back = np.abs(q[:, 0]), soft(q[:, 2], -.030, .020)
        return np.interp(x, *NECK) * (1 - back) + np.interp(x, *NAPE) * back - q[:, 1]
    hers = p[t].mean(1)
    keep = (np.abs(hers[:, 0]) < SLEEVE + .06) & (hers[:, 1] > HEM - .06) & (hers[:, 1] < 1.36)
    used, t = np.unique(t[keep], return_inverse=True)
    net = p[used], j[used], w[used], t.reshape(-1, 3), np.zeros((keep.sum(), 3, 2)), np.zeros((len(used), 1))
    net = wholebody.finer(net, lambda q: np.full(len(q), .034))
    p, t = net[0], net[3]
    n = wholebody.evened(normals(p, t), t, np.ones(len(p)), 6)
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    x, y, near = np.abs(p[:, 0]), p[:, 1], wholebody.spread(t, len(p))
    far = np.full((2, len(p)), np.inf)
    for i in range(len(p)):
        for k, c in enumerate((jacket, front)):
            far[k, i] = wholebody.kneepads.hit(p[i] - n[i] * .012, n[i], c.p, c.t) - .012
    out = (np.where(np.isfinite(far[0]), far[0], EASE + UNDER) - UNDER).clip(EASE, SNUG)
    for _ in range(10):
        out = .3 * out + .7 * (near @ out)
    q = p + n * out[:, None]
    # The trunk hangs by its girths, the shoulders and the sleeves follow the arm.
    turn, r = np.arctan2(p[:, 0], p[:, 2]), np.hypot(p[:, 0], p[:, 2]) + 1e-9
    at = [(y - LEVELS[0]) / (LEVELS[1] - LEVELS[0]), np.degrees(turn + np.pi) / 5]
    band = map_coordinates(np.pad(trunk(body, jacket, trousers), ((0, 0), (0, 1)), 'wrap'), at, order=1, mode='nearest')
    k = ((1 - soft(y, 1.205, 1.250)) * (1 - soft(x, .118, .150) * soft(y, 1.10, 1.16)))[:, None]
    q = q * (1 - k) + np.stack([p[:, 0] / r * band, y, p[:, 2] / r * band], 1) * k
    shown = np.isfinite(far[1]) & (far[1] < .05) & (y > 1.217 + .9 * x)
    still = shown.astype(float)
    for _ in range(3):
        still = np.maximum(still, .7 * (near @ still))
    q = wholebody.evened(q, t, 1 - still, 40)
    hold = soft(still, .1, .9)[:, None]
    q = np.where(shown[:, None], p + n * np.where(shown, far[1], 0)[:, None], q * (1 - hold) + hold * q)
    net = q, *net[1:5], np.concatenate([n, still[:, None]], 1)
    for line in (edge, lambda q: SLEEVE - np.abs(q[:, 0]), lambda q: q[:, 1] - HEM):
        net = cut(net, line)
    p, t = net[0], net[3]
    used, t = np.unique(t, return_inverse=True)
    p, t = p[used], t.reshape(-1, 3)
    # It moves with the body, and where it shows with the jacket, as today's does.
    full = np.zeros((len(p), body.j.max() + 1))
    for (a, b), k in (((net[1][used], net[2][used]), 1 - net[5][used, 3]), (lent(front, p), net[5][used, 3])):
        for c in range(4):
            np.add.at(full, (np.arange(len(p)), a[:, c]), b[:, c] * k)
    j, w = four(full)
    spot = plain(front, colour_of(front))
    made = Part(p, normals(p, t), np.tile(spot, (len(p), 1)), j, w, t, front.image, front.name)
    over(made, body, arms, .0012)
    return lined(made, spot, .0016, .024)


def leg_ends(cloth, body, spot):
    """The two hems a boot hides today: from the last whole ring of the leg down to the ankle, close to the skin."""
    own, at = welded(cloth.p)
    p = cloth.p[at]
    edge = np.unique(rims(own[cloth.t]))
    edge = edge[p[edge, 1] < .3]
    turns = np.linspace(-np.pi, np.pi, HEMMED, endpoint=False)
    levels = np.linspace(p[edge, 1].mean(), LEG_END, 6)[1:]
    q, face = [p], []
    n = len(p)
    for s in (-1, 1):
        ring = edge[p[edge, 0] * s > 0]
        for k, y in enumerate(levels):
            c = wholebody.slice_at(body.p, body.t, y)
            c = c[(c[:, 0] * s > 0) & (np.abs(c[:, 0]) < .2)]
            middle = (c.min(0) + c.max(0)) / 2
            turn = np.arctan2(c[:, 0] - middle[0], c[:, 1] - middle[1])
            order = np.argsort(turn)
            r = np.interp(turns, turn[order], np.linalg.norm(c - middle, axis=1)[order], period=2 * np.pi) + OVER_SKIN['spodnie'] + .0008
            q.append(np.stack([middle[0] + np.sin(turns) * r, np.full(HEMMED, y), middle[1] + np.cos(turns) * r], 1))
            new = np.arange(HEMMED) + n
            n += HEMMED
            at_ = np.concatenate(q)
            face.append(bridge(at_, ring, new, middle))
            ring = new
    q, face = np.concatenate(q), np.concatenate(face)
    j, w = lent(cloth, q, 4)
    return Part(q, normals(q, face), np.tile(spot, (len(q), 1)), j, w, face, cloth.image, cloth.name).compact()


def bridge(p, high, low, middle):
    """Triangles between two rings round one middle, looking out."""
    turn = lambda k: np.arctan2(p[k, 0] - middle[0], p[k, 2] - middle[1])
    high, low = high[np.argsort(turn(high))], low[np.argsort(turn(low))]
    a, b = np.append(turn(high), turn(high[:1]) + 2 * np.pi), np.append(turn(low), turn(low[:1]) + 2 * np.pi)
    i = k = 0
    out = []
    while i < len(high) or k < len(low):
        u, v = high[i % len(high)], low[k % len(low)]
        if k >= len(low) or (i < len(high) and a[i + 1] < b[k + 1]):
            i += 1
            out.append((u, v, high[i % len(high)]))
        else:
            k += 1
            out.append((u, v, low[k % len(low)]))
    return np.array(out)


def deeper(cloth, body, room):
    """The trousers' fork brought under the body's, which is lower: between the thighs only, place by place from the front to the back."""
    z = np.linspace(-.10, .11, 22)
    high = lambda part: np.array([.6 + wholebody.kneepads.hit(np.array([1e-4, .6, v]), np.array([0, 1., 0]), part.p, part.t) for v in z])
    own, hers = high(cloth), high(body)
    good = np.isfinite(own) & np.isfinite(hers)
    down = np.interp(cloth.p[:, 2], z[good], gaussian_filter1d((own - hers + room)[good].clip(0), 1, mode='nearest'))
    over_it = cloth.p[:, 1] - np.interp(cloth.p[:, 2], z[good], own[good])
    cloth.p[:, 1] -= down * (1 - soft(np.abs(cloth.p[:, 0]), .012, .055)) * (1 - soft(over_it, .015, .100)) * soft(over_it, -.080, -.010)
    print(f'  krok spodni niżej o najwyżej {down.max() * 1000:.1f} mm')


def fork(p):
    """Where the legs part the cloth only comes down: its front stays flat."""
    k = (1 - soft(np.abs(p[:, 0]), .045, .075)) * (1 - soft(p[:, 2], -.040, .0)) * soft(p[:, 1], .70, .74)
    return 1 - k[:, None] * [1, 0, 1]


def legwear(cloth, pads, body, arms):
    """Today's trousers with a level waist, whole hems and an inside; the pads and the pocket move out with the cloth under them."""
    spot = plain(cloth, colour_of(cloth))
    kind = pieces(cloth)
    main = np.bincount(kind).argmax()
    trousers, pouch = piece(cloth, kind == main), piece(cloth, kind != main)
    trousers = clipped(clipped(trousers, lambda p: p[:, 1] - OPEN_LEG), lambda p: WAIST - p[:, 1])
    before = trousers.p.copy()
    trousers = together([trousers, leg_ends(trousers, body, spot)])
    deeper(trousers, body, .004)
    over(trousers, body, arms, OVER_SKIN['spodnie'], .022, fork)
    shift = trousers.p[:len(before)] - before
    for q in (pouch, pads):
        d, i = cKDTree(before).query(q.p, 4)
        k = 1 / (d + .002)
        q.p = q.p + (shift[i] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
    return [together([lined(trousers, spot), pouch]), pads]


def boots(shoes, body, arms):
    """Today's boots, their cuffs wide enough for the leg alone, with an edge and an inside."""
    kind = pieces(shoes)
    made = []
    for k in np.unique(kind):
        q = piece(shoes, kind == k)
        low, high = q.p[:, 1].min(), q.p[:, 1].max()
        if high < .05:
            made.append(q)  # the sole with its tread
            continue
        over(q, body, arms, OVER_SKIN['buty'] + (.0014 if low > .1 else 0))
        made.append(lined(q, plain(q, colour_of(q)), .0026 if low > .1 else .0014, .050))
    return [together(made)]


def coat(top, kind, marks, body, arms):
    """Today's jacket without the shirt, with its inside all over and an edge at the neck, the hem and both cuffs."""
    shirts = neckline.shirt_of(top, kind)
    main = np.bincount(kind).argmax()
    cloth = piece(top, kind == main)
    rest = piece(top, ~np.isin(kind, [main, *shirts, *doubled(top, kind, main)]))
    spot = plain(cloth, np.array([34., 30., 41.]))
    over(cloth, body, arms, OVER_SKIN['kurtka'])
    return [together([lined(cloth, spot, .0030, None), rest]), marks]


def doubled(top, kind, main):
    """The old file's second sleeves, which lie in the sleeves: tubes on one arm open at both ends."""
    out = []
    for k in np.unique(kind):
        q = top.p[top.t[kind == k]].reshape(-1, 3)
        if k != main and np.abs(q[:, 0]).min() > .18 and np.abs(q[:, 0]).max() > .33:
            out.append(k)
    return out


def sorted_(part, name):
    """The garment as the file keeps it: its triangles in the zones' order, its number in the order of dress."""
    zone = zones.of(part.p[part.t].mean(1))
    rows = np.argsort(zone, kind='stable')
    part.t = part.t[rows]
    part.compact()
    part.mesh = f'{name.capitalize()}.baked'
    part.two = True
    part.extras = {'czesc': name, 'kolejnosc': ORDER[name], 'strefy': zones.runs(zone[rows])}
    return part


def counted(figure):
    """How many triangles each part has before they share a picture: {name: (first, many)} in the common one."""
    out, first = {}, 0
    for key in REST_AT:
        part = figure.part(key)
        if part.mesh == BODY:
            out[key] = first, len(part.t)
            first += len(part.t)
    return out


def made(figure, runs):
    """All four, put before the body among the parts no node uses; `runs`: from `counted`."""
    top, cloth, rest = figure.parts['gora'], figure.parts['dol'], figure.parts[f'reszta {BODY}']
    bare, layer = figure.unseen
    body = Part(np.concatenate([bare.p, layer.p]), np.concatenate([bare.n, layer.n]), None, np.concatenate([bare.j, layer.j]), np.concatenate([bare.w, layer.w]), np.concatenate([bare.t, layer.t + len(bare.p)]))
    arms = []
    for side, way in (('L', 1), ('R', -1)):
        own = [k for k, i in enumerate(figure.joints) if f'_{side}_' in figure.names[i] and any(v in figure.names[i] for v in ARM)]
        arms.append((figure.where(f'{side}_UpperArm'), own, way))
    of = lambda key: piece(rest, slice(runs[key][0], sum(runs[key])))
    kind = pieces(top)
    marks = of('Accessory_01')  # the sign on the jacket's back and the tape by its zip; the belt with its buckle stays a layer of its own
    k = pieces(marks)
    marks = piece(marks, np.isin(k, [i for i in np.unique(k) if marks.p[marks.t[k == i]][:, :, 1].max() > 1.1]))
    jacket = coat(top, kind, marks, body, arms)
    trousers = legwear(cloth, of('Accessory_02'), body, arms)
    outer = piece(top, kind == np.bincount(kind).argmax())
    main = pieces(cloth)
    under = piece(cloth, main == np.bincount(main).argmax())
    blouse = [shirt(piece(top, np.isin(kind, neckline.shirt_of(top, kind))), outer, under, body, arms, figure.plain)]
    sets = {'bluzka': blouse, 'spodnie': trousers, 'buty': boots(of('Shoes_01'), body, arms), 'kurtka': jacket}
    figure.unseen = [sorted_(q, name) for name, parts in sets.items() for q in parts] + figure.unseen
    print({name: sum(len(q.t) for q in parts) for name, parts in sets.items()})
