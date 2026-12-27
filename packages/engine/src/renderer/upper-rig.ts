import type { Quaternion, TransformNode, Vector3 } from "../babylon";
import type { BodyRoom } from "./body-room";

/** An arm as the cloth meets it, in the skeleton's space: from the elbow to the wrist and on to the knuckles, so thick (m). */
export interface DentArm {
  readonly points: Float32Array;
  readonly fore: number;
  readonly hand: number;
}

/** What a rig keeps of the trial (G-2110) for the model it wears (`upper-fit.ts`). */
export interface UpperFit {
  /** How much further out from the body than in the clip the arms are held (radians). */
  readonly out: { readonly walk: number; readonly run: number };
  /** The model's body without its clothes. */
  readonly bare: BodyRoom;
  /** Its back (`SpineBend`): where a point of the chest goes with the chest turned. */
  readonly spine: { carry(point: Vector3, chest: Quaternion, out: Vector3): Vector3 };
  /** The clothes that give way to the arms (`DentRows`) and how thick the forearm is; absent: they do not. */
  readonly cloth?: { readonly rows: { set(arms: readonly [DentArm, DentArm], strength: number): void }; readonly fore: number };
}

/** The part of a rig the trial adds: a back that bends, and the clips its upper body goes by. */
export interface UpperRig {
  /** The chest against the body (the hips), where the dressed model's back bends (`spine-bend.ts`); the arms hang from it. Unset: one piece with the body. */
  chest?: TransformNode;
  /** Its torso and free arms go by the gait's own clips (`clips/upper-clips.ts`), held out as it needs (`upper-fit.ts`). */
  upper?: UpperFit;
}
