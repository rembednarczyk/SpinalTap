p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r('''/** How much of the way left to the ground it is brought down meanwhile''','''/** One that topples aside has its hips down so long after it died (s), at one pace: they hung for a quarter of a second and dropped in the next. */
const TOPPLES_DOWN = 0.52;
export const toppleDown = (rig: CharacterRig, high: number, lies: Lies, t: number): void => {
  if (t < TOPPLES_DOWN) rig.body.position.y += high + (lies.hips - high) * smooth(t / TOPPLES_DOWN) - liesAt(rig).hips;
};

/** How much of the way left to the ground it is brought down meanwhile''')
i=s.index("/** The wrist of one on its side is so high")
s=s[:i]+'''/** A knee goes round the way from its hip to its ankle no faster than this (m/s). */
const KNEES = 2.4;
/** Where each knee was bent to in the last frame, out from the line of its leg, in the root's frame; null before the first. */
export interface KneesShown {
  out: (Vector3 | null)[];
}
/**
 * Holds each knee on its own side, ahead of its leg as the hips are turned, and on its way there from the last frame: where
 * the pose it died in gives way to a fall that has the leg bent otherwise, a knee went 36 cm round its leg in a frame, and back the wrong way.
 */
export const kneesAhead = (rig: CharacterRig, last: KneesShown, dt: number): void => {
  const turn = rotationOf(rig.body);
  const right = Vector3.Right().applyRotationQuaternion(turn);
  for (const side of [0, 1] as const) {
    const [thigh, knee] = side === 0 ? [rig.legL, rig.kneeL] : [rig.legR, rig.kneeR];
    const { thigh: long, shin } = solesOf(rig).feet[side];
    const up = turn.multiply(rotationOf(thigh));
    const k = new Vector3(0, -long, 0).applyRotationQuaternion(up);
    const low = shin.applyRotationQuaternion(up.multiply(rotationOf(knee)));
    const along = k.add(low).normalize();
    const out = k.subtract(along.scale(Vector3.Dot(k, along)));
    const r = out.length();
    const ahead = Vector3.Cross(right, along).scaleInPlace(-1);
    if (ahead.lengthSquared() < 1e-4 || r < 1e-3) continue;
    ahead.normalize();
    const to = out.scale(1 / r);
    const behind = Vector3.Dot(to, ahead);
    if (behind < 0) to.subtractInPlace(ahead.scale(behind));
    if (to.lengthSquared() < 1e-4) to.copyFrom(ahead);
    to.normalize();
    const was = last.out[side]?.subtract(along.scale(Vector3.Dot(last.out[side]!, along)));
    if (was && dt > 0 && was.lengthSquared() > 1e-4) {
      was.normalize();
      const far = Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(was, to))));
      const most = (KNEES * dt) / r;
      if (far > most) to.copyFrom(was.scale(Math.sin(far - most)).addInPlace(to.scale(Math.sin(most))).normalize());
    }
    last.out[side] = to.clone();
    const about = Quaternion.FromUnitVectorsToRef(out.scale(1 / r), to, new Quaternion());
    const own = Quaternion.Inverse(turn).multiply(about).multiply(up);
    turnTowards(thigh, own, 1);
  }
};

'''+s[i:]
open(p,'w').write(s)
p='packages/engine/src/renderer/clips/death-clips.ts';s=open(p).read()
r(', swingHands, toppleFeet }',', swingHands, toppleDown, toppleFeet, type KneesShown, kneesAhead }')
r('''  readonly last: LastShown;
}''','''  readonly last: LastShown;
  readonly knees: KneesShown;
}''')
r('last: { hips: liesAt(rig).hips, arms: null } });','last: { hips: liesAt(rig).hips, arms: null }, knees: { out: [null, null] } });\n  kneesAhead(rig, from.get(rig)!.knees, 0);')
r('''  const steps = !died''','''  if (lies && died?.crouched && aside) toppleDown(rig, died.high, lies, rig.dying);
  const steps = !died''')
r('''  if (aside) {
    heelDown''','''  if (died && rig.dying < 2.5 * GONE) kneesAhead(rig, died.knees, dt);
  if (aside) {
    heelDown''')
open(p,'w').write(s)
