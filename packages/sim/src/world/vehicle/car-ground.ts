/**
 * The ground a car drives on: its height under a point (the world's, with the paving's lift), seen
 * from height `from` where floors lie over one another (a terrace over a car park, G-1016). Implemented
 * and read in `sim` alone (ADR-0120 D1), so it lives here and not among core's ports.
 */
export interface CarGround {
  heightAt(x: number, z: number, from?: number): number;
  /**
   * The highest ground in the world box [x0, x1] x [z0, z1] seen from up to `from`: at least
   * heightAt(x, z, f) for every (x, z) in the box and every f <= from. May be loose, never low.
   * Absent: no bound (every point sampled). With `need` (a caller asking only whether the highest is under it),
   * once a part of the bound alone reaches `need` that part may be given, itself no lower than `need`: the
   * answer to `highestIn(...) < need` is the same, without reading the rest.
   */
  highestIn?(x0: number, z0: number, x1: number, z1: number, from: number, need?: number): number;
  /** Open water under (x, z) seen from height `from` (a river's surface, not a bridge's deck over it); a test floor has none. */
  waterAt?(x: number, z: number, from: number): boolean;
  /**
   * A solid the body is kept out of (`collideSolids`) in the convex `outline` (a box's footprint, or a
   * segment) over the floor at `floor`, for a body `height` tall on it; a test floor has none.
   */
  solidIn?(outline: readonly { x: number; z: number }[], floor: number, height: number): boolean;
  /**
   * The edge of a solid's footprint nearest (x, z) within `reach`, of the solids `solidIn` reads: its way
   * (`along`, unit), the way off its line towards (x, z) (`out`, unit) and how far (x, z) is off its line
   * (`gap`); null with none, and on a test floor.
   */
  wallBy?(x: number, z: number, floor: number, height: number, reach: number): WallEdge | null;
}

/** A wall's edge by a point (`CarGround.wallBy`). */
export type WallEdge = { along: { x: number; z: number }; out: { x: number; z: number }; gap: number };

/**
 * `g` seen from `drop` m lower (G-1266): an upright car's roof asks the ground as its floor under it does, so a
 * deck over the car (a terrace over a car park, a viaduct) is no ground of its roof's, as of its wheels', while a
 * step of the terrain (seen from any height) still is.
 */
export const seenLower = (g: CarGround, drop: number): CarGround => {
  if (drop <= 0) return g;
  const { highestIn } = g;
  return {
    heightAt: (x, z, from = Infinity) => g.heightAt(x, z, from - drop),
    ...(highestIn && { highestIn: (x0, z0, x1, z1, from, need) => highestIn.call(g, x0, z0, x1, z1, from - drop, need) }),
  };
};
