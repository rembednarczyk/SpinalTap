import { type Matrix, type Mesh, type Skeleton, type TransformNode, Vector3 } from "../babylon";
import type { LegInView } from "../camera/view-kick";
import { armMesh } from "./arm-mesh";
import { type BoneRest, type BoneSetter, boneRest } from "./fpp-bones";
import type { ModelInstance } from "./model-library";
import { normaliseBoneName } from "./model-rig";

/*
 * Her kicking leg in first person (ADR-0125 4b2a): the triangles her left leg's bones move, of the
 * instance of her model the FPP arms are made from (`FppHands`), drawn only while a kick is under way.
 */

const FOOT = ["lfoot", "leftfoot", "footl"];
/** A bone of a skirt, by the file's name: it is not the leg's. */
const SKIRT = /skirt/i;
const TOES = ["ltoebase", "lefttoebase", "lefttoes", "toebasel", "ltoe"];

interface Leg {
  readonly hips: BoneRest;
  /** From the hips' joint to the hip's in the bind pose. */
  readonly toHip: Vector3;
  readonly thigh: BoneRest;
  readonly shin: BoneRest;
  readonly foot: BoneRest;
  /** The model's nodes from its root down to the hips. */
  readonly chain: readonly TransformNode[];
}

export class FppLeg {
  private constructor(
    private readonly leg: Leg,
    private readonly meshes: readonly Mesh[],
    private readonly bones: BoneSetter,
  ) {}

  /** The meshes of the leg, drawn or not. */
  get drawn(): readonly Mesh[] {
    return this.meshes.filter((m) => m.isEnabled(false));
  }

  /** The leg's bones from the hip to the foot (the tests ask where they are). */
  get joints(): readonly TransformNode[] {
    return [this.leg.thigh.node, this.leg.shin.node, this.leg.foot.node];
  }

  /**
   * The leg of `model`, standing at bind facing +Z under `holder`; `inv` takes the world into the
   * viewmodel's space and `boneIndices` finds a mesh's bones. Null when the model has no such leg.
   */
  static create(model: ModelInstance, thigh: TransformNode, shin: TransformNode, holder: TransformNode, inv: Matrix, bones: BoneSetter, boneIndices: (s: Skeleton, nodes: ReadonlySet<TransformNode>) => Set<number>): FppLeg | null {
    const named = (of: TransformNode, names: readonly string[]) => of.getChildren((n): n is TransformNode => names.includes(normaliseBoneName(n.name, model.prefix)), false)[0];
    const foot = named(shin, FOOT);
    const toes = foot && named(foot, TOES);
    const hips = thigh.parent as TransformNode | null;
    if (!foot || !toes || !hips) return null;
    const at = (n: TransformNode) => Vector3.TransformCoordinates(n.getAbsolutePosition(), inv);
    const ahead = Vector3.Forward();
    const chain: TransformNode[] = [];
    for (let n = hips.parent as TransformNode | null; n && n !== holder; n = n.parent as TransformNode | null) chain.unshift(n);
    const leg: Leg = {
      hips: boneRest(hips, Vector3.Up(), ahead, inv),
      toHip: at(thigh).subtract(at(hips)),
      thigh: boneRest(thigh, at(shin).subtract(at(thigh)), ahead, inv),
      shin: boneRest(shin, at(foot).subtract(at(shin)), ahead, inv),
      foot: boneRest(foot, at(toes).subtract(at(foot)), Vector3.Up(), inv),
      chain,
    };
    // The leg alone: the skirt hangs on bones of its own under the thigh, and would stand up before the eye with it.
    // The other bones there carry the thigh's own skin (`J_Sec_L_UpperLeg`).
    const kept = new Set<TransformNode>([thigh, ...thigh.getDescendants(false).filter((n): n is TransformNode => "rotation" in n && !SKIRT.test(n.name))]);
    const meshes: Mesh[] = [];
    for (const m of model.meshes) {
      const part = m.skeleton && m.getTotalVertices() > 0 ? armMesh(m as Mesh, boneIndices(m.skeleton, kept), `vm-leg-${m.name}`) : null;
      if (!part) continue;
      // Skinned, its bounds are those of the bind pose far round the camera: never culled.
      part.alwaysSelectAsActiveMesh = true;
      part.setEnabled(false);
      meshes.push(part);
    }
    return meshes.length > 0 ? new FppLeg(leg, meshes, bones) : null;
  }

  /** The leg where the view's kick has it; null puts it away. */
  pose(kick: LegInView | null): void {
    for (const m of this.meshes) if (m.isEnabled(false) !== (kick !== null)) m.setEnabled(kick !== null);
    if (!kick) return;
    const { hips, toHip, thigh, shin, foot, chain } = this.leg;
    for (const n of chain) n.computeWorldMatrix(true);
    this.bones.set(hips, Vector3.Up(), Vector3.Forward(), kick.hip.subtract(toHip));
    this.bones.set(thigh, kick.thigh.along, kick.thigh.front, null);
    this.bones.set(shin, kick.shin.along, kick.shin.front, null);
    this.bones.set(foot, kick.foot.along, kick.foot.front, null);
  }

  dispose(): void {
    for (const m of this.meshes) m.dispose(false, false);
  }
}
