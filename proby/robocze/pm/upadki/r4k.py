p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r('''its toes back. */
export const legsOnGround = (rig: CharacterRig, w = 1, over = DOWN, points: number = 0): void => {''','''its toes back; `down` (0..1): a boot higher than `over` has it comes down to that. */
export const legsOnGround = (rig: CharacterRig, w = 1, over = DOWN, points: number = 0, down = 0): void => {''')
r('''    if (under > 0) moveAnkle(rig, side, new Vector3(0, under * w, 0));''','''    const by = under > 0 ? under * w : under * down;
    if (by !== 0) moveAnkle(rig, side, new Vector3(0, by, 0));''')
r('''  first: 0 | 1 | null;
}''','''  first: 0 | 1 | null;
  /** How much of the way the boots are as high as its steps have them, no higher (0..1). */
  down: number;
}''')
r('''  const over: [number, number] = [0, 0];
  if (w <= 0) return over;
  const takes''','''  const over: [number, number] = [0, 0];
  stood.down = 0;
  if (w <= 0) return over;
  const takes''')
r('''  const after = oneByOne ? takes[stood.first] : STEP.after;
''','''  const after = oneByOne ? takes[stood.first] : STEP.after;
  stood.down = w * (1 - smooth((t - after - takes[1 - stood.first]!) / STEP.after));
''')
open(p,'w').write(s)
p='packages/engine/src/renderer/clips/death-clips.ts';s=open(p).read()
r('first: null }, crouched','first: null, down: 0 }, crouched')
r('died?.crouched ? letsToes(rig.dying) : 1);','died?.crouched ? letsToes(rig.dying) : 1, died?.stood.down);')
open(p,'w').write(s)
