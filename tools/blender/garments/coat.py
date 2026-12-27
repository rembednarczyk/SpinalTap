"""The coat (ADR-0132 E3f): to the knees, worn open, over a shirt and trousers; its two flaps hang on chains of bones (`coatchains.py`).

One net runs from the collar to the hem. Down to the belt it is cut from the skin as the shirt is (`tailor.py`) and lies over what is worn; below it two nets, a
flap to each side from the front edge round the hip to the vent behind, fall straight from the seat and flare. Each point of a flap keeps its place in it
(`FLAP`): the chains take their shares from it.
"""
import numpy as np

import basewear
import pieces
from bodywarp import ss
from panels import Element, cut_out, four, loops, placed, rims, split
from wearcut import Obrys, evened, normals

FLAP = 3  # columns behind a point's weights: its place from the front edge (0) to the vent (1), from the belt (0) to the hem (1), and 1 at a flap's points
ROWS = 0, .05, .12, .21, .31, .42, .54, .66, .77, .885, .97, 1  # of a flap's net, from the belt to the hem
CLOSE = .012  # metres the shoulders and the sleeves lie over the shirt's own cut
OFF = .005  # the least metres between the coat and what is worn under it
PAD = .008  # metres the shoulder is squared by
WIDEST = .034  # metres between two points of the seam at the belt at most: the flap's columns start there
PIPED = .0035  # metres the inner side of the edge stands out before the outer one: with the drawn line it is as wide as a pixel from three metres
CREASES = (.17, .12, .10), (.34, .04, .16), (.60, -.03, .22), (.79, -.08, .34)  # a flap's folds: the place of each at the hem, how far its upper end leans to the hip, and where below the belt it begins
FOLD = .019, .10, .011  # metres the cloth stands out between two creases at the hem (none goes into the trousers), the share of the flap over which it does so beside its two edges, and metres from a crease to the columns beside it
DEEP = .8  # how dark a crease is at its bottom: the toon light has two tones, and a fold 2 cm deep turned from neither
FAN = (0, .12, .2, .29, .37, .40, .53, .68, .8, 1), (23, 27, 48, 65, 71, 110, 128, 140, 143, 145), .9  # places round a flap from its front edge, the degrees by which the cloth looks away from the front there, and the share
# of that turn in its normals: on the flat side of a coat they all came to look past the eye at once, and the rim of light, two fingers wide on a leg, filled it from the hip to the hem
INNER = (0, .1, .25, .5, 1), (80, 72, 60, 45, 25)  # the same of the lining, away from the front to the other side: one sees it through the open front or on a flap that is thrown up
CUFF = {'szerokosc_mm': 28, 'grubosc_mm': 2, 'podwiniecie_mm': 25}, 14, (.10, .02)  # the sleeve's band, its sides, and metres from its end over which the sleeve grows round
IN = .22, .6  # how fast the back comes in to the waist, metres a metre, and how much less it spans the hollow there than the front does
LINED = .003, .10, .30  # metres the lining lies under the wool, how far it reaches from the front edges over the belt, and how much darker it is
LAPS_FROM = .10  # metres under the belt from which on the two flaps lap whole
UNDER = .008  # metres his right flap runs before the left one where they lap
SEEN = .004  # metres the left one's edge runs past the middle
STILL = (.92, .62, .45), (.0, .55, 1)  # a thigh's share in the still flap: at the front edge, the side and the vent; how it grows below the belt


def coat(who, card, build, worn):
    """The coat's elements over the garments `worn` = [Element]; the weights of the flaps' points carry `FLAP` columns more."""
    k = card
    entry = {e['id']: (e, own) for e, own in build}
    k = {**k, 'luz_mm': entry['przod_L'][1]['luz_mm']}
    form = Form(who, k, worn)
    out, t, w, arm = top(who, k, worn, form)
    round_ends(who, out, arm, t)
    p, t, w = with_flaps(who, form, out, t, w)
    n = fanned(form, p, placed(p, t), w)
    made, cuffs, mid = {}, {}, p[t].mean(1)
    flap = w[t][:, :, -1].all(1) & (mid[:, 1] < form.belt)
    side = np.where(np.where(flap, w[t][:, :, -1].sum(1), mid[:, 0]) < 0, 'L', 'R')  # where the flaps lap each runs past the middle
    sleeve = arm[t].min(1) >= 0 if len(arm) == len(p) else np.concatenate([arm, np.full(len(p) - len(arm), -1.0)])[t].mean(1) > 0
    front = np.where(flap, w[t][:, :, -FLAP].mean(1) < np.where(side == 'L', form.side[-1], form.side[1]), form.seam(mid) > 0)
    for name, (e, own) in entry.items():
        if own['rodzaj'] != 'panel':
            continue
        kind, s = name.split('_')
        mask = (side == s) & (sleeve if kind == 'rekaw' else ~sleeve & (front if kind == 'przod' else ~front))
        e = made[name] = cut_out(name, own['rola'], p, n, w, t, mask)
        on = e.w[:, -1] != 0
        e.shade[on] = DEEP * dark(e.w[on, -FLAP], e.w[on, 1 - FLAP])
        if kind == 'rekaw':
            e = made[name] = pieces.rounded(e, CUFF[1])
            cuffs['mankiet_' + s] = pieces.cuff('mankiet_' + s, own['rola'], e, sleeve_way(who, -1 if s == 'L' else 1), CUFF[0])
    made['podszewka'] = lining(who, form, 'podszewka', entry['przod_L'][1]['rola'], p, t, w, sleeve)
    made['brzeg'] = turned_in(who, 'brzeg', entry['przod_L'][1]['rola'], p, t, n, w)
    if 'kolnierz' in entry:
        own = entry['kolnierz'][1]
        made['kolnierz'] = collar(who, form, 'kolnierz', own, [made[x] for x in made if x.startswith(('przod', 'plecy', 'rekaw'))])
    made.update(cuffs)
    for e in made.values():
        e.w, e.flap = e.w[:, :-FLAP], e.w[:, -FLAP:]
        e.form = form
    return made


def sleeve_way(who, side):
    """The way down a forearm."""
    return pieces.unit((who.s.at['Hand'] - who.s.at['LowerArm']) * [side * np.sign(who.s.at['Hand'][0]), 1, 1])


def round_ends(who, p, arm, t):
    """Makes the sleeves' ends round and cut square, in place: the skin they are cut from has a dozen uneven sides there."""
    for walk in loops(t):
        if np.abs(p[walk, 0]).min() < abs(who.s.at['LowerArm'][0]):
            continue
        side = np.sign(p[walk[0], 0])
        way, core = sleeve_way(who, side), p[walk].mean(0)
        own = np.flatnonzero((arm > .5) & (p[:, 0] * side > 0))
        off = p[own] - core
        far = off @ way
        out = off - far[:, None] * way
        wide = np.linalg.norm(out, axis=1)
        end = np.isin(own, walk)
        k = np.where(end, 1, ss(-CUFF[2][0], -CUFF[2][1], far))
        radius = np.linalg.norm(p[walk] - core - ((p[walk] - core) @ way)[:, None] * way, axis=1)
        near = wide + k * (np.percentile(radius, 60) - wide)
        far = np.where(end, 0, np.minimum(far, -.004 * k))
        p[own] = np.where((k > 0)[:, None], core + far[:, None] * way + out * (near / np.maximum(wide, 1e-9))[:, None], p[own])


def creases(r):
    """(the places of the creases, how far each has opened) at the share `r` below the belt."""
    at, lean, first = np.array(CREASES).T
    return at + lean * (1 - r), ss(first, first + .5, r)


def folds(s, r):
    """How far out of its even round a flap falls at the shares `s` from its front edge, `r` below the belt, in metres."""
    at, much = creases(r)
    at, much = np.concatenate([[0], at, [1]]), np.concatenate([[0], much, [0]])
    k = np.clip(np.searchsorted(at, s, side='right') - 1, 0, len(at) - 2)
    u = np.clip((s - at[k]) / (at[k + 1] - at[k]), 0, 1)
    wide = np.minimum(1, ss(0, FOLD[1], s) * ss(1, 1 - FOLD[1], s) + .15)
    return FOLD[0] * np.sin(np.pi * u) ** .8 * (much[k] + (much[k + 1] - much[k]) * u) * wide


def gathered(s, r, long, seam):
    """The places `s` of a flap's columns moved so that each crease has one of its own and one close by on either side, for `r` below the belt; `long`: metres round the flap;
    the column `seam`, of the side seam, stays."""
    marks, last = {0: 0, seam: s[seam], len(s) - 1: 1}, -1
    for hem, c in zip(creases(1)[0], creases(r)[0]):
        j = max(int(np.argmin(np.abs(s - hem))), last + 3)
        if abs(j - seam) < 2:
            j = seam + 2 if s[seam] <= hem else seam - 2
        marks.update({j - 1: c - FOLD[2] / long, j: c, j + 1: c + FOLD[2] / long})
        last = j
    at = np.array(sorted(marks))
    out = s + ss(.03, .3, r) * (np.interp(np.arange(len(s)), at, [marks[j] for j in at]) - s)
    assert (np.diff(out) > 0).all(), f'kolumny poły mijają się przy fałdzie: szew {s[seam]:.2f}, {len(s)} kolumn, {sorted(marks.items())}'
    return out


def dark(s, r):
    """How dark the points at the places (s, r) lie in the creases."""
    out = np.zeros(len(s))
    for level in np.unique(r):
        here = r == level
        for c, much in zip(*creases(level)):
            out[here] = np.maximum(out[here], much * np.clip(1 - np.abs(s[here] - c) / .012, 0, 1))
    return out


def fanned(form, p, n, w):
    """The normals `n` turned towards an even fan round the coat, whole from the belt down and less up to the armpits."""
    out = n.copy()
    for side in (-1, 1):
        ring = form.nets[side][1][0]
        way = side * form.cloth.way(ring)
        own = np.where(w[:, -1] == 0, np.sign(p[:, 0]) == side, w[:, -1] == side) & (p[:, 1] < form.pit)
        turn = side * form.cloth.way(np.column_stack([p[own, 0], np.maximum(p[own, 1], form.hem), p[own, 2]]))
        s = np.where(w[own, -1] == 0, np.interp(-turn, -way, form.nets[side][0][0]), w[own, -FLAP])
        a = np.radians(np.interp(s, *FAN[:2]))
        k = (FAN[2] * ss(form.pit, form.pit - .10, p[own, 1]))[:, None]
        out[own] = pieces.unit(n[own] * (1 - k) + np.column_stack([side * np.sin(a), 0 * a, -np.cos(a)]) * k)
    return out


class Form:
    """The outline the coat hangs in below the armpits, its lengths and its front edges."""

    def __init__(self, who, k, worn):
        self.at, self.belt = who.s.at, who.belt
        self.hem = self.at['LowerLeg'][1] + k['nad_kolanem_mm'] / 1000
        self.arm = self.at['UpperArm'][1]
        self.pit = self.arm - .075
        self.flare = k['rozszerzenie_na_m_mm'] / 1000
        self.laps = k['zaklad_rozciecia_mm'] / 1000
        self.open = np.array(k['rozpiecie_mm']) / 1000
        self.side = {}  # {side: the place of the side seam in its flap}
        self.flaps = {}  # {side: (the columns' places from the front edge to the vent, points [row, column])}, without its folds
        self.nets = {}  # {side: (the places [row, column], points [row, column])} as it is sewn
        pod = pieces.Pod([e for e in worn if not e.name.startswith(('rekaw', 'mankiet', 'kolnierz', 'karczek', 'klamra', 'guziki', 'listwa', 'kieszen'))])
        chest, room = k['luz_klatka_mm'] / 1000, k['luz_mm'] / 1000
        self.cloth = Obrys(pod.p, pod.t, self.hem - .02, self.arm, None, lambda y, _: float(np.interp(y, [self.belt, self.pit], [room, chest])), lambda way: .02 + IN[0] * np.maximum(np.cos(way), 0), lambda way: .8 - IN[1] * np.maximum(np.cos(way), 0))

    def on(self, way, y):
        """The coat's place at the turn `way` and the height `y`."""
        out = self.cloth.on(way, y)
        x, z = self.cloth.axis(y)
        far = np.stack([out[:, 0] - x, out[:, 2] - z], 1)
        far *= (1 + self.flare * np.maximum(self.belt - y, 0) / np.linalg.norm(far, axis=1))[:, None]
        return np.column_stack([x + far[:, 0], y, z + far[:, 1]])

    def half(self, y):
        """How far from the middle the front edges hang."""
        return np.interp(-np.asarray(y), [-self.arm, -self.belt, -self.hem], self.open)

    def front_way(self, y, side):
        """The turn at which a front edge lies."""
        fine = np.linspace(0, 1.4, 60)
        q = self.on(np.pi - fine, np.full(60, y))
        return side * (np.pi - np.interp(self.half(y), q[:, 0], fine))

    def back_way(self, y, side):
        """The turn at which the edge of the vent lies: that of his left flap, which one sees, close to the middle all the way as the seam over it, and that of the right one further past it, under the left."""
        past = self.laps * ss(self.belt - LAPS_FROM * .2, self.belt - LAPS_FROM, y) if side > 0 else SEEN * ss(self.belt, self.belt - LAPS_FROM, y)
        fine = np.linspace(-.6, .6, 41)
        return side * np.interp(-past, self.on(fine, np.full(41, y))[:, 0], fine)

    def seam(self, p):
        """Above nought in front of the side seam."""
        arm, hip = self.at['UpperArm'], self.at['UpperLeg']
        return np.interp(p[:, 1], [hip[1], self.pit, arm[1], arm[1] + .06], [hip[2] + .02, arm[2] + .012, arm[2] + .006, arm[2] - .002]) - p[:, 2]


def top(who, k, worn, form):
    """(points, triangles, weights, above nought in a sleeve) of the coat down to the belt, open in front."""
    import tailor
    s0, at0 = who.s0, who.s0.at
    joint, elbow, hand = (abs(at0[n][0]) for n in ('UpperArm', 'LowerArm', 'Hand'))
    cuff = (hand - k['rekaw_przed_nadgarstkiem_mm'] / 1000 - joint) / (elbow - joint)
    p0, t, w, arm, along = basewear.pattern(s0, cuff, -(basewear.BELT - .05), -.004)
    cut = tailor.Kroj(s0, p0, t, w, arm, along, ())
    p, out = basewear.draped(who.s, cut, who.field)
    n = evened(out, t, normals(out, t), 4)
    pad = np.exp(-(((np.abs(out[:, 0]) - abs(form.at['UpperArm'][0]) + .01) / .045) ** 2)) * np.maximum(n[:, 1], 0)
    close = out + n * CLOSE + np.column_stack([0 * pad, PAD * pad, 0 * pad])
    hung = form.on(form.cloth.way(out), np.clip(out[:, 1], form.hem, form.arm))
    aside = np.clip(np.abs(p[:, 0]) / abs(form.at['UpperArm'][0]) * 4.5 - 3.3, 0, 1)
    b = np.clip((form.arm - (form.arm - form.pit - .02) * aside - p[:, 1]) / .07, 0, 1) * (1 - arm)
    b = (b * b * (3 - 2 * b))[:, None]
    q = close * (1 - b) + np.column_stack([hung[:, 0], out[:, 1], hung[:, 2]]) * b
    q = evened(p, t, q, 3, cut.edge)
    under = [e for e in worn if e.name.startswith(('przod', 'plecy', 'pasek', 'nogawki', 'kieszen', 'listwa'))]
    for e in under:
        near = e.t[(e.p[e.t][:, :, 1] > form.belt - .06).all(1)]
        if len(near):
            q += evened(p, t, basewear.cleared(q, t, e.p, near, OFF + .003) - q, 2)
            q = basewear.cleared(q, t, e.p, near, OFF)
    width = w.shape[1]
    armhole = tailor.seams(s0)[0]
    rows = np.column_stack([w, q, arm])
    flat, t, rows = split(p0, t, rows, armhole)
    keep = lambda rows: rows[:, width:width + 3]

    def cut_at(f, both):
        """The hanging net cut where f = 0; with `both` its two sides stay."""
        nonlocal flat, t, rows
        x, t, rest = split(keep(rows), t, np.column_stack([rows, flat]), f)
        rows, flat = rest[:, :-3], rest[:, -3:]
        rows[:, width:width + 3] = x
        if not both:
            used, t = np.unique(t[f(x)[t].min(1) > -1e-6], return_inverse=True)
            rows, flat, t = rows[used], flat[used], t.reshape(-1, 3)
    cut_at(lambda x: x[:, 1] - form.belt, False)
    hole = lambda x: np.where(x[:, 2] < form.at['UpperArm'][2] - .01, np.abs(x[:, 0]) - form.half(x[:, 1]), 1.0)
    cut_at(hole, False)
    cut_at(lambda x: np.where((x[:, 2] > form.at['UpperArm'][2]) & (np.abs(x[:, 0]) < .1), x[:, 0], np.where(x[:, 0] < 0, -1.0, 1.0)), True)
    q, w = keep(rows).copy(), rows[:, :width]
    q[np.abs(q[:, 0]) < 1e-5, 0] = 0
    cut_at_side = form.seam
    x, t, rest = split(q, t, np.column_stack([w, flat]), cut_at_side)
    w, flat = rest[:, :width], rest[:, width:]
    hips = who.bone('J_Bip_C_Hips')
    b = (1 - ss(form.belt + .01, form.belt + .12, x[:, 1]))[:, None]
    return x, t, w * (1 - b) + hips * b, armhole(flat)


def finer_edge(p, t, w, walk):
    """The net with points put into the longest edges of the open edge `walk` until none is longer than `WIDEST`."""
    p, w, t, walk = list(p), list(w), [list(x) for x in t.tolist()], list(walk)
    i = 0
    while i + 1 < len(walk):
        a, b = walk[i], walk[i + 1]
        if np.linalg.norm(p[a] - p[b]) <= WIDEST:
            i += 1
            continue
        new = len(p)
        p.append((p[a] + p[b]) / 2)
        w.append((w[a] + w[b]) / 2)
        j = next(j for j, x in enumerate(t) if a in x and b in x)
        x = t[j]
        t[j] = [new if v == b else v for v in x]
        t.append([new if v == a else v for v in x])
        walk.insert(i + 1, new)
    return np.array(p), np.array(t), np.array(w), walk


def with_flaps(who, form, p, t, w):
    """The whole coat: the top with a flap sewn to its lower edge on either side; its weights with the `FLAP` columns."""
    w = np.column_stack([w, np.zeros((len(w), FLAP))])
    for side in (-1, 1):
        low = [i for i in np.unique(rims(t)[:, 0]) if abs(p[i, 1] - form.belt) < 1e-6 and side * p[i, 0] > -1e-9]
        way = side * form.cloth.way(p[low])
        walk = [low[i] for i in np.argsort(-way)]  # from the front edge back
        p, t, w, walk = finer_edge(p, t, w, walk)
        ring, cols = p[walk], len(walk)
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))])
        s /= s[-1]
        seam = int(np.argmin(np.abs(form.seam(ring))))
        first, rows, plain, place = len(p), [], [ring], [s]
        for r in ROWS[1:]:
            y = form.belt + (form.hem - form.belt) * r
            a, b = form.front_way(y, side), form.back_way(y, side)
            fine = np.linspace(a, b, 120)  # even along the cloth, not round the axis
            q = form.on(fine, np.full(120, y))
            long = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
            place.append(gathered(s, r, long[-1], seam))
            for own, wave in ((s, 0 * s), (place[-1], folds(place[-1], r))):
                q = form.on(np.interp(own * long[-1], long, fine), np.full(cols, y))
                q[:, [0, 2]] *= (1 + wave / np.linalg.norm(q[:, [0, 2]], axis=1))[:, None]
                if side > 0:
                    q[:, 2] -= UNDER * ss(form.laps + .05, form.laps * .5, np.abs(q[:, 0])) * (q[:, 2] > 0) * ss(0, .02, form.belt - y)
                q[:, [0, 2]] += ss(.12, 0, r) * (ring - form.on(form.cloth.way(ring), ring[:, 1]))[:, [0, 2]]
                (plain if own is s else rows).append(q)
        form.side[side] = s[seam]
        form.flaps[side] = s, np.array(plain)
        form.nets[side] = np.array(place), np.array([ring, *rows])
        q = np.concatenate(rows)
        place = np.column_stack([np.concatenate(place[1:]), np.repeat(ROWS[1:], cols), np.full(len(q), side)])
        w[walk, -FLAP:] = np.column_stack([s, 0 * s, 0 * s + side])
        grid = np.concatenate([[walk], first + np.arange(len(q)).reshape(-1, cols)])
        a, b, c, d = (x.ravel() for x in (grid[:-1, :-1], grid[:-1, 1:], grid[1:, 1:], grid[1:, :-1]))
        new = np.concatenate([np.column_stack([a, b, c]), np.column_stack([a, c, d])])
        p, w = np.concatenate([p, q]), np.concatenate([w, np.column_stack([still(who, place), place])])
        out = p - [0, 0, form.at['UpperLeg'][2]]
        out[:, 1] = 0
        t = np.concatenate([t, pieces.outward(p, new, out)])
    return p, t, w


def still(who, place):
    """The weights of the flap that hangs still, far off and on a phone: with its thigh, less so behind."""
    names = 'J_Bip_L_UpperLeg', 'J_Bip_R_UpperLeg'
    share = np.interp(place[:, 0], [0, .5, 1], STILL[0]) * np.interp(place[:, 1], [0, .45, 1], STILL[1])
    thigh = np.where((place[:, 2] < 0)[:, None], who.bone(names[0]), who.bone(names[1]))
    return who.bone('J_Bip_C_Hips') * (1 - share)[:, None] + thigh * share[:, None]


def lining(who, form, name, role, p, t, w, sleeve):
    """The inner side of the flaps and of the fronts over them. Its normals look where it is seen from: a rim of light on the whole of it made it another cloth."""
    n = placed(p, t)
    front = (np.abs(p[:, 0]) < form.half(form.belt) + LINED[1]) & (p[:, 2] < form.at['UpperArm'][2]) & (p[:, 1] < form.pit)
    own = ((w[:, -1] != 0) | front)[t].all(1) & ~sleeve
    used, tri = np.unique(t[own], return_inverse=True)
    a, side = np.radians(np.interp(np.where(w[used, -1] != 0, w[used, -FLAP], .1), *INNER)), np.sign(p[used, 0])
    way = np.column_stack([-side * np.sin(a), 0 * a, -np.cos(a)])
    e = Element(name, role, p[used] - n[used] * LINED[0], way, w[used], tri.reshape(-1, 3)[:, ::-1])
    e.shade += LINED[2]
    return e


def turned_in(who, name, role, p, t, n, w):
    """The coat's edges: a dark strip all along them, from the wool down to the lining."""
    parts = []
    for walk in loops(t):
        if np.abs(p[walk, 0]).min() > abs(who.s.at['LowerArm'][0]):  # a sleeve has its band
            continue
        q, up = p[walk], n[walk]
        along = np.roll(q, -1, 0) - np.roll(q, 1, 0)
        inside = pieces.unit(np.cross(up, along))
        for _ in range(2):
            inside = pieces.unit(np.roll(inside, 1, 0) + 2 * inside + np.roll(inside, -1, 0))
        rows, m = np.concatenate([q, q - up * LINED[0] - inside * PIPED]), len(walk)
        tri = pieces.outward(rows, pieces.net(2, m, True), np.tile(pieces.unit(-inside + .2 * up), (2, 1)))
        parts.append(Element(name, role, rows, np.tile(up, (2, 1)), np.tile(w[walk], (2, 1)), tri, np.zeros(2 * m)))
    e = pieces.joined(name, parts)
    e.shade += 1  # as dark as the drawn line, which light beside it broke into dashes; it looks where the wool does, or it had a rim of light of its own
    return e


def collar(who, form, name, own, under):
    """The collar and the lapels in one strip along the coat's edge, from the end of one lapel round the neck to the other's: it stands behind the neck and
    falls over the shoulders, and lies on the chest in front, with a notch between the two."""
    k, pod = own['kroj'], pieces.Pod(under)
    stand, wide, lapel = (k[x] / 1000 for x in ('stojka_tyl_mm', 'kolnierz_mm', 'wyloga_mm'))
    foot = form.belt + k['od_paska_mm'] / 1000
    line = edge_line(pod, form, foot)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    neck = form.at['Neck']
    # stations: closer at the notch
    corner = s[np.argmax(line[:, 1] - 9 * (line[:, 2] > neck[2] - .03))]  # where the front edge turns into the neckline
    half = s[-1] / 2
    notch = corner + .012
    at = np.concatenate([np.linspace(0, notch - .012, 11), [notch, notch + .012], np.linspace(notch + .035, half, 9)])
    u = np.concatenate([at, s[-1] - at[-2::-1]])
    a = np.minimum(u, s[-1] - u)
    q = np.stack([np.interp(u, s, line[:, i]) for i in range(3)], 1)
    q = pieces.evened_rows(q, 1)
    behind = ss(notch, half * .92, a)
    width = np.where(a < notch - .001, lapel * np.interp(a / notch, [0, .12, .8, .96, 1], [.02, .22, 1, .93, .55]), np.interp(a, [notch, notch + .012, half], [.45 * wide, .92 * wide, wide]))
    along = pieces.unit(np.gradient(q, axis=0))
    up = pieces.evened_rows(pod.under(q)[1], 3)
    away = pieces.unit(np.cross(along, up))
    away *= np.sign(away[2, 0] * q[2, 0])  # out on the chest, and so all the way round
    rows = []
    fold = q + np.array([0, 1.0, 0]) * (stand * behind)[:, None] + away * (.004 * behind)[:, None]
    rows.append(q - up * .002 - away * .004)
    rows.append(fold)
    for v in (.12, .4, .7, 1.0):
        far = q + away * (width * v)[:, None]
        place, nn, _ = pod.under(far)
        nn = pieces.unit(pieces.evened_rows(nn, 3))
        flat = place + nn * (.0065 + .005 * np.sin(np.pi * min(v, .9)))
        drop = (1 - v) ** 1.5 * (1 - .1 * v)
        rows.append(flat + np.array([0, 1.0, 0]) * (stand * behind * drop)[:, None] + away * (.006 * behind * (1 - v))[:, None])
    place, nn, _ = pod.under(rows[-1])
    rows.append(place + nn * .0015 - away * .003)
    for i in range(2, len(rows) - 1):
        rows[i] = pieces.evened_rows(rows[i], 1) if i < 5 else rows[i]
    p, m, cols = np.concatenate(rows), len(rows), len(q)
    t = pieces.net(m, cols)
    look = np.concatenate([np.zeros((2 * cols, 3)), np.tile(up, (m - 2, 1))])
    t = pieces.outward(p, t, look)
    full = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1) > 1e-9
    t = t[full]
    _, _, w = pod.under(np.concatenate([q] * 2 + rows[2:]))
    edge = np.concatenate([np.full(cols, .02), np.full(cols, .02), *(np.minimum(width * (1 - v), .05) for v in (.12, .4, .7, 1.0)), np.zeros(cols)])
    return Element(name, own['rola'], p, placed(p, t), w, t, edge)


def edge_line(pod, form, foot):
    """The coat's front edges and neckline above the height `foot` as one line from his left lapel round the neck to the right one."""
    t = np.unique(np.round(pod.p, 5), axis=0, return_inverse=True)[1].ravel()[pod.t]
    p = np.zeros((t.max() + 1, 3))
    p[t.ravel()] = pod.p[pod.t.ravel()]
    walk = max(loops(t), key=lambda r: len(r) if np.abs(p[r, 0]).max() < abs(form.at['LowerArm'][0]) * .8 else 0)
    q = p[walk]
    on = q[:, 1] >= foot
    first = next(i for i in range(len(q)) if on[i] and not on[i - 1])
    q, on = np.roll(q, -first, 0), np.roll(on, -first)
    q = q[:np.argmin(on)] if not on.all() else q
    return q if q[0, 0] < 0 else q[::-1]
