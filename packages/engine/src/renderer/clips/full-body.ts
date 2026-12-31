import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { solesOf } from "../soles";
import { EXTRA, fullShown } from "./full-pose";
import { rotationOf } from "./pose-lay";

/*
 * Where the joints of a figure that shows every bone of its clip are (G-2252): the pelvis tips the hips' joints and the back
 * and the collar bones carry the shoulders, which the rig, whose body is one piece, knows nothing of. The feet on the
 * ground (`full-feet.ts`) and the hands that carry weight (`full-hands.ts`) are worked out from them.
 */

/** From joint to joint as the model is bound, in the rig body's frame (m); pairs are left and right. */
export interface FullBody {
  /** The pelvis from the body's origin. */
  readonly hips: Vector3;
  /** The spine from the pelvis, the chest from the spine, the upper chest from the chest. */
  readonly back: readonly [Vector3, Vector3, Vector3];
  readonly clavicle: readonly [Vector3, Vector3];
  readonly arm: readonly [Vector3, Vector3];
  readonly thigh: readonly [Vector3, Vector3];
  /** The toes' joint from the ankle, the boot lying flat. */
  readonly ball: readonly [Vector3, Vector3];
}

const bodies = new WeakMap<CharacterRig, FullBody>();
export const wearFullBody = (rig: CharacterRig, body: FullBody): void => void bodies.set(rig, body);
export const fullBodyOf = (rig: CharacterRig): FullBody | undefined => bodies.get(rig);

/** How far each of `EXTRA` up to the neck goes with the rig's own chest where no clip turns it (`spine-bend.ts`); a collar bone with the upper chest. */
const SHARES = [0, 0.35, 0.7, 1] as const;
const none = Quaternion.Identity();

/** The turn of bone `i` of `EXTRA` in the body's frame, `own` what it has on its own. */
const turnOf = (rig: CharacterRig, i: number, own: Quaternion): Quaternion => {
  const s = fullShown(rig);
  const w = s?.w[i] ?? 0;
  return w < 1e-4 ? own : Quaternion.Slerp(own, s!.turns[i]!, w);
};
const go = (at: Vector3, by: Vector3, q: Quaternion): void => void at.addInPlace(by.applyRotationQuaternion(q));

/** Where the hip's joint of a leg is, in the body's frame. */
export const hipJoint = (rig: CharacterRig, body: FullBody, side: 0 | 1): Vector3 => {
  const at = body.hips.clone();
  go(at, body.thigh[side], turnOf(rig, 0, none));
  return at;
};

/** How the pelvis is turned in the body's frame, and the upper chest against the pelvis, the rig's chest turned by `chest`. */
export const trunkTurns = (rig: CharacterRig, chest: Quaternion): { readonly pelvis: Quaternion; readonly chest: Quaternion } => {
  const pelvis = turnOf(rig, 0, none);
  return { pelvis, chest: Quaternion.Inverse(pelvis).multiply(turnOf(rig, 3, chest)) };
};

/** Where the head's joint is, in the body's frame: over the upper chest as bound, the last of the way with the neck. */
export const headJoint = (rig: CharacterRig, body: FullBody): Vector3 => {
  const at = body.hips.clone();
  body.back.forEach((by, i) => go(at, by, turnOf(rig, i, none)));
  const neck = body.clavicle[0].y;
  const bound = body.hips.y + body.back.reduce((sum, v) => sum + v.y, 0);
  go(at, new Vector3(0, neck, 0), turnOf(rig, 3, none));
  go(at, new Vector3(0, Math.max(0, (rig.headY ?? bound + neck) - bound - neck), 0), turnOf(rig, 4, none));
  return at;
};

/** Where the shoulder's joint of an arm is, in the body's frame; `chest`: how the rig's chest is turned (default: as it is now). */
export const shoulderJoint = (rig: CharacterRig, body: FullBody, side: 0 | 1, chest = rig.chest ? rotationOf(rig.chest) : none): Vector3 => {
  const back = SHARES.map((share, i) => turnOf(rig, i, share === 0 ? none : Quaternion.Slerp(none, chest, share)));
  const at = body.hips.clone();
  body.back.forEach((by, i) => go(at, by, back[i]!));
  go(at, body.clavicle[side], back[3]!);
  go(at, body.arm[side], turnOf(rig, EXTRA.indexOf("clavicleL") + side, back[3]!));
  return at;
};

/**
 * How the body stands to the ground for its hands. A broad figure's model is drawn wider and deeper than high (`Soles.wide`),
 * so with its back level what it is deeper by is height: Goro's palms went 8 cm into the ground under arms that ended on it.
 * Seen from the model's own lengths the ground leans to such a body instead: here it is level again, and the body turned to it.
 */
export interface OnGround {
  readonly turn: Quaternion;
  readonly at: Vector3;
}
export const bodyOnGround = (rig: CharacterRig): OnGround => {
  const own = rotationOf(rig.body);
  const at = rig.body.position;
  const { wide } = solesOf(rig);
  if (Math.abs(wide - 1) < 1e-3) return { turn: own, at };
  const up = Vector3.Up().applyRotationQuaternion(Quaternion.Inverse(own)).multiplyByFloats(wide, 1, wide).applyRotationQuaternion(own);
  const steep = up.length();
  return { turn: Quaternion.FromUnitVectorsToRef(up.scaleInPlace(1 / steep), Vector3.UpReadOnly, new Quaternion()).multiply(own), at: new Vector3(at.x, at.y / steep, at.z) };
};
/** A point of the root's frame as `bodyOnGround` has it. */
export const pointOnGround = (rig: CharacterRig, p: Vector3, { turn, at } = bodyOnGround(rig)): Vector3 =>
  at === rig.body.position ? p : p.subtract(rig.body.position).applyRotationQuaternionInPlace(turn.multiply(Quaternion.Inverse(rotationOf(rig.body)))).addInPlace(at);
/** Where a point of `bodyOnGround` is drawn, in the root's frame, and back (`into`): a hand that lies stays there as a broad body turns over it. */
export const drawnOnGround = (rig: CharacterRig, p: Vector3, into: boolean): void => {
  const { turn, at } = bodyOnGround(rig);
  if (at === rig.body.position) return;
  const { wide } = solesOf(rig);
  const own = rotationOf(rig.body);
  const [from, to, back, on, k] = into ? [rig.body.position, at, own, turn, 1 / wide] : [at, rig.body.position, turn, own, wide];
  p.subtractInPlace(from).applyRotationQuaternionInPlace(Quaternion.Inverse(back)).multiplyInPlace(new Vector3(k, 1, k)).applyRotationQuaternionInPlace(on).addInPlace(to);
};
