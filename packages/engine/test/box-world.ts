import type { Vec3 } from "@seki/core";
import type { WallProbe } from "../src/renderer/body-lay";

/** A box of a wall, a car or a floor (m). */
export interface Box {
  readonly min: Vec3;
  readonly max: Vec3;
}
export const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
/** Ground as far as a body reaches. */
export const GROUND = box(-50, 50, -1, 0, -50, 50);

/** How far along the ray `b` is entered (null: not within `max`). From inside it, at once. */
const enter = (b: Box, o: Vec3, d: Vec3, max: number): number | null => {
  let [near, far] = [0, max];
  for (const i of ["x", "y", "z"] as const) {
    if (Math.abs(d[i]) < 1e-9) {
      if (o[i] < b.min[i] || o[i] > b.max[i]) return null;
      continue;
    }
    const [p, q] = [(b.min[i] - o[i]) / d[i], (b.max[i] - o[i]) / d[i]];
    near = Math.max(near, Math.min(p, q));
    far = Math.min(far, Math.max(p, q));
  }
  return near <= far ? near : null;
};

/** The rays of a world of boxes, as the simulation's of its solids. */
export const boxProbe =
  (boxes: readonly Box[]): WallProbe =>
  (o, d, max) => {
    const hits = boxes.map((b) => enter(b, o, d, max)).filter((t) => t !== null);
    return hits.length ? Math.min(...hits) : null;
  };

/** How deep the way from `from` to `to` goes into any of `boxes` (m): past the near side of it, all the way to `to`. */
export const pastWall = (boxes: readonly Box[], from: Vec3, to: Vec3): number => {
  const v = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  const n = Math.hypot(v.x, v.y, v.z);
  const at = boxProbe(boxes)(from, { x: v.x / n, y: v.y / n, z: v.z / n }, n);
  return at === null ? 0 : n - at;
};
