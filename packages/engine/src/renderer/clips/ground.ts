import { Quaternion, Vector3 } from "../../babylon";
import { CROUCH_LEAN, fullCrouchDrop } from "../character-animation";
import type { CharacterRig } from "../character-rig";
import { legLengths } from "./kneel-legs";
import { turnTowards } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/*
 * The figure's feet on the ground under the clips laid on it. A clip gives the hips' way and the legs'
 * directions, each layer on its own weight, so the feet end up where the sum of them puts them: over
 * the ground or under it. The lower foot tells how far, and the body goes there.
 */

/** How far under the soles' ground the lower foot is in the figure's pose (m, negative over it). */
export const footUnder = (rig: CharacterRig): number => {
  const b = rig.body;
  const turn = rotationOf(b);
  const { thigh: upper, shin: lower, ankle: ground } = legLengths(rig);
  const ankle = (thigh: CharacterRig["legL"], knee: CharacterRig["kneeL"]): number => {
    const q = turn.multiply(rotationOf(thigh));
    const shin = q.multiply(rotationOf(knee));
    const down = (r: Quaternion, l: number): number => new Vector3(0, -l, 0).applyRotationQuaternion(r).y;
    return b.position.y + thigh.position.clone().applyRotationQuaternion(turn).y + down(q, upper) + down(shin, lower);
  };
  return ground - Math.min(ankle(rig.legL, rig.kneeL), ankle(rig.legR, rig.kneeR));
};

/**
 * Puts the lower foot on the ground, up or down, `w` of the way from where it was (`before`, the
 * `footUnder` of the pose the layers were laid on): the layers themselves neither lift nor sink it.
 */
export const standOn = (rig: CharacterRig, before: number, w: number): void => {
  rig.body.position.y += footUnder(rig) - before * (1 - w);
};

/** Where the hips' middle is over the ground. */
const hipsAt = (rig: CharacterRig): number => rig.body.position.y + new Vector3(0, rig.legL.position.y, 0).applyRotationQuaternion(rotationOf(rig.body)).y;
/** How far under where they are standing the hips are (m). */
const hipDrop = (rig: CharacterRig): number => rig.legL.position.y - hipsAt(rig);
/** The same at the full crouch, whose lean takes them a little lower than its drop. */
export const fullDrop = (rig: CharacterRig): number => rig.legL.position.y * (1 - Math.cos(CROUCH_LEAN)) - fullCrouchDrop(rig);

const legsOf = (rig: CharacterRig) => [[rig.legL, rig.kneeL], [rig.legR, rig.kneeR]] as const;

/**
 * Turns a thigh and a shin so that the ankle is `up` higher in the root's frame, straight over where
 * it was, and the knee stays on its side. A leg too short for it is straight.
 */
const liftAnkle = (rig: CharacterRig, thigh: CharacterRig["legL"], knee: CharacterRig["kneeL"], up: number): void => {
  const { thigh: long, shin: low } = legLengths(rig);
  const turn = rotationOf(rig.body);
  const upper = turn.multiply(rotationOf(thigh));
  const lower = upper.multiply(rotationOf(knee));
  const k = new Vector3(0, -long, 0).applyRotationQuaternion(upper);
  const shin = new Vector3(0, -low, 0).applyRotationQuaternion(lower);
  const ankle = k.add(shin).addInPlaceFromFloats(0, up, 0);
  const far = Math.min(ankle.length(), (long + low) * 0.9999);
  const along = ankle.normalizeToNew();
  const side = k.subtract(along.scale(Vector3.Dot(k, along)));
  // A straight leg bends its knee ahead.
  if (side.lengthSquared() < 1e-8) side.copyFrom(Vector3.Forward().subtract(along.scale(along.z)));
  const a = (long ** 2 - low ** 2 + far ** 2) / (2 * far);
  const bent = along.scale(a).add(side.normalize().scale(Math.sqrt(Math.max(0, long ** 2 - a ** 2))));
  const by = (from: Vector3, to: Vector3): Quaternion => Quaternion.FromUnitVectorsToRef(from.normalizeToNew(), to.normalizeToNew(), new Quaternion());
  const newUpper = by(k, bent).multiply(upper);
  const newLower = by(shin, along.scale(far).subtract(bent)).multiply(lower);
  turnTowards(thigh, Quaternion.Inverse(turn).multiply(newUpper), 1);
  turnTowards(knee, Quaternion.Inverse(newUpper).multiply(newLower), 1);
};

/**
 * As `standOn`, under hips that stay where they are: both knees straighten or bend for it. Over a step
 * too wide for the legs the hips come down the rest.
 */
export const plantFeet = (rig: CharacterRig, before: number, w: number): void => {
  const under = before * (1 - w);
  const lift = footUnder(rig) - under;
  for (const [thigh, knee] of legsOf(rig)) liftAnkle(rig, thigh, knee, lift);
  rig.body.position.y += Math.min(0, footUnder(rig) - under);
};

/** How far ahead of the ankle a shoe's tip is (m): 0.25 m on the ganger's model, 0.2 m on Seki's. */
const TOE_AHEAD = 0.2;

/**
 * A foot is stiff on its shin, so under a shin leant ahead its toes go down through the ground the
 * ankle stands on (10 cm of a boot behind a low cover). Turns each foot's toes up at the ankle
 * (`rig.toesUp`) as far as brings them onto the ground, flat with the ankle on it, `w` of the way.
 */
export const levelToes = (rig: CharacterRig, w: number): void => {
  const { thigh: long, shin: low, ankle: ground } = legLengths(rig);
  const turn = rotationOf(rig.body);
  const tip = new Vector3(0, -ground, TOE_AHEAD);
  const across = Vector3.Cross(Vector3.Right(), tip);
  legsOf(rig).forEach(([thigh, knee], i) => {
    const upper = turn.multiply(rotationOf(thigh));
    const lower = upper.multiply(rotationOf(knee));
    const y = (v: Vector3, r: Quaternion): number => v.applyRotationQuaternion(r).y;
    const ankle = rig.body.position.y + y(thigh.position.clone(), turn) + y(new Vector3(0, -long, 0), upper) + y(new Vector3(0, -low, 0), lower);
    // The tip under the ankle, turned by `a` about the shin's side: `reach` cos(a - `lowest`), over the ground within `free` of `up`.
    const [along, aside] = [y(tip.clone(), lower), y(across.clone(), lower)];
    const up = Math.atan2(aside, along);
    const free = Math.acos(Math.max(-1, Math.min(1, -ankle / Math.hypot(along, aside))));
    rig.toesUp[i] = w * Math.min(0, up + free);
  });
};

/** The crouch the figure is in before a stance goes over it. */
export interface CrouchUnder {
  readonly drop: number;
  /**
   * How far down it is, 0 standing to 1 the full crouch, by the hips themselves (the clips take longer
   * than the simulation's crouch) and no further than the crouch is shown: a wound's stoop is none.
   */
  readonly down: number;
  /** The thighs' turns in the root's frame and the knees'. */
  readonly legs: readonly (readonly [Quaternion, Quaternion])[];
}
/** The crouch now, shown `shown` of the way down (`crouchShown`). */
export const crouchUnder = (rig: CharacterRig, shown: number): CrouchUnder => {
  const drop = hipDrop(rig);
  const turn = rotationOf(rig.body);
  return { drop, down: Math.min(1, shown, Math.max(0, drop / fullDrop(rig))), legs: legsOf(rig).map(([thigh, knee]) => [turn.multiply(rotationOf(thigh)), rotationOf(knee).clone()] as const) };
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
  rig.body.position.y += hipDrop(rig) - (drop + (w * fullDrop(rig) + (1 - w) * c.drop - drop) * c.down);
  const up = footUnder(rig) - under;
  for (const [thigh, knee] of legsOf(rig)) liftAnkle(rig, thigh, knee, up);
};
