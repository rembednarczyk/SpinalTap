import { SpatialHash, segmentDistance } from "@seki/core";
import { projectOn } from "../../src/content/traffic-net";
import type { TrafficRoute } from "../../src/content/traffic-lane";
import { streetSegments } from "../../src/content/traffic-ramp";
import { SegmentGrid } from "../../src/content/segment-grid";

/**
 * The readers of the lanes near a point as main had them before ADR-0115 B3c5c2, over whole routes: the parked cars'
 * `byLane`, the crowd's `onCarLane` (within 2.6 m of a lane's street-level segment), the barriers' `nearCarLane`.
 */
export const mainReaders = (routes: readonly TrafficRoute[]) => {
  const lanes = new SpatialHash<TrafficRoute>(16);
  const cars = new SpatialHash<readonly [number, number, number, number]>(16);
  const all = new SegmentGrid();
  for (const r of routes) {
    r.points.slice(1).forEach((b, k) => {
      const a = r.points[k]!;
      if (r.use !== "deliveries") lanes.insert(r, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]));
      all.add({ x: a[0], z: a[1] }, { x: b[0], z: b[1] });
    });
    if (r.use === "deliveries") continue;
    for (const [[ax, az], [bx, bz]] of streetSegments(r)) cars.insert([ax, az, bx, bz], Math.min(ax, bx) - 2.6, Math.min(az, bz) - 2.6, Math.max(ax, bx) + 2.6, Math.max(az, bz) + 2.6);
  }
  return {
    byLane: (x: number, z: number, reach: number) => lanes.some(x - reach, z - reach, x + reach, z + reach, (r) => projectOn(r.points, x, z).d < reach),
    onCarLane: (x: number, z: number) => cars.some(x, z, x, z, ([ax, az, bx, bz]) => segmentDistance(x, z, ax, az, bx, bz) < 2.6),
    nearCarLane: (x: number, z: number, r: number) => all.near(x, z, r),
  };
};

/** JSON with every object's keys sorted: a ghost filled holds its fields in another order than a route whole from the start. */
export const canonical = (v: unknown): string =>
  JSON.stringify(v, (_, x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

/** The points the order's probe asks the readers at: off every piece's points, where the next tile's lanes may count. */
export const probePoints = (layers: Iterable<{ readonly pieces: readonly { readonly points: readonly (readonly [number, number])[] }[] }>): (readonly [number, number])[] =>
  [...layers].flatMap((l) => l.pieces.flatMap((p) => p.points.map(([x, z]) => [x + 1.9, z - 1.2] as const)));
