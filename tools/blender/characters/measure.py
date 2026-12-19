"""Proportion template of a VRoid model (ADR-0132 pkt 11, E2): joints and measured profiles of the parts.

    blender -b --factory-startup --python measure.py -- MODEL.vrm OUT.json ID
    (python3 -I tools/blender/characters/template.py runs it for `vroid-m` and `vroid-f`)

The model is turned to the cube's axes (z up, front -y, left +x; `cube.py`), at the file's scale. Each triangle goes
to the part of the bone with the largest summed weight of its corners (a bone without a part to its parent's part;
hair to `hair` by its material). Each measured part of `parts.json` gets the sections of its triangles across its
axis (`sections.py`); a left and right pair is averaged into the left side (the right one mirrored), so the template
is symmetric. Numbers in millimetres with one decimal: the same file gives the same template.
"""
import json
import os
import re
import sys
import tempfile

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import body  # noqa: E402
import geometry  # noqa: E402
import sections  # noqa: E402

ROLES = [(r'HAIR', 'hair'), (r'Tops', 'top'), (r'Bottoms', 'bottom'), (r'Shoes', 'shoes'), (r'Accessory', 'accessory'),
         (r'Brow', 'brow'), (r'_EYE$', 'eye'), (r'SKIN', 'skin')]
CLOTH = ('top', 'bottom', 'shoes')


def role_of(material):
    return next((role for pat, role in ROLES if re.search(pat, material)), 'face')


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    tmp = tempfile.mkdtemp(prefix='measure-')
    link = os.path.join(tmp, 'model.glb')
    os.symlink(os.path.abspath(path), link)
    bpy.ops.import_scene.gltf(filepath=link)
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    joints = {b.name: np.array(arm.matrix_world @ b.head_local) for b in arm.data.bones}
    parents = {b.name: b.parent.name if b.parent else None for b in arm.data.bones}
    turn = joints['J_Bip_L_ToeBase'][1] > joints['J_Bip_L_Foot'][1]  # faces +y: turn by 180 degrees about z
    flip = np.array([-1.0, -1.0, 1.0]) if turn else np.ones(3)
    joints = {k: v * flip for k, v in joints.items()}
    tris, bones, roles = [], [], []
    for ob in sorted((o for o in bpy.data.objects if o.type == 'MESH' and o.vertex_groups), key=lambda o: o.name):
        me = ob.data
        me.calc_loop_triangles()
        co = np.array([tuple(ob.matrix_world @ v.co) for v in me.vertices]) * flip
        names = [g.name for g in ob.vertex_groups]
        weights = [{names[g.group]: g.weight for g in v.groups} for v in me.vertices]
        for lt in me.loop_triangles:
            w = {}
            for vi in lt.vertices:
                for name, x in weights[vi].items():
                    w[name] = w.get(name, 0.0) + x
            tris.append(co[list(lt.vertices)])
            bones.append(max(sorted(w), key=lambda k: w[k]) if w else 'J_Bip_C_Hips')
            roles.append(role_of(me.materials[lt.material_index].name))
    return joints, parents, np.array(tris), bones, roles


def part_of_bone(bone, parents, owner):
    while bone is not None and bone not in owner:
        bone = parents.get(bone)
    return owner.get(bone, 'hips')


def axis_of(spec, joints, side):
    o = joints[body.bone_name(spec['bone'], side)]
    if spec['axis'] == 'up':
        d = np.array([0.0, 0.0, 1.0])
    elif spec['axis'] == 'front':
        d = np.array([0.0, -1.0, 0.0])
    else:
        d = joints[body.bone_name(spec['to'], side)] - o
        d = d / np.linalg.norm(d)
    return o, d, geometry.frame(d)


def measure_part(spec, side_tris, joints):
    """Profile of one part from its triangles on each side (the right ones mirrored onto the left's frame)."""
    o, d, u = axis_of(spec, joints, 'L' if spec['side'] == 'LR' else 'C')
    locs = [sections.local(t.reshape(-1, 3), o, d, u).reshape(-1, 3, 3) for t in side_tris if len(t)]
    lo = min(float(t[:, :, 0].min()) for t in locs)
    hi = max(float(t[:, :, 0].max()) for t in locs)
    st = sections.stations(lo, hi, spec['step_mm'] / 1000.0)
    profs = [sections.profile(t, st, spec['seg']) for t in locs]
    c = np.mean([p[0] for p in profs], axis=0)
    r = np.mean([p[1] for p in profs], axis=0)
    if len(profs) == 2:  # one side may miss a ray the other has
        r = np.where(profs[0][1] == 0, profs[1][1], np.where(profs[1][1] == 0, profs[0][1], r))
    mm = lambda a: (np.round(np.asarray(a) * 1000.0, 1) + 0.0).tolist()  # noqa: E731 (+ 0.0: no -0.0)
    return {'o': mm(o), 'd': np.round(d, 6).tolist(), 'u': np.round(u, 6).tolist(), 's': mm(st), 'c': mm(c), 'r': mm(r)}


def dominant_role(spec, roles):
    count = {}
    for role in roles:
        count[role] = count.get(role, 0) + 1
    cloth = sum(count.get(k, 0) for k in CLOTH)
    if cloth >= 0.25 * max(1, sum(count.values())):
        return max(CLOTH, key=lambda k: count.get(k, 0))
    return spec['role'] if not count else max(sorted(count), key=lambda k: count[k] + (k == spec['role']))


def dumps(tmpl):
    """One joint or part a line, so a new measure shows in a diff part by part."""
    one = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))  # noqa: E731
    lines = ['{']
    for key in ('id', 'source', 'units', 'frame', 'height_mm'):
        lines.append(f' {one(key)}: {one(tmpl[key])},')
    for key in ('joints', 'parents', 'parts'):
        items = [f'  {one(k)}: {one(v)}' for k, v in tmpl[key].items()]
        lines.append(f' {one(key)}: {{\n' + ',\n'.join(items) + '\n }' + (',' if key != 'parts' else ''))
    return '\n'.join(lines) + '\n}\n'


def main():
    model, out, ident = sys.argv[sys.argv.index('--') + 1:][:3]
    parts = body.load_parts()
    joints, parents, tris, bones, roles = load(model)
    mirror = np.array([-1.0, 1.0, 1.0])
    owner = {}
    for spec in parts:
        if spec['kind'] == 'loft' and spec['id'] != 'hair':
            for side in (('L', 'R') if spec['side'] == 'LR' else ('C',)):
                owner[body.bone_name(spec['bone'], side)] = (spec['id'], side)
    keys = [('hair', 'C') if role == 'hair' else part_of_bone(b, parents, owner) for b, role in zip(bones, roles)]
    tmpl = {'id': ident, 'source': os.path.basename(model), 'units': 'mm', 'frame': 'z up, front -y, left +x',
            'joints': {}, 'parents': {}, 'parts': {}}
    for name in sorted(joints):
        if '_R_' not in name:
            j = joints[name]
            twin = joints.get(name.replace('_L_', '_R_'))
            if twin is not None and '_L_' in name:
                j = (j + twin * mirror) / 2
            elif '_C_' in name or name == 'Root':
                j = j * np.array([0.0, 1.0, 1.0])
            tmpl['joints'][name] = (np.round(j * 1000.0, 1) + 0.0).tolist()
            tmpl['parents'][name] = parents[name]
    sym = dict(joints, **{k: np.array(v) / 1000.0 for k, v in tmpl['joints'].items()})
    keyed = np.array([f'{k[0]}|{k[1]}' for k in keys])
    for spec in parts:
        if spec['kind'] != 'loft':
            continue
        sides = ('L', 'R') if spec['side'] == 'LR' else ('C',)
        side_tris = []
        for side in sides:
            t = tris[keyed == f"{spec['id']}|{side}"]
            side_tris.append(t * mirror if side == 'R' else t)
        if not any(len(t) for t in side_tris):
            continue
        sel = np.isin(keyed, [f"{spec['id']}|{s}" for s in sides])
        prof = measure_part(spec, side_tris, sym)
        prof['role'] = dominant_role(spec, [r for r, s in zip(roles, sel) if s])
        prof['tris'] = int(sel.sum())
        tmpl['parts'][spec['id']] = prof
    tmpl['height_mm'] = round(float(tris[:, :, 2].max()) * 1000.0, 1)
    with open(out, 'w', encoding='utf-8') as fh:
        fh.write(dumps(tmpl))
    print('TEMPLATE', ident, len(tmpl['parts']), 'parts', tmpl['height_mm'], 'mm')


main()
