import { Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";
import type { ModelSpace } from "./spine-bend";

/**
 * How a right shoulder goes along with a hand that reaches across the body (ADR-0132 E14j): the collar bone turns about
 * its inner end, and the joint slides with the shoulder blade (m). Both in the rig body's frame.
 */
export interface ShoulderOut {
  readonly turn: Quaternion;
  readonly slide: Vector3;
}

const partWay = (a: ShoulderOut | null, b: ShoulderOut | null, t: number): ShoulderOut | null => {
  if (!a && !b) return null;
  return { turn: Quaternion.Slerp(a?.turn ?? Quaternion.Identity(), b?.turn ?? Quaternion.Identity(), t), slide: Vector3.Lerp(a?.slide ?? Vector3.Zero(), b?.slide ?? Vector3.Zero(), t) };
};
/** From one to the other; null is a shoulder at rest. */
export const shoulderBetween = partWay;
export const shoulderPart = (out: ShoulderOut | null, share: number): ShoulderOut | null => (share < 1 ? partWay(null, out, share) : out);

const [turn, tmp, toModel, back] = [new Matrix(), new Matrix(), new Matrix(), new Matrix()];

/** Turns and slides one model's collar for a frame, over whatever else has turned it. */
export class CollarOut {
  /** Of each model that has a collar bone. */
  static readonly of = new WeakMap<object, CollarOut>();
  /** How the shoulder goes along with its hand, for the next `layNext` alone. */
  next: ShoulderOut | null = null;
  /** As the bones were before it. */
  private was: { readonly turn: Quaternion; readonly arm: Vector3 } | null = null;

  constructor(
    private readonly collar: TransformNode,
    private readonly arm: TransformNode,
    private readonly space: ModelSpace,
  ) {}

  release(): void {
    if (!this.was) return;
    this.collar.rotationQuaternion!.copyFrom(this.was.turn);
    this.arm.position.copyFrom(this.was.arm);
    this.was = null;
  }

  /** What is `next`, once. */
  layNext(scale: number): void {
    if (this.next) this.lay(this.next, scale);
    this.next = null;
  }

  /** `scale`: the model's. Call before the limbs are turned. */
  private lay(out: ShoulderOut, scale: number): void {
    const { collar, arm, space } = this;
    collar.rotationQuaternion ??= Quaternion.FromEulerAngles(collar.rotation.x, collar.rotation.y, collar.rotation.z);
    this.was = { turn: collar.rotationQuaternion.clone(), arm: arm.position.clone() };
    space.toBody.transposeToRef(toModel);
    Matrix.FromQuaternionToRef(out.turn, turn);
    space.toBody.multiplyToRef(turn, tmp);
    tmp.multiplyToRef(toModel, turn);
    const now = space.turnOf(collar).multiply(turn);
    now.multiplyToRef(space.turnOf(collar.parent as TransformNode).transposeToRef(back), tmp);
    Quaternion.FromRotationMatrixToRef(tmp, collar.rotationQuaternion);
    const slide = Vector3.TransformNormal(Vector3.TransformNormal(out.slide, toModel), now.transposeToRef(back));
    arm.position.addInPlace(slide.scaleInPlace(1 / scale));
    space.forget(collar);
  }
}
