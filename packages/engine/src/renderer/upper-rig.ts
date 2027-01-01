import type { Quaternion, TransformNode, Vector3 } from "../babylon";
import type { BodyRoom } from "./body-room";

/** An arm as the cloth meets it, in the skeleton's space: from the elbow to the wrist and on to the knuckles, so thick (m). */
export interface DentArm {
  readonly points: Float32Array;
  readonly fore: number;
  readonly hand: number;
}

/** What gives way to the arms (`DentRows`, `SkirtCloth`): `strength` how far (0..1), `turned` how far the chest is the clip's. */
export interface GivingCloth {
  set(arms: readonly [DentArm, DentArm], strength: number, turned: number, kicked?: number): void;
}

/** What a rig keeps for the clips' torso and arms of the model it wears (`upper-fit.ts`, G-2110). */
export interface UpperFit {
  /** How much further out from the body than in the clip the arms are held (radians). */
  readonly out: { readonly walk: number; readonly run: number };
  /** The model's body without its clothes. */
  readonly bare: BodyRoom;
  /** Its back (`SpineBend`): where a point of the chest goes with the chest turned. */
  readonly spine: { carry(point: Vector3, chest: Quaternion, out: Vector3): Vector3 };
  /** What the look made of the body: a bent back (radians), its width, and where the back took the shoulders (the file's metres, down and ahead). */
  readonly look: { readonly stoop: number; readonly build: number; readonly down: number; readonly ahead: number };
  /** A walking stick is in the right hand. */
  readonly cane: boolean;
  /** The clothes that give way to the arms, a long skirt over them, and how thick the forearm and the hand are for them (m). */
  readonly cloth: { readonly rows: GivingCloth; readonly skirt: GivingCloth | null; readonly fore: number; readonly hand: number };
  /** The same without what is put on over the file's clothes (`wearOver`); unset: nothing is. */
  readonly under?: UpperFit;
}

/** The part of a rig the clips' upper body adds: a back that bends, and what the model asks of the arms. */
export interface UpperRig {
  /** The chest against the body (the hips), where the dressed model's back bends (`spine-bend.ts`); the arms hang from it. Unset: one piece with the body. */
  chest?: TransformNode;
  /** Its torso and free arms go by the gait's own clips (`clips/upper-clips.ts`), held out as it needs (`upper-fit.ts`). */
  upper?: UpperFit;
  /** The same, where the clothes give way to whatever has the arms, not to a gait's clip alone: wide ones with no skin under them (Seki's, ADR-0132 E8s). */
  gives?: UpperFit;
}
