/**
 * Surfaces turned inside out (ADR-0132 E2b), two ways an author does it: the normals against the triangles (the
 * light falls from the wrong side) and the triangles turned with them (a one-sided material is looked through).
 */
import { Surface, type Triangles } from "./surface.ts";

export interface ShadedTriangles extends Triangles {
  readonly name: string;
  readonly normals: Float32Array;
}

export interface Facing {
  readonly part: string;
  /** Triangles whose normals point behind them, % of the part. */
  readonly against: number;
  /** Rays from outside that meet the part from behind, % of those that meet it; null when hardly any do. */
  readonly behind: number | null;
}

/** Between two rays of one direction, metres. */
const STEP = 0.012;
/** Fewer rays than this say nothing about a part (an eye's highlight, the mouth's inside). */
export const MIN_RAYS = 40;

/** Triangles of a part whose three normals together point away from its front, %. */
export const againstPct = ({ positions: p, normals: n, indices }: ShadedTriangles): number => {
  let bad = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const [ux, uy, uz] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const [vx, vy, vz] = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
    const face = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    let dot = 0;
    for (let k = 0; k < 3; k++) dot += face[k]! * (n[a + k]! + n[b + k]! + n[c + k]!);
    if (dot < 0) bad++;
  }
  return indices.length === 0 ? 0 : (300 * bad) / indices.length;
};

/** The six sides and the eight corners of a cube, looking in. */
const DIRECTIONS: readonly (readonly [number, number, number])[] = [-1, 0, 1]
  .flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z] as const)))
  .filter(([x, y, z]) => Math.abs(x) + Math.abs(y) + Math.abs(z) === 1 || Math.abs(x * y * z) === 1);

const cross = (a: readonly number[], b: readonly number[]): [number, number, number] => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const unit = (a: readonly number[]): [number, number, number] => {
  const l = Math.hypot(...a);
  return [a[0]! / l, a[1]! / l, a[2]! / l];
};

export const facing = (parts: readonly ShadedTriangles[], step = STEP): Facing[] => {
  const owner: number[] = [];
  const all = {
    positions: Float32Array.from({ length: parts.reduce((n, p) => n + p.positions.length, 0) }),
    indices: Uint32Array.from({ length: parts.reduce((n, p) => n + p.indices.length, 0) }),
  };
  let [v, t] = [0, 0];
  parts.forEach((p, i) => {
    all.positions.set(p.positions, v * 3);
    p.indices.forEach((x, k) => (all.indices[t + k] = x + v));
    for (let k = 0; k < p.indices.length; k += 3) owner.push(i);
    v += p.positions.length / 3;
    t += p.indices.length;
  });
  const surface = new Surface(all);
  const met = parts.map(() => ({ front: 0, behind: 0 }));
  if (surface.count > 0) {
    const b = surface.bounds;
    const middle = [0, 1, 2].map((k) => (b[k]! + b[k + 3]!) / 2);
    const half = [0, 1, 2].map((k) => (b[k + 3]! - b[k]!) / 2);
    const back = 2 * Math.hypot(...half) + step;
    /** How far the box of the figure goes from its middle along a direction. */
    const reach = (d: readonly number[]): number => half.reduce((n, h, k) => n + h * Math.abs(d[k]!), 0);
    for (const way of DIRECTIONS) {
      const d = unit(way);
      const right = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const up = cross(right, d);
      const [wide, high] = [reach(right), reach(up)];
      for (let x = -wide + step / 2; x < wide; x += step)
        for (let y = -high + step / 2; y < high; y += step) {
          const from = [0, 1, 2].map((k) => middle[k]! - d[k]! * back + right[k]! * x + up[k]! * y) as [number, number, number];
          const hit = surface.cast(from, d);
          if (hit) met[owner[hit.triangle]!]![hit.front ? "front" : "behind"]++;
        }
    }
  }
  return parts.map((p, i) => {
    const { front, behind } = met[i]!;
    return { part: p.name, against: againstPct(p), behind: front + behind < MIN_RAYS ? null : (100 * behind) / (front + behind) };
  });
};
