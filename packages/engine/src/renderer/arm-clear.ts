import { Quaternion, Vector3 } from "../babylon";
import type { SkirtPanel } from "./skirt-sides";
import { BAG } from "./carried-load";
import type { ArmSpot, BodyRoom } from "./body-room";
import type { CharacterRig } from "./character-rig";
import { HAND_SPOTS, HAND_THICK, handSpots } from "./hand-spots";

/*
 * The last word on a free arm's pose. One that hangs is held by the body as people hold theirs (G-2104): no further
 * out than its elbow, its forearm and its hand need where they are in the stride now, the forearm back in to the
 * thigh. Then what a clip, an activity, a wound or a blow left of an arm inside the body or the clothes comes out of
 * them (G-2097): one of its few spots (`ArmSpot`) nearer to the body (`body-room.ts`) than the arm is thick turns
 * the whole arm about its shoulder until it is not.
 */

const E = (k: string, d: number): number => +(process.env[k] ?? d);
/** Turning one point out may turn another in: the arm is gone over this often. */
const SWEEPS = 3;
/** An arm that does not hang keeps this much more room (m): a loose sleeve on it lies any way round. */
const TOUCH = { hand: E("TH", 0.005), fore: E("TF", 0.018) } as const;
/** An arm turns out by no more at a time (radians), and no faster (radians a second). */
const [MOST_TURN, FASTEST] = [0.5, E("FAST", 6)];
/** Slower than this (m/s) it stands, more so the slower. */
const STANDING = 0.6;
/** How fast an arm that comes free or is taken goes over (per second). */
const EASE = 8;
/** How fast an arm turns out of the body and back in (per second). */
const [OUT, BACK] = [E("ATAK", 40), E("WROC", 4)];

/** A hanging arm's room to the clothes (m): the forearm's sleeve lies on them, the hand passes a finger off. */
const ROOM = { fore: E("ROOMA", 0.003), hand: E("ROOMH", 0.014) } as const;
/** A hanging upper arm is out by no less and no more than this (radians), and its forearm comes back in by no more. */
const [LEAST_OUT, MOST_OUT, MOST_BACK] = [E("LEAST", 0.05), 0.4, E("MOSTB", 0.25)];
/** Steps towards where it hangs in a frame, and for an arm first seen. */
const [STEPS, FIRST_STEPS] = [E("STEPS", 2), 12];
/** An arm hangs from here to here on: how far down its way from the shoulder to the fingertips goes. */
const HANGS = { from: 0.6, full: 0.85 } as const;

const [own, bent, held, turn, whole, folded] = [new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion(), new Quaternion()];
const ORIGIN = Vector3.Zero();
const [elbow, wrist, tip, way, at, away, axis] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const SPOTS = HAND_SPOTS + 4;
const spots: ArmSpot[] = [];
/** The arm's spots from its shoulder: as posed, and as it would hang straight down. */
const [points, plumb] = [Array.from({ length: SPOTS }, () => new Vector3()), Array.from({ length: SPOTS }, () => new Vector3())];

/** The hand's come first. */
const thickOf = (room: BodyRoom, i: number): number => (i < HAND_SPOTS ? HAND_THICK : room.foreSpots[i - HAND_SPOTS]!.thick);

/** Under the hips the body goes with the legs: from so far over the joint to so far under it (m). */
const [LEG_FROM, LEG_FULL] = [-0.03, 0.08];
/** A thigh's own way out counts from its joint down; over it, less by this much for each metre. */
const OVER_JOINT = 3;
/** Each thigh's turn undone, and the mean of the two undone: a skirt goes with both, trousers each with its own. */
const [left, right, both] = [new Quaternion(), new Quaternion(), new Quaternion()];
const [leg, other, joint, spare, back, shin] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Quaternion(), new Quaternion()];

const readTurn = (n: CharacterRig["armL"], out: Quaternion): Quaternion =>
  n.rotationQuaternion ? out.copyFrom(n.rotationQuaternion) : Quaternion.FromEulerAnglesToRef(n.rotation.x, n.rotation.y, n.rotation.z, out);

const setTurn = (n: CharacterRig["armL"], q: Quaternion): void => {
  if (n.rotationQuaternion) n.rotationQuaternion.copyFrom(q);
  else q.toEulerAnglesToRef(n.rotation);
};

export const readLegs = (rig: CharacterRig): void => {
  readTurn(rig.legL, left).conjugateInPlace();
  readTurn(rig.legR, right).conjugateInPlace();
  // Trousers over the crotch and a skirt without bones of its own go with both.
  both.set(left.x + right.x, left.y + right.y, left.z + right.z, left.w + right.w).normalize();
};

/** How far a point is from what goes with a thigh whose turn `undo` undoes about its joint `hipX` aside and `hipY` down, `t` of the way. */
const byLeg = (room: BodyRoom, p: Vector3, hipX: number, hipY: number, undo: Quaternion, t: number, out: Vector3): number => {
  leg.set(p.x - hipX, hipY - p.y, p.z).rotateByQuaternionToRef(undo, leg);
  const y = p.y + (hipY - leg.y - p.y) * t;
  const d = room.distance(p.x + (leg.x + hipX - p.x) * t, y, p.z + (leg.z - p.z) * t, out);
  out.y = -out.y;
  back.copyFrom(undo).conjugateInPlace();
  out.rotateByQuaternionToRef(back, leg);
  Vector3.LerpToRef(out, leg, t, out);
  return d + OVER_JOINT * Math.max(0, hipY - y) * (hipX === 0 ? 0 : 1);
};

/** Where a point from the hip joint (up is up) was in the file, if it went with one panel of the skirt. */
const backWith = ({ from, onThigh, undo }: SkirtPanel, thigh: Quaternion, size: number, out: Vector3): Vector3 => {
  if (onThigh) out.rotateByQuaternionToRef(thigh, out);
  joint.copyFrom(from).scaleInPlace(size);
  return out.subtractInPlace(joint).rotateByQuaternionToRef(undo, out).addInPlace(joint);
};

/** The way `out` in the file, turned as the panel has turned since. */
const onWith = ({ onThigh, undo }: SkirtPanel, thigh: Quaternion, out: Vector3): Vector3 => {
  out.rotateByQuaternionToRef(back.copyFrom(undo).conjugateInPlace(), out);
  return onThigh ? out.rotateByQuaternionToRef(back.copyFrom(thigh).conjugateInPlace(), out) : out;
};

/** `byLeg` from a skirt whose own bones say how it hangs: from the panel beside the leg and the one before or behind it, mixed as the cloth between them is. */
const bySkirt = (room: BodyRoom, rig: CharacterRig, p: Vector3, side: 0 | 1, hipY: number, size: number, t: number, out: Vector3): number => {
  const beside = rig.skirt![side][1];
  const thigh = side === 0 ? left : right;
  const hipX = (side === 0 ? rig.legL : rig.legR).position.x;
  leg.set(p.x - hipX, hipY - p.y, p.z);
  other.copyFrom(leg);
  backWith(beside, thigh, size, leg);
  const next = rig.skirt![side][leg.z > beside.hem * size ? 2 : 0];
  const w = Math.min(1, (leg.z - beside.hem * size) / ((next.hem - beside.hem) * size));
  if (w > 0) Vector3.LerpToRef(leg, backWith(next, thigh, size, other), w, leg);
  const y = p.y + (hipY - leg.y - p.y) * t;
  const d = room.distance(p.x + (leg.x + hipX - p.x) * t, y, p.z + (leg.z - p.z) * t, out);
  out.y = -out.y;
  other.copyFrom(out);
  onWith(beside, thigh, leg.copyFrom(out));
  if (w > 0) Vector3.LerpToRef(leg, onWith(next, thigh, other), w, leg);
  Vector3.LerpToRef(out, leg, t, out);
  return d + (t === 1 ? OVER_JOINT * Math.max(0, hipY - y) : 0);
};

/** A thigh and a shin under the cloth, this thick at their upper end and at their lower (m); the knee so far down the leg. */
const [THIGH, SHIN, KNEE] = [[E("TH0", 0.08), E("TH1", 0.06)], [E("SH0", 0.06), E("SH1", 0.045)], 0.5] as const;

/** Less than `best`: how far the point is from a limb down from the joint at `at` as turned by `q` (`undo` undoes it); the way out of it. */
const byLimb = ([top, end]: readonly [number, number], long: number, undo: Quaternion, best: number, out: Vector3): number => {
  leg.rotateByQuaternionToRef(undo, leg);
  const down = Math.min(1, Math.max(0, -leg.y / long));
  other.set(leg.x, leg.y + down * long, leg.z);
  const d = other.length() - (top + (end - top) * down);
  if (d < best) other.rotateByQuaternionToRef(back.copyFrom(undo).conjugateInPlace(), out);
  return Math.min(best, d);
};

/** The nearer of `best` and the side's own leg, bent up to the arm: a lifted thigh in a skirt, and a shin under anything. */
const byBentLeg = (rig: CharacterRig, p: Vector3, side: 0 | 1, hipY: number, size: number, best: number, out: Vector3): number => {
  const [thigh, knee, undo] = side === 0 ? [rig.legL, rig.kneeL, left] : [rig.legR, rig.kneeR, right];
  const long = (rig.hips ?? thigh.position.y) * size * KNEE;
  leg.set(p.x - thigh.position.x, hipY - p.y, p.z);
  let near = best;
  if (rig.skirt) near = byLimb(THIGH, long, undo, near, out);
  else leg.rotateByQuaternionToRef(undo, leg);
  leg.y += long;
  readTurn(knee, shin).conjugateInPlace();
  const by = byLimb(SHIN, long, shin, near, spare);
  if (by < near) spare.rotateByQuaternionToRef(back.copyFrom(undo).conjugateInPlace(), out);
  return by;
};

/** How far a point of the arm (from the shoulders' middle: aside, down, ahead) is from the body as it stands now, and the way out of it (up is up). */
const byCloth = (room: BodyRoom, rig: CharacterRig, hipY: number, side: 0 | 1, p: Vector3, out: Vector3): number => {
  // Of the trunk; under the hips, of the skirt.
  const t = Math.min(1, Math.max(0, (p.y - hipY - LEG_FROM) / (LEG_FULL - LEG_FROM)));
  if (rig.skirt) {
    const size = room.arm.upper / rig.reach!.upper;
    const hung = bySkirt(room, rig, p, side, hipY, size, t, out);
    if (t === 1) return hung;
    // Lifted knees take the cloth up over the hips.
    const lifted = bySkirt(room, rig, p, side, hipY, size, 1, spare);
    if (lifted < hung) out.copyFrom(spare);
    return Math.min(hung, lifted);
  }
  const trunk = byLeg(room, p, 0, hipY, both, t, out);
  // A thigh does not reach out to a wide skirt.
  if (room.flare > 0.5) return trunk;
  const thigh = side === 0 ? rig.legL : rig.legR;
  const alone = byLeg(room, p, thigh.position.x, hipY, side === 0 ? left : right, 1, other);
  if (alone >= trunk) return trunk;
  out.copyFrom(other);
  return alone;
};

/** As `byCloth`, and from the legs themselves. */
export const distanceOf = (room: BodyRoom, rig: CharacterRig, hipY: number, side: 0 | 1, p: Vector3, out: Vector3): number =>
  byBentLeg(rig, p, side, hipY, room.arm.upper / rig.reach!.upper, byCloth(room, rig, hipY, side, p, out), out);

const eased = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** The cloth in the folds of the hip: from a thigh lifted so far (radians), so much more all told (m). */
const FOLDS = { from: 0.85, over: 0.5, by: E("FOLDS", 0.015) } as const;
const foldsOf = (side: 0 | 1): number => {
  const { x, z } = side === 0 ? left : right;
  return FOLDS.by * eased((Math.acos(Math.max(-1, 1 - 2 * (x * x + z * z))) - FOLDS.from) / FOLDS.over);
};

/** What the arms show: how far each is free, how it is turned out of the body, how far out it hangs and its forearm back in (radians). */
interface Shown {
  readonly free: [number, number];
  readonly turn: readonly [Quaternion, Quaternion];
  readonly fold: readonly [Quaternion, Quaternion];
  readonly out: [number, number];
  readonly back: [number, number];
  fresh: boolean;
}

/** One arm to pose: its side as the rig has it, the left's -1. */
interface Side {
  readonly rig: CharacterRig;
  readonly room: BodyRoom;
  readonly hipY: number;
  readonly side: 0 | 1;
  readonly sign: -1 | 1;
  /** What the look made of the body (`ArmsOut.figure`), in the file's metres. */
  readonly build: number;
  readonly down: number;
  readonly ahead: number;
  /** How much room the cloth takes that a thigh lifted high folds and pushes out (m). */
  readonly folds: number;
  /** A bag hangs from its hand. */
  readonly bag: boolean;
  /** Its hand's spots as the fingers are now. */
  readonly hand: readonly ArmSpot[];
}

const onSide = (v: ArmSpot, sign: number, q: Quaternion, from: Vector3, out: Vector3): Vector3 => out.set(v.out * sign, -v.down, v.ahead).rotateByQuaternionToRef(q, out).addInPlace(from);

/** Where the spots of an arm are from its shoulder, by the turns of its upper arm (`own`), forearm (`bent`) and hand (`held`) in the chest's frame. */
const placeSpots = ({ room, sign, hand }: Side, to: readonly Vector3[]): void => {
  elbow.set(0, -room.arm.upper, 0).rotateByQuaternionToRef(own, elbow);
  onSide(room.arm.fore, sign, bent, elbow, wrist);
  hand.forEach((p, i) => onSide(p, sign, held, wrist, to[i]!));
  room.foreSpots.forEach((p, i) => onSide(p, sign, bent, elbow, to[HAND_SPOTS + i]!));
};

const readArm = ({ rig, side }: Side): void => {
  const [arm, fore, hand] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  readTurn(arm, own).multiplyToRef(readTurn(fore, bent), bent);
  bent.multiplyToRef(readTurn(hand, held), held);
};

/** How much further out a spot of the thickness `thick` at `p` from the shoulder has to be (m), and the way there (`away`). */
const lackOf = ({ rig, room, hipY, side, sign, build, down, ahead }: Side, p: Vector3, thick: number): number => {
  // A bent back took the shoulders off the hips, not off the chest.
  const bent = Math.min(1, Math.max(0, -p.y / hipY));
  at.set(room.arm.shoulder * sign + p.x / build, down * bent - p.y, ahead * bent + p.z / build);
  return thick - distanceOf(room, rig, hipY, side, at, away) * build;
};

/** The bag under the fist: spots of its side to the leg, down from the fist and ahead, and half its thickness with room for its swing (m). */
const BAG_SPOTS = [0.14, 0.24, 0.32].flatMap((down) => [-0.1, 0, 0.1].map((ahead) => ({ down, ahead })));
const BAG_ROOM = BAG.w / 2 + 0.012;
/** Where the fist is among the hand's spots. */
const FIST = 4;

/** As `lacking`, for the bag in the hand: it hangs straight down whichever way the arm leans. */
const bagLacks = (s: Side, ex: number, ey: number, cf: number, nf: number, aboutElbow: boolean): number => {
  const p = plumb[FIST]!;
  const [x, y] = [p.x - elbow.x, p.y - elbow.y];
  const [fx, fy] = [ex + x * cf - y * nf, ey + x * nf + y * cf];
  let most = -Infinity;
  for (const { down, ahead } of BAG_SPOTS) {
    const lack = lackOf(s, way.set(fx, fy - down, p.z + ahead), BAG_ROOM);
    const across = Math.max(0.35, (s.sign * away.x) / (away.length() || 1));
    most = Math.max(most, lack / (across * Math.max(0.1, (aboutElbow ? ey : 0) - fy)));
  }
  return most;
};

/** The turn the spots `from` .. `to` of the arm hung plumb still lack, held `out` and its forearm `inward` again: about the shoulder, or about the elbow. */
const lacking = (s: Side, out: number, inward: number, from: number, to: number, aboutElbow: boolean): number => {
  const { room, sign } = s;
  const [c, n, cf, nf] = [Math.cos(out), Math.sin(out) * sign, Math.cos(out - inward), Math.sin(out - inward) * sign];
  const [ex, ey] = [elbow.x * c - elbow.y * n, elbow.x * n + elbow.y * c];
  let most = -Infinity;
  for (let i = from; i < to; i++) {
    const p = plumb[i]!;
    const [x, y] = [p.x - elbow.x, p.y - elbow.y];
    way.set(ex + x * cf - y * nf, ey + x * nf + y * cf, p.z);
    const lack = lackOf(s, way, thickOf(room, i) + (i < HAND_SPOTS ? ROOM.hand + s.folds : ROOM.fore));
    // Aside only: past the edge of the body before it or behind it, a turn by more.
    const across = Math.max(0.35, (sign * away.x) / (away.length() || 1));
    if (process.env.DBG) ((globalThis as any).__dbg ??= ["", ""])[s.side] += `\n    ${from}-${to} out ${out.toFixed(3)} in ${inward.toFixed(3)} spot ${i} x ${(sign * way.x).toFixed(3)} y ${(-way.y).toFixed(3)} z ${way.z.toFixed(3)} brak ${lack.toFixed(3)} kier ${away.x.toFixed(1)},${away.y.toFixed(1)},${away.z.toFixed(1)}`;
    most = Math.max(most, lack / (across * Math.max(0.1, (aboutElbow ? ey : 0) - way.y)));
  }
  if (s.bag) most = Math.max(most, bagLacks(s, ex, ey, cf, nf, aboutElbow));
  return most;
};

/** Standing in a wide skirt an arm hangs a little before the hip, where the body is narrower, its elbow softer (radians). */
const [AHEAD, SOFT] = [E("AHEAD", 6) / 57.3, E("SOFT", 9) / 57.3];

/** Radians a second: an arm opens as it must and closes slowly, or a hand would dart round the thigh at each step. */
const [OPENS, CLOSES, BACK_IN, BACK_OUT] = [E("OPENS", 0.6), E("CLOSES", 0.25), E("BIN", 0.3), E("BOUT", 0.6)];
/** A run (m/s): from so fast, all told so much faster. */
const RUNS = { from: 1.6, over: 1.4 } as const;
const follow = (from: number, to: number, up: number, down: number): number => Math.max(from - down, Math.min(from + up, to));

/** Hangs an arm by the body, as far as it hangs and `w` of the way. */
const hangArm = (s: Side, shown: Shown, w: number, speed: number, dt: number): number => {
  const { rig, room, side, sign } = s;
  readArm(s);
  placeSpots(s, plumb);
  tip.copyFrom(wrist).addInPlace(way.set(0, -room.arm.hand, 0).rotateByQuaternionToRef(held, way));
  const h = w * eased((-tip.y / tip.length() - HANGS.from) / (HANGS.full - HANGS.from));
  if (h <= 0) return 0;
  // Straight down as seen from the front, the forearm as far as it goes down.
  const lean = Math.atan2(sign * elbow.x, -elbow.y);
  way.copyFrom(wrist).subtractInPlace(elbow);
  const long = way.length();
  Quaternion.RotationAxisToRef(Vector3.Forward(), -sign * lean, turn);
  way.rotateByQuaternionToRef(turn, way);
  const flare = Math.atan2(sign * way.x, -way.y) * eased((-way.y / long - 0.3) / 0.4);
  turn.multiplyToRef(own, own);
  Quaternion.RotationAxisToRef(Vector3.Forward(), -sign * (lean + flare), turn);
  turn.multiplyToRef(bent, bent);
  turn.multiplyToRef(held, held);
  // A little before the hip, the elbow softer.
  const before = room.flare * Math.max(0, 1 - speed / STANDING);
  const [ahead, soft] = [before * AHEAD, before * SOFT];
  Quaternion.RotationAxisToRef(Vector3.Right(), -ahead, turn).multiplyToRef(own, own);
  Quaternion.RotationAxisToRef(Vector3.Right(), -ahead - soft, turn);
  turn.multiplyToRef(bent, bent);
  turn.multiplyToRef(held, held);
  placeSpots(s, plumb);
  let [out, inward] = [shown.out[side], shown.back[side]];
  for (let k = shown.fresh ? FIRST_STEPS : STEPS; k > 0; k--) {
    // Out as far as it needs with the forearm straight on, then the forearm in as far as it may.
    out = Math.min(MOST_OUT, Math.max(LEAST_OUT, out + lacking(s, out, 0, 0, points.length, false)));
    inward = Math.min(MOST_BACK, Math.max(0, inward - lacking(s, out, inward, 0, HAND_SPOTS + 1, true)));
  }
  if (process.env.DBG) { const g = (globalThis as any).__dbg; g[side] = `h ${h.toFixed(2)} flare ${room.flare.toFixed(2)} shape ${JSON.stringify(room.arm)} hipY ${s.hipY.toFixed(3)}` + g[side].split("\n").slice(-13).join("\n"); }
  if (!shown.fresh) {
    // Running, the legs come round before the arm would be back.
    const slack = dt * (1 - 0.7 * eased((speed - RUNS.from) / RUNS.over));
    out = follow(shown.out[side], out, dt * OPENS, slack * CLOSES);
    inward = follow(shown.back[side], inward, slack * BACK_IN, dt * BACK_OUT);
  }
  [shown.out[side], shown.back[side]] = [out, inward];
  Quaternion.RotationAxisToRef(Vector3.Forward(), sign * out, turn).multiplyToRef(own, own);
  Quaternion.RotationAxisToRef(Vector3.Forward(), sign * (out - inward), turn).multiplyToRef(bent, bent);
  own.conjugateToRef(turn);
  turn.multiplyToRef(bent, bent);
  const [arm, fore] = side === 0 ? [rig.armL, rig.elbowL] : [rig.armR, rig.elbowR];
  setTurn(arm, Quaternion.SlerpToRef(readTurn(arm, turn), own, h, own));
  setTurn(fore, Quaternion.SlerpToRef(readTurn(fore, turn), bent, h, bent));
  return h;
};

/** The turn about `pivot` that gets the spots before `to` out of the body, gone over `sweeps` times; `points` turn with it. Whether it did. */
const turnOut = (s: Side, to: number, pivot: Vector3, sweeps: number, hung: number, out: Quaternion): boolean => {
  out.set(0, 0, 0, 1);
  for (let sweep = 0; sweep < sweeps; sweep++) {
    let clear = true;
    for (let i = 0; i < to; i++) {
      const p = points[i]!;
      const lacks = lackOf(s, p, thickOf(s.room, i) + (1 - hung) * (i < HAND_SPOTS ? TOUCH.hand : TOUCH.fore * s.room.arm.loose) + (i < HAND_SPOTS ? s.folds : 0));
      if (lacks <= 0) continue;
      clear = false;
      // The least turn that moves the spot that far that way.
      Vector3.CrossToRef(p.subtractToRef(pivot, way), away.normalize(), axis);
      const lever = axis.length();
      if (lever < 0.05) continue;
      Quaternion.RotationAxisToRef(axis, Math.min(MOST_TURN, lacks / lever), turn);
      for (const q of points) q.subtractInPlace(pivot).rotateByQuaternionToRef(turn, q).addInPlace(pivot);
      turn.multiplyToRef(out, out);
    }
    if (clear) return true;
  }
  return false;
};

/** Eases a turn shown to the one wanted: out of the body at once, back slowly. */
const easeTurn = (shown: Quaternion, to: Quaternion, dt: number): Quaternion => {
  const share = Math.min(1, dt * (to.w < shown.w ? OUT : BACK));
  const apart = 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(shown, to))));
  return Quaternion.SlerpToRef(shown, to, apart > 0 ? Math.min(share, (dt * FASTEST) / apart) : 1, shown);
};

/** Turns an arm out of the body, `w` of the way: about the shoulder, and what that cannot do, about the elbow. `hung`: how far it hangs by the body already. */
const clearArm = (s: Side, shown: Shown, w: number, hung: number, dt: number): void => {
  const { rig, side } = s;
  readArm(s);
  placeSpots(s, points);
  const free = turnOut(s, points.length, ORIGIN, SWEEPS, hung, whole);
  elbow.rotateByQuaternionToRef(whole, elbow);
  if (free || !turnOut(s, points.length - 1, elbow, SWEEPS, hung, folded)) folded.set(0, 0, 0, 1);
  // The elbow's in the frame of the arm the shoulder has turned.
  whole.conjugateToRef(turn);
  turn.multiplyToRef(folded, folded).multiplyToRef(whole, folded);
  if (w < 1) for (const q of [whole, folded]) Quaternion.SlerpToRef(Quaternion.Identity(), q, w, q);
  const [about, fold] = [easeTurn(shown.turn[side], whole, dt), easeTurn(shown.fold[side], folded, dt)];
  if (about.w > 1 - 1e-8 && fold.w > 1 - 1e-8) return;
  const [arm, fore] = side === 0 ? [rig.armL, rig.elbowL] : [rig.armR, rig.elbowR];
  // The forearm's turn on the upper arm, with the fold before it in the chest's frame.
  own.conjugateToRef(turn);
  fold.multiplyToRef(bent, bent);
  turn.multiplyToRef(bent, bent);
  setTurn(fore, bent);
  about.multiplyToRef(own, own);
  setTurn(arm, own);
};

/** How far each arm is no weapon's, no one's and no ladder's. */
const freeOf = (rig: CharacterRig, side: 0 | 1): number => {
  if (rig.handsBusy || rig.doing?.includes("carry_box") || rig.swing || rig.roll !== null || rig.ladderOut || (side === 0 && rig.leftHold)) return 0;
  const free = (1 - rig.climbBlend) * (1 - rig.knockout);
  if (!rig.aiming) return free;
  const pistol = !rig.grip && !rig.melee;
  return free * (1 - rig.drawn * (side === 0 && pistol ? Math.min(1, rig.aim * 2) : pistol ? rig.aim : 1));
};

const states = new WeakMap<CharacterRig, Shown>();

/** Hangs the free arms by the body and turns them out of it and the clothes. `speed`: how fast it goes (m/s). Call once the whole pose is laid, before the retarget. */
export const clearArms = (rig: CharacterRig, speed: number, dt: number): void => {
  const { room, figure } = rig.armsOut;
  if (!room || !rig.reach || rig.dying !== null) return;
  readLegs(rig);
  // The model's hips under its shoulders, in the file's metres.
  const size = room.arm.upper / rig.reach.upper;
  const hipY = (rig.reach.shoulderL.y - (rig.hips ?? rig.legL.position.y)) * size;
  const [build, down, ahead] = [figure?.build ?? 1, (figure?.down ?? 0) * size, (figure?.ahead ?? 0) * size];
  let shown = states.get(rig);
  if (!shown) states.set(rig, (shown = { free: [freeOf(rig, 0), freeOf(rig, 1)], turn: [new Quaternion(), new Quaternion()], fold: [new Quaternion(), new Quaternion()], out: [0.15, 0.15], back: [0, 0], fresh: true }));
  for (const side of [0, 1] as const) {
    shown.free[side] += (freeOf(rig, side) - shown.free[side]) * Math.min(1, dt * EASE);
    const s: Side = { rig, room, hipY, side, sign: side === 0 ? -1 : 1, build, down, ahead, folds: foldsOf(side), bag: side === 1 && rig.bag !== undefined, hand: handSpots(rig, side, room.arm.hand, spots) };
    const hung = hangArm(s, shown, shown.free[side], speed, dt);
    clearArm(s, shown, shown.free[side], hung, dt);
  }
  shown.fresh = false;
};
