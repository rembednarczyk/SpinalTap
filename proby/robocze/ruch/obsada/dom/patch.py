R='/home/user/SpinalTap/.claude/worktrees/obsada/packages/engine/src/renderer/'
def r(f,*ps):
    t=open(R+f).read()
    for a,b in ps:
        assert a in t,(f,a[:60]); t=t.replace(a,b)
    open(R+f,'w').write(t)
r('skirt-legs.ts',
('''/** The skirt leans ahead with the body''','''/** Under one who dies it comes back to how it was made, so much of the way a second. */
const LETS_GO = 4;
/** The skirt leans ahead with the body'''),
('''  /** How far up either calf has the hem behind (m). */
  readonly up: [number, number];
''','''  /** How far up either calf has the hem behind (m). */
  readonly up: [number, number];
  /** How much of its clip's bones it was last told of (0..1). */
  share: number;
'''),
('out: null, up: [0, 0],','out: null, up: [0, 0], share: 0,'),
('''  const share = rig.full && body && rig.dying === null ? (fullShown(rig)?.w[0] ?? 0) : 0;
  if (share < 1e-3) {''','''  const share = (s.share = !rig.full || !body ? 0 : rig.dying === null ? (fullShown(rig)?.w[0] ?? 0) : s.share - LETS_GO * dt);
  if (share < 1e-3) {'''))
r('character-views.ts',
('''    for (const rig of this.deaths.rigs) roomFor(this.models, rig, null, dt);
  }''','''    for (const rig of this.deaths.rigs) {
      roomFor(this.models, rig, null, dt);
      skirtOverLegs(rig, dt);
    }
  }'''),
('import { easeLift, groundLift } from "./ground-lift";','import { easeLift, groundLift } from "./ground-lift";\nimport { skirtOverLegs } from "./skirt-legs";'))
