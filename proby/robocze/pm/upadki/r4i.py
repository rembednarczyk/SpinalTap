p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
i=s.index("/** Where each knee was bent to in the last frame"); j=s.index("/** The wrist of one on its side is so high")
s=s[:i]+'''/** Where each knee was in the last frame, in the root's frame; null before the first. */
export interface KneesShown {
  at: (Vector3 | null)[];
}
/** `out` turned on towards what it is square to and ahead of its leg: never on the other side. */
const sided = (out: Vector3, ahead: Vector3): Vector3 => {
  const behind = Vector3.Dot(out, ahead);
  if (behind < 0) out.subtractInPlace(ahead.scale(behind));
  return out.lengthSquared() < 1e-4 ? out.copyFrom(ahead) : out.normalize();
};
/**
 * Holds each knee on its own side, ahead of its leg as the hips are turned, and near where it was in the last frame: where
 * the pose it died in gives way to a fall that has the leg bent otherwise, a knee went 36 cm round its leg in a frame, and back the wrong way.
 */
export const kneesAhead = (rig: CharacterRig, last: KneesShown, dt: number): void => {
  const turn = rotationOf(rig.body);
  const right = Vector3.Right().applyRotationQuaternion(turn);
  for (const side of [0, 1] as const) {
    const [thigh, knee] = side === 0 ? [rig.legL, rig.kneeL] : [rig.legR, rig.kneeR];
    const { hip, thigh: long, shin } = solesOf(rig).feet[side];
    const from = hip.applyRotationQuaternion(turn).addInPlace(rig.body.position);
    const up = turn.multiply(rotationOf(thigh));
    const k = new Vector3(0, -long, 0).applyRotationQuaternion(up);
    const along = k.add(shin.applyRotationQuaternion(up.multiply(rotationOf(knee)))).normalize();
    const aside = (v: Vector3): Vector3 => v.subtract(along.scale(Vector3.Dot(v, along)));
    const out = aside(k);
    const r = out.length();
    const ahead = Vector3.Cross(along, right);
    if (ahead.lengthSquared() > 1e-4 && r > 1e-3) {
      ahead.normalize();
      const to = sided(out.scale(1 / r), ahead);
      const was = last.at[side] ? aside(last.at[side]!.subtract(from)) : null;
      if (was && dt > 0 && was.lengthSquared() > 1e-4) {
        was.normalize();
        const far = Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(was, to))));
        const most = Math.min(KNEES.goes / r, KNEES.turns) * dt;
        if (far > most) sided(to.copyFrom(was.scale(Math.sin(far - most)).addInPlace(to.scale(Math.sin(most))).normalize()), ahead);
      }
      const by = Math.atan2(Vector3.Dot(Vector3.Cross(out, to), along), Vector3.Dot(out, to)) * Math.min(1, r / KNEES.straight);
      const about = Quaternion.RotationAxis(along, by);
      turnTowards(thigh, Quaternion.Inverse(turn).multiply(about).multiply(up), 1);
      k.applyRotationQuaternionInPlace(about);
    }
    last.at[side] = k.addInPlace(from);
  }
};

'''+s[j:]
r('goes: 1.7,','goes: 2.2,')
open(p,'w').write(s)
p='packages/engine/src/renderer/clips/death-clips.ts';s=open(p).read()
r('knees: { out: [null, null] }','knees: { at: [null, null] }')
open(p,'w').write(s)
