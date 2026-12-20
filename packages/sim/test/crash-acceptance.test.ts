import { CRASH_SPEC, crashShares, wreckEnergy } from "@seki/core";
import { describe, expect, it } from "vitest";
import { RenderSync, Simulation } from "../src";
import { halfSize } from "../src/world/traffic";
import type { Entity } from "../src/world/components";
import { atTheWheel, port, roll } from "./strike-helpers";

/*
 * The acceptance of ADR-0130 in a session without a renderer: her car runs at 50 km/h into a car of the traffic
 * standing on her lane, time and again. Each hit damages both by their shares of the crash, the struck one is drawn
 * with its damage (the smoke under its bonnet), the hit that takes it to a wreck's worth wrecks it once, and it stands.
 * A save and a load then: the traffic's vehicles are not saved, hers is, with its damage. The traffic behind a wreck,
 * going round it, is stage 4's (`traffic-wreck.test.ts`), on lanes with traffic.
 */
type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const KMH = 50;
/** Most runs at it before the test gives up on a wreck. */
const MOST = 40;

describe("her car into a car of the traffic, to a wreck, saved and loaded (ADR-0130 acceptance)", () => {
  it("damages both each hit, draws the struck one's damage, wrecks it once, and a load keeps only her car's damage", () => {
    const { sim, car, ahead } = atTheWheel(11);
    const start = { pos: { ...car.car.pos }, q: { ...car.car.q } };
    const at = ahead(12);
    const vehicle = sim.world.add({
      id: car.id + 1,
      position: { ...at },
      prevPosition: { ...at },
      yaw: car.yaw,
      prevYaw: car.yaw,
      pitch: 0,
      view: { kind: "vehicle", model: "sedan", tint: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      vehicle: { route: 0, index: 0, guest: false, half: halfSize("sedan"), s: 0, v: 0, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage: 0 },
    }) as Vehicle;
    const struck: number[] = [];
    const wrecks: number[] = [];
    sim.bus.on("VehicleHit", (h) => {
      if (h.vehicleId === vehicle.id && h.struck) struck.push(h.energy);
    });
    sim.bus.on("VehicleWrecked", (w) => wrecks.push(w.vehicleId));
    const { p, transforms } = port();
    const sync = new RenderSync(p);
    // Each run: back to where she started, at 50 km/h along the lane, until the hit and a second after it.
    const run = (): void => {
      const before = struck.length;
      car.car.pos = { ...start.pos };
      car.car.q = { ...start.q };
      car.car.ang = { x: 0, y: 0, z: 0 };
      roll(car, KMH / 3.6);
      for (let i = 0; i < 4 * 60 && struck.length === before; i++) sim.step();
      expect(struck.length, "a hit in the run").toBe(before + 1);
      for (let i = 0; i < 60; i++) sim.step();
    };
    // Into a car standing still: each takes the share of an equal car's crash at 50 km/h, (25 km/h / wreckSpeed)².
    const share = crashShares(CRASH_SPEC.sedan.mass, CRASH_SPEC.sedan.mass, KMH / 3.6).b / wreckEnergy("sedan");
    const damages: number[] = [];
    for (let i = 0; i < 3; i++) {
      run();
      damages.push(vehicle.vehicle.damage);
    }
    // Each hit at most the share at 50 km/h (her car slows a little rolling to it), its energy the struck one's damage.
    for (const e of struck) expect(e / wreckEnergy("sedan")).toBeGreaterThan(0.7 * share);
    for (const e of struck) expect(e / wreckEnergy("sedan")).toBeLessThan(1.01 * share);
    damages.forEach((d, i) => expect(d).toBeCloseTo(struck.slice(0, i + 1).reduce((a, b) => a + b, 0) / wreckEnergy("sedan"), 9));
    // Hers takes an equal share (equal masses).
    expect(car.car.damage).toBeCloseTo(damages[2]!, 9);
    sync.sync(sim.world, 1);
    expect(transforms.get(vehicle.id)?.damage).toBe(vehicle.vehicle.damage);
    let runs = 3;
    while (wrecks.length === 0 && runs < MOST) {
      run();
      runs++;
    }
    expect(vehicle.vehicle.damage).toBe(1);
    expect(wrecks.filter((id) => id === vehicle.id)).toHaveLength(1);
    expect(runs).toBeGreaterThanOrEqual(Math.ceil(1 / share - 1e-9));
    const wreckAt = { ...vehicle.position };
    for (let i = 0; i < 2 * 60; i++) sim.step();
    expect(sim.world.has(vehicle), "the wreck in her sight stands").toBe(true);
    expect(Math.hypot(vehicle.position.x - wreckAt.x, vehicle.position.z - wreckAt.z)).toBeLessThan(1e-9);
    // Saved and loaded: the wreck is gone (the timetable puts the traffic back whole), her car keeps its damage.
    const hers = car.car.damage;
    expect(hers).toBeGreaterThan(0);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as ReturnType<Simulation["snapshot"]>, undefined, "off", "off");
    loaded.step();
    // Patrols of Tessen drive whatever the traffic's density (ADR-0116): none of the traffic is the wreck or damaged.
    const traffic = [...loaded.world].filter((e): e is Vehicle => e.vehicle !== undefined);
    expect(traffic.find((e) => e.id === vehicle.id)).toBeUndefined();
    expect(traffic.filter((e) => e.vehicle.damage > 0)).toHaveLength(0);
    const again = [...loaded.world].find((e) => e.car !== undefined);
    expect(again?.car?.damage).toBeCloseTo(hers, 12);
  });
});
