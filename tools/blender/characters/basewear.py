"""Plain clothes on a finished body (ADR-0132 E3c), the same on every one of the chart: a T-shirt, long straight trousers, dark shoes.

They take the places of the template's garments in the file, never with more points or triangles than those had. `Kroj` is what
the template's skin gives once for every body on it: the shirt's pattern (the skin's own triangles), the triangles of the
trousers (a tube a leg), the weights. The skin under the trousers takes their weights and the shirt the skin's, so cloth and skin bend
as one. On the finished body (`wear`) the pattern, taken there by the field, is let out by the same few centimetres on a thin
body and a stout one, and hangs from the chest and the back over the hollows; the trousers fall straight from the seat. A card
without `ubranie` keeps the template's clothes, moved by the field.
"""
import copy

import numpy as np

from bodywarp import ss
from pngio import png_bytes
from wearcut import Obrys, bands, carried, cleared, evened, ironed, lent, merged, nearest, normals, rims, trimmed

SHIRT, TROUSERS, SHOES = (112, 124, 138), (62, 66, 78), (44, 42, 44)
ROOM, LOOSE, AHEAD, SLEEVE = .012, .020, .014, .012  # metres from the skin to the shirt at the shoulders, how much more at the hem, in front of it, and at the cuff
LEAST = .007  # metres the clothes are kept off the skin where they were evened or their net is coarse
OVER = 1.0  # how much of a hollow in front and behind it spans
BUST = .008  # metres more in front of the bust: with less its tip comes through the coarse net, and pushing it back leaves a dent under it
HANG, HANG_SIDE = .10, .30  # how fast the shirt comes in below the chest, in front and behind and at the sides: metres a metre of height
SEAT, THIGH, LEG_HANG = .012, .020, .08  # the trousers' room at the belt and at the thigh, and how fast a leg comes in
CUFF, HEM = .62, .03  # the sleeve's end on the way to the elbow; the shirt's, metres under the hip's joint
BELT, HIPS, FORK, ANKLE = .080, .045, .045, .075  # metres: the belt over the hip's joint, the level under it from which the net is close, the fork under the skin's, the trousers' end over the floor
OUTER, INNER = 10, 3  # points of a leg's ring from the front seam round to the back one, and between the legs
SEATS, RINGS = 5, 8  # levels of the trousers from the hips to the fork, and of each leg
BREAK = .030  # metres the leg's end is higher over the instep than at the heel, or the shoe comes through it when the shin leans
PIT, SPREAD = .16, 60  # metres round the armpit in which the skin's weights, and the shirt's with them, are evened, and the rounds: spread wider, a swing folds them less
PINCH = .004  # metres the sleeve lies closer in the armpit, where a fold turns the room inside out
HANG_FROM, HEM_SHARE, SIDE_SHARE, ACROSS = .10, .45, .54, .10  # `hem_weights`: with a smaller share a lifted thigh comes through the hem, with a larger one the cloth sinks into the lap
IRON = 24  # rounds that take the ripple out of the shirt's collar and hem
FOLD, DRAPE = .15, 20  # metres over the bust from which on down the shirt's net is spread evenly, and the rounds
STEPS = (45, 45, 0), (55, -25, 0), (-25, 55, 0), (30, 0, 12), (0, 30, 12)  # degrees of the thighs in the steps the hem is let out for: a bow, a run, a wide stance
STEP_ROOM, STEP_SHARE, STEP_ROUNDS = .006, 1.3, 2  # metres the shirt keeps off the trousers there, how much of the way it goes at once (evening takes the rest), and the rounds
HEM_ROOM = .016  # metres from the trousers to the shirt's hem: a wide stance brings the thighs out at its sides
HEM_ROUNDS = 12  # times the hem is let out over the trousers with the cloth round it
FADE = .03  # metres at the belt and at the ankle over which the skin passes to the trousers' weights
GAP = .004  # metres from the middle to a leg's inner side


def _grow(blob, glb, data):
    """The bytes added at the buffer's end as a view; its index."""
    blob += b'\0' * (-len(blob) % 4)
    glb.json['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)})
    blob += data
    return len(glb.json['bufferViews']) - 1


def plain(blob, glb, material, colour):
    """The material in one colour."""
    pictured(blob, glb, material, f'gladki-{material}', png_bytes(np.full((8, 8, 3), colour, np.uint8)))


def pictured(blob, glb, material, name, png):
    """The material with another picture."""
    tree = glb.json
    tree['images'].append({'name': name, 'mimeType': 'image/png', 'bufferView': _grow(blob, glb, png)})
    tree['textures'].append({'source': len(tree['images']) - 1, 'sampler': 0})
    texture = len(tree['textures']) - 1
    tree['materials'][material]['pbrMetallicRoughness']['baseColorTexture'] = {'index': texture, 'texCoord': 0}
    for m in tree['extensions']['VRM']['materialProperties']:
        if m['name'] == tree['materials'][material]['name']:
            m['textureProperties'].update({k: texture for k in ('_MainTex', '_ShadeTexture') if k in m['textureProperties']})


class Skora:
    """The template's skin, its seams closed: points, triangles, weights by bone, the arms' share, the joints."""

    def __init__(self, body, uklad):
        w = np.zeros((len(body.points), len(body.names)))
        glb, at = body.glb, body.at
        np.add.at(w, (np.arange(len(w))[:, None], glb.array(at['JOINTS_0']).astype(int)), glb.array(at['WEIGHTS_0']).astype(float))
        self.p, self.t, self.back, self.own, self.w, self.arm = merged(body.points, body.t, np.arange(len(w)), w, body.share['L'] + body.share['R'])
        self.at, self.y = uklad.at, uklad.y
        self.thighs = {side: body.names.index(f'J_Bip_{side}_UpperLeg') for side in 'LR'}
        self.leg = {side: [i for i, n in enumerate(body.names) if any(f'_{side}_{k}' in n for k in ('UpperLeg', 'LowerLeg', 'Foot', 'Toe'))] for side in 'LR'}

    def taken(self, body, uklad):
        """The same skin on a body the field has moved it to, point for point."""
        out = copy.copy(self)
        out.p, out.at, out.y = body.points[self.own], uklad.at, uklad.y
        return out


def near_pits(p, at):
    """1 in the armpits, 0 from `PIT` metres on."""
    q = at['UpperArm']
    pits = np.array([[side * (abs(q[0]) + .01), q[1] - .05, q[2]] for side in (-1, 1)])
    return 1 - (np.linalg.norm(p[:, None] - pits, axis=-1).min(1) / PIT).clip(0, 1) ** 2


def pattern(s, cuff=CUFF, hem=HEM, high=0.0):
    """(points, triangles, weights, the arms' share, how far along the sleeve) of the shirt on the template's own skin, its edges cut clean.
    `cuff`: the sleeve's end on the way to the elbow; `hem`: metres under the hip's joint; `high`: metres the neckline lies over a T-shirt's."""
    q = s.at
    neck, joint = q['Neck'], abs(q['UpperArm'][0])
    cuff, hem = joint + cuff * (abs(q['LowerArm'][0]) - joint), q['UpperLeg'][1] - hem

    def inside(p):
        ax = np.abs(p[:, 0])
        collar = high + neck[1] + .012 + .45 * (p[:, 2] - neck[2]) - p[:, 1] + 2 * np.maximum(ax - .055, 0)
        return np.minimum(np.minimum(p[:, 1] - hem, cuff - ax), collar)
    y, ax = s.p[:, 1][s.t], np.abs(s.p[:, 0][s.t])
    near = s.t[(y.min(1) > hem - .10) & (ax.max(1) < cuff + .10) & (y.max(1) < neck[1] + .08 + high)]
    p, t, rows = trimmed(s.p, near, np.column_stack([s.w, s.arm]), inside)
    return p, t, rows[:, :-1], rows[:, -1], np.clip((np.abs(p[:, 0]) - joint) / (cuff - joint), 0, 1)


def draped(s, cut, field):
    """(the pattern's points on the body `s`, where they hang on it): taken there by the `field` and let out; the trousers are not asked."""
    t, arm = cut.shirt_t, cut.arm
    p, q = field(cut.p), s.at
    arm_y, joint, hem = q['UpperArm'][1], abs(q['UpperArm'][0]), p[:, 1].min()
    pit = arm_y - .075
    trunk = s.t[s.arm[s.t].mean(1) < .5]
    cloth = Obrys(s.p, trunk, hem - .01, arm_y, None, lambda y, way: ROOM + (LOOSE + AHEAD * np.maximum(-np.cos(way), 0)) * float(np.clip((pit - y) / (pit - hem), 0, 1)) + BUST * np.maximum(-np.cos(way), 0) * float(np.exp(-((y - s.y['biust']) / .05) ** 2)), lambda way: HANG + (HANG_SIDE - HANG) * np.sin(way) ** 2,
                  lambda way: OVER * np.where(np.cos(way) < 0, ss(.0, .5, -np.cos(way)), .82 * np.cos(way) ** 2))
    n = evened(p, t, normals(p, t), 3)
    close = p + n * (ROOM + SLEEVE * cut.along - PINCH * near_pits(p, q) * arm)[:, None]
    # under the bust the skin runs level or back and between the buttocks it turns in: its points are spread evenly over the cloth, round the
    # hem and then down from the bust, or the net lies there in creases
    fold = np.clip((s.y['biust'] + FOLD - p[:, 1]) / .05, 0, 1)[:, None] * (1 - arm)[:, None]
    flat, low = p.copy(), cut.even[p[cut.even[:, 0], 1] < hem + .01]
    for _ in range(DRAPE):
        flat[low[:, 0]] += .5 * ((flat[low[:, 1]] + flat[low[:, 2]]) / 2 - flat[low[:, 0]])
    flat = p + fold * (evened(p, t, flat, DRAPE, cut.edge) - p)
    hung = cloth.on(cloth.way(flat), np.clip(flat[:, 1], hem, arm_y))
    side = np.clip(np.abs(p[:, 0]) / joint * 4.5 - 3.3, 0, 1)  # at the armpit the shirt keeps to the skin further down than between
    k = np.clip((arm_y - (arm_y - pit - .02) * side - p[:, 1]) / .05, 0, 1) * (1 - arm)
    k = (k * k * (3 - 2 * k))[:, None]
    out = close * (1 - k) + np.column_stack([hung[:, 0], flat[:, 1], hung[:, 2]]) * k
    out = evened(p, t, ironed(out, cut.even, IRON), 2, cut.edge)
    out += n * (np.maximum(LEAST - ((out - p) * n).sum(1), 0) * (1 - k[:, 0]))[:, None]  # where it hangs, the skin's own way may be down
    ribs = trunk[(s.p[trunk][:, :, 1] > hem + .005).all(1) & (s.p[trunk][:, :, 1] < arm_y - .03).all(1)]
    out += evened(p, t, cleared(out, t, s.p, ribs, LEAST) - out, 2)
    return p, cleared(out, t, s.p, ribs, LEAST)


def strode(p, w, s, step):
    """(the points with the thighs turned about the hip's joints by the degrees `step` = (left forward, right forward, both apart), the turn of
    each point): as the engine blends them; the knees stay straight."""
    turn, out = np.repeat(np.eye(3)[None], len(p), 0), p.copy()
    for side, lift in zip('LR', step):
        joint, share = s.at['UpperLeg'] * ([1, 1, 1] if (s.at['UpperLeg'][0] < 0) == (side == 'L') else [-1, 1, 1]), w[:, s.leg[side]].sum(1)
        a, b = np.radians(lift), np.radians(step[2]) * np.sign(joint[0])
        m = np.array([[np.cos(b), -np.sin(b), 0], [np.sin(b), np.cos(b), 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
        out += share[:, None] * ((p - joint) @ m.T + joint - p)
        turn += share[:, None, None] * (m - np.eye(3))
    return out, turn


def roomy(s, p, t, w, under, steps, room):
    """The cloth (p, t) of the weights `w` let out where the thighs would come through it: put into each of the `steps`, cleared there by `room`
    metres of the cloth `under` it = (points, triangles, weights), and taken back."""
    q, qt, qw = under
    own = qt[(q[qt][:, :, 1] > p[:, 1].min() - .06).all(1)]
    for step in steps * STEP_ROUNDS:
        (there, turn), (below, _) = strode(p, w, s, step), strode(q, qw, s, step)
        push = cleared(there, t, below, own, room) - there
        push = np.einsum('nji,nj->ni', turn, push) * (np.linalg.norm(push, axis=1) < .06)[:, None]
        p = p + STEP_SHARE * evened(p, t, push, 3)
    return p


def shirt(s, cut, field, legs):
    """The points of the T-shirt on the body `s`, over the trousers `legs` too."""
    t, (p, out) = cut.shirt_t, draped(s, cut, field)
    hem, out = p[:, 1].min(), roomy(s, out, t, cut.shirt_w, (legs, cut.trousers_t, cut.trousers_w), STEPS, STEP_ROOM)
    belt = cut.trousers_t[(legs[cut.trousers_t][:, :, 1] > hem + .005).all(1)]
    out += evened(p, t, cleared(out, t, legs, belt, 2 * LEAST) - out, 4)  # first with a soft edge, then what is still short
    out = cleared(out, t, legs, belt, LEAST)
    low = np.flatnonzero(p[:, 1] < hem + .03)  # and the hem's own points off the trousers' triangles that run on under it
    flat = normals(legs, cut.trousers_t)
    for last in (False,) * HEM_ROUNDS + (True,):  # it goes out with the cloth over it, not in a kink; what is still short then alone
        k, share = nearest(out[low], legs, cut.trousers_t)
        at, way = (np.einsum('nk,nkc->nc', share, x[cut.trousers_t[k]]) for x in (legs, flat))
        way /= np.linalg.norm(way, axis=1, keepdims=True)
        push = np.zeros_like(out)
        push[low] = way * np.maximum(HEM_ROOM - ((out[low] - at) * way).sum(1), 0)[:, None]
        out += push if last else 1.5 * evened(p, t, push, 3)
    over, st, _ = trimmed(legs, cut.trousers_t, legs, lambda q: q[:, 1] - hem)  # the hem is a straight line between its points: the trousers' own bulge under it is asked last
    return cleared(out, t, over, st, LEAST + .002)


def trousers(s):
    """(points, triangles) of the trousers on the body `s`; the triangles are the same on every body."""
    q = s.at
    hip, top, hips = q['UpperLeg'][1], q['UpperLeg'][1] + BELT, q['UpperLeg'][1] + HIPS
    trunk = s.t[s.arm[s.t].mean(1) < .5]
    skin_fork = .925 * hip
    seat = Obrys(s.p, trunk, skin_fork + .012, hips, None, lambda y, _: SEAT + (THIGH - SEAT) * float(np.clip((hips - y) / (hips - skin_fork), 0, 1)), lambda way: 0 * way)
    waist = Obrys(s.p, trunk, hips, top, None, lambda y, _: SEAT, lambda way: 1 + 0 * way)  # over the seat's own, or a belly would hold the whole seat out
    legs = {}
    for side in (-1, 1):
        axis = lambda y, side=side: tuple(np.interp(y, *zip(*sorted((q[k][1], side * abs(q[k][0]) if i == 0 else q[k][2]) for k in ('Foot', 'LowerLeg', 'UpperLeg')))) for i in (0, 2))
        own = trunk[(s.p[trunk][:, :, 0] * side).min(1) > 0]
        legs[side] = Obrys(s.p, own, q['Foot'][1] + .03, skin_fork - .02, axis, lambda y, _: THIGH, lambda way: LEG_HANG + 0 * way)
    fork = skin_fork - FORK
    points = []

    def ring(rows):
        points.extend(rows)
        return list(range(len(points) - len(rows), len(points)))
    half = np.linspace(np.pi, 0, OUTER)  # from the front seam round the left side to the back one
    seats = []
    for y in (top, *np.linspace(hips, skin_fork + .012, SEATS)):
        left, right = ((waist if y > hips else seat).on(side * half, np.full(OUTER, y)) for side in (-1, 1))
        seats.append((ring(left), ring(right[1:-1])))
    whole = [a + b[::-1] for a, b in seats]
    t, tubes = [], []
    front, back = points[seats[-1][0][0]], points[seats[-1][0][-1]]
    crotch = ring([[0, fork + .022 * (2 * k - 1) ** 2, front[2] + (back[2] - front[2]) * k] for k in np.linspace(.08, .92, INNER)])
    t += bands(whole)
    turns = np.concatenate([half, -(np.arange(INNER) + 1) / (INNER + 1) * np.pi])
    for side, outer in ((-1, seats[-1][0]), (1, [seats[-1][0][0], *seats[-1][1], seats[-1][0][-1]])):
        rings = [outer + crotch[::-1]]
        for y in np.linspace(fork - .03, ANKLE, RINGS):
            row = legs[side].on(side * turns, np.full(len(turns), max(y, legs[side].low)))
            row[:, 1] = y + (BREAK * ss(-.3, .8, -np.cos(turns)) * ss(ANKLE + .16, ANKLE, y))
            row[:, 0] = side * np.maximum(side * row[:, 0], GAP)
            rings.append(ring(row))
        tubes = bands(rings)
        t += tubes if side < 0 else [[a, c, b] for a, b, c in tubes]
    p, t = np.array(points), np.array(t)
    p = evened(p, t, p, 2, [*whole[0], *(i for i in range(len(p)) if p[i, 1] < fork - .02)])
    out = (normals(p, t) * (p - [0, 0, q['UpperLeg'][2]]))[whole[1]][:, [0, 2]].sum()
    if out < 0:
        t = t[:, [0, 2, 1]]
    under = trunk[(s.p[trunk][:, :, 1] < top).all(1) & (s.p[trunk][:, :, 1] > ANKLE).all(1)]
    out = cleared(p, t, s.p, under, LEAST, halves=True)
    out[:, 0] = np.where(np.abs(p[:, 0]) < 1e-6, 0, np.sign(p[:, 0]) * np.maximum(np.sign(p[:, 0]) * out[:, 0], GAP))  # a leg stays on its side
    return out, t


def hem_weights(p, w, s):
    """The shirt's weights with its skirt hung on both thighs alike: their share grows evenly from `HANG_FROM` over the hip's joint down to
    `HEM_SHARE` at the hem, `SIDE_SHARE` at the sides, where a wide stance pushes, and passes from one thigh to the other over `ACROSS` metres each side of the middle.
    The skin's own weights change sides within a hand's width, and a stride tore a wave into the cloth there."""
    hip = s.at['UpperLeg'][1]
    aside = np.abs(p[:, 0]) / abs(s.at['UpperLeg'][0])
    share = (HEM_SHARE + (SIDE_SHARE - HEM_SHARE) * ss(1.0, 1.4, aside)) * ss(hip + HANG_FROM, hip - HEM, p[:, 1])
    left = ss(ACROSS, -ACROSS, p[:, 0])
    legs = [s.thighs['L'], s.thighs['R']]
    rest = w.copy()
    rest[:, legs] = 0
    out = rest / np.maximum(rest.sum(1, keepdims=True), 1e-9) * (1 - share)[:, None]
    out[:, legs] = np.column_stack([share * left, share * (1 - left)])
    k = ss(hip + HANG_FROM + .04, hip + HANG_FROM - .02, p[:, 1])[:, None]
    return w + k * (out - w)


class Kroj:
    """What the template's skin (`Skora`) gives for every body on it: triangles and weights."""

    def __init__(self, s):
        legs, self.trousers_t = trousers(s)
        w, skin = np.zeros((len(legs), s.w.shape[1])), s.arm < .5
        for side in (-1, 1):
            ours, own = side * legs[:, 0] > 1e-6, skin & (side * s.p[:, 0] > 0)
            w[ours] = lent(legs[ours], s.p[own], s.w[own])
        middle = np.abs(legs[:, 0]) <= 1e-6
        w[middle] = lent(legs[middle], s.p[skin], s.w[skin], 24)
        self.trousers_w = evened(legs, self.trousers_t, w, 6)
        top, low, y = legs[:, 1].max(), legs[:, 1].min(), s.p[:, 1]
        lead = (np.clip((top - y) / FADE, 0, 1) * np.clip((y - low) / FADE, 0, 1) * skin)
        under = np.flatnonzero(lead)
        soft = near_pits(s.p, s.at)
        self.skin_w = s.w + soft[:, None] * (evened(s.p, s.t, s.w, SPREAD) - s.w)
        self.skin_w[under] += lead[under, None] * (carried(s.p[under], legs, self.trousers_t, self.trousers_w) - s.w[under])
        self.under = (lead > 0) | (soft > 0)
        s.w, self.skin = self.skin_w, s
        self.p, self.shirt_t, self.shirt_w, self.arm, self.along = pattern(s)
        edge = rims(self.shirt_t)
        self.edge, q = edge[:, 0], self.p[edge[:, 0]]
        self.even = edge[np.abs(q[:, 0]) < abs(s.at['UpperArm'][0])]  # the collar and the hem; a cuff has too few points for it
        self.shirt_w = hem_weights(self.p, self.shirt_w, s)


def four(w):
    """(bones, weights) of the four heaviest a point, their sum one."""
    order = np.argsort(-w, axis=1, kind='stable')[:, :4]
    best = np.take_along_axis(w, order, 1)
    best = best / best.sum(1, keepdims=True)
    return np.where(best > 0, order, 0), best


def put(blob, glb, accessor, own, rows):
    """The rows written over the points `own` of an accessor."""
    a = glb.json['accessors'][accessor]
    view, kind = glb.json['bufferViews'][a['bufferView']], glb.array(accessor).dtype
    rows = rows.astype(kind)
    size = kind.itemsize * rows.shape[1]
    start, stride = view.get('byteOffset', 0) + a.get('byteOffset', 0), view.get('byteStride') or size
    for i, value in zip(own, rows):
        blob[start + i * stride:start + i * stride + size] = value.tobytes()


def laid(blob, glb, at, slots, garment):
    """The garment's points written into the slots and its triangles as a new accessor: (that accessor, the slots left)."""
    p, t, w = garment
    if len(p) > len(slots):
        raise ValueError(f'ubranie: {len(p)} punktów, miejsca na {len(slots)}')
    own, (bones, weights) = slots[:len(p)], four(w)
    for k, rows in (('POSITION', p), ('NORMAL', normals(p, t)), ('JOINTS_0', bones), ('WEIGHTS_0', weights)):
        put(blob, glb, at[k], own, rows)
    data = own[t].astype('<u4')
    glb.json['accessors'].append({'bufferView': _grow(blob, glb, data.tobytes()), 'componentType': 5125, 'count': data.size, 'type': 'SCALAR'})
    return len(glb.json['accessors']) - 1, slots[len(p):]


def wear(body, uklad, cut, field):
    """The buffer of a finished body (`bodymeasure.Cialo`) in plain clothes; the JSON is changed in place."""
    glb, s = body.glb, cut.skin.taken(body, uklad)
    blob, tree = bytearray(glb.bin), glb.json
    name = lambda q: tree['materials'][q['material']]['name']
    mesh = next(m for m in tree['meshes'] for q in m['primitives'] if q['attributes'] == body.at)
    old = {k: [q for q in mesh['primitives'] if k in name(q)] for k in ('Tops', 'Bottoms', 'Tie', 'Shoes')}
    worn = [q for k in ('Tops', 'Bottoms', 'Tie') for q in old[k]]
    slots = np.unique(np.concatenate([glb.array(q['indices']).ravel() for q in worn])).astype(int)
    room = sum(tree['accessors'][q['indices']]['count'] for q in worn)
    mesh['primitives'] = [q for q in mesh['primitives'] if q not in old['Tie']]
    bones, weights = four(cut.skin_w)
    own = np.unique(body.t)
    own = own[cut.under[s.back[own]]]
    for k, rows in (('JOINTS_0', bones), ('WEIGHTS_0', weights)):
        put(blob, glb, body.at[k], own, rows[s.back[own]])
    legs, _ = trousers(s)
    made = [(old['Tops'][0], (shirt(s, cut, field, legs), cut.shirt_t, cut.shirt_w), SHIRT), (old['Bottoms'][0], (legs, cut.trousers_t, cut.trousers_w), TROUSERS)]
    if sum(g[1].size for _, g, _ in made) > room:
        raise ValueError(f'ubranie: {sum(len(g[1]) for _, g, _ in made)} trójkątów, miejsca na {room // 3}')
    for q, garment, colour in made:
        q['indices'], slots = laid(blob, glb, body.at, slots, garment)
        plain(blob, glb, q['material'], colour)
    for q in old['Shoes']:
        plain(blob, glb, q['material'], SHOES)
    tree['buffers'] = [{'byteLength': len(blob) + -len(blob) % 4}]
    return bytes(blob) + b'\0' * (-len(blob) % 4)
