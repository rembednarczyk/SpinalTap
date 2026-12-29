import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { layFingers } from "../finger-pose";
import { type FullBody, fullBodyOf, hipJoint, shoulderJoint } from "./full-body";
import { fullFeet, kneeOf, rollOnGround, sinkHips } from "./full-feet";
import { type Hand, HIGH, type Leaning, by, flatOf, handAt, layHand, shortOf, smooth } from "./full-hands";
import { EXTRA, type FullShown, fullShown } from "./full-pose";
import { rotationOf } from "./pose-lay";

/*
 * What the body does for the hands that carry weight (G-2252): the original gets up on straight arms and its fingertips, and
 * her arms are the shorter for her legs, so for a flat hand her shoulders come down: the hips sink over bent knees first,
 * then the back bows a little. An arm still too short lets go.
 */

/** So much of the weight and the hand is all down (0..1). */
const DOWN_BY = 0.6;
/** A hand comes down so fast (of its weight a second) and lets go so fast, the body goes down for it and comes back so fast, and the elbow goes round so fast (radians a second). */
const [EASES, LETS, BACK, ROUND] = [5, 4, 2.6, 5];
/** The deepest the hips sink, and how high the knees and the hips stay (m). */
const [SINK, KNEE, HIP] = [0.12, 0.08, 0.165];
/** With the back level a hand comes down so far in to between the shoulders (of the way): her shorter arms reach it there the whole time. */
const IN = 0.18;
/** How far each of `EXTRA` goes with a bow: the pelvis and the neck stay, the collar bones go with the upper chest. */
const BOWS = [0, 0.4, 0.7, 1, 0, 1, 1] as const;
/** The furthest bow with the back level and sitting up (radians), the one tried to see how fast the shoulders come down, the least they do for it (m a radian), and how often it is gone over. */
const [BOW, TRY, LEVER, TIMES] = [[(10 * Math.PI) / 180, (30 * Math.PI) / 180], 0.05, 0.1, 3] as const;
/** An arm so much too short after all that (m) has let go. */
const LOSES = 0.04;
/** A shoulder under weight stays this near to how it is bound on the chest (radians), or the vest gapes off the sleeve. */
const SHRUG = (13 * Math.PI) / 180;
/** The fingers of a hand that is leant on: a little bent, and spread. */
const LEANT = [0.3, 0.15, 0.14, 0.14, 0.15, 0.17];
const [UPPER, CLAVICLE] = [EXTRA.indexOf("upperChest"), EXTRA.indexOf("clavicleL")];
const SIDES = [0, 1] as const;

interface Lean {
  readonly arms: readonly [Leaning, Leaning];
  /** How far the body is there for each hand (0..1), eased slower than the hand. */
  readonly body: [number, number];
}
const leans = new WeakMap<CharacterRig, Lean>();
const free = (): Leaning => ({ k: 0, gone: false, at: new Vector3(), flat: new Quaternion(), lies: false, round: null, wound: null });
const goTo = (now: number, to: number, most: number): number => now + Math.min(most, Math.max(-most, to - now));

/** Turns the back on over the hips by `turn` radians about `axis` of the body's frame. */
const bow = ({ turns }: FullShown, axis: Vector3, turn: number): void =>
  BOWS.forEach((share, i) => share && Quaternion.RotationAxis(axis, turn * share).multiplyToRef(turns[i]!, turns[i]!));

/** Takes the collar bones `w` of the way back to within `SHRUG` of the chest: the arm keeps its turn. */
const settle = ({ turns }: FullShown, side: 0 | 1, w: number): void => {
  if (w <= 0) return;
  const at = turns[CLAVICLE + side]!;
  const own = Quaternion.Inverse(turns[UPPER]!).multiply(at);
  const angle = 2 * Math.acos(Math.min(1, Math.abs(own.w)));
  if (angle > SHRUG) turns[UPPER]!.multiplyToRef(Quaternion.Slerp(Quaternion.Identity(), own, 1 + (SHRUG / angle - 1) * w), at);
};

/** How far the back is up (0 level .. 1 sitting). */
const uprightOf = (rig: CharacterRig, { turns }: FullShown): number => smooth((Vector3.Up().applyRotationQuaternion(rotationOf(rig.body).multiply(turns[UPPER]!)).y - 0.3) / 0.4);

/** The body down to the hands, `ready` of the way for each; how much too short each arm is after all it can do (m). */
const reachDown = (rig: CharacterRig, shown: FullShown, body: FullBody, arms: readonly Leaning[], ready: readonly number[]): number[] => {
  const shoulder = (side: 0 | 1): Vector3 => handAt(rig, side, shoulderJoint(rig, body, side)).shoulder;
  const lacks = SIDES.map((side) => shortOf(rig, side, shoulder(side), arms[side]!));
  const room = Math.min(SINK, rig.body.position.y + by(body.hips, rotationOf(rig.body)).y - HIP, ...SIDES.map((side) => kneeOf(rig, body, side).y - KNEE));
  const sinks = lacks.map(({ short }) => Math.max(0, Math.min(short, room)));
  const sunk = Math.max(...sinks.map((s, i) => s * ready[i]!));
  sinkHips(rig, shown, sunk);
  const rest = lacks.map(({ short }, i) => Math.max(0, short - sinks[i]!));

  // The way of the bow is the one that takes the shoulders down.
  const turned = rotationOf(rig.body);
  const hips = by(body.hips, turned).addInPlace(rig.body.position);
  const was = SIDES.map(shoulder);
  const most = BOW[0] + (BOW[1] - BOW[0]) * uprightOf(rig, shown);
  const to = was.reduce((sum, s, i) => sum.addInPlace(s.subtract(hips).scaleInPlace(rest[i]! * ready[i]!)), new Vector3());
  const axis = Vector3.Cross(Vector3.UpReadOnly, to);
  let lost = rest;
  if (axis.length() > 1e-6) {
    by(axis.normalize(), Quaternion.Inverse(turned)).normalizeToRef(axis);
    // The further it bows the faster the shoulders come down, so what it lacks is looked at again after each go.
    let [on, bows]: [number, number[]] = [0, [0, 0]];
    for (let i = 0; i < TIMES; i++) {
      const before = SIDES.map(shoulder);
      bow(shown, axis, TRY);
      const falls = SIDES.map((side) => (before[side]!.y - shoulder(side).y) / TRY);
      const at = on;
      bows = SIDES.map((side) => {
        const lacking = rest[side]! > 0 ? shortOf(rig, side, before[side]!, arms[side]!).short - sinks[side]! + sunk : 0;
        return rest[side]! > 0 ? Math.min(most, Math.max(0, at + (lacking / Math.max(LEVER, falls[side]!)) * smooth(falls[side]! / LEVER - 0.5))) : 0;
      });
      on = Math.max(...bows);
      bow(shown, axis, on - at - TRY);
    }
    lost = SIDES.map((side) => (rest[side]! > 0 ? shortOf(rig, side, shoulder(side), arms[side]!).short - sinks[side]! + sunk : 0));
    bow(shown, axis, Math.max(...bows.map((b, i) => b * ready[i]!)) - on);
  }
  return lost.map((r, i) => r - lacks[i]!.heel - lacks[i]!.slide);
};

/** Lays down the hands that carry weight and takes the others out of the ground, after the feet (`fullFeet`), which move the body. */
const fullHands = (rig: CharacterRig, dt: number): void => {
  const shown = fullShown(rig);
  const body = fullBodyOf(rig);
  if (!shown || !body || !rig.reach || rig.dying !== null) return;
  // A pose without the clip's shoulders has the arms its own way.
  if (Math.max(...shown.w.slice(CLAVICLE, CLAVICLE + 2)) < 1e-3) return void leans.delete(rig);
  const lean = leans.get(rig) ?? { arms: [free(), free()] as const, body: [0, 0] as [number, number] };
  const { arms } = lean;
  for (const side of SIDES) settle(shown, side, smooth(Math.max(...lean.body)));
  const clip = SIDES.map((side) => handAt(rig, side, shoulderJoint(rig, body, side))) as [Hand, Hand];
  const holds = clip.map(({ wrist }, i) => (wrist.y > HIGH ? 0 : Math.min(1, shown.holds[i]! / DOWN_BY)));
  const inward = IN * (1 - uprightOf(rig, shown));
  let some = false;
  for (const side of SIDES) {
    const arm = arms[side];
    if (holds[side]! <= 0) arm.gone = false;
    if (arm.k <= 0) arm.lies = false;
    if (!arm.lies) {
      Vector3.LerpToRef(clip[side].wrist, clip[0].shoulder.add(clip[1].shoulder).scaleInPlace(0.5), inward, arm.at);
      flatOf(clip[side], arm.flat);
    }
    some ||= holds[side]! > 0 || arm.k > 0 || lean.body[side] > 0;
  }
  if (some) {
    leans.set(rig, lean);
    const lost = reachDown(rig, shown, body, arms, lean.body.map(smooth));
    for (const side of SIDES) {
      const arm = arms[side];
      if (lost[side]! > LOSES && arm.lies) arm.gone = true;
      const to = arm.gone ? 0 : holds[side]!;
      arm.k = goTo(arm.k, to, (to > arm.k ? EASES : LETS) * dt);
      lean.body[side] = goTo(lean.body[side], to, (to > lean.body[side] ? EASES : BACK) * dt);
    }
    const [left, right] = arms.map((a) => smooth(a.k)) as [number, number];
    layFingers(rig, [...LEANT, ...LEANT], left, right);
    [shown.spread[0], shown.spread[1]] = [left, right];
  } else leans.delete(rig);
  const hips = by(body.hips, rotationOf(rig.body)).addInPlace(rig.body.position);
  for (const side of SIDES) {
    const hip = by(hipJoint(rig, body, side), rotationOf(rig.body)).addInPlace(rig.body.position);
    layHand(rig, handAt(rig, side, shoulderJoint(rig, body, side)), arms[side], { hips, hip, knee: kneeOf(rig, body, side) }, ROUND * dt);
  }
};

/** The feet and then the hands of a figure that shows every bone of its clip on the ground, after every pose of the frame. */
export const plantFull = (rig: CharacterRig, dt: number): void => {
  fullFeet(rig);
  rollOnGround(rig);
  fullHands(rig, dt);
};
