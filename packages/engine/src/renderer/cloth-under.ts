import { type AbstractMesh, type Mesh, VertexBuffer } from "../babylon";
import { type Tucked, isStiff, middleOf } from "./cloth-room";
import { toonSourceOf } from "./model-library";

/*
 * The top of a skirt or trousers under the file's own top (G-2110). They go by other weights, a few millimetres apart:
 * with the back bent and turned by a gait's clip the belt came out through the knitwear, a dark hole on the belly. What
 * lies close under the top goes by the top's weights there and a centimetre in, and what is well under it is not drawn.
 */

/** So far from the top's hem, and to either side from where it is open, what it covers is still drawn (m): one looks in there. */
const MOUTH = 0.035;
/** Cloth so far under the top goes with it whole, and by its own weights from the second on (m): trousers in a wide hoodie bend as legs do. */
const CLOSE = [0.02, 0.04] as const;
/** Under the hem it goes with the top less and less down to so far (m), or the cloth a lifted thigh pushes out came through over the hem. */
const BELOW = 0.05;
/** What lies nearer under the top than this is taken in to it (m). */
const APART = 0.012;
/** The top may be this far under what it covers (m): in places the two go through each other. */
const THROUGH = 0.012;
/** The top is told in slices this high (m). */
const SLICE = 0.02;

interface Worn {
  readonly at: ArrayLike<number>;
  readonly bones: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
  readonly triangles: ArrayLike<number>;
}
const read = (mesh: AbstractMesh): Worn | null => {
  const [at, bones, weights] = [VertexBuffer.PositionKind, VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind].map((k) => mesh.getVerticesData(k));
  const triangles = mesh.getIndices();
  return at && bones && weights && triangles ? { at, bones, weights, triangles } : null;
};

/** Where a level line out of the body meets the top: how far on (m), and the corners it is between with their shares. */
interface Over {
  readonly off: number;
  readonly of: Worn;
  readonly corners: readonly (readonly [vertex: number, share: number])[];
}

/** The top's triangles by the slices they cross. */
class Top {
  private readonly slices = new Map<number, (readonly [Worn, number])[]>();

  constructor(tops: readonly Worn[]) {
    for (const top of tops)
      for (let i = 0; i < top.triangles.length; i += 3) {
        const ys = [0, 1, 2].map((k) => top.at[top.triangles[i + k]! * 3 + 1]!);
        for (let s = Math.floor(Math.min(...ys) / SLICE); s <= Math.floor(Math.max(...ys) / SLICE); s++) {
          const slice = this.slices.get(s);
          if (slice) slice.push([top, i]);
          else this.slices.set(s, [[top, i]]);
        }
      }
  }

  /** The cloth over the point as `over`, or that of the hem at most `most` over it, and how far up that is (m). */
  overOrHem(x: number, y: number, z: number, dx: number, dz: number, most = BELOW): readonly [Over, number] | null {
    for (let up = 0; up < most; up += 0.005) {
      const over = this.over(x, y + up, z, dx, dz);
      if (over) return [over, up];
    }
    return null;
  }

  /** The outermost cloth over (x, y, z) level out along (dx, dz), or null. */
  over(x: number, y: number, z: number, dx: number, dz: number): Over | null {
    let out: Over | null = null;
    for (const [of, i] of this.slices.get(Math.floor(y / SLICE)) ?? []) {
      const cut: { a: number; b: number; s: number; side: number; along: number }[] = [];
      for (let k = 0; k < 3; k++) {
        const [a, b] = [of.triangles[i + k]!, of.triangles[i + ((k + 1) % 3)]!];
        const [ya, yb] = [of.at[a * 3 + 1]! - y, of.at[b * 3 + 1]! - y];
        if (ya < 0 === yb < 0) continue;
        const s = ya / (ya - yb);
        const px = of.at[a * 3]! * (1 - s) + of.at[b * 3]! * s - x;
        const pz = of.at[a * 3 + 2]! * (1 - s) + of.at[b * 3 + 2]! * s - z;
        cut.push({ a, b, s, side: px * dz - pz * dx, along: px * dx + pz * dz });
      }
      const [p, q] = cut;
      if (!p || !q || p.side < 0 === q.side < 0) continue;
      const u = p.side / (p.side - q.side);
      const off = p.along + (q.along - p.along) * u;
      if (off < -THROUGH || (out && off <= out.off)) continue;
      out = { off, of, corners: [[p.a, (1 - u) * (1 - p.s)], [p.b, (1 - u) * p.s], [q.a, u * (1 - q.s)], [q.b, u * q.s]] };
    }
    return out;
  }
}

/** The weights of vertex `v` of `own`, `share` of the way to those of the top over it: its four heaviest bones. */
const mixed = (own: Worn, v: number, { of, corners }: Over, share: number): [bone: number, weight: number][] => {
  const by = new Map<number, number>();
  const add = (w: Worn, i: number, much: number): void => {
    for (let k = i * 4; k < i * 4 + 4; k++) if (w.weights[k]! > 0) by.set(w.bones[k]!, (by.get(w.bones[k]!) ?? 0) + w.weights[k]! * much);
  };
  add(own, v, 1 - share);
  for (const [i, s] of corners) add(of, i, s * share);
  const most = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = most.reduce((all, [, w]) => all + w, 0) || 1;
  return most.map(([b, w]) => [b, w / sum]);
};

const done = new WeakSet<object>();

/** Has what is worn under the file's top go with it, and leaves out what never shows, once for the file's own geometry; before `readClothRoom`. */
export const tuckUnderTop = (meshes: readonly AbstractMesh[]): Tucked => {
  const tucked = new Map<AbstractMesh, Float32Array>();
  const partOf = (m: AbstractMesh) => toonSourceOf(m)?.source.part;
  const legs = meshes.filter((m) => partOf(m) === "legs" && m.skeleton && !isStiff(m) && (m as Mesh).geometry && !done.has((m as Mesh).geometry!));
  for (const m of legs) {
    done.add((m as Mesh).geometry!);
    const own = read(m);
    const top = new Top(meshes.filter((t) => partOf(t) === "torso" && t.skeleton === m.skeleton).flatMap((t) => read(t) ?? []));
    if (!own) continue;
    const [mx, mz] = middleOf(m.skeleton!);
    const [at, bones, weights] = [own.at, own.bones, own.weights].map((data) => Float32Array.from(data)) as [Float32Array, Float32Array, Float32Array];
    const shares = new Float32Array(at.length / 3);
    tucked.set(m, shares);
    const hidden = new Set<number>();
    for (const v of new Set(Array.from(own.triangles))) {
      const [x, y, z] = [own.at[v * 3]!, own.at[v * 3 + 1]!, own.at[v * 3 + 2]!];
      const long = Math.hypot(x - mx, z - mz) || 1;
      const [dx, dz] = [(x - mx) / long, (z - mz) / long];
      const found = top.overOrHem(x, y, z, dx, dz);
      if (!found) continue;
      const [over, up] = found;
      const near = Math.max(0, Math.min(1, (CLOSE[1] - over.off) / (CLOSE[1] - CLOSE[0]))) * (1 - up / BELOW);
      shares[v] = near;
      if (near > 0) {
        const to = mixed(own, v, over, near);
        for (let k = 0; k < 4; k++) [bones[v * 4 + k], weights[v * 4 + k]] = to[k] ?? [0, 0];
        const inTo = Math.max(0, APART - over.off) * near;
        at[v * 3] = x - dx * inTo;
        at[v * 3 + 2] = z - dz * inTo;
      }
      if (up === 0 && top.over(x, y - MOUTH, z, dx, dz) && [-MOUTH, MOUTH].every((s) => top.over(x + dz * s, y, z - dx * s, dx, dz))) hidden.add(v);
    }
    // New points would box the file's meshes anew, unskinned (`model-bounds.ts`); these went in, the old boxes hold them.
    const boxes = (m as Mesh).geometry!.meshes.map((of) => [of, of.getBoundingInfo()] as const);
    m.setVerticesData(VertexBuffer.PositionKind, at);
    for (const [of, box] of boxes) of.buildBoundingInfo(box.minimum, box.maximum, of.worldMatrixFromCache);
    m.setVerticesData(VertexBuffer.MatricesIndicesKind, bones, false, 4);
    m.setVerticesData(VertexBuffer.MatricesWeightsKind, weights, false, 4);
    const left: number[] = [];
    for (let i = 0; i < own.triangles.length; i += 3) {
      const t = [own.triangles[i]!, own.triangles[i + 1]!, own.triangles[i + 2]!];
      if (!t.every((v) => hidden.has(v))) left.push(...t);
    }
    if (left.length > 0 && left.length < own.triangles.length) (m as Mesh).setIndices(left, m.getTotalVertices());
  }
  return tucked;
};

/**
 * Leaves out the skin under what `tuckUnderTop` had go with the top: it still goes by the legs, and a thigh or a hip came
 * out through the trousers and the skirt right under the hem. Only where the cloth of the legs is over it and goes on
 * down, so far as that is moved and a mouth more; once for the file's own geometry, after the skin was read (`skinOf`).
 */
export const hideSkinUnderTucked = (meshes: readonly AbstractMesh[]): void => {
  const partOf = (m: AbstractMesh) => toonSourceOf(m)?.source.part;
  for (const m of meshes) {
    const geometry = (m as Mesh).geometry;
    if (partOf(m) !== "skin" || !m.skeleton || !geometry || done.has(geometry)) continue;
    done.add(geometry);
    const own = read(m);
    if (!own) continue;
    const [top, legs] = (["torso", "legs"] as const).map((part) => new Top(meshes.filter((t) => partOf(t) === part && t.skeleton === m.skeleton).flatMap((t) => read(t) ?? []))) as [Top, Top];
    const [mx, mz] = middleOf(m.skeleton);
    const covered = (v: number): boolean => {
      const [x, y, z] = [own.at[v * 3]!, own.at[v * 3 + 1]!, own.at[v * 3 + 2]!];
      const long = Math.hypot(x - mx, z - mz) || 1;
      const [dx, dz] = [(x - mx) / long, (z - mz) / long];
      return [0, MOUTH].every((down) => legs.over(x, y - down, z, dx, dz)) && !!top.overOrHem(x, y, z, dx, dz, BELOW + MOUTH);
    };
    const known = new Map<number, boolean>();
    const left: number[] = [];
    for (let i = 0; i < own.triangles.length; i += 3) {
      const t = [own.triangles[i]!, own.triangles[i + 1]!, own.triangles[i + 2]!];
      for (const v of t) if (!known.has(v)) known.set(v, covered(v));
      if (!t.every((v) => known.get(v))) left.push(...t);
    }
    if (left.length > 0 && left.length < own.triangles.length) (m as Mesh).setIndices(left, m.getTotalVertices());
  }
};
