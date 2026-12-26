import sys
p=sys.argv[1]+'/tools/character-preview/src/'
s=open(p+'sheets.ts').read()
def r(s,a,b):
    assert s.count(a)==1,(a,s.count(a)); return s.replace(a,b)
s=r(s,'readonly activity?: "talk" | "sit" | "phone";','readonly activity?: ActivityId;\n  readonly air?: number;')
s=r(s,'  readonly keep?: boolean;\n','  readonly keep?: boolean;\n  /** So many last steps after a heavy blow, or in a jump. */\n  readonly blow?: number;\n  readonly jump?: number;\n')
s='import type { ActivityId } from "@seki/core";\n'+s
open(p+'sheets.ts','w').write(s)
s=open(p+'page/main.ts').read()
s=r(s,'''    ...(stance.hurt ?''','''    ...(stance.air !== undefined ? { air: stance.air } : {}),
    ...(stance.hurt ?''')
s=r(s,'''  walk(cell.steps);
  aim(cell.camera);
  holdFaces(cell);''','''  walk(cell.steps);
  const [who, stance] = Object.entries(cell.who)[0] as [Actor, Stance];
  if (cell.blow) renderer.playEffect({ kind: "stagger", entityId: ids.get(who)!, duration: 0.7 });
  walk(cell.blow ?? 0);
  for (let i = 0; i < (cell.jump ?? 0); i++) {
    renderer.updateTransform(ids.get(who)!, standing({ ...stance, air: 7 - i * 0.667 }));
    walk(1);
  }
  aim(cell.camera);
  holdFaces(cell);''')
open(p+'page/main.ts','w').write(s)
