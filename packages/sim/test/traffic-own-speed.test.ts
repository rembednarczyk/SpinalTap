import { describe, expect, it } from "vitest";
import { type EntityId, type RenderPort, SCAN_TIME_SCALE, type Transform } from "@seki/core";
import { RenderSync, SIM_DT, type Simulation } from "../src";
import { input, run, streetSim } from "./helpers";

/*
 * G-1773: a street car's `Transform.speed` is its move over the step's real time, so the scanner's slowing (0.6)
 * and the traffic's clock catching up after it (HURRY 1.3) jump it, and the rear lamps read the jump as braking
 * (ADR-0134 point 3). `ownSpeed` is the speed it drives at in its own time: through both it stays what it was.
 */

/** traffic-system's HURRY: the pace of the traffic's clock catching up with the day's. */
const HURRY = 1.3;
const steps = (seconds: number): number => Math.round(seconds / SIM_DT);

/** The last transform the picture got of each entity. */
const port = () => {
  const transforms = new Map<EntityId, Transform>();
  const p = {
    spawn: (id: EntityId, _v: unknown, t: Transform) => transforms.set(id, t),
    updateTransform: (id: EntityId, t: Transform) => transforms.set(id, t),
    despawn: (id: EntityId) => transforms.delete(id),
    clear: () => {},
    setCameraMode: () => {},
    attachCamera: () => {},
    playEffect: () => {},
    setAppearance: () => {},
  } as unknown as RenderPort;
  return { p, transforms };
};

const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN;

describe("G-1773: a street car's own speed beside the one it is seen to drive at", () => {
  it("gives its lane speed as `ownSpeed`, unmoved by the scanner and the catching up after it, while `speed` takes their pace", () => {
    const sim: Simulation = streetSim({ seed: 77, traffic: "high" });
    run(sim, 120);
    const { p, transforms } = port();
    const sync = new RenderSync(p);
    /** One step (scanning or not) and the cars' transforms after it, by id: their `speed` and `ownSpeed`. */
    const step = (scan: boolean): Map<EntityId, { speed: number; own: number | undefined; v: number }> => {
      sim.step(input({ scan }));
      sync.sync(sim.world, 1);
      const cars = new Map<EntityId, { speed: number; own: number | undefined; v: number }>();
      for (const e of sim.world) if (e.vehicle) cars.set(e.id, { speed: transforms.get(e.id)!.speed, own: transforms.get(e.id)!.ownSpeed, v: e.vehicle.v });
      return cars;
    };
    /** The median over the cars driving (over 2 m/s) of `speed` over `ownSpeed`, and how many there are. */
    const pace = (cars: Map<EntityId, { speed: number; own: number | undefined }>): { ratio: number; n: number } => {
      const r = [...cars.values()].flatMap((c) => (c.own !== undefined && c.own > 2 ? [c.speed / c.own] : []));
      return { ratio: median(r), n: r.length };
    };
    const plain = step(false);
    for (const c of plain.values()) expect(c.own).toBe(c.v);
    const player = sim.player()!;
    expect(transforms.get(player.id)?.ownSpeed).toBeUndefined();
    expect(pace(plain).n).toBeGreaterThan(10);
    expect(pace(plain).ratio).toBeCloseTo(1, 2);
    // Into the scan: on the step it slows the world each car's own speed is what it was a step before, its `speed` 0.6 of it.
    const into = step(true);
    const kept = [...into].flatMap(([id, c]) => {
      const was = plain.get(id);
      return was?.own !== undefined && c.own !== undefined && was.own > 2 ? [c.own / was.own] : [];
    });
    expect(kept.length).toBeGreaterThan(10);
    // Within 1%: slowed, a car no longer hurries after its timetable (G-1018), a change of its own a step brakes by little.
    expect(Math.abs(median(kept) - 1)).toBeLessThan(0.01);
    expect(pace(into).ratio).toBeCloseTo(SCAN_TIME_SCALE, 2);
    run(sim, steps(2), input({ scan: true }));
    expect(pace(step(true)).ratio).toBeCloseTo(SCAN_TIME_SCALE, 2);
    // Out of it the traffic's clock catches up (2 s behind by 0.8 s, 2.7 s at the hurry): `speed` at 1.3 of the own, then 1.
    expect(pace(step(false)).ratio).toBeCloseTo(HURRY, 2);
    run(sim, steps(1));
    expect(pace(step(false)).ratio).toBeCloseTo(HURRY, 2);
    run(sim, steps(3));
    const after = step(false);
    for (const c of after.values()) expect(c.own).toBe(c.v);
    expect(pace(after).ratio).toBeCloseTo(1, 2);
  });
});
