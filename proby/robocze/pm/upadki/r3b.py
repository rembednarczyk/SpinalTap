p='death-clips.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b)
r('''  // One crouched goes down over its knees from as low as it is: any further, it was on its face in a tenth of a second.
  const skip = downTo(fall, stand - (died.crouched && fall.kneels ? low : givenAt(low)), stand);''','''  // One crouched goes down by a crouched clip from as low as it is: any further, it was on its face in a tenth of a second.
  const skip = downTo(fall, stand - (fall.downFrom > 0 ? low : givenAt(low)), stand);''')
open(p,'w').write(s)
p='death-feet.ts'; s=open(p).read()
i=s.index('/**\n * One crouched and hit from the front'); j=s.index('/** Seconds after the last of it that')
s=s[:i]+'''/**
 * One crouched and hit from the front goes back over the foot ahead, which stays where it is until the seat is down, while the one
 * behind comes out from under it, `out` of its way to the other (m): then both go to where the fall has them. From when and how long (s), and how high it goes (m).
 */
const SITS_BACK = { out: [0.04, 0.36], by: 0.62, lies: [0.6, 0.5], high: 0.05 } as const;
export const sitFeet = (rig: CharacterRig, { ankles }: Stood, to: Ankles, t: number): Over => {
  const over: [number, number] = [0, 0];
  const down = smooth((t - SITS_BACK.lies[0]) / SITS_BACK.lies[1]);
  if (down >= 1) return over;
  const ahead = ankles[0].z > ankles[1].z ? 0 : 1;
  const out = smooth((t - SITS_BACK.out[0]) / SITS_BACK.out[1]);
  for (const side of [0, 1] as const) {
    const at = ankles[side].clone();
    if (side !== ahead) {
      at.z += (ankles[ahead].z - at.z) * SITS_BACK.by * out;
      over[side] = SITS_BACK.high * 4 * out * (1 - out);
    }
    const now = ankleOf(rig, side);
    at.y = now.y;
    Vector3.LerpToRef(at, new Vector3(to[side]!.x, now.y, to[side]!.z), down, at);
    moveAnkle(rig, side, at.subtractInPlace(now), 1 - down);
  }
  return over;
};
'''+s[j:]
r('behind: [0.26, 0.24]','behind: [0.45, 0.35]')
open(p,'w').write(s)
