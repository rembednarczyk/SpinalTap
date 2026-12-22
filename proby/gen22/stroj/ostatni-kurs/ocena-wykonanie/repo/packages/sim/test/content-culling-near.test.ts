import { VEHICLE_SIZE, segmentDistance } from "@seki/core";
import { describe, expect, it } from "vitest";
import { CAR_PARK_ROOM, byCar, byParkedCar } from "../src/content/barrier-room";
import { byLane, parkedCars } from "../src/content/parked-cars";
import { gameActorsNear, gameClearance, gameReach, nearGame } from "../src/content/street-props";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { distanceToRect } from "../src/content/world-map";

/**
 * ADR-0114 E1b: `nearGame` (`clearOfGame`), `byLane` (`fits`) and `byParkedCar` ask a 16 m
 * `SpatialHash` for what lies in the square of their reach round a point. The answer must be the
 * full scan's over every item: probes just inside and just outside each item's reach, round
 * sampled items of the map, and the same probes moved onto the edges of the 16 m cells.
 */

type P = { readonly x: number; readonly z: number };

/** Every `n`-th item, at most `max` of them, in their order. */
const sample = <T>(items: readonly T[], max: number): T[] => items.filter((_, i) => i % Math.max(1, Math.ceil(items.length / max)) === 0);

/** The probe and its copies on the nearest cell edges along x, z and both (where the edge is within a metre). */
const onCellEdges = (p: P): P[] => {
  const [ex, ez] = [Math.round(p.x / 16) * 16, Math.round(p.z / 16) * 16];
  const out = [p];
  if (Math.abs(ex - p.x) < 1) out.push({ x: ex, z: p.z });
  if (Math.abs(ez - p.z) < 1) out.push({ x: p.x, z: ez });
  if (Math.abs(ex - p.x) < 1 && Math.abs(ez - p.z) < 1) out.push({ x: ex, z: ez });
  return out;
};

/** Shares of a reach a probe stands off an item: well inside, just inside, just outside. */
const SHARES = [0.5, 0.95, 1.05];

/** Probes off a rectangle's sides and corners at `SHARES` of `d`. */
const roundRect = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, d: number): P[] => {
  const [cx, cz] = [(r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2];
  return SHARES.flatMap((s) => {
    const k = Math.max(d, 0.01) * s;
    const c = k / Math.SQRT2;
    return [
      { x: r.maxX + k, z: cz },
      { x: r.minX - k, z: cz },
      { x: cx, z: r.maxZ + k },
      { x: cx, z: r.minZ - k },
      { x: r.maxX + c, z: r.maxZ + c },
      { x: r.minX - c, z: r.minZ - c },
      { x: r.maxX + c, z: r.minZ - c },
      { x: r.minX - c, z: r.maxZ + c },
    ];
  });
};

/** Probes off a segment's ends and middle, across it and past its ends, at `SHARES` of `d`. */
const roundSegment = (a: P, b: P, d: number): P[] => {
  const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  return SHARES.flatMap((s) => {
    const k = Math.max(d, 0.01) * s;
    return [a, mid, b].flatMap((p) => [
      { x: p.x - uz * k, z: p.z + ux * k },
      { x: p.x + uz * k, z: p.z - ux * k },
    ]).concat([
      { x: a.x - ux * k, z: a.z - uz * k },
      { x: b.x + ux * k, z: b.z + uz * k },
    ]);
  });
};

describe("culled near tests as the full scan (ADR-0114 E1b)", () => {
  it("nearGame: cleared buildings, game blocks, characters and kept ways, pads down to below 0", () => {
    const parts = gameClearance();
    const scan = (x: number, z: number, r: number, pad: number): boolean => {
      const d = gameReach(r, pad);
      return (
        parts.cleared.some((c) => distanceToRect(x, z, c) < d.cleared) ||
        parts.blocks.some((b) => distanceToRect(x, z, b) < d.near) ||
        parts.actors.some((a) => Math.hypot(a.x - x, a.z - z) < d.near) ||
        parts.ways.some(([a, b]) => segmentDistance(x, z, a.x, a.z, b.x, b.z) < d.way)
      );
    };
    let [probes, near] = [0, 0];
    for (const [r, pad] of [
      [0.3, 0],
      [0.5, 2.5],
      [0.2, -0.5],
      [0.2, -2.5],
    ] as const) {
      const d = gameReach(r, pad);
      const points = [
        ...sample(parts.cleared, 40).flatMap((c) => roundRect(c, d.cleared)),
        ...sample(parts.blocks, 120).flatMap((b) => roundRect(b, d.near)),
        ...sample(parts.actors, 120).flatMap((a) => roundRect({ minX: a.x, maxX: a.x, minZ: a.z, maxZ: a.z }, d.near)),
        ...sample(parts.ways, 60).flatMap(([a, b]) => roundSegment(a, b, d.way)),
      ].flatMap(onCellEdges);
      for (const p of points) {
        const want = scan(p.x, p.z, r, pad);
        expect(nearGame(p.x, p.z, r, pad), `${p.x},${p.z} r ${r} pad ${pad}`).toBe(want);
        probes++;
        if (want) near++;
      }
    }
    // Both answers among the probes, or the test proves nothing.
    expect(near).toBeGreaterThan(probes / 10);
    expect(probes - near).toBeGreaterThan(probes / 10);
  });

  it("gameActorsNear: every character's place, asked at it or at its reach's edge along each axis (ADR-0115 B3c6d1c)", () => {
    const places = gameClearance().actors;
    expect(places.length).toBeGreaterThan(50);
    const has = (got: readonly P[], a: P): boolean => got.some((q) => q.x === a.x && q.z === a.z);
    for (const a of places) {
      expect(has(gameActorsNear(a.x, a.z, 0), a), `${a.x},${a.z} at it`).toBe(true);
      for (const [dx, dz] of [[1.29, 0], [-1.29, 0], [0, 1.29], [0, -1.29]] as const) {
        expect(has(gameActorsNear(a.x + dx, a.z + dz, 1.3), a), `${a.x},${a.z} from ${dx},${dz}`).toBe(true);
      }
    }
  });

  it("byLane: the lanes cars drive, not the deliveries'", () => {
    const lanes = TRAFFIC_ROUTES.filter((r) => r.use !== "deliveries");
    const segments = lanes.flatMap((r) => r.points.slice(1).map((b, k) => [r.points[k]!, b] as const));
    // The full scan projects only onto the lanes whose own box is within the reach (by a margin past
    // rounding): no point of a lane is nearer than its box, so the answer is the same. Projecting
    // onto every lane for every probe was most of the 20 s limit on CI (G-1191).
    const boxes = lanes.map((r) => {
      const [xs, zs] = [r.points.map((q) => q[0]), r.points.map((q) => q[1])];
      return { points: r.points, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    });
    let [probes, near] = [0, 0];
    for (const reach of [0.4, 1.4 + 0.9, 1.4 + 1.3]) {
      const points = sample(segments, 300)
        .flatMap(([a, b]) => roundSegment({ x: a[0], z: a[1] }, { x: b[0], z: b[1] }, reach))
        .flatMap(onCellEdges);
      const m = reach + 1e-6;
      const within = (b: (typeof boxes)[number], p: P): boolean => p.x > b.minX - m && p.x < b.maxX + m && p.z > b.minZ - m && p.z < b.maxZ + m;
      for (const p of points) {
        const want = boxes.some((b) => within(b, p) && projectOn(b.points, p.x, p.z).d < reach);
        expect(byLane(p.x, p.z, reach), `${p.x},${p.z} reach ${reach}`).toBe(want);
        probes++;
        if (want) near++;
      }
    }
    expect(near).toBeGreaterThan(probes / 10);
    expect(probes - near).toBeGreaterThan(probes / 10);
  });

  it("byParkedCar: round the cars' bodies, with room and less", () => {
    const cars = parkedCars();
    let [probes, near] = [0, 0];
    for (const half of [0, 0.3, -0.2]) {
      const points = sample(cars, 200).flatMap((c) => {
        const size = VEHICLE_SIZE[c.model];
        const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
        const [l, w] = [size.length / 2 + CAR_PARK_ROOM + half, size.width / 2 + CAR_PARK_ROOM + half];
        return SHARES.flatMap((s) => [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
          [1, 1],
          [-1, -1],
        ].map(([a, b]) => ({ x: c.x + fx * a! * l * s + fz * b! * w * s, z: c.z + fz * a! * l * s - fx * b! * w * s })));
      }).flatMap(onCellEdges);
      for (const p of points) {
        const want = cars.some((c) => byCar(c, p.x, p.z, half));
        expect(byParkedCar(p.x, p.z, half), `${p.x},${p.z} half ${half}`).toBe(want);
        probes++;
        if (want) near++;
      }
    }
    expect(near).toBeGreaterThan(probes / 10);
    expect(probes - near).toBeGreaterThan(probes / 10);
  });
});
