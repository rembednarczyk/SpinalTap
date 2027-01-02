"""The four garments of "Ostatni kurs", each whole (ADR-0132 E14b): the shirt, the trousers with their pads, the boots and the jacket.

The figure the game draws keeps of a garment only what shows when all are worn. Here every garment is a mesh of its own, closed where another
covers it today: the shirt gets its back, its sides and its sleeves, the jacket its inside, the trousers their waist and their hems, the boots the edge
of their cuffs. The drawn parts are only read. No node uses these meshes yet, and they bring no material and no picture: what is new takes its
colour from a plain place of the picture its garment already has.
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree

import neckline
import wholebody
import zones
from legs import four, lent
from merged import REST_AT
from model import BODY, Part, normals, pieces
from sewing import EDGE, LIFT, SEAM, THICK, along_edge, clipped, colour_of, cut, lined, loops, nearest, piece, plain, refined, ribbon, rims, round_at, together, welded
from shape import soft

# name: its number in the order of what she wears (docs/plany/warstwy-ubran.md)
ORDER = {'bluzka': 10, 'spodnie': 20, 'buty': 25, 'kurtka': 40}
SLEEVE, HEM = .262, .892           # where the shirt's sleeve and its body end
NECK = ([0, .015, .030, .045, .060, .074, .084, .30], [1.2895, 1.2898, 1.2910, 1.2935, 1.2970, 1.3020, 1.345, 1.40])  # |x| and height of its edge in front: today's, then over the shoulder
NAPE = ([0, .015, .030, .045, .060, .072, .084, .30], [1.2745, 1.2751, 1.2772, 1.2818, 1.2900, 1.3020, 1.345, 1.40])  # and behind, under the jacket's collar
BINDING = .011                     # how wide the band round its neck is, from the edge to its seam
SEWN, CORE = .0028, .50            # the width of its seams, and how much of a fold is its dark middle
INK = np.array([86., 81., 85.])    # the lines on it: the sheet shading shows any lighter one of its picture paler than the cloth, or pink
FOLDS = [(.118, 1.010, .060, .985, .0050), (.122, .965, .045, .950, .0060), (.110, .935, .070, .920, .0040)]  # over the waist, on each side: |x| and height of both ends, width
EASE, SNUG = .0030, .0100          # the shirt's distance from the skin: at least, and at most on the arm
LEVELS, TURNS = np.arange(.86, 1.241, .01), np.radians(np.arange(-180, 180, 5.))
UNDER = .0024                      # and how far it stays under the jacket
WAIST, LEG_END = .965, .152        # the trousers' upper edge and their hems, in the boots
OPEN_LEG = .226                    # under it today's trouser leg is pressed in the boot's cuff and ragged
OVER_SKIN = {'bluzka': .0034, 'spodnie': .0018, 'buty': .0016, 'kurtka': .0010}
LEAN = .006                        # how much narrower than its edge the boot's cuff may be at its foot, a side
GATHER = .048                      # over how much of its height the trousers' leg goes from its full width to the hem's
CREASES = [(.208, .0050, .5), (.193, .0045, 2.7), (.181, .0030, 4.7)]  # the folds over the hem: height, how far they stand out, where round the leg
ASLANT, REACH = .007, .9           # how much higher a fold is where it stands out most than at its sides, and how far its shade goes from there
LOOSE = {'pas': .0078, 'nogawka': .0065, 'sciagacz': .0064}  # from the skin to the outside of the waist, the trousers' hem and the boot's cuff, 3 mm of cloth with it
ROUNDS = 45                        # of moving a garment off the skin
HEMMED = 26                        # points round a hem
ARM = 'UpperArm', 'LowerArm', 'Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little'
HOLLOW = .0085                     # how much nearer the jacket's hem comes over the small of the back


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
    net = wholebody.finer(net, lambda q: np.where((np.abs(edge(q)) < .008) & (np.abs(q[:, 0]) < .11), .013, .034))  # its neck is an arc, not a few straight cuts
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
    over(made, body, arms, OVER_SKIN['bluzka'])
    return together([lined(made, spot, THICK, .024), *shirt_lines(made)])


def shirt_lines(made):
    """The seams of the shirt's sleeves and hems, the band round its neck, and a few folds over its waist."""
    c = colour_of(made)
    dark, fold = plain(made, INK), plain(made, c * .8)
    out = [ribbon(made, round_at(made, HEM + .016), SEWN, dark)]
    own, at = welded(made.p)
    rows = [row for row in loops(rims(own[made.t])) if len(row) > 7]
    out += [ribbon(made, along_edge(made, row, EDGE / 2), EDGE, dark) for row in rows]  # and the line of each edge
    neck = max(rows, key=lambda row: made.p[at][row][:, 1].mean())
    out.append(ribbon(made, along_edge(made, neck, BINDING), SEWN, dark))
    for s in (-1, 1):
        out += [ribbon(made, round_at(made, s * x, 0, 40, lambda c: c[:, 0] > 1.1), SEWN, dark) for x in (.158, SLEEVE - .014)]
        for z, rows in ((-1, FOLDS), (1, FOLDS[1:])):
            for x0, y0, x1, y1, wide in rows:
                k = np.linspace(0, 1, 12)
                x, y = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - .006 * np.sin(np.pi * k)
                line = [round_at(made, v, 1, 180) for v in y]
                q = np.array([r[(r[:, 2] - r[:, 2].mean()) * z > 0] [np.abs(r[(r[:, 2] - r[:, 2].mean()) * z > 0][:, 0] - s * u).argmin()] for r, u in zip(line, x)])
                wide = wide * np.sin(np.pi * k) ** .7 + .0002
                out += [ribbon(made, q, wide, fold, False), ribbon(made, q, wide * CORE, dark, False, LIFT * 1.5)]
    return out


def leg_ends(cloth, body, spot):
    """The two hems a boot hides today: from the last whole ring of the leg down to the ankle, gathered in folds and then close to the skin."""
    own, at = welded(cloth.p)
    p = cloth.p[at]
    edge = np.unique(rims(own[cloth.t]))
    edge = edge[p[edge, 1] < .3]
    turns = np.linspace(-np.pi, np.pi, HEMMED, endpoint=False)
    top = p[edge, 1].mean()
    levels = np.linspace(top, LEG_END, 10)[1:]
    q, face = [p], []
    n = len(p)
    for s in (-1, 1):
        ring = edge[p[edge, 0] * s > 0]
        wide = None
        for y in levels:
            c = wholebody.slice_at(body.p, body.t, y)
            c = c[(c[:, 0] * s > 0) & (np.abs(c[:, 0]) < .2)]
            middle = (c.min(0) + c.max(0)) / 2
            around = lambda v: (lambda a, o: np.interp(turns, a[o], np.linalg.norm(v - middle, axis=1)[o], period=2 * np.pi))(a := np.arctan2(*(v - middle).T), np.argsort(a))
            wide = around(p[ring][:, [0, 2]]) if wide is None else wide
            r = around(c) + LOOSE['nogawka']
            r += (wide - r).clip(0) * (1 - soft(top - y, 0, GATHER)) + creased(y, turns * s)
            q.append(np.stack([middle[0] + np.sin(turns) * r, np.full(HEMMED, y), middle[1] + np.cos(turns) * r], 1))
            new = np.arange(HEMMED) + n
            n += HEMMED
            at_ = np.concatenate(q)
            face.append(bridge(at_, ring, new, middle))
            ring = new
    q, face = np.concatenate(q), np.concatenate(face)
    j, w = lent(cloth, q, 4)
    return Part(q, normals(q, face), np.tile(spot, (len(q), 1)), j, w, face, cloth.image, cloth.name).compact()


def creased(y, turns):
    """How far the folds over a hem stand out at one height: each goes most of the way round, a little aslant."""
    return sum(out * np.exp(-((y - at - ASLANT * np.cos(turns - where)) / .0055) ** 2) * (.55 + .45 * np.cos(turns - where)) for at, out, where in CREASES)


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


def waisted(cloth, body):
    """The trousers' upper hand's breadth at one distance from the skin all round, and smoothly into today's hips."""
    cloth = refined(cloth, lambda p: np.where(p[:, 1] > .86, .018, 9.))
    skin = gaussian_filter1d(girth(body.p, body.t, .25), 1.5, axis=1, mode='wrap') + LOOSE['pas']
    turn, r = np.arctan2(cloth.p[:, 0], cloth.p[:, 2]), np.hypot(cloth.p[:, 0], cloth.p[:, 2]) + 1e-9
    at = [(cloth.p[:, 1] - LEVELS[0]) / (LEVELS[1] - LEVELS[0]), np.degrees(turn + np.pi) / 5]
    band = map_coordinates(np.pad(skin, ((0, 0), (0, 1)), 'wrap'), at, order=1, mode='nearest')
    k = soft(cloth.p[:, 1], .868, .940)
    cloth.p = cloth.p * [0, 1, 0] + cloth.p * [1, 0, 1] * (1 + k * (band / r - 1))[:, None]
    cloth.n = np.where((k > 0)[:, None], normals(cloth.p, cloth.t), cloth.n)
    return cloth


def cloth_lines(cloth):
    """The line of the trousers' waist and hems, and the seam a little way from each."""
    c = colour_of(cloth)
    dark, seam, fold = plain(cloth, c * .4), plain(cloth, c * .55), plain(cloth, c * .7)
    out = [ribbon(cloth, round_at(cloth, WAIST - EDGE / 2), EDGE, dark), ribbon(cloth, round_at(cloth, WAIST - .028), SEAM, seam)]
    for s in (-1, 1):
        half = lambda c: c[:, 0] * s > 0
        out += [ribbon(cloth, round_at(cloth, LEG_END + EDGE / 2, 1, 40, half), EDGE, dark), ribbon(cloth, round_at(cloth, LEG_END + .014, 1, 40, half), SEAM, seam)]
        for at, _, where in CREASES:  # the shade under each fold, where it stands out most
            k = np.linspace(-1, 1, 14)
            turn = (where + REACH * k) * s
            rows = [round_at(cloth, at - .006 + ASLANT * np.cos(REACH * v), 1, 180, half) for v in k]
            q = np.array([row[np.abs((np.arctan2(*(row - (row.min(0) + row.max(0)) / 2)[:, [0, 2]].T) - a + np.pi) % (2 * np.pi) - np.pi).argmin()] for row, a in zip(rows, turn)])
            out.append(ribbon(cloth, q, .0034 * (1 - k ** 2) ** .7 + .0002, fold, False))
    return out


def legwear(cloth, pads, body, arms):
    """Today's trousers with a level waist, whole hems and an inside; the pads and the pocket move out with the cloth under them."""
    spot = plain(cloth, colour_of(cloth))
    kind = pieces(cloth)
    main = np.bincount(kind).argmax()
    trousers, pouch = piece(cloth, kind == main), piece(cloth, kind != main)
    trousers = clipped(clipped(trousers, lambda p: p[:, 1] - OPEN_LEG), lambda p: WAIST - p[:, 1])
    trousers = waisted(trousers, body)
    before = trousers.p.copy()
    trousers = together([trousers, leg_ends(trousers, body, spot)])
    trousers.n = np.where(trousers.p[:, 1:2] < OPEN_LEG + .012, normals(trousers.p, trousers.t), trousers.n)  # one cloth over the join
    deeper(trousers, body, .004)
    over(trousers, body, arms, OVER_SKIN['spodnie'], .022, fork)
    shift = trousers.p[:len(before)] - before
    for q in (pouch, pads):
        d, i = cKDTree(before).query(q.p, 4)
        k = 1 / (d + .002)
        q.p = q.p + (shift[i] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
    return [together([lined(trousers, spot), pouch, *cloth_lines(trousers)]), pads]


def widened(cuff, shaft, body):
    """The boot's cuff moved out round the calf as one straight band, so that its inside clears the skin up to its edge; its ribs stay, and the
    shaft under it opens with it."""
    side = np.sign(cuff.p[:, 0].mean())
    levels, turns = np.arange(.180, .2441, .004), np.radians(np.arange(-180, 180, 10.))
    rows, mids, outs = [], [], []
    for y in levels:
        c, own = (wholebody.slice_at(q.p, q.t, min(y, cap)) for q, cap in ((body, 1), (cuff, cuff.p[:, 1].max() - .002)))
        c, own = (v[(v[:, 0] * side > 0) & (np.abs(v[:, 0]) < .2)] for v in (c, own))
        mid = (c.min(0) + c.max(0)) / 2
        d = np.stack([np.sin(turns), np.cos(turns)], 1)
        hull = ((c - mid) @ d.T).max(0)
        a, r = np.arctan2(*(own - mid).T), np.linalg.norm(own - mid, axis=1)
        apart = np.abs((a[:, None] - turns + np.pi) % (2 * np.pi) - np.pi)
        inside = np.where(apart < np.radians(12), r[:, None], np.inf).min(0)
        o = np.argsort(a)
        inside = np.where(np.isfinite(inside), inside, np.interp(turns, a[o], r[o], period=2 * np.pi))
        outs.append(inside)
        rows.append((hull + LOOSE['sciagacz'] - inside).clip(0))
        mids.append(mid)
    need = np.maximum.accumulate(np.array(rows), axis=0)  # a cuff only opens upwards
    need = np.maximum(need, gaussian_filter1d(need, 1.5, axis=1, mode='wrap'))
    need = np.maximum(need, (np.array(outs) + need)[-1] - LEAN * ((levels[-1] - levels) / (levels[-1] - levels[0]))[:, None] - outs)  # straight from its edge down
    need = gaussian_filter1d(need, .8, axis=1, mode='wrap').clip(need * .9)
    for q, share in ((cuff, None), (shaft, lambda y: soft(y, .100, .172))):
        mid = np.stack([np.interp(q.p[:, 1], levels, np.array(mids)[:, k]) for k in (0, 1)], 1)
        off = q.p[:, [0, 2]] - mid
        at = [(q.p[:, 1] - levels[0]) / .004, np.degrees(np.arctan2(off[:, 0], off[:, 1]) + np.pi) / 10]
        much = map_coordinates(np.pad(need, ((0, 0), (0, 1)), 'wrap'), at, order=1, mode='nearest')
        much *= 1 if share is None else share(q.p[:, 1])
        q.p[:, [0, 2]] += off / np.linalg.norm(off, axis=1, keepdims=True) * much[:, None]
        q.n = np.where((much > 1e-5)[:, None], normals(q.p, q.t), q.n)
        print(f'  {"ściągacz" if share is None else "cholewka"} szerzej o najwyżej {much.max() * 1000:.1f} mm')


def boots(shoes, body, arms):
    """Today's boots, their cuffs wide enough for the leg alone, with an edge and an inside."""
    kind = pieces(shoes)
    made, each = [], [piece(shoes, kind == k) for k in np.unique(kind)]
    for cuff in (q for q in each if q.p[:, 1].min() > .1):
        shaft = next(q for q in each if .05 < q.p[:, 1].max() and q.p[:, 1].min() < .1 and q.p[:, 0].mean() * cuff.p[:, 0].mean() > 0)
        widened(cuff, shaft, body)
    for q in each:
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
    # Its hem is turned in already: that edge goes a little up, or the dark inside showed under the outside in some places and not in others.
    own, at = welded(cloth.p)
    turned = np.isin(own, rims(own[cloth.t])) & (cloth.p[:, 1] < 1.)
    low = np.median(cloth.p[turned, 1])
    cloth.p[turned, 1] = low + .003
    # Over the hollow of the spine it stood off farther than anywhere else, and only there had a broad black line.
    close = (1 - soft(np.abs(cloth.p[:, 0]), .020, .075)) * (1 - soft(cloth.p[:, 1], low + .020, low + .070)) * (cloth.p[:, 2] > 0)
    cloth.p[:, 2] -= HOLLOW * close
    cloth.n = np.where(((cloth.p[:, 1] < low + .004) | (close > 0))[:, None], normals(cloth.p, cloth.t), cloth.n)
    line = ribbon(cloth, round_at(cloth, low + .0018), EDGE, spot)
    return [together([lined(cloth, spot, THICK, None), rest, line]), marks]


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
