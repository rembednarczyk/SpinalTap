import type { VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { byResidentSpot, bySpot, residentSpots } from "../src/content/barrier-room";
import { BLOCK_CLEARANCE, CROWD_BLOCKS, nearCrowdBlock } from "../src/content/crowd";
import { CLASH_REACH, type CarBody, ParkedClash, overlap } from "../src/content/parked-clash";

/**
 * ADR-0114 E1c: the parked cars' overlap test (`ParkedClash`), the residents' places of the
 * barriers (`bySpot`) and the crowd's blocks (`nearCrowdBlock`) ask a 16 m `SpatialHash` for what
 * lies in the square of their reach. The answer must be the full scan's: probes just inside and
 * just outside the reach, and the same probes moved onto the edges of the 16 m cells.
 */

type P = { readonly x: number; readonly z: number };

/** A small deterministic generator (an LCG), so the case is the same on every run. */
const rng = (seed: number) => {
  let s = seed >>> 0;
  return (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
};

/** The probe and its copies on the nearest cell edges along x, z and both (where the edge is within a metre). */
const onCellEdges = (p: P): P[] => {
  const [ex, ez] = [Math.round(p.x / 16) * 16, Math.round(p.z / 16) * 16];
  const out = [p];
  if (Math.abs(ex - p.x) < 1) out.push({ x: ex, z: p.z });
  if (Math.abs(ez - p.z) < 1) out.push({ x: p.x, z: ez });
  if (Math.abs(ex - p.x) < 1 && Math.abs(ez - p.z) < 1) out.push({ x: ex, z: ez });
  return out;
};

/** Points round (x, z) in eight directions at the shares of `d`: well inside, just inside, just outside. */
const around = (x: number, z: number, d: number): P[] =>
  [0.5, 0.95, 1.05].flatMap((s) =>
    Array.from({ length: 8 }, (_, k) => ({ x: x + Math.cos((k * Math.PI) / 4) * d * s, z: z + Math.sin((k * Math.PI) / 4) * d * s })),
  );

const MODELS: readonly VehicleModel[] = ["sedan", "hatchback", "taxi", "van", "delivery"];

/** Tallies both answers: a test whose probes all answer the same proves nothing. */
const tally = () => {
  const t = { probes: 0, yes: 0 };
  return {
    see: (want: boolean) => {
      t.probes++;
      if (want) t.yes++;
    },
    check: () => {
      expect(t.yes).toBeGreaterThan(t.probes / 20);
      expect(t.probes - t.yes).toBeGreaterThan(t.probes / 20);
    },
  };
};

describe("culled near tests as the full scan (ADR-0114 E1c)", () => {
  it("ParkedClash: a car against every car laid before it within the reach", () => {
    for (const seed of [3, 11, 29]) {
      const r = rng(seed);
      const laid: CarBody[] = [];
      const clash = new ParkedClash();
      const t = tally();
      for (let i = 0; i < 400; i++) {
        // Packed round a cell's corner, so cars meet across the cells' edges.
        const car: CarBody = { x: 32 + (r() - 0.5) * 60, z: -16 + (r() - 0.5) * 60, yaw: r() * Math.PI * 2, model: MODELS[i % MODELS.length]! };
        for (const at of onCellEdges(car).concat(around(car.x, car.z, CLASH_REACH))) {
          const want = laid.some((o) => Math.hypot(o.x - at.x, o.z - at.z) < CLASH_REACH && overlap(o, car));
          expect(clash.clashes(at, car), `seed ${seed} car ${i} at ${at.x},${at.z}`).toBe(want);
          t.see(want);
        }
        if (!laid.some((o) => Math.hypot(o.x - car.x, o.z - car.z) < CLASH_REACH && overlap(o, car))) {
          laid.push(car);
          clash.add(car);
        }
      }
      t.check();
    }
  });

  it("bySpot: the residents' places, with room and less", () => {
    const spots = residentSpots();
    const t = tally();
    for (const half of [0, 0.3, -0.2]) {
      const step = Math.max(1, Math.ceil(spots.length / 300));
      const points = spots
        .filter((_, i) => i % step === 0)
        .flatMap((s) => [...around(s.x, s.z, 0.8 + half), ...around(s.x, s.z, 2)])
        .flatMap(onCellEdges);
      for (const p of points) {
        const want = spots.some((s) => byResidentSpot(s, p.x, p.z, half));
        expect(bySpot(p.x, p.z, half), `${p.x},${p.z} half ${half}`).toBe(want);
        t.see(want);
      }
    }
    t.check();
  });

  it("nearCrowdBlock: the game's blocks the crowd keeps off", () => {
    const d = BLOCK_CLEARANCE;
    const dist = (b: (typeof CROWD_BLOCKS)[number], x: number, z: number) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
    const t = tally();
    const points = CROWD_BLOCKS.flatMap((b) => {
      const [cx, cz] = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2];
      return [0.5, 0.95, 1.05].flatMap((s) => [
        { x: b.maxX + d * s, z: cz },
        { x: b.minX - d * s, z: cz },
        { x: cx, z: b.maxZ + d * s },
        { x: cx, z: b.minZ - d * s },
        { x: b.maxX + (d * s) / Math.SQRT2, z: b.maxZ + (d * s) / Math.SQRT2 },
        { x: b.minX - (d * s) / Math.SQRT2, z: b.minZ - (d * s) / Math.SQRT2 },
      ]);
    }).flatMap(onCellEdges);
    for (const p of points) {
      const want = CROWD_BLOCKS.some((b) => dist(b, p.x, p.z) < d);
      expect(nearCrowdBlock(p.x, p.z), `${p.x},${p.z}`).toBe(want);
      t.see(want);
    }
    t.check();
  });
});
