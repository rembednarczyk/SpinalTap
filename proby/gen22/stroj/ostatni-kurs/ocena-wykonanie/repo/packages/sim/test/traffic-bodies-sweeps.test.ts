import { describe, expect, it, vi } from "vitest";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { bodiesMeet } from "../src/systems/traffic-bodies";
import { halfSize, lanePose } from "../src/world/traffic";
import type { Entity, VehicleState } from "../src/world/components";

/*
 * Each vehicle's bodies along its lane are read once for each reach where it stands (G-1771). Every vehicle near it reads
 * them in a step, to its stopping reach and to `CROSS_LOOK` in turns: kept for the last reach alone, they were read again
 * three of five times, and the siren's test at Grafa (seed 3) ran past its 20 s on CI. A sweep starts with the body where
 * the vehicle stands, faced by its yaw: one sine a sweep read, which this counts.
 */

type V = Entity & { vehicle: VehicleState };

/** The first lane long enough for two vans 10 m apart well in. */
const ROUTE = TRAFFIC_ROUTES.findIndex((r) => r.length > 200);

const van = (id: number, s: number): V => {
  const p = lanePose(TRAFFIC_ROUTES[ROUTE]!, s, 1);
  // Stepped aside, as for a siren: read past the table of stretches where lanes meet.
  return {
    id,
    position: { x: p.x, y: 0, z: p.z },
    yaw: p.yaw,
    vehicle: { route: ROUTE, index: 0, half: halfSize("delivery"), s, v: 8, aside: 1, blocked: 0, horn: 0, panic: null, patrol: null, damage: 0 },
  } as V;
};

/** The sweeps read meanwhile, and what `run` gave. */
const reads = <T>(run: () => T): { reads: number; out: T } => {
  const sin = vi.spyOn(Math, "sin");
  const out = run();
  const n = sin.mock.calls.length;
  sin.mockRestore();
  return { reads: n, out };
};

describe("each vehicle's bodies read once for each reach where it stands (G-1771)", () => {
  it("two vans read in turns to two reaches each: four sweeps, not two for every reading, and the same meetings", () => {
    const [a, b] = [van(1, 50), van(2, 60)];
    const turns = () => Array.from({ length: 6 }, () => [bodiesMeet(a, 20, b, 25), bodiesMeet(b, 20, a, 25)]);
    const r = reads(turns);
    expect(r.reads).toBe(4);
    // Fresh vans, no sweep of theirs kept: the same places.
    const fresh = () => [bodiesMeet(van(3, 50), 20, van(4, 60), 25), bodiesMeet(van(5, 60), 20, van(6, 50), 25)];
    expect(r.out.every((pair) => JSON.stringify(pair) === JSON.stringify(fresh()))).toBe(true);
    expect(r.out[0]![0]).not.toBeNull();
  });

  it("one moved on, or turned where it stands, is read again", () => {
    const [a, b] = [van(1, 50), van(2, 60)];
    bodiesMeet(a, 20, b, 25);
    expect(reads(() => bodiesMeet(a, 20, b, 25)).reads).toBe(0);
    const on = van(1, 51);
    [a.vehicle.s, a.position] = [on.vehicle.s, on.position];
    expect(reads(() => bodiesMeet(a, 20, b, 25)).reads).toBe(1);
    b.yaw += 0.1;
    expect(reads(() => bodiesMeet(a, 20, b, 25)).reads).toBe(1);
  });
});
