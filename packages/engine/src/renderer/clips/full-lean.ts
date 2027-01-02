import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { layFingers } from "../finger-pose";
import { skirtOverLegs } from "../skirt-legs";
import { type FullBody, bodyOnGround, drawnOnGround, fullBodyOf, hipJoint, pointOnGround, shoulderJoint } from "./full-body";
import { ankleOf, fullFeet, headOffGround, kneeOf, rollOnGround, sinkHips } from "./full-feet";
import { type Hand, HEEL, HIGH, type Leaning, by, flatOf, handAt, layHand, offThigh, shortOf, smooth, stepHand } from "./full-hands";
import { EXTRA, type FullShown, fullShown } from "./full-pose";
import { fullClears } from "./full-share";
import { rotationOf } from "./pose-lay";
import { inLandingRoll } from "./roll-at";
import { getsUp, heldBack } from "./takedown-clips";

/*
 * What the body does for the hands that carry weight (G-2252): the original gets up on straight arms and its fingertips, and
 * her arms are the shorter for her legs, so for a flat hand her shoulders come down: the hips sink over bent knees first,
 * then the back bows a little.
 */

/** So much of the weight and the hand is all down (0..1). */
const DOWN_BY = 0.6;
/** A hand comes down so fast (of its weight a second) and lets go so fast, the body goes down for it and comes back so fast, and the elbow goes round so fast (radians a second). */
const [EASES, LETS, BACK, ROUND] = [5, 4, 2.6, 5];
/** The deepest the hips sink, and how high the knees and the hips stay (m). */
const [SINK, KNEE, HIP] = [0.12, 0.08, 0.165];
/** With the back level a hand comes down so far in to between the shoulders (of the way): her shorter arms reach it there the whole time. */
const IN = 0.11;
/** How far each of `EXTRA` goes with a bow, the back level and sitting up: the pelvis stays, the collar bones go with the upper chest. Level it bends low down and the neck goes the other way, so the head stays up. */
const BOWS = [[0, 0.8, 1, 0.3, -3, 0.3, 0.3], [0, 0.4, 0.7, 1, 0, 1, 1]] as const;
/** The furthest bow with the back level and sitting up (radians), the one tried to see how fast the shoulders come down, the least they do for it (m a radian), and how often it is gone over. */
const [BOW, TRY, LEVER, TIMES] = [[(10 * Math.PI) / 180, (30 * Math.PI) / 180], 0.05, 0.1, 3] as const;
/** So much of what the heel of a hand can come up does it before the body goes down. */
const HEELS = 0.8;
/** One that leans alone lets go once the clip has less than this of the weight on it (0..1), as the other side of the body comes up: any longer and it held the head down. */
const LEAVES = 0.7;
/** It and the body go so fast then (of their way a second), or the shoulder goes down after a hand the hips go away from. */
const [OFF, UP] = [3.3, 8] as const;
/** ... its heel coming up so far as that weight goes from the first to the second (radians, 0..1), on to its fingertips as the original, and the hips sink no deeper for it (m). */
const [PEELS, PEEL, SINK_ALONE] = [(50 * Math.PI) / 180, [0.98, 0.75], 0.08] as const;
/** The fingers of a hand that is leant on go so far apart (0..1 of `FAN`, `finger-curl.ts`). */
const SPREAD = 0.6;
/** A shoulder under weight stays this near to how it is bound on the chest (radians), or the vest gapes off the sleeve. */
const SHRUG = (13 * Math.PI) / 180;
/** ... and this near with the chest let down between the shoulder blades. */
const BLADE = (20 * Math.PI) / 180;
/** The fingers of a hand that is leant on: a little bent, and spread. */
const LEANT = [0.3, 0.15, 0.14, 0.14, 0.15, 0.17];
const [UPPER, CLAVICLE] = [EXTRA.indexOf("upperChest"), EXTRA.indexOf("clavicleL")];
const SIDES = [0, 1] as const;

interface Lean {
  readonly arms: readonly [Leaning, Leaning];
  /** How far the body is there for each hand (0..1), eased slower than the hand. */
  readonly body: [number, number];
}
const [spot, flat] = [new Vector3(), new Quaternion()];
const leans = new WeakMap<CharacterRig, Lean>();
const free = (): Leaning => ({ k: 0, shows: 1, gone: false, at: new Vector3(), flat: new Quaternion(), drawn: new Vector3(), lies: false, bore: false, moved: false, step: null, from: new Vector3(), fromFlat: new Quaternion(), heel: HEEL, round: null, wound: null });
const goTo = (now: number, to: number, most: number): number => now + Math.min(most, Math.max(-most, to - now));

/** Turns the back on over the hips by `turn` radians about `axis` of the body's frame, `up` of the way from level to sitting. */
const bow = ({ turns }: FullShown, axis: Vector3, turn: number, up: number): void =>
  BOWS[0].forEach((level, i) => Quaternion.RotationAxis(axis, turn * (level + (BOWS[1][i]! - level) * up)).multiplyToRef(turns[i]!, turns[i]!));

/** Takes the collar bones `w` of the way back to within `most` of the chest: the arm keeps its turn. */
const settle = ({ turns }: FullShown, side: 0 | 1, w: number, most = SHRUG): void => {
  if (w <= 0) return;
  const at = turns[CLAVICLE + side]!;
  const own = Quaternion.Inverse(turns[UPPER]!).multiply(at);
  const angle = 2 * Math.acos(Math.min(1, Math.abs(own.w)));
  if (angle > most) turns[UPPER]!.multiplyToRef(Quaternion.Slerp(Quaternion.Identity(), own, 1 + (most / angle - 1) * w), at);
};

/** Lets the chest down between the shoulder blades, `by` metres and as far as `BLADE` lets it: the arm's joint goes to the ground under a chest and a head that stay up. */
const blade = (rig: CharacterRig, shown: FullShown, body: FullBody, side: 0 | 1, by: number): void => {
  if (by <= 1e-4) return;
  const at = shown.turns[CLAVICLE + side]!;
  const arm = body.arm[side].applyRotationQuaternion(at);
  const down = new Vector3(0, -1, 0).applyRotationQuaternion(Quaternion.Inverse(bodyOnGround(rig).turn));
  const axis = Vector3.Cross(arm, down);
  if (axis.lengthSquared() < 1e-8) return;
  Quaternion.RotationAxis(axis.normalize(), Math.min(2 * BLADE, by / arm.length())).multiplyToRef(at, at);
  settle(shown, side, 1, BLADE);
};

/** How far the back is up (0 level .. 1 sitting). */
const uprightOf = (rig: CharacterRig, { turns }: FullShown): number => smooth((Vector3.Up().applyRotationQuaternion(rotationOf(rig.body).multiply(turns[UPPER]!)).y - 0.3) / 0.4);

/** The body down to the hands, `ready` of the way for each. */
const reachDown = (rig: CharacterRig, shown: FullShown, body: FullBody, arms: readonly Leaning[], ready: readonly number[]): void => {
  const shoulder = (side: 0 | 1): Vector3 => handAt(rig, side, shoulderJoint(rig, body, side)).shoulder;
  const lackOf = (side: 0 | 1, at = shoulder(side)): number => {
    const l = shortOf(rig, side, at, arms[side]!);
    return l.short - HEELS * l.heel;
  };
  const lacks = SIDES.map((side) => lackOf(side));
  const alone = arms.some((a) => a.k <= 0);
  const before = bodyOnGround(rig);
  const room = Math.min(alone ? SINK_ALONE : SINK, before.at.y + by(body.hips, before.turn).y - HIP, ...SIDES.map((side) => kneeOf(rig, body, side).y - KNEE));
  const sinks = lacks.map((short) => Math.max(0, Math.min(short, room)));
  const sunk = Math.max(...sinks.map((s, i) => s * ready[i]!));
  sinkHips(rig, shown, sunk);
  for (const side of SIDES) blade(rig, shown, body, side, (lacks[side]! - sinks[side]!) * ready[side]!);
  const rest = SIDES.map((side) => Math.max(0, lackOf(side) - sinks[side]! + sunk));

  // The way of the bow is the one that takes the shoulders down.
  const { turn: turned, at: from } = bodyOnGround(rig);
  const hips = by(body.hips, turned).addInPlace(from);
  const was = SIDES.map(shoulder);
  const up = uprightOf(rig, shown);
  const most = BOW[0] + (BOW[1] - BOW[0]) * up;
  const to = was.reduce((sum, s, i) => sum.addInPlace(s.subtract(hips).scaleInPlace(rest[i]! * ready[i]!)), new Vector3());
  const axis = Vector3.Cross(Vector3.UpReadOnly, to);
  if (axis.length() > 1e-6) {
    by(axis.normalize(), Quaternion.Inverse(turned)).normalizeToRef(axis);
    // The further it bows the faster the shoulders come down, so what it lacks is looked at again after each go.
    let [on, bows]: [number, number[]] = [0, [0, 0]];
    for (let i = 0; i < TIMES; i++) {
      const before = SIDES.map(shoulder);
      bow(shown, axis, TRY, up);
      const falls = SIDES.map((side) => (before[side]!.y - shoulder(side).y) / TRY);
      const at = on;
      bows = SIDES.map((side) => {
        const lacking = rest[side]! > 0 ? lackOf(side, before[side]!) - sinks[side]! + sunk : 0;
        return rest[side]! > 0 ? Math.min(most, Math.max(0, at + (lacking / Math.max(LEVER, falls[side]!)) * smooth(falls[side]! / LEVER - 0.5))) : 0;
      });
      on = Math.max(...bows);
      bow(shown, axis, on - at - TRY, up);
    }
    bow(shown, axis, Math.max(...bows.map((b, i) => b * ready[i]!)) - on, up);
  }
};

/** Lays down the hands that carry weight and takes the others out of the ground, after the feet (`fullFeet`), which move the body. */
const fullHands = (rig: CharacterRig, dt: number): void => {
  const shown = fullShown(rig);
  const body = fullBodyOf(rig);
  if (!shown || !body || !rig.reach || rig.dying !== null) return;
  // A pose without the clip's shoulders has the arms its own way.
  const shows = Math.max(...shown.w.slice(CLAVICLE, CLAVICLE + 2));
  if (shows < 1e-3) return void leans.delete(rig);
  const lean = leans.get(rig) ?? { arms: [free(), free()] as const, body: [0, 0] as [number, number] };
  const { arms } = lean;
  for (const side of SIDES) settle(shown, side, smooth(Math.min(shows, Math.max(...lean.body))));
  for (const { lies, at, drawn } of arms) if (lies) drawnOnGround(rig, at.copyFrom(drawn), true);
  const clip = SIDES.map((side) => handAt(rig, side, shoulderJoint(rig, body, side))) as [Hand, Hand];
  /** What of the weight the clip has on each hand; once held back on the way up however much of the clip shows. */
  const cut = heldBack(rig) !== null;
  const weight = SIDES.map((side) => shown.holds[side] / (cut ? Math.max(1e-3, shown.w[CLAVICLE + side]!) : 1));
  const holds = clip.map(({ wrist }, i) => (wrist.y > HIGH && !cut ? 0 : Math.min(1, weight[i]! / DOWN_BY)));
  const inward = IN * (1 - uprightOf(rig, shown));
  let some = false;
  for (const side of SIDES) {
    const arm = arms[side];
    // Knocked out as it leans the clip goes sooner than a hand lets go: the hand and the body go with it, and are where they were once it is back.
    arm.shows = shows;
    if (holds[side]! <= 0) arm.gone = false;
    if (arm.k <= 0) arm.lies = arm.bore = false;
    else if (arm.lies && arms[side === 0 ? 1 : 0].k <= 0 && weight[side]! >= PEEL[0]) arm.bore = true;
    Vector3.LerpToRef(clip[side].wrist, clip[0].shoulder.add(clip[1].shoulder).scaleInPlace(0.5), inward, spot);
    flatOf(clip[side], flat);
    // On all fours it slides along with the body, sitting it is picked up.
    if (arm.lies) stepHand(arm, spot, flat, dt, uprightOf(rig, shown) > 0.5);
    else {
      arm.at.copyFrom(spot);
      arm.flat.copyFrom(flat);
      arm.step = null;
      arm.moved = false;
    }
    some ||= holds[side]! > 0 || arm.k > 0 || lean.body[side] > 0;
  }
  if (some) {
    leans.set(rig, lean);
    for (const side of SIDES) {
      const arm = arms[side];
      const peels = arm.bore ? smooth((PEEL[0] - weight[side]!) / (PEEL[0] - PEEL[1])) : 0;
      arm.heel = HEEL + (PEELS - HEEL) * peels;
    }
    reachDown(rig, shown, body, arms, lean.body.map((k) => smooth(Math.min(k, shows))));
    for (const side of SIDES) {
      const arm = arms[side];
      const leaves = arm.bore && weight[side]! < LEAVES;
      if (leaves) arm.gone = true;
      const to = arm.gone ? 0 : holds[side]!;
      arm.k = goTo(arm.k, to, (to > arm.k ? EASES : leaves ? OFF : LETS) * dt);
      lean.body[side] = goTo(lean.body[side], to, (to > lean.body[side] ? EASES : leaves ? UP : BACK) * dt);
    }
    const [left, right] = arms.map((a) => smooth(Math.min(a.k, shows))) as [number, number];
    layFingers(rig, [...LEANT, ...LEANT], left, right);
    [shown.spread[0], shown.spread[1]] = [SPREAD * left, SPREAD * right];
  } else leans.delete(rig);
  const stands = bodyOnGround(rig);
  const over = (p: Vector3): Vector3 => pointOnGround(rig, p, stands);
  const hips = by(body.hips, stands.turn).addInPlace(stands.at);
  for (const side of SIDES) {
    const arm = arms[side];
    const seat = { hips, hip: by(hipJoint(rig, body, side), stands.turn).addInPlace(stands.at), knee: over(kneeOf(rig, body, side)) };
    layHand(rig, handAt(rig, side, shoulderJoint(rig, body, side)), arm, seat, ROUND * dt);
    if (arm.lies) drawnOnGround(rig, arm.drawn.copyFrom(arm.at), false);
    if (fullClears(rig) && arm.k <= 0 && (rig.roll !== null || rig.knockedAt !== undefined || getsUp(rig))) offThigh(rig, handAt(rig, side, shoulderJoint(rig, body, side)), seat, over(ankleOf(rig, body, side)), Vector3.Up().applyRotationQuaternion(stands.turn.multiply(shown.turns[0]!)), shows);
  }
};

/** An elbow its file has bent goes straight and back so fast (of the way a second): faster, a wrist of the woken went over 13 cm in a frame of 1/30 s. */
const STRAIGHTENS = 4;

/** The feet and then the hands of a figure that shows every bone of its clip on the ground, after every pose of the frame. */
export const plantFull = (rig: CharacterRig, dt: number): void => {
  fullFeet(rig, dt);
  rollOnGround(rig, dt);
  // A landing's roll has the arms of the run over the clip's back (`upper-clips.ts`): their elbows stay out of the ground too.
  const body = inLandingRoll(rig) ? fullBodyOf(rig) : null;
  if (body) headOffGround(rig, Math.min(...SIDES.map((side) => handAt(rig, side, shoulderJoint(rig, body, side)).elbow.y)));
  else if (fullClears(rig)) headOffGround(rig, 0);
  const shown = fullShown(rig);
  if (shown) shown.straight = goTo(shown.straight, rig.roll !== null || Math.max(...shown.holds) > 0.05 ? 1 : 0, STRAIGHTENS * dt);
  // Its getting up stands still, and so do the hands and the body on them: woken, they go on from there with it (G-2237).
  fullHands(rig, heldBack(rig) === "now" ? 0 : dt);
  skirtOverLegs(rig, dt);
};
