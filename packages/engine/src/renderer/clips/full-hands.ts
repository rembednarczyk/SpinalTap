import { Quaternion, Vector3 } from "../../babylon";
import { setTurn } from "../arm-clear";
import type { ArmSpot } from "../body-room";
import type { CharacterRig } from "../character-rig";
import { layFingers } from "../finger-pose";
import { HAND_THICK, handSpots } from "../hand-spots";
import { fullBodyOf, shoulderJoint } from "./full-body";
import { fullFeet } from "./full-feet";
import { EXTRA, fullShown } from "./full-pose";
import { rotationOf } from "./pose-lay";

/*
 * The hands that carry weight (G-2252): getting up, the original leans on its fingertips and on the edge of a hand 14 to
 * 19 cm up, the palm 40 to 78° off the ground. As far as the clip has weight on a hand (`FullClip.holds`), it lies flat where
 * it is, the elbow goes aside when the wrist would bend too far for it, and the forearm takes most of the hand's turn, or
 * the wrist's skin winds up. Any other hand that got into the ground comes up out of it.
 */

/** So much of the weight and the hand is all down (0..1). */
const DOWN_BY = 0.6;
/** The palm lies so far in the ground (m): the skin under it gives. */
const PRESSED = 0.003;
/** A wrist higher than this has nothing on the ground (m). */
const HIGH = 0.3;
/** An arm goes no straighter than this of its length. */
const REACH = 0.99;
/** The wrist bends no further than this, and the elbow comes no nearer to the ground (radians, m). */
const [BEND, ELBOW] = [(70 * Math.PI) / 180, 0.06];
/** The way round the elbow may go, and the steps it is looked for in (radians). */
const [ROUND, STEP] = [(130 * Math.PI) / 180, (5 * Math.PI) / 180];
/** The forearm's share of the turn a hand is laid down by. */
const FORE = 0.6;
/** A hand comes so much nearer to under the shoulder before it lies less flat or the back bows for it (m): her arms are the shorter. */
const NEARER = 0.12;
/** A hand comes down and lets go no faster than this (of its weight a second). */
const EASES = 5;
/** How near the most a hand lies down that the arm still reaches is looked for. */
const HALVES = 6;
/** How far each of `EXTRA` goes with a bow: the pelvis stays, the neck half way, the collar bones with the upper chest. */
const BOWS = [0, 0.4, 0.7, 1, 0.6, 1, 1] as const;
/** The furthest bow (radians), the one tried to see how fast the shoulders come down, the least they do for it (m a radian), and how often it is gone over. */
const [MOST, TRY, LEVER, BOW_TIMES] = [(25 * Math.PI) / 180, 0.05, 0.1, 2];
/** The fingers of a hand that is leant on: nearly straight, the little one the most bent. */
const LEANT = [0.35, 0.15, 0.1, 0.1, 0.12, 0.16];

const smooth = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const CLAVICLE = EXTRA.indexOf("clavicleL");
const DOWN = new Vector3(0, -1, 0);
const by = (v: Vector3, q: Quaternion): Vector3 => v.applyRotationQuaternion(q);
const between = (from: Vector3, to: Vector3): Quaternion => Quaternion.FromUnitVectorsToRef(from.normalizeToNew(), to.normalizeToNew(), new Quaternion());
/** Where the back of a hand hanging at rest looks: up once its arm is held out aside. */
const BACKS = ([-1, 1] as const).map((x) => by(Vector3.Up(), between(new Vector3(x, 0, 0), DOWN))) as [Vector3, Vector3];
/** How far `q` turns about the arm's length (radians). */
const windOf = (q: Quaternion): number => {
  const a = 2 * Math.atan2(q.y, q.w);
  return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a;
};

/** The elbow of an arm from `shoulder` to `wrist`, as near to the way it bends now (`now`) as the wrist and the ground let it. */
const elbowFor = (shoulder: Vector3, wrist: Vector3, now: Vector3, upper: number, fore: number, fingers: Vector3, w: number): Vector3 => {
  const axis = wrist.subtract(shoulder);
  const far = axis.length();
  axis.scaleInPlace(1 / far);
  const a = (upper ** 2 - fore ** 2 + far ** 2) / (2 * far);
  const out = now.subtract(shoulder);
  out.subtractInPlace(axis.scale(Vector3.Dot(out, axis)));
  if (out.lengthSquared() < 1e-8) out.copyFrom(Vector3.Cross(axis, fingers));
  out.normalize().scaleInPlace(Math.sqrt(Math.max(0, upper ** 2 - a ** 2)));
  const middle = shoulder.add(axis.scale(a));
  const at = (turn: number): Vector3 => middle.add(by(out, Quaternion.RotationAxis(axis, turn)));
  let [best, least] = [0, Infinity];
  for (let turn = -ROUND; turn <= ROUND + 1e-6; turn += STEP) {
    const elbow = at(turn);
    const bend = Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(wrist.subtract(elbow).scaleInPlace(1 / fore), fingers))));
    const cost = 0.05 * turn ** 2 + Math.max(0, bend - BEND) ** 2 + (10 * Math.max(0, ELBOW - elbow.y)) ** 2;
    if (cost < least) [best, least] = [turn, cost];
  }
  return at(best * w);
};

/** An arm as its clip has it, in the root's frame, and the hand that is laid down. */
interface Hand {
  readonly side: 0 | 1;
  /** How much of it lies down. */
  readonly w: number;
  readonly chest: Quaternion;
  readonly upperTurn: Quaternion;
  readonly foreTurn: Quaternion;
  readonly handTurn: Quaternion;
  readonly shoulder: Vector3;
  readonly elbow: Vector3;
  readonly wrist: Vector3;
  /** Over which place of the ground the wrist is to be: where it was before the back bowed. */
  readonly over: Vector3;
}
const handAt = (rig: CharacterRig, side: 0 | 1, shoulderIn: Vector3, holds: number, before?: Hand): Hand => {
  const { reach } = rig;
  const [arm, fore, hand] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  const body = rotationOf(rig.body);
  const chest = rig.chest ? body.multiply(rotationOf(rig.chest)) : body;
  const upperTurn = chest.multiply(rotationOf(arm));
  const foreTurn = upperTurn.multiply(rotationOf(fore));
  const handTurn = foreTurn.multiply(rotationOf(hand));
  const shoulder = by(shoulderIn, body).addInPlace(rig.body.position);
  const elbow = shoulder.add(by(new Vector3(0, -reach!.upper, 0), upperTurn));
  const wrist = elbow.add(by(new Vector3(0, -reach!.fore, 0), foreTurn));
  const w = before?.w ?? (wrist.y > HIGH ? 0 : smooth(holds / DOWN_BY));
  return { side, w, chest, upperTurn, foreTurn, handTurn, shoulder, elbow, wrist, over: before ? Vector3.Lerp(wrist, before.over, w) : wrist };
};

/** The hand `w` of the way down: its turn, and how high its wrist is then. */
const downAt = (rig: CharacterRig, { side, handTurn, wrist }: Hand, w: number): { readonly turn: Quaternion; readonly high: number } => {
  const turn = Quaternion.Slerp(Quaternion.Identity(), between(by(BACKS[side], handTurn), Vector3.Up()), w).multiply(handTurn);
  const sign = side === 0 ? -1 : 1;
  const spot = (v: ArmSpot): number => by(new Vector3(v.out * sign, -v.down, v.ahead), turn).y;
  const under = HAND_THICK - PRESSED - Math.min(0, ...handSpots(rig, side, rig.armsOut.room?.arm.hand ?? 2 * rig.reach!.palm.length(), []).map(spot));
  return { turn, high: under };
};
const longOf = (rig: CharacterRig): number => REACH * (rig.reach!.upper + rig.reach!.fore);
/** How much too high the shoulder is for a wrist at `high` over where it is now or a little nearer to under the shoulder (m, negative: it reaches). */
const shortOf = (rig: CharacterRig, { shoulder, over }: Hand, high: number): number =>
  shoulder.y - high - Math.sqrt(Math.max(0, longOf(rig) ** 2 - Math.max(0, Math.hypot(over.x - shoulder.x, over.z - shoulder.z) - NEARER) ** 2));

const layHand = (rig: CharacterRig, hold: Hand): void => {
  const { reach } = rig;
  const { side, w, chest, upperTurn, foreTurn, shoulder, elbow, wrist, over } = hold;
  const [arm, fore, hand] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  if (w <= 0 && wrist.y > HIGH) return;
  // As flat as the arm reaches: from there on it comes up onto its fingers, as its clip has it.
  let down = downAt(rig, hold, w);
  if (w > 0 && shortOf(rig, hold, down.high) > 0) {
    let [some, all] = [0, w];
    for (let i = 0; i < HALVES; i++) {
      const half = (some + all) / 2;
      down = downAt(rig, hold, half);
      if (shortOf(rig, hold, down.high) > 0) all = half;
      else some = half;
    }
    down = downAt(rig, hold, some);
  }
  const { turn: flat, high: under } = down;
  const high = Math.max(wrist.y + (under - wrist.y) * w, under);
  if (w <= 0 && high - wrist.y < 1e-4) return;
  const to = new Vector3(over.x, high, over.z);
  // Too far for the arm all the same: nearer to under the shoulder.
  const long = longOf(rig);
  const [dx, dz, dy] = [to.x - shoulder.x, to.z - shoulder.z, to.y - shoulder.y];
  const most = Math.sqrt(Math.max(0, long ** 2 - dy ** 2));
  const near = Math.min(1, most / Math.max(1e-6, Math.hypot(dx, dz)));
  to.set(shoulder.x + dx * near, shoulder.y + Math.max(-long, dy), shoulder.z + dz * near);

  const bent = elbowFor(shoulder, to, elbow, reach!.upper, reach!.fore, by(DOWN, flat), w);
  const upperTo = between(elbow.subtract(shoulder), bent.subtract(shoulder)).multiply(upperTurn);
  const carried = between(wrist.subtract(elbow), to.subtract(bent)).multiply(foreTurn);
  const wound = windOf(Quaternion.Inverse(carried).multiply(flat)) - windOf(rotationOf(hand));
  const foreTo = carried.multiply(Quaternion.RotationAxis(Vector3.UpReadOnly, FORE * wound));
  setTurn(arm, Quaternion.Inverse(chest).multiply(upperTo));
  setTurn(fore, Quaternion.Inverse(upperTo).multiply(foreTo));
  setTurn(hand, Quaternion.Inverse(foreTo).multiply(flat));
};

/** Turns the back on over the hips by `turn` radians about `axis` of the body's frame. */
const bow = (rig: CharacterRig, axis: Vector3, turn: number): void => {
  const { turns } = fullShown(rig)!;
  BOWS.forEach((share, i) => share && Quaternion.RotationAxis(axis, turn * share).multiplyToRef(turns[i]!, turns[i]!));
};
/** Bows the back the way that takes the shoulders down to hands they are too high for: her arms are shorter for her legs than the original's. */
const bowDown = (rig: CharacterRig, hips: Vector3, hands: () => readonly Hand[]): void => {
  const lack = (h: Hand): number => (h.w > 0 ? h.w * Math.max(0, shortOf(rig, h, downAt(rig, h, 1).high)) : 0);
  const body = rotationOf(rig.body);
  const over = by(hips, body).addInPlace(rig.body.position);
  let bowed = 0;
  for (let i = 0; i < BOW_TIMES; i++) {
    const now = hands();
    const most = now.reduce((a, b) => (lack(b) > lack(a) ? b : a));
    const short = lack(most);
    if (short < 1e-3) return;
    const to = now.reduce((sum, h) => sum.addInPlace(h.shoulder.subtract(over).scaleInPlace(lack(h))), new Vector3());
    const axis = Vector3.Cross(Vector3.UpReadOnly, to);
    if (axis.length() < LEVER * short) return;
    by(axis.normalize(), Quaternion.Inverse(body)).normalizeToRef(axis);
    bow(rig, axis, TRY);
    const falls = (most.shoulder.y - hands()[most.side]!.shoulder.y) / TRY;
    const on = falls < LEVER ? 0 : Math.min(MOST - bowed, short / falls);
    bow(rig, axis, on - TRY);
    bowed += on;
  }
};

/** How much each figure's hands carry as shown. */
const leant = new WeakMap<CharacterRig, [number, number]>();
/** Lays down the hands that carry weight and takes the others out of the ground, after the feet (`fullFeet`), which move the body. */
const fullHands = (rig: CharacterRig, dt: number): void => {
  const shown = fullShown(rig);
  const body = fullBodyOf(rig);
  if (!shown || !body || !rig.reach || rig.dying !== null) return;
  const kept = leant.get(rig) ?? [0, 0];
  const holds = shown.holds.map((h, i) => Math.max(kept[i]! - EASES * dt, Math.min(kept[i]! + EASES * dt, h))) as [number, number];
  if (holds[0] > 0 || holds[1] > 0) leant.set(rig, holds);
  else leant.delete(rig);
  const [left, right] = holds.map((h) => smooth(h / DOWN_BY)) as [number, number];
  // A pose without the clip's shoulders has the arms its own way.
  if (Math.max(...shown.w.slice(CLAVICLE, CLAVICLE + 2)) < 1e-3) return;
  let before: readonly Hand[] = [];
  const hands = (): readonly Hand[] => ([0, 1] as const).map((side) => handAt(rig, side, shoulderJoint(rig, body, side), holds[side], before[side]));
  before = hands();
  if (left > 0 || right > 0) {
    layFingers(rig, [...LEANT, ...LEANT], left, right);
    bowDown(rig, body.hips, hands);
  }
  for (const hold of hands()) layHand(rig, hold);
};

/** The feet and then the hands of a figure that shows every bone of its clip on the ground, after every pose of the frame. */
export const plantFull = (rig: CharacterRig, dt: number): void => {
  fullFeet(rig);
  fullHands(rig, dt);
};
