"""A source car's close-up body down to its triangle budget (`city_vehicle_looks`, 4.12), per material, never in
the game: meshoptimizer's attribute-aware quadrics (positions, normals, the skin's UVs; Garland and Heckbert 1997,
Hoppe 1999) collapsing across the UV seams too (`Permissive`: the source's parts are cut in many UV islands).

- The paint (a few large panels): its budget over the whole material, as one mesh.
- The other materials (many parts: bumpers' bellows, lips, sills, window frames, lamps): the budget shared out over
  their connected parts by the square root of area times source triangles (a part's size and its detail: a ribbed
  bellows of 1468 triangles on 0.037 m² gets a quarter of the bumper's 2614 on 0.33 m², by area alone a ninth, a
  wedge of 4), each part simplified on its own to its share and at least `MIN_PART` triangles, so none collapses
  away (the coordinator's review of 4.12: over the whole material the plastics' 340 triangles went to the window
  frames, the bellows and the spoiler's lip vanished and the bumpers' ends showed torn); the parts smaller than a
  palm (`SPECK`, m²: clips, screws, the badges' frames) left out, on the panel they sit on.
- A look's `speck` (m², the Datsun's 12 x 12 cm: its grille's slats and frames' strips, its over-fenders' bolts) in
  place of `SPECK`, its `min_closed` in place of `MIN_CLOSED` (the Datsun's 17 closed chrome trims at 12 each took
  204 of its 200), and its `layers`: of the parts of one box (a lamp's lenses, one over the other) the largest kept.
- Grilles (`grilles`): vertex clustering (`simplifySloppy`, Rossignac and Borrel 1993) on a share of their material's
  budget, since collapse may not move a slot's rim off its line.

Usage: from city_vehicle_looks.
"""
import numpy as np
from city_qem import qem_simplify_attributes
from city_vehicle_wheels import _pieces

# Weights of the normals and the UVs in the simplification (meshoptimizer's attribute quadrics).
WEIGHTS = (0.02, 0.02, 0.02, 0.1, 0.1)
# A grille: a piece of at least this many triangles with border edges over this share of them, and the share of
# its material's budget the grilles get. Over a fifth: the engine lid's slots (0.22, 0.24), not the front spoiler's
# lip (0.15), which clustering tore into spikes.
GRILLE_TRIS, GRILLE_BORDER, GRILLE_SHARE = 2000, 0.2, 0.3
# The fewest triangles a part keeps (a closed one, a bumper's bellows: a block, not a spike), and the area under
# which a part is left out (m², 7 x 7 cm): of the 930's plastics 52 of 129 parts are over it, 96 % of their area.
MIN_PART, MIN_CLOSED = 4, 12
SPECK = 5e-3
# A simplified part's area over its own by this share: it covers an opening it had.
FILLED = 1.25
# Parts whose boxes agree to this (m) lie in layers (the Datsun's lamps: three lenses each, one over the other).
LAYER = 0.01


def _borders(P):
    """The border edges of P [T, 3, 3] (vertices welded by position): edges of one triangle only."""
    keys = {}
    ids = np.array([keys.setdefault(tuple(np.round(v, 5)), len(keys)) for v in P.reshape(-1, 3)]).reshape(-1, 3)
    e = np.sort(np.concatenate([ids[:, [0, 1]], ids[:, [1, 2]], ids[:, [2, 0]]]), 1)
    _, count = np.unique(e, axis=0, return_counts=True)
    return int((count == 1).sum())


def grilles(P):
    """Indices of the triangles of P [T, 3, 3] in grilles: pieces of over `GRILLE_TRIS` triangles whose border edges
    (each slot's rim) are over `GRILLE_BORDER` of their triangles."""
    out = []
    for g in _pieces(P):
        if len(g) >= GRILLE_TRIS and _borders(P[g]) > GRILLE_BORDER * len(g):
            out.append(g)
    return np.concatenate(out) if out else np.zeros(0, int)


def _area(P):
    return 0.5 * np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1)


def _layers(P, parts):
    """The parts lying over a larger one of the same box (`LAYER`, m): a lamp's lens over its inner lenses."""
    boxes, out = [], set()
    for i, g in enumerate(parts):
        v = P[g].reshape(-1, 3)
        box = np.concatenate([v.min(0), v.max(0)])
        if any(np.abs(box - b).max() < LAYER for b in boxes):
            out.add(i)
        else:
            boxes.append(box)
    return out


def plan(P, budget, speck=SPECK, layers=False, closed=MIN_CLOSED):
    """The parts of P [T, 3, 3] kept and their budgets (see the module's text), largest first: (triangles' indices,
    target, area) each; with `layers` a part lying over another of the same box left out (`_layers`)."""
    parts = sorted(_pieces(P), key=lambda g: -_area(P[g]).sum())
    areas = np.array([_area(P[g]).sum() for g in parts])
    under = _layers(P, parts) if layers else set()
    shares = np.sqrt(areas * np.array([len(g) for g in parts])) * (areas >= speck) * np.array([i not in under for i in range(len(parts))])
    total = max(float(shares.sum()), 1e-12)
    return [(g, max(closed if _borders(P[g]) < 0.02 * len(g) else MIN_PART, int(round(budget * share / total))), a)
            for g, a, share in zip(parts, areas, shares) if share > 0]


def by_part(P, A, budget, speck=SPECK, layers=False, closed=MIN_CLOSED):
    """P [T, 3, 3] with attributes A down to about `budget` triangles part by part (`plan`)."""
    outP, outA = [], []
    for g, target, a in plan(P, budget, speck, layers, closed):
        out = (P[g], A[g]) if len(g) <= target else _part(P[g], A[g], target, a)
        if out is None:
            print(f'    a part of {len(g)} triangles, {a:.4f} m2, left out: it covers its opening at {target}')
            continue
        outP.append(out[0])
        outA.append(out[1])
    # Every part under the speck (a material of the source's left-overs, a lamp's rim around its rebuilt disc).
    return (np.concatenate(outP), np.concatenate(outA)) if outP else (P[:0], A[:0])


def _part(P, A, target, area):
    """One part down to `target`: by quadrics, by clustering when they hold back (a part of many holes, a lamp's
    chrome ring, the rear window's louvres) or when the part comes out larger than it is (`FILLED`: a window
    frame's ring collapsed across its window, a slab over the pane); None when clustering covers it too."""
    Q, B = qem_simplify_attributes(P, A, target, WEIGHTS, 1.0, ('Permissive',), False)
    if len(Q) <= 2 * target and _area(Q).sum() <= FILLED * area:
        return Q, B
    Q, B = qem_simplify_attributes(P, A, target, WEIGHTS, 1.0, ('Permissive',), True)
    return (Q, B) if _area(Q).sum() <= FILLED * area else None


def simplified(P, N, UV, names, opts):
    """The close-up's body: each material down to its budget (`opts['budget']`), the paint whole, the others part
    by part, their grilles clustered. Triangles, unit normals, UVs and material names. With `opts['blender']` (the
    normals' split angle) decimated by Blender instead (`city_vehicle_blender`, 17.12)."""
    if opts.get('blender'):
        from city_vehicle_blender import simplified as by_blender
        return by_blender(P, N, UV, names, opts)
    A = np.concatenate([N, UV], -1)
    outP, outA, outM = [], [], []
    left = set(names.tolist()) - set(opts['budget'])
    if left:
        raise SystemExit(f'no close-up budget for {sorted(left)}')
    for m, budget in opts['budget'].items():
        idx = np.flatnonzero(names == m)
        if not len(idx):
            continue
        paint = opts['roles'][m] == 'paint'
        grille = np.zeros(len(idx), bool)
        if not paint:
            grille[grilles(P[idx])] = True
        share = int(budget * GRILLE_SHARE) if grille.any() else 0
        for sel, target, kind in ((idx[~grille], budget - share, 'whole' if paint else 'parts'), (idx[grille], share, 'grille')):
            if not len(sel):
                continue
            if kind == 'parts':
                Q, B = by_part(P[sel], A[sel], target, opts.get('speck', SPECK), opts.get('layers', False), opts.get('min_closed', MIN_CLOSED))
            else:
                Q, B = qem_simplify_attributes(P[sel], A[sel], target, WEIGHTS, 1.0, ('Permissive',), kind == 'grille')
            print(f'  {m:22s} {kind:6s} {len(sel):6d} -> {len(Q):5d} (budget {target})')
            outP.append(Q)
            outA.append(B)
            outM += [m] * len(Q)
    A = np.concatenate(outA)
    n = A[..., :3] / np.maximum(np.linalg.norm(A[..., :3], axis=-1, keepdims=True), 1e-9)
    return np.concatenate(outP), n, A[..., 3:5], np.array(outM)
