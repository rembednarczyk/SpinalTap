import { type Mesh, Quaternion, type TransformNode, Vector3 } from "../babylon";
import type { CharacterRig } from "./character-rig";

/*
 * A backpack on a back that bends in a gait's clip (G-2110). It hangs from the chest bone, and with all of the chest's
 * lean its foot stood off the waist like a board's. It rests on the back in two places, on the shoulders and at the waist,
 * and between them the back leans so much less than the chest at its end does.
 */

/** Of the chest's lean over the hips and of its turn, so much is the pack's. */
const LEANS = 0.5;
const TURNS = 0.75;
/** Where its straps lie on the shoulders, from the chest bone (m): it turns about there. */
const STRAPS = new Vector3(0, 0.04, -0.06);

const IDENTITY = Quaternion.Identity();
const [twist, swing, own, at] = [new Quaternion(), new Quaternion(), new Quaternion(), new Vector3()];

/** Lays the pack, built about the chest bone and `fit` times as big, on the back as the rig's chest is now. */
export const restPack = (rig: CharacterRig, pack: Mesh | TransformNode, fit: number): void => {
  const chest = rig.chest?.rotationQuaternion;
  if (!chest) return;
  // The turn about the back first, then the lean: chest = swing * twist.
  twist.set(0, chest.y, 0, chest.w);
  if (twist.lengthSquared() < 1e-6) twist.copyFrom(IDENTITY);
  twist.normalize();
  chest.multiplyToRef(twist.conjugateToRef(own), swing);
  Quaternion.SlerpToRef(IDENTITY, swing, LEANS, swing);
  Quaternion.SlerpToRef(IDENTITY, twist, TURNS, twist);
  // Its node turns with the whole of the chest: that is taken back, then its own put on.
  chest.conjugateToRef(own);
  own.multiplyInPlace(swing).multiplyInPlace(twist);
  (pack.rotationQuaternion ??= new Quaternion()).copyFrom(own);
  STRAPS.scaleToRef(fit, at);
  at.applyRotationQuaternionInPlace(own);
  pack.position.set(STRAPS.x * fit - at.x, STRAPS.y * fit - at.y, STRAPS.z * fit - at.z);
};
