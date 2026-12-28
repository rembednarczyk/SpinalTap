"""Soft tissue of a grown body (ADR-0132 E3d): bones the engine lets lag a little behind the body, with weights that fade out smoothly.

What layers a body has, and that a child has none, is said by `tkanka.py`. The weights are taken from the share of the bone the new one hangs on, so a file
whose tissue stands still looks as it did without it, but for points that had four bones and gave their lightest to the new one: 14 to 60 of some 6800 points,
all of the clothes, go over 3 mm elsewhere in the engine's clips, 11.5 mm at most in a run, and no skin comes out before them.
"""
import math

import numpy as np

import basewear
from tkanka import MIEJSCA, NAJWIECEJ_MM, czego, trzymaja, w_biegu

MALO = 1e-3  # a weight nobody sees
CZWARTA = .02  # a fourth bone this heavy at a point leaves no room for a new one: given to other bones, such a weight moved the trousers up to 5 cm in a crouch


def srodki(points, y, m):
    """The farthest point of the layer on each side it has, and the way out of the body."""
    out = np.array([0, 0, -1.0 if m['przod'] else 1.0])
    level = points[np.abs(points[:, 1] - y) < .02]
    found = []
    for side in (-1, 1) if m['pary'] else (0,):
        own = level[level[:, 0] * side > .03] if side else level[np.abs(level[:, 0]) < .03]
        found.append((side, own[np.argmax(own @ out)]))
    if m['pary']:  # both sides alike
        a, b = (q for _, q in found)
        both = np.array([(b[0] - a[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2])
        found = [(side, both * [side, 1, 1]) for side, _ in found]
    return found, out


def udzial(p, c, reach):
    """0..1 smooth: one at the layer's middle, nought with no edge at its reach."""
    q = (((p - c) / reach) ** 2).sum(1)
    return np.clip(1 - q, 0, None) ** 2


def dolozone(tree, blob, array, accessor, skin, card, garments, uklad, points):
    """The bones and their weights written into a file being built: `tree`, `blob`, `array` (reads an accessor), `accessor` (writes one), `skin`: the body's number;
    `uklad`: its joints and levels, `points`: its skin. Gives the report."""
    found, x = czego(card, garments)
    own = tree['skins'][skin]
    names = [tree['nodes'][j]['name'] for j in own['joints']]
    binds = array(own['inverseBindMatrices']).reshape(-1, 16)
    # the template's own two of the chest, alike for every size, stand still: their points go to the bone they hang on
    drawn = [i for i, n in enumerate(names) if n.startswith('J_Sec_') and '_Bust' in n]
    hold, new, bones, said = trzymaja(garments), [], [], {}
    for k, t in found.items():
        m = MIEJSCA[k]
        base = names.index(m['kosc'])
        places, out = srodki(points, uklad.y[m['poziom']], m)
        for side, c in places:
            pivot = c - out * (t['grubosc'] + .05)
            name = f"J_Tk_{ {-1: 'L', 0: 'C', 1: 'R'}[side] }_{k}"
            new.append((base, name, c, np.array(m['zasieg']) * m['r'](x), pivot))
            bones.append({'bone': name, 'tip': np.round(c - pivot, 6).tolist(), 'at': m['trzyma'], 'mass': round(t['masa'], 4), 'stiffness': round(t['sztywnosc'], 2),
                          'damping': round(t['tlumienie'], 3), 'limit': round(NAJWIECEJ_MM / 1000, 4)})
        said[k] = {'grubosc_cm': round(t['grubosc'] * 100, 1), 'masa_kg': round(t['masa'], 2), 'hz': round(math.sqrt(t['sztywnosc'] / t['masa']) / 2 / math.pi, 1), 'w_biegu_mm': round(w_biegu(t, hold[m['trzyma']]), 1)}
    first = len(own['joints'])
    lost = 0.0
    if new or drawn:
        done = {}
        for q in [q for n in tree['nodes'] if n.get('skin') == skin for q in tree['meshes'][n['mesh']]['primitives']]:
            at = q['attributes']
            key = at['POSITION'], at['JOINTS_0'], at['WEIGHTS_0']
            if key not in done:  # the parts of the skin lie in one buffer, and stay so
                done[key] = wagi(at, array, accessor, first + len(new), drawn, names.index('J_Bip_C_UpperChest'), new, first, names.index('J_Bip_C_Chest'))
            at.update(done[key][0])
            lost = max(lost, done[key][1])
    for base, name, c, _, pivot in new:
        tree['nodes'].append({'name': name, 'translation': np.round(pivot + binds[base][12:15], 6).tolist()})
        tree['nodes'][own['joints'][base]].setdefault('children', []).append(len(tree['nodes']) - 1)
        own['joints'] = [*own['joints'], len(tree['nodes']) - 1]
    if new:
        turned = np.tile(np.eye(4), (len(new), 1, 1))
        turned[:, 3, :3] = [-(np.round(pivot + binds[base][12:15], 6) - binds[base][12:15]) for base, _, _, _, pivot in new]
        own['inverseBindMatrices'] = accessor(np.concatenate([binds, turned.reshape(-1, 16)]).astype('<f4'), 'MAT4')
        tree['extras'] = {**tree.get('extras', {}), 'tissue': {'support': hold, 'bones': bones}}
    springs = tree.get('extensions', {}).get('VRM', {}).get('secondaryAnimation', {})
    gone = {own['joints'][i] for i in drawn}
    if gone and 'boneGroups' in springs:
        springs['boneGroups'] = [g for g in springs['boneGroups'] if not gone & set(g['bones'])]
    return {**said, 'waga_oddana': round(lost, 4)}


def wagi(at, array, accessor, count, drawn, chest, new, first, lower):
    """The weights of one primitive with the new bones' share: (its attributes that change, the heaviest weight that had to give way). A point on a sheet's chains keeps its own eight."""
    p, j, w = array(at['POSITION']).astype(float), array(at['JOINTS_0']).astype(int), array(at['WEIGHTS_0']).astype(float)
    full = np.zeros((len(p), count))
    np.add.at(full, (np.arange(len(p))[:, None], j), w)
    was = full.copy()
    full[:, chest] += full[:, drawn].sum(1)
    full[:, drawn] = 0
    fourth = full.copy()
    fourth[:, lower] += fourth[:, chest]
    fourth[:, chest] = 0
    room = np.clip(1 - np.sort(fourth, axis=1)[:, -4] / CZWARTA, 0, 1)  # a point that needs four bones already keeps them
    for i, (base, _, c, reach, _) in enumerate(new):
        full[:, first + i] = udzial(p, c, reach) * room * was_of(full, base, first, new, i)
    for base in {b for b, *_ in new}:
        full[:, base] -= sum(full[:, first + i] for i, n in enumerate(new) if n[0] == base)
    full[full < MALO] = 0
    free = array(at['WEIGHTS_1']).astype(float).sum(1) < 1e-6 if 'WEIGHTS_1' in at else np.full(len(p), True)
    touched = free & (np.abs(full - was).max(1) > MALO)
    if not touched.any():
        return {}, 0.0
    lost = oddane(full, np.flatnonzero(touched), first, chest, lower)
    bones, heavy = j.copy(), w.copy()
    total = w[touched].sum(1, keepdims=True)
    bones[touched], heavy[touched] = basewear.four(full[touched])
    heavy[touched] *= total
    return {'JOINTS_0': accessor(bones.astype('<u2'), 'VEC4'), 'WEIGHTS_0': accessor(heavy.astype('<f4'), 'VEC4')}, lost


def oddane(full, rows, first, chest, lower):
    """Where a new bone is the fifth of a point: the two sides' become one there; then the two bones of the chest, which turn almost as one, become one there; else the lightest old bone gives way. The heaviest that did."""
    most = 0.0
    for i in rows:
        young = first + np.flatnonzero(full[i, first:] > 0)
        if len(young) > 1 and (full[i] > 0).sum() > 4:  # the two sides move nearly alike, and stand still alike
            k, near = young[np.argsort(full[i, young])[[0, -1]]]
            full[i, near] += full[i, k]
            full[i, k] = 0
        if (full[i] > 0).sum() > 4 and full[i, chest] > 0 and full[i, lower] > 0:
            k, near = (chest, lower) if full[i, chest] < full[i, lower] else (lower, chest)
            full[i, near] += full[i, k]
            full[i, k] = 0
        while (full[i] > 0).sum() > 4:
            old = np.flatnonzero(full[i, :first] > 0)
            k = old[np.argmin(full[i, old])]
            most = max(most, float(full[i, k]))
            full[i, k] = 0
    return most


def was_of(full, base, first, new, i):
    """The share of `base` still to be given: two layers on one bone never take more than it has."""
    taken = sum(full[:, first + k] for k in range(i) if new[k][0] == base)
    return full[:, base] - taken
