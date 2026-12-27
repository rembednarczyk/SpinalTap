import { type AbstractMesh, Matrix, type TransformNode } from "../babylon";

/**
 * The light in the crease of a coat's flap at the belt, over a thigh raised alone (ADR-0132 E3f): its two sides looked away from each other so far that the ink
 * drew between them the edge of another thing. So what stands square to the cloth is leaned back to where it looked on the hips; the cloth stays where it lies.
 */

/** How much of the angle it is folded by the cloth at each joint of a chain gives back, a share, and the most of it (rad). */
const CREASE = [0.85, 0.8, 0.6];
const MOST = 1.1;

const LEAN = new Matrix();

/** Leans the light at joint `r` of a chain, which is folded by `angle` (rad); its place, turn and size, which this node has already, stay. */
export const leanLight = (node: TransformNode, r: number, angle: number): void => {
  const by = Math.tan(Math.max(-MOST, Math.min(MOST, (CREASE[r] ?? 0) * angle)));
  if (by === 0 && !node.isUsingPivotMatrix()) return;
  const { y, z } = node.scaling; // the lean comes before the size, and cloth gathered along the chain took half of it
  Matrix.IdentityToRef(LEAN);
  LEAN.setRowFromFloats(2, 0, y > 0 ? (by * z) / y : 0, 1, 0);
  node.setPreTransformMatrix(LEAN);
};

type Skeleton = NonNullable<AbstractMesh["skeleton"]>;
const led = new WeakSet<Skeleton>();

/** Babylon's bones take the place, the turn and the size of their nodes, not the lean: gives it to those of `joints` too, once for a skeleton. */
export const leanBones = (root: TransformNode, joints: ReadonlySet<TransformNode>): void => {
  for (const { skeleton } of root.getChildMeshes(false)) {
    if (!skeleton || led.has(skeleton)) continue;
    led.add(skeleton);
    const bones = skeleton.bones.flatMap((bone) => {
      const node = bone.getTransformNode();
      return node && joints.has(node) ? [{ bone, node }] : [];
    });
    skeleton.onBeforeComputeObservable.add(() => {
      for (const { bone, node } of bones) {
        if (!node.isUsingPivotMatrix()) continue;
        bone.position = node.position; // made anew from its parts, or a second mesh of the picture would lean it twice
        const local = bone.getLocalMatrix();
        const m = local.m;
        const by = node.getPivotMatrix().m[9]!;
        local.setRowFromFloats(2, m[8]! + by * m[4]!, m[9]! + by * m[5]!, m[10]! + by * m[6]!, 0);
      }
    });
  }
};
