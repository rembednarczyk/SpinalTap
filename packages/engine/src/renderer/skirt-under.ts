import { type AbstractMesh, type Mesh, type Skeleton, VertexBuffer } from "../babylon";
import { drawsMoonShadow } from "../npr/moon-shadow";
import { armBoneOf } from "./model-rig";
import { toonSourceOf } from "./model-library";

/*
 * The file's own short skirt under the long one of an older figure (`buildSkirt`) is not drawn, nor the skin it covers
 * (G-2110): it came out through the long skirt at every step. The files' geometry is shared, also with those who wear no
 * long skirt, so nothing is cut of it: the triangles under the skirt go last in its list, and a figure in a long skirt
 * draws the list up to them, by its own sub-mesh. Skirt off (seated, falling), it draws the whole list again, and
 * always into its shadow: the long skirt casts none, and between the top and the legs the shadow came apart.
 */

/** Only what comes so far under the long skirt's waist is left out: the belt over it stays under the top. The short skirt ends so far over the long one's hem at least (the file's metres). */
const WAIST = 0.02;
const HEM = 0.05;
/** More weight than this on an arm, and it is the hand, which may hang as low as the hips. */
const ARM = 0.05;

/** How high the long skirt is on a figure, and how high its head's bone (m). */
export interface SkirtHeights {
  readonly waist: number;
  readonly hem: number;
  readonly head: number;
}

const headIn = (skeleton: Skeleton): number | null =>
  skeleton.bones.find((b) => /_C_Head$/.test(b.name))?.getAbsoluteInverseBindMatrix().clone().invert().getTranslation().y ?? null;

/** How many of its indices each file's geometry draws under a long skirt: one number for all, a long skirt is as high as its figure. */
const known = new WeakMap<object, number>();

/** Puts the triangles of `mesh` that come under `from` and not under `to` last in its geometry's list; gives how many indices are before them. */
const putLast = (mesh: Mesh, skeleton: Skeleton, from: number, to: number): number => {
  const list = mesh.getIndices()!;
  const [at, bones, weights] = [VertexBuffer.PositionKind, VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind].map((k) => mesh.getVerticesData(k));
  if (!at || !bones || !weights) return list.length;
  const arm = skeleton.bones.map((b) => armBoneOf(b.name) !== null);
  const onArm = (v: number): boolean => [0, 1, 2, 3].reduce((sum, k) => sum + (arm[bones[v * 4 + k]!] ? weights[v * 4 + k]! : 0), 0) > ARM;
  const under = (t: readonly number[]): boolean => {
    const low = Math.min(...t.map((v) => at[v * 3 + 1]!));
    return low < from && low >= to && !t.some(onArm);
  };
  const [drawn, covered]: [number[], number[]] = [[], []];
  for (let i = 0; i < list.length; i += 3) {
    const t = [list[i]!, list[i + 1]!, list[i + 2]!];
    (under(t) ? covered : drawn).push(...t);
  }
  if (covered.length > 0) mesh.setIndices([...drawn, ...covered], mesh.getTotalVertices());
  return drawn.length;
};

const lowestOf = (mesh: Mesh): number => {
  const at = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  let low = Infinity;
  for (const v of mesh.getIndices()!) low = Math.min(low, at[v * 3 + 1]!);
  return low;
};

const draw = (mesh: Mesh, count: number): void => {
  const sub = mesh.subMeshes?.[0];
  if (!sub || sub.indexCount === count) return;
  sub.indexCount = count;
  // Not all of the mesh, it has bounds of its own: the whole mesh's.
  sub.setBoundingInfo(mesh.getBoundingInfo());
};

/** The meshes of one figure in a long skirt that have something under it. */
export class UnderSkirt {
  private readonly parts: readonly { readonly mesh: Mesh; readonly drawn: number; forget(): void }[];
  private on = false;

  constructor(meshes: readonly AbstractMesh[], { waist, hem, head }: SkirtHeights) {
    const worn = (part: string): Mesh[] => (meshes as readonly Mesh[]).filter((m) => toonSourceOf(m)?.source.part === part && m.skeleton && m.geometry && m.getTotalIndices() > 0);
    const legs = worn("legs");
    const top = legs[0] ? headIn(legs[0].skeleton!) : null;
    const size = (top ?? 0) / head;
    // Trousers go on under the hem as the legs do: they are not under the skirt whole.
    const short = Math.min(...legs.map(lowestOf));
    const under = top !== null && short > hem * size + HEM ? [...legs, ...worn("skin")] : [];
    this.parts = under.flatMap((mesh) => {
      const drawn = known.get(mesh.geometry!) ?? putLast(mesh, mesh.skeleton!, waist * size - WAIST, short);
      known.set(mesh.geometry!, drawn);
      if (drawn >= mesh.getTotalIndices()) return [];
      const before = mesh.onBeforeRenderObservable.add(() => {
        if (this.on && drawsMoonShadow(mesh.getScene())) draw(mesh, mesh.getTotalIndices());
      });
      const after = mesh.onAfterRenderObservable.add(() => {
        if (this.on) draw(mesh, drawn);
      });
      const forget = (): void => {
        mesh.onBeforeRenderObservable.remove(before);
        mesh.onAfterRenderObservable.remove(after);
      };
      return [{ mesh, drawn, forget }];
    });
  }

  /** Whether the long skirt is on now: what is under it is left out, or drawn. */
  sync(on: boolean): void {
    this.on = on;
    for (const { mesh, drawn } of this.parts) draw(mesh, on ? drawn : mesh.getTotalIndices());
  }

  /** The look is taken off: the meshes draw all they have again. */
  undo(): void {
    this.sync(false);
    for (const p of this.parts) p.forget();
  }
}
