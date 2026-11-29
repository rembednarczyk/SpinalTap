import { terrainHeightAt } from "@seki/core";
import { p1DriveFloor } from "../content/alchemia/parking";
import { surfaceLiftAt } from "../content/lublin/roads";
import type { GroundField } from "./ground";

/**
 * The surface vehicles drive on (G-1016): one query for the street's traffic and the player's car,
 * so both drive the same carriageways. The map's ground with the paving's lift, and over it or
 * under it a set piece's own carriageway: Alchemia's ramp and P-1 (`p1DriveFloor`), whose solids
 * are wedges and slabs the ground knows nothing of (it is dug out over the ramp, a terrace over P-1).
 */

/** The map's ground a vehicle drives at over (x, z): the world's, lifted where the renderer draws the paving (`SURFACE_LIFT`, G-130). */
export const roadHeightAt = (g: GroundField, x: number, z: number): number => {
  const y = g.heightAt(x, z);
  const grid = g.gridAt(x, z);
  return y + surfaceLiftAt(x, z, grid !== null && y !== terrainHeightAt(grid, x, z));
};

/** A set piece's own carriageway at (x, z), or null off every one. */
export const ownFloorAt = (x: number, z: number): number | null => p1DriveFloor(x, z);

/** A floor up to this much over the point asked from is still under it (a kerb's step; `groundHit` takes 0.5 m). */
const STEP = 0.5;

/**
 * The floor a vehicle drives on at (x, z) seen from height `from` (a wheel's mount): of the map's
 * ground and a set piece's carriageway the highest not over `from` by more than `STEP`, so a car on
 * the terrace over P-1 drives on the terrace and one under it on P-1's floor. Under both, the higher.
 */
export const driveHeightAt = (g: GroundField, x: number, z: number, from = Infinity): number => {
  const road = roadHeightAt(g, x, z);
  const own = ownFloorAt(x, z);
  if (own === null) return road;
  const hi = Math.max(road, own);
  const lo = Math.min(road, own);
  return hi <= from + STEP || lo > from + STEP ? hi : lo;
};

/** The lowest floor a vehicle drives on at (x, z): under it, it is under the map. */
export const lowestDriveHeightAt = (g: GroundField, x: number, z: number): number => {
  const road = roadHeightAt(g, x, z);
  const own = ownFloorAt(x, z);
  return own === null ? road : Math.min(road, own);
};
