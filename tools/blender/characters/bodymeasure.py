"""The tape round a finished file (ADR-0132 E3c): the card's numbers read back from the mesh.

    python3 -I tools/blender/characters/bodymeasure.py --card chars/<id>/karta.json FILE.vrm     (table: card, mesh, difference)
    python3 -I tools/blender/characters/bodymeasure.py --szablony                                 (the rows of `karta.SZABLONY`)

A girth is the tape's: the convex outline of the skin where the level's plane cuts it. The levels are the card's (shares of
the way between joints, `bodywarp.LEVELS`); under a stoop the plane tilts with the back. Exit 1 when a number is off by more than 1 cm.
"""
import argparse
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import karta  # noqa: E402
from bodywarp import ACROMION, UNKNOWNS, Pole, Uklad  # noqa: E402
from glb import Glb  # noqa: E402

MODELS = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'packages', 'app', 'public', 'models'))
BODY = 1  # the body's mesh and skin, in the templates and in the generator's heads
ARM = ('Arm', 'Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little')
OFF_CM = 1.0


class Cialo:
    """The arrays of a file's body: joints by name, the skin's points, triangles and their share of the arms."""

    def __init__(self, glb):
        self.glb = glb
        s = glb.json['skins'][BODY]
        self.names = [glb.json['nodes'][j]['name'] for j in s['joints']]
        self.joints = {n: -m[12:15].astype(float) for n, m in zip(self.names, glb.array(s['inverseBindMatrices']))}
        arms = {side: [i for i, n in enumerate(self.names) if f'_{side}_' in n and any(a in n for a in ARM)] for side in 'LR'}
        self.parts, self.share = [], {}
        for number, mesh in enumerate(glb.json['meshes']):
            for prim in mesh['primitives']:
                self.parts.append((glb.json['materials'][prim['material']]['name'], prim['attributes'], glb.array(prim['indices']).reshape(-1, 3).astype(int), number))
        self.points, self.t = None, None
        for name, at, t, number in self.parts:
            if 'SKIN' not in name or number != BODY:
                continue
            if self.points is None:
                self.at = at
                self.points = glb.array(at['POSITION']).astype(float)
                j, w = glb.array(at['JOINTS_0']), glb.array(at['WEIGHTS_0'])
                self.share = {side: (np.isin(j, own) * w).sum(1) for side, own in arms.items()}
            assert at == self.at, 'the skin of the body lies in one buffer'
            self.t = t if self.t is None else np.concatenate([self.t, t])
        both = (self.share['L'] + self.share['R'])[self.t].mean(1)
        self.sides = {'': both < .5, 'L': self.share['L'][self.t].mean(1) > .5}

    def crown(self):
        """The top of the skin of the head, the hair apart."""
        return max(self.glb.array(at['POSITION'])[np.unique(t), 1].max() for name, at, t, _ in self.parts if 'SKIN' in name)


def cut(p, t, at, normal):
    """The points where the plane cuts the triangles' edges."""
    d = (p - at) @ normal
    ends = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    a, b = d[ends[:, 0]], d[ends[:, 1]]
    over = (a < 0) != (b < 0)
    k = (a[over] / (a[over] - b[over]))[:, None]
    return p[ends[over, 0]] * (1 - k) + p[ends[over, 1]] * k


def tape(flat):
    """The length of the convex outline of points in a plane (Andrew's chain)."""
    pts = sorted(map(tuple, np.unique(flat.round(7), axis=0)))
    if len(pts) < 3:
        return 0.0
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    hull = []
    for run in (pts, pts[::-1]):
        chain = []
        for q in run:
            while len(chain) > 1 and cross(chain[-2], chain[-1], q) <= 0:
                chain.pop()
            chain.append(q)
        hull += chain[:-1]
    return float(np.linalg.norm(np.diff(np.array(hull + hull[:1]), axis=0), axis=1).sum())


def planes(pole):
    """{level: (point, normal)} in the finished body, the trunk's ones tilted with the back."""
    out = {}
    for name, y in pole.y.items():
        high = float(pole.high(y))
        turn = float(pole.lean(high)) if pole.stoop else 0.0
        up, ahead = pole.back(high) if pole.stoop else (0.0, 0.0)
        out[name] = np.array([0, high + up, pole.at['Chest'][2] + ahead]), np.array([0, np.cos(turn), -np.sin(turn)])
    return out


def sections(body, p, pole, arm_x):
    """Girths and depths in cm of the points `p` in the body's topology."""
    out, trunk = {}, body.t[body.sides['']]
    for name, (at, normal) in planes(pole).items():
        own = trunk
        if name == 'udo':
            own = trunk[p[trunk][:, :, 0].max(1) < 0]
        if name == 'szyja':
            own = trunk[np.abs(p[trunk][:, :, 0]).max(1) < .12]
        q = cut(p, own, at, normal)
        depth = q @ np.array([0, normal[2], -normal[1]])
        if name in karta.GLEBOKOSCI:
            out[name] = float(np.ptp(depth)) * 100
        else:
            out[name] = tape(np.column_stack([q[:, 0], depth])) * 100
    out['ramie'] = tape(cut(p, body.t[body.sides['L']], np.array([-arm_x, 0, 0]), np.array([1.0, 0, 0]))[:, 1:]) * 100
    return out


def lengths(joints, crown):
    return {'wzrost': float(crown) * 100, 'nogi': joints['J_Bip_L_UpperLeg'][1] * 100,
            'barki': (joints['J_Bip_R_UpperArm'][0] - joints['J_Bip_L_UpperArm'][0] + 2 * ACROMION) * 100}


def gait(joints):
    """The span of the shoulders' joints to the hips', by which the engine picks a walk."""
    return float(np.linalg.norm(joints['J_Bip_R_UpperArm'] - joints['J_Bip_L_UpperArm']) / np.linalg.norm(joints['J_Bip_R_UpperLeg'] - joints['J_Bip_L_UpperLeg']))


def levels_of(body, uklad):
    """{level: (half width, front, back)} of the template's trunk."""
    out = {}
    for name in ('biust', 'brzuch', 'biodra', 'posladki'):
        q = cut(body.points, body.t[body.sides['']], np.array([0, uklad.y[name], 0]), np.array([0, 1.0, 0]))
        out[name] = float(np.abs(q[:, 0]).max()), float(q[:, 2].min()), float(q[:, 2].max())
    return out


def still(uklad, plain):
    """The field that moves nothing."""
    return Pole(uklad, plain, plain, dict(UNKNOWNS), {k: (.1, -.1, .1) for k in ('biust', 'brzuch', 'biodra', 'posladki')})


NOTHING = {'wzrost': 170, 'nogi': 85, 'barki': 40, 'klatka': 70, 'biust': 75, 'rece': 0, 'pochylenie': 0, 'umiesnienie': karta.MIESNIE}


def measure(path, cialo):
    """{number: cm} read from a file, at the levels of the card's body."""
    body, base = Cialo(Glb(path)), Cialo(Glb(os.path.join(MODELS, cialo['szablon'])))
    uklad, plain = Uklad(base.joints), karta.szablon(cialo)
    pole = Pole(uklad, plain, karta.wymiary(cialo), dict(UNKNOWNS), levels_of(base, uklad))
    at = {k: abs(body.joints[f'J_Bip_L_{k}'][0]) for k in ('UpperArm', 'LowerArm')}
    return {**lengths(body.joints, body.crown()), **sections(body, body.points, pole, (at['UpperArm'] + at['LowerArm']) / 2)}


def table(path, cialo):
    """[(number, the card's, the mesh's)] in cm."""
    want, got = karta.wymiary(cialo), measure(path, cialo)
    return [(k, want[k], got[k]) for k in karta.WYMIARY if k in got]


def main(argv):
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('--card')
    args.add_argument('--szablony', action='store_true')
    args.add_argument('file', nargs='?')
    a = args.parse_args(argv)
    if a.szablony:
        for name in karta.SZABLONY:
            body = Cialo(Glb(os.path.join(MODELS, name)))
            uklad = Uklad(body.joints)
            got = {**lengths(body.joints, body.crown()), **sections(body, body.points, still(uklad, NOTHING), uklad.ramie)}
            print(f"    '{name}': {{" + ', '.join(f"'{k}': {round(got[k], 2)}" for k in karta.WYMIARY if k in got) + '},')
        return 0
    rows = table(a.file, karta.wczytaj(a.card)['cialo'])
    print('wymiar      karta  siatka  różnica (cm)')
    for k, want, got in rows:
        print(f'{k:10} {want:6.1f}  {got:6.1f}  {got - want:+.2f}')
    return 1 if any(abs(g - w) > OFF_CM for _, w, g in rows) else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
