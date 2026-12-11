import { VEHICLE_SIZE, type VehicleModel, pointInPairRingEvenOdd } from "@seki/core";
import { furnitureNear } from "./furniture-index";
import { stripCut } from "./kerb-bays";
import type { Along } from "./lublin/chain-pieces";
import { distanceToPiece } from "./lublin/furniture";
import type { Pt } from "./lublin/roads";
import { footprint, inside, pairSegmentDistance } from "./parked-geometry";

/**
 * The room a parked car's body keeps from the street furniture of the map (its service roads and
 * footways: `kept-ways.ts`). A car in a kerb car park (its `strip`, the outline the map draws) keeps
 * from a piece of furniture beyond the strip's kerb only the room the kerb leaves it (G-189): in
 * Lublin the parking meter stands just past the kerb of the strip (Radziwiłłowska, T-104), and
 * the full room would keep a car's nose a metre off the kerb, out of its bay.
 */
export { clearOfKeptWays } from "./kept-ways";

/** Room a parked car's side keeps from a piece of furniture beyond half its width (m). */
const FURNITURE_GAP = 0.3;

const edges = (poly: readonly Pt[]): [Pt, Pt][] => poly.map((a, i) => [a, poly[(i + 1) % poly.length]!]);
const ringDistance = (q: Pt, ring: readonly Pt[]): number => Math.min(...edges(ring).map(([a, b]) => pairSegmentDistance(q[0], q[1], a, b)));

/** A kerb car park's outline and the street (its axis, as the pieces near the car park have it, and its side of it) whose kerb it runs along. */
export interface KerbStrip {
  readonly ring: readonly Pt[];
  readonly axis: Along;
  readonly side: 1 | -1;
}

/**
 * The room a car in a strip keeps from a point beyond its kerb (outside the outline and farther
 * from the street than the outline reaches across it there): as much as the point keeps from the
 * outline, so the car may stand at the kerb but not over it. Infinity for any other point.
 */
const roomBeyond = (q: Pt, strip: KerbStrip | undefined): number => {
  if (!strip || pointInPairRingEvenOdd(q[0], q[1], strip.ring)) return Infinity;
  const on = strip.axis.nearest(q[0], q[1]);
  if (Math.sign(on.side) !== strip.side) return Infinity;
  const p = strip.axis.at(on.s)!;
  const cut = stripCut(strip.ring, (d) => ({ x: p.x + p.tz * strip.side * d, z: p.z - p.tx * strip.side * d }), on.d);
  return cut && cut.to < on.d ? ringDistance(q, strip.ring) : Infinity;
};

/**
 * Does a car at (x, z), facing yaw, keep off every piece of solid furniture: its axis (its back,
 * middle and front) half its width and `FURNITURE_GAP` from each, or, in a kerb car park, its body
 * the room `roomBeyond` asks from a piece wholly beyond the strip's kerb?
 */
export const clearOfFurniture = (x: number, z: number, yaw: number, model: VehicleModel, strip?: KerbStrip): boolean => {
  const { width, length } = VEHICLE_SIZE[model];
  const room = width / 2 + FURNITURE_GAP;
  const axis = [-0.5, 0, 0.5].map((t): Pt => [x + Math.sin(yaw) * length * t, z + Math.cos(yaw) * length * t]);
  const body = footprint(x, z, yaw, model, 0);
  return furnitureNear(x, z).every((f) => {
    if (Math.hypot(f.x - x, f.z - z) - f.r >= length / 2 + room || axis.every(([px, pz]) => distanceToPiece(f.item, px, pz, f.prisms) >= room)) return true;
    const kept = roomBeyond([f.x, f.z], strip) - f.r;
    return kept > 0 && !inside([f.x, f.z], body) && ringDistance([f.x, f.z], body) - f.r >= kept;
  });
};
