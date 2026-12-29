"""Cuts and sews a garment from its card on a finished body (ADR-0132 E3e): shirt, trousers, apron.

`Postac` is the body to dress: the template's skin on the card's field, so a figure whose own skin has a gap under the clothes (Mori's
head comes with a bare neck) is dressed like any other. The shirt and the trousers are E3c's own, hung by `basewear.py`; here they are split
along the seams, tucked in, and get the collar of E3b.
"""
import copy

import numpy as np
from scipy.spatial import cKDTree

import gcard
import pieces
from apron import apron
from coat import coat
from panels import Element, cut_out, four, lent, loops, placed, rims, sewn, split
from shoes import shoes
import basewear  # noqa: E402  (panels.py has put characters/ on the path)
import collar  # noqa: E402
from bodywarp import ss  # noqa: E402
from wearcut import crossing, evened, normals  # noqa: E402

TUCK, UNDER_BELT, BLOUSE, HEM = .007, .030, .07, .026  # metres the shirt lies inside the trousers, the hem's least depth under their edge, the height in which it comes in, and the depth it is cut at once it hangs: the belt covers it whole
FORK_HELD, FORK_WIDE = .35, .10  # the hips' share in the middle of the trousers' fork, and the metres to each side over which it ends: more tears the lap of a stout figure when she sits
LEVEL = 30  # rounds that even the collar round the neck, or its lower edge copies every crease of the shirt
FALL = 4, 10, 12  # the rows of the collar's leaf: its fall starts at the fold, ends at the edge, the hem turned in follows
OFF_SHIRT = .003  # metres the fall of a plain collar lies over the shirt
OVER_SHIRT = .003  # and the leaf of Mori's collar, which copies the shirt: nearer, a point of the shirt came through it when he talks
ARMHOLE = .012  # metres the sleeve's seam lies out from the shoulder's joint
NECK_CM = 9.0  # the furthest skin round the neck's axis that is still a neck, in the collar's centimetres


class Postac:
    """A body to dress: `s0` the template's skin with the plain clothes' weights, `s` the same on the card's body, `field` from one to the other."""

    def __init__(self, template, uklad, field, done, place, card, neck=None):
        """`done`: the finished body's joints and levels (`Uklad`); `card`: the numbers of its garments and, for Mori, his neck's shape; `neck`: the points and triangles of a neck the template does not have."""
        self.cut = basewear.Kroj(basewear.Skora(template, uklad))
        self.s0, self.names, self.field, self.place, self.card = self.cut.skin, template.names, field, place, card
        self.s = copy.copy(self.s0)
        self.s.p, self.s.at, self.s.y = field(self.s0.p), done.at, done.y
        self.legs, self.legs_t = basewear.trousers(self.s)
        self.cut.trousers_w = held_fork(self)
        self.neck, self.belt = neck, self.legs[:, 1].max()

    def taken(self, q, near, out, w):
        """Points `q` of the collar's centimetres on the finished body: moved by the field, and with the shirt under them (`near` its points
        there, `out` where they came to hang)."""
        world = self.place.world
        far, k = cKDTree(near).query(q, k=6)
        share = 1 / (far + .3) ** 2
        shift = (out - self.field(world(near)))[k]
        return self.field(world(q)) + (shift * (share / share.sum(1, keepdims=True))[..., None]).sum(1)

    def bone(self, name):
        return np.eye(len(self.names))[self.names.index(name)]


def held_fork(who):
    """The trousers' weights with the fork held by the hips: between two thighs that part it lagged behind both, and a black slit opened in the groin."""
    p, hip = who.legs, who.s.at['UpperLeg'][1]
    k = (FORK_HELD * ss(FORK_WIDE, 0, np.abs(p[:, 0])) * ss(hip - .20, hip - .12, p[:, 1]) * ss(hip + .05, hip - .03, p[:, 1]))[:, None]
    return who.cut.trousers_w * (1 - k) + who.bone('J_Bip_C_Hips') * k


class Kroj:
    """The shirt's pattern in the shape `basewear.draped` asks for."""

    def __init__(self, s0, p, t, w, arm, along, still):
        self.skin, self.p, self.shirt_t, self.w, self.arm, self.along = s0, p, t, w, arm, along
        edge = rims(t)
        self.edge = edge[:, 0]
        self.even = edge[(np.abs(p[edge[:, 0], 0]) < abs(s0.at['UpperArm'][0])) & ~np.isin(edge[:, 0], still)]


def seams(s0):
    """(the armhole, the side and shoulder seam) as functions of points on the body `s0`: above nought in the sleeve, and in front."""
    arm, hip = s0.at['UpperArm'], s0.at['UpperLeg']
    pit = arm[1] - .085

    def armhole(p):
        return np.minimum(np.abs(p[:, 0]) - abs(arm[0]) - ARMHOLE, p[:, 1] - pit)

    def front(p):
        return np.interp(p[:, 1], [hip[1], pit, arm[1], arm[1] + .06], [hip[2] + .01, arm[2] + .012, arm[2] + .004, arm[2] - .004]) - p[:, 2]
    return armhole, front


def shirt_pattern(who, card):
    """(pattern, the loop where Mori's yoke starts or None) of a shirt on the template's skin."""
    s0, mori = who.s0, card['kolnierz']['fason'] == 'mori'
    elbow, joint = abs(s0.at['LowerArm'][0]), abs(s0.at['UpperArm'][0])
    cuff = 1 + card['rekaw_za_lokiec_mm'] / 1000 / (elbow - joint)
    hem = -(basewear.BELT - max(card['dol_pod_paskiem_mm'] / 1000, UNDER_BELT))
    p, t, w, arm, along = basewear.pattern(s0, cuff, hem, .05 if mori else .008)
    rows = np.column_stack([w, arm, along])
    loop = None
    if mori:
        n = evened(p, t, normals(p, t), 3)
        q = who.place.local(p + n * basewear.ROOM)
        (_, p, rows), t, loop = collar.cut(q, t, [q, p, rows])
        used, back = np.unique(t, return_inverse=True)
        t, loop = back.reshape(-1, 3), np.searchsorted(used, loop)
        p, rows = p[used], rows[used]
    return Kroj(s0, p, t, rows[:, :-2], rows[:, -2], rows[:, -1], loop if mori else ()), loop


def dropped(who, p0):
    """How far (metres) the points of the template's shoulders come down under Mori's collar."""
    q = who.place.local(p0)
    return who.place.world(collar.drop_shoulders(q)) - who.place.world(q)


def tucked(who, p, w, t):
    """The shirt's points with its lower part inside the trousers, and its weights the trousers' own there."""
    low = np.flatnonzero(p[:, 1] < who.belt + .004)
    legs, legs_t, legs_w = who.legs, who.legs_t, who.cut.trousers_w
    step = np.zeros_like(p)
    for _ in range(3):  # the inside is asked again after each move: the trousers' net is coarse
        at, n, _ = lent(p[low] + step[low], legs, legs_t, legs_w)
        step[low] -= n * (((p[low] + step[low] - at) * n).sum(1) + TUCK)[:, None]
    held = np.concatenate([low, np.flatnonzero(p[:, 1] > who.belt + BLOUSE)])
    p = p + evened(p, t, step, 60, held)
    k = (1 - ss(who.belt + .01, who.belt + BLOUSE, p[:, 1]))[:, None]
    return p, w * (1 - k) + lent(p, legs, legs_t, legs_w)[2] * k


def neckline(p, t):
    """The open edge that lies highest, as a loop of points."""
    return max(loops(t), key=lambda r: p[r, 1].mean())


def parted(who, cut, out, w):
    """The hanging shirt split at the armholes, drawn on the pattern, and into front and back, drawn on the hanging cloth: (points, triangles,
    weights), the pattern `cut` brought up to date with it. Split before it hangs, the slivers by the seam would burst when it is cleared of the skin."""
    k = w.shape[1]
    flat, t, rows = split(cut.p, cut.shirt_t, np.column_stack([w, out, cut.arm, cut.along]), seams(who.s0)[0])
    out, t, rows = split(rows[:, k:k + 3], t, np.column_stack([rows[:, :k], flat, rows[:, k + 3:]]), seams(who.s)[1])
    hem = lambda p: p[:, 1] - who.belt + HEM
    out, t, rows = split(out, t, rows, hem)
    used, t = np.unique(t[hem(out)[t].min(1) > -1e-6], return_inverse=True)
    out, rows, t = out[used], rows[used], t.reshape(-1, 3)
    cut.p, cut.arm, cut.along, cut.shirt_t = rows[:, k:k + 3], rows[:, k + 3], rows[:, k + 4], t
    return out, t, rows[:, :k]


def shirt(who, card, build):
    """The elements of the shirt; `build`: [(entry of the garment, its element's card)]."""
    cut, loop = shirt_pattern(who, card)
    t = cut.shirt_t
    p, out = basewear.draped(who.s, cut, who.field)
    if loop is not None:
        out = out + dropped(who, cut.p)
    out, w = tucked(who, out, cut.w, t)
    out = basewear.cleared(out, t, who.s.p, who.s.t[(who.s.arm[who.s.t].mean(1) < .5) & (who.s.p[who.s.t][:, :, 1] < who.belt + BLOUSE).all(1) & (who.s.p[who.s.t][:, :, 1] > out[:, 1].min()).all(1)], .004)
    if who.neck is not None:
        out += evened(out, t, basewear.cleared(out, t, *who.neck, basewear.LEAST) - out, 2)
        out = basewear.cleared(out, t, *who.neck, .004)
    out, t, w = parted(who, cut, out, w)  # the side seam is drawn on the hanging shirt, where it runs straight
    loop = None if loop is None else np.array(neckline(cut.p, t))
    n, w = placed(out, t), four(w)
    armhole, front = seams(who.s0)[0](cut.p[t].mean(1)), seams(who.s)[1](out[t].mean(1))
    side = out[t].mean(1)[:, 0]
    own = {'przod': (armhole < 0) & (front > 0), 'plecy': (armhole < 0) & (front <= 0), 'L': (armhole >= 0) & (side < 0), 'R': (armhole >= 0) & (side >= 0)}
    made = {}
    for entry, element in build:
        kind = element['rodzaj']
        if kind == 'panel':
            made[entry['id']] = cut_out(entry['id'], element['rola'], out, n, w, t, own[entry.get('strona', element['klucz'])])
        elif kind == 'mankiet':
            sleeve = made[entry['na']] = pieces.rounded(made[entry['na']], element['kroj']['boki'])
            s = 'L' if sleeve.p[:, 0].mean() < 0 else 'R'
            axis = pieces.unit((who.s.at['Hand'] - who.s.at['LowerArm']) * ([1, 1, 1] if s == 'L' else [-1, 1, 1]))
            made[entry['id']] = pieces.cuff(entry['id'], element['rola'], sleeve, axis, {**element['kroj'], 'grubosc_mm': element['grubosc_mm']})
        elif kind == 'kolnierz':
            made.update(neck(who, cut, out, w, t, loop, entry['id'], element))
        elif kind == 'listwa':
            made.update(placket(who, pieces.Pod([e for k, e in made.items() if k in ('przod', 'karczek')]), entry['id'], element))
        elif kind == 'kieszen':
            made[entry['id']] = pieces.pocket(entry['id'], element['rola'], pieces.Pod([made[entry['na']]]), chest_pocket(who, element))
    return made


def chest_pocket(who, element):
    """The pocket's card with its place on this body: his left breast, its top at the chest's level between the armpits."""
    k = {**element['kroj'], 'grubosc_mm': element['grubosc_mm'], 'luz_mm': element['luz_mm']}
    at, size = who.s.at, abs(who.s.at['UpperArm'][0]) / .147
    width, height = (v * min(size, 1) for v in k['rozmiar_mm'])
    top = who.s.y['biust'] * 1000 + 20
    return {**k, 'srodek_mm': [abs(at['UpperArm'][0]) * 1000 * .52, top - height / 2], 'rozmiar_mm': [width, height]}


def placket(who, pod, name, element):
    """The strip down the front's middle from the collar to under the belt, and its buttons."""
    k, levels = element['kroj'], np.arange(who.s.at['Neck'][1] + .05, who.belt, -.002)
    hit = ~np.isnan(pieces.cast(np.column_stack([0 * levels, levels, 0 * levels]), np.tile([0, 0, -1.0], (len(levels), 1)), pod.p, pod.t))
    top, low = levels[np.argmax(hit)] - .006, max(who.belt - .02, levels[np.flatnonzero(hit)[-1]] + .004)  # on a big belly the tucked cloth ends higher
    ys = np.linspace(top, low, 15)
    path = pod.front(np.zeros(15), ys)
    up = pieces.evened_rows(pod.under(path)[1] * [0, 1, 1], 2)
    strip = pieces.ribbon(name, element['rola'], path, pieces.unit(up), k['szerokosc_mm'] / 1000, element['grubosc_mm'] / 1000, pod)
    at = np.linspace(top - .02, who.belt + .05, k['guziki'])
    return {name: strip, 'guziki': pieces.buttons('guziki', 'guzik', pieces.Pod([strip]).front(np.zeros(len(at)), at), pieces.Pod([strip]), k)}


def neck_of(who, p, t):
    """neck(angle, y) of a body from its skin in the collar's centimetres, for `collar.leaf`."""
    ys, ways = np.arange(-14, 6, .5), np.linspace(-np.pi, np.pi, 73)
    rows = []
    for y in ys:
        q = crossing(p, t, y) - collar.AXIS[[0, 2]]
        a, r = np.arctan2(q[:, 0], q[:, 1]), np.hypot(q[:, 0], q[:, 1])
        k = np.argsort(a)
        rows.append(np.minimum(np.interp(ways, a[k], r[k], period=2 * np.pi), NECK_CM))
    rows = pieces.evened_rows(np.array(rows), 2)

    def neck(a, y):
        a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float))
        at = np.clip((y - ys[0]) / .5, 0, len(ys) - 1.001)
        turn = ((a + np.pi) % (2 * np.pi)) / (2 * np.pi) * 72
        i, j = at.astype(int), np.minimum(turn.astype(int), 71)
        u, v = at - i, turn - j
        return (rows[i, j] * (1 - v) + rows[i, j + 1] * v) * (1 - u) + (rows[i + 1, j] * (1 - v) + rows[i + 1, j + 1] * v) * u
    return neck


def lying(who, on, at, used, count, out, t, w, tri):
    """The points `on` of a plain collar's leaf (its places on the template `at`, their numbers `used` in a net of `count`) with the fall one smooth sheet:
    each column of it goes up from the shirt (out, t) as a whole, by a way that is even round the neck. Point by point it copied every crease under it."""
    cols = count // FALL[2]
    row, col = np.divmod(used, cols)
    net = np.zeros((FALL[2], cols, 3))
    net[row, col] = at + evened(at, tri, on - at, LEVEL)
    back = ss(.08, .18, .5 - np.abs(np.linspace(0, 1, cols) - .5))[:, None]  # the points in front keep their cut
    middle = net[FALL[0]].mean(0)
    for k in range(FALL[1]):  # round the neck's axis: evened as they stand, the points would draw together into a smaller ring
        d = net[k] - middle
        plain = np.column_stack([np.hypot(d[:, 0], d[:, 2]), d[:, 1]])
        far, up = ((pieces.evened_rows(plain, LEVEL) - plain) * back).T
        shift = np.column_stack([d[:, 0] * far / plain[:, 0], up, d[:, 2] * far / plain[:, 0]])
        net[k:FALL[2] if k == FALL[1] - 1 else k + 1] += shift  # the hem goes with its edge
    low = net[FALL[0] + 1:FALL[1]]
    place, n, _ = lent(low.reshape(-1, 3), out, t, w)
    short = np.maximum(OFF_SHIRT - ((low.reshape(-1, 3) - place) * n).sum(1), 0).reshape(-1, cols).max(0)
    for _ in range(LEVEL):
        short = np.maximum(short, pieces.evened_rows(short[:, None], 1)[:, 0])
    way = pieces.unit(pieces.evened_rows(n.reshape(-1, cols, 3).mean(0), LEVEL))
    net[FALL[0]:] += (way * pieces.evened_rows(short[:, None], 4)) * ss(FALL[0] - 1, FALL[0] + 2, np.arange(FALL[0], FALL[2]))[:, None, None]
    return net[row, col]


def smoothed_leaf(on, tri, row, out, t):
    """(points, normals) of the leaf `on` of Mori's collar, `row`: of its net each point is in: clear of the shirt (out, t), and its hem turned in lit as the leaf's
    edge it hangs from. With normals of its own the hem looked aside, and the engine's rim light made a bright splinter of it."""
    fall = tri[(row[tri] > FALL[0]).all(1) & (row[tri] < FALL[1]).all(1)]
    k, share = basewear.nearest(out, on, fall)
    way, up = (np.einsum('nk,nkc->nc', share, x[fall[k]]) for x in (on, placed(on, tri)))
    far = np.linalg.norm(way - out, axis=1)
    # not the shirt beside the leaf, or its edge would run after it, nor what is through it already: nobody sees that, and it is cut away
    under = np.intersect1d(np.flatnonzero((far < 2 * OVER_SHIRT) & (share.min(1) > .01) & (((way - out) * up).sum(1) > 0)), t)
    clear = basewear.cleared(on, fall, out, under[:, None].repeat(3, 1), OVER_SHIRT)
    n = placed(clear, tri[(row[tri] < FALL[1]).all(1)])
    hem, edge = np.flatnonzero(row >= FALL[1]), np.flatnonzero(row == FALL[1] - 1)
    above = edge[cKDTree(on[edge]).query(on[hem])[1]]
    clear[hem] += (clear - on)[above]
    n[hem] = n[above]
    return clear, n


def neck(who, cut, out, w, t, loop, name, element):
    """The collar of E3b over the shirt: cut on the template, where its numbers are, and taken to the body by the field."""
    n = evened(cut.p, t, normals(cut.p, t), 3)
    q = who.place.local(cut.p + n * basewear.ROOM)
    chest = who.bone('J_Bip_C_UpperChest')
    made, k = {}, element['kroj']
    if loop is not None:
        q = collar.drop_shoulders(q)
        skin = who.card['skora']
        order, yp, yw, yt = collar.yoke(q, w, loop, who.card['szyja'], chest, skin)
        on = who.taken(yp, q, out, w)
        on[:len(order)] = out[order]
        yt = collar.turned_out(yp, yt, collar.AXIS + [0, -20, 0])[:, ::-1]
        yw[:len(order)] = w[order]
        made['karczek'] = Element('karczek', 'top', on, placed(on, yt), four(yw), yt, np.concatenate([np.zeros(len(order)), np.full(len(on) - len(order), .05)]))
        lp, lw, shape = np.concatenate([q, yp]), np.concatenate([w, yw]), collar.Fason()
        lt = np.concatenate([t, yt[:, ::-1] + len(q)])
        inside = who.card['szyja']
    else:
        lp, lw, lt, inside = q, w, t, neck_of(who, who.place.local(who.s0.p), who.s0.t[who.s0.arm[who.s0.t].mean(1) < .3])
        ring = neckline(cut.p, t)
        a, _ = collar.polar(q[ring])
        o = np.argsort(a)
        level = lambda b: np.interp(b, a[o], q[ring][o, 1], period=2 * np.pi) - .3
        front, back = k['stojka_przod_mm'] / 10, k['stojka_tyl_mm'] / 10
        shape = collar.Fason(lambda b: level(b) + front + (back - front) * collar.ss(.3, 2.2, np.abs((np.asarray(b) + np.pi) % (2 * np.pi) - np.pi)), level, collar.FRONT)
    near = lt[(lp[lt][..., 1].max(1) > -20) & (np.abs(lp[lt][..., 0]).max(1) < 22)]
    p, lw, uv, tri = collar.leaf(lp, near, lw, inside, chest, shape)
    tri = collar.turned_out(p, tri, collar.AXIS + [0, -9, 0])
    full = np.linalg.norm(np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]), axis=1) > 1e-9
    used, tri = np.unique(tri[full], return_inverse=True)
    tri = tri.reshape(-1, 3)[:, ::-1]
    at = who.place.world(p[used])
    on = who.taken(p[used], q, out, w)
    if loop is None:
        on = lying(who, on, at, used, len(p), out, t, w, tri)
    n = placed(on, tri)
    if loop is not None:
        on, n = smoothed_leaf(on, tri, used // (len(p) // FALL[2]), out, t)
    down = (uv[used, 1] * 1024 - collar.SWATCH[1] - 6) / (collar.SWATCH[3] - collar.SWATCH[1] - 12)
    made[name] = Element(name, element['rola'], on, n, four(lw[used]), tri, np.abs(1 - down) * .05)
    return made


def trousers(who, build):
    made = {}
    for entry, element in build:
        name, role = entry['id'], entry.get('rola', element['rola'])
        if element['rodzaj'] == 'nogawki':
            p, t = who.legs, who.legs_t
            around = rims(t)
            made[name] = Element(name, role, p, placed(p, t), four(who.cut.trousers_w), t, pieces.from_edges(p, t, np.concatenate([around[:, [0, 2]], around[:, [1, 0]]])))
        elif element['rodzaj'] == 'pasek':
            wide, thick = element['kroj']['szerokosc_mm'] / 1000, element['grubosc_mm'] / 1000
            made[name] = belt(who, name, role, wide, thick, pieces.Pod([made[entry['na']]]))
        else:
            strap = made[entry['na']]
            front = strap.p[np.argmin(strap.p[:, 2] + 9 * np.abs(strap.p[:, 0]))]
            pod = pieces.Pod([strap])
            at = pod.front([0], [who.belt - .017])[0]
            made[name] = pieces.buckle(name, role, at if at[2] < 0 else front, np.array([1.0, 0, 0]), pod, {**element['kroj'], 'grubosc_mm': element['grubosc_mm']})
    return made


def belt(who, name, role, wide, thick, pod):
    """The trousers' belt: a closed band round their upper edge, its lip over it."""
    ring = max(loops(pod.t), key=lambda r: pod.p[r, 1].mean())
    q = pod.p[ring]
    m, path = 32, np.concatenate([q, q[:1]])
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    even = np.linspace(0, s[-1], m, endpoint=False)
    top = np.column_stack([np.interp(even, s, path[:, i]) for i in range(3)])
    n = pod.under(top - [0, .004, 0])[1] * [1, 0, 1]
    n = pieces.unit(n)
    rows = [(-wide, -.002), (-wide, thick), (-wide / 2, thick + .001), (.002, thick), (.002, -.0015), (-.012, -.0015)]
    lean = [(1, -1.2), (1, -.35), (1, 0), (1, .5), (-.4, 1), (-1, .1)]
    p = []
    for y, off in rows:
        at, _, _ = pod.under(top + [0, min(y, 0), 0])
        p.append(at + [0, max(y, 0), 0] + n * off)
    p, nn = np.concatenate(p), np.concatenate([pieces.unit(n * a + np.array([0, 1.0, 0]) * b) for a, b in lean])
    t = pieces.outward(p, pieces.net(len(rows), m, True), np.where((np.arange(len(p)) < 3 * m)[:, None], nn, 0))
    band = pod.t[(pod.p[pod.t][:, :, 1] > top[:, 1].min() - wide - .01).all(1)]
    outer = (t >= m).all(1) & (t < 4 * m).all(1)
    p[m:4 * m] = basewear.cleared(p, t[outer], pod.p, band, .0015)[m:4 * m]  # the trousers bulge between the belt's points
    return Element(name, role, p, nn, four(pod.under(p)[2]), t, np.repeat([0, .001, wide / 2, .001, .02, .02], m))


def dress(who, garment, elements, materials, card, worn):
    """{name: Element} of a garment sewn on the body; `elements`, `materials`: {key: the library's card}, `worn`: the elements of the layers under it."""
    build = []
    for entry in garment['elementy']:
        base = gcard.sewn(entry, garment, elements, materials)
        build.append((entry, {**base, 'kroj': {**base['kroj'], **entry.get('kroj', {}), **card.get('kroj', {}).get(garment['klucz'] + '.' + entry['id'], {})}}))
    kinds = {e['rodzaj'] for _, e in build}
    if any(e.get('rodzaj') == 'wyloga' for e, _ in build):
        made = coat(who, garment['kroj'], build, worn)
    elif 'kolnierz' in kinds:
        made = shirt(who, {**garment['kroj'], 'kolnierz': next(e['kroj'] for _, e in build if e['rodzaj'] == 'kolnierz')}, build)
    elif 'nogawki' in kinds:
        made = trousers(who, build)
    elif 'przyszwa' in kinds:
        made = shoes(who, build)
    else:
        made = apron(who, card, build, worn)
    for name in {n for j in garment['polaczenia'] for n in (j['a'], j['b'])}:
        if name not in made:
            raise ValueError(f"{garment['klucz']}: połączenie z nieznanym elementem {name}")
    sewn([made[k] for k in made])
    return made
