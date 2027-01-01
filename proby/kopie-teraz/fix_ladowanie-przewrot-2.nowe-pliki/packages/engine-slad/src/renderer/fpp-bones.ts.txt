import { Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";

/*
 * Bones of her model set straight into the FPP view (`FppHands`, `FppLeg`): each is turned from its
 * bind pose to run along a way given in the viewmodel's space, one side of it to a hint.
 */

const DOWN = new Vector3(0, -1, 0);

/** A bone's frame at bind in the camera's: its linear part, and the rows along it, palm side and across. */
export interface BoneRest {
  readonly node: TransformNode;
  readonly rest: Matrix;
  /** Transposed basis at bind: camera frame -> (along, palm normal, across). */
  readonly basisT: Matrix;
}

/** Rows `along`, the part of `hint` across it (the palm's side), and their cross product. */
const basis = (along: Vector3, hint: Vector3, out: Matrix): Matrix => {
  const a = along.normalizeToNew();
  const pick = (h: Vector3) => h.subtract(a.scale(Vector3.Dot(h, a)));
  let n = pick(hint);
  if (n.lengthSquared() < 1e-6) n = pick(DOWN);
  if (n.lengthSquared() < 1e-6) n = pick(Vector3.Forward());
  n.normalize();
  return Matrix.FromXYZAxesToRef(a, n, Vector3.Cross(a, n), out);
};

const linear = (m: Matrix): Matrix => {
  const out = m.clone();
  out.setTranslationFromFloats(0, 0, 0);
  return out;
};

/** The bone at bind, running `along` in the space `inv` takes the world into, its side to `hint`. */
export const boneRest = (node: TransformNode, along: Vector3, hint: Vector3, inv: Matrix): BoneRest => ({
  node,
  rest: linear(node.getWorldMatrix().multiply(inv)),
  basisT: basis(along, hint, new Matrix()).transpose(),
});

/** Sets bones in `space` (the viewmodel's, under the camera). */
export class BoneSetter {
  private readonly b1 = new Matrix();
  private readonly q = new Matrix();
  private readonly m = new Matrix();
  private readonly w = new Matrix();
  private readonly inv = new Matrix();
  private readonly local = new Matrix();
  private readonly rotation = new Quaternion();
  private readonly translation = new Vector3();
  private readonly scale = new Vector3();

  constructor(private readonly space: TransformNode) {}

  /** Turns a bone so that it runs along `along` with its palm side to `hint` (camera frame), at `at` if given. */
  set(b: BoneRest, along: Vector3, hint: Vector3, at: Vector3 | null): void {
    basis(along, hint, this.b1);
    b.basisT.multiplyToRef(this.b1, this.q);
    b.rest.multiplyToRef(this.q, this.m);
    if (at) this.m.setTranslation(at);
    this.m.multiplyToRef(this.space.getWorldMatrix(), this.w);
    (b.node.parent as TransformNode).computeWorldMatrix(true).invertToRef(this.inv);
    this.w.multiplyToRef(this.inv, this.local);
    this.local.decompose(this.scale, this.rotation, this.translation);
    if (b.node.rotationQuaternion) b.node.rotationQuaternion.copyFrom(this.rotation);
    else b.node.rotationQuaternion = this.rotation.clone();
    if (at) b.node.position.copyFrom(this.translation);
    b.node.computeWorldMatrix(true);
  }
}
