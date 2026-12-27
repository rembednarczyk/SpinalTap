import { type AbstractMesh, type Mesh, type TransformNode, Vector3, VertexBuffer } from "../babylon";
import { armMesh } from "./arm-mesh";
import { roomToMove } from "./model-bounds";
import { normaliseBoneName } from "./model-rig";

/*
 * Shorts under a model's skirt (ADR-0125 4b2a, `CharacterModelSpec.shorts`). A skirt hangs from the thighs, so a kick
 * thrown hip high opens it to the front and from below, whatever its springs do. The shorts are the body's own
 * triangles round the hips and down the thighs, a little off them, in the skirt's cloth: they move with the skin
 * under them and need no file. They end above the hem, so a skirt that hangs covers them.
 */

const HIPS = "chips";
const THIGHS = ["lupperleg", "rupperleg"] as const;
/** VRoid's own bones of the thighs' soft skin. */
const SOFT = ["jseclupperleg", "jsecrupperleg"] as const;
const KNEE = "llowerleg";
/** A bone of a skirt, by the file's name. */
export const SKIRT = /skirt/i;
/** How far down the thigh they reach (a share of it): the skirt's hem hangs at about half. */
const LENGTH = 0.36;
/** How far off the skin (m): under the skirt, clear of the skin's own depth. */
const OFF_SKIN = 0.003;

/** A vertex of the mesh's own triangles that hangs on a skirt's bone (the parts of a file share one vertex table). */
const hanging = (m: AbstractMesh): number | undefined => {
  const hung = new Set(m.skeleton?.bones.filter((b) => SKIRT.test(b.getTransformNode()?.name ?? b.name)).map((b) => b.getIndex()));
  const idx = m.getVerticesData(VertexBuffer.MatricesIndicesKind);
  const w = m.getVerticesData(VertexBuffer.MatricesWeightsKind);
  if (hung.size === 0 || !idx || !w) return undefined;
  return m.getIndices()?.find((v) => [0, 1, 2, 3].some((k) => w[v * 4 + k]! > 0 && hung.has(idx[v * 4 + k]!)));
};

/**
 * Dresses the figure of `meshes` (standing as in its file) in shorts under its skirt. `partOf` tells what a mesh of it
 * is; none for a figure without a skirt hung on bones of its own, or without the legs' bones.
 */
export const wearShorts = (meshes: readonly AbstractMesh[], partOf: (m: AbstractMesh) => string | null, prefix: string): Mesh[] => {
  const skirt = meshes.find((m) => partOf(m) === "legs" && hanging(m) !== undefined);
  const cloth = skirt?.getVerticesData(VertexBuffer.UVKind);
  if (!skirt || !cloth) return [];
  const spot = hanging(skirt)! * 2;
  const out: Mesh[] = [];
  for (const m of meshes) {
    if (!m.skeleton || partOf(m) !== "skin") continue;
    const bones = new Map<string, { readonly index: number; readonly node: TransformNode }>();
    for (const b of m.skeleton.bones) {
      const node = b.getTransformNode();
      if (node) bones.set(normaliseBoneName(node.name, prefix), { index: b.getIndex(), node });
    }
    const [hips, left, right, knee] = [HIPS, ...THIGHS, KNEE].map((n) => bones.get(n));
    if (!hips || !left || !right || !knee) continue;
    const inv = m.computeWorldMatrix(true).clone().invert();
    const height = (n: TransformNode): number => {
      n.computeWorldMatrix(true);
      return Vector3.TransformCoordinates(n.getAbsolutePosition(), inv).y;
    };
    const hem = height(left.node) + (height(knee.node) - height(left.node)) * LENGTH;
    const shorts = armMesh(m as Mesh, new Set([hips, left, right, ...SOFT.map((n) => bones.get(n))].flatMap((b) => b?.index ?? [])), `${m.name}-shorts`, (_x, y) => y > hem);
    if (!shorts) continue;
    const at = shorts.getVerticesData(VertexBuffer.PositionKind)!;
    const n = shorts.getVerticesData(VertexBuffer.NormalKind)!;
    shorts.setVerticesData(VertexBuffer.PositionKind, at.map((v, i) => v + n[i]! * OFF_SKIN));
    // One plain spot of the skirt's cloth all over: its own pattern is cut for the skirt.
    shorts.setVerticesData(VertexBuffer.UVKind, Float32Array.from({ length: (at.length / 3) * 2 }, (_, i) => cloth[spot + (i % 2)]!));
    // The figure's own meshes face the other way about from a new one, in the same mirrored root.
    shorts.sideOrientation = (m as Mesh).sideOrientation;
    shorts.material = skirt.material;
    shorts.metadata = skirt.metadata as unknown;
    roomToMove(shorts);
    out.push(shorts);
  }
  return out;
};
