"""Fit of a model's silhouettes to the reference views (ADR-0132 pkt 5, E1): plain numpy, no Blender.

Masks are boolean arrays H x W, first row at the top of the image, one pixel `px_mm` millimetres of the view cube's
face. Per view: IoU (Jaccard index) in per cent and the symmetric chamfer distance of the contours in millimetres
(mean distance of each contour pixel to the nearest pixel of the other contour, both ways, averaged). Millimetres,
not pixels: a tolerance in pixels changes its meaning with the resolution (prototype 19.12).
"""
import numpy as np

ORDER = ('front', 'back', 'left', 'right', 'top', 'bottom')
THRESHOLD = {'iou_pct': 90.0, 'contour_mm': 10.0}  # ADR-0132 pkt 5: user's answer 3 and the recommended contour bound


def edges(m):
    """Inner contour: pixels of the mask with a 4-neighbour outside it (the image border counts as outside)."""
    p = np.pad(m, 1, constant_values=False)
    inner = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    return m & ~inner


def nearest(a, b, cells=1 << 21):
    """For each point of `a` (N x 2 ints) the distance in pixels to the nearest point of `b`; exact, brute force
    in blocks of about `cells` pairs (8 MB of int32 a block)."""
    out = np.empty(len(a), np.float64)
    a, b = a.astype(np.int32), b.astype(np.int32)
    step = max(1, cells // len(b))
    for i in range(0, len(a), step):
        dy = a[i:i + step, 0:1] - b[None, :, 0]
        dx = a[i:i + step, 1:2] - b[None, :, 1]
        out[i:i + step] = np.sqrt((dy * dy + dx * dx).min(axis=1))
    return out


def box_mm(m, px_mm):
    """[left, top, right, bottom] of the mask in millimetres of the frame, pixel edges; None for an empty mask."""
    rows, cols = np.nonzero(m.any(axis=1))[0], np.nonzero(m.any(axis=0))[0]
    if not len(rows):
        return None
    return [round(float(v) * px_mm, 2) for v in (cols[0], rows[0], cols[-1] + 1, rows[-1] + 1)]


def compare_view(ref, got, px_mm, threshold=THRESHOLD):
    inter, union = int((ref & got).sum()), int((ref | got).sum())
    er, eg = np.argwhere(edges(ref)), np.argwhere(edges(got))
    view = {'iou_pct': round(100.0 * inter / union, 2) if union else None,
            'contour_mm': None, 'contour_ref_mm': None, 'contour_model_mm': None, 'contour_max_mm': None,
            'ref_px': int(ref.sum()), 'model_px': int(got.sum()),
            'missing_px': int((ref & ~got).sum()), 'extra_px': int((got & ~ref).sum()),
            'ref_box_mm': box_mm(ref, px_mm), 'model_box_mm': box_mm(got, px_mm)}
    if len(er) and len(eg):
        ab, ba = nearest(er, eg) * px_mm, nearest(eg, er) * px_mm
        view['contour_ref_mm'] = round(float(ab.mean()), 2)    # reference contour -> model contour
        view['contour_model_mm'] = round(float(ba.mean()), 2)  # model contour -> reference contour
        view['contour_mm'] = round(float(ab.mean() + ba.mean()) / 2, 2)
        view['contour_max_mm'] = round(float(max(ab.max(), ba.max())), 2)
    view['pass'] = (view['iou_pct'] is not None and view['contour_mm'] is not None
                    and view['iou_pct'] >= threshold['iou_pct'] and view['contour_mm'] <= threshold['contour_mm'])
    return view


def compare(refs, gots, px_mm, threshold=THRESHOLD):
    views = {v: compare_view(refs[v], gots[v], px_mm, threshold) for v in ORDER}
    ious = [views[v]['iou_pct'] for v in ORDER]
    cons = [views[v]['contour_mm'] for v in ORDER]
    return {'threshold': dict(threshold), 'views': views, 'pass': all(views[v]['pass'] for v in ORDER),
            'min_iou_pct': min(ious) if None not in ious else None,
            'max_contour_mm': max(cons) if None not in cons else None}


BG, REF, MISSING, EXTRA, CONTOUR, FRAME = (255, 255, 255), (190, 190, 190), (220, 40, 40), (40, 110, 220), (20, 20, 20), (120, 120, 120)


def _pool(m, f):
    h, w = m.shape
    return m[:h - h % f, :w - w % f].reshape(h // f, f, w // f, f).any(axis=(1, 3)) if f > 1 else m


def panel(ref, got, f):
    """One panel of the sheet: reference grey, model's silhouette as a dark contour, missing red, extra blue."""
    layers = [(ref, REF), (ref & ~got, MISSING), (got & ~ref, EXTRA), (edges(got), CONTOUR)]
    p = np.empty(_pool(ref, f).shape + (3,), np.uint8)
    p[:] = BG
    for m, colour in layers:
        p[_pool(m, f)] = colour
    p[0, :], p[-1, :], p[:, 0], p[:, -1] = FRAME, FRAME, FRAME, FRAME
    return p


def sheet(refs, gots, panel_px=512):
    """Six panels in ORDER, three in a row (front back left / right top bottom), each panel_px wide at most."""
    f = max(1, refs[ORDER[0]].shape[0] // panel_px)
    ps = [panel(refs[v], gots[v], f) for v in ORDER]
    return np.concatenate([np.concatenate(ps[:3], axis=1), np.concatenate(ps[3:], axis=1)], axis=0)
