import { Matrix, Quaternion, type TransformNode, type Vector3 } from "../babylon";

/*
 * The torso of a dressed model bent over its hips (G-2110): the rig's body is one piece with the hips, so a gait's
 * lean and the shoulders' turn against the hips go to the model's own spine, a share to each bone from the hips up.
 * The arms hang from the chest and turn with it (`rig.chest`); the head keeps looking ahead.
 */

/** How far each bone up the back has gone of the chest's turn; the neck stands half way between the chest and the head. */
const SHARES: readonly (readonly [names: readonly string[], share: number])[] = [
  [["cspine", "spine"], 0.35],
  [["cchest", "spine1", "chest"], 0.7],
  [["cupperchest", "spine2", "upperchest"], 1],
  [["cneck", "neck"], 0.5],
];

interface Vertebra {
  readonly node: TransformNode;
  readonly share: number;
  /** Its turn in the model's space and in its parent's, as the file and the figure's look have it. */
  readonly base: Matrix;
  readonly own: Quaternion;
}

/** What a model's space is to the rig body's, and the turns of its nodes in it (`HumanoidRetarget`). */
export interface ModelSpace {
  readonly toBody: Matrix;
  turnOf(node: TransformNode): Matrix;
  /** The turn of the node has changed. */
  forget(node: TransformNode): void;
  at(node: TransformNode): Vector3;
}

const STILL = 1 - 1e-7;
const [part, turn, tmp, toModel, back] = [new Quaternion(), new Matrix(), new Matrix(), new Matrix(), new Matrix()];
const IDENTITY = Quaternion.Identity();

export class SpineBend {
  private bent: Vertebra[] | null = null;
  private readonly found: readonly (readonly [TransformNode, number])[];
  /** The bones up to the chest from the rig body's origin and how far each turns, for `shoulderAt` (m, the model's own size). */
  private readonly joints: readonly { readonly at: Vector3; readonly share: number }[];

  constructor(
    nodes: readonly TransformNode[],
    nameOf: (node: TransformNode) => string,
    private readonly space: ModelSpace,
  ) {
    this.found = SHARES.flatMap(([names, share]) => {
      const node = nodes.find((n) => names.includes(nameOf(n)));
      return node ? [[node, share] as const] : [];
    });
    this.joints = this.found.filter(([n]) => !/neck/.test(nameOf(n))).map(([n, share]) => ({ at: space.at(n), share }));
  }

  /** Where a point of the chest (m, the rig body's frame, the model's own size) goes with the chest turned by `chest`. */
  carry(point: Vector3, chest: Quaternion, out: Vector3): Vector3 {
    const { joints } = this;
    if (joints.length === 0) return out.copyFrom(point);
    out.copyFrom(joints[0]!.at);
    joints.forEach(({ at, share }, i) => {
      const next = joints[i + 1]?.at ?? point;
      Quaternion.SlerpToRef(IDENTITY, chest, i === joints.length - 1 ? 1 : share, part);
      out.addInPlace(next.subtract(at).applyRotationQuaternionInPlace(part));
    });
    return out;
  }

  /** Bends the back so that the chest is turned by `chest` in the rig body's frame; undoes it once that is no turn. */
  bend(chest: Quaternion): void {
    if (Math.abs(chest.w) > STILL) {
      if (!this.bent) return;
      for (const v of this.bent) {
        v.node.rotationQuaternion!.copyFrom(v.own);
        this.space.forget(v.node);
      }
      this.bent = null;
      return;
    }
    this.bent ??= this.found.map(([node, share]) => {
      node.rotationQuaternion ??= Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
      return { node, share, base: this.space.turnOf(node).clone(), own: node.rotationQuaternion.clone() };
    });
    const { toBody } = this.space;
    toBody.transposeToRef(toModel);
    for (const { node, share, base } of this.bent) {
      Quaternion.SlerpToRef(IDENTITY, chest, share, part);
      Matrix.FromQuaternionToRef(part, turn);
      toBody.multiplyToRef(turn, tmp);
      tmp.multiplyToRef(toModel, turn);
      base.multiplyToRef(turn, tmp);
      tmp.multiplyToRef(this.space.turnOf(node.parent as TransformNode).transposeToRef(back), turn);
      Quaternion.FromRotationMatrixToRef(turn, node.rotationQuaternion!);
      this.space.forget(node);
    }
  }
}
