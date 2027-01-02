p='death-falls.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b)
r('''its face over the knees; of one crouched, onto its face from the knee. Each also turned left for right.''','''its face over the knees; of one crouched, onto its face from the knee, and hit from the front it sits back and lies down on
 * its back. Each also turned left for right.''')
r('"side", "crouch"] as const','"side", "crouch", "crouchFront"] as const')
r('''  /** It goes down over its knees''','''  /** The farthest it carries the hips from where the figure stood (m). */
  readonly carry: number;
  /** It goes down over its knees''')
r('''the crouched one's first comes up off the knee. */''','''the crouched ones' first stay or come up off the knee. */''')
r('''"way" | "mirror" | "kneels" | "downFrom">>>''','''"way" | "mirror" | "kneels" | "downFrom" | "carry">>>''')
r('slips: [2.1, 2.7] }','slips: [0.2, 1.1] }')
r('''slips: [1, 1.5] },
};
''','''slips: [0.4, 1.5] },
  crouchFront: { clip: DEATH_CLIPS.deathCrouchFront, lies: "front", slips: [0.4, 1.3] },
};
/**
 * The farthest the clips carry the hips from where the figure stood (m). The clips' own carry ends 1.11 m (“Death”) and
 * 1.14 m (“Death From The Back”) from there, 0.38 m in the head: a body the simulation keeps (ADR-0119 §4) lies with its hips
 * about 0.6 m from its entity, so that picking it up and finding it go with the picture. Longer carries are shortened to this.
 */
export const DEATH_CARRY = 0.5;
/** Over its knees it goes further, or the legs went back from under it for the trunk to lie down where they had been. */
const CARRIES: Readonly<Partial<Record<FallWay, number>>> = { headBack: 0.85, crouch: 0.72 };
''')
r('''downFrom: way === "crouch" ? 0.34 : 0, ...CLIPS''','''downFrom: way === "crouch" || way === "crouchFront" ? 0.34 : 0, carry: CARRIES[way] ?? DEATH_CARRY, ...CLIPS''')
r('''  if (crouched && (hit.head || ahead < 0)) return FALLS.crouch[0];''','''  if (crouched) return FALLS[hit.head || ahead < 0 ? "crouch" : "crouchFront"][0];''')
r('''  const own = at(t);
  if (way !== "side") return own;''','''  const own = at(t);
  if (kneels) return { ...own, chest: laidAlong(own.chest) };
  if (way !== "side") return own;''')
r('''= ({ way, clip, mirror }: Fall, t''','''= ({ way, clip, mirror, kneels }: Fall, t''')
r('''/** The whole figure as the fall has it''','''/** On its face the trunk of the clips goes down from the hips to the shoulders, which are thin there: this much of that is taken out, or the seat was twice as high as the back. */
const ALONG = 0.75;
const laidAlong = (q: Quaternion): Quaternion => {
  const up = Vector3.Up().applyRotationQuaternion(q);
  if (up.y >= 0) return q;
  return Quaternion.FromUnitVectorsToRef(up, new Vector3(up.x, up.y * (1 - ALONG), up.z).normalize(), new Quaternion()).multiply(q);
};

/** The whole figure as the fall has it''')
open(p,'w').write(s)
p='death-clips.ts'; s=open(p).read()
i=s.index('/**\n * The farthest the clip carries'); j=s.index('export interface Hit')
s=s[:i]+'export { DEATH_CARRY } from "./death-falls";\n\n'+s[j:]
r('along the ground at most `DEATH_CARRY`)','along the ground at most `Fall.carry`)')
r('const carryOf = ({ fall: { clip, mirror }, skip','const carryOf = ({ fall: { clip, mirror, carry }, skip')
r('1 - DEATH_CARRY / Math','1 - carry / Math'); r('what is over `DEATH_CARRY` from the root','what is over its `carry` from the root')
r('''  const ankle = (i: number): Vector3 => new Vector3(carry.x + f.legs[i]! * leg, 0, carry.z + f.legs[i + 2]! * leg);''','''  // Down over its knees the foot ahead is from the first where it will kneel, and the one behind comes there as it drags after the hips.
  const first = fall.kneels ? 1 - slipped : 0;
  const ankle = (i: number): Vector3 => {
    const early = i < 12 === fall.mirror ? 0 : first;
    return new Vector3(carry.x + f.legs[i]! * leg - (fall.mirror ? -1 : 1) * over[0] * early, 0, carry.z + f.legs[i + 2]! * leg - over[1] * early);
  };''')
open(p,'w').write(s)
p='death-feet.ts'; s=open(p).read()
r('''/** Seconds after the last of it that''','''/**
 * One crouched and hit from the front goes back over the foot behind: that one stays where it is until the seat is down behind it,
 * and the one ahead only its heel drawn after the hips. From when and how long (s) each goes to where the fall has it.
 */
const SITS_BACK = { ahead: [0.1, 0.5], behind: [0.5, 0.5] } as const;
export const sitFeet = (rig: CharacterRig, { ankles }: Stood, to: Ankles, t: number): Over => {
  const ahead = ankles[0].z > ankles[1].z ? 0 : 1;
  for (const side of [0, 1] as const) {
    const [from, takes] = side === ahead ? SITS_BACK.ahead : SITS_BACK.behind;
    const k = smooth((t - from) / takes);
    if (k >= 1) continue;
    const now = ankleOf(rig, side);
    const at = Vector3.Lerp(ankles[side], new Vector3(to[side]!.x, now.y, to[side]!.z), k);
    moveAnkle(rig, side, at.subtractInPlace(now), 1 - k);
  }
  return DOWN;
};
/** Seconds after the last of it that''')
r('sits: 0.08 }','sits: 0.035 }')
open(p,'w').write(s)
p='death-clips.ts'; s=open(p).read()
r('const aside = way === "side";','const [aside, back] = [way === "side", way === "crouchFront"];')
r('const lies = kneels || aside ?','const lies = kneels || aside || back ?')
r('(kneels ? letFeet(rig, died.stood, feet, rig.dying) : [lets, lets])','(kneels ? letFeet(rig, died.stood, feet, rig.dying) : back ? sitFeet(rig, died.stood, feet, rig.dying) : [lets, lets])')
r('const slips = kneels ? 0','const slips = kneels || back ? 0')
r('aside ? seatBear(rig) :','aside || back ? seatBear(rig) :')
r('ONE_BY_ONE, ','ONE_BY_ONE, sitFeet, ')
open(p,'w').write(s)
