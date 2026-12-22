import { terrainHeightAt } from "@seki/core";
import { P1_DRIVE_BOX, p1DriveFloor, p1DriveFloorIn } from "../content/alchemia/parking";
import { surfaceLiftAt, surfaceLiftIn, waterSurfaceAt } from "../content/lublin/surfaces";
import { W3_BASIN_WATER } from "../content/tessen-w3/site";
import type { GroundField } from "./ground";

/**
 * The surface vehicles drive on (G-1016): one query for the street's traffic and the player's car,
 * so both drive the same carriageways. The map's ground with the paving's lift, and over it or
 * under it a set piece's own carriageway: Alchemia's ramp and P-1 (`p1DriveFloor`), whose solids
 * are wedges and slabs the ground knows nothing of (it is dug out over the ramp, a terrace over P-1).
 */

/**
 * The map's ground a vehicle drives at over (x, z): the world's, lifted where the renderer draws the
 * paving (`SURFACE_LIFT`, G-130). Reaching up to `reach`, a bridge's deck over it with headroom is
 * overhead, as for feet (`GroundField.heightAt`, G-062): the road under the bridge is the floor (G-1022).
 */
export const roadHeightAt = (g: GroundField, x: number, z: number, reach = Infinity): number => {
  const grid = g.gridAt(x, z);
  const terrain = grid === null ? 0 : terrainHeightAt(grid, x, z);
  // Never under the terrain: a vault under the street (ADR-0071 stage 4) is a room for feet, no carriageway.
  const y = g.heightAt(x, z, Math.max(reach, terrain));
  return y + surfaceLiftAt(x, z, grid !== null && y !== terrain);
};

/**
 * The box of every set piece's own carriageway, a broad phase before `p1DriveFloor` (G-1486): read under every
 * point of a car's body and wheels each substep, almost all of them off it.
 */
const OWN_FLOORS = P1_DRIVE_BOX;

/** A set piece's own carriageway at (x, z), or null off every one. */
export const ownFloorAt = (x: number, z: number): number | null =>
  x < OWN_FLOORS.minX || x > OWN_FLOORS.maxX || z < OWN_FLOORS.minZ || z > OWN_FLOORS.maxZ ? null : p1DriveFloor(x, z);

/**
 * The set pieces' open water over ground dug under it (W-3's basin, its floor a metre under the surface):
 * the map's ground does not know it, as it knows the river drawn on the terrain (G-1141).
 */
const OPEN_WATER: readonly { minX: number; maxX: number; minZ: number; maxZ: number; y: number }[] = [W3_BASIN_WATER];

/**
 * The surface of a set piece's open water at (x, z), the highest there, or -Infinity off all of it. A loop, not a
 * `reduce` with a function made each call: it is read under every point of a car's body each substep (G-1486).
 */
const openWaterAt = (x: number, z: number): number => {
  let y = -Infinity;
  for (const w of OPEN_WATER) if (x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ) y = Math.max(y, w.y);
  return y;
};

/** A floor up to this much over the point asked from is still under it (a kerb's step; `groundHit` takes 0.5 m). */
const STEP = 0.5;

/** `driveHeightAt` with the open water at (x, z) given: its surface, or -Infinity for none. */
const floorOf = (g: GroundField, x: number, z: number, from: number, water: number): number => {
  const road = Math.max(roadHeightAt(g, x, z, from + STEP), water);
  const own = ownFloorAt(x, z);
  if (own === null) return road;
  const hi = Math.max(road, own);
  const lo = Math.min(road, own);
  return hi <= from + STEP || lo > from + STEP ? hi : lo;
};

/**
 * The floor a vehicle drives on at (x, z) seen from height `from` (a wheel's mount): of the map's
 * ground and a set piece's carriageway the highest not over `from` by more than `STEP`, so a car on
 * the terrace over P-1 drives on the terrace and one under it on P-1's floor, and one on Podwale
 * under the viaduct of Zamkowa on Podwale (G-1022). Under both, the higher.
 */
export const driveHeightAt = (g: GroundField, x: number, z: number, from = Infinity): number =>
  // Open water lies over the ground under it as the river lies on the terrain: a vehicle under its surface rises to it.
  floorOf(g, x, z, from, openWaterAt(x, z));

/**
 * The floor a body thrown by a car falls to at (x, z) seen from `from` (G-1185): the cars' floor without a set
 * piece's open water, so a body sinks through W-3's basin to the floor dug under it, as the user decided (10.12).
 * The river and the fountains are drawn on the ground itself, with no floor under them: a body lies there as on any ground.
 * Seen from under the street, the floor under it (G-1213), where the cars' never goes under the terrain: a body thrown
 * down the stairs to the corridor at P-1's level under Alchemia's square, or flying in under the square at the mouth of
 * P-1's covered ramp, landed on the square over it, metres higher. In a vault (ADR-0071 stage 4) the vault's floor as
 * feet's (`GroundField.heightAt`, reaching up a step from `from`, as to a bridge's deck); over a set piece's own floor the
 * terrain over it is its floor only within `from` itself, as a solid's top within its reach (`strikeWorld`). The slabs
 * and steps over those floors are solids, the throw's own.
 */
export const sinkHeightAt = (g: GroundField, x: number, z: number, from = Infinity): number => {
  if (ownFloorAt(x, z) !== null) return floorOf(g, x, z, from - STEP, -Infinity);
  const floor = floorOf(g, x, z, from, -Infinity);
  if (from === Infinity) return floor;
  const grid = g.gridAt(x, z);
  const vault = g.heightAt(x, z, from + STEP);
  if (vault >= (grid === null ? 0 : terrainHeightAt(grid, x, z))) return floor;
  return vault;
};

/**
 * Is there open water under a vehicle at (x, z) seen from height `from` (ADR-0116 §3 pkt 5): the map's
 * water (the Bystrzyca, its basins) where the floor under it is the ground's, not a bridge's deck nor a
 * set piece's carriageway, and a set piece's open water over the floor under it (W-3's basin). The floor
 * over the water is its surface: the river is drawn on the terrain, the basin over its dug floor.
 */
export const overWater = (g: GroundField, x: number, z: number, from: number): boolean => {
  if (ownFloorAt(x, z) !== null) return false;
  const grid = g.gridAt(x, z);
  const terrain = grid === null ? 0 : terrainHeightAt(grid, x, z);
  const ground = g.heightAt(x, z, Math.max(from + STEP, terrain));
  return ground < openWaterAt(x, z) || (ground === terrain && waterSurfaceAt(x, z));
};

/**
 * The highest floor a vehicle drives on in the box [x0, x1] x [z0, z1] seen from up to `from` (`driveHeightAt`'s,
 * ADR-0120 D1; `CarGround.highestIn`): the map's ground from a step over it (`GroundBound.highestIn`) with the
 * highest paving's lift of the pieces meeting the box, a set piece's carriageway and its open water there. Of
 * the floors `floorOf` picks between, either: the higher bounds both.
 */
export const driveHighestIn = (g: GroundField, x0: number, z0: number, x1: number, z1: number, from: number, need = Infinity): number => {
  // `roadHeightAt` reaches up to the terrain where it is over `from` and a step: a deck under the terrain there is no
  // ground over it, and the bound of a deck with headroom already reaches over the terrain.
  const ground = g.bound.highestIn(x0, z0, x1, z1, from + STEP, need);
  // The lift is never negative, so the bound is no lower than the ground's (`CarGround.highestIn`'s `need`;
  // also a box off the chunks, Infinity): a body's level over it is asked no more (`descend`).
  if (!(ground < need)) return ground;
  const road = ground + surfaceLiftIn(x0, z0, x1, z1);
  const water = OPEN_WATER.reduce((y, w) => (x1 >= w.minX && x0 <= w.maxX && z1 >= w.minZ && z0 <= w.maxZ ? Math.max(y, w.y) : y), -Infinity);
  return Math.max(road, water, p1DriveFloorIn(x0, z0, x1, z1));
};

/** The lowest floor a vehicle drives on at (x, z): under it, it is under the map. Under a bridge, the road there, not its deck. */
export const lowestDriveHeightAt = (g: GroundField, x: number, z: number): number => {
  const road = roadHeightAt(g, x, z, -Infinity);
  const own = ownFloorAt(x, z);
  return own === null ? road : Math.min(road, own);
};
