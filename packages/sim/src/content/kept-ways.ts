import { VEHICLE_SIZE, type VehicleModel } from "@seki/core";
import { perChunk } from "./lublin/chunk-reach";
import { MAP_REACH } from "./lublin/map-chunks";
import { TileMemo } from "./lublin/tile-memo";
import type { Pt } from "./lublin/roads";
import { footprint, inside, segmentsGap } from "./parked-geometry";

/**
 * The room a parked car's body keeps from the service roads and the footways of the map (G-140,
 * G-143, G-189), per chunk (ADR-0115 B3b2): a car reads the ways of the chunks near its 32 m cell.
 */

/**
 * Room a parked car's body leaves the axis of an unnamed service road (a driveway, a yard's lane,
 * G-140): its half width and this gap (m). No lane of the game runs there, so nothing else keeps
 * the car off its mouth at the kerb.
 */
const SERVICE_GAP = 0.5;
/**
 * Least room a parked car's body leaves the axis of a footway or a path mapped on its own (m), or
 * its half width when wider (G-143). It is drawn over the asphalt where it meets a street, and the
 * paving check takes it for the carriageway.
 */
const FOOT_CLEAR = 1.25;

const wayRoom = (w: { readonly line: readonly number[] }, reach: number) => {
  const pts = Array.from({ length: w.line.length / 2 }, (_, i): Pt => [w.line[2 * i]!, w.line[2 * i + 1]!]);
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return { pts, reach, minX: Math.min(...xs) - reach, maxX: Math.max(...xs) + reach, minZ: Math.min(...zs) - reach, maxZ: Math.max(...zs) + reach };
};
export type WayRoom = ReturnType<typeof wayRoom>;

/** A chunk's service roads and footways with their room, made once: they lie in its bounds (tested). */
export const keptWaysOf = perChunk((c): readonly WayRoom[] => [
  ...(c.serviceWays ?? []).map((w) => wayRoom(w, w.width / 2 + SERVICE_GAP)),
  ...(c.footWays ?? []).map((w) => wayRoom(w, Math.max(FOOT_CLEAR, w.width / 2))),
]);

/** The widest room a service road or a footway keeps off its axis (m): 5.5 on the map of 5.12 (a 10 m way), tested. */
export const KEPT_WAY_REACH = 6;
/** Half the longest diagonal of a vehicle's body (m): how far a car's footprint reaches from its middle. */
const BODY_REACH = Math.max(...Object.values(VEHICLE_SIZE).map((s) => Math.hypot(s.width, s.length) / 2));
/** Side of a cell of the ways' lookup (m). */
const CELL = 32;
/**
 * The service roads and footways a car in a 32 m cell may come near, made when the cell is first
 * asked for from the chunks near it, in the chunks' order, service roads first.
 */
const CELLS = new TileMemo<number, readonly WayRoom[]>();
const keptWaysAt = (x: number, z: number): readonly WayRoom[] => {
  const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
  const key = (cx + 32768) * 65536 + (cz + 32768);
  let found = CELLS.get(key);
  if (!found) {
    const [minX, maxX, minZ, maxZ] = [cx * CELL - BODY_REACH, (cx + 1) * CELL + BODY_REACH, cz * CELL - BODY_REACH, (cz + 1) * CELL + BODY_REACH];
    const chunks = MAP_REACH.near({ minX, maxX, minZ, maxZ }, KEPT_WAY_REACH);
    found = chunks.flatMap((c) => keptWaysOf(c).filter((w) => w.minX <= maxX && w.maxX >= minX && w.minZ <= maxZ && w.maxZ >= minZ));
    // Gone once one of the chunks it read is no longer held (ADR-0115 B3c8b).
    CELLS.set(key, found, chunks);
  }
  return found;
};

const edges = (poly: readonly Pt[]): [Pt, Pt][] => poly.map((a, i) => [a, poly[(i + 1) % poly.length]!]);

/** Does a car's footprint at (x, z), facing yaw, keep its room off the axis of every one of the ways (its whole mapped width, G-189)? */
export const clearOfWaysAmong = (x: number, z: number, yaw: number, model: VehicleModel, ways: readonly WayRoom[]): boolean => {
  const corners = footprint(x, z, yaw, model, 0);
  const body = edges(corners);
  const r = Math.hypot(VEHICLE_SIZE[model].width, VEHICLE_SIZE[model].length) / 2;
  return ways.every(
    (w) =>
      x + r < w.minX ||
      x - r > w.maxX ||
      z + r < w.minZ ||
      z - r > w.maxZ ||
      (!w.pts.some((p) => inside(p, corners)) && w.pts.every((p, i) => i === 0 || body.every(([c, d]) => segmentsGap(w.pts[i - 1]!, p, c, d) >= w.reach))),
  );
};

/** Does a car's footprint at (x, z), facing yaw, keep its room off every service road's and footway's axis near it? */
export const clearOfKeptWays = (x: number, z: number, yaw: number, model: VehicleModel): boolean => clearOfWaysAmong(x, z, yaw, model, keptWaysAt(x, z));
