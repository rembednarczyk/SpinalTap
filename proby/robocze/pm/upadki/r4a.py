import re
p='src/renderer/clips/death-falls.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:60]); s=s.replace(a,b)
i=s.index('  /**\n   * From when to when (seconds of the clip) its carry'); j=s.index("  /** The model's hips are as high as the clip's all the way down")
s=s[:i]+s[j:]
r('"downFrom" | "carry" | "levels"','"downFrom" | "levels"')
s=re.sub(r', slips: \[[\d., ]+\] \}',' }',s)
i=s.index("/**\n * The farthest the clips carry the hips"); j=s.index('const FALLS = ')
s=s[:i]+s[j:]
r(' carry: CARRIES[way] ?? DEATH_CARRY,','')
i=s.index("/** So much of it is left for when one comes down off its knees"); j=s.index('/** One over onto its side leans that way with the hips')
s=s[:i]+s[j:]
open(p,'w').write(s)
p='src/renderer/clips/death-clips.ts';s=open(p).read()
r('export { DEATH_CARRY } from "./death-falls";\n\n','')
r('onSide, overAt, slipAt, turnedOver','onSide, turnedOver')
r(' * the hips carried as in the clip, along the ground at most `Fall.carry`), the root stays upright;',' * the hips carried along the ground all the way the clip carries them, ADR-0148), the root stays upright;')
i=s.index("/** The clip's hips (x and z, m, unmirrored) on legs of `leg`"); j=s.index("/** Lying, the hips are as high as a clip has them on any legs")
s=s[:i]+'''/** Where the clip's hips (x and z, m, unmirrored) on legs of `leg` are as the fall begins, of one that falls from where its own were. */
const beganAt = ({ fall: { clip }, skip, at }: Falling, leg: number): readonly [number, number] => {
  const f = Math.round((skip * clip.frames) / clip.cycle) * 3;
  return at ? [clip.hips[f]! * leg, clip.hips[f + 2]! * leg] : [0, 0];
};

'''+s[j:]
r('''  // About the hips, carried as far as the clip carries them from where it begins, but for what is too far.
  const { from: began, over } = carryOf(falling, leg);
  const slipped = slipAt(fall, t, falling.skip);
''','''  // About the hips, carried as far as the clip carries them from where it begins: a body falls its own way, not under itself, and the feet stay where they stand.
  const began = beganAt(falling, leg);
''')
r('(began[0] + over[0] * slipped), high, (at?.z ?? 0) + f.hips.z * leg - began[1] - over[1] * slipped)','began[0], high, (at?.z ?? 0) + f.hips.z * leg - began[1])')
i=s.index("  // Down over its knees the foot ahead is from the first"); j=s.index("  return { feet: [ankle(6)")
s=s[:i]+'''  const ankle = (i: number): Vector3 => new Vector3(carry.x + f.legs[i]! * leg, 0, carry.z + f.legs[i + 2]! * leg);
'''+s[j:]
r('''/** How high the feet go over the ground while a fall is shortened, by `SHORTER` (m) and more. */
const [SLIPS_OVER, SHORTER] = [0.05, 0.2];
''','')
i=s.index("  // Down over its knees it slips on them"); j=s.index("  if (lies) bearOnGround")
s=s[:i]+s[j:]
r('[Math.max(slips, steps[0]!), Math.max(slips, steps[1]!)]','[steps[0]!, steps[1]!]')
open(p,'w').write(s)
