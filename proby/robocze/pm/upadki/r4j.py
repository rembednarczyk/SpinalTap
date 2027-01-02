p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r('''/** Reeling aside it stands on the one foot till the other is down (s). */
export const ONE_BY_ONE = STEP.takes;
''','')
r('t: number, w: number, after: number = STEP.after): Over','t: number, w: number, oneByOne = false): Over')
r('Returns how high each boot goes.\n */\nexport const stepFeet','Returns how high each boot goes. `oneByOne`: reeling aside it stands on the one foot till the other is down.\n */\nexport const stepFeet')
r('''  if (w <= 0) return over;
  for (const side of [0, 1] as const) {
    const k = Math.min(1, Math.max(0, (t - (side === stood.first ? 0 : after)) / (STEP.takes * Math.max(1, ways[side] / FAR))));
    const at = Vector3.Lerp(stood.ankles[side], to[side], smooth(k));''','''  if (w <= 0) return over;
  const takes = ways.map((way) => STEP.takes * Math.max(1, way / FAR)) as [number, number];
  const after = oneByOne ? takes[stood.first] : STEP.after;
  for (const side of [0, 1] as const) {
    const k = Math.min(1, Math.max(0, (t - (side === stood.first ? 0 : after)) / takes[side]));
    // Off the ground before it goes, and there before it is down.
    const at = Vector3.Lerp(stood.ankles[side], to[side], smooth((k - 0.1) / 0.8));''')
open(p,'w').write(s)
p='packages/engine/src/renderer/clips/death-clips.ts';s=open(p).read()
r(' ONE_BY_ONE,','')
r('rig.dying, carried, aside ? ONE_BY_ONE : undefined)','rig.dying, stands, aside)')
r('readonly carried: number } => {','readonly carried: number; readonly stands: number } => {')
r('const { feet, carried } = layDeathClip','const { feet, carried, stands } = layDeathClip')
r('return { feet: [ankle(6), ankle(18)], carried };','return { feet: [ankle(6), ankle(18)], carried, stands: smooth((high / stand - LEAVES.from) / (LEAVES.to - LEAVES.from)) };')
r('const [stand, stands] = [rig.legL.position.y, ownHips(rig)];','const [stand, hips] = [rig.legL.position.y, ownHips(rig)];')
r('const leg = legOf(stands);','const leg = legOf(hips);')
r('const above = (stands - stand) / stand;','const above = (hips - stand) / stand;')
r('hipsOver(f.hips.y, stands)','hipsOver(f.hips.y, hips)')
r('and how much the feet carry the hips yet (0..1). */','how much the feet carry the hips yet and how much they are the clip\'s (0..1). */')
r('''/** Down on its face it lies with its head back''','''/** The feet stay where the clip has them until the hips are this low: let go with the hips halfway down they slid 20 cm. */
const LEAVES = { from: 0.2, to: 0.35 } as const;
/** Down on its face it lies with its head back''')
open(p,'w').write(s)
