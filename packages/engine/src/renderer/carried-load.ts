import { Quaternion, type TransformNode, Vector3 } from "../babylon";
import type { CharacterRig } from "./character-rig";
import { type HandFrame, applyArm, rigReach, solveArm } from "./two-hand-hold";

/*
 * Where a carrier has its load (ADR-0128, G-1399). A crate goes level before the belly and the arms are solved for its
 * sides; a bag hangs by its handle from the right fist, wherever `arm-clear.ts` let the arm hang. Both go by the arms
 * of the dressed model (`CharacterRig.reach`), not by the rig's own.
 */

/** The crate (m), and its middle from the middle of the shoulders: down and ahead. */
export const CRATE = { w: 0.42, h: 0.3, d: 0.32, down: 0.22, ahead: 0.36 } as const;
/** The bag (m): how thick across the leg, how high and how long along it, and its top under the fist. */
export const BAG = { w: 0.09, h: 0.3, d: 0.26, drop: 0.09 } as const;

/** A wrist on the crate's side: out from it, back from its middle and up (m). */
const HOLD = { out: 0.03, back: 0.05, up: -0.04 } as const;
/** The fingers point ahead along the side and this far down (radians), palms in. */
const DOWN = 0.35;
const SIDES: HandFrame = { x: new Vector3(1, 0, 0), y: new Vector3(0, Math.sin(DOWN), -Math.cos(DOWN)), z: new Vector3(0, Math.cos(DOWN), Math.sin(DOWN)) };
const ELBOW_OUT = 0.6;
/** Shoulder to wrist of the arms the crate's place and hold are told for (m). */
const ARM = 0.43;

const turnOf = (n: TransformNode, out: Quaternion): Quaternion =>
  n.rotationQuaternion ? out.copyFrom(n.rotationQuaternion) : Quaternion.FromEulerAnglesToRef(n.rotation.x, n.rotation.y, n.rotation.z, out);

const [turn, level, own] = [new Quaternion(), new Quaternion(), new Quaternion()];

/** The way the body faces, without its lean. */
const levelOf = (rig: CharacterRig): Quaternion => {
  turnOf(rig.body, turn);
  const ahead = Vector3.Forward().applyRotationQuaternionInPlace(turn);
  return Quaternion.RotationAxisToRef(Vector3.Up(), Math.atan2(ahead.x, ahead.z), level);
};

/** How big the model's arms are against the ones the crate's place is told for. */
const scaleOf = (rig: CharacterRig): number => {
  const { upper, fore } = rig.reach ?? rigReach(rig);
  return Math.min(1, (upper + fore) / ARM);
};

/** The crate's middle, in the root's frame. */
const crateAt = (rig: CharacterRig): Vector3 => {
  const reach = rig.reach ?? rigReach(rig);
  const { down = 0, ahead = 0 } = rig.armsOut.figure ?? {};
  const shoulders = Vector3.Center(reach.shoulderL, reach.shoulderR).addInPlaceFromFloats(0, -down, ahead);
  shoulders.applyRotationQuaternionInPlace(turnOf(rig.body, turn)).addInPlace(rig.body.position);
  return shoulders.addInPlace(new Vector3(0, -CRATE.down, CRATE.ahead).scaleInPlace(scaleOf(rig)).applyRotationQuaternionInPlace(levelOf(rig)));
};

/** Puts the hands on the crate's sides, `w` of the way, the left one `left` of that. */
export const holdCrate = (rig: CharacterRig, w: number, left: number): void => {
  const reach = rig.reach ?? rigReach(rig);
  const { down = 0, ahead = 0 } = rig.armsOut.figure ?? {};
  const at = crateAt(rig);
  const k = scaleOf(rig);
  // Into the body's frame, which leans over the level crate.
  const face = levelOf(rig).clone();
  const back = Quaternion.Inverse(turnOf(rig.body, turn));
  const way = (v: Vector3): Vector3 => v.applyRotationQuaternion(face).applyRotationQuaternionInPlace(back);
  const hand: HandFrame = { x: way(SIDES.x), y: way(SIDES.y), z: way(SIDES.z) };
  for (const side of [-1, 1] as const) {
    const share = side < 0 ? w * left : w;
    if (share <= 0) continue;
    const wrist = at.add(new Vector3(side * (CRATE.w / 2 + HOLD.out), HOLD.up, -HOLD.back).scaleInPlace(k).applyRotationQuaternionInPlace(face));
    const target = wrist.subtractInPlace(rig.body.position).applyRotationQuaternionInPlace(back);
    const shoulder = (side < 0 ? reach.shoulderL : reach.shoulderR).add(new Vector3(0, -down, ahead));
    const [arm, elbow, held] = side < 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
    applyArm(arm, elbow, held, solveArm(shoulder, reach.upper, reach.fore, target, new Vector3(side * ELBOW_OUT, -1, -0.2), hand), share);
  }
};

/** Places the crate: level, facing as the body does. */
export const placeCrate = (rig: CharacterRig, node: TransformNode): void => {
  node.position.copyFrom(crateAt(rig));
  node.scaling.setAll(scaleOf(rig));
  node.rotationQuaternion = levelOf(rig).clone();
};

/** The bags hanging from right hands, while they are drawn. */
const bags = new WeakMap<CharacterRig, TransformNode>();
export const hasBag = (rig: CharacterRig): boolean => bags.has(rig);
export const takeBag = (rig: CharacterRig, node: TransformNode): void => void bags.set(rig, node);
/** Its hand is free again, if it was `node` that hung from it. */
export const leaveBag = (rig: CharacterRig, node: TransformNode): void => {
  if (bags.get(rig) === node) bags.delete(rig);
};

/** Hangs the bag from the right fist, once the arms are where they stay this frame. */
export const hangBag = (rig: CharacterRig): void => {
  const node = bags.get(rig);
  if (!node) return;
  if (node.isDisposed()) {
    bags.delete(rig);
    return;
  }
  const reach = rig.reach ?? rigReach(rig);
  const { down = 0, ahead = 0 } = rig.armsOut.figure ?? {};
  const at = node.position.set(reach.shoulderR.x, reach.shoulderR.y - down, reach.shoulderR.z + ahead);
  turnOf(rig.armR, own);
  at.addInPlace(new Vector3(0, -reach.upper, 0).applyRotationQuaternionInPlace(own));
  own.multiplyInPlace(turnOf(rig.elbowR, turn));
  at.addInPlace(new Vector3(0, -reach.fore, 0).applyRotationQuaternionInPlace(own));
  own.multiplyInPlace(turnOf(rig.wristR, turn));
  at.addInPlace(reach.palm.clone().applyRotationQuaternionInPlace(own));
  at.applyRotationQuaternionInPlace(turnOf(rig.body, turn)).addInPlace(rig.body.position);
  node.rotationQuaternion = levelOf(rig).clone();
};
