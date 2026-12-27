import { Bone, Matrix, type Mesh, type Scene, Skeleton, Vector3, VertexBuffer } from "../babylon";
import { DENT_FLAG, DENT_SCALE } from "../npr/cloth-dent";
import { DentRows, type Skin } from "./cloth-room";
import type { DentArm, GivingCloth } from "./upper-rig";

/*
 * The long skirt of an older figure (`buildSkirt`) gives way under an arm as the file's clothes do (G-2110): it hangs
 * from the rig's body in one piece, so it gets a skeleton of its own, one still bone and the two rows of the arms.
 */

/** The room of the skirt over the legs of the file: `toModel` takes a point of the rig's body to the model's space, both in the file's metres; `size`: the file's metres in one of the rig's. */
export interface SkirtOver {
  readonly skin: Skin;
  readonly middle: readonly [number, number];
  readonly size: number;
  /** How high the hips are (the file's metres). */
  readonly hips: number;
  toModel(p: Vector3, out: Vector3): Vector3;
}

/** The thighs come this far ahead and behind under it, for each metre under the hips. */
const STRIDE = [-0.5, -0.25, 0, 0.25, 0.5] as const;

export class SkirtCloth implements GivingCloth {
  private readonly rows: DentRows;
  private readonly skeleton: Skeleton;

  constructor(scene: Scene, skirt: Mesh, over: SkirtOver) {
    this.skeleton = new Skeleton(`${skirt.name}-bones`, skirt.name, scene);
    // Its bone is where the skirt is.
    new Bone("skirt", this.skeleton, null, Matrix.Identity()).linkTransformNode(skirt);
    this.rows = new DentRows([this.skeleton], [0, 0]);
    const at = skirt.getVerticesData(VertexBuffer.PositionKind)!;
    const n = at.length / 3;
    const weights = new Float32Array(n * 4);
    const p = new Vector3();
    for (let i = 0; i < n; i++) {
      over.toModel(p.set(at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!).scaleInPlace(over.size), p);
      const under = Math.max(0, over.hips - p.y);
      // Pressed in to the legs at rest, it let the one that steps through.
      const room = Math.min(...STRIDE.map((s) => over.skin.roomAt(p.x, p.y, p.z + s * under, over.middle, true)));
      weights[i * 4] = DENT_FLAG + (DENT_SCALE * room) / over.size;
    }
    skirt.setVerticesData(VertexBuffer.MatricesIndicesKind, new Float32Array(n * 4), false, 4);
    skirt.setVerticesData(VertexBuffer.MatricesWeightsKind, weights, false, 4);
    // As the clothes' meshes, or it would be another shader.
    skirt.numBoneInfluencers = 4;
    skirt.skeleton = this.skeleton;
    skirt.onDisposeObservable.addOnce(() => this.skeleton.dispose());
  }

  set(arms: readonly [DentArm, DentArm], strength: number, turned: number): void {
    this.rows.set(arms, strength, turned);
  }
}
