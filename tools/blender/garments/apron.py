"""The apron (ADR-0132 E3e): a bib and skirt in one, its pocket, straps and stitched ends, over the garments already worn.

The skirt learns at the build how it moves with the thighs (`drape.py`).
"""
import numpy as np

import drape
import pieces
from panels import Element, four, placed
from bodywarp import ss
from wearcut import Obrys, evened

STRAP_ROOM = .004  # metres between a strap and what it crosses
HOLLOW = .012  # metres a shoulder strap stands off at most over a hollow: over the back's, without it, 5 cm, and one saw between the two from the side
TACK, CROSSED = .020, .085  # metres from the sheet's edge to the middle of a strap's stitched end, and from the back's middle to where the straps meet the waist's
UNDER_SHEET = .0015  # metres the turned-in hem's inner edge lies behind the sheet
BIB, RING = (16, 13), .012  # rows and columns of the sheet's net, and metres from its edge to the ring of points inside it: the seams are drawn between the two
APRON_ACROSS, THIGH_FROM = .10, .07  # metres each side of the middle over which the skirt passes from one thigh to the other, and from the middle to where a thigh's own cloth is asked
SOFT = 6  # rounds the skirt's weights are evened


def apron(who, card, build, worn):
    """The apron's elements over the garments `worn` = [Element]."""
    pod, made = pieces.Pod(lying_under(worn)), {}
    for entry, element in build:
        name, role, kind = entry['id'], entry.get('rola', element['rola']), entry.get('rodzaj', element['rodzaj'])
        k = {**element['kroj'], 'grubosc_mm': element['grubosc_mm'], 'luz_mm': element['luz_mm']}
        if kind == 'fartuch':
            sheet = made[name] = bib(who, name, role, card, k, pod, element['tkanina'])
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
            side = sheet.p[:face()].reshape(*BIB, 3)[::-1, -1]
            half = np.abs(np.interp(waist + pieces.TACK_HALF, side[:, 1], side[:, 0]))  # the sheet's edge at the end's upper corner: lower it is wider
            ahead = [soft_tack(under.role, x, waist, sheet) for x in (-half + TACK, half - TACK)]
            made[entry['na']] = pieces.joined(under.name, [under, *tacks, *ahead])
            made[entry['na']].ahead = sum(len(e.t) for e in ahead)
            made[name] = pieces.buckle(name, role, strap.front([0], [waist], 1)[0], np.array([1.0, 0, 0]), strap, k)
    return made


def lying_under(worn):
    """The elements of the garments `worn` an apron hangs over."""
    return [e for e in worn if not e.name.startswith(('rekaw', 'mankiet'))]


def soft_tack(role, x, y, sheet):
    """A strap's stitched end on the sheet at the waist, where it folds in a seat: the square bends with it, a stiff one was half sunk."""
    half = pieces.TACK_HALF
    return pieces.patch('zeszycie', role, lambda u, v: (x + (2 * u - 1) * half, y + (1 - 2 * v) * half), 3, 3, pieces.Pod([sheet]), {'grubosc_mm': pieces.TACK_HIGH * 1000}, open_top=False)


def strap_x(card, k, side):
    return (1 if side == 'R' else -1) * (card['fartuch_mm'][0][1] - k['szerokosc_mm'] * .7) / 1000


def laid(who, card, k, pod):
    """(points, triangles, weights, how free each point hangs) of the apron's sheet before it learns to move: bib and skirt in one, falling from the chest and the belly."""
    outline = np.array(card['fartuch_mm'], float) / 1000
    outline = outline[np.argsort(outline[:, 0])]
    high, low, room = outline[-1, 0], outline[0, 0], k['luz_mm'] / 1000
    cloth = Obrys(pod.p, pod.t, low - .01, high + .005, None, lambda y, _: room, lambda way: .05 + 0 * way, lambda way: ss(.2, .7, -np.cos(way)))
    rows, cols = BIB
    lap = np.linspace(who.belt + .03, who.s.at['UpperLeg'][1] - .11, 8)  # rows lie closest where the lap folds the sheet
    ys = np.concatenate([[high], np.linspace(high - RING, lap[0], 4)[:-1], lap[:-1], np.linspace(lap[-1], low + RING, rows - 12), [low]])
    u = np.linspace(-1, 1, cols - 2)
    fine = np.linspace(0, 1.9, 96)  # radians round from the front
    front = []
    for y in ys:
        half = np.interp(y, *outline.T)
        q = cloth.on(np.pi - fine, np.full(96, y))
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        across = np.concatenate([[-half], u * (half - RING), [half]])
        way = np.interp(np.abs(across), s, fine) * np.sign(across)
        front.append(cloth.on(np.pi + way, np.full(cols, y)))
    p = np.concatenate(front)
    t = pieces.outward(p, pieces.corners_open(rows, cols), np.tile([0, 0, -1.0], (len(p), 1)))
    return p, t, hung_weights(who, p, t, pod), ss(who.belt - .01, who.belt - .07, p[:, 1])


def taught(who, sheet, cloth_card):
    """(points, weights) of the sheet `laid` once it has learnt to move as its material does."""
    p, t, w, free = sheet
    fellow = np.arange(face()).reshape(BIB)[:, ::-1].ravel()
    return drape.learnt(p, t, w, free, (who.legs, who.legs_t, who.cut.trousers_w), who.s.at, who.names, cloth_card['luz_w_ruchu_mm'] / 1000, drape.sukno(cloth_card), fellow)


def bib(who, name, role, card, k, pod, cloth_card):
    """The apron's sheet, hemmed `grubosc_mm` thick all round; `cloth_card`: its material."""
    (rows, cols), thick, sheet = BIB, k['grubosc_mm'] / 1000, laid(who, card, k, pod)
    rest, t = sheet[:2]
    p, w = taught(who, sheet, cloth_card)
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
    # folded on the sheet's own diagonals: across them a twisted corner of the hem came out in front
    ends, own = np.roll(np.arange(m), -1), {frozenset(e) for e in np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]).tolist()}
    other = np.array([frozenset((walk[i], inner[j])) in own and walk[i] != inner[j] for i, j in enumerate(ends)])
    hem[m * 2:][np.concatenate([other, other])] = np.concatenate([np.column_stack([low, low[ends], turned[ends]]), np.column_stack([low, turned[ends], turned])])[np.concatenate([other, other])]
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


def face():
    """How many of an apron sheet's points, the first ones, are its front."""
    return BIB[0] * BIB[1]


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
    steps, ways = (10, 10, 9), []
    for a, b, m in zip(way, way[1:], steps):
        angle = np.arccos(np.clip(a @ b, -1, 1))
        ways += [(np.sin((1 - q) * angle) * a + np.sin(q * angle) * b) / np.sin(angle) for q in np.linspace(0, 1, m, endpoint=False)]
    ways = pieces.evened_rows(np.array([*ways, way[-1]]), 4)
    far = pieces.cast(core, ways, pod.p, pod.t)
    if np.isnan(far).any():
        raise ValueError(f'{name}: szelka nie trafia w tkaninę')
    cloth = far
    for _ in range(12):  # taut: it runs over a hollow, but no further off than `HOLLOW`
        far = np.minimum(np.maximum(far, np.concatenate([far[:1], (far[:-2] + far[2:]) / 2, far[-1:]])), cloth + HOLLOW)
    path = core + ways * (far + STRAP_ROOM)[:, None]
    up = pieces.unit(pieces.evened_rows(pod.under(path)[1], 6))  # flat on the shoulder's slope, not square to the chest's middle: tilted, its edge stood up in a peak
    return pieces.ribbon(name, role, path, up, wide, k['grubosc_mm'] / 1000, pod)
