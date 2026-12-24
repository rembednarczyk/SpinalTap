"""Cuts and sews a garment from its card on a finished body (ADR-0132 E3e): shirt, trousers, apron.

`Postac` is the body to dress: the template's skin on the card's field, so a figure whose own skin has a gap under the clothes (Mori's
head comes with a bare neck) is dressed like any other. The shirt and the trousers are E3c's own, hung by `basewear.py`; here they are split
along the seams, tucked in, and get the collar of E3b.
"""
import copy

import numpy as np

import drape
import pieces
from panels import Element, cut_out, four, lent, loops, placed, rims, sewn, split
import basewear  # noqa: E402  (panels.py has put characters/ on the path)
import collar  # noqa: E402
from bodywarp import ss  # noqa: E402
from wearcut import Obrys, crossing, evened, normals  # noqa: E402

TUCK, UNDER_BELT, BLOUSE, HEM = .007, .030, .07, .026  # metres the shirt lies inside the trousers, the hem's least depth under their edge, the height in which it comes in, and the depth it is cut at once it hangs: the belt covers it whole
FORK_HELD, FORK_WIDE = .35, .10  # the hips' share in the middle of the trousers' fork, and the metres to each side over which it ends: more tears the lap of a stout figure when she sits
LEVEL = 30  # rounds that even the way the collar goes with the shirt under it, or its lower edge copies every crease
ARMHOLE = .012  # metres the sleeve's seam lies out from the shoulder's joint
STRAP_ROOM = .004  # metres between a strap and what it crosses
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
        from scipy.spatial import cKDTree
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
    up = evened_rows(pod.under(path)[1] * [0, 1, 1], 2)
    strip = pieces.ribbon(name, element['rola'], path, pieces.unit(up), k['szerokosc_mm'] / 1000, element['grubosc_mm'] / 1000, pod)
    at = np.linspace(top - .02, who.belt + .05, k['guziki'])
    return {name: strip, 'guziki': pieces.buttons('guziki', 'guzik', pieces.Pod([strip]).front(np.zeros(len(at)), at), pieces.Pod([strip]), k)}


def evened_rows(v, rounds):
    for _ in range(rounds):
        v = np.concatenate([v[:1], .25 * v[:-2] + .5 * v[1:-1] + .25 * v[2:], v[-1:]])
    return v


def neck_of(who, p, t):
    """neck(angle, y) of a body from its skin in the collar's centimetres, for `collar.leaf`."""
    ys, ways = np.arange(-14, 6, .5), np.linspace(-np.pi, np.pi, 73)
    rows = []
    for y in ys:
        q = crossing(p, t, y) - collar.AXIS[[0, 2]]
        a, r = np.arctan2(q[:, 0], q[:, 1]), np.hypot(q[:, 0], q[:, 1])
        k = np.argsort(a)
        rows.append(np.minimum(np.interp(ways, a[k], r[k], period=2 * np.pi), NECK_CM))
    rows = evened_rows(np.array(rows), 2)

    def neck(a, y):
        a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float))
        at = np.clip((y - ys[0]) / .5, 0, len(ys) - 1.001)
        turn = ((a + np.pi) % (2 * np.pi)) / (2 * np.pi) * 72
        i, j = at.astype(int), np.minimum(turn.astype(int), 71)
        u, v = at - i, turn - j
        return (rows[i, j] * (1 - v) + rows[i, j + 1] * v) * (1 - u) + (rows[i + 1, j] * (1 - v) + rows[i + 1, j + 1] * v) * u
    return neck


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
        shape = collar.Fason(lambda b: level(b) + front + (back - front) * collar.ss(.3, 2.2, np.abs((np.asarray(b) + np.pi) % (2 * np.pi) - np.pi)), level)
    near = lt[(lp[lt][..., 1].max(1) > -20) & (np.abs(lp[lt][..., 0]).max(1) < 22)]
    p, lw, uv, tri = collar.leaf(lp, near, lw, inside, chest, shape)
    tri = collar.turned_out(p, tri, collar.AXIS + [0, -9, 0])
    full = np.linalg.norm(np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]), axis=1) > 1e-9
    used, tri = np.unique(tri[full], return_inverse=True)
    tri = tri.reshape(-1, 3)[:, ::-1]
    at = who.place.world(p[used])
    on = who.taken(p[used], q, out, w)
    if loop is None:
        flat = at + evened(at, tri, on - at, LEVEL)
        high, far = lent(flat, out, t, w), lambda x: (lambda place, n, _: ((x - place) * n).sum(1))(*lent(x, out, t, w))
        on = flat + high[1] * np.maximum(far(on) - far(flat), 0)[:, None]  # even, and no nearer to the shirt than it was
    down = (uv[used, 1] * 1024 - collar.SWATCH[1] - 6) / (collar.SWATCH[3] - collar.SWATCH[1] - 12)
    made[name] = Element(name, element['rola'], on, placed(on, tri), four(lw[used]), tri, np.abs(1 - down) * .05)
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


def apron(who, card, build, worn):
    """The apron's elements over the garments `worn` = [Element]."""
    pod, made = pieces.Pod([e for e in worn if not e.name.startswith(('rekaw', 'mankiet'))]), {}
    for entry, element in build:
        name, role, kind = entry['id'], entry.get('rola', element['rola']), entry.get('rodzaj', element['rodzaj'])
        k = {**element['kroj'], 'grubosc_mm': element['grubosc_mm'], 'luz_mm': element['luz_mm']}
        if kind == 'fartuch':
            sheet = made[name] = bib(who, name, role, card, k, pod)
            top, waist = sheet.p[:, 1].max(), k['talia_mm'] / 1000
        elif kind == 'kieszen':
            made[name] = pieces.on_net(name, role, sheet, *BIB, k)
        elif kind == 'pasek' and k['rodzaj'] == 'troczek':
            made[name] = waist_strap(who, name, role, waist, k, pieces.Pod([*pod.elements, *(e for n, e in made.items() if n.startswith('szelka'))]), sheet)
        elif kind == 'pasek':
            made[name] = shoulder_strap(who, name, role, 1 if entry['strona'] == 'R' else -1, top, waist, k, pieces.Pod([*pod.elements, *(e for n, e in made.items() if n.startswith('szelka'))]), card['fartuch_mm'][0][1] / 1000)
            made[name] = pieces.joined(name, [made[name], pieces.tack(role, [strap_x(card, k, entry['strona']), top - TACK], sheet, k)])
        else:
            under = made[entry['na']]
            strap = pieces.Pod([under])
            tacks = [pieces.tack(under.role, [x, waist], under, k, 1) for x in (-CROSSED, CROSSED)]
            half = np.abs(sheet.p[np.abs(sheet.p[:, 1] - waist) < .03][:, 0]).max()
            made[entry['na']] = pieces.joined(under.name, [under, *tacks, *(pieces.tack(under.role, [x, waist], sheet, k) for x in (-half + TACK, half - TACK))])
            made[name] = pieces.buckle(name, role, strap.front([0], [waist], 1)[0], np.array([1.0, 0, 0]), strap, k)
    return made


TACK, CROSSED = .020, .085  # metres from the sheet's edge to the middle of a strap's stitched end, and from the back's middle to where the straps meet the waist's


def strap_x(card, k, side):
    return (1 if side == 'R' else -1) * (card['fartuch_mm'][0][1] - k['szerokosc_mm'] * .7) / 1000


def bib(who, name, role, card, k, pod):
    """The apron's sheet: bib and skirt in one, falling from the chest and the belly, `grubosc_mm` thick all round."""
    outline = np.array(card['fartuch_mm'], float) / 1000
    outline = outline[np.argsort(outline[:, 0])]
    high, low, thick, room = outline[-1, 0], outline[0, 0], k['grubosc_mm'] / 1000, k['luz_mm'] / 1000
    cloth = Obrys(pod.p, pod.t, low - .01, high + .005, None, lambda y, _: room, lambda way: .05 + 0 * way, lambda way: ss(.2, .7, -np.cos(way)))
    rows, cols = BIB
    lap = np.linspace(who.belt + .03, who.s.at['UpperLeg'][1] - .11, 8)  # rows lie closest where the lap folds the sheet
    ys = np.concatenate([[high], np.linspace(high - RING, lap[0], 4)[:-1], lap[:-1], np.linspace(lap[-1], low + RING, rows - 12), [low]])
    u = np.linspace(-1, 1, cols - 2)
    fine = np.linspace(0, 1.9, 96)  # radians round from the front
    front, back = [], []
    for y in ys:
        half = np.interp(y, *outline.T)
        q = cloth.on(np.pi - fine, np.full(96, y))
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        across = np.concatenate([[-half], u * (half - RING), [half]])
        way = np.interp(np.abs(across), s, fine) * np.sign(across)
        front.append(cloth.on(np.pi + way, np.full(cols, y)))
    p = np.concatenate(front)
    t = pieces.outward(p, pieces.corners_open(rows, cols), np.tile([0, 0, -1.0], (len(p), 1)))
    w = hung_weights(who, p, t, pod)
    free, rest = ss(who.belt - .01, who.belt - .07, p[:, 1]), p
    p, w = drape.learnt(p, t, w, free, (who.legs, who.legs_t, who.cut.trousers_w), who.s.at, who.names, SWAY, np.arange(rows * cols).reshape(rows, cols)[:, ::-1].ravel())
    p, w = ringed(p, rest, rows, cols), ringed(w, rest, rows, cols)
    n = placed(p, t)
    walk = [*range(cols), *range(2 * cols - 1, rows * cols, cols), *range(rows * cols - 2, (rows - 1) * cols - 1, -1), *range((rows - 2) * cols, 0, -cols)]
    grid = np.arange(len(p)).reshape(rows, cols)
    inner = np.array([grid[min(max(k // cols, 1), rows - 2), min(max(k % cols, 1), cols - 2)] for k in walk])
    edge = np.maximum(pieces.from_edges(p, t, np.column_stack([walk, np.roll(walk, -1)])), RING)
    edge[np.concatenate([grid[1, 1:-1], grid[-2, 1:-1], grid[1:-1, 1], grid[1:-1, -2]])], edge[walk] = RING, 0
    # behind it only the hem turned in: a whole second sheet came through the first in the folds of a lap
    m, total = len(walk), len(p)
    front, low, turned = np.array(walk), total + np.arange(m), total + m + np.arange(m)
    strip = lambda a, b: np.concatenate([np.column_stack([a, np.roll(a, -1), b]), np.column_stack([np.roll(a, -1), np.roll(b, -1), b])])
    back = drape.behind(p, t, w, who.s.at, who.names)
    out = pieces.unit(p[walk] - (p[walk] * [0, 1, 1]).mean(0) * [0, 1, 1])
    out = pieces.unit(out - (out * n[walk]).sum(1)[:, None] * n[walk])
    q = np.concatenate([p, p[walk] + back[walk] * thick, p[inner] + back[inner] * UNDER_SHEET])
    nn = np.concatenate([n, pieces.unit(-n[walk] + .6 * out), -n[inner]])
    nn[walk] = pieces.unit(n[walk] + .35 * out)
    hem = np.concatenate([strip(front, low), strip(low, turned)])
    full = np.linalg.norm(np.cross(q[hem[:, 1]] - q[hem[:, 0]], q[hem[:, 2]] - q[hem[:, 0]]), axis=1) > 1e-9
    hem = pieces.outward(q, hem[full], np.concatenate([np.zeros((total, 3)), nn[total:]]))
    return Element(name, role, q, nn, four(np.concatenate([w, w[walk], w[inner]])), np.concatenate([t, hem]), np.concatenate([edge, np.zeros(m), np.full(m, .0024)]))


def ringed(x, rest, rows, cols):
    """The values `x` of a sheet's points with those of the ring inside its low edge and its sides put between their neighbours', as they lay at `rest`: a learnt
    ring came down to the very edge, and the hem turned in there stuck out through the sheet."""
    x, rest = x.reshape(rows, cols, -1).copy(), rest.reshape(rows, cols, 3)

    def between(low, ring, high):
        a, b = (np.linalg.norm(rest[ring] - rest[k], axis=-1, keepdims=True) for k in (low, high))
        x[ring] = (x[low] * b + x[high] * a) / (a + b)
    between(np.s_[-1], np.s_[-2], np.s_[-3])
    between(np.s_[:, 0], np.s_[:, 1], np.s_[:, 2])
    between(np.s_[:, -1], np.s_[:, -2], np.s_[:, -3])
    return x.reshape(rows * cols, -1)


UNDER_SHEET = .0015  # metres the turned-in hem's inner edge lies behind the sheet


def face():
    """How many of an apron sheet's points, the first ones, are its front."""
    return BIB[0] * BIB[1]


BIB, RING = (16, 13), .012  # rows and columns of the sheet's net, and metres from its edge to the ring of points inside it: the seams are drawn between the two
APRON_ACROSS, THIGH_FROM = .10, .07  # metres each side of the middle over which the skirt passes from one thigh to the other, and from the middle to where a thigh's own cloth is asked
SOFT = 6  # rounds the skirt's weights are evened
SWAY = .014  # metres the skirt is learnt to keep off the trousers


def hung_weights(who, p, t, pod):
    """The sheet's weights: those of the cloth under it, and below the belt those of the trousers on each thigh's front, the knee's and the hips' share
    too, passing over in the middle: a sheet of the thigh's bone alone turns further than the trousers do, sinks behind them in a run and stands off the lap."""
    aside = np.maximum(np.abs(p[:, 0]), THIGH_FROM)
    left, right = (pod.under(np.column_stack([side * aside, p[:, 1:]]))[2] for side in (-1, 1))
    k = ss(APRON_ACROSS, -APRON_ACROSS, p[:, 0])[:, None]
    w = pod.under(p)[2]
    low = ss(who.belt + .02, who.belt - .04, p[:, 1])[:, None]
    return w + low * (evened(p, t, left * k + right * (1 - k), SOFT) - w)


def waist_strap(who, name, role, y, k, pod, sheet):
    """The strap round the back at the height `y`, from one edge of the sheet to the other, its ends under it."""
    wide = k['szerokosc_mm'] / 1000
    cloth = Obrys(pod.p, pod.t, y - wide, y + wide, None, lambda *_: STRAP_ROOM, lambda way: 0 * way)
    row = sheet.p[:face()]
    row = row[np.abs(row[:, 1] - y) < .03]
    end = np.abs(cloth.way(row)).min() + .06
    ways = np.linspace(-end, end, 25)
    path = cloth.on(ways, np.full(25, y))
    return pieces.ribbon(name, role, path, pieces.unit((path - path.mean(0)) * [1, 0, 1]), wide, k['grubosc_mm'] / 1000, pod)


def shoulder_strap(who, name, role, side, top, waist, k, pod, half):
    """A strap from the bib's corner over the shoulder and across the back to the waist on the other side."""
    arm, wide = who.s.at['UpperArm'], k['szerokosc_mm'] / 1000
    core = np.array([0, arm[1] - .16, arm[2] + .01])
    x = side * (half - wide * .7)
    stops = np.array([[x, top - .03, -.13], [side * abs(arm[0]) * .74, arm[1] + .04, arm[2] + .005], [side * .035, arm[1] - .09, .12], [-side * CROSSED, waist + .005, .11]])
    stops[0], stops[3] = pod.front([x], [top - .03])[0], pod.front([stops[3, 0]], [waist], 1)[0]
    way = pieces.unit(stops - core)
    steps, ways = (7, 7, 9), []
    for a, b, m in zip(way, way[1:], steps):
        angle = np.arccos(np.clip(a @ b, -1, 1))
        ways += [(np.sin((1 - q) * angle) * a + np.sin(q * angle) * b) / np.sin(angle) for q in np.linspace(0, 1, m, endpoint=False)]
    ways = evened_rows(np.array([*ways, way[-1]]), 4)
    far = pieces.cast(core, ways, pod.p, pod.t)
    if np.isnan(far).any():
        raise ValueError(f'{name}: szelka nie trafia w tkaninę')
    for _ in range(12):  # taut: it runs over a hollow
        far = np.maximum(far, np.concatenate([far[:1], (far[:-2] + far[2:]) / 2, far[-1:]]))
    path = core + ways * (far + STRAP_ROOM)[:, None]
    return pieces.ribbon(name, role, path, ways, wide, k['grubosc_mm'] / 1000, pod)


def dress(who, garment, elements, card, worn):
    """{name: Element} of a garment sewn on the body; `elements`: {key: the library's card}, `worn`: the elements of the layers under it."""
    build = []
    for entry in garment['elementy']:
        base = elements[entry['element']]
        over = {k: v for k, v in entry.items() if k in ('luz_mm', 'grubosc_mm', 'rola', 'material')}
        build.append((entry, {**base, **over, 'kroj': {**base['kroj'], **entry.get('kroj', {}), **card.get('kroj', {}).get(garment['klucz'] + '.' + entry['id'], {})}}))
    kinds = {e['rodzaj'] for _, e in build}
    if 'kolnierz' in kinds:
        made = shirt(who, {**garment['kroj'], 'kolnierz': next(e['kroj'] for _, e in build if e['rodzaj'] == 'kolnierz')}, build)
    elif 'nogawki' in kinds:
        made = trousers(who, build)
    else:
        made = apron(who, card, build, worn)
    for name in {n for j in garment['polaczenia'] for n in (j['a'], j['b'])}:
        if name not in made:
            raise ValueError(f"{garment['klucz']}: połączenie z nieznanym elementem {name}")
    sewn([made[k] for k in made])
    return made
