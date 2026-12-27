"""The coat's two flaps on chains of bones (ADR-0132 E3f): the apron's mechanism (`chains.py`, `packages/engine/src/renderer/sheet-net.ts`), a sheet a flap.

Five chains hang down a flap from the belt, from the front edge round the hip to the vent; the engine's numbers stand in `extras.sheets` as the apron's do.
"""
import numpy as np

import chains
import drape
from chains import HELD, rounded

CHAINS, JOINTS = 5, 4  # chains round a flap, and joints down each
PLACES = 0, .17, .42, .71, 1  # where the chains' points hang between the belt and the hem: the first one close under the belt, where the flap folds over a raised thigh
OVER = .05  # metres over the belt at which he holds the chains' upper point
ROOM = .018, .016  # metres from the trousers to the middle line of his left and right flap at least: the right one lies under the other at the vent
AROUND = (50, 92), (92, 92)  # per cent of the trousers' points round a standing thigh and shin, at either end, that lie inside its cone: the hips' width is no thigh's
BENT = (90, 85), (85, 85)  # as `chains.BENT`: a flap lies on the thigh's side too, where the hip is widest
SHIN = .3  # of a shin's thickness once the knee is bent square: the calf of one who runs or kneels parts the flap at the vent, as Blender's cloth has it; whole, it threw the corner up and stood it off behind him
BEHIND = .10  # metres: how round the seat is
LOOSE = {'turn': .88, 'drag': 3, 'air': 4, 'down': [.6, .6, .75, .75], 'across': .6, 'soft': .02, 'calf': 1 / SHIN}  # `sheet-file.ts`: how the flaps stay behind a turn and how stiff they are
THIN = (.008, -.010), (.030, .020)  # metres a thigh's cone is thinner than its cloth at either end, standing and raised: whole, it stood the flap off the hip in a step under the belt
LIFT = .030  # metres the middle of a raised thigh's cone lies nearer its upper side: as high as it was and narrower, or the flaps hung off the seated man's thighs as two bells
SEATED = .010  # metres the hips' cone is thinner than they are
SUNK = .012  # metres the seat presses into one who sits
LAP = .010  # metres between the two flaps where they lap at the vent
GRIP, FOLDS = .2, .65  # as `chains.HOLDS` and `chains.FOLDS`; the wool of a coat folds less than an apron's canvas


def place_of(form, side, s, r):
    """The rest place of the flap's points at the shares `s` from its front edge and `r` below the belt; over it the coat's own outline."""
    from coat import ROWS
    own, grid = form.flaps[side]
    if r < 0:
        ring = np.stack([np.interp(s, own, grid[0][:, i]) for i in range(3)], 1)
        return form.on(form.cloth.way(ring), ring[:, 1] + OVER)
    row = np.stack([[np.interp(r, ROWS, grid[:, j, i]) for i in range(3)] for j in range(len(own))])
    return np.stack([np.interp(s, own, row[:, i]) for i in range(3)], 1)


def shares(place):
    """The points' shares of a flap's joints, chain by chain, for their places [from the front edge, from the belt]: `chains.shares` on more chains."""
    out = np.zeros((len(place), CHAINS, JOINTS))
    for i, (s, r) in enumerate(np.column_stack([place[:, 0] * (CHAINS - 1), np.interp(place[:, 1], PLACES, range(JOINTS + 1))])):
        c, near = np.zeros(CHAINS), int(np.floor(s + .5))
        if 0 < near < CHAINS - 1:
            c[near - 1:near + 2] = chains.rounded_over(s - near + 1, r)
        else:
            k = min(int(s), CHAINS - 2)
            c[k], c[k + 1] = 1 - (s - k), s - k
        r = np.clip(r - .5, 0, JOINTS - 1)
        k = min(int(r), JOINTS - 2)
        out[i, :, k], out[i, :, k + 1] = c * (1 - (r - k)), c * (r - k)
    return out.reshape(len(place), CHAINS * JOINTS)


def round_leg(who, side):
    """[(from, to, radii)] of the trousers about a standing thigh and shin: circles round their sections near either end."""
    p, mark, out = who.legs, 1 if side == 'L' else -1, []
    own = p[p[:, 0] * np.sign(who.s.at['UpperLeg'][0] * mark) > -1e-9]
    for a, b, most in (('UpperLeg', 'LowerLeg', AROUND[0]), ('LowerLeg', 'Foot', AROUND[1])):
        a, b = (who.s.at[n] * [mark, 1, 1] for n in (a, b))
        ends, radii = [], []
        for t, share in zip((.12, .88), most):
            near = own[np.abs(own[:, 1] - (a + (b - a) * t)[1]) < .045]
            low, high = near[:, [0, 2]].min(0), near[:, [0, 2]].max(0)
            mid = (low + high) / 2
            radii.append(float(np.percentile(np.linalg.norm(near[:, [0, 2]] - mid, axis=1), share)))
            ends.append(np.array([mid[0], a[1] if t < .5 else b[1], mid[1]]))
        out.append((*ends, radii))
    return out


def seat(who):
    """The cone of the hips from one buttock to the other."""
    hip = who.s.at['UpperLeg'][1]
    near = who.legs[(np.abs(who.legs[:, 0]) < .10) & (np.abs(who.legs[:, 1] - hip) < .07)]
    back = near[np.argmax(near[:, 2])]
    ends = [np.array([x, back[1], back[2] - BEHIND]) for x in (-.07, .07)]
    return [('J_Bip_C_Hips', 'J_Bip_C_Hips', *[(*ends, [BEHIND - SEATED] * 2)] * 2)]


def sat_on(who):
    """How far under the thighs' joints the seat lies for one who sits (`chains.SEAT`)."""
    turn, shift = drape.bones(who.s.at, who.names, chains.SEAT)
    lap = drape.moved(who.legs, who.cut.trousers_w, (turn, shift))[0]
    k = who.names.index('J_Bip_L_UpperLeg')
    joint = turn[k] @ (who.s.at['UpperLeg']) + shift[k]
    near = lap[np.abs(lap[:, 2] - joint[2]) < .14]
    return joint[1] - near[:, 1].min() - SUNK


def legs_of(who, side):
    out = []
    for own in (side, 'R' if side == 'L' else 'L'):
        for (bone, over, _, bent), stands in zip(chains.leg_sizes(who, own, BENT), round_leg(who, own)):
            if 'LowerLeg' in bone:
                bent = (*bent[:2], [r * SHIN for r in bent[2]])
            else:
                stands, bent = ((*c[:2], [r - x for r, x in zip(c[2], thin)]) for c, thin in zip((stands, bent), THIN))
                bent = (*(q - [0, 0, LIFT] for q in bent[:2]), bent[2])
            out.append((bone, over, stands, bent))
    return out + chains.belly(who) + seat(who)


def axes(at):
    """[chain, joint, 3 x 3] the axes of the joints of the chains `at`, in columns: across the cloth, down it and square to it (`SheetSkin.lean`)."""
    at = np.round(at[:, HELD - 1:], 6)
    left, right = np.maximum(np.arange(CHAINS) - 1, 0), np.minimum(np.arange(CHAINS) + 1, CHAINS - 1)
    wide = at[right] - at[left]
    unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
    down, out = unit(at[:, 1:] - at[:, :-1]), unit(np.cross((wide[:, 1:] + wide[:, :-1]) / 2, at[:, 1:] - at[:, :-1]))
    return np.stack([np.cross(down, out), down, out], -1)


def hung(who, made, places, material, mesh):
    """As `chains.hung`, for the coat `made` = {name: Element}, whose node in the file is `mesh`: (the two sheets' entries, the new bones, the weights of the elements' points, how many joints)."""
    from coat import still
    form, entries, nodes, copies, joints = next(iter(made.values())).form, [], [], [], []
    rows = np.array([-1, *PLACES])
    across = np.linspace(0, 1, CHAINS)
    cloth, seat_ = drape.sukno(material), sat_on(who)
    for side, letter in ((-1, 'L'), (1, 'R')):
        at = np.stack([place_of(form, side, across, r) for r in rows], 1)
        middle = np.stack([place_of(form, side, (across[1:] + across[:-1]) / 2, r) for r in rows], 1)
        name = f'J_Sheet_plaszcz_{letter}_'
        own = [b for b, n in enumerate(who.names) if n in ('J_Bip_C_Hips', f'J_Bip_{letter}_UpperLeg')]
        copies.append([(name + who.names[b], who.names[b], b) for b in own])
        joints.append([[f'{name}{c}_{r}' for r in range(JOINTS)] for c in range(CHAINS)])
        w = still(who, np.stack(np.broadcast_arrays(across[:, None], np.maximum(rows, 0)[None], float(side)), -1).reshape(-1, 3)).reshape(CHAINS, len(rows), -1)
        hold = [[[{'bone': who.names[b], 'share': rounded(v[b]), 'at': rounded(q - places[b])} for b in np.flatnonzero(v)] for q, v in zip(*x)] for x in zip(at, w)]
        def cone(bone, a, b, r):
            return {'from': rounded(a - places[who.names.index(bone)]), 'to': rounded(b - places[who.names.index(bone)]), 'radius': rounded(r)}
        legs = [{'bone': bone, **cone(bone, *stands), 'over': over, 'bent': cone(bone, *bent)} for bone, over, stands, bent in legs_of(who, letter)]
        entries.append({'joints': joints[-1], 'rest': rounded(at), 'hold': hold, 'bulge': rounded(middle - (at[:-1] + at[1:]) / 2), 'legs': legs, 'copies': [c[:2] for c in copies[-1]],
                        'room': rounded(ROOM[side > 0]), 'grip': rounded(material['tarcie'] * GRIP), 'fold': rounded(min(cloth.stiff, FOLDS)), 'loose': {**LOOSE, 'seat': rounded(seat_), 'mesh': mesh, **({'over': {'sheet': 0, 'by': LAP}} if side > 0 else {})}})
        nodes.append([(n, q, m) for chain, x, turns in zip(joints[-1], at, axes(at)) for n, q, m in zip(chain, x[HELD - 1:], turns)])
    first = sum(map(len, copies))
    count, weights = CHAINS * JOINTS, {}
    for e in made.values():
        own = (e.flap[:, 2] != 0) & (e.flap[:, 1] > 1e-6)
        two = np.zeros((len(e.p), first + 2 * count))
        for i, side in enumerate((-1, 1)):
            here = own & (np.sign(e.flap[:, 2]) == side)
            for j, (_, _, b) in enumerate(copies[i]):
                two[here, i * len(copies[0]) + j] = e.w[here, b] / 2
            two[here, first + i * count:first + (i + 1) * count] = shares(e.flap[here]) / 2
        if own.any():
            weights[id(e)] = own, two
    bones = [(n, places[b]) for part in copies for n, _, b in part] + [x for part in nodes for x in part]
    return entries, bones, weights, 2 * count
