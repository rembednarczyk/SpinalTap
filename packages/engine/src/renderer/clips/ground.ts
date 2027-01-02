import { Quaternion, Vector3 } from "../../babylon";
import { CROUCH_LEAN, fullCrouchDrop } from "../character-animation";
import type { CharacterRig } from "../character-rig";
import { type Sole, type Soles, solesOf } from "../soles";
import { liftedToes, onToes, putOnToes, tipsOf, toesUp, turnToes } from "../toes-up";
import { turnTowards } from "./leg-pose";
import { keepLegs, rotationOf, turnAboutHips } from "./pose-lay";

/*
 * The figure's feet on the ground under the clips laid on it. A clip gives the hips' way and the legs'
 * directions, each layer on its own weight, so the feet end up where the sum of them puts them: over
 * the ground or under it. The lower foot tells how far, and the body goes there. The legs and the
 * boots are the dressed model's (`soles.ts`), the rig's own without one.
 */

/** The root's up in the frame come to, on its way down a leg (`into`); one for all, as the whole pass runs every frame. */
const up = new Vector3();
/** Takes `up` on into the frame of `node`. */
const into = (node: CharacterRig["body"]): void => {
  const q = node.rotationQuaternion;
  if (!q) {
    // Angle by angle, y, x and z, for its cost: most of them are 0.
    const { x, y, z } = node.rotation;
    if (y !== 0) {
      const [c, s, ux] = [Math.cos(y), Math.sin(y), up.x];
      up.x = ux * c - up.z * s;
      up.z = ux * s + up.z * c;
    }
    if (x !== 0) {
      const [c, s, uy] = [Math.cos(x), Math.sin(x), up.y];
      up.y = uy * c + up.z * s;
      up.z = up.z * c - uy * s;
    }
    if (z !== 0) {
      const [c, s, ux] = [Math.cos(z), Math.sin(z), up.x];
      up.x = ux * c + up.y * s;
      up.y = up.y * c - ux * s;
    }
    return;
  }
  const tx = 2 * (q.z * up.y - q.y * up.z);
  const ty = 2 * (q.x * up.z - q.z * up.x);
  const tz = 2 * (q.y * up.x - q.x * up.y);
  up.set(up.x + q.w * tx + q.z * ty - q.y * tz, up.y + q.w * ty + q.x * tz - q.z * tx, up.z + q.w * tz + q.y * tx - q.x * ty);
};

/** What `readFoot` found: how high over the ground the knee and the ankle are and a boot lying flat at it would be (m), and how far it is turned off that (radians about the knee's x). */
const foot = { knee: 0, ankle: 0, high: 0, level: 0 };
/** Where the lowest point of the boot is from the ankle, over the ground (m), turned `by` at it (after `readFoot`). */
const bootUnder = (s: Sole, by: number, points = s.points): number => {
  const over = Math.hypot(up.y, up.z);
  const at = foot.level + s.flat - by;
  const [y, z] = [over * Math.cos(at), over * Math.sin(at)];
  let low = Infinity;
  for (let i = 0; i < points.length; i += 3) low = Math.min(low, up.x * points[i]! + y * points[i + 1]! + z * points[i + 2]!);
  return low;
};
/** How far a boot is to be turned at the ankle, only as far as it has to (after `readFoot`, see `levelToes`). */
const turnOff = ({ toe, heel }: Sole): number => {
  const high = Math.max(0, foot.high);
  return foot.level - Math.min(high / heel, Math.max(-high / toe, foot.level));
};
/**
 * As `turnOff`, tipped as a crouched step has the boot (`tipToes`) as far as that is shown, and all of that `share` of the way (the boot behind a kneeling
 * knee is stood on its toes for the rest); while the tip goes away, no lower than the ground.
 */
const turnStepped = (s: Sole, tip: number, w: number, share = 1): number => {
  const off = turnOff(s) * share;
  if (w <= 0) return off;
  const on = (foot.level - tip) * share * w - off * w;
  if (w >= 1) return off + on;
  const [low, flat] = [foot.ankle + bootUnder(s, off + on), foot.ankle + bootUnder(s, off)];
  return low >= 0 || flat <= low ? off + on : off + on * Math.max(0, flat / (flat - low));
};
/** The boot on the shin `up` is told in the frame of, under a knee at `foot.knee`. */
const readBoot = (s: Sole): void => {
  foot.ankle = foot.knee + up.x * s.shin.x + up.y * s.shin.y + up.z * s.shin.z;
  foot.level = Math.atan2(up.z, up.y) - s.flat;
  // Lying flat, all of the up that is not aside is over the boot as it was over it in its file. A blade never lies flatter than its shin has it.
  foot.high = foot.ankle + bootUnder(s, s.boot ? 0 : foot.level);
};
const readFoot = (rig: CharacterRig, soles: Soles, side: 0 | 1): void => {
  const s = soles.feet[side];
  const [thigh, knee] = side === 0 ? [rig.legL, rig.kneeL] : [rig.legR, rig.kneeR];
  up.set(0, 1, 0);
  into(rig.body);
  up.x *= soles.wide;
  up.z *= soles.wide;
  foot.knee = rig.body.position.y + up.x * s.hip.x + up.y * s.hip.y + up.z * s.hip.z;
  into(thigh);
  foot.knee -= up.y * s.thigh;
  into(knee);
  readBoot(s);
};

/** How far under the ground the lower boot is in the figure's pose, lying flat (m, negative over it). */
export const footUnder = (rig: CharacterRig): number => {
  const soles = solesOf(rig);
  readFoot(rig, soles, 0);
  const left = foot.high;
  readFoot(rig, soles, 1);
  return -Math.min(left, foot.high);
};
/** The same on the move (`still` 0, standing 1): in a crouched step the boots are tipped, on the heel or the toes, and the lower one's lowest point tells. */
export const stepUnder = (rig: CharacterRig, still: number): number => {
  const flat = footUnder(rig);
  const { tip, w } = tipsOf(rig);
  if (w <= 0 || still >= 1) return flat;
  const soles = solesOf(rig);
  const low = (side: 0 | 1): number => {
    readFoot(rig, soles, side);
    return soles.feet[side].boot ? foot.high : foot.ankle + bootUnder(soles.feet[side], turnStepped(soles.feet[side], tip[side], w));
  };
  return flat * still - Math.min(low(0), low(1)) * (1 - still);
};

/** How high over the ground the ankle of a leg is, the lowest point of its boot as it is turned now (m), and how far its shin lies down, 0 upright to 1 along the ground. */
export const legOver = (rig: CharacterRig, side: 0 | 1): { readonly ankle: number; readonly boot: number; readonly lies: number } => {
  const s = solesOf(rig).feet[side];
  readFoot(rig, solesOf(rig), side);
  return { ankle: foot.ankle, boot: foot.ankle + bootUnder(s, toesUp(rig)[side]), lies: Math.hypot(up.x, up.z) / (up.length() || 1) };
};

/**
 * Puts the lower foot on the ground, up or down, `w` of the way from where it was (`before`, the
 * `footUnder` of the pose the layers were laid on, or with `still` its `stepUnder`): the layers themselves neither lift nor sink it.
 */
export const standOn = (rig: CharacterRig, before: number, w: number, still = 1): void => {
  rig.body.position.y += stepUnder(rig, still) - before * (1 - w);
};

/** Only a shin leant ahead by more than this (radians) goes further ahead; the others fold back, which does not flip on the way down. */
const AHEAD = 0.35;
/**
 * The feet of one seated, whose hips stay on the seat and whose hands lie on the thighs: a shin whose boot is in the
 * ground folds back about its knee until the boot stands on it. The hips come up for what
 * the shins cannot, on the way down onto the seat. `before` and `w` as in `standOn`.
 */
export const seatFeet = (rig: CharacterRig, before: number, w: number): void => {
  const soles = solesOf(rig);
  const under = Math.max(0, before) * (1 - w);
  for (const side of [0, 1] as const) {
    const { y, z } = soles.feet[side].shin;
    readFoot(rig, soles, side);
    const rise = -foot.high - under;
    if (rise <= 1e-4) continue;
    const [down, across] = [up.y * y + up.z * z, up.z * y - up.y * z];
    // How far ahead the shin leans; a turn about the knee's x folds it back.
    const lean = Math.atan2(-across, -down);
    const to = Math.acos(Math.min(1, Math.max(0, (-down - rise) / Math.hypot(down, across))));
    const knee = side === 0 ? rig.kneeL : rig.kneeR;
    turnTowards(knee, rotationOf(knee).multiply(Quaternion.RotationAxis(Vector3.RightReadOnly, lean - (lean > AHEAD ? to : -to))), 1);
  }
  rig.body.position.y += Math.max(0, footUnder(rig) - under);
};

/** Where the hips' middle is over the ground. */
export const hipsAt = (rig: CharacterRig): number => {
  up.set(0, 1, 0);
  into(rig.body);
  return rig.body.position.y + rig.legL.position.y * up.y;
};
/** How far under where they are standing the hips are (m). */
const hipDrop = (rig: CharacterRig): number => rig.legL.position.y - hipsAt(rig);
/** The same at the full crouch, whose lean takes them a little lower than its drop. */
export const fullDrop = (rig: CharacterRig): number => rig.legL.position.y * (1 - Math.cos(CROUCH_LEAN)) - fullCrouchDrop(rig);

const legsOf = (rig: CharacterRig) => [[rig.legL, rig.kneeL], [rig.legR, rig.kneeR]] as const;

/** How far ahead a leg that takes a stride bends its knee at least, of its thigh's length out of line (m). */
const NUDGE = 0.03;

/** Where the ankle is, in the root's frame. */
export const ankleOf = (rig: CharacterRig, side: 0 | 1): Vector3 => {
  const [thigh, knee] = legsOf(rig)[side];
  const { hip, thigh: long, shin } = solesOf(rig).feet[side];
  const at = shin.applyRotationQuaternion(rotationOf(knee)).addInPlaceFromFloats(0, -long, 0);
  return at.applyRotationQuaternionInPlace(rotationOf(thigh)).addInPlace(hip).applyRotationQuaternionInPlace(rotationOf(rig.body)).addInPlace(rig.body.position);
};

/** Where the leg hangs from, in the root's frame, into `to`. */
export const hipOf = (rig: CharacterRig, side: 0 | 1, to: Vector3): Vector3 => to.copyFrom(solesOf(rig).feet[side].hip).applyRotationQuaternionInPlace(rotationOf(rig.body)).addInPlace(rig.body.position);

/** What `moveAnkle` works in, some ten times a frame in a transition: the leg's turns in the root's frame, its knee, shin and the way to the ankle from the hip, and which way the knee is bent. */
const [upper, lower, turned] = [new Quaternion(), new Quaternion(), new Quaternion()];
const [k, shin, along, out] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
/** Bends `out` ahead by `by` more, square to `along`. */
const aheadOf = (by: number): void => {
  out.z += by;
  along.scaleAndAddToRef(-along.z * by, out);
};
/** `q` turned on as the unit vector `from` turns to `to`. */
const turnedBy = (from: Vector3, to: Vector3, q: Quaternion): void => {
  Quaternion.FromUnitVectorsToRef(from, to, turned).multiplyToRef(q, q);
};
/** Square to `line` into `to`, `bends` round it (radians) from ahead to the right. */
const towards = (bends: number, line: Vector3, to: Vector3): void => {
  const [c, s] = [Math.cos(bends), Math.sin(bends)];
  const z = Math.hypot(line.x, line.y) || 1;
  // Ahead off the line, and across the two.
  to.set((-line.x * line.z * c) / z - (line.y * s) / z, (-line.y * line.z * c) / z + (line.x * s) / z, z * c);
};
/** Which way a knee is bent off the line from its hip to its ankle, 0 ahead, +π/2 to the right (radians), and how far (m). */
export const kneeBends = (rig: CharacterRig, side: 0 | 1): { readonly way: number; readonly far: number } => {
  const [thigh] = legsOf(rig)[side];
  const at = new Vector3(0, -solesOf(rig).feet[side].thigh, 0).applyRotationQuaternionInPlace(rotationOf(thigh)).applyRotationQuaternionInPlace(rotationOf(rig.body));
  const line = ankleOf(rig, side).subtractInPlace(hipOf(rig, side, new Vector3())).normalize();
  const [ahead, right] = [new Vector3(), new Vector3()];
  towards(0, line, ahead);
  towards(Math.PI / 2, line, right);
  const [x, z] = [Vector3.Dot(at, right), Vector3.Dot(at, ahead)];
  return { way: Math.atan2(x, z), far: Math.hypot(x, z) };
};
const turnTo = (node: CharacterRig["body"], q: Quaternion): void => {
  if (node.rotationQuaternion) node.rotationQuaternion.copyFrom(q);
  else node.rotation.copyFrom(q.toEulerAngles());
};

/**
 * Turns a thigh and a shin so that the ankle is `by` off where it was, in the root's frame, and the
 * knee stays on its side. A leg too short for it is straight. `stride`: the ankle goes a stride, not a few
 * centimetres, as much of one as is left (0..1), so the leg swings there whole before it bends, or a knee bent ahead of a leg behind ends up behind one ahead.
 */
export const moveAnkle = (rig: CharacterRig, side: 0 | 1, by: Vector3, stride = 0, bends?: number): void => {
  const thigh = side === 0 ? rig.legL : rig.legR;
  const knee = side === 0 ? rig.kneeL : rig.kneeR;
  const { thigh: long, shin: hangs } = solesOf(rig).feet[side];
  const low = hangs.length();
  const turn = rotationOf(rig.body);
  turn.multiplyToRef(rotationOf(thigh), upper);
  upper.multiplyToRef(rotationOf(knee), lower);
  k.set(0, -long, 0).applyRotationQuaternionInPlace(upper);
  shin.copyFrom(hangs).applyRotationQuaternionInPlace(lower);
  k.addToRef(shin, along);
  const from = stride > 0 ? along.normalizeToNew() : null;
  along.addInPlace(by);
  const far = Math.min(along.length(), (long + low) * 0.9999);
  along.normalize();
  out.copyFrom(k);
  if (bends !== undefined) towards(bends, along, out);
  if (from) out.applyRotationQuaternionInPlace(Quaternion.FromUnitVectorsToRef(from, along, turned));
  along.scaleAndAddToRef(-Vector3.Dot(out, along), out);
  // Nearly straight, it has no side to speak of: ahead, as one quite straight.
  if (stride > 0) aheadOf(NUDGE * stride);
  // A straight leg bends its knee ahead.
  if (out.lengthSquared() < 1e-8) {
    out.setAll(0);
    aheadOf(1);
  }
  const a = (long ** 2 - low ** 2 + far ** 2) / (2 * far);
  out.normalize().scaleInPlace(Math.sqrt(Math.max(0, long ** 2 - a ** 2)));
  along.scaleAndAddToRef(a, out);
  // The shin goes from the knee, now at `out`, to the ankle.
  along.scaleInPlace(far).subtractInPlace(out).normalize();
  turnedBy(k.normalize(), out.normalize(), upper);
  turnedBy(shin.normalize(), along, lower);
  turnTo(thigh, Quaternion.InverseToRef(turn, turned).multiplyInPlace(upper));
  turnTo(knee, Quaternion.InverseToRef(upper, turned).multiplyInPlace(lower));
};

/**
 * As `standOn`, under hips that stay where they are: both knees straighten or bend for it. Over a step
 * too wide for the legs the hips come down the rest.
 */
export const plantFeet = (rig: CharacterRig, before: number, w: number): void => {
  const under = before * (1 - w);
  const lift = new Vector3(0, footUnder(rig) - under, 0);
  moveAnkle(rig, 0, lift);
  moveAnkle(rig, 1, lift);
  rig.body.position.y += Math.min(0, footUnder(rig) - under);
};

/**
 * Turns the torso to `q` about the hips and moves them by `by` (`turnAboutHips`) over ankles that stay
 * where they are, `w` of the way: turned with it, the legs of a figure that was hit went 2-17 cm into
 * the floor (G-2058, G-2063). Returns the hips' sideways shift.
 */
export const turnOverFeet = (rig: CharacterRig, q: Quaternion, by: Vector3, w: number): number => {
  if (w < 1e-3) return turnAboutHips(rig, q, 1, by);
  const [under, before, left, right] = [footUnder(rig), rotationOf(rig.body).clone(), ankleOf(rig, 0), ankleOf(rig, 1)];
  const x = turnAboutHips(rig, q, 1, by);
  keepLegs(rig, before, w);
  moveAnkle(rig, 0, left.subtractInPlace(ankleOf(rig, 0)).scaleInPlace(w));
  moveAnkle(rig, 1, right.subtractInPlace(ankleOf(rig, 1)).scaleInPlace(w));
  // Hips thrown further than the legs reach come down.
  rig.body.position.y += Math.min(0, footUnder(rig) - under) * w;
  return x;
};

/**
 * A foot is stiff on its shin, so under a shin leant ahead its toes go down through the ground the
 * ankle stands on (10 cm of a boot behind a low cover, 8 cm standing). Turns it at the ankle
 * (`toesUp`), `w` of the way, only as far as it has to: on the ground it lies flat, off it the toes or
 * the heel hang no lower than it is up, so a step still comes down on the heel and leaves on the toes.
 * The right foot, behind the knee of a kneel, stands up on its toes: as far as it does (`onToes`) it is left as it is.
 */
export const levelToes = (rig: CharacterRig, w: number): void => {
  if (w < 1e-3) return;
  const soles = solesOf(rig);
  const { tip, w: tipped } = tipsOf(rig);
  readFoot(rig, soles, 0);
  const left = soles.feet[0].boot ? 0 : w * turnStepped(soles.feet[0], tip[0], tipped);
  readFoot(rig, soles, 1);
  turnToes(rig, left, soles.feet[1].boot ? 0 : w * turnStepped(soles.feet[1], tip[1], tipped, 1 - onToes(rig)));
};

/** How high over the ground the ankle is with the boot on it tipped by `tip` (radians, toes up), its lowest point just there (m); a blade is as its shin has it. */
export const ankleTipped = (rig: CharacterRig, side: 0 | 1, tip: number): number => {
  const sole = solesOf(rig).feet[side];
  readFoot(rig, solesOf(rig), side);
  return -bootUnder(sole, sole.boot ? 0 : foot.level - tip);
};

/** How high over the ground the lowest point of a boot is as `levelToes` will have it (m, negative in it). */
export const bootLow = (rig: CharacterRig, side: 0 | 1): number => {
  const soles = solesOf(rig);
  const sole = soles.feet[side];
  readFoot(rig, soles, side);
  const { tip, w } = tipsOf(rig);
  return foot.ankle + bootUnder(sole, sole.boot ? 0 : turnStepped(sole, tip[side], w, side === 0 ? 1 : 1 - onToes(rig)));
};

/** Brings the figure down till its lower boot is no more than `over` (m) off the ground, `w` of the way; one that stands on it stays. */
export const settle = (rig: CharacterRig, over: number, w: number): void => {
  rig.body.position.y -= Math.max(0, Math.min(bootLow(rig, 0), bootLow(rig, 1)) - over) * w;
};

/** How often the shin is turned to stand the boot on its toes: the turn at the ankle and the arc of the shin leave a little each time. */
const TURNS = 4;
/**
 * The boot behind the knee of a kneel, as far as it is down on it (`onToes`): the shin turns about the knee until
 * the boot, turned at the ankle only as far as `levelToes` will have it, stands on its toes. Laid lower,
 * the boot had to fold under the shin by 47-79° to stay out of the ground (G-2061).
 * Out of the ground it comes all the way, down onto it only as far as it kneels and is not on its way in a step (`liftedToes`);
 * `share`: so much of all that, for a pose that gives way.
 */
export const standOnToes = (rig: CharacterRig, share = 1): void => {
  const kneel = onToes(rig);
  if (kneel < 1e-3) return;
  const down = kneel * (1 - liftedToes(rig));
  const soles = solesOf(rig);
  const sole = soles.feet[1];
  const { y, z } = sole.shin;
  // Off the knee into a crouched step the boot is tipped as that has it; in a blow it comes down flat.
  const { tip, w: tipped } = tipsOf(rig);
  const w = rig.swing ? 0 : tipped;
  readFoot(rig, soles, 1);
  let turn = 0;
  for (let i = 0; i < TURNS; i++) {
    const low = foot.ankle + bootUnder(sole, turnStepped(sole, tip[1], w, 1 - kneel));
    // How fast the ankle goes up as the shin turns about the knee: hardly at all under a shin within 20° of upright, which is turned the less for it.
    const lifts = up.z * y - up.y * z;
    const by = (low * (low < 0 ? -1 : -down) * lifts) / Math.max(lifts * lifts, (y * y + z * z) / 9);
    turn += by;
    const [c, s] = [Math.cos(by), Math.sin(by)];
    up.set(up.x, up.y * c + up.z * s, up.z * c - up.y * s);
    readBoot(sole);
  }
  turnTowards(rig.kneeR, rotationOf(rig.kneeR).multiply(Quaternion.RotationAxis(Vector3.RightReadOnly, turn * share)), 1);
};

/** The crouch the figure is in before a stance goes over it. */
export interface CrouchUnder {
  readonly drop: number;
  /**
   * How far down it is, 0 standing to 1 the full crouch, by the hips themselves (the clips take longer
   * than the simulation's crouch) and no further than the crouch is shown: a wound's stoop is none.
   */
  readonly down: number;
  /** The thighs' turns in the root's frame and the knees'; none when it is not down at all. */
  readonly legs: readonly (readonly [Quaternion, Quaternion])[];
  /** How far the boot behind stands on its toes (`onToes`). */
  readonly toes: number;
}
/** The crouch now, shown `shown` of the way down (`crouchShown`). */
export const crouchUnder = (rig: CharacterRig, shown: number): CrouchUnder => {
  const drop = hipDrop(rig);
  const down = Math.min(1, shown, Math.max(0, drop / fullDrop(rig)));
  if (down <= 0) return { drop, down, legs: [], toes: 0 };
  const turn = rotationOf(rig.body);
  return { drop, down, legs: legsOf(rig).map(([thigh, knee]) => [turn.multiply(rotationOf(thigh)), rotationOf(knee).clone()] as const), toes: onToes(rig) };
};

/**
 * Takes a stance laid standing (its lower foot on the ground, `w` of it) down into the crouch `c`
 * under it: the hips go from the stance's height to the full crouch's as far as the crouch is down,
 * so they only go down with it and only up out of it. The legs go over from the stance's to the
 * crouch's, and their knees take up what the mix of the two is too long or too short for: straighter
 * than either, on the ground they threw the figure 11 cm up as it crouched (G-2051).
 */
export const crouchStance = (rig: CharacterRig, c: CrouchUnder, w: number): void => {
  if (c.down <= 0 || w < 1e-3) return;
  const under = footUnder(rig);
  const drop = hipDrop(rig);
  const back = Quaternion.Inverse(rotationOf(rig.body));
  legsOf(rig).forEach(([thigh, knee], i) => {
    turnTowards(thigh, back.multiply(c.legs[i]![0]), c.down);
    turnTowards(knee, c.legs[i]![1], c.down);
  });
  putOnToes(rig, onToes(rig) + (c.toes - onToes(rig)) * c.down);
  rig.body.position.y += hipDrop(rig) - (drop + (w * fullDrop(rig) + (1 - w) * c.drop - drop) * c.down);
  const lift = new Vector3(0, footUnder(rig) - under, 0);
  moveAnkle(rig, 0, lift);
  moveAnkle(rig, 1, lift);
};

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
/** Over these heights of a foot over the ground (m) it is less and less one that stands: under the first wholly, over the second not at all. */
const STANDS = [0.045, 0.12] as const;
/** The same for a blade by the boot in its place: it lets go of the ground sooner, or its leg swung through straight. */
const BLADE_STANDS = [0.05, 0.16] as const;
const standing = (high: number, [from, to]: readonly [number, number]): number => 1 - smooth((high - from) / (to - from));
/** A foot swung this high (m) goes with the hips, not by the ground. */
const SWINGS = [0.16, 0.35] as const;
/** The turn of the shin moves the blade's lowest point too, so the way down is taken a few times. */
const REACHES = 4;

/** How high over the ground the lowest point of what the figure stands on with this foot is, turned as `levelToes` will turn it (after `readFoot`). */
const lowest = (s: Sole): number => foot.ankle + bootUnder(s, s.boot ? 0 : turnOff(s));
/** The same of the healthy boot that is, or would be, there. */
const bootLowest = (s: Sole): number => {
  if (!s.boot) return lowest(s);
  const lie = foot.high;
  foot.high = foot.ankle + bootUnder(s, foot.level, s.boot);
  const low = foot.ankle + bootUnder(s, turnOff(s), s.boot);
  foot.high = lie;
  return low;
};
/** As far as a leg is straightened for the ground, a share of its length: the knee stays bent by 20°, as the walk's own does; quite straight, it snapped there within a frame. */
const REACH = 0.985;
/** The hips give way no further than this for a leg too short (m). */
const DIP = 0.08;
const step = new Vector3();
const leg = new Vector3();
/** How far the hips have to come down for this foot to go `by` lower (m, under the ground is negative) with its knee still bent. */
const tooShort = (rig: CharacterRig, side: 0 | 1, by: number): number => {
  const { thigh: long, shin: hangs } = solesOf(rig).feet[side];
  rotationOf(rig.body).multiplyToRef(rotationOf(side === 0 ? rig.legL : rig.legR), upper);
  upper.multiplyToRef(rotationOf(side === 0 ? rig.kneeL : rig.kneeR), lower);
  k.set(0, -long, 0).applyRotationQuaternionInPlace(upper);
  leg.copyFrom(hangs).applyRotationQuaternionInPlace(lower).addInPlace(k);
  const most = Math.max(leg.length(), REACH * (long + hangs.length()));
  return Math.max(0, -Math.sqrt(Math.max(0, most ** 2 - leg.x ** 2 - leg.z ** 2)) - (leg.y + by));
};

/**
 * Brings the feet of a figure with a blade (`Sole.boot`) down to the ground they pass over; one with two boots stays as its clips have it.
 * The blade goes as low as the boot in its place would: its short contact, 6 cm ahead of the ankle, hung 4 cm over the ground as the boot
 * rolled over its toes. In a run (`run`, 0..1) the clip's boots themselves pass 3 to 6 cm over it, so both feet come down, the boot too,
 * or it limped. The hips give way first where a leg would go straight for it, then the thighs and the shins turn (`moveAnkle`).
 */
export const treadGround = (rig: CharacterRig, run: number, w: number): void => {
  const soles = solesOf(rig);
  if (w < 1e-3 || (!soles.feet[0].boot && !soles.feet[1].boot)) return;
  const by = (side: 0 | 1): number => {
    readFoot(rig, soles, side);
    return down[side] - lowest(soles.feet[side]);
  };
  const down: [number, number] = [0, 0];
  // How far each foot swings: that much of the hips' way it goes with them, or its knee folded the more for it.
  const swings: [number, number] = [0, 0];
  for (const side of [0, 1] as const) {
    const s = soles.feet[side];
    const from = -by(side);
    const boot = Math.max(0, bootLowest(s));
    swings[side] = 1 - standing(boot, SWINGS);
    down[side] = from + (boot * (1 - run * standing(boot, STANDS)) - from) * w * (s.boot ? standing(boot, BLADE_STANDS) : 1);
  }
  for (let i = 0, left = DIP; i < REACHES; i++) {
    const dip = Math.min(left, Math.max(tooShort(rig, 0, by(0)), tooShort(rig, 1, by(1))));
    rig.body.position.y -= dip;
    left -= dip;
    for (const side of [0, 1] as const) down[side] -= dip * swings[side];
    moveAnkle(rig, 0, step.set(0, by(0), 0));
    moveAnkle(rig, 1, step.set(0, by(1), 0));
  }
};
