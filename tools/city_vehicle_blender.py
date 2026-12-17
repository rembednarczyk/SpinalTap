"""A source car's close-up body down to its budget through Blender (`tools/blender/decimate.py`; the Porsche's, the
user's decision of 17.12: its close-up came out shredded), in place of meshoptimizer (`city_vehicle_simplify`) for a
look whose `hi` options ask it (`'blender': angle`).

The plan is `city_vehicle_simplify`'s: the paint whole, the other materials part by part on their shares of the
budget (`plan`), the grilles clustered by meshoptimizer (`simplifySloppy`, Blender has no clustering that keeps a
slot's rim). Blender collapses the paint and the parts, keeping the UV seams (its collapse does not slide a corner
across one), and gives every triangle, the grilles' too, the normals of its decimated surface, split over `angle`
degrees (`decimate.py`). The source's normals, carried through the collapses by meshoptimizer as attributes, were
over 60 degrees off their faces on a fifth of the paint's triangles and half the plastics' (17.12): the toon shader's
bands drew the patches as shreds. A part that comes out larger than it is (`FILLED`: a window frame's ring collapsed
across its window) goes to clustering as before, or out.

Deterministic: Blender's collapse has no randomness, run on one thread with the address space's layout fixed (`run`),
and Cycles' sampling has a fixed seed; the same source gives the same file (two runs at once, under load: one hash).

Usage: from city_vehicle_looks; needs `blender` on the PATH (or BLENDER), with numpy in its Python.
"""
import copy
import io
import os
import platform
import subprocess
import sys
import tempfile
import numpy as np
from PIL import Image, ImageFilter
from city_qem import qem_simplify_attributes
from city_vehicle_wheels import _pieces
from city_vehicle_simplify import FILLED, GRILLE_SHARE, SPECK, MIN_CLOSED, WEIGHTS, _area, by_part, grilles, plan

HERE = os.path.dirname(os.path.abspath(__file__))
# The occlusion's maps (texels a side), Cycles' samples a texel, the reach of its rays (m) and how far it darkens
# (1: black where nothing of the sky is seen).
AO_SIDE, AO_SAMPLES, AO_DISTANCE, AO_STRENGTH = 1024, 64, 0.5, 0.85
# How far round a headlight's lens (m) the lamp material's triangles count as lying on it (`_over_lenses`).
LENS_BOX = 0.005


def run(jobs, angle):
    """Blender's decimation of `jobs` [(P [T, 3, 3], UV [T, 3, 2], target)], one run: [(P, N, UV)] in turn. One thread
    and the addresses fixed (`setarch -R`): Blender's collapse breaks ties in an order that follows its allocations, so
    a batch decimated twice under load came out different in one part of some 200 (17.12)."""
    data = {'angle': np.float64(angle), 'count': np.int64(len(jobs))}
    for i, (P, UV, target) in enumerate(jobs):
        data[f'P{i}'], data[f'UV{i}'], data[f'target{i}'] = P.astype(np.float64), UV.astype(np.float64), np.int64(target)
    out = _blender('decimate.py', data, True)
    return [(out[f'P{i}'].astype(np.float64), out[f'N{i}'].astype(np.float64), out[f'UV{i}'].astype(np.float64)) for i in range(len(jobs))]


def _over_lenses(P, names, opts):
    """The lamp material's triangles lying on a headlight's lens (`lens`: its pieces left after `_source`), each corner
    in the lens's box `LENS_BOX` m round it: a dark glass a millimetre over the self-lit lens, which drew in shreds of
    the two (a ray from ahead hit the lens on 79 of 137 points of the left headlight, the glass on 58) before
    Blender's decimation laid the glass over all of it (137 of 137, 17.12)."""
    out = np.zeros(len(P), bool)
    if 'lens' not in opts:
        return out
    lamp = next(m for m, r in opts['roles'].items() if r == 'lamp')
    idx, cand = np.flatnonzero(names == opts['lens'][0]), np.flatnonzero(names == lamp)
    for g in _pieces(P[idx]):
        v = P[idx[g]].reshape(-1, 3)
        lo, hi = v.min(0) - LENS_BOX, v.max(0) + LENS_BOX
        out[cand[np.all((P[cand] > lo) & (P[cand] < hi), (1, 2))]] = True
    print(f'  {int(out.sum())} triangles of {lamp} on the lenses left out')
    return out


def simplified(P, N, UV, names, opts):
    """The close-up's body as `city_vehicle_simplify.simplified`, decimated by Blender: triangles, unit normals, UVs
    and material names. `N` (the source's normals) is not used: the normals are the decimated surface's."""
    angle = opts['blender']
    keep = ~_over_lenses(P, names, opts)
    P, N, UV, names = P[keep], N[keep], UV[keep], names[keep]
    left = set(names.tolist()) - set(opts['budget'])
    if left:
        raise SystemExit(f'no close-up budget for {sorted(left)}')
    jobs, tags = [], []
    for m, budget in opts['budget'].items():
        idx = np.flatnonzero(names == m)
        if not len(idx):
            continue
        paint = opts['roles'][m] == 'paint'
        grille = np.zeros(len(idx), bool)
        if not paint:
            grille[grilles(P[idx])] = True
        share = int(budget * GRILLE_SHARE) if grille.any() else 0
        rest = idx[~grille]
        if m in opts.get('meshopt', ()):
            # Shaped by meshoptimizer as before (`city_vehicle_simplify.by_part`), its normals by Blender.
            Q, B = by_part(P[rest], np.concatenate([N[rest], UV[rest]], -1), budget - share, opts.get('speck', SPECK), opts.get('layers', False), opts.get('min_closed', MIN_CLOSED))
            jobs.append((Q, B[..., 3:5], 0))
            tags.append((m, None))
        elif paint:
            jobs.append((P[rest], UV[rest], budget))
            tags.append((m, None))
        elif len(rest):
            for g, target, a in plan(P[rest], budget - share, opts.get('speck', SPECK), opts.get('layers', False), opts.get('min_closed', MIN_CLOSED)):
                jobs.append((P[rest][g], UV[rest][g], target if len(g) > target else 0))
                tags.append((m, a))
        if grille.any():
            sel = idx[grille]
            Q, B = qem_simplify_attributes(P[sel], np.concatenate([N[sel], UV[sel]], -1), share, WEIGHTS, 1.0, ('Permissive',), True)
            jobs.append((Q, B[..., 3:5], 0))
            tags.append((m, None))
    done = run(jobs, angle)
    # A part larger than it was (`FILLED`): clustered by meshoptimizer, then its normals by Blender, or left out.
    redo = []
    for k, ((Q, _, _), (m, a)) in enumerate(zip(done, tags)):
        if a is not None and _area(Q).sum() > FILLED * a:
            S, B = qem_simplify_attributes(jobs[k][0], np.concatenate([np.zeros_like(jobs[k][0]), jobs[k][1]], -1), jobs[k][2], WEIGHTS, 1.0, ('Permissive',), True)
            if _area(S).sum() <= FILLED * a:
                redo.append((k, (S, B[..., 3:5], 0)))
            else:
                print(f'    a part of {len(jobs[k][0])} triangles, {a:.4f} m2, left out: it covers its opening at {jobs[k][2]}')
                done[k] = None
    for (k, _), out in zip(redo, run([j for _, j in redo], angle) if redo else []):
        done[k] = out
    outP, outN, outUV, outM = [], [], [], []
    for out, (m, _) in zip(done, tags):
        if out is None:
            continue
        outP.append(out[0])
        outN.append(out[1])
        outUV.append(out[2])
        outM += [m] * len(out[0])
    for m in opts['budget']:
        print(f'  {m:22s} blender {sum(len(p) for p, (n, _) in zip(outP, [t for o, t in zip(done, tags) if o is not None]) if n == m):6d}')
    N, UV = np.concatenate(outN), np.concatenate(outUV)
    P = np.concatenate(outP)
    if opts.get('flat_cells'):
        UV = _shared_uvs(P, UV, opts['cells'])
    return P, N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9), UV, np.array(outM)


def _shared_uvs(P, UV, cells):
    """The corners of one place in one cell of the skin with one UV, their mean (`flat_cells`: a source without
    textures, its cells of one colour each): Blender interpolates the UVs as it collapses, and corners of one place with
    UVs a texel apart are vertices of their own (the Datsun's close-up: 18 588 vertices by place and UV, 15 372 by place
    and normal; its file over its bound, 17.12)."""
    c = UV.mean(1) * 1024
    cell = np.full(len(UV), -1)
    for k, ((x, y, w, h), *_) in enumerate(cells.values()):
        cell[(c[:, 0] >= x) & (c[:, 0] < x + w) & (c[:, 1] >= y) & (c[:, 1] < y + h)] = k
    keys = np.concatenate([np.round(P.reshape(-1, 3), 4) * 1e4, np.repeat(cell, 3)[:, None]], 1).astype(np.int64)
    _, ids = np.unique(keys, axis=0, return_inverse=True)
    ids = ids.reshape(-1)
    flat = UV.reshape(-1, 2)
    mean = np.zeros((ids.max() + 1, 2))
    np.add.at(mean, ids, flat)
    mean /= np.bincount(ids)[:, None]
    return mean[ids].reshape(UV.shape)


def _blender(script, data, fixed=False):
    """`script` of tools/blender/ run by Blender on the arrays `data`: the arrays it wrote. `fixed`: on one thread with
    the address space's layout fixed (`run`)."""
    with tempfile.TemporaryDirectory(prefix='blender-') as tmp:
        src, dst = os.path.join(tmp, 'in.npz'), os.path.join(tmp, 'out.npz')
        np.savez(src, **data)
        cmd = [os.environ.get('BLENDER', 'blender'), '-b', '--factory-startup', '--python-exit-code', '1']
        if fixed:
            cmd = ['setarch', platform.machine(), '-R'] + cmd + ['--threads', '1']
        done = subprocess.run(cmd + ['--python', os.path.join(HERE, 'blender', script), '--', src, dst], capture_output=True, text=True)
        if done.returncode != 0 or not os.path.exists(dst):
            sys.exit(done.stdout[-3000:] + done.stderr[-3000:])
        with np.load(dst) as out:
            return {k: out[k] for k in out.files}


def occluded(j, blob, P, uv, names, wheels, opts):
    """The source's json and blob with the base colour of the materials of `opts['hi']['ao']` ({baked material: the
    material whose texture it darkens}, the paint's the clear coat's) times their ambient occlusion, baked by Cycles in
    their UVs (`blender/bake_ao.py`, unique in the 930's paint and plastics: 0.2 and 2.9 % of their texels twice), with
    `P` the kept source triangles and `wheels()` the rebuilt wheels' as fitted to the body (built only with the option). The skin's cells (`_skin`)
    take them as they took the textures: the arches, the sills, the bumpers' undersides and the panels' gaps darker in
    the close-up (17.12), at no cost in the game (the same skin, its 2048 texels). Unchanged without the option."""
    ao = opts['hi'].get('ao')
    if not ao:
        return j, blob
    wheels = wheels()
    group = np.full(len(P), -1)
    for k, m in enumerate(ao):
        group[names == m] = k
    maps = _blender('bake_ao.py', {'P': np.concatenate([P, wheels]).astype(np.float32), 'UV': np.concatenate([uv, np.zeros(wheels.shape[:2] + (2,))]).astype(np.float32),
                                   'group': np.concatenate([group, np.full(len(wheels), -1)]), 'maps': len(ao), 'side': AO_SIDE, 'samples': AO_SAMPLES,
                                   'distance': AO_DISTANCE})
    j, blob = copy.deepcopy(j), bytearray(blob)
    mats = {m.get('name', ''): m for m in j['materials']}
    for k, target in enumerate(ao.values()):
        info = mats[target]['pbrMetallicRoughness']['baseColorTexture']
        view = j['bufferViews'][j['images'][j['textures'][info['index']]['source']]['bufferView']]
        at = view.get('byteOffset', 0)
        im = Image.open(io.BytesIO(bytes(blob[at: at + view['byteLength']])))
        rgba = np.asarray(im.convert('RGBA')).astype(np.float64)
        a = Image.fromarray((np.clip(maps[f'ao{k}'], 0, 1) * 255).round().astype(np.uint8), 'L').resize(im.size, Image.BILINEAR).filter(ImageFilter.GaussianBlur(im.size[0] / AO_SIDE))
        # The texture is sRGB: the occlusion's linear factor as such.
        rgba[..., :3] *= (1 - AO_STRENGTH * (1 - np.asarray(a, np.float64) / 255))[..., None] ** (1 / 2.2)
        buf = io.BytesIO()
        Image.fromarray(np.clip(rgba, 0, 255).round().astype(np.uint8), 'RGBA').save(buf, 'PNG')
        blob += b'\0' * (-len(blob) % 4)
        j['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(buf.getvalue())})
        blob += buf.getvalue()
        j['images'].append({'bufferView': len(j['bufferViews']) - 1, 'mimeType': 'image/png'})
        j['textures'].append({'source': len(j['images']) - 1})
        info['index'] = len(j['textures']) - 1
    return j, bytes(blob)


def darkened(colour, P, uv, sel, keep):
    """A skin in the source's own UVs (Tessen's: one texture for the whole car, its UVs unique but for 2.9 % of its
    texels) times the ambient occlusion of the triangles `sel` of `P` (the source as fitted, every triangle shading),
    baked by Cycles in their `uv` (`blender/bake_ao.py`): `colour` RGBA uint8, darkened where `keep` (its texels in
    the source's UVs, not its drawn cells nor its self-lit texels; 17.12)."""
    maps = _blender('bake_ao.py', {'P': P.astype(np.float32), 'UV': uv.astype(np.float32), 'group': np.where(sel, 0, -1), 'maps': 1,
                                   'side': AO_SIDE, 'samples': AO_SAMPLES, 'distance': AO_DISTANCE})
    n = colour.shape[0]
    a = Image.fromarray((np.clip(maps['ao0'], 0, 1) * 255).round().astype(np.uint8), 'L').resize((n, n), Image.BILINEAR).filter(ImageFilter.GaussianBlur(n / AO_SIDE))
    f = (1 - AO_STRENGTH * (1 - np.asarray(a, np.float64) / 255)) ** (1 / 2.2)
    out = colour.copy()
    out[..., :3] = np.where(keep[..., None], np.clip(colour[..., :3] * f[..., None], 0, 255).round(), colour[..., :3]).astype(np.uint8)
    return out
