import { SpatialHash, type VehicleModel } from "@seki/core";
import type { Pt } from "./lublin/roads";
import { footprint } from "./parked-geometry";

/** What of a parked car the overlap test reads: where it stands, how it is turned, its size. */
export interface CarBody {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly model: VehicleModel;
}

/** Do two footprints overlap (separating axes of two rectangles)? */
export const overlap = (a: CarBody, b: CarBody): boolean => {
  const pa = footprint(a.x, a.z, a.yaw, a.model, 0.15);
  const pb = footprint(b.x, b.z, b.yaw, b.model, 0.15);
  for (const poly of [pa, pb]) {
    for (let i = 0; i < 2; i++) {
      const ex = poly[i + 1]![0] - poly[i]![0];
      const ez = poly[i + 1]![1] - poly[i]![1];
      const ax = -ez;
      const az = ex;
      const span = (pts: Pt[]) => pts.map((p) => p[0] * ax + p[1] * az);
      const sa = span(pa);
      const sb = span(pb);
      if (Math.max(...sa) < Math.min(...sb) || Math.max(...sb) < Math.min(...sa)) return false;
    }
  }
  return true;
};

/**
 * The pairs of `cars` that overlap (indices, the first lower), by a sweep along x: cars farther
 * apart than their two widest reaches from the centre cannot touch. For the tests and the glitch
 * scan, which check the city's cars without `ParkedClash`.
 */
export const overlappingPairs = (cars: readonly CarBody[]): [number, number][] => {
  const reach = cars.map((c) => Math.max(...footprint(c.x, c.z, c.yaw, c.model, 0.15).map(([x, z]) => Math.hypot(x - c.x, z - c.z))));
  const most = Math.max(0, ...reach);
  const order = cars.map((_, i) => i).sort((a, b) => cars[a]!.x - cars[b]!.x || a - b);
  const out: [number, number][] = [];
  for (let p = 0; p < order.length; p++) {
    const a = cars[order[p]!]!;
    for (let q = p + 1; q < order.length && cars[order[q]!]!.x - a.x <= 2 * most; q++) {
      const [i, j] = [order[p]!, order[q]!];
      const b = cars[j]!;
      if (Math.hypot(b.x - a.x, b.z - a.z) <= reach[i]! + reach[j]! && overlap(a, b)) out.push([Math.min(i, j), Math.max(i, j)]);
    }
  }
  return out.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
};

/** How far off a car's centre another one is tested for an overlap (m): past both bodies. */
export const CLASH_REACH = 8;

/**
 * The cars parked so far, by their centres in 16 m cells (`SpatialHash`, the Spatial Partition of
 * "Game Programming Patterns", ADR-0114 E1c): a new car is tested against the few within
 * `CLASH_REACH` of it, not against every car of the city laid before it. A car closer than the
 * reach lies in the square of the reach round the point, so the answer is the full scan's.
 */
export class ParkedClash {
  private readonly grid = new SpatialHash<CarBody>(16);

  add(car: CarBody): void {
    this.grid.insertPoint(car, car.x, car.z);
  }

  /** Does `car` overlap a car laid so far whose centre is within `CLASH_REACH` of (at.x, at.z)? */
  clashes(at: { readonly x: number; readonly z: number }, car: CarBody): boolean {
    return this.grid.some(at.x - CLASH_REACH, at.z - CLASH_REACH, at.x + CLASH_REACH, at.z + CLASH_REACH, (o) => Math.hypot(o.x - at.x, o.z - at.z) < CLASH_REACH && overlap(o, car));
  }
}
