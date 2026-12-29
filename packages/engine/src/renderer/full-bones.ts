import { Matrix, Quaternion, type TransformNode, Vector3 } from "../babylon";
import { normaliseBoneName } from "./bone-names";
import { EXTRA, type FullShown } from "./clips/full-pose";
import type { ModelSpace } from "./spine-bend";

/*
 * The bones of a dressed model the rig has no joint for, turned as the clips have them (G-2252, `clips/full-pose.ts`): the
 * pelvis, the back, the neck and the shoulders before the limbs that hang from them, the feet and the toes after the legs.
 * A turn is told from the bind pose in the rig body's frame, as the clip's is from its own: both files are bound standing
 * upright in a T-pose with the feet flat, so nothing but the frame of the bone is between them.
 */

/** Normalised names of each in VRoid/VRM and Mixamo exports. */
const NAMES: Readonly<Record<(typeof EXTRA)[number], readonly string[]>> = {
  pelvis: ["chips", "hips"],
  spine: ["cspine", "spine"],
  chest: ["cchest", "spine1", "chest"],
  upperChest: ["cupperchest", "spine2", "upperchest"],
  neck: ["cneck", "neck"],
  clavicleL: ["lshoulder", "leftshoulder"],
  clavicleR: ["rshoulder", "rightshoulder"],
  footL: ["lfoot", "leftfoot"],
  footR: ["rfoot", "rightfoot"],
  toesL: ["ltoebase", "lefttoebase"],
  toesR: ["rtoebase", "righttoebase"],
};
/** The feet and the toes come after the legs. */
const LEGS = EXTRA.indexOf("footL");

interface Bone {
  readonly node: TransformNode;
  /** Its turn in the model's space and in its parent's, as the file and the figure's look have it. */
  readonly base: Matrix;
  readonly own: Quaternion;
}

const [turn, tmp, toModel, back, local] = [new Matrix(), new Matrix(), new Matrix(), new Matrix(), new Quaternion()];

export class FullBones {
  private readonly bones: readonly (Bone | null)[];
  /** The back and the shoulders turned last frame: they go back before anything else turns them. */
  private turned = false;
  private readonly foot = new Quaternion();

  constructor(
    nodes: readonly TransformNode[],
    prefix: string,
    private readonly space: ModelSpace,
    /** The feet's turns in the model's space as bound: they are read with the legs posed already. */
    flat: ReadonlyMap<TransformNode, Matrix>,
  ) {
    this.bones = EXTRA.map((b) => {
      const node = nodes.find((n) => NAMES[b].includes(normaliseBoneName(n.name, prefix)));
      if (!node) return null;
      const own = node.rotationQuaternion ?? Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
      node.rotationQuaternion = own;
      const foot = flat.get(node.parent as TransformNode);
      const base = foot ? Matrix.FromQuaternionToRef(own, new Matrix()).multiply(foot) : (flat.get(node) ?? space.turnOf(node)).clone();
      return { node, base, own: own.clone() };
    });
  }

  private lay(i: number, delta: Quaternion, w: number): void {
    const b = this.bones[i];
    if (!b || w < 1e-4) return;
    const { toBody } = this.space;
    Matrix.FromQuaternionToRef(delta, turn);
    toBody.multiplyToRef(turn, tmp);
    tmp.multiplyToRef(toBody.transposeToRef(toModel), turn);
    b.base.multiplyToRef(turn, tmp);
    tmp.multiplyToRef(this.space.turnOf(b.node.parent as TransformNode).transposeToRef(back), turn);
    Quaternion.FromRotationMatrixToRef(turn, local);
    Quaternion.SlerpToRef(b.node.rotationQuaternion!, local, w, b.node.rotationQuaternion!);
    this.space.forget(b.node);
  }

  /** Last frame's turns off the back and the shoulders. */
  release(): void {
    if (!this.turned) return;
    this.turned = false;
    for (const b of this.bones.slice(0, LEGS)) if (b) b.node.rotationQuaternion!.copyFrom(b.own);
  }

  /** The pelvis, the back, the neck and the shoulders, over what `SpineBend` did. */
  layBack(s: FullShown): void {
    for (let i = 0; i < LEGS; i++) {
      if (s.w[i]! < 1e-4) continue;
      this.lay(i, s.turns[i]!, s.w[i]!);
      this.turned = true;
    }
  }

  /** The feet and the toes, `shins` each shin's turn in the rig body's frame. */
  layFeet(s: FullShown, shins: readonly [Quaternion, Quaternion]): void {
    for (const side of [0, 1] as const) {
      const [foot, toes] = [LEGS + side, LEGS + 2 + side];
      shins[side].multiplyToRef(s.turns[foot]!, this.foot);
      this.lay(foot, this.foot, s.w[foot]!);
      const b = this.bones[toes];
      if (!b) continue;
      b.node.rotationQuaternion!.copyFrom(b.own);
      this.lay(toes, this.foot.multiply(s.turns[toes]!), s.w[toes]!);
    }
  }
}
