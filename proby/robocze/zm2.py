F='/home/user/SpinalTap/.claude/worktrees/ubranie-do-ciala/tools/blender/characters/seki/closer.py';t=open(F).read()
def r(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:70]);t=t.replace(a,b)
i=t.index("# Place along the arm from the middle");j=t.index("STEP = .01")
t=t[:i]+'''# Place along the arm from the middle: the room under, over, before and behind it, from the shoulder on; the shoulder's plate is on one side and stands higher.
ARM_ROOM = {.15: (12, 8, 10, 11), .20: (11, 8, 10, 11), .27: (11, 9, 10, 11), .33: (13, 11, 12, 12), .40: (13, 11, 12, 12), .52: (14, 13, 12, 12)}
PLATE = {.10: 2, .14: 6, .18: 6, .22: 0}
'''+t[j:]
r("JACKET_ROOM = {.93: (10, 10, 9), .98: (12, 11, 8.5), 1.04: (8, 11, 6.5), 1.10: (5.5, 10, 6), 1.16: (8, 7, 7), 1.20: (10, 8, 8)}","JACKET_ROOM = {.93: (10, 10, 9), .98: (12, 11, 8.5), 1.04: (8, 11, 6.5), 1.10: (5.5, 10, 6), 1.16: (8, 7, 7), 1.20: (40, 7, 7), 1.25: (40, 12, 7)}")
r("CHEST = 1.14, 1.23   # over it the shoulders, the collar and the lapels stay","CHEST = 1.17, 1.25   # over it the collar and the lapels stay\nSHOULDER = .075, .115   # from here out the shoulder's top comes down, its seam is a sleeve from\nARMPIT = .140, .170")
r("    def __init__(self, trousers, jacket, axis, arm):\n        self.arm = arm\n","    def __init__(self, trousers, jacket, body):\n")
r("(jacket, (.95, 1.20), JACKET_ROOM)","(jacket, (.95, 1.25), JACKET_ROOM)")
r("        self.high = np.arange(.79, 1.201, STEP)\n","")
i=t.index("    def _trunk(");
t=t[:i]+'''        self.arms = [self._arm(jacket, side, body) for side in (-1, 1)]

    @staticmethod
    def _arm(jacket, side, body):
        """Under, over, before and behind an arm, by the place along it: the sleeve's own and where they go."""
        last = np.abs(jacket.p[jacket.p[:, 0] * side > 0, 0]).max() - .012
        at = np.arange(.15, last, STEP)
        turned = lambda p: np.stack([p[:, 1], side * p[:, 0], p[:, 2]], 1)
        rows = []
        for q, t in ((jacket.p, jacket.t), body):
            cuts = (slice_at(turned(q), t, x) for x in at)
            rows.append(np.array([[c[:, 0].min(), c[:, 0].max(), c[:, 1].min(), c[:, 1].max()] for c in (c[c[:, 0] > 1.17] for c in cuts)]))
        own, skin = (gaussian_filter1d(q, EVEN, axis=0, mode='nearest') for q in rows)
        room = table(ARM_ROOM)(at) + (side > 0) * table(PLATE)(at)[:, None]
        return at, own, np.stack([np.maximum(own[:, 0], skin[:, 0] - room[:, 0]), np.minimum(own[:, 1], skin[:, 1] + room[:, 1]), np.maximum(own[:, 2], skin[:, 2] - room[:, 2]), np.minimum(own[:, 3], skin[:, 3] + room[:, 3])], 1)

'''+t[i:]
i=t.index("        sleeve = soft(x,");j=t.index("def eased(")
t=t[:i]+'''        sleeve = soft(x, *ARMPIT) * soft(y, 1.10, 1.17)
        go += (self._on_trunk(p, self.coat) * ((1 - soft(y, *CHEST)) * (1 - sleeve))[:, None] - go) * np.broadcast_to(over_coat, len(p))[:, None]
        p = p + np.stack([side * go[:, 0], 0 * y, go[:, 1]], 1)
        for one, (at, own, aim) in zip((-1, 1), self.arms):
            k = np.flatnonzero((p[:, 0] * one > SHOULDER[0]) & (y > 1.10))
            o, a = between(x[k], at, own), between(x[k], at, aim)
            up, on = moved(p[k, 1], o[:, :2], a[:, :2]), np.broadcast_to(over_coat, len(p))[k]
            p[k, 1] += on * np.where(up < 0, np.maximum(sleeve[k], soft(x[k], *SHOULDER) * soft(y[k], 1.24, 1.29)), sleeve[k]) * up
            p[k, 2] += on * sleeve[k] * moved(p[k, 2], o[:, 2:], a[:, 2:])
        return p


'''+t[j:]
r("nearer = Nearer(trousers, jacket, field.axis_now, np.array([figure.where(k) for k in ('L_UpperArm', 'L_LowerArm', 'L_Hand')]))","nearer = Nearer(trousers, jacket, (figure.plain[0], figure.plain[3]))")
open(F,'w').write(t)
