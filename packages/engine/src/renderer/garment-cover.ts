import { type AbstractMesh, type Mesh, MeshClass, type Scene, VertexBuffer } from "../babylon";
import { plainWeights } from "../npr/cloth-dent";
import { BodyGrid } from "./garment-fit";
import { roomAsOf } from "./pose-room";

/**
 * The model's cloth under a garment (ADR-0086, first layer against clipping): the triangles of its
 * top (and what it wears over the top) that the garment covers are not drawn while it is worn, so
 * a short sleeve or a collar cannot show through the jacket in motion. The skin of the arms and the
 * torso under it goes the same way (user notes of 19.11: the shoulders showed through the jacket). An open jacket covers the
 * sleeves, the back and the sides, not the front between its flaps: there the top stays, and a
 * little way in under them (`garment-opening.ts`).
 *
 * A triangle is covered when each of its corners has a garment vertex over it (`COVER`). The rest of
 * the cloth is drawn by a small mesh of its own (only the vertices it uses), since every instance
 * of a file shares the cloth's index buffer and the characters without the garment keep it whole.
 */

/**
 * A corner of the cloth is under the garment when a garment vertex stands over it: within `SIDE`
 * of the line along the cloth's normal and between `BELOW` under and `ABOVE` over it. Beside the
 * flaps of an open jacket the nearest garment vertex lies to the side, so the top shows there.
 */
export const COVER = { SIDE: 0.02, BELOW: 0.005, ABOVE: 0.06 } as const;

/** A cloth or a skin as its mesh gives it: three floats of position and normal per vertex. */
export interface Cloth {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
}

/** Whether a vertex of the cloth is under the garment (fitted, same space). */
export const coveredBy = (cloth: Cloth, garment: Float32Array): ((v: number) => boolean) => {
  const grid = new BodyGrid({ positions: garment, normals: garment });
  const p = cloth.positions;
  const n = cloth.normals;
  const near = new Map<number, boolean>();
  return (v) => {
    let c = near.get(v);
    if (c === undefined) {
      const [x, y, z] = [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!];
      const [nx, ny, nz] = [n[v * 3]!, n[v * 3 + 1]!, n[v * 3 + 2]!];
      c = grid.any(x, y, z, (g) => {
        const [dx, dy, dz] = [garment[g * 3]! - x, garment[g * 3 + 1]! - y, garment[g * 3 + 2]! - z];
        const up = dx * nx + dy * ny + dz * nz;
        return up >= -COVER.BELOW && up <= COVER.ABOVE && dx * dx + dy * dy + dz * dz - up * up <= COVER.SIDE * COVER.SIDE;
      });
      near.set(v, c);
    }
    return c;
  };
};

/** The indices of the triangles left drawn: those with a corner that may not be hidden. */
export const uncoveredTriangles = (idx: ArrayLike<number>, hides: (v: number) => boolean): number[] => {
  const out: number[] = [];
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!];
    if (!hides(a) || !hides(b) || !hides(c)) out.push(a, b, c);
  }
  return out;
};

/** A patch of cloth left drawn amid what is covered is no wider than this (m): a wider one is a part that shows. */
const PATCH = 0.08;
/**
 * `left` (of `all`) without the small patches on the arms (`onArm`) amid the covered cloth, that no edge of it bounds: under a sleeve whose
 * vertices lie further apart than `COVER` reaches, one of the shirt came through as the arm went across the body (ADR-0132 E14j).
 */
export const withoutPatches = (left: readonly number[], all: ArrayLike<number>, at: ArrayLike<number>, onArm: (v: number) => boolean): number[] => {
  // Corners at one place are one: a seam is no edge.
  const ids = new Map<string, number>();
  const idOf = (v: number): number => {
    const key = [0, 1, 2].map((k) => Math.round(at[v * 3 + k]! * 1e5)).join();
    return ids.get(key) ?? (ids.set(key, ids.size), ids.size - 1);
  };
  const edges = new Map<string, number>();
  const edgeOf = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const corners = (of: ArrayLike<number>, t: number): [number, number, number] => [idOf(of[t]!), idOf(of[t + 1]!), idOf(of[t + 2]!)];
  const edgesOf = ([a, b, c]: readonly number[]): string[] => [edgeOf(a!, b!), edgeOf(b!, c!), edgeOf(c!, a!)];
  for (let t = 0; t + 2 < all.length; t += 3) for (const e of edgesOf(corners(all, t))) edges.set(e, (edges.get(e) ?? 0) + 1);
  const up = new Map<number, number>();
  const root = (v: number): number => {
    let r = v;
    while (up.has(r)) r = up.get(r)!;
    return r;
  };
  for (let t = 0; t < left.length; t += 3) {
    const [a, b, c] = corners(left, t);
    for (const v of [b, c]) if (root(v) !== root(a)) up.set(root(v), root(a));
  }
  const patches = new Map<number, { readonly low: number[]; readonly high: number[]; stays: boolean }>();
  for (let t = 0; t < left.length; t += 3) {
    const k = corners(left, t);
    const r = root(k[0]);
    const p = patches.get(r) ?? { low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], stays: false };
    patches.set(r, p);
    p.stays ||= edgesOf(k).some((e) => edges.get(e)! < 2) || [0, 1, 2].some((j) => !onArm(left[t + j]!));
    for (let j = 0; j < 9; j++) {
      const x = at[left[t + Math.floor(j / 3)]! * 3 + (j % 3)]!;
      p.low[j % 3] = Math.min(p.low[j % 3]!, x);
      p.high[j % 3] = Math.max(p.high[j % 3]!, x);
    }
  }
  const stays = ({ low, high, stays: kept }: { low: number[]; high: number[]; stays: boolean }): boolean => kept || low.some((x, j) => high[j]! - x > PATCH);
  return left.filter((_, i) => stays(patches.get(root(idOf(left[i - (i % 3)]!)))!));
};

const KINDS = [
  [VertexBuffer.PositionKind, 3],
  [VertexBuffer.NormalKind, 3],
  [VertexBuffer.UVKind, 2],
  [VertexBuffer.MatricesIndicesKind, 4],
  [VertexBuffer.MatricesWeightsKind, 4],
  [VertexBuffer.MatricesIndicesExtraKind, 4],
  [VertexBuffer.MatricesWeightsExtraKind, 4],
] as const;

/** The triangles of a cloth left drawn and where its vertices are then. `firm`: those no arm presses in any more, the garment gives way in their place. */
export interface ClothRest {
  readonly indices: readonly number[];
  readonly at: ArrayLike<number>;
  readonly firm?: (v: number) => boolean;
}

/** A mesh of only the given triangles of `cloth`, on its skeleton, place and material; null when none are left. */
export const clothRemainder = (scene: Scene, cloth: AbstractMesh, { indices, at, firm }: ClothRest, name: string): Mesh | null => {
  if (indices.length === 0) return null;
  const remap = new Map<number, number>();
  const order: number[] = [];
  const local = indices.map((i) => {
    let j = remap.get(i);
    if (j === undefined) {
      j = order.length;
      remap.set(i, j);
      order.push(i);
    }
    return j;
  });
  const mesh = new MeshClass(name, scene);
  for (const [kind, size] of KINDS) {
    const data = kind === VertexBuffer.PositionKind ? at : cloth.getVerticesData(kind);
    if (!data) continue;
    const out = new Float32Array(order.length * size);
    const plain = firm && kind === VertexBuffer.MatricesWeightsKind ? plainWeights(data) : data;
    order.forEach((v, j) => {
      const from = firm?.(v) ? plain : data;
      for (let k = 0; k < size; k++) out[j * size + k] = from[v * size + k]!;
    });
    mesh.setVerticesData(kind, out, false, size);
  }
  mesh.setIndices(local);
  mesh.skeleton = cloth.skeleton;
  mesh.numBoneInfluencers = cloth.numBoneInfluencers;
  // The model's meshes face the other way about from a new one (G-2014): else the back of the cloth shows, lit from behind.
  mesh.sideOrientation = (cloth as Mesh).sideOrientation;
  mesh.parent = cloth.parent;
  mesh.position.copyFrom(cloth.position);
  mesh.rotationQuaternion = cloth.rotationQuaternion?.clone() ?? null;
  mesh.rotation.copyFrom(cloth.rotation);
  mesh.scaling.copyFrom(cloth.scaling);
  mesh.material = cloth.material;
  mesh.metadata = cloth.metadata as unknown;
  mesh.isPickable = false;
  // The box of the whole cloth, room and all: a figure's meshes may share one, wider than the cloth's own (`shareBodyBox`).
  const { minimum, maximum } = cloth.getBoundingInfo();
  mesh.buildBoundingInfo(minimum, maximum, mesh.worldMatrixFromCache);
  roomAsOf(mesh, cloth);
  return mesh;
};
