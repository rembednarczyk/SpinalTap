"""Fewer triangles where the old cloth and skin had more than the picture shows (ADR-0132 E8s): the limit of a figure is 20 000."""
import os
import sys

import numpy as np
from scipy.spatial import cKDTree

import legs
from model import HERE, normals

sys.path.append(os.path.join(HERE, '..', '..', '..'))
LIMITS = {'Tops_01': 3150, 'Bottoms_01': 1700, 'Body_00_SKIN': 2350, 'Accessory_01': 950, 'EyeIris': 120}
WEIGHTS = (.35, .35, .35, 1.2, 1.2)  # normals and places in the picture, against metres made as large as the figure is tall


SEAMED = {'Tops_01': (.35, .35, .35, 4., 4.)}  # painted lines cross its picture's seams


WHOLE = 'Tops_01',  # no triangle crosses a seam of its picture


def lighter(figure):
    from city_qem import qem_simplify_attributes
    for key, target in LIMITS.items():
        part = figure.part(key)
        a = np.concatenate([part.n, part.uv], 1)
        p, a = qem_simplify_attributes(part.p[part.t], a[part.t], target, SEAMED.get(key, WEIGHTS), .04, () if key in WHOLE else ('Permissive',))
        rows, own = np.unique(np.concatenate([p, a], 2).reshape(-1, 8).round(6), axis=0, return_inverse=True)
        far, near = cKDTree(part.p).query(rows[:, :3])
        j, w = legs.lent(part, rows[:, :3], 3) if not part.targets else (part.j[near], part.w[near])
        part.targets = [d[near] for d in part.targets]
        part.p, part.uv, part.j, part.w, part.t = rows[:, :3], rows[:, 6:], j, w, own.reshape(-1, 3)
        part.n = normals(part.p, part.t) if not part.targets else rows[:, 3:6]
