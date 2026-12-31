import { Quaternion, Vector3 } from "../../babylon";
import { setTurn } from "../arm-clear";
import type { ArmSpot } from "../body-room";
import type { CharacterRig } from "../character-rig";
import { HAND_THICK, handSpots } from "../hand-spots";
import { bodyOnGround } from "./full-body";
import { rotationOf } from "./pose-lay";
import { fullClears } from "./full-share";

/*
 * The hands that carry weight (G-2252): getting up, the original leans on its fingertips and on the edge of a hand 14 to
 * 19 cm up, the palm 40 to 78° off the ground. As far as the clip has weight on a hand (`FullClip.holds`), it lies flat where
 * it came down and stays there, the elbow goes aside when the wrist would bend too far for it or the skirt is in its way, and
 * the forearm takes most of the hand's turn, or the wrist's skin winds up. Any other hand that got into the ground comes up
 * out of it. What the body does for them to reach is in `full-lean.ts`.
 */

/** The palm lies so far in the ground (m): the skin under it gives. */
const PRESSED = 0.003;
/** A wrist higher than this has nothing on the ground (m). */
export const HIGH = 0.3;
/** An arm goes no straighter than this of its length: its elbow stays some 23° bent under weight. */
const REACH = 0.98;
/** The wrist bends no further than this, and the elbow comes no nearer to the ground (radians, m). */
const [BEND, ELBOW] = [(75 * Math.PI) / 180, 0.06];
/** An elbow comes no nearer than this to the line of a thigh, whose skirt is about it, nor to the middle of the pelvis (m). */
const [SKIRT, SEAT] = [0.22, 0.3];
/** The way round the elbow may go, and the steps it is looked for in (radians). */
const [ROUND, STEP] = [(130 * Math.PI) / 180, (5 * Math.PI) / 180];
/** The forearm's share of the turn a hand is laid down by. */
const FORE = 0.6;
/** The heel of a hand that carries weight comes up so far as the arm gets too short, or its wrist bends more than `WRIST` (radians). */
export const HEEL = (17 * Math.PI) / 180;
const WRIST = (76 * Math.PI) / 180;
/** A hand coming down goes so much nearer to under the shoulder to lie flat, one that lies so much (m). */
const NEARER = [0.12, 0.02] as const;
/** Fingers that came down pointing aside go so far to ahead: as far as a hand on the ground may be off the clip's (radians). */
const AHEAD = (18 * Math.PI) / 180;

export const smooth = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const DOWN = new Vector3(0, -1, 0);
export const by = (v: Vector3, q: Quaternion): Vector3 => v.applyRotationQuaternion(q);
const between = (from: Vector3, to: Vector3): Quaternion => Quaternion.FromUnitVectorsToRef(from.normalizeToNew(), to.normalizeToNew(), new Quaternion());
/** Where the back of a hand hanging at rest looks: up once its arm is held out aside. */
const BACKS = ([-1, 1] as const).map((x) => by(Vector3.Up(), between(new Vector3(x, 0, 0), DOWN))) as [Vector3, Vector3];
/** How far `q` turns about the arm's length (radians). */
const windOf = (q: Quaternion): number => {
  const a = 2 * Math.atan2(q.y, q.w);
  return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a;
};

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** What one arm of a figure does with its weight from frame to frame. */
export interface Leaning {
  /** How much of the hand lies down (0..1), as it goes there evenly in time. */
  k: number;
  /** How much of the clip shows (0..1): no more of the hand lies down. */
  shows: number;
  /** It has let go: off the ground until the clip has no weight on the hand either. */
  gone: boolean;
  /** Where the wrist is on the ground and how the hand is turned lying flat there; it stays so once the hand is all down (`lies`). */
  readonly at: Vector3;
  readonly flat: Quaternion;
  /** `at` as it is drawn (`drawnOnGround`). */
  readonly drawn: Vector3;
  lies: boolean;
  /** Has had all the weight alone since it came to lie: only then does less of it mean it goes. */
  bore: boolean;
  /** It was put down anew once: a hand is not picked up again and again. */
  moved: boolean;
  /** Put down anew: how far it is on its way there (0..1), and where it came from; null: it stays. */
  step: number | null;
  readonly from: Vector3;
  readonly fromFlat: Quaternion;
  /** How far its heel may come up (radians): `HEEL`, further as a hand that leans alone gives up its weight. */
  heel: number;
  /** How far round the elbow has gone, and how far the hand is wound against the arm (radians); null: from anywhere. */
  round: number | null;
  wound: number | null;
}

/** A free arm is no nearer than these to the lines of a thigh and a shin it rests on and of the belly over the hips, which goes so far up (m): the two are so thick there, trousers and sleeve. */
const [REST, SHIN, BELLY, WAIST] = [0.13, 0.12, 0.17, 0.22];
/** How often the push is gone over, and how far the palm's end is from the wrist (m). */
const [GOES, PALM] = [5, 0.09];
/** Takes a free forearm that lies in a thigh off it, the arm turning about its shoulder: sitting up, the clip leans it on a thinner leg. */
export const offThigh = (rig: CharacterRig, { side, chest, upperTurn, foreTurn, shoulder, elbow, wrist }: Hand, { hips, hip, knee }: Seat, ankle: Vector3, up: Vector3, shows: number): void => {
  const lines = [[hip, knee.subtract(hip), REST], [knee, ankle.subtract(knee), SHIN], [hips, up.scale(WAIST), BELLY]] as const;
  const palm = by(DOWN, foreTurn.multiply(rotationOf(side === 0 ? rig.wristL : rig.wristR))).scaleInPlace(PALM);
  const spots = [elbow, Vector3.Center(elbow, wrist), wrist, wrist.add(palm)].map((p) => p.clone());
  const turned = new Quaternion();
  for (let i = 0; i < GOES; i++) {
    let deep = 1e-3;
    let push: Quaternion | null = null;
    for (const [from, along, thick] of lines) for (const p of spots) {
      const t = Math.min(1, Math.max(0, Vector3.Dot(p.subtract(from), along) / along.lengthSquared()));
      const off = p.subtract(from.add(along.scale(t)));
      const far = off.length();
      const lacks = thick - far;
      if (lacks <= deep || far < 1e-3) continue;
      const arm = p.subtract(shoulder);
      deep = lacks;
      push = between(arm, arm.add(off.scale(lacks / far)));
    }
    if (!push) break;
    push.multiplyToRef(turned, turned);
    for (const p of spots) p.subtractInPlace(shoulder).applyRotationQuaternionInPlace(push).addInPlace(shoulder);
  }
  if (Math.abs(turned.w) > 1 - 1e-9) return;
  const to = Quaternion.Slerp(Quaternion.Identity(), turned, shows).multiply(upperTurn);
  setTurn(side === 0 ? rig.armL : rig.armR, Quaternion.Inverse(chest).multiply(to));
};

/** What the elbow of a hand on the ground keeps off: the middle of the pelvis and the hip and the knee of its side. */
interface Seat {
  readonly hips: Vector3;
  readonly hip: Vector3;
  readonly knee: Vector3;
}
/** How far `p` is from the line from `a` to `b`. */
const offLine = (p: Vector3, a: Vector3, b: Vector3): number => {
  const along = b.subtract(a);
  const t = Math.min(1, Math.max(0, Vector3.Dot(p.subtract(a), along) / along.lengthSquared()));
  return Vector3.Distance(p, a.add(along.scaleInPlace(t)));
};

/** How far round from the way it bends now (`now`) the elbow of an arm from `shoulder` to `wrist` goes for the wrist, the ground and the skirt, and where that is. */
const elbowFor = (shoulder: Vector3, wrist: Vector3, now: Vector3, upper: number, fore: number, fingers: Vector3, seat: Seat): { readonly best: number; readonly at: (turn: number) => Vector3 } => {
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
    const near = Math.max(0, SKIRT - offLine(elbow, seat.hip, seat.knee), SEAT - Vector3.Distance(elbow, seat.hips));
    const cost = 0.05 * turn ** 2 + Math.max(0, bend - BEND) ** 2 + (10 * Math.max(0, ELBOW - elbow.y)) ** 2 + (25 * near) ** 2;
    if (cost < least) [best, least] = [turn, cost];
  }
  return { best, at };
};

/** The elbow of a hand on its way down stays so high (m), and how often the way round for it is halved: a broad man's forearm went 6 cm into the ground as he propped himself up. */
const [GROUND, HALVES] = [0.05, 8];
/** So far round that the elbow of a hand on its way down is not in the ground, from `round` on towards the best way. */
const offGround = ({ best, at }: ReturnType<typeof elbowFor>, round: number): number => {
  if (at(round).y >= GROUND) return round;
  let [low, high] = [round, best];
  for (let i = 0; i < HALVES; i++) {
    const middle = (low + high) / 2;
    if (at(middle).y < GROUND) low = middle;
    else high = middle;
  }
  return high;
};

/** An arm as its clip has it, over the ground (`bodyOnGround`). */
export interface Hand {
  readonly side: 0 | 1;
  readonly chest: Quaternion;
  readonly upperTurn: Quaternion;
  readonly foreTurn: Quaternion;
  readonly handTurn: Quaternion;
  readonly shoulder: Vector3;
  readonly elbow: Vector3;
  readonly wrist: Vector3;
}
export const handAt = (rig: CharacterRig, side: 0 | 1, shoulderIn: Vector3): Hand => {
  const { reach } = rig;
  const [arm, fore, hand] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  const { turn: body, at } = bodyOnGround(rig);
  const chest = rig.chest ? body.multiply(rotationOf(rig.chest)) : body;
  const upperTurn = chest.multiply(rotationOf(arm));
  const foreTurn = upperTurn.multiply(rotationOf(fore));
  const handTurn = foreTurn.multiply(rotationOf(hand));
  const shoulder = by(shoulderIn, body).addInPlace(at);
  const elbow = shoulder.add(by(new Vector3(0, -reach!.upper, 0), upperTurn));
  const wrist = elbow.add(by(new Vector3(0, -reach!.fore, 0), foreTurn));
  return { side, chest, upperTurn, foreTurn, handTurn, shoulder, elbow, wrist };
};

/** The hand lying flat the way its fingers come down, a little more ahead when that is aside. */
export const flatOf = ({ side, handTurn }: Hand, out: Quaternion): void => {
  between(by(BACKS[side], handTurn), Vector3.Up()).multiplyToRef(handTurn, out);
  const fingers = by(DOWN, out);
  const yaw = Math.atan2(fingers.x, fingers.z);
  const aside = Math.sin(yaw) ** 2;
  Quaternion.RotationAxis(Vector3.UpReadOnly, -Math.sign(yaw) * Math.min(Math.abs(yaw), AHEAD * aside)).multiplyToRef(out, out);
};
/** How high the wrist of a hand turned so is with its lowest point on the ground. */
const highOf = (rig: CharacterRig, side: 0 | 1, turn: Quaternion): number => {
  const sign = side === 0 ? -1 : 1;
  const spot = (v: ArmSpot): number => by(new Vector3(v.out * sign, -v.down, v.ahead), turn).y;
  return HAND_THICK - PRESSED - Math.min(0, ...handSpots(rig, side, rig.armsOut.room?.arm.hand ?? 2 * rig.reach!.palm.length(), []).map(spot));
};
/** A flat hand with its heel `up` radians off the ground. */
const heelUp = (flat: Quaternion, up: number): Quaternion => (up <= 0 ? flat : Quaternion.RotationAxis(Vector3.Cross(by(DOWN, flat), DOWN).normalize(), up).multiply(flat));

const longOf = (rig: CharacterRig): number => REACH * (rig.reach!.upper + rig.reach!.fore);
/** How much too high the shoulder is for a wrist `high` over its place or `nearer` to under the shoulder (m, negative: it reaches). */
const over = (rig: CharacterRig, shoulder: Vector3, on: Leaning, high: number, nearer: number): number =>
  shoulder.y - high - Math.sqrt(Math.max(0, longOf(rig) ** 2 - Math.max(0, Math.hypot(on.at.x - shoulder.x, on.at.z - shoulder.z) - nearer) ** 2));
/** How much too high the shoulder is for the hand to lie flat, and how much of that its heel makes up for. */
export const shortOf = (rig: CharacterRig, side: 0 | 1, shoulder: Vector3, on: Leaning): { readonly short: number; readonly heel: number } => {
  const flat = highOf(rig, side, on.flat);
  const short = over(rig, shoulder, on, flat, NEARER[on.lies ? 1 : 0]);
  return { short, heel: highOf(rig, side, heelUp(on.flat, on.heel)) - flat };
};

/** With the clip's hand so far from where hers lies (m) hers is put down anew towards it, no further than so (m: the wrist would bend too far), over so many seconds and so high over the ground at the most (m). */
const [AWAY, REACHES, STEPS, OVER] = [0.045, 0.16, 0.42, 0.035];
/** Takes a hand that lies on to where its clip has it by now (`at`, `flat`), when that is too far off: the original slides on its fingertips, a flat hand is picked up and put down. */
export const stepHand = (on: Leaning, at: Vector3, flat: Quaternion, dt: number, may: boolean): void => {
  if (on.step === null) {
    if (!may || on.moved || on.k < 1 || Math.hypot(at.x - on.at.x, at.z - on.at.z) < AWAY) return;
    on.step = 0;
    on.moved = true;
    on.from.copyFrom(on.at);
    on.fromFlat.copyFrom(on.flat);
  }
  on.step = Math.min(1, on.step + dt / STEPS);
  const k = smooth(on.step);
  Vector3.LerpToRef(on.from, at, k * Math.min(1, REACHES / Math.max(1e-6, Math.hypot(at.x - on.from.x, at.z - on.from.z))), on.at);
  Quaternion.SlerpToRef(on.fromFlat, flat, k, on.flat);
  if (on.step >= 1) on.step = null;
};
const overOf = (on: Leaning): number => (on.step === null ? 0 : OVER * Math.sin(Math.PI * on.step) ** 2);

/** Where the wrist of a hand `w` of the way down with its heel `up` is, and how the hand is turned. */
const wristFor = (rig: CharacterRig, { side, handTurn, shoulder, wrist }: Hand, on: Leaning, w: number, up: number): { readonly to: Vector3; readonly turn: Quaternion } => {
  const turn = w > 0 ? Quaternion.Slerp(handTurn, heelUp(on.flat, up), w) : handTurn;
  const under = highOf(rig, side, turn) + w * overOf(on);
  const to = new Vector3(wrist.x + (on.at.x - wrist.x) * w, Math.max(wrist.y + (under - wrist.y) * w, under), wrist.z + (on.at.z - wrist.z) * w);
  if (w <= 0 && to.y - wrist.y < 1e-4) return { to, turn };
  // Too far for the arm all the same: nearer to under the shoulder.
  const long = longOf(rig);
  const [dx, dz, dy] = [to.x - shoulder.x, to.z - shoulder.z, to.y - shoulder.y];
  const near = Math.min(1, Math.sqrt(Math.max(0, long ** 2 - dy ** 2)) / Math.max(1e-6, Math.hypot(dx, dz)));
  return { to: to.set(shoulder.x + dx * near, shoulder.y + Math.max(-long, dy), shoulder.z + dz * near), turn };
};

/** Lays a hand down as far as `on` has it, and takes one with no weight out of the ground; `fast`: the furthest the elbow goes round this frame (radians). */
export const layHand = (rig: CharacterRig, hold: Hand, on: Leaning, seat: Seat, fast: number): void => {
  const { reach } = rig;
  const { side, chest, upperTurn, foreTurn, shoulder, elbow, wrist } = hold;
  const [arm, fore, hand] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  const w = smooth(Math.min(on.k, on.shows));
  if (w <= 0) on.round = on.wound = null;
  if (w <= 0 && wrist.y > HIGH) return;
  // The heel comes up for a short arm, then for a wrist that bends too far all the same.
  let up = 0;
  if (w > 0) {
    const { short, heel } = shortOf(rig, side, shoulder, on);
    up = Math.min(on.heel, Math.max(0, (on.heel * short) / Math.max(1e-6, heel)));
  }
  let laid = wristFor(rig, hold, on, w, up);
  if (w <= 0 && laid.to.y - wrist.y < 1e-4) return;
  const elbowOf = ({ to, turn }: typeof laid): ReturnType<typeof elbowFor> => elbowFor(shoulder, to, elbow, reach!.upper, reach!.fore, by(DOWN, turn), seat);
  let bends = elbowOf(laid);
  on.round = on.round === null ? bends.best : on.round + Math.min(fast, Math.max(-fast, bends.best - on.round));
  if (w > 0) {
    const along = laid.to.subtract(bends.at(on.round * w)).normalize();
    const over = Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(along, by(DOWN, on.flat))))) - up - WRIST;
    if (over > 0) {
      laid = wristFor(rig, hold, on, w, Math.min(on.heel, up + over));
      bends = elbowOf(laid);
    }
  }
  const { to, turn } = laid;
  on.lies ||= on.k >= 1;
  // It slides there as the arm draws it, and does not go back.
  if (on.lies && w >= 1 && on.step === null) on.at.copyFrom(to);
  const bent = bends.at(fullClears(rig) ? offGround(bends, on.round * w) : on.round * w);
  const upperTo = between(elbow.subtract(shoulder), bent.subtract(shoulder)).multiply(upperTurn);
  const carried = between(wrist.subtract(elbow), to.subtract(bent)).multiply(foreTurn);
  const winds = windOf(Quaternion.Inverse(carried).multiply(turn)) - windOf(rotationOf(hand));
  on.wound = on.wound === null ? wrap(winds) : on.wound + wrap(winds - on.wound);
  const foreTo = carried.multiply(Quaternion.RotationAxis(Vector3.UpReadOnly, FORE * on.wound));
  setTurn(arm, Quaternion.Inverse(chest).multiply(upperTo));
  setTurn(fore, Quaternion.Inverse(upperTo).multiply(foreTo));
  setTurn(hand, Quaternion.Inverse(foreTo).multiply(turn));
};
