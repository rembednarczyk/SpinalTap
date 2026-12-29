"""An ankle boot from its elements (ADR-0132 E4): sole with a heel, vamp, quarter and the elastic in the shaft's sides.

The upper is one net, columns round the foot and rows from the welt to the shaft's edge, so its parts meet point for point; the cards say where one ends
and the next begins. It stands on the donor's foot bones: the last (the wooden foot a shoe is made on) is drawn from the ankle's and the toes' joints,
and it bends at the ball as the foot in it does. Metres of the file, y up, the toes at -z; drawn for his right foot (+x) and mirrored.
"""
import numpy as np

from bodywarp import ss
from panels import Element, four, from_edges, placed
from pieces import net, outward
from wearcut import cleared, rims

# The welt seen from above on a boot from the toe's tip (0) to the heel (1): (along, inner side, outer side) in mm from the line through the ankle's and the toes' joints.
WELT = ((0, 0, 0), (.012, -14, 16), (.045, -26, 29), (.10, -36, 40), (.18, -43, 49), (.27, -45, 53), (.36, -45, 54), (.50, -41, 49), (.64, -38, 44), (.78, -38, 41), (.90, -35, 37), (.97, -22, 23), (1, 0, 0))
ALONG = 0, .009, .045, .10, .18, .32, .56, .70, .82, .93, .985, 1  # how far along the boot the columns stand: round the toe each turns by the same angle, or its tip looks cut off
# A column's way from the welt to the shaft: (row's height over the ground in mm, the share of the way inwards) over the toes and at the heel.
TOE = ((17, 0), (29, -.012), (38, .012), (44, .055), (49, .15), (56, .36), (67, .62), (84, .87), (110, .96), (136, .99), (146, 1))
HEEL = ((23, 0), (36, -.08), (50, .01), (64, .16), (78, .36), (92, .54), (104, .68), (116, .80), (128, .90), (138, .97), (146, 1))
SHAFT = -.0385, .0785, .0355  # metres: the shaft's front edge along z from the ankle's joint, its back edge's place, half its width
SIDES = .002  # metres the sole's sides under the ball are off the ground its tip and heel stand on: the clip that sits down leans the boots outwards
PLAIN = .02  # the elastic's points as far from a seam as this: the leather beside it has the seams' shadow, and on so narrow a piece it would lie on the whole
CALM = 3  # rounds the upper's normals are evened
OFF_SKIN, FROM = .005, .100  # metres the leather lies off the skin, and how high over the file's floor skin is asked: lower down it is left out of the file
WAIST = .42, .64  # the shares of the length between which the slab climbs from the ball onto the heel's block


def outline(columns, long):
    """(x, z) of the welt round the foot, from the toe by the outer side to the heel and back; the points lie closest at the toe and the heel."""
    a = np.array(WELT, float)
    half = columns // 2
    k = np.interp(np.arange(half + 1) / half, np.linspace(0, 1, len(ALONG)), ALONG)
    dense = np.linspace(0, 1, 400)
    side = lambda i: np.interp(k, dense, softened(np.interp(dense, a[:, 0], a[:, i]), dense))
    outer, inner = side(2), side(1)
    outer[[0, -1]] = inner[[0, -1]] = 0
    x = np.concatenate([outer, inner[1:-1][::-1]]) / 1000
    z = np.concatenate([k, k[1:-1][::-1]]) * long
    return x, z


def softened(v, dense):
    """The welt's straight pieces as a curve, round at both ends."""
    w = v.copy()
    for _ in range(60):
        w[1:-1] = .25 * w[:-2] + .5 * w[1:-1] + .25 * w[2:]
    end = np.minimum(dense, 1 - dense)
    return w * np.clip(end / .05, 0, 1) ** .3


def last(at, card, ground):
    """The upper's net on the right foot: (rows, columns, 3) points and what the sole needs; `ground`: how high the sole's underside is in the file."""
    long, columns = card['dlugosc_mm'] / 1000, card['kolumny']
    ankle, ball = at['Foot'], at['ToeBase']
    x, along = outline(columns, long)
    tip = ankle[2] + card['pieta_za_kostka_mm'] / 1000 - long
    z = tip + along
    line = lambda q: abs(ball[0]) + (abs(ankle[0]) - abs(ball[0])) * np.clip((q - ball[2]) / (ankle[2] - ball[2]), 0, 1.3)
    front, back, wide = ankle[2] + SHAFT[0], SHAFT[1], SHAFT[2]
    turn = np.linspace(0, 2 * np.pi, columns, endpoint=False)
    ring = np.column_stack([np.sin(turn) * wide, (front + back) / 2 - np.cos(turn) * (back - front) / 2])
    heel = ss(tip + long * .50, tip + long * .82, z)[None]
    toe_y, toe_k = (np.array(TOE)[:, [i]] for i in (0, 1))
    heel_y, heel_k = (np.array(HEEL)[:, [i]] for i in (0, 1))
    y, k = (toe_y * (1 - heel) + heel_y * heel) / 1000, toe_k * (1 - heel) + heel_k * heel
    px = (line(z) + x)[None] * (1 - k) + (line(ankle[2]) + ring[:, 0])[None] * k
    pz = z[None] * (1 - k) + ring[None, :, 1] * k
    lift = SIDES * ss(0, .025, along / long) * (1 - ss(.35, .55, along / long))
    y = y + ground + lift[None] * (1 - k)
    return np.stack([px, y, pz], -1), (line(z) + x, z, lift, along / long)


def weights(p, at, bones):
    """The foot's share, the toes' before the ball, the shin's up the shaft; `bones`: the rows of the shin, the foot and the toes."""
    toes = ss(at['ToeBase'][2] + .022, at['ToeBase'][2] - .018, p[:, 2])
    shin = ss(at['Foot'][1] - .012, at['Foot'][1] + .045, p[:, 1])
    return ((1 - shin) * (1 - toes))[:, None] * bones[1] + ((1 - shin) * toes)[:, None] * bones[2] + shin[:, None] * bones[0]


def cells(which, rows, columns):
    """The net's triangles of the cells `which(row, column)`."""
    i, j = (g.ravel() for g in np.meshgrid(np.arange(rows - 1), np.arange(columns), indexing='ij'))
    return np.tile(which(i, np.minimum(j, columns - 1 - j)), 2)


def boot(who, side, build):
    """{id: Element} of one boot; `build`: [(entry of the garment, its element's card)] of this side."""
    s = who.s
    mirror = np.array([1, 1, 1]) if side == 'R' else np.array([-1, 1, 1])
    at = {k: np.abs(s.at[k]) * [1, 1, 0] + s.at[k] * [0, 0, 1] for k in ('LowerLeg', 'Foot', 'ToeBase')}
    bones = [who.bone(f'J_Bip_{side}_{k}') for k in ('LowerLeg', 'Foot', 'ToeBase')]
    cards = {e['rodzaj']: (entry, e) for entry, e in build}
    grid, (wx, wz, lift, along) = last(at, cards['przyszwa'][1]['kroj'], cards['podeszwa'][1]['kroj']['nad_podloga_mm'] / 1000)
    rows, columns = grid.shape[:2]
    p, t = grid.reshape(-1, 3), net(rows, columns, True)
    centre = np.array([abs(at['Foot'][0]), .05, at['Foot'][2] - .04])
    t = outward(p, t, p - centre)
    skin = s.p[(s.p[:, 0] > 0) & (s.p[:, 1] > FROM) & (s.p[:, 1] < p[:, 1].max() + .01)]
    p = cleared(p, t, skin, np.arange(len(skin))[:, None].repeat(3, 1), OFF_SKIN)  # the foot is asked by its points alone
    n = calm(placed(p, t), rows, columns)
    gore, vamp = cards['gumka'][1]['kroj'], cards['przyszwa'][1]['kroj']
    in_gore = cells(lambda i, j: (i >= gore['od_rzedu']) & (j >= vamp['kolumn_od_nosa']) & (j < vamp['kolumn_od_nosa'] + gore['kolumn']), rows, columns)
    in_vamp = cells(lambda i, j: j < vamp['kolumn_od_nosa'], rows, columns) & ~in_gore
    made = {}
    for kind, own in (('przyszwa', in_vamp), ('cholewka', ~in_vamp & ~in_gore), ('gumka', in_gore)):
        entry, element = cards[kind]
        row, last_ = vamp['nosek_rzad'] * columns, vamp['kolumn_od_nosa']
        cap = [[row + j % columns, row + (j + 1) % columns] for j in range(-last_, last_)] if kind == 'przyszwa' else []
        made[entry['id']] = piece(entry['id'], element['rola'], p, n, t[own], at, bones, cap)
        if kind == 'gumka':
            made[entry['id']].edge[:] = PLAIN
    entry, element = cards['podeszwa']
    made[entry['id']] = sole(entry['id'], element, wx, wz, lift, along, at, bones)
    for e in made.values():
        e.p, e.n = e.p * mirror, e.n * mirror
        if side == 'L':
            e.t = e.t[:, ::-1]
    return made


def calm(n, rows, columns):
    """The net's normals evened with their neighbours': leather is smooth, and on so few points the toon light broke into patches."""
    g = n.reshape(rows, columns, 3)
    for _ in range(CALM):
        g = .5 * g + .125 * (np.roll(g, 1, 1) + np.roll(g, -1, 1) + np.concatenate([g[:1], g[:-1]]) + np.concatenate([g[1:], g[-1:]]))
    g = g.reshape(-1, 3)
    return g / np.linalg.norm(g, axis=1, keepdims=True)


def piece(name, role, p, n, t, at, bones, seams=()):
    """One part of the upper; `seams`: pairs of points along which a line of stitches runs besides its edges."""
    edge = np.concatenate([rims(t)[:, [0, 2]], np.array(seams, int).reshape(-1, 2)])
    used, both = np.unique(np.concatenate([t.ravel(), edge.ravel()]), return_inverse=True)
    t, edge = both[:t.size].reshape(-1, 3), both[t.size:].reshape(-1, 2)
    return Element(name, role, p[used], n[used], four(weights(p[used], at, bones)), t, from_edges(p[used], t, edge))


def ring_net(rings, columns):
    return np.concatenate([net(2, columns, True) + k * columns for k in range(rings - 1)])


def sole(name, element, x, z, lift, along, at, bones):
    """The welt's ledge, the wall, the bottom with the waist raised, and the heel's block under it."""
    k = element['kroj']
    ground, out, thick, heel, over, breast = (*(k[n] / 1000 for n in ('nad_podloga_mm', 'rant_mm', 'grubosc_mm', 'obcas_mm', 'nad_obcasem_mm')), k['obcas_od_piety'])
    m = len(x)
    centre = np.array([x.mean(), z.mean()])
    q = np.column_stack([x, z])
    way = np.roll(q, -1, 0) - np.roll(q, 1, 0)
    side = np.column_stack([way[:, 1], -way[:, 0]])
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    side *= np.sign((side * (q - centre)).sum(1, keepdims=True))
    climb = ss(*WAIST, along)
    low, high = ground + lift + (heel - over) * climb, ground + lift + thick + (heel - thick) * climb
    rows = [(-.003, high + .0005), (out, high), (out + .0002, (high + low) / 2), (out + .0002, low + .0010), (out, low)]
    p = np.concatenate([np.column_stack([q[:, 0] + side[:, 0] * o, y, q[:, 1] + side[:, 1] * o]) for o, y in rows])
    t = ring_net(len(rows), m)
    last_ring = (len(rows) - 1) * m
    half = m // 2
    pairs = [(i, (m - i) % m) for i in range(half + 1)]
    bottom = [[a, b, c] for (a, d), (b, c) in zip(pairs, pairs[1:]) if b != c] + [[a, c, d] for (a, d), (b, c) in zip(pairs, pairs[1:]) if a != d]
    t = np.concatenate([t, np.array(bottom) + last_ring])
    mean = np.array([p[:, 0].mean(), 0, p[:, 2].mean()])
    n = placed(p, t)
    t = outward(p, t, np.concatenate([(p[:-m] - mean) * [1, 0, 1] + [0, .01, 0], np.tile([0, -1.0, 0], (m, 1))]))
    n = placed(p, t)
    # the heel's block: the welt's points behind its breast, straight down to the floor, over the slab's wall so that the two are one
    back = np.flatnonzero(along > 1 - breast)
    walk = q[back] + side[back] * (out + .0008)
    c = len(back)
    block = np.concatenate([np.column_stack([walk[:, 0], np.full(c, ground + heel - .0025), walk[:, 1]]), np.column_stack([walk[:, 0], np.full(c, ground), walk[:, 1]])])
    wall = net(2, c, True)
    floor = np.array([[0, i, i + 1] for i in range(1, c - 1)]) + c
    mid = block.mean(0)
    wall = outward(block, wall, block - mid)
    if np.cross(block[floor[:, 1]] - block[floor[:, 0]], block[floor[:, 2]] - block[floor[:, 0]])[:, 1].sum() > 0:
        floor = floor[:, ::-1]
    bt = np.concatenate([wall, floor])
    edge = np.concatenate([np.repeat([0, .0012, .010, .0030, .004], m), np.repeat([.0012, .010], c)])
    p, n, t = np.concatenate([p, block]), np.concatenate([n, placed(block, bt)]), np.concatenate([t, bt + len(p)])
    return Element(name, element['rola'], p, n, four(weights(p, at, bones)), t, edge)


def shoes(who, build):
    """{id: Element} of the pair."""
    made = {}
    for side in 'LR':
        made.update(boot(who, side, [(entry, e) for entry, e in build if entry['strona'] == side]))
    return made
