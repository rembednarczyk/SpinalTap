"""A character from parts (ADR-0132 pkt 6 and 11, E2): template, style and card resolved into meshes, no Blender.

    template (`templates/<id>.json`, measured from a VRoid model by `measure.py`): joints and part profiles;
    style (`styles/<id>.json`): proportions (length and girth of each group, within 15 % of the template), the
        style's parts, their variants and the palette of roles;
    card (`chars/<id>/character.json`): template, scale, default style, seed and per part corrections from the fit
        (`grow_mm` on the radii, `shift_mm`, `role`).

`build(card, style)` returns the parts in the order of `parts.json`, each as a dict with the object's name (the bone,
or `bone.part` for a further part on the same bone), bone, role, style, vertices (metres, the cube's axes) and faces.
The only source of variation is `variant(seed, part)` (FNV-1a), so the same inputs give the same lists.
"""
import json
import math
import os

import numpy as np

import dress
import geometry

HERE = os.path.dirname(os.path.abspath(__file__))
MIN_RADIUS = 0.0005  # no two ring points in one place: degenerate faces crashed Cycles' Embree now and then
LIMIT = 0.15  # a style moves a proportion by at most 15 % (ADR-0132 pkt 11)
SIDES = {'C': ('C',), 'LR': ('L', 'R'), 'L': ('L',), 'R': ('R',)}


def _json(*path):
    with open(os.path.join(HERE, *path), encoding='utf-8') as fh:
        return json.load(fh)


def load_parts():
    return _json('parts.json')['parts']


def load_template(ident):
    return _json('templates', ident + '.json')


def load_style(ident):
    return _json('styles', ident + '.json')


def bone_name(pattern, side):
    return pattern.replace('{S}', 'R' if side == 'R' else 'L')


def variant(seed, part, n):
    """Index of a variant in [0, n): FNV-1a of the seed and the part's id."""
    h = 2166136261
    for b in f'{seed}/{part}'.encode():
        h = ((h ^ b) * 16777619) & 0xFFFFFFFF
    return h % n


class Profile:
    """A measured part after proportions: origin, axis, frame, stations, centres and radii (metres)."""

    def __init__(self, o, d, u, s, c, r):
        self.o, self.d, self.u = np.asarray(o, float), np.asarray(d, float), np.asarray(u, float)
        self.v = np.cross(self.d, self.u)
        self.s, self.c, self.r = np.asarray(s, float), np.asarray(c, float), np.asarray(r, float)

    def ring(self, t):
        """Centre and radii at the fraction `t` of the stations' span, linear between stations."""
        s = self.s[0] + t * (self.s[-1] - self.s[0])
        i = int(np.clip(np.searchsorted(self.s, s) - 1, 0, len(self.s) - 2))
        w = float(np.clip((s - self.s[i]) / (self.s[i + 1] - self.s[i]), 0.0, 1.0))
        return s, self.c[i] * (1 - w) + self.c[i + 1] * w, self.r[i] * (1 - w) + self.r[i + 1] * w

    def radius(self, r, angle):
        """Radius of the ring `r` at an angle in radians, linear between the measured angles."""
        n = len(r)
        x = (angle % (2 * math.pi)) / (2 * math.pi) * n
        i = int(math.floor(x)) % n
        w = x - math.floor(x)
        return r[i] * (1 - w) + r[(i + 1) % n] * w

    def point(self, s, c, radius, angle):
        return (self.o + s * self.d + (c[0] + radius * math.cos(angle)) * self.u
                + (c[1] + radius * math.sin(angle)) * self.v)

    def surface_at(self, height, angle):
        """The surface's point and outward direction at `height` metres along the axis from the origin."""
        t = (height - self.s[0]) / (self.s[-1] - self.s[0])
        s, c, r = self.ring(float(np.clip(t, 0.0, 1.0)))
        out = math.cos(angle) * self.u + math.sin(angle) * self.v
        return self.point(s, c, self.radius(r, angle), angle), out, c

    def angle_to(self, s, c, p):
        rel = np.asarray(p, float) - (self.o + s * self.d + c[0] * self.u + c[1] * self.v)
        return math.atan2(float(rel @ self.v), float(rel @ self.u))


def bone_groups(parts, template):
    """Proportion group of each bone: its part's group, else its parent's."""
    own = {}
    for p in parts:
        if p['kind'] == 'loft':
            for side in SIDES[p['side']]:
                own.setdefault(bone_name(p['bone'], side), p['group'])
    parents = template['parents']

    def group(b):
        while b is not None and b not in own:
            b = parents.get(b)
        return own.get(b, 'torso')
    return {b: group(b) for b in template['joints']}


def factors(style):
    prop = (style or {}).get('proportions', {})
    for g, f in prop.items():
        for k, x in f.items():
            if abs(x - 1.0) > LIMIT + 1e-9:
                raise ValueError(f'styl {style["id"]}: {g}.{k} = {x}, poza granicą ±15 %')
    return lambda g, k: prop.get(g, {}).get(k, 1.0)


def scaled_joints(template, groups, f):
    """Joints after the style's proportions: each bone's offset from its parent by its parent's group length (the
    roots of the limbs by the torso's girth), then the whole body up or down to keep the feet on the floor."""
    tj = {k: np.array(v) / 1000.0 for k, v in template['joints'].items()}
    parents = template['parents']
    out = {}

    def place(b):
        if b in out:
            return out[b]
        p = parents.get(b)
        if p is None or p not in tj:
            out[b] = tj[b].copy()
            return out[b]
        root = b.endswith(('_Shoulder', '_UpperLeg'))
        k = f('torso', 'girth') if root else f(groups[p], 'length')
        out[b] = place(p) + (tj[b] - tj[p]) * k
        return out[b]
    for b in sorted(tj):
        place(b)
    foot = 'J_Bip_L_Foot'
    dz = tj[foot][2] * f('foot', 'length') - out[foot][2]
    for b in out:
        out[b] = out[b] + np.array([0.0, 0.0, dz])
    return out, tj


def profile_of(spec, template, joints, tj, f, fix):
    t = template['parts'][spec['id']]
    bone = bone_name(spec['bone'], 'L')
    o = joints[bone] + (np.array(t['o']) / 1000.0 - tj[bone]) * f(spec['group'], 'length')
    o = o + np.array(fix.get('shift_mm', (0, 0, 0)), float) / 1000.0
    length, girth = f(spec['group'], 'length'), f(spec['group'], 'girth')
    grow = fix.get('grow_mm', 0.0) / 1000.0
    r = np.array(t['r']) / 1000.0
    keep = r.max(axis=1) > 0  # a station with no section would pinch the part to a point
    r = np.maximum(r[keep] * girth + grow, MIN_RADIUS)
    s, c = np.array(t['s'])[keep] / 1000.0 * length, np.array(t['c'])[keep] / 1000.0 * girth
    return Profile(o, t['d'], t['u'], s, c, r)


def active(parts, style, card, template):
    """Parts of the build: the common ones the template measures (or that need no measure), the style's own parts,
    the optional parts the card enables."""
    enabled = set(card.get('enable', ()))
    sid = style['id'] if style else None
    out = []
    for p in parts:
        if p['style'] != 'common' and (p['style'] != sid or p['id'] not in style['parts']):
            continue
        if p.get('optional') and p['id'] not in enabled:
            continue
        if p['kind'] == 'loft' and p['id'] not in template['parts']:
            continue
        out.append(p)
    return out


def object_name(spec, side, first):
    bone = bone_name(spec['bone'], side)
    if first:
        return bone
    sided = spec['side'] in ('LR', 'L', 'R') and '{S}' not in spec['bone']  # a pair on a centre bone (ears)
    return f"{bone}.{spec['id']}" + (f'_{side}' if sided else '')


def build(card, style=None):
    """The parts of a character card (a dict) in a style (an id, None for the bare template)."""
    parts = load_parts()
    template = load_template(card['template'])
    st = load_style(style) if style else None
    f = factors(st)
    groups = bone_groups(parts, template)
    joints, tj = scaled_joints(template, groups, f)
    fixes = card.get('parts', {})
    profs = {p['id']: profile_of(p, template, joints, tj, f, fixes.get(p['id'], {}))
             for p in parts if p['kind'] == 'loft' and p['id'] in template['parts']}
    variants = (st or {}).get('variants', {})
    seed = card.get('seed', card.get('id', ''))
    named, out = set(), []
    for p in active(parts, st, card, template):
        spec = dict(p)
        if p['id'] in variants:
            spec.update(variants[p['id']][variant(seed, p['id'], len(variants[p['id']]))])
        fix = fixes.get(p['id'], {})
        role = fix.get('role') or template['parts'].get(p['id'], {}).get('role') or p['role']
        verts, faces = dress.shape(spec, profs, joints, f)
        for side in SIDES[p['side']]:
            v, fc = (geometry.mirror_x(verts, faces) if side == 'R' else (verts, faces))
            if p['kind'] != 'loft' and p['side'] == 'C' and fix.get('shift_mm'):
                v = v + np.array(fix['shift_mm'], float) / 1000.0
            bone = bone_name(p['bone'], side)
            name = object_name(p, side, bone not in named)
            named.add(bone)
            out.append({'id': p['id'], 'side': side, 'name': name, 'bone': bone, 'role': role, 'style': p['style'],
                        'verts': geometry.quantise(np.asarray(v) * card.get('scale', 1.0)), 'faces': fc})
    return out
