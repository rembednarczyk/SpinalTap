p='packages/engine/src/renderer/clips/death-clips.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r('''const clipAt = ({ fall, skip, at }: Falling, dying: number): number => skip + dying - (at && fall.kneels ? (1 - SINKS) * Math.min(dying, SINKING) : 0);
''','''const clipAt = ({ fall, skip, at }: Falling, dying: number): number => {
  const [pace, long] = at && fall.kneels ? [SINKS, SINKING] : at && fall.way === "side" ? [TOPPLES.pace, TOPPLES.long] : [1, 0];
  return skip + dying - (1 - pace) * Math.min(dying, long);
};
''')
r('''/** Seconds into its clip a figure is, so long after its death. */''','''/** One crouched and hit from a side goes over by the clip from this second of it on, as its trunk begins to lean, at this pace for so long (s): from as low as it is, it was down in a fifth of a second. */
const TOPPLES = { from: 1.05, pace: 0.65, long: 0.65 } as const;
/** Seconds into its clip a figure is, so long after its death. */''')
r('''  const skip = downTo(fall,''','''  const skip = died.crouched && fall.way === "side" ? TOPPLES.from : downTo(fall,''')
r('''sitFeet(rig, died.stood, rig.dying) : [lets, lets])''','''sitFeet(rig, died.stood, rig.dying) : toppleFeet(rig, died.stood, feet, rig.dying))''')
i=s.index("  // One crouched is down before a foot could step"); j=s.index("  const steps = !died")
s=s[:i]+s[j:]
i=s.index("/** How high they go as one crouched falls (m). */"); j=s.index("/** Lays the death clip on a dying rig")
s=s[:i]+s[j:]
r(', swingHands }',', swingHands, toppleFeet }')
open(p,'w').write(s)
p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
r('''/** Seconds after the last of it that the feet are the fall's own again. */''','''/**
 * One crouched and hit from a side goes over its feet, which stay where they stand until its hip is down; then each goes to where the
 * fall has it, off the ground. From when (s, the nearer one and the one with further to go) and how long, and how high (m) on a way of `STRIDE`.
 */
const TOPPLE = { near: 0.4, far: 0.5, takes: 0.45, high: 0.08 } as const;
export const toppleFeet = (rig: CharacterRig, { ankles }: Stood, to: Ankles, t: number): Over => {
  const over: [number, number] = [0, 0];
  const ways = [0, 1].map((side) => Math.hypot(to[side]!.x - ankles[side]!.x, to[side]!.z - ankles[side]!.z)) as [number, number];
  for (const side of [0, 1] as const) {
    const k = smooth((t - (ways[side] > ways[1 - side]! ? TOPPLE.far : TOPPLE.near)) / TOPPLE.takes);
    if (k >= 1) continue;
    const now = ankleOf(rig, side);
    moveAnkle(rig, side, Vector3.Lerp(ankles[side], new Vector3(to[side].x, now.y, to[side].z), k).subtractInPlace(now), 1 - k);
    over[side] = TOPPLE.high * Math.sqrt(4 * k * (1 - k) * Math.min(1, ways[side] / STRIDE));
  }
  return over;
};
/** Seconds after the last of it that the feet are the fall's own again. */''')
open(p,'w').write(s)
