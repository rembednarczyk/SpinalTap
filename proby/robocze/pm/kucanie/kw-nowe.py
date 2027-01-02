f='/home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips/leg-pose.ts'
t=open(f).read()
def r(a,b):
    global t
    assert t.count(a)==1,(a,t.count(a)); t=t.replace(a,b)
r("""const ownLegs = (rig: CharacterRig, j: number[], k: number): number[] => {
  if (k <= 0) return j;
""","""const ownLegs = (rig: CharacterRig, j: number[]): number[] => {
""")
r("""const hip = Vector3.Lerp(hips[side], new Vector3(middle.x + (side ? apart : -apart), middle.y, middle.z), k);""","""const hip = new Vector3(middle.x + (side ? apart : -apart), middle.y, middle.z);""")
r("""const far = Math.min(line.length(), 0.9999 + (STRAIGHTEST - 0.9999) * k);""","""const far = Math.min(line.length(), STRAIGHTEST);""")
r("""    knee.z += KNEES_AHEAD * k;
""","""    knee.z += KNEES_AHEAD;
""")
r("""    knee.z -= KNEES_AHEAD * k;
""","")
r("""    const to = line.scaleInPlace(along).addInPlace(out.scaleInPlace(Math.sqrt(Math.max(0, share ** 2 - along ** 2))));
    Vector3.LerpToRef(knee, to, k, to);
    hip.toArray(j, at);
    to.addInPlace(hip)""","""    hip.toArray(j, at);
    line.scaleInPlace(along).addInPlace(out.scaleInPlace(Math.sqrt(Math.max(0, share ** 2 - along ** 2)))).addInPlace(hip)""")
r("""  const legs = sampleLegs(mix, s.phase);
  const feet = low""","""  const legs = sampleLegs(low > 0 ? crouchWeights(s.heading) : mix, s.phase);
  const feet = low""")
r("""  const j = ownLegs(rig, legs, low);""","""  if (low > 0) ownLegs(rig, legs);
  const j = low > 0 && low < 1 ? sampleLegs(mix.filter(([c]) => !crouchWeights(s!.heading).some(([x]) => x === c)), s.phase).map((v, i) => v + low * legs[i]!) : legs;""")
open(f,'w').write(t)
