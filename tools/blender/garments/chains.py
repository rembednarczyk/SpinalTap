"""The apron's loose sheet on chains of bones (ADR-0132 E3f), which the engine moves as cloth (`packages/engine/src/renderer/sheet-net.ts`).

Three chains hang down the sheet from the belt: near each side and in the middle. Every point below the belt has its weight twice, half on copies of the
bones it learnt to move with (`drape.learnt`), half on the joints of the chains beside it, so the engine may show the one, the other or the way
between (`SheetChains`). The file says in `extras.sheets` what the engine needs: the chains, where the bones hold them, and how thick the legs are.
"""
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

import apron
import drape
import layers

COLUMNS, ROWS = (1, 6, 11), (3, 5, 8, 11, 13, 15)  # of the sheet's net (`apron.BIB`): where the chains hang, and their points: one over the belt and one at it, which he holds, and those that hang down to the hem
ROOM = .006  # metres over the material's own room in movement: with none one who sits showed 0.4 cm2 of the trousers, with 4 mm one on the way down on a knee as much
HOLDS = .2  # of the material's friction: the engine presses a place that lies on a leg nine times a picture, and with all of it the sheet hung on a raised thigh half slid off
FOLDS = .75  # at most of the way between two neighbouring chains' points stays when the cloth folds: with .8 the free side of the sheet stood off a kneeling man by 3 cm more, with .7 the trousers came through
HELD = 2  # points of a chain he holds (`sheet-file.ts`)
LOW, NARROW, APART = .80, .062, .02  # metres: below this height and this far from the middle the net gets a point more between columns further apart than the last, and the middle chain's fold is a curve
ROUND_FROM = 1.0  # points of a chain under the belt's from which on its fold is rounded off whole
BELLY = .06, .09  # metres: half the way between the thighs, and how round the front of the hips is there
EVEN = .25, .5, 1, 1  # how much of the notch in the middle each of the sheet's lowest rows loses
FLAT = .4  # of its thickness the hem turned in keeps in the row the sheet folds up from
SEAT = drape.STEPS[12]  # he sits
STANDS, BENT = (90, 90), ((50, 75), (75, 75))  # per cent of a leg's cloth that is no further out than its radius at the upper and the lower end, standing, and of a thigh and a shin when bent
SUNK = (.57, .33), (0, 0)  # of a thigh's and a shin's radius standing, at the upper and the lower end: how far behind its bone the middle of a bent leg lies. A raised thigh is
# broad and flat, 5 cm over its bone and 8 beside it: about the bone the sheet stood 3 to 5 cm over it like a roof, with a sharp horn at the belt
WITHIN = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]]) / [[3], [6], [6], [6]]  # places of a triangle that are asked
AHEAD = .3  # of the way round a leg from its front to its side: what a sheet that hangs before it can touch


def pinned(sheet):
    """What the chains of the apron's `sheet` need: {'at': points [chain, row, xyz], 'bulge': of the middles between them, 'w': the points' own weights}."""
    grid = np.arange(apron.face()).reshape(apron.BIB)
    at = grid[np.ix_(ROWS, COLUMNS)].T
    mid = grid[np.ix_(ROWS, [(a + b) // 2 for a, b in zip(COLUMNS, COLUMNS[1:])])].T
    return {'at': sheet.p[at], 'bulge': sheet.p[mid] - (sheet.p[at[:-1]] + sheet.p[at[1:]]) / 2, 'w': sheet.w[at]}


def across(at, p):
    """For each point the place between the chains (0 the first, 1 the second) and down them (0 the belt, 1 the next point)."""
    order = np.argsort([c[0, 0] for c in at])
    out = np.empty((len(p), 2))
    for i, (x, y, _) in enumerate(p):
        line = [np.interp(-y, -at[c][:, 1], at[c][:, 0]) for c in order]
        s = np.interp(x, line, np.arange(len(at)))
        down = [np.interp(-y, -at[c][:, 1], np.arange(at.shape[1])) for c in order]
        out[i] = np.interp(s, np.arange(len(at)), order), np.interp(s, np.arange(len(at)), down)
    return out


def rounded_over(s, r):
    """The shares of the three chains in a point beside the middle one, whose fold is rounded off: at the belt not at all, from the second point down in full.
    By straight shares the hem has a corner under the middle chain however many points it has; so it goes in a curve from the middle of one gap to that of the other."""
    u, full = s - 1, min(1, r / ROUND_FROM)
    straight = np.array([max(-u, 0), 1 - abs(u), max(u, 0)])
    return straight + full * (np.array([(.5 - u) ** 2 / 2, .75 - u * u, (.5 + u) ** 2 / 2]) - straight)


def shares(at, p):
    """The points' shares of the joints, chain by chain: of the two chains beside each and two joints in either. A joint carries the cloth from its own point
    to the next, so in the middle between two points it has it alone, and at a point the two that meet there have it by halves."""
    at = at[:, HELD - 1:]
    chains, joints = at.shape[0], at.shape[1] - 1
    out = np.zeros((len(p), chains, joints))
    for i, (s, r) in enumerate(across(at, p)):
        c = np.zeros(chains)
        k = min(int(s), chains - 2)
        c[k], c[k + 1] = 1 - (s - k), s - k
        if abs(s - 1) < .5:
            c[:] = rounded_over(s, r)
        r = np.clip(r - .5, 0, joints - 1)
        k = min(int(r), joints - 2)
        out[i, :, k], out[i, :, k + 1] = c * (1 - (r - k)), c * (r - k)
    return out.reshape(len(p), -1)


def loose(at, p):
    """Which points hang on the chains: those under the belt's points."""
    return p[:, 1] < at[:, HELD - 1, 1].min() - .003


def flat(sheet):
    """The sheet with the hem turned in laid close behind it in the row of the belt's points: the cloth folds there over a raised thigh, and a hem that stands off
    behind the upper side of the fold came out before the lower one."""
    p, face = sheet.p, apron.face()
    near = cKDTree(p[:face]).query(p[face:])[1]
    own = near // apron.BIB[1] == ROWS[HELD - 1]
    p[face:][own] = p[near[own]] + FLAT * (p[face:][own] - p[near[own]])


def belly(who):
    """[(bone, the bone over it, cone, cone when bent)] of the hips from one thigh to the other: over a raised thigh the sheet folds into the groin, where neither thigh is."""
    hip = who.s.at['UpperLeg'][1]
    near = who.legs[(np.abs(who.legs[:, 0]) < BELLY[0]) & (np.abs(who.legs[:, 1] - hip) < BELLY[0] / 2)]
    ends = [np.array([x, hip, near[:, 2].min() + BELLY[1]]) for x in (-BELLY[0], BELLY[0])]
    return [('J_Bip_C_Hips', 'J_Bip_C_Hips', *[(*ends, [BELLY[1]] * 2)] * 2)]


def leg_sizes(who, side, bent=BENT):
    """[(bone, the bone it hangs on, cone, cone when bent)] of a thigh and a shin with the trousers on, a cone being (from, to, radii) in the file's own pose: as thick
    as they are at the front and at the side the sheet lies on, standing and in a seat (`SEAT`)."""
    turn, shift = drape.bones(who.s.at, who.names, SEAT)
    lap = drape.moved(who.legs, who.cut.trousers_w, (turn, shift))[0]
    out, mark = [], 1 if side == 'L' else -1
    for bone, a, b, over, sunk, most in ((f'J_Bip_{side}_UpperLeg', 'UpperLeg', 'LowerLeg', 'J_Bip_C_Hips', SUNK[0], bent[0]),
                                         (f'J_Bip_{side}_LowerLeg', 'LowerLeg', 'Foot', f'J_Bip_{side}_UpperLeg', SUNK[1], bent[1])):
        k = who.names.index(bone)
        ends = [who.s.at[n] * [mark, 1, 1] for n in (a, b)]
        stands = thick(who.legs, who.legs_t, *ends, STANDS)
        low = [end + [0, 0, share * r] for end, share, r in zip(ends, sunk, stands)]
        out.append((bone, over, (*ends, stands), (*low, thick((lap - shift[k]) @ turn[k], who.legs_t, *low, most))))
    return out


def thick(p, t, a, b, most):
    """The radii of the cloth `p` with the triangles `t` round a leg's bone from `a` to `b`, near its upper and its lower end, where the sheet lies on it: so far
    out that `most` per cent of it stays inside, for either end."""
    q = np.concatenate([np.einsum('c,ncx->nx', share, p[t]) for share in WITHIN])
    way = b - a
    share = (q - a) @ way / (way @ way)
    off = q - a - share[:, None] * way
    far = np.linalg.norm(off, axis=1)
    seen = (q[:, 0] * a[0] > 0) & (off[:, 2] < -AHEAD * far) & (off[:, 0] * np.sign(a[0]) > -.3 * far)
    return [float(np.percentile(far[seen & (np.abs(share - s) < .18)], per)) for s, per in zip((.12, .88), most)]


def denser(e):
    """The sheet with a point more between the three middle columns of its low end, hem and all: only the net gets finer, the cloth stays where it is."""
    x = e.p[:, 0]
    pairs = np.unique(np.sort(np.concatenate([e.t[:, [0, 1]], e.t[:, [1, 2]], e.t[:, [2, 0]]]), axis=1), axis=0)
    a, b = pairs.T
    own = (e.p[pairs][:, :, 1] < LOW).all(1) & (np.abs(x[pairs]) < NARROW).all(1) & (np.abs(x[a] - x[b]) > APART)
    new = {tuple(k): len(e.p) + i for i, k in enumerate(pairs[own].tolist())}
    a, b = pairs[own].T
    halves = lambda v: np.concatenate([v, (v[a] + v[b]) / 2])
    tris = []
    for tri in e.t.tolist():
        cut = [new.get((min(p, q), max(p, q))) for p, q in zip(tri, tri[1:] + tri[:1])]
        # turned so that the uncut edges come last
        while any(c is not None for c in cut) and (cut[0] is None or (cut[2] is not None and None in cut)):
            tri, cut = tri[1:] + tri[:1], cut[1:] + cut[:1]
        i, j, k = tri
        u, v, w = cut
        tris += [[i, j, k]] if u is None else [[i, u, k], [u, j, k]] if v is None else [[u, j, v], [i, u, v], [i, v, k]] if w is None else [[i, u, w], [u, j, v], [w, v, k], [u, v, w]]
    n = halves(e.n)
    e.p, e.w, e.edge, e.shade = halves(e.p), halves(e.w), halves(e.edge), halves(e.shade)
    e.n, e.t = n / np.linalg.norm(n, axis=1, keepdims=True), np.array(tris)
    return e


def even(sheet):
    """The sheet with the low rows of its net drawn over again in one curve from side to side: the learnt shape has a notch a centimetre deep in the middle of the
    hem, which the weights of the still sheet take back in each pose and those of the chains show."""
    p, rest, face = sheet.p, sheet.p.copy(), apron.face()
    for row, share in zip(np.arange(apron.face()).reshape(apron.BIB)[-len(EVEN):], EVEN):
        ways = p[row, :1] ** [0, 2, 4]
        p[row, 1:] += share * (ways @ np.linalg.lstsq(ways, p[row, 1:], rcond=None)[0] - p[row, 1:])
    # the hem turned in goes with the points it was sewn to
    p[face:] += (p - rest)[cKDTree(rest[:face]).query(rest[face:])[1]]


def hung(who, sewn, places, material):
    """(the sheet's entry for `extras.sheets`, [(node's name, its place)] of the new bones, {element's number: its points' weights over the new bones}, copies first)
    for the apron among `sewn` = [(garment, {name: Element})]; `places`: of the skeleton's bones."""
    made = next(made for g, made in sewn if g['klucz'] == 'fartuch')
    sheet, pocket = made['przod'], made['kieszen']
    was = sheet.p.copy()
    even(sheet)
    flat(sheet)
    pocket.p += (sheet.p - was)[pocket.on]  # the sheet has a hole behind it: where the two part, the trousers show
    under = {'przod': lambda: sheet.p, 'kieszen': lambda: sheet.p[pocket.on]}
    pins = pinned(sheet)
    at = pins['at']
    denser(sheet)
    strap = made.get('troczek')
    if strap is not None and strap.ahead:  # the squares have the still sheet's weights: the hanging one covered them but for a corner, which looked like a tear
        layers.compact(strap, np.arange(len(strap.t)) >= len(strap.t) - strap.ahead)
    held = np.flatnonzero(sum(np.abs(made[n].w[loose(at, under[n]())]).sum(0) for n in ('przod', 'kieszen')) > 0)
    copies = [(f'J_Sheet_przod_{who.names[b]}', who.names[b]) for b in held]
    joints = [[f'J_Sheet_przod_{c}_{r}' for r in range(at.shape[1] - HELD)] for c in range(len(at))]
    weights = {}
    for name in ('przod', 'kieszen'):
        e = made[name]
        own = loose(at, under[name]())
        two = np.zeros((len(e.p), len(held) + sum(map(len, joints))))
        two[own] = np.hstack([e.w[own][:, held], shares(at, under[name]()[own])]) / 2
        weights[id(e)] = own, two
    hold = [[[{'bone': who.names[b], 'share': rounded(w[b]), 'at': rounded(q - places[b])} for b in np.flatnonzero(w)] for q, w in zip(*rows)] for rows in zip(at, pins['w'])]
    sizes = [*leg_sizes(who, 'L'), *leg_sizes(who, 'R'), *belly(who)]
    def cone(bone, a, b, r):
        return {'from': rounded(a - places[who.names.index(bone)]), 'to': rounded(b - places[who.names.index(bone)]), 'radius': rounded(r)}
    legs = [{'bone': bone, **cone(bone, *stands), 'over': over, 'bent': cone(bone, *bent)} for bone, over, stands, bent in sizes]
    cloth = drape.sukno(material)
    entry = {'joints': joints, 'rest': rounded(at), 'hold': hold, 'bulge': rounded(pins['bulge']), 'legs': legs, 'copies': copies,
             'room': rounded(material['luz_w_ruchu_mm'] / 1000 + ROOM), 'grip': rounded(material['tarcie'] * HOLDS), 'fold': rounded(min(cloth.stiff, FOLDS))}
    nodes = [(n, places[b]) for (n, _), b in zip(copies, held)] + [(n, q) for chain, rows in zip(joints, at) for n, q in zip(chain, rows[HELD - 1:])]
    return entry, nodes, weights


def eight(elements, loose, bones, weights, joints=12):
    """The rows of `garmentbuild.added` for eight bones a point: `bones`, `weights`: the four each point has without the chains. The new bones stand behind
    the skeleton's own, the copies in the first four, the `joints` in the others."""
    old, copies = elements[0].w.shape[1], next(iter(loose.values()))[1].shape[1] - joints
    more, heavy, at = np.zeros_like(bones), np.zeros_like(weights), 0
    for e in elements:
        if id(e) in loose:
            own, two = loose[id(e)]
            for part, b, w, first in ((two[:, :copies], bones, weights, old), (two[:, copies:], more, heavy, old + copies)):
                order = np.argsort(-part[own], axis=1, kind='stable')[:, :4]
                best = np.take_along_axis(part[own], order, 1)
                k = at + np.flatnonzero(own)
                w[k], b[k] = best / best.sum(1, keepdims=True) / 2, np.where(best > 0, order + first, 0)
        at += len(e.p)
    return {'JOINTS_0': (bones, '<u2', 'VEC4'), 'WEIGHTS_0': (weights, '<f4', 'VEC4'), 'JOINTS_1': (more, '<u2', 'VEC4'), 'WEIGHTS_1': (heavy, '<f4', 'VEC4')}


def boned(blob, glb, skin, new, accessor):
    """The new bones = [(name, place)], or [(name, place, axes)] for those that lie along the cloth, as nodes beside the figure's skeleton and as joints of the `skin`, which all stand so in the file's own pose."""
    tree, own = glb.json, glb.json['skins'][skin]
    first, binds = len(tree['nodes']), glb.array(own['inverseBindMatrices']).reshape(-1, 16)
    tree['nodes'] += [{'name': b[0], 'translation': rounded(b[1]), **({'rotation': rounded(Rotation.from_matrix(b[2]).as_quat())} if len(b) > 2 else {})} for b in new]
    tree['scenes'][tree.get('scene', 0)]['nodes'] += range(first, first + len(new))
    turned = np.tile(np.eye(4), (len(new), 1, 1))
    for m, b in zip(turned, new):
        m[3, :3] = -np.round(b[1], 6)
        if len(b) > 2:
            m[:3, :3], m[3, :3] = b[2], m[3, :3] @ b[2]
    own['joints'] = [*own['joints'], *range(first, first + len(new))]
    own['inverseBindMatrices'] = accessor(blob, glb, np.concatenate([binds, turned.reshape(-1, 16)]).astype('<f4'), 'MAT4')


def rounded(x):
    """Micrometres are enough for the engine; the same numbers on every machine."""
    return np.round(np.asarray(x, float), 6).tolist()
