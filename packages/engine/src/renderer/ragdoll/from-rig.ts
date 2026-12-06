import { type TransformNode, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { type Build, PARTICLES, standing } from "./skeleton";

/*
 * The other way from `poseRig`: the particles where the rig's joints are now, whatever posed it (a
 * clip, the getting up). A body struck again while it gets up (ADR-0118: the simulation lets a car
 * hit a rising one) starts its new ragdoll from the pose the picture showed, not from the old lying
 * one. Each particle rides a node: the torso's on the body, a limb's on the joint its bone hangs
 * from, at the place the standing body has it against that node (the limbs at rest hang straight down).
 */

/** The node each particle rides, as `J` numbers them. */
const nodesOf = (rig: CharacterRig): readonly TransformNode[] => [
  rig.head,
  rig.body,
  rig.body,
  rig.body,
  rig.body,
  rig.body,
  rig.elbowL,
  rig.elbowR,
  rig.wristL,
  rig.wristR,
  rig.kneeL,
  rig.kneeR,
  rig.kneeL,
  rig.kneeR,
];

/** A node's place in the body's frame at rest: its own and its parents' places up to the body. */
const restInBody = (rig: CharacterRig, n: TransformNode): Vector3 => {
  const at = Vector3.Zero();
  for (let m: TransformNode | null = n; m && m !== rig.body; m = m.parent as TransformNode | null) at.addInPlace(m.position);
  return at;
};

const offsets = new WeakMap<CharacterRig, readonly Vector3[]>();

/** Each particle's place in its node's frame (the rig's measures do not change: kept). */
const offsetsOf = (rig: CharacterRig, b: Build): readonly Vector3[] => {
  let o = offsets.get(rig);
  if (!o) {
    const nodes = nodesOf(rig);
    o = standing(b).map(([x, y, z], i) => new Vector3(x, y + b.hipY, z).subtractInPlace(restInBody(rig, nodes[i]!)));
    offsets.set(rig, o);
  }
  return o;
};

/** Writes into `out` (x, y, z per particle) where the rig's pose puts the ragdoll's particles. */
export const particlesOfRig = (rig: CharacterRig, b: Build, out: Float64Array): void => {
  const nodes = nodesOf(rig);
  const at = offsetsOf(rig, b);
  // Down the hierarchy, so no node reads a parent's stale matrix.
  for (const n of [rig.root, rig.body, rig.head, rig.legL, rig.kneeL, rig.legR, rig.kneeR, rig.armL, rig.elbowL, rig.wristL, rig.armR, rig.elbowR, rig.wristR]) n.computeWorldMatrix(true);
  const w = new Vector3();
  for (let i = 0; i < PARTICLES; i++) {
    Vector3.TransformCoordinatesToRef(at[i]!, nodes[i]!.getWorldMatrix(), w);
    out[i * 3] = w.x;
    out[i * 3 + 1] = w.y;
    out[i * 3 + 2] = w.z;
  }
};
