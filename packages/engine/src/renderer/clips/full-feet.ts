import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { type Sole, solesOf } from "../soles";
import { toesUp } from "../toes-up";
import { type FullBody, fullBodyOf, hipJoint } from "./full-body";
import { EXTRA, type FullShown, fullShown } from "./full-pose";
import { moveAnkle } from "./ground";
import { rotationOf } from "./pose-lay";

/*
 * The feet of a figure that shows every bone of its clip as high over the ground as the clip has them (G-2252). The turns are
 * the original's and its legs are not hers, so a boot came to be 3.6 cm in the ground and another 2.6 cm over it. The body
 * goes with the foot it stands on, the rest is the knees', and a foot keeps the way the clip has it turned: what retargeters do
 * after the turns (`full-math.ts` of the importer).
 */

/** A foot this high over the ground in the clip (m) is less and less brought to its height: under the first wholly, over the second only out of the ground. */
const NEAR = [0.12, 0.4] as const;
/** The body goes up and down with the feet as far as it stands: its up over these. */
const UPRIGHT = [0.5, 0.85] as const;
/** The knees' turn moves the hips a leg too short leaves short of the ground, so it is gone over again. */
const TIMES = 3;
const FOOT = EXTRA.indexOf("footL");
const TOES = EXTRA.indexOf("toesL");
const turn = new Quaternion();

const smooth = (x: number, [from, to]: readonly [number, number]): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

const flats = new WeakMap<Sole, readonly Vector3[]>();
/** The boot's points with it lying flat, from the ankle. */
const flatOf = (s: Sole): readonly Vector3[] => {
  let out = flats.get(s);
  if (!out) {
    const q = Quaternion.RotationAxis(Vector3.RightReadOnly, -s.flat);
    flats.set(s, (out = Array.from({ length: s.points.length / 3 }, (_, i) => new Vector3(s.points[i * 3]!, s.points[i * 3 + 1]!, s.points[i * 3 + 2]!).applyRotationQuaternion(q))));
  }
  return out;
};

/** A leg as it is now, in the body's frame: the ankle, the turns of the shin and of the foot since it lay flat, and how high its boot's lowest point is over the ground. */
interface Leg {
  readonly ankle: Vector3;
  readonly shin: Quaternion;
  readonly foot: Quaternion;
  readonly low: number;
}
const legAt = (rig: CharacterRig, body: FullBody, shown: FullShown, side: 0 | 1): Leg => {
  const soles = solesOf(rig);
  const s = soles.feet[side];
  const thigh = rotationOf(side === 0 ? rig.legL : rig.legR);
  const shin = thigh.multiply(rotationOf(side === 0 ? rig.kneeL : rig.kneeR));
  const ankle = hipJoint(rig, body, side).addInPlace(new Vector3(0, -s.thigh, 0).applyRotationQuaternion(thigh)).addInPlace(s.shin.applyRotationQuaternion(shin));
  const stiff = shin.multiply(Quaternion.RotationAxis(Vector3.RightReadOnly, toesUp(rig)[side] + s.flat));
  const foot = Quaternion.Slerp(stiff, shin.multiply(shown.turns[FOOT + side]!), shown.w[FOOT + side]!);
  const toes = Quaternion.Slerp(foot, foot.multiply(shown.turns[TOES + side]!), shown.w[TOES + side]!);
  const up = Vector3.Up().applyRotationQuaternion(Quaternion.Inverse(rotationOf(rig.body))).multiplyByFloats(soles.wide, 1, soles.wide);
  const ball = body.ball[side];
  const joint = ball.applyRotationQuaternion(foot);
  let low = Infinity;
  for (const p of flatOf(s)) {
    const at = p.z > ball.z ? p.subtract(ball).applyRotationQuaternion(toes).addInPlace(joint) : p.applyRotationQuaternion(foot);
    low = Math.min(low, Vector3.Dot(at, up));
  }
  return { ankle, shin, foot, low: rig.body.position.y + Vector3.Dot(ankle, up) + low };
};

/** Brings the feet to their clip's heights, after every pose of the frame and before the hands (`full-hands.ts`). */
export const fullFeet = (rig: CharacterRig): void => {
  const shown = fullShown(rig);
  const body = fullBodyOf(rig);
  if (!shown || !body || rig.dying !== null) return;
  const w = Math.max(shown.w[FOOT]!, shown.w[FOOT + 1]!);
  if (w < 1e-3) return;
  const { feet } = solesOf(rig);
  const legs = [legAt(rig, body, shown, 0), legAt(rig, body, shown, 1)] as const;
  const want = shown.low.map((low, i) => low * (feet[i]!.thigh + feet[i]!.shin.length())) as [number, number];
  const near = want.map((high) => 1 - smooth(high, NEAR)) as [number, number];
  /** How much higher each is to be: near the ground as the clip has it, further off only out of the ground. */
  const to = legs.map(({ low }, i) => {
    const by = near[i]! * (want[i]! - low);
    return low + w * (by + Math.max(0, -(low + by)));
  }) as [number, number];
  const stands = smooth(Vector3.Up().applyRotationQuaternion(rotationOf(rig.body)).y, UPRIGHT) * w;
  const both = near[0] ** 2 + near[1] ** 2;
  if (both > 1e-6) rig.body.position.y += stands * Math.max(near[0], near[1]) * ((near[0] ** 2 * (to[0] - legs[0].low) + near[1] ** 2 * (to[1] - legs[1].low)) / both);
  for (let i = 0; i < TIMES; i++) {
    let short = 0;
    for (const side of [0, 1] as const) {
      const now = legAt(rig, body, shown, side);
      moveAnkle(rig, side, new Vector3(0, to[side] - now.low, 0));
      // The foot stays turned as it was: the clip's, over a shin that has turned.
      const knee = rotationOf(side === 0 ? rig.legL : rig.legR).multiply(rotationOf(side === 0 ? rig.kneeL : rig.kneeR));
      Quaternion.Inverse(knee).multiplyToRef(now.shin, turn).multiplyToRef(shown.turns[FOOT + side]!, shown.turns[FOOT + side]!);
      short = Math.max(short, near[side] * (legAt(rig, body, shown, side).low - to[side]));
    }
    if (short < 1e-3) return;
    rig.body.position.y -= stands * short;
  }
};
