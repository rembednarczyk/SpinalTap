p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r('const SINKS = [0.13, 0.45] as const;','const SINKS = [0.05, 0.47] as const;')
r('''/** A knee goes round the way from its hip to its ankle no faster than this (m/s). */
const KNEES = 2.4;''','''/** A knee goes round the way from its hip to its ankle no faster than this (m/s, and radians a second), and one of a leg as good as straight (m out of its line) is let be: turned about, it turned its foot. */
const KNEES = { goes: 2.4, turns: 7, straight: 0.03 } as const;''')
r('const most = (KNEES * dt) / r;','const most = Math.min(KNEES.goes / r, KNEES.turns) * dt;')
r('''Quaternion.RotationAxis(along, by);''','''Quaternion.RotationAxis(along, by * Math.min(1, r / KNEES.straight));''')
r('''    at.y = now.y;
    moveAnkle(rig, side, at.subtractInPlace(now).scaleInPlace(1 - down), 1 - down);''','''    at.y = now.y;
    withinReach(rig, side, at);
    moveAnkle(rig, side, at.subtractInPlace(now).scaleInPlace(1 - down), 1 - down);''')
r('''export const sitFeet = ''','''/** From this much of its length on a leg gives less and less to a foot that stays behind, and never comes quite straight: its knee snapped down 18 cm in a frame. */
const GIVES = 0.86;
const withinReach = (rig: CharacterRig, side: 0 | 1, at: Vector3): void => {
  const { hip, thigh, shin } = solesOf(rig).feet[side];
  const from = hip.applyRotationQuaternion(rotationOf(rig.body)).addInPlace(rig.body.position);
  const [long, high] = [thigh + shin.length(), from.y - at.y];
  const far = Vector3.Distance(from, at) / long;
  if (far <= GIVES) return;
  const to = (GIVES + (1 - GIVES) * (1 - Math.exp(-(far - GIVES) / (1 - GIVES)))) * long;
  const [along, was] = [Math.sqrt(Math.max(0, to ** 2 - high ** 2)), Math.hypot(at.x - from.x, at.z - from.z)];
  if (was < 1e-3) return;
  at.x = from.x + ((at.x - from.x) * along) / was;
  at.z = from.z + ((at.z - from.z) * along) / was;
};
export const sitFeet = ''')
i=s.index('/** From this much of its length on a leg gives'); 
open(p,'w').write(s)
