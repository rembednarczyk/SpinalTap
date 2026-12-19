"""Error of each view assigned to the model's parts (ADR-0132 pkt 5, E2): plain numpy, no Blender.

The model's parts are rendered with one colour each (`code`), so every pixel of the model's silhouette knows the
part in front. Labels then grow outwards one pixel a step (4-neighbours in a fixed order), until every pixel of the
reference and the model has the nearest part's label: each part owns a region of the union of both silhouettes.
Per part and per group of parts (hair, hands, clothes, shoes, body) and per view: IoU of the reference and the model
inside the region, pixels missing (reference without model) and extra (model outside the reference), and the same
as millimetres across the part's contour (pixels over the part's contour length), e.g. „upper_arm_L too wide by
about 3 mm in the front view”. Groups are the entry of the element stages K1-K7 (ADR-0132, user's decision 19.12).
"""
import numpy as np

from metrics import ORDER, edges

GROUPS = ('ciało', 'włosy', 'dłonie', 'ubranie', 'buty')
FINGERS = ('thumb', 'index', 'middle', 'ring', 'little')
GROW_STEPS = 256


def group_of(part, role):
    if role == 'hair':
        return 'włosy'
    if part == 'hand' or part.rstrip('123') in FINGERS:
        return 'dłonie'
    if role == 'shoes':
        return 'buty'
    if role in ('top', 'bottom', 'accessory'):
        return 'ubranie'
    return 'ciało'


def code(i):
    """sRGB bytes of the part with index `i` (< 256): 16 levels a channel, read back to the nearest level."""
    return ((i % 16) * 16 + 8, (i // 16) * 16 + 8, 128)


def decode(rgba):
    """Index of the part in each pixel (-1 where alpha < 128)."""
    r = np.clip(np.rint((rgba[:, :, 0].astype(np.int32) - 8) / 16), 0, 15).astype(np.int32)
    g = np.clip(np.rint((rgba[:, :, 1].astype(np.int32) - 8) / 16), 0, 15).astype(np.int32)
    return np.where(rgba[:, :, 3] >= 128, g * 16 + r, -1)


def grow(labels, target):
    """Labels spread into `target` pixels (bool) from their 4-neighbours, up, down, left, right first, until none is
    left or GROW_STEPS steps pass; returns the grown labels (-1 where nothing reached)."""
    lab = labels.copy()
    for _ in range(GROW_STEPS):
        todo = target & (lab < 0)
        if not todo.any():
            break
        p = np.pad(lab, 1, constant_values=-1)
        for nb in (p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]):
            take = todo & (lab < 0) & (nb >= 0)
            lab[take] = nb[take]
    return lab


def _score(ref, got, region, edge, px_mm):
    union = int(((ref | got) & region).sum())
    inter = int((ref & got & region).sum())
    miss, extra = int((ref & ~got & region).sum()), int((got & ~ref & region).sum())
    e = max(1, int((edge & region).sum()))
    return {'iou_pct': round(100.0 * inter / union, 2) if union else None, 'missing_px': miss, 'extra_px': extra,
            'missing_mm': round(miss / e * px_mm, 2), 'extra_mm': round(extra / e * px_mm, 2)}


def view(ref, got_rgba, names, px_mm):
    """Scores of one view: {'parts': {name: score}, 'groups': {group: score}} for parts and groups with a region."""
    labels = decode(got_rgba)
    got = labels >= 0
    lab = grow(labels, ref | got)
    edge = edges(got)
    parts = {}
    for i, (name, _) in enumerate(names):
        region = lab == i
        if region.any():
            parts[name] = _score(ref, got, region, edge, px_mm)
    groups = {}
    for g in GROUPS:
        idx = [i for i, (_, grp) in enumerate(names) if grp == g]
        region = np.isin(lab, idx)
        if region.any():
            groups[g] = _score(ref, got, region, edge, px_mm)
    lost = (ref | got) & (lab < 0)
    return {'parts': parts, 'groups': groups, 'unassigned_px': int(lost.sum())}


def hints(per_view, count=12, floor_mm=1.0):
    """The largest errors as sentences for the fit: part, view, too wide (extra) or too narrow (missing), mm."""
    rows = []
    for v in ORDER:
        for name, s in per_view[v]['parts'].items():
            for kind, word in (('extra', 'za szeroka'), ('missing', 'za wąska')):
                if s[kind + '_mm'] >= floor_mm:
                    rows.append((s[kind + '_px'], f'{name}: {word} w widoku {v}, ok. {s[kind + "_mm"]} mm '
                                                  f'({s[kind + "_px"]} px)'))
    rows.sort(key=lambda r: (-r[0], r[1]))
    return [r[1] for r in rows[:count]]
