p='packages/engine/src/renderer/clips/death-falls.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r('''/** The whole figure as the fall has it `t` seconds into its clip. */''','''/** Over its knees onto its face the shins fly up after it, as much of the clip's way: a boot went up 64 cm (by the clip's legs `[knee, ankle, toe]`). */
const FLIES = 0.5;
const lowShins = (legs: readonly number[]): number[] => {
  const low = [...legs];
  for (const knee of [3, 15]) {
    const shin = new Vector3(legs[knee + 3]! - legs[knee]!, legs[knee + 4]! - legs[knee + 1]!, legs[knee + 5]! - legs[knee + 2]!);
    if (shin.y <= 0) continue;
    const to = new Vector3(shin.x, 0, shin.z).normalize();
    const turn = Quaternion.FromUnitVectorsToRef(shin.normalizeToNew(), to.scaleInPlace(Math.cos(Math.asin(shin.y / shin.length()) * FLIES)).addInPlaceFromFloats(0, Math.sin(Math.asin(shin.y / shin.length()) * FLIES), 0), new Quaternion());
    for (const at of [knee + 3, knee + 6]) {
      const v = new Vector3(legs[at]! - legs[knee]!, legs[at + 1]! - legs[knee + 1]!, legs[at + 2]! - legs[knee + 2]!).applyRotationQuaternion(turn);
      low.splice(at, 3, legs[knee]! + v.x, legs[knee + 1]! + v.y, legs[knee + 2]! + v.z);
    }
  }
  return low;
};

/** The whole figure as the fall has it `t` seconds into its clip. */''')
r('if (kneels) return { ...own, chest: laidAlong(own.chest) };','if (kneels) return { ...own, chest: laidAlong(own.chest), legs: lowShins(own.legs) };')
open(p,'w').write(s)
p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
r('''const HAND = 0.07;
''','''const HAND = 0.07;
/** How far past the wrist the fingers of a hand go (m), and how high the tips stay at least. */
const [FINGERS, TIPS] = [0.17, 0.02] as const;
''')
r('''  for (const [arm, elbow, shoulder] of [[rig.armL, rig.elbowL, shoulderL], [rig.armR, rig.elbowR, shoulderR]] as const) {''','''  for (const [arm, elbow, wrist, shoulder] of [[rig.armL, rig.elbowL, rig.wristL, shoulderL], [rig.armR, rig.elbowR, rig.wristR, shoulderR]] as const) {''')
i=s.index("    const short = HAND - from - way.y;"); j=s.index("  }\n};",i)
s=s[:i]+'''    const short = HAND - from - way.y;
    if (short > 0) {
      const to = new Vector3(way.x, Math.min(way.length() * 0.99, way.y + short), way.z);
      const up = Quaternion.FromUnitVectorsToRef(way.normalizeToNew(), to.normalize(), new Quaternion());
      turnTowards(arm, Quaternion.Inverse(turn).multiply(up).multiply(turn).multiply(own), w);
    }
    // The hand along the ground, not down into it past its wrist.
    const fore_ = turn.multiply(rotationOf(arm)).multiply(rotationOf(elbow));
    const hand = new Vector3(0, -1, 0).applyRotationQuaternion(rotationOf(wrist)).applyRotationQuaternion(fore_);
    const most = (TIPS - from - Math.max(way.y, HAND - from)) / FINGERS;
    if (hand.y >= most || Math.hypot(hand.x, hand.z) < 1e-3) continue;
    const flat = new Vector3(hand.x, 0, hand.z).normalize().scaleInPlace(Math.sqrt(1 - most ** 2)).addInPlaceFromFloats(0, most, 0);
    const level = Quaternion.FromUnitVectorsToRef(hand, flat, new Quaternion());
    turnTowards(wrist, Quaternion.Inverse(fore_).multiply(level).multiply(fore_).multiply(rotationOf(wrist)), w);
'''.replace('fore_','lower')+s[j:]
open(p,'w').write(s)
